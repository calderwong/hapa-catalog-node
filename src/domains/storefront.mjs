import { createHash, randomUUID } from 'node:crypto';
import { getHapaCardCatalogProduct, searchHapaCardCatalog } from './hapa-card-catalog-query.mjs';
import { reconcileStorefrontMediaReadiness, storefrontMediaPortfolio, storefrontReadyMediaRows } from './storefront-media-readiness.mjs';
import { applyNamedDeckCommand, compareNamedDeckRevisions, createEmptyNamedDeckState } from './named-deck-aggregate.mjs';
import { rankRelationshipQuery } from './relationship-aware-discovery.mjs';
import { buildTrueLineageAtlas } from './true-lineage-atlas.mjs';
import { buildOwnedCapabilityVault } from './owned-capability-vault.mjs';
import { STOREFRONT_PERFORMANCE_BUDGETS, STOREFRONT_SCALE_STRATEGIES } from './storefront-performance-budget.mjs';
import { buildMerchandisingOutcomeCockpit, MERCHANDISING_EVENT_TYPES, sanitizeMerchandisingPayload } from './merchandising-outcomes.mjs';
import { buildOrderMissionControl, validateOrderLifecycleFact } from './order-mission-control.mjs';

const MAX_CART_LINES = 24;
const MAX_COMPARE = 4;
const MAX_RECENT = 20;
const HOLD_MINUTES = 15;
/** A seller's asking price for a listing proposal, in minor units: 1.00 to 100,000.00. */
const LISTING_PRICE_MINOR = { min: 100, max: 10_000_000 };
/** A listing proposal records an intention. It sells, moves and publishes nothing. */
const LISTING_PROPOSAL_TRUTH = Object.freeze({ sale: 'none', settlement: 'none', money_moved: false, ownership_changed: false, published: false, price: 'seller_asking_price_unverified', review: 'awaiting_operator_review' });

const iso = () => new Date().toISOString();
const id = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return JSON.parse(value); } catch { return fallback; }
};
const cleanSessionKey = value => String(value || 'local-buyer').trim().slice(0, 120) || 'local-buyer';
const cleanText = (value, max = 200) => String(value || '').trim().slice(0, max);
const positiveInt = (value, fallback = 1) => Math.max(1, Math.min(99, Math.trunc(Number(value) || fallback)));

export function createStorefrontDomain(store) {
  const db = store.db;

  function decodeSession(row) {
    if (!row) return null;
    return {
      id: row.id,
      session_key: row.session_key,
      cart: decode(row.cart, []),
      compare_items: decode(row.compare_items, []),
      wishlist: decode(row.wishlist, []),
      recently_viewed: decode(row.recently_viewed, []),
      checkout: decode(row.checkout, {}),
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }

  function ensureSession(sessionKey = 'local-buyer') {
    const key = cleanSessionKey(sessionKey);
    let row = db.prepare('SELECT * FROM storefront_sessions WHERE session_key=?').get(key);
    if (!row) {
      const now = iso();
      db.prepare(`INSERT INTO storefront_sessions (id,session_key,cart,compare_items,wishlist,recently_viewed,checkout,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)`)
        .run(id('storefront_session'), key, '[]', '[]', '[]', '[]', '{}', now, now);
      row = db.prepare('SELECT * FROM storefront_sessions WHERE session_key=?').get(key);
    }
    return decodeSession(row);
  }

  function saveSession(session) {
    session.updated_at = iso();
    db.prepare(`UPDATE storefront_sessions SET cart=?,compare_items=?,wishlist=?,recently_viewed=?,checkout=?,updated_at=? WHERE id=?`)
      .run(encode(session.cart), encode(session.compare_items), encode(session.wishlist), encode(session.recently_viewed), encode(session.checkout), session.updated_at, session.id);
    return session;
  }

  function record(session, eventType, objectType = '', objectId = '', payload = {}) {
    db.prepare(`INSERT INTO storefront_events (id,session_id,event_type,object_type,object_id,payload,created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(id('storefront_event'), session?.id || null, eventType, objectType || null, objectId || null, encode(payload), iso());
  }

  function releaseExpiredHolds() {
    const now = iso();
    db.prepare(`UPDATE storefront_holds SET status='expired',updated_at=? WHERE status='active' AND expires_at<=?`).run(now, now);
  }

  function committedReservationsFor(productId) {
    return Number(db.prepare(`SELECT COALESCE(SUM(quantity),0) total FROM storefront_reservations WHERE product_id=? AND status IN ('reserved','consumed')`).get(productId)?.total || 0);
  }

  function activeHoldsFor(productId, excludeSessionId = '') {
    releaseExpiredHolds();
    return Number(db.prepare(`SELECT COALESCE(SUM(quantity),0) total FROM storefront_holds WHERE product_id=? AND status='active' AND expires_at>? AND (?='' OR session_id<>?)`).get(productId, iso(), excludeSessionId, excludeSessionId)?.total || 0);
  }

  function reservationTruth(productId, excludeSessionId = '') {
    const committed = committedReservationsFor(productId);
    const held = activeHoldsFor(productId, excludeSessionId);
    return { committed, held, total: committed + held };
  }

  function reservationTruthBatch(productIds = []) {
    releaseExpiredHolds();
    const ids=[...new Set(productIds.map(String).filter(Boolean))],json=JSON.stringify(ids),map=new Map(ids.map(productId=>[productId,{committed:0,held:0,total:0}]));
    if(!ids.length)return map;
    for(const row of db.prepare(`SELECT product_id,SUM(quantity) total FROM storefront_reservations WHERE status IN ('reserved','consumed') AND product_id IN (SELECT value FROM json_each(?)) GROUP BY product_id`).all(json)){const value=map.get(row.product_id);if(value)value.committed=Number(row.total||0);}
    for(const row of db.prepare(`SELECT product_id,SUM(quantity) total FROM storefront_holds WHERE status='active' AND expires_at>? AND product_id IN (SELECT value FROM json_each(?)) GROUP BY product_id`).all(iso(),json)){const value=map.get(row.product_id);if(value)value.held=Number(row.total||0);}
    for(const value of map.values())value.total=value.committed+value.held;
    return map;
  }

  function mediaForProduct(productId, { limit = 12, balanced = false } = {}) {
    const rows = storefrontReadyMediaRows(store, productId).map(row => ({ ...row, decoded_attributes: decode(row.attributes, {}), decoded_provenance: sanitizeProvenance(decode(row.provenance, {})) }));
    const imagesByRequirement = new Map(rows.filter(row => row.media_type === 'image').map(row => [row.decoded_attributes.requirement_id || '', row]));
    const ordered = balanced ? balancedMedia(rows, limit) : rows.slice(0, limit);
    return ordered.map(row => {
      const poster = row.poster_path ? row : imagesByRequirement.get(row.decoded_attributes.requirement_id || '');
      const posterVariant = poster?.id === row.id && row.poster_path ? 'poster' : 'preview';
      return {
        media_id: row.id,
        media_type: row.media_type,
        mime_type: row.mime_type,
        status: row.status,
        readiness_state: 'ready',
        preview_state: row.media_type === 'image' || row.preview_path ? 'ready' : poster ? 'poster_only' : 'source_preview',
        url: `/v1/storefront/media/${encodeURIComponent(row.id)}?variant=preview`,
        poster_url: poster ? `/v1/storefront/media/${encodeURIComponent(poster.id)}?variant=${posterVariant}` : null,
        poster_media_id: poster?.id || null,
        attributes: row.decoded_attributes,
        provenance: row.decoded_provenance,
        observed_at: row.observed_at
      };
    });
  }

  function buyerProduct(item, { detail = false } = {}) {
    const reservations = reservationTruth(item.product_id);
    const available = Math.max(0, Number(item.inventory.licenseable || item.inventory.total || 0) - reservations.total);
    const offers = item.offers.filter(offer => offer.status === 'active').map(offer => {
      const eligibility = evaluateOfferEligibility(offer);
      const partyTruth = selectedOfferPartySnapshot(item, offer, eligibility);
      return ({
      offer_id: offer.id,
      offer_code: offer.offer_code,
      offer_type: offer.offer_type,
      price: offer.price,
      license_terms: offer.license_terms,
      seller: offer.parties?.seller || 'entity:the-hapa-protocol',
      parties: offer.parties,
      party_entities: offer.party_entities || {},
      party_truth: partyTruth,
      eligibility,
      territories: offer.territories || [],
      channel: offer.channel || {},
      valid_from: offer.valid_from || null,
      valid_to: offer.valid_to || null,
      availability: {
        status: eligibility.eligible && available > 0 ? (available <= 2 ? 'limited' : 'in_stock') : 'out_of_stock',
        available_units: available,
        reserved_units: reservations.committed,
        held_units: reservations.held,
        pool_id: offer.inventory_pool_id || offer.inventory?.pool_id,
        as_of: item.inventory.observed_at || null,
        reconciliation_state: item.inventory.reconciliation_state,
        semantics: item.inventory.semantics
      },
      truth: { price: offer.price?.truth_status || 'missing', product: 'source_backed', inventory: 'media_derived' }
    }); });
    const preview = mediaForProduct(item.product_id, { limit: detail ? 72 : 6, balanced: true });
    const primaryMedia = preview.find(media => media.media_type === 'image') || preview[0] || null;
    const motionPreview = preview.find(media => media.media_type === 'video') || null;
    return {
      product_id: item.product_id,
      sku: item.sku,
      name: item.name,
      description: item.description,
      brand: item.brand || 'The Hapa Protocol',
      taxonomy: item.taxonomy,
      groups: item.groups,
      rights: item.rights || [],
      inventory: { ...item.inventory, reserved: reservations.committed, held: reservations.held, available, state: available > 0 ? (available <= 2 ? 'limited' : 'in_stock') : 'out_of_stock', fulfillment_scope: 'versioned_complete_card_media_bundle', freshness: item.inventory.observed_at ? 'verified' : 'unknown' },
      offers,
      price: {
        min_amount_minor: offers.length ? Math.min(...offers.map(offer => Number(offer.price.amount_minor || 0))) : null,
        max_amount_minor: offers.length ? Math.max(...offers.map(offer => Number(offer.price.amount_minor || 0))) : null,
        currency: offers[0]?.price?.currency || 'USD',
        truth_status: offers[0]?.price?.truth_status || 'missing'
      },
      primary_media: primaryMedia,
      motion_preview: motionPreview,
      media: detail ? preview : undefined,
      provenance: detail ? sanitizeProvenance(item.provenance) : undefined
    };
  }

  function catalog(options = {}) {
    const sort = String(options.sort || 'featured');
    const offset = Math.max(0, Number(options.offset || 0));
    const limit = Math.min(Math.max(1, Number(options.limit || 48)), 96);
    const result = searchHapaCardCatalog(store, { ...options, offset: 0, limit: 10_000 });
    const reservations=reservationTruthBatch(result.items.map(item=>item.product_id));
    const pageItems=sortCatalogItems(result.items,sort,reservations).slice(offset,offset+limit);
    const products=pageItems.map(item=>buyerProduct(item));
    if (options.session_key) {
      const session = ensureSession(options.session_key);
      record(session, 'catalog_impression', 'catalog_page', `${offset}:${limit}`, { product_ids: products.map(product => product.product_id), query: cleanText(options.query || options.q, 160), sort, offset, limit });
    }
    return {
      ok: true,
      schema_version: 'hapa.storefront-catalog.v1',
      total: result.total,
      offset,
      limit,
      sort,
      products,
      facets: result.facets,
      merchandising: merchandising(products),
      inventory_readiness: storefrontMediaPortfolio(store),
      truth_boundary: 'source-backed products and media; fixture-reference prices; local test checkout'
    };
  }

  function product(productId, sessionKey = '') {
    const result = getHapaCardCatalogProduct(store, productId);
    if (!result.ok) return result;
    const item = buyerProduct(result.item, { detail: true });
    if (sessionKey) {
      const session = ensureSession(sessionKey);
      session.recently_viewed = [item.product_id, ...session.recently_viewed.filter(value => value !== item.product_id)].slice(0, MAX_RECENT);
      saveSession(session);
      record(session, 'product_viewed', 'product', item.product_id, { sku: item.sku });
    }
    return { ok: true, product: item, recommendations: recommend({ product_id: item.product_id, session_key: sessionKey, limit: 8 }).recommendations };
  }

  function recommend({ product_id = '', session_key = '', limit = 8 } = {}) {
    const anchorResult = product_id ? getHapaCardCatalogProduct(store, product_id) : null;
    const anchor = anchorResult?.ok ? anchorResult.item : null;
    const session = session_key ? ensureSession(session_key) : null;
    const all = searchHapaCardCatalog(store, { stock_state: 'in_stock', limit: 10_000 }).items;
    const contextIds = new Set([product_id, ...(session?.cart || []).map(line => line.product_id), ...(session?.recently_viewed || []).slice(0, 4)].filter(Boolean));
    const context = [anchor, ...[...contextIds].map(value => getHapaCardCatalogProduct(store, value)).filter(result => result?.ok).map(result => result.item)].filter(Boolean);
    const ranked = all.filter(item => !contextIds.has(item.product_id)).map(item => {
      let score = 0;
      const reasons = [];
      for (const source of context) {
        if (item.taxonomy.primary_category === source.taxonomy.primary_category) { score += 5; reasons.push(`Same ${human(item.taxonomy.primary_category)} category`); }
        if (item.taxonomy.source_family === source.taxonomy.source_family) { score += 2; reasons.push(`From ${human(item.taxonomy.source_family)}`); }
        const sharedGroups = item.groups.filter(group => source.groups.some(candidate => candidate.group_id === group.group_id));
        if (sharedGroups.length) { score += Math.min(4, sharedGroups.length * 2); reasons.push(`Shares ${sharedGroups[0].label}`); }
        const sharedTopics = (item.taxonomy.topics || []).filter(topic => (source.taxonomy.topics || []).includes(topic));
        if (sharedTopics.length) { score += Math.min(3, sharedTopics.length); reasons.push(`Related by ${sharedTopics[0]}`); }
      }
      score += Math.min(3, Number(item.inventory.total || 0) / 5);
      return { item, score, reasons: [...new Set(reasons)].slice(0, 3) };
    }).sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name)).slice(0, Math.max(1, Math.min(24, Number(limit || 8))));
    const recommendations = ranked.map(entry => ({ ...buyerProduct(entry.item), recommendation: { score: Number(entry.score.toFixed(2)), reasons: entry.reasons.length ? entry.reasons : ['Available now with rich Card media'] } }));
    if (session) record(session, 'recommendation_impression', 'recommendation_set', product_id || 'session', { strategy: 'deterministic-content-availability-v1', product_ids: recommendations.map(item => item.product_id), context_product_id: product_id || null });
    return {
      ok: true,
      strategy: 'deterministic-content-availability-v1',
      recommendations
    };
  }

  function predictiveSearch({ query = '', session_key = '', limit = 8 } = {}) {
    const q = cleanText(query, 120).toLowerCase();
    if (!q) return { ok: true, query: '', products: [], collections: [], queries: [] };
    const all = searchHapaCardCatalog(store, { limit: 10_000 }).items;
    const relational=rankRelationshipQuery(all,q,{limit});
    if(relational.interpretation.intent!=='lexical'){
      const products=relational.matches.map(row=>({...buyerProduct(row.card),match:{score:row.score,reasons:row.reasons,evidence_state:row.evidence_state,typed_edges:row.typed_edges,strategy:relational.interpretation.strategy}}));
      if(session_key){const session=ensureSession(session_key);record(session,'search_submitted','search',q,{result_count:products.length,strategy:relational.interpretation.strategy.id,strategy_version:relational.interpretation.strategy.version});}
      return{ok:true,schema_version:'hapa.storefront-predictive-search.v3',query,interpretation:relational.interpretation,products,collections:[],queries:[],counts:relational.counts,strategy_separation:relational.separation,no_results:products.length?null:{state:'no_typed_or_source_candidate',recovery:['Remove an anchor','Browse the relevant Card Universe','Inspect unsupported clauses'],unsupported_clauses:relational.interpretation.clauses.filter(clause=>!clause.supported)},external_writes:0,source_mutated:false};
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const ranked = all.map(item => {
      const fields = [item.name,item.sku,item.description,...(item.aliases||[]),...(item.taxonomy?.topics||[]),...(item.taxonomy?.tags||[]),item.taxonomy?.primary_category,...(item.taxonomy?.facets?.team||[])].filter(Boolean).map(value=>String(value).toLowerCase());
      let score = 0; const reasons=[];
      for(const token of tokens){
        const exact=fields.find(value=>value===token);const prefix=fields.find(value=>value.startsWith(token));const partial=fields.find(value=>value.includes(token));const fuzzy=fields.find(value=>value.split(/[^a-z0-9]+/).some(word=>editDistanceAtMostOne(word,token)));
        if(exact){score+=8;reasons.push(`Exact ${token}`);}else if(prefix){score+=6;reasons.push(`Starts with ${token}`);}else if(partial){score+=4;reasons.push(`Contains ${token}`);}else if(fuzzy){score+=2;reasons.push(`Close to ${token}`);}else score-=5;
      }
      if(item.inventory.total>0)score+=2;if(item.inventory.video>0)score+=1;
      return {item,score,reasons:[...new Set(reasons)]};
    }).filter(row=>row.score>0).sort((a,b)=>b.score-a.score||b.item.inventory.total-a.item.inventory.total||a.item.name.localeCompare(b.item.name)).slice(0,Math.max(1,Math.min(12,Number(limit||8))));
    const products=ranked.map(row=>({...buyerProduct(row.item),match:{score:row.score,reasons:row.reasons}}));
    const categoryCounts=new Map();for(const row of ranked){const key=row.item.taxonomy?.primary_category;if(key)categoryCounts.set(key,(categoryCounts.get(key)||0)+1);}
    const collections=[...categoryCounts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([id,count])=>({id,label:human(id),count,reason:`${count} matching Card${count===1?'':'s'}`}));
    const queryValues=ranked.flatMap(row=>[row.item.taxonomy?.primary_category,...(row.item.taxonomy?.topics||[])]).filter(value=>value&&String(value).toLowerCase().includes(tokens[0]));
    const queries=[...new Set(queryValues)].slice(0,6).map(value=>({query:String(value),label:human(value)}));
    if(session_key){const session=ensureSession(session_key);record(session,'search_submitted','search',q,{result_count:products.length,collection_count:collections.length});}
    return {ok:true,schema_version:'hapa.storefront-predictive-search.v3',query,interpretation:relational.interpretation,products,collections,queries,strategy_separation:{recommendation_lane:'lexical_fuzzy',lineage_lane:'typed_forge_lineage',merged:false},external_writes:0,source_mutated:false};
  }

  function hydrateProducts(ids = []) {
    const unique=[...new Set((ids||[]).map(String).filter(Boolean))].slice(0,200);
    const products=[];const missing=[];
    for(const productId of unique){const result=getHapaCardCatalogProduct(store,productId);if(result.ok)products.push(buyerProduct(result.item));else missing.push({product_id:productId,reason:'not_found'});}
    return {ok:true,products,missing};
  }

  function constellation(productId, sessionKey = '') {
    const anchor = product(productId, sessionKey);
    if(!anchor.ok)return anchor;
    const related=recommend({product_id:productId,session_key:sessionKey,limit:12}).recommendations;
    const nodes=[{id:anchor.product.product_id,label:anchor.product.name,kind:'card',truth_class:'source_backed',product:anchor.product}];
    const typed=[];
    for(const group of anchor.product.groups||[]){nodes.push({id:group.group_id,label:group.label,kind:group.group_type||'group',truth_class:'catalog_derivation'});typed.push({id:`lineage:member:${productId}:${group.group_id}`,source:productId,target:group.group_id,type:'member_of',truth_class:'derived',resolution_state:'resolved'});}
    for(const media of anchor.product.media||[]){nodes.push({id:media.media_id,label:human(media.attributes?.requirement_id||media.media_type),kind:`media_${media.media_type}`,truth_class:media.provenance?.truth_status||'source_backed'});typed.push({id:`lineage:asset:${media.media_id}`,source:media.media_id,target:productId,type:'asset_of',truth_class:media.provenance?.truth_status||'source_backed',resolution_state:'resolved'});if(media.media_type==='video'&&media.poster_media_id&&media.poster_media_id!==media.media_id)typed.push({id:`lineage:branch:${media.media_id}`,source:media.media_id,target:media.poster_media_id,type:'media_branch_of',truth_class:'catalog_derivation',resolution_state:'resolved'});}
    for(const item of related)nodes.push({id:item.product_id,label:item.name,kind:'recommended_card',truth_class:'recommendation_only',product:item});
    const recommendationEdges=related.map(item=>({id:`recommendation:${productId}:${item.product_id}`,source:productId,target:item.product_id,type:'similarity',label:item.recommendation?.reasons?.[0]||'Related',weight:item.recommendation?.score||1,truth_class:'recommendation_only',resolution_state:'resolved'}));
    const uniqueNodes=[...new Map(nodes.map(node=>[node.id,node])).values()];
    const atlas=buildTrueLineageAtlas({nodes:uniqueNodes,edges:[...typed,...recommendationEdges]},{root_id:productId,levels:3});
    return {ok:true,schema_version:'hapa.storefront-lineage-atlas.v1',anchor_id:productId,nodes:uniqueNodes,edges:atlas.typed_edges,recommendation_edges:atlas.recommendation_overlay,layout:atlas.layout,legend:atlas.legend,states:atlas.states,navigation:atlas.navigation,representations:atlas.representations,alternative:{tree:atlas.layout.nodes.map(item=>({node_id:item.node_id,level:item.level,order:item.order})),table:[...atlas.typed_edges,...atlas.recommendation_overlay]},truth_boundary:'typed source/catalog-derivation relationships; recommendation overlay isolated',external_writes:0,source_mutated:false};
  }

  function recordBuyerEvent(sessionKey,event={}) {
    const allowed=new Set(['media_preview_started','media_completed','collection_viewed','filter_applied','compare_opened','cart_opened','checkout_started','entitlement_media_opened',...MERCHANDISING_EVENT_TYPES]);
    const eventType=cleanText(event.event_type,80);
    if(!allowed.has(eventType))return {ok:false,error_code:'storefront_event_type_invalid',message:'Unsupported buyer event type.'};
    const session=ensureSession(sessionKey);record(session,eventType,cleanText(event.object_type,60),cleanText(event.object_id,180),MERCHANDISING_EVENT_TYPES.includes(eventType)?sanitizeMerchandisingPayload(event.payload):sanitizeEventPayload(event.payload));
    return {ok:true,event_type:eventType,privacy:'local attribution without payment secrets or filesystem paths'};
  }

  function sessionState(sessionKey = 'local-buyer') {
    const session = ensureSession(sessionKey);
    return { ok: true, session: publicSession(session, holdsForSession(session.id)), quote: quote(session.session_key) };
  }

  function mutateCollection(sessionKey, collection, action, productId) {
    const session = ensureSession(sessionKey);
    if (!['compare_items', 'wishlist'].includes(collection)) throw new Error('Unsupported Storefront collection.');
    const productResult = getHapaCardCatalogProduct(store, productId);
    if (!productResult.ok) return productResult;
    const max = collection === 'compare_items' ? MAX_COMPARE : 200;
    if (action === 'remove') session[collection] = session[collection].filter(value => value !== productId);
    else if (!session[collection].includes(productId)) {
      if (session[collection].length >= max) return { ok: false, error_code: `${collection}_limit_reached`, message: `${collection === 'compare_items' ? 'Compare' : 'Wishlist'} holds at most ${max} Cards.` };
      session[collection] = [...session[collection], productId];
    }
    saveSession(session);
    record(session, `${collection}_${action === 'remove' ? 'removed' : 'added'}`, 'product', productId);
    return { ok: true, session: publicSession(session, holdsForSession(session.id)) };
  }

  function holdsForSession(sessionId) {
    releaseExpiredHolds();
    return db.prepare(`SELECT id,product_id,offer_id,quantity,status,expires_at,created_at,updated_at FROM storefront_holds WHERE session_id=? AND status='active' AND expires_at>? ORDER BY created_at`).all(sessionId, iso());
  }

  function syncCartHolds(session) {
    releaseExpiredHolds();
    const now = iso();
    const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();
    const keys = new Set(session.cart.map(line => `${line.product_id}::${line.offer_id}`));
    for (const hold of db.prepare(`SELECT * FROM storefront_holds WHERE session_id=? AND status='active'`).all(session.id)) {
      if (!keys.has(`${hold.product_id}::${hold.offer_id}`)) db.prepare(`UPDATE storefront_holds SET status='released',updated_at=? WHERE id=?`).run(now, hold.id);
    }
    for (const line of session.cart) {
      const product = getHapaCardCatalogProduct(store, line.product_id);
      const capacity = Number(product.ok ? (product.item.inventory.licenseable || product.item.inventory.total || 0) : 0);
      const committed = committedReservationsFor(line.product_id);
      const otherHolds = activeHoldsFor(line.product_id, session.id);
      const quantity = Math.max(0, Math.min(Number(line.quantity || 0), capacity - committed - otherHolds));
      const existing = db.prepare(`SELECT * FROM storefront_holds WHERE session_id=? AND product_id=? AND offer_id=?`).get(session.id, line.product_id, line.offer_id);
      if (existing) db.prepare(`UPDATE storefront_holds SET quantity=?,status=?,expires_at=?,updated_at=? WHERE id=?`).run(quantity, quantity > 0 ? 'active' : 'released', expiresAt, now, existing.id);
      else if (quantity > 0) db.prepare(`INSERT INTO storefront_holds (id,session_id,product_id,offer_id,quantity,status,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,'active',?,?,?)`).run(id('storefront_hold'),session.id,line.product_id,line.offer_id,quantity,expiresAt,now,now);
    }
    return holdsForSession(session.id);
  }

  function mutateCart(sessionKey, input = {}) {
    const session = ensureSession(sessionKey);
    const action = String(input.action || 'add');
    if (action === 'clear') session.cart = [];
    else {
      const productResult = getHapaCardCatalogProduct(store, input.product_id || input.sku);
      if (!productResult.ok) return productResult;
      const product = productResult.item;
      const offer = product.offers.find(candidate => candidate.id === input.offer_id) || product.offers[0];
      if (!offer) return { ok: false, error_code: 'offer_not_found', message: 'No purchasable offer is available for this Card.' };
      const key = `${product.product_id}::${offer.id}`;
      const index = session.cart.findIndex(line => line.key === key);
      if (action === 'remove') {
        if (index >= 0) session.cart.splice(index, 1);
      } else {
        const quantity = positiveInt(input.quantity, index >= 0 ? session.cart[index].quantity : 1);
        const line = {
          key,
          product_id: product.product_id,
          sku: product.sku,
          offer_id: offer.id,
          offer_type: offer.offer_type,
          quantity,
          unit_price_minor: Number(offer.price.amount_minor || 0),
          currency: offer.price.currency || 'USD',
          price_truth: offer.price.truth_status || 'missing',
          license_terms: offer.license_terms,
          seller: offer.parties?.seller || 'entity:the-hapa-protocol',
          party_truth: selectedOfferPartySnapshot(product, offer, evaluateOfferEligibility(offer)),
          added_at: index >= 0 ? session.cart[index].added_at : iso()
        };
        if (index >= 0) session.cart[index] = line;
        else if (session.cart.length < MAX_CART_LINES) session.cart.push(line);
        else return { ok: false, error_code: 'cart_line_limit', message: `Cart supports up to ${MAX_CART_LINES} distinct offers.` };
      }
    }
    session.checkout = {};
    saveSession(session);
    const holds = syncCartHolds(session);
    record(session, `cart_${action}`, 'cart', session.id, { line_count: session.cart.length });
    return { ok: true, session: publicSession(session, holds), quote: quote(session.session_key) };
  }

  function quote(sessionKey = 'local-buyer', buyer = {}) {
    const session = ensureSession(sessionKey);
    const holds = syncCartHolds(session);
    const lines = session.cart.map(line => validateLine(line, session.id));
    const issues = lines.flatMap(line => line.issues.map(issue => ({ line_key: line.key, ...issue })));
    const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.current_unit_price_minor, 0);
    const region = cleanText(buyer.region || session.checkout?.buyer?.region || 'US-CA', 32);
    const tax = region === 'US-CA' ? Math.round(subtotal * 0.0825) : 0;
    return {
      ok: issues.every(issue => issue.severity !== 'blocking'),
      schema_version: 'hapa.storefront-quote.v1',
      session_id: session.id,
      lines,
      issues,
      totals: { currency: lines[0]?.currency || 'USD', subtotal_minor: subtotal, tax_minor: tax, fee_minor: 0, total_minor: subtotal + tax },
      tax: { region, truth_status: 'fixture_reference', rule_id: 'storefront-test-tax-v1' },
      payment_mode: 'deterministic_test_provider',
      external_writes: 0,
      holds,
      inventory_snapshot: storefrontMediaPortfolio(store),
      quoted_at: iso()
    };
  }

  function validateLine(line, sessionId = '') {
    const result = getHapaCardCatalogProduct(store, line.product_id);
    if (!result.ok) return { ...line, name: line.sku, current_unit_price_minor: line.unit_price_minor, available_units: 0, issues: [{ code: 'product_missing', severity: 'blocking', message: 'This Card is no longer available.' }] };
    const product = result.item;
    const offer = product.offers.find(candidate => candidate.id === line.offer_id && candidate.status === 'active');
    if (!offer) return { ...line, name: product.name, current_unit_price_minor: line.unit_price_minor, available_units: 0, issues: [{ code: 'offer_unavailable', severity: 'blocking', message: 'The selected license offer is unavailable.' }] };
    const reservations = reservationTruth(product.product_id, sessionId);
    const available = Math.max(0, Number(product.inventory.licenseable || product.inventory.total || 0) - reservations.total);
    const currentPrice = Number(offer.price.amount_minor || 0);
    const issues = [];
    if (currentPrice !== Number(line.unit_price_minor)) issues.push({ code: 'price_changed', severity: 'blocking', message: 'The price changed. Review and re-add this offer.', previous_minor: line.unit_price_minor, current_minor: currentPrice });
    if (line.quantity > available) issues.push({ code: 'insufficient_inventory', severity: 'blocking', message: `Only ${available} media-backed unit${available === 1 ? '' : 's'} remain.`, available_units: available });
    return { ...line, name: product.name, primary_media: mediaForProduct(product.product_id, { limit: 1 })[0] || null, current_unit_price_minor: currentPrice, available_units: available, inventory: { registered: product.inventory.registered, resolvable: product.inventory.resolvable, unresolved: product.inventory.unresolved, reconciliation_state: product.inventory.reconciliation_state, observed_at: product.inventory.observed_at, held_by_buyer: holdsForSession(sessionId).find(hold => hold.product_id===product.product_id && hold.offer_id===line.offer_id)?.quantity || 0 }, issues };
  }

  function saveCheckout(sessionKey, buyer = {}) {
    const session = ensureSession(sessionKey);
    const normalizedBuyer = {
      display_name: cleanText(buyer.display_name || buyer.name, 100),
      email: cleanText(buyer.email, 160).toLowerCase(),
      organization: cleanText(buyer.organization, 120),
      region: cleanText(buyer.region || 'US-CA', 32),
      accepted_test_terms: Boolean(buyer.accepted_test_terms)
    };
    const errors = [];
    if (!normalizedBuyer.display_name) errors.push({ field: 'display_name', message: 'Purchaser name is required.' });
    if (!/^\S+@\S+\.\S+$/.test(normalizedBuyer.email)) errors.push({ field: 'email', message: 'Enter a valid receipt email.' });
    if (!normalizedBuyer.accepted_test_terms) errors.push({ field: 'accepted_test_terms', message: 'Accept the test-mode terms to continue.' });
    session.checkout = { step: errors.length ? 'identity' : 'review', buyer: normalizedBuyer, errors, updated_at: iso() };
    saveSession(session);
    record(session, errors.length ? 'checkout_validation_failed' : 'checkout_review_ready', 'checkout', session.id, { error_fields: errors.map(error => error.field), line_count: session.cart.length });
    return { ok: errors.length === 0, checkout: session.checkout, quote: quote(session.session_key, normalizedBuyer) };
  }

  function placeOrder(sessionKey, input = {}) {
    const session = ensureSession(sessionKey);
    const idempotencyKey = cleanText(input.idempotency_key, 160);
    if (!idempotencyKey) return { ok: false, error_code: 'idempotency_key_required', message: 'An idempotency key is required.' };
    const existing = db.prepare('SELECT * FROM storefront_orders WHERE idempotency_key=?').get(idempotencyKey);
    if (existing && existing.session_id !== session.id) return { ok: false, error_code: 'idempotency_key_owner_conflict', message: 'That idempotency key belongs to another buyer session.', external_writes: 0 };
    if (existing) return { ok: true, idempotent_replay: true, order: decodeOrder(existing), entitlements: entitlements(existing.id) };
    const checkout = saveCheckout(sessionKey, input.buyer || session.checkout?.buyer || {});
    if (!checkout.ok) return { ok: false, error_code: 'buyer_validation_failed', checkout: checkout.checkout, quote: checkout.quote };
    const currentQuote = quote(sessionKey, checkout.checkout.buyer);
    if (!session.cart.length) return { ok: false, error_code: 'empty_cart', message: 'Add at least one Card before checkout.' };
    if (!currentQuote.ok) return { ok: false, error_code: 'quote_invalid', message: 'Resolve cart changes before placing the order.', quote: currentQuote };
    const scenario = cleanText(input.payment_scenario || 'success', 40);
    if (scenario !== 'success') {
      const retryable = ['timeout', 'cancelled'].includes(scenario);
      record(session, 'payment_failed', 'checkout', session.id, { scenario, retryable, external_writes: 0 });
      return { ok: false, error_code: `test_payment_${scenario}`, message: retryable ? 'The test payment did not finish. Your cart is safe to retry.' : 'The deterministic test payment was declined. No charge occurred.', retryable, external_writes: 0 };
    }
    const orderId = id('storefront_order');
    const orderNumber = `HAPA-${Date.now().toString(36).toUpperCase()}-${orderId.slice(-4).toUpperCase()}`;
    const now = iso();
    const payment = { provider: 'hapa-deterministic-test', mode: 'test', status: 'succeeded', reference: `test_${idempotencyKey.slice(0, 18)}`, external_writes: 0, processed_at: now };
    const fulfillment = { mode: 'local_digital_entitlement', status: 'fulfilled', lifecycle: [{ state: 'placed', at: now }, { state: 'allocated', at: now }, { state: 'packaging', at: now }, { state: 'fulfilled', at: now }], fulfilled_at: now };
    db.exec('BEGIN IMMEDIATE');
    try {
      const lockedQuote = quote(sessionKey, checkout.checkout.buyer);
      if (!lockedQuote.ok) {
        db.exec('ROLLBACK');
        return { ok: false, error_code: 'allocation_conflict', message: 'Inventory changed while the order was allocating. Your cart is safe to review.', quote: lockedQuote, external_writes: 0 };
      }
      const orderLines = lockedQuote.lines.map(line => ({
        ...line,
        party_truth: line.party_truth ? { ...structuredClone(line.party_truth), immutable_snapshot: true, captured_at: now } : null
      }));
      db.prepare(`INSERT INTO storefront_orders (id,order_number,session_id,idempotency_key,status,buyer,lines,totals,payment,fulfillment,truth,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(orderId, orderNumber, session.id, idempotencyKey, 'completed', encode(checkout.checkout.buyer), encode(orderLines), encode(lockedQuote.totals), encode(payment), encode(fulfillment), encode({ product: 'source_backed', price: 'fixture_reference', tax: 'fixture_reference', payment: 'deterministic_test', inventory: 'qualified_accessible_media', allocation: 'atomic', external_writes: 0 }), now, now);
      for (const line of orderLines) {
        db.prepare(`INSERT INTO storefront_reservations (id,order_id,product_id,offer_id,quantity,status,created_at) VALUES (?,?,?,?,?,'consumed',?)`)
          .run(id('storefront_reservation'), orderId, line.product_id, line.offer_id, line.quantity, now);
        const media = mediaForProduct(line.product_id, { limit: 10_000 }).map(item => ({ media_id: item.media_id, media_type: item.media_type, mime_type: item.mime_type, attributes: item.attributes, preview_url: item.url, original_url: `/v1/storefront/media/${encodeURIComponent(item.media_id)}?variant=original` }));
        if (!media.length) throw new Error(`No fulfillable media remains for ${line.product_id}.`);
        db.prepare(`INSERT INTO storefront_entitlements (id,order_id,product_id,offer_id,sku,license_terms,media_manifest,status,created_at) VALUES (?,?,?,?,?,?,?,'active',?)`)
          .run(id('storefront_entitlement'), orderId, line.product_id, line.offer_id, line.sku, encode(line.license_terms), encode(media), now);
      }
      db.prepare(`UPDATE storefront_holds SET status='consumed',updated_at=? WHERE session_id=? AND status='active'`).run(now, session.id);
      session.cart = [];
      session.checkout = { step: 'complete', order_id: orderId, completed_at: now };
      saveSession(session);
      record(session, 'order_completed', 'order', orderId, { order_number: orderNumber, total_minor: lockedQuote.totals.total_minor, external_writes: 0 });
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return { ok: true, idempotent_replay: false, order: decodeOrder(db.prepare('SELECT * FROM storefront_orders WHERE id=?').get(orderId)), entitlements: entitlements(orderId) };
  }

  function orders(sessionKey = 'local-buyer') {
    const session = ensureSession(sessionKey);
    return { ok: true, orders: db.prepare('SELECT * FROM storefront_orders WHERE session_id=? ORDER BY created_at DESC').all(session.id).map(decodeOrder) };
  }

  function order(orderId, sessionKey = 'local-buyer') {
    const session = ensureSession(sessionKey);
    const row = db.prepare('SELECT * FROM storefront_orders WHERE id=? AND session_id=?').get(orderId, session.id);
    if (!row) return { ok: false, error_code: 'order_not_found', message: 'Order was not found for this buyer session.' };
    record(session, 'receipt_viewed', 'order', row.id, { order_number: row.order_number });
    return { ok: true, order: decodeOrder(row), entitlements: entitlements(row.id) };
  }

  function ownedVault(sessionKey = 'local-buyer', options = {}) {
    const session = ensureSession(sessionKey);
    const rows = db.prepare(`SELECT e.*,o.order_number,o.created_at AS order_created_at,o.truth AS order_truth FROM storefront_entitlements e JOIN storefront_orders o ON o.id=e.order_id WHERE o.session_id=? ORDER BY e.created_at DESC,e.id`).all(session.id).map(row => ({
      entitlement: { ...row, license_terms: decode(row.license_terms, {}), media_manifest: decode(row.media_manifest, []) },
      order_id: row.order_id,
      order_number: row.order_number,
      order_created_at: row.order_created_at,
      order_truth: decode(row.order_truth, {})
    }));
    const products = rows.map(row => getHapaCardCatalogProduct(store, row.entitlement.product_id)).filter(result => result.ok).map(result => buyerProduct(result.item, { detail: true }));
    const discoverable = products.flatMap(item => recommend({ product_id: item.product_id, limit: 3 }).recommendations || []).filter((item,index,all) => all.findIndex(candidate => candidate.product_id === item.product_id) === index);
    const split = value => Array.isArray(value) ? value : String(value || '').split(',').map(item => item.trim()).filter(Boolean);
    return { ok: true, ...buildOwnedCapabilityVault({ entitlements: rows, products, discoverable, equipped_proposal_ids: split(options.equipped_proposal_ids), source_equipped_ids: split(options.source_equipped_ids) }) };
  }

  // ---- listing proposals: an owner proposes one of their Cards for sale at an asking price ----
  // Nothing is sold: no entitlement, order, reservation, offer or inventory row is touched, and
  // no proposal is shown to any buyer. An operator reviews proposals outside this flow.

  function listingProposalView(row) {
    const product = getHapaCardCatalogProduct(store, row.product_id);
    const entitlement = db.prepare('SELECT license_terms,status FROM storefront_entitlements WHERE id=?').get(row.entitlement_id);
    const license = decode(entitlement?.license_terms, {});
    const transferable = license.transferable === true;
    return {
      id: row.id,
      proposal_number: row.proposal_number,
      status: row.status,
      product_id: row.product_id,
      sku: row.sku,
      name: product.ok ? product.item.name : null,
      entitlement_id: row.entitlement_id,
      seller: decode(row.seller, {}),
      asking_price: { amount_minor: row.asking_price_minor, currency: row.currency, truth_status: 'seller_asking_price_unverified' },
      license: { license_type: license.license_type || null, transferable },
      // what would have to be true before this could ever become a listing
      requires: [...(transferable ? [] : ['license_transfer_permission']), 'operator_review'],
      truth: decode(row.truth, {}),
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }

  function proposeListing(sessionKey, input = {}) {
    const session = ensureSession(sessionKey);
    const key = cleanText(input.idempotency_key, 180);
    if (key.length < 8) return { ok: false, error_code: 'listing_idempotency_key_required', message: 'A listing proposal needs an idempotency key of at least 8 characters.' };
    const replay = db.prepare('SELECT * FROM storefront_listing_proposals WHERE idempotency_key=?').get(key);
    if (replay) {
      if (replay.session_id !== session.id) return { ok: false, error_code: 'listing_idempotency_conflict', message: 'That idempotency key belongs to another buyer session.' };
      return { ok: true, idempotent_replay: true, proposal: listingProposalView(replay), external_writes: 0 };
    }
    const productId = cleanText(input.product_id, 220);
    const entitlement = db.prepare(`SELECT e.*,o.totals AS order_totals FROM storefront_entitlements e JOIN storefront_orders o ON o.id=e.order_id WHERE o.session_id=? AND e.product_id=? AND e.status='active' ORDER BY e.created_at,e.id LIMIT 1`).get(session.id, productId);
    if (!entitlement) return { ok: false, error_code: 'listing_requires_ownership', message: 'Only a Card this buyer owns can be proposed for listing.' };
    const amount = input.asking_price_minor;
    if (!Number.isInteger(amount) || amount < LISTING_PRICE_MINOR.min || amount > LISTING_PRICE_MINOR.max) return { ok: false, error_code: 'listing_price_invalid', message: 'Name an asking price between 1.00 and 100,000.00.' };
    const currency = cleanText(decode(entitlement.order_totals, {}).currency, 3) || 'USD';
    if (input.currency !== undefined && cleanText(input.currency, 3) !== currency) return { ok: false, error_code: 'listing_currency_invalid', message: `This Card was bought in ${currency}; propose a price in ${currency}.` };
    const sellerName = cleanText(input.seller?.display_name, 100);
    if (!sellerName) return { ok: false, error_code: 'listing_seller_required', message: 'Name the seller.' };
    const open = db.prepare(`SELECT * FROM storefront_listing_proposals WHERE entitlement_id=? AND status='proposed'`).get(entitlement.id);
    if (open) return { ok: false, error_code: 'listing_conflict_already_proposed', message: 'This Card already has an open listing proposal. Withdraw it before proposing again.', proposal: listingProposalView(open) };
    const proposalId = id('storefront_listing_proposal');
    const now = iso();
    db.prepare(`INSERT INTO storefront_listing_proposals (id,proposal_number,session_id,idempotency_key,entitlement_id,product_id,sku,seller,asking_price_minor,currency,status,truth,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(proposalId, `LIST-${Date.now().toString(36).toUpperCase()}-${proposalId.slice(-4).toUpperCase()}`, session.id, key, entitlement.id, productId, entitlement.sku, encode({ display_name: sellerName }), amount, currency, 'proposed', encode(LISTING_PROPOSAL_TRUTH), now, now);
    record(session, 'listing_proposed', 'listing_proposal', proposalId, { product_id: productId, asking_price_minor: amount, currency });
    return { ok: true, idempotent_replay: false, proposal: listingProposalView(db.prepare('SELECT * FROM storefront_listing_proposals WHERE id=?').get(proposalId)), external_writes: 0 };
  }

  function listingProposals(sessionKey = 'local-buyer') {
    const session = ensureSession(sessionKey);
    const rows = db.prepare('SELECT * FROM storefront_listing_proposals WHERE session_id=? ORDER BY created_at DESC,id').all(session.id);
    return { ok: true, proposals: rows.map(listingProposalView), truth_boundary: 'seller proposals only; nothing is listed, sold or transferred', external_writes: 0 };
  }

  function withdrawListing(sessionKey, proposalId) {
    const session = ensureSession(sessionKey);
    const row = db.prepare('SELECT * FROM storefront_listing_proposals WHERE id=? AND session_id=?').get(cleanText(proposalId, 120), session.id);
    if (!row) return { ok: false, error_code: 'listing_proposal_not_found', message: 'Listing proposal was not found for this buyer session.' };
    if (row.status === 'proposed') {
      db.prepare(`UPDATE storefront_listing_proposals SET status='withdrawn',updated_at=? WHERE id=?`).run(iso(), row.id);
      record(session, 'listing_withdrawn', 'listing_proposal', row.id, { product_id: row.product_id });
    }
    return { ok: true, already_withdrawn: row.status !== 'proposed', proposal: listingProposalView(db.prepare('SELECT * FROM storefront_listing_proposals WHERE id=?').get(row.id)), external_writes: 0 };
  }

  function entitlements(orderId) {
    const order = db.prepare('SELECT lines FROM storefront_orders WHERE id=?').get(orderId);
    const lines = decode(order?.lines, []);
    return db.prepare('SELECT * FROM storefront_entitlements WHERE order_id=? ORDER BY created_at').all(orderId).map(row => ({
      ...row,
      license_terms: decode(row.license_terms, {}),
      media_manifest: decode(row.media_manifest, []),
      party_truth: structuredClone(lines.find(line => line.product_id === row.product_id && line.offer_id === row.offer_id)?.party_truth || null)
    }));
  }

  function events({ event_type = '', limit = 200 } = {}) {
    return { ok: true, privacy: 'local aggregate events; no payment secrets', events: db.prepare(`SELECT * FROM storefront_events WHERE (?='' OR event_type=?) ORDER BY created_at DESC LIMIT ?`).all(event_type, event_type, Math.min(1000, Number(limit || 200))).map(row => ({ ...row, payload: decode(row.payload, {}) })) };
  }

  function merchandisingOutcomes(options={}){const limit=Math.max(1,Math.min(2000,Number(options.limit||1000))),types=JSON.stringify(MERCHANDISING_EVENT_TYPES),rows=db.prepare(`SELECT id,event_type,object_type,object_id,payload,created_at FROM storefront_events WHERE event_type IN (SELECT value FROM json_each(?)) ORDER BY created_at DESC,id DESC LIMIT ?`).all(types,limit);return buildMerchandisingOutcomeCockpit(rows,options);}
  function deleteMerchandisingEvents({before='',event_type=''}={}){const cutoff=before&&Number.isFinite(Date.parse(before))?new Date(before).toISOString():iso();if(event_type&&!MERCHANDISING_EVENT_TYPES.includes(event_type))return{ok:false,error_code:'event_type_not_deletable',message:'Only privacy-safe merchandising outcome events can be deleted here.'};const types=JSON.stringify(event_type?[event_type]:MERCHANDISING_EVENT_TYPES),result=db.prepare(`DELETE FROM storefront_events WHERE event_type IN (SELECT value FROM json_each(?)) AND created_at<?`).run(types,cutoff);return{ok:true,deleted:Number(result.changes||0),before:cutoff,event_type:event_type||'all_merchandising_outcomes',retention:'explicit local deletion',source_mutated:false,commerce_mutated:false,external_writes:0};}
  function orderMissionControl(){const orderRows=db.prepare('SELECT * FROM storefront_orders ORDER BY created_at DESC,id').all().map(decodeOrder),entitlementRows=db.prepare('SELECT * FROM storefront_entitlements ORDER BY created_at,id').all().map(row=>({...row,license_terms:decode(row.license_terms,{}),media_manifest:decode(row.media_manifest,[])})),eventRows=db.prepare(`SELECT id,event_type,object_id,payload,created_at FROM storefront_events WHERE event_type IN ('checkout_validation_failed','checkout_review_ready','payment_failed','order_completed') ORDER BY created_at,id`).all(),factRows=db.prepare('SELECT * FROM storefront_order_lifecycle_facts ORDER BY created_at,id').all().map(row=>({...row,payload:decode(row.payload,{})}));return buildOrderMissionControl({orders:orderRows,entitlements:entitlementRows,events:eventRows,facts:factRows});}
  function recordOrderLifecycleFact(sessionKey,input={}){const session=ensureSession(sessionKey),orderRow=db.prepare('SELECT * FROM storefront_orders WHERE id=? AND session_id=?').get(input.order_id,session.id);if(!orderRow)return{ok:false,error_code:'order_not_found',message:'Order was not found for this buyer session.'};const order=decodeOrder(orderRow),rawLine=(order.lines||[]).find(row=>`${order.id}::${row.product_id}::${row.offer_id}`===input.line_key),line=rawLine?{line_id:input.line_key,quantity:Number(rawLine.quantity||0),receipt_total_minor:Number(rawLine.current_unit_price_minor||rawLine.unit_price_minor||0)*Number(rawLine.quantity||0),currency:rawLine.currency||order.totals?.currency||'USD'}:null;let fact;try{fact=validateOrderLifecycleFact(input,line)}catch(error){return{ok:false,error_code:error.message,message:'Lifecycle fact failed reconciliation before persistence.',external_writes:0}}const existing=db.prepare('SELECT * FROM storefront_order_lifecycle_facts WHERE idempotency_key=?').get(fact.idempotency_key);if(existing)return{ok:true,idempotent_replay:true,fact:{...existing,payload:decode(existing.payload,{})},external_writes:0};const factId=id('storefront_order_fact'),now=iso();db.prepare(`INSERT INTO storefront_order_lifecycle_facts (id,idempotency_key,fact_type,order_id,line_key,reference_id,state,quantity,amount_minor,currency,requested_at,promised_at,actual_at,truth_class,payload,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(factId,fact.idempotency_key,fact.fact_type,order.id,fact.line_key||null,fact.reference_id,fact.state,fact.quantity,fact.amount_minor,fact.currency,fact.requested_at||null,fact.promised_at||null,fact.actual_at||null,fact.truth_class,encode(fact.payload),now);return{ok:true,idempotent_replay:false,fact:{id:factId,...fact,order_id:order.id,created_at:now},authority:'evidence_only_no_execution',external_writes:0};}

  function namedDeckState(sessionKey = 'local-buyer') {
    const session=ensureSession(sessionKey);const row=db.prepare('SELECT state,state_checksum,updated_at FROM storefront_named_deck_states WHERE session_id=?').get(session.id);
    const state=row?decode(row.state,createEmptyNamedDeckState()):createEmptyNamedDeckState();
    return {ok:true,contract_id:'hapa.storefront-named-decks.v1',session_key:session.session_key,state,state_checksum:row?.state_checksum||deckStateChecksum(state),updated_at:row?.updated_at||null,external_writes:0};
  }

  function namedDeckCommand(sessionKey='local-buyer',input={}){
    const session=ensureSession(sessionKey);const command={...structuredClone(input),idempotency_key:cleanText(input.idempotency_key||`deck-command:${randomUUID()}`,180),actor:input.actor||{actor_id:`buyer:${session.id}`,actor_type:'human'},reason:cleanText(input.reason||`Storefront Deck ${input.type||'change'}`,240),occurred_at:input.occurred_at||iso()};
    db.exec('BEGIN IMMEDIATE');
    try{const row=db.prepare('SELECT state FROM storefront_named_deck_states WHERE session_id=?').get(session.id);const current=row?decode(row.state,createEmptyNamedDeckState()):createEmptyNamedDeckState();const applied=applyNamedDeckCommand(current,command);const encoded=encode(applied.state),checksum=deckStateChecksum(applied.state),updatedAt=iso();db.prepare(`INSERT INTO storefront_named_deck_states (session_id,contract_id,state,state_checksum,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET state=excluded.state,state_checksum=excluded.state_checksum,updated_at=excluded.updated_at`).run(session.id,'hapa.named-deck-state.v1',encoded,checksum,updatedAt);record(session,'named_deck_command','buyer_deck',applied.result.deck_id,{command_type:command.type,revision_id:applied.result.current_revision_id||applied.result.revision_id||null,replayed:applied.replayed,external_writes:0});db.exec('COMMIT');return {ok:true,...applied,state_checksum:checksum,updated_at:updatedAt};}catch(error){db.exec('ROLLBACK');return {ok:false,error_code:'named_deck_command_rejected',message:error.message,external_writes:0};}
  }

  function namedDeckCompare(sessionKey='local-buyer',input={}){const current=namedDeckState(sessionKey);try{return {ok:true,comparison:compareNamedDeckRevisions(current.state,input),external_writes:0};}catch(error){return {ok:false,error_code:'named_deck_compare_rejected',message:error.message,external_writes:0};}}

  function mediaList(productId, { media_type = '', offset = 0, limit = 72 } = {}) {
    const all = mediaForProduct(productId, { limit: 10_000 }).filter(media => !media_type || media.media_type === media_type);
    const start = Math.max(0, Number(offset || 0));
    const pageSize = Math.max(1, Math.min(200, Number(limit || 72)));
    return { ok: true, schema_version: 'hapa.storefront-media-page.v2', product_id: productId, media_type: media_type || null, total: all.length, offset: start, limit: pageSize, media: all.slice(start, start + pageSize), counts: Object.fromEntries(['image','video','model','audio','document','other'].map(type => [type, all.filter(item => item.media_type===type).length])) };
  }

  function mediaRecord(mediaId, { variant = 'preview', session_key = '' } = {}) {
    reconcileStorefrontMediaReadiness(store);
    const row = db.prepare(`SELECT u.id,u.product_id,u.media_type,u.status,r.mime_type,r.resolved_path,r.preview_path,r.poster_path,r.preview_ready,r.licenseable,r.reason_code,r.attributes,r.provenance,r.observed_at FROM card_media_units u JOIN card_media_readiness r ON r.media_id=u.id WHERE u.id=? AND u.status='assignable' AND r.accessible=1`).get(mediaId);
    if (!row) return { ok: false, error_code: 'storefront_media_not_found', message: 'Storefront media is unavailable or unresolved.' };
    const requested = String(variant || 'preview');
    if (requested === 'original') {
      const session = session_key ? ensureSession(session_key) : null;
      const entitled = session ? sessionOwnsMedia(session.id, mediaId) : false;
      if (!entitled) return { ok: false, error_code: 'storefront_media_entitlement_required', message: 'An active buyer entitlement is required for the original media.' };
    }
    if (requested === 'preview' && row.media_type === 'video' && !row.preview_path) return { ok: false, error_code: 'storefront_media_preview_not_ready', message: 'A buyer-safe preview is not ready for this video. The source original remains protected.' };
    const selectedPath = requested === 'poster' ? (row.poster_path || row.resolved_path) : requested === 'preview' ? (row.preview_path || row.resolved_path) : row.resolved_path;
    return { ok: true, media: { id: row.id, product_id: row.product_id, media_type: row.media_type, mime_type: requested === 'preview' && row.preview_path ? 'video/mp4' : row.mime_type, status: row.status, source_path: selectedPath, variant: requested, preview_ready: Boolean(row.preview_ready), licenseable: Boolean(row.licenseable), reason_code: row.reason_code, attributes: decode(row.attributes, {}), provenance: sanitizeProvenance(decode(row.provenance, {})), observed_at: row.observed_at } };
  }

  function sessionOwnsMedia(sessionId, mediaId) {
    const orders = db.prepare(`SELECT e.media_manifest FROM storefront_entitlements e JOIN storefront_orders o ON o.id=e.order_id WHERE o.session_id=? AND e.status='active'`).all(sessionId);
    return orders.some(row => decode(row.media_manifest, []).some(media => media.media_id === mediaId));
  }

  return {
    contract: () => ({ ok: true, schema_version: 'hapa.storefront.v2', payment_mode: 'deterministic_test_provider', external_writes: 0, inventory_semantics: 'one qualified accessible media record backs one Card-license capacity unit; one purchase grants a versioned complete Card media bundle', media_access: { preview: 'buyer-safe local preview', original: 'active entitlement required' }, limits: { cart_lines: MAX_CART_LINES, compare_items: MAX_COMPARE, recent_items: MAX_RECENT, hold_minutes: HOLD_MINUTES, product_media_page: 72 }, performance:{contract_id:'hapa.storefront.expanded-catalog-performance.v1',budgets:STOREFRONT_PERFORMANCE_BUDGETS,strategies:STOREFRONT_SCALE_STRATEGIES}, event_types: ['catalog_impression','product_viewed','media_preview_started','media_completed','search_submitted','filter_applied','recommendation_impression','recommendation_clicked','compare_items_added','wishlist_added','cart_add','cart_update','cart_remove','checkout_review_ready','checkout_validation_failed','payment_failed','order_completed','receipt_viewed','entitlement_media_opened','listing_proposed','listing_withdrawn'], truth_boundary: 'qualified accessible source media, fixture prices/tax, entitlement-gated originals, atomic local test checkout' }),
    catalog,
    product,
    recommend,
    predictiveSearch,
    hydrateProducts,
    constellation,
    recordBuyerEvent,
    session: sessionState,
    cart: mutateCart,
    collection: mutateCollection,
    quote,
    checkout: saveCheckout,
    placeOrder,
    orders,
    order,
    ownedVault,
    proposeListing,
    listingProposals,
    withdrawListing,
    events,
    merchandisingOutcomes,
    deleteMerchandisingEvents,
    orderMissionControl,
    recordOrderLifecycleFact,
    namedDeckState,
    namedDeckCommand,
    namedDeckCompare,
    mediaRecord,
    mediaList,
    readiness: options => ({ ok: true, ...storefrontMediaPortfolio(store, options) })
  };
}

function publicSession(session, holds = []) {
  return {
    session_key: session.session_key,
    cart: session.cart,
    compare_items: session.compare_items,
    wishlist: session.wishlist,
    recently_viewed: session.recently_viewed,
    checkout: session.checkout,
    holds,
    updated_at: session.updated_at
  };
}

function decodeOrder(row) {
  return { ...row, buyer: decode(row.buyer, {}), lines: decode(row.lines, []), totals: decode(row.totals, {}), payment: decode(row.payment, {}), fulfillment: decode(row.fulfillment, {}), truth: decode(row.truth, {}) };
}

function sanitizeProvenance(value = {}) {
  const safe = { ...value };
  delete safe.source_path;
  delete safe.source_record_path;
  delete safe.path;
  delete safe.uri;
  return safe;
}

function deckStateChecksum(value){return `sha256:${createHash('sha256').update(JSON.stringify(value)).digest('hex')}`;}

function human(value) {
  return String(value || '').replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

function evaluateOfferEligibility(offer, { region = 'US-CA', channel = 'local_storefront', at = new Date() } = {}) {
  const reasons = [];
  const when = at instanceof Date ? at : new Date(at);
  if (offer.valid_from && when < new Date(offer.valid_from)) reasons.push({ code: 'offer_not_started', message: `Offer begins ${offer.valid_from}.` });
  if (offer.valid_to && when > new Date(offer.valid_to)) reasons.push({ code: 'offer_expired', message: `Offer ended ${offer.valid_to}.` });
  const territories = Array.isArray(offer.territories) ? offer.territories : [];
  if (territories.length && !territories.some(value => ['*','global','worldwide','all'].includes(String(value).toLowerCase())) && !territories.includes(region) && !territories.includes(region.split('-')[0])) reasons.push({ code: 'territory_unavailable', message: `Offer is unavailable in ${region}.` });
  const channels = Array.isArray(offer.channel) ? offer.channel : (offer.channel?.channels || offer.channel?.allowed || []);
  if (channels.length && !channels.includes('*') && !channels.includes(channel) && !channels.includes('storefront')) reasons.push({ code: 'channel_unavailable', message: 'Offer is unavailable in this Storefront channel.' });
  return { eligible: reasons.length === 0, region, channel, evaluated_at: when.toISOString(), reasons };
}

function selectedOfferPartySnapshot(product, offer, eligibility) {
  const evidenceFor = (value = {}, fallback = {}) => ({
    truth_status: value.provenance?.truth_status || fallback.provenance?.truth_status || 'unknown',
    source: value.provenance?.source || fallback.provenance?.source || product.provenance?.source_family || 'catalog_projection',
    observed_at: value.provenance?.observed_at || fallback.provenance?.observed_at || product.provenance?.source_updated_at || product.provenance?.source_created_at || null
  });
  const roles = Object.fromEntries(['brand','manufacturer','distributor','seller'].map(role => {
    const entity = offer.party_entities?.[role];
    return [role, entity?.entity_id ? {
      state: 'known', entity_id: entity.entity_id, display_name: entity.display_name || entity.entity_id,
      entity_kind: entity.entity_kind || 'entity', evidence: [evidenceFor(entity, offer)]
    } : {
      state: 'unknown', entity_id: null, display_name: null, entity_kind: null,
      candidates: [], evidence: [evidenceFor(offer)]
    }];
  }));
  const right = (product.rights || []).find(item => item.status === 'active' && item.right_type === 'rights_owner') || (product.rights || [])[0];
  const rightsOwner = right?.entity_id ? {
    state: 'known', entity_id: right.entity_id, display_name: right.display_name || right.entity_id,
    entity_kind: right.entity_kind || 'rights_owner', evidence: [evidenceFor(right, offer)]
  } : { state: 'unknown', entity_id: null, display_name: null, entity_kind: null, candidates: [], evidence: [evidenceFor(product.provenance || {}, offer)] };
  return {
    contract_id: 'hapa.storefront-selected-offer-party-snapshot.v1',
    offer_id: offer.id, product_id: product.product_id, roles, rights_owner: rightsOwner,
    eligibility: {
      state: eligibility.eligible ? 'eligible' : 'ineligible', region: eligibility.region, channel: eligibility.channel,
      evaluated_at: eligibility.evaluated_at, reasons: eligibility.reasons, evidence: [evidenceFor(offer)]
    },
    source_authorship: {
      state: product.provenance?.source_family ? 'known' : 'unknown',
      display_name: product.provenance?.source_family ? human(product.provenance.source_family) : null,
      source_contract: product.provenance?.source_contract || null,
      evidence: [evidenceFor(product.provenance || {}, offer)]
    },
    captured_at: eligibility.evaluated_at,
    immutable_snapshot: false,
    external_writes: 0
  };
}

function balancedMedia(rows, limit = 72) {
  const max = Math.max(1, Math.min(500, Number(limit || 72)));
  const buckets = new Map();
  for (const row of rows) {
    if (!buckets.has(row.media_type)) buckets.set(row.media_type, []);
    buckets.get(row.media_type).push(row);
  }
  const selected = [];
  const identities = new Set();
  const take = row => { if (row && !identities.has(row.id) && selected.length < max) { identities.add(row.id); selected.push(row); } };
  for (const type of ['image','video','model','audio','document','other']) take(buckets.get(type)?.[0]);
  const representative = [...rows].sort((a,b) => {
    const aa=a.decoded_attributes||{}, bb=b.decoded_attributes||{};
    const ar=(aa.width&&aa.height?1:0)+(aa.requirement_id?1:0)+(a.preview_path?2:0);
    const br=(bb.width&&bb.height?1:0)+(bb.requirement_id?1:0)+(b.preview_path?2:0);
    return br-ar || a.id.localeCompare(b.id);
  });
  for (const row of representative) take(row);
  return selected;
}

function editDistanceAtMostOne(a,b){
  if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,diff=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++diff>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}
  return diff+(i<a.length||j<b.length?1:0)<=1;
}

function sanitizeEventPayload(payload={}){
  const safe={};for(const [key,value] of Object.entries(payload&&typeof payload==='object'?payload:{})){if(/path|token|secret|payment|email/i.test(key))continue;if(['string','number','boolean'].includes(typeof value))safe[key]=typeof value==='string'?value.slice(0,240):value;else if(Array.isArray(value))safe[key]=value.slice(0,20).map(item=>String(item).slice(0,120));}
  return safe;
}

function sortProducts(products, sort) {
  const rows = [...products];
  if (sort === 'price_asc') rows.sort((a, b) => (a.price.min_amount_minor ?? Infinity) - (b.price.min_amount_minor ?? Infinity) || a.name.localeCompare(b.name));
  else if (sort === 'price_desc') rows.sort((a, b) => (b.price.min_amount_minor ?? -1) - (a.price.min_amount_minor ?? -1) || a.name.localeCompare(b.name));
  else if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === 'availability') rows.sort((a, b) => b.inventory.available - a.inventory.available || a.name.localeCompare(b.name));
  else rows.sort((a, b) => (b.inventory.image + b.inventory.video * 2 + b.inventory.model * 3) - (a.inventory.image + a.inventory.video * 2 + a.inventory.model * 3) || a.name.localeCompare(b.name));
  return rows;
}

function sortCatalogItems(items,sort,reservations=new Map()){
  const rows=[...items],available=item=>Math.max(0,Number(item.inventory?.licenseable||item.inventory?.total||0)-Number(reservations.get(item.product_id)?.total||0)),price=item=>item.offer_summary?.min_price_minor;
  if(sort==='price_asc')rows.sort((a,b)=>(price(a)??Infinity)-(price(b)??Infinity)||a.name.localeCompare(b.name));
  else if(sort==='price_desc')rows.sort((a,b)=>(price(b)??-1)-(price(a)??-1)||a.name.localeCompare(b.name));
  else if(sort==='name')rows.sort((a,b)=>a.name.localeCompare(b.name));
  else if(sort==='availability')rows.sort((a,b)=>available(b)-available(a)||a.name.localeCompare(b.name));
  else rows.sort((a,b)=>(Number(b.inventory.image)+Number(b.inventory.video)*2+Number(b.inventory.model)*3)-(Number(a.inventory.image)+Number(a.inventory.video)*2+Number(a.inventory.model)*3)||a.name.localeCompare(b.name));
  return rows;
}

function merchandising(products) {
  const available = products.filter(product => product.inventory.available > 0);
  return {
    featured: available.slice(0, 6).map(product => product.product_id),
    media_rich: [...available].sort((a, b) => b.inventory.total - a.inventory.total).slice(0, 8).map(product => product.product_id),
    motion_ready: available.filter(product => product.inventory.video > 0).slice(0, 8).map(product => product.product_id),
    three_d_ready: available.filter(product => product.inventory.model > 0).slice(0, 8).map(product => product.product_id)
  };
}
