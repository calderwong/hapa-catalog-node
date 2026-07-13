import { storefrontMediaPortfolio, storefrontMediaReadinessByProduct, storefrontPrimaryMediaByProduct } from './storefront-media-readiness.mjs';

function decode(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function addCount(target, key) {
  if (!key) return;
  target[key] = (target[key] || 0) + 1;
}

function includesText(value, query) {
  return String(value || '').toLowerCase().includes(query);
}

export function searchHapaCardCatalog(store, options = {}) {
  const started = performance.now();
  const db = store.db;
  const candidateIds = Array.isArray(options.candidate_product_ids) ? [...new Set(options.candidate_product_ids.map(String).filter(Boolean))] : null;
  const candidateJson = JSON.stringify(candidateIds || []);
  const candidateFilter = candidateIds === null ? 0 : 1;
  const readinessByProduct = storefrontMediaReadinessByProduct(store, { productIds: candidateIds });
  const rows = db.prepare(`
    SELECT p.id AS product_id, p.name, p.brand, p.category, p.lifecycle, p.taxonomy, p.attributes, p.provenance,
           s.id AS sku_id, s.sku, s.status AS sku_status, s.price AS compatibility_price,
           mp.id AS pool_id, mp.image_units, mp.video_units, mp.model_units, mp.audio_units, mp.document_units, mp.other_units, mp.total_units, mp.observed_at, mp.reconciliation_status
    FROM products p
    JOIN skus s ON s.product_id = p.id
    JOIN card_media_pools mp ON mp.product_id = p.id AND mp.sku_id = s.id
    WHERE p.id LIKE 'hapa-card:%'
      AND (? = 0 OR p.id IN (SELECT value FROM json_each(?)))
    ORDER BY p.name, s.sku
  `).all(candidateFilter, candidateJson);
  const offersByProduct = new Map();
  for (const row of db.prepare('SELECT * FROM card_offers WHERE (? = 0 OR product_id IN (SELECT value FROM json_each(?))) ORDER BY product_id, offer_type').all(candidateFilter, candidateJson)) {
    const offer = { ...row, channel: decode(row.channel, {}), price: decode(row.price, {}), license_terms: decode(row.license_terms, {}), inventory: decode(row.inventory_cache, {}), party_assignment_ids: decode(row.party_assignment_ids, {}), territories: decode(row.territories, []), attributes: decode(row.attributes, {}), provenance: decode(row.provenance, {}) };
    if (!offersByProduct.has(row.product_id)) offersByProduct.set(row.product_id, []);
    offersByProduct.get(row.product_id).push(offer);
  }
  const groupsByProduct = new Map();
  for (const row of db.prepare(`SELECT m.product_id, g.id, g.label, g.group_type FROM card_product_group_memberships m JOIN card_product_groups g ON g.id=m.group_id WHERE (? = 0 OR m.product_id IN (SELECT value FROM json_each(?))) ORDER BY g.id`).all(candidateFilter, candidateJson)) {
    if (!groupsByProduct.has(row.product_id)) groupsByProduct.set(row.product_id, []);
    groupsByProduct.get(row.product_id).push({ group_id: row.id, label: row.label, group_type: row.group_type });
  }
  const partiesByOffer = new Map();
  const partyEntitiesByOffer = new Map();
  for (const row of db.prepare(`SELECT a.offer_id,a.role,a.entity_id,a.effective_from,a.effective_to,a.territories,a.channels,a.provenance,
    e.display_name,e.legal_name,e.entity_kind,e.status entity_status,e.identifiers,e.attributes entity_attributes,e.provenance entity_provenance
    FROM card_offer_party_assignments a JOIN card_commerce_entities e ON e.id=a.entity_id
    JOIN card_offers o ON o.id=a.offer_id WHERE a.status=? AND (? = 0 OR o.product_id IN (SELECT value FROM json_each(?)))`).all('active', candidateFilter, candidateJson)) {
    if (!partiesByOffer.has(row.offer_id)) partiesByOffer.set(row.offer_id, {});
    partiesByOffer.get(row.offer_id)[row.role] = row.entity_id;
    if (!partyEntitiesByOffer.has(row.offer_id)) partyEntitiesByOffer.set(row.offer_id, {});
    partyEntitiesByOffer.get(row.offer_id)[row.role] = { entity_id: row.entity_id, display_name: row.display_name, legal_name: row.legal_name, entity_kind: row.entity_kind, status: row.entity_status, effective_from: row.effective_from, effective_to: row.effective_to, territories: decode(row.territories, []), channels: decode(row.channels, []), identifiers: decode(row.identifiers, {}), attributes: decode(row.entity_attributes, {}), provenance: decode(row.entity_provenance, {}) };
  }
  const rightsByProduct = new Map();
  for (const row of db.prepare(`SELECT r.*,e.display_name,e.legal_name,e.entity_kind FROM card_product_rights r JOIN card_commerce_entities e ON e.id=r.entity_id WHERE r.status='active' AND (? = 0 OR r.product_id IN (SELECT value FROM json_each(?))) ORDER BY r.product_id,r.right_type`).all(candidateFilter, candidateJson)) {
    if (!rightsByProduct.has(row.product_id)) rightsByProduct.set(row.product_id, []);
    rightsByProduct.get(row.product_id).push({ right_id: row.id, right_type: row.right_type, entity_id: row.entity_id, display_name: row.display_name, legal_name: row.legal_name, entity_kind: row.entity_kind, effective_from: row.effective_from, effective_to: row.effective_to, territories: decode(row.territories, []), provenance: decode(row.provenance, {}) });
  }

  let items = rows.map(row => {
    const taxonomy = decode(row.taxonomy, {});
    const attributes = decode(row.attributes, {});
    const offers = (offersByProduct.get(row.product_id) || []).map(offer => ({ ...offer, parties: partiesByOffer.get(offer.id) || {}, party_entities: partyEntitiesByOffer.get(offer.id) || {} }));
    const readiness = readinessByProduct.get(row.product_id) || { by_type: {}, totals: { registered: Number(row.total_units || 0), accessible: 0, preview_ready: 0, licenseable: 0, unresolved: Number(row.total_units || 0) }, observed_at: row.observed_at || null, reconciliation_state: Number(row.total_units || 0) ? 'unavailable' : 'reconciled' };
    const registered = { image: Number(row.image_units||0), video: Number(row.video_units||0), model: Number(row.model_units||0), audio: Number(row.audio_units||0), document: Number(row.document_units||0), other: Number(row.other_units||0), total: Number(row.total_units||0) };
    const inventory = {
      image: Number(readiness.by_type.image?.accessible || 0),
      video: Number(readiness.by_type.video?.accessible || 0),
      model: Number(readiness.by_type.model?.accessible || 0),
      audio: Number(readiness.by_type.audio?.accessible || 0),
      document: Number(readiness.by_type.document?.accessible || 0),
      other: Number(readiness.by_type.other?.accessible || 0),
      total: Number(readiness.totals.accessible || 0),
      registered,
      resolvable: Number(readiness.totals.accessible || 0),
      preview_ready: Number(readiness.totals.preview_ready || 0),
      licenseable: Number(readiness.totals.licenseable || 0),
      unresolved: Number(readiness.totals.unresolved || 0),
      reconciliation_state: readiness.reconciliation_state,
      observed_at: readiness.observed_at || null,
      semantics: 'one_qualified_media_record_backs_one_license_capacity_unit'
    };
    return {
      product_id: row.product_id,
      sku_id: row.sku_id,
      sku: row.sku,
      name: row.name,
      description: attributes.description || '',
      aliases: attributes.aliases || [],
      brand: row.brand,
      category: row.category,
      lifecycle: row.lifecycle,
      taxonomy,
      inventory,
      stock_state: inventory.total > 0 ? 'in_stock' : 'out_of_stock',
      offers,
      rights: rightsByProduct.get(row.product_id) || [],
      offer_summary: { count: offers.length, min_price_minor: offers.length ? Math.min(...offers.map(offer => offer.price.amount_minor)) : null, types: [...new Set(offers.map(offer => offer.offer_type))].sort() },
      groups: groupsByProduct.get(row.product_id) || [],
      provenance: decode(row.provenance, {})
    };
  });

  const query = String(options.query || options.q || '').trim().toLowerCase();
  if (query) items = items.filter(item => [item.product_id, item.sku_id, item.name, item.sku, item.description, ...(item.aliases || []), ...(item.taxonomy.topics || []), ...(item.taxonomy.tags || [])].some(value => includesText(value, query)));
  if (options.source_family) items = items.filter(item => item.taxonomy.source_family === options.source_family);
  if (options.category) items = items.filter(item => item.taxonomy.primary_category === options.category);
  if (options.topic) items = items.filter(item => (item.taxonomy.topics || []).includes(options.topic));
  if (options.team) items = items.filter(item => (item.taxonomy.facets?.team || []).includes(options.team));
  if (options.media_type) items = items.filter(item => Number(item.inventory[options.media_type] || 0) > 0);
  if (options.stock_state) items = items.filter(item => item.stock_state === options.stock_state);
  if (options.offer_type) items = items.filter(item => item.offers.some(offer => offer.offer_type === options.offer_type));
  if (options.entity_id) items = items.filter(item => item.offers.some(offer => Object.values(offer.parties).includes(options.entity_id)));
  if (options.group_id) items = items.filter(item => item.groups.some(group => group.group_id === options.group_id));
  if (options.min_price_minor != null) items = items.filter(item => item.offer_summary.min_price_minor >= Number(options.min_price_minor));
  if (options.max_price_minor != null) items = items.filter(item => item.offer_summary.min_price_minor <= Number(options.max_price_minor));

  const facets = { source_family: {}, category: {}, stock_state: {}, media_type: {}, offer_type: {}, group: {} };
  for (const item of items) {
    addCount(facets.source_family, item.taxonomy.source_family);
    addCount(facets.category, item.taxonomy.primary_category);
    addCount(facets.stock_state, item.stock_state);
    for (const type of ['image', 'video', 'model', 'audio', 'document', 'other']) if (item.inventory[type] > 0) addCount(facets.media_type, type);
    for (const type of item.offer_summary.types) addCount(facets.offer_type, type);
    for (const group of item.groups) addCount(facets.group, group.group_id);
  }
  const total = items.length;
  const offset = Math.max(0, Number(options.offset || 0));
  const limit = Math.max(1, Math.min(10_000, Number(options.limit || 100)));
  let pageItems = items.slice(offset, offset + limit);
  if (options.include_thumbnail === true || options.include_thumbnail === 'true' || options.includeThumbnail === true) {
    const primaryMediaByProduct = storefrontPrimaryMediaByProduct(store, { productIds: pageItems.map(item => item.product_id) });
    pageItems = pageItems.map(item => ({ ...item, primary_media: primaryMediaByProduct.get(item.product_id) || null }));
  }
  return { ok: true, total, offset, limit, items: pageItems, facets, elapsed_ms: Number((performance.now() - started).toFixed(3)) };
}

export function getHapaCardCatalogProduct(store, idOrSku) {
  const exact=store.db.prepare(`SELECT p.id product_id FROM products p LEFT JOIN skus s ON s.product_id=p.id WHERE p.id=? OR s.id=? OR s.sku=? LIMIT 1`).get(idOrSku,idOrSku,idOrSku);
  if(!exact)return { ok: false, error: 'hapa_card_product_not_found', id: idOrSku };
  const result = searchHapaCardCatalog(store, { candidate_product_ids:[exact.product_id], limit: 1, include_thumbnail: true });
  const item = result.items.find(candidate => candidate.product_id === idOrSku || candidate.sku_id === idOrSku || candidate.sku === idOrSku);
  return item ? { ok: true, item } : { ok: false, error: 'hapa_card_product_not_found', id: idOrSku };
}

export function hapaCardInventoryOverview(store, { product_id = '', sku = '' } = {}) {
  if (product_id || sku) {
    const product = getHapaCardCatalogProduct(store, product_id || sku);
    if (!product.ok) return product;
    const typedTotal = ['image','video','model','audio','document','other'].reduce((sum, key) => sum + Number(product.item.inventory[key] || 0), 0);
    return {
      ok: true,
      scope: 'product',
      product: product.item,
      reconciliation: {
        typed_total: typedTotal,
        pool_total: product.item.inventory.total,
        reconciled: typedTotal === product.item.inventory.total,
        offer_count: product.item.offers.length,
        distinct_offer_pool_ids: [...new Set(product.item.offers.map(offer => offer.inventory.pool_id))]
      }
    };
  }
  const db = store.db;
  const totals = db.prepare(`SELECT COUNT(*) product_count, SUM(CASE WHEN total_units > 0 THEN 1 ELSE 0 END) products_with_inventory, SUM(CASE WHEN total_units = 0 THEN 1 ELSE 0 END) zero_inventory_products, SUM(image_units) image, SUM(video_units) video, SUM(model_units) model, SUM(audio_units) audio, SUM(document_units) document, SUM(other_units) other, SUM(total_units) total FROM card_media_pools`).get();
  const qualified = storefrontMediaPortfolio(store);
  const bySource = db.prepare(`SELECT source_family, COUNT(*) product_count, SUM(total_units) total, SUM(image_units) image, SUM(video_units) video, SUM(model_units) model FROM card_media_pools GROUP BY source_family ORDER BY source_family`).all();
  const quarantine = db.prepare('SELECT * FROM card_media_quarantine ORDER BY id').all();
  const offerPools = db.prepare('SELECT COUNT(*) offer_count, COUNT(DISTINCT inventory_pool_id) distinct_pool_count FROM card_offers').get();
  const typedTotal = ['image', 'video', 'model', 'audio', 'document', 'other'].reduce((sum, key) => sum + Number(totals[key] || 0), 0);
  return {
    ok: true,
    scope: 'portfolio',
    inventory_semantics: 'one_assignable_media_record_one_unit',
    totals: { ...totals, qualified: qualified.totals, by_type_readiness: qualified.by_type, observed_at: qualified.observed_at, reconciliation_state: qualified.reconciliation_state },
    by_source: bySource,
    offer_pool_references: offerPools,
    quarantine,
    reconciliation: { typed_total: typedTotal, pool_total: totals.total, reconciled: typedTotal === totals.total, offers_do_not_multiply_inventory: offerPools.distinct_pool_count === totals.product_count }
  };
}
