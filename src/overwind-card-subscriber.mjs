import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { buildStargateConvergencePortal } from './domains/stargate-convergence-portal.mjs';

const ORIGIN = 'hapa-catalog-node';
const PRODUCT_TYPE = 'catalog_commerce_product';
const DEFAULT_SOURCE_ORIGINS = Object.freeze(['hapa-catalog-node', 'hapa-avatar-builder']);
const FORBIDDEN_STARGATE_KEYS = /(?:cohort.?secret|rendezvous.?topic|raw.?invite|invitation.?token|gate.?pass|private.?key|bearer|credential|profile.?path)/i;
const FULL_GATE_ADDRESS = /hapa-gate:v[1-9][0-9]*:[a-z2-7]{52}/i;
const LOCAL_PATH = /^(?:file:\/\/|\/Users\/|\/var\/folders\/|[A-Za-z]:\\)/;
const sha = value => `sha256:${createHash('sha256').update(String(value)).digest('hex')}`;
const decodeLocalId = cardId => {
  try { return Buffer.from(String(cardId).split(':').at(-1), 'base64url').toString('utf8'); } catch { return ''; }
};
const productId = cardId => decodeLocalId(cardId).replace(/^commerce-product\//, '');
const sourceOrigin = cardId => {
  try { return Buffer.from(String(cardId).split(':').at(-2), 'base64url').toString('utf8'); } catch { return ''; }
};

function stargateProjectionViolation(item = {}) {
  if (item.card_type !== 'stargate_context') return '';
  if (sourceOrigin(item.card_id) !== 'hapa-avatar-builder') return 'stargate_context_origin_not_allowed';
  const authoritative = item.envelope?.content?.authoritative || item.content?.authoritative || {};
  const context = authoritative.stargateContext || authoritative.enrichment?.media?.stargateContext;
  if (context?.schemaVersion !== 'hapa.stargate-context-card.v1') return 'stargate_context_schema_unsupported';
  if (context.connectionPolicy !== 'requires-fresh-gate-pass') return 'stargate_context_connection_policy_unsafe';
  const walk = (value, trail = '$') => {
    if (Array.isArray(value)) return value.map((entry, index) => walk(entry, `${trail}[${index}]`)).find(Boolean) || '';
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) {
        if (FORBIDDEN_STARGATE_KEYS.test(key) && child !== null && child !== '' && child !== false) return `${trail}.${key}`;
        const violation = walk(child, `${trail}.${key}`);
        if (violation) return violation;
      }
      return '';
    }
    if (typeof value === 'string' && (FULL_GATE_ADDRESS.test(value) || LOCAL_PATH.test(value))) return trail;
    return '';
  };
  const violation = walk(authoritative);
  return violation ? `stargate_context_unsafe_field:${violation}` : '';
}

export function resolveOverwindConfig(env = process.env) {
  const direct = String(env.HAPA_CATALOG_OVERWIND_TOKEN || env.HAPA_OVERWIND_TOKEN || '').trim();
  const candidates = [env.HAPA_OVERWIND_TOKEN_FILE, join(homedir(), '.hapa-overwind', 'identities', 'hapa-catalog-node.token'), join(homedir(), '.hapa-overwind', '.node_token')].filter(Boolean);
  let token=direct;
  for(const file of candidates)if(!token&&existsSync(file))token=readFileSync(file,'utf8').trim();
  return {
    baseUrl: String(env.HAPA_OVERWIND_URL || 'http://127.0.0.1:8788').replace(/\/$/, ''),
    token
  };
}

export class CatalogOverwindSubscriber {
  constructor(store, options = {}) {
    this.store = store;
    this.db = store.db;
    const resolved = resolveOverwindConfig();
    this.baseUrl = String(options.baseUrl || resolved.baseUrl).replace(/\/$/, '');
    this.token = options.token ?? resolved.token;
    this.subscriberId = options.subscriberId || 'hapa-catalog-node';
    const configuredOrigins = options.sourceOrigins || String(process.env.HAPA_CATALOG_OVERWIND_SOURCES || '').split(',').map(value => value.trim()).filter(Boolean);
    this.sourceOrigins = new Set(configuredOrigins.length ? configuredOrigins : DEFAULT_SOURCE_ORIGINS);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS overwind_card_projection_heads(
        card_id TEXT PRIMARY KEY, origin_local_id TEXT NOT NULL, card_type TEXT NOT NULL,
        title TEXT NOT NULL, status TEXT NOT NULL, revision INTEGER NOT NULL,
        event_id TEXT NOT NULL, event_digest TEXT NOT NULL, ledger_position INTEGER NOT NULL,
        document_json TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_overwind_catalog_projection_type ON overwind_card_projection_heads(card_type,status,title);
      CREATE TABLE IF NOT EXISTS overwind_card_projection_revisions(
        card_id TEXT NOT NULL, revision INTEGER NOT NULL, origin_local_id TEXT NOT NULL,
        card_type TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL,
        event_id TEXT NOT NULL, event_digest TEXT NOT NULL, ledger_position INTEGER NOT NULL,
        document_json TEXT NOT NULL, observed_at TEXT NOT NULL,
        PRIMARY KEY(card_id,revision)
      );
      CREATE INDEX IF NOT EXISTS idx_overwind_catalog_projection_revisions_card ON overwind_card_projection_revisions(card_id,revision);
      CREATE TABLE IF NOT EXISTS overwind_card_projection_events(
        event_id TEXT PRIMARY KEY, card_id TEXT NOT NULL, event_type TEXT NOT NULL,
        revision INTEGER NOT NULL, event_digest TEXT NOT NULL, ledger_position INTEGER NOT NULL,
        event_json TEXT NOT NULL, observed_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_overwind_catalog_projection_events_card ON overwind_card_projection_events(card_id,revision);
      CREATE TABLE IF NOT EXISTS overwind_card_projection_state(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS overwind_card_projection_quarantine(
        card_id TEXT PRIMARY KEY, reason TEXT NOT NULL, revision INTEGER NOT NULL,
        event_id TEXT NOT NULL, observed_at TEXT NOT NULL
      );
    `);
    this.db.exec(`INSERT OR IGNORE INTO overwind_card_projection_revisions
      (card_id,revision,origin_local_id,card_type,title,status,event_id,event_digest,ledger_position,document_json,observed_at)
      SELECT card_id,revision,origin_local_id,card_type,title,status,event_id,event_digest,ledger_position,document_json,updated_at
      FROM overwind_card_projection_heads`);
  }

  state(key) { return this.db.prepare('SELECT value FROM overwind_card_projection_state WHERE key=?').get(key)?.value || ''; }
  setState(key, value) { this.db.prepare('INSERT INTO overwind_card_projection_state(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value)); }

  async request(pathname, { method = 'GET', body, admin = false } = {}) {
    const headers = { accept: 'application/json', 'content-type': 'application/json', 'x-hapa-origin-node': ORIGIN };
    if (this.token) headers.authorization = `Bearer ${this.token}`;
    if (admin) headers['x-hapa-admin'] = 'true';
    const response = await fetch(`${this.baseUrl}${pathname}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(data.message || data.error || `overwind_http_${response.status}`); error.statusCode = response.status; throw error; }
    return data;
  }

  search(params = {}) {
    const query = new URLSearchParams({
      q: String(params.q || ''), sources: String(params.sources || [...this.sourceOrigins].join(',')), statuses: String(params.statuses || 'active'),
      limit: String(Math.max(1, Math.min(200, Number(params.limit) || 100))), sort: String(params.sort || 'title,card_id')
    });
    if (params.cursor) query.set('cursor', String(params.cursor));
    if (params.types?.length) query.set('types', params.types.join(','));
    return this.request(`/v1/cards/search?${query}`);
  }

  rememberDocuments(items = [], watermark = 0) {
    const now = new Date().toISOString();
    const upsert = this.db.prepare(`INSERT INTO overwind_card_projection_heads
      (card_id,origin_local_id,card_type,title,status,revision,event_id,event_digest,ledger_position,document_json,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(card_id) DO UPDATE SET
      origin_local_id=excluded.origin_local_id,card_type=excluded.card_type,title=excluded.title,status=excluded.status,
      revision=excluded.revision,event_id=excluded.event_id,event_digest=excluded.event_digest,
      ledger_position=excluded.ledger_position,document_json=excluded.document_json,updated_at=excluded.updated_at`);
    const preserveRevision = this.db.prepare(`INSERT OR IGNORE INTO overwind_card_projection_revisions
      (card_id,revision,origin_local_id,card_type,title,status,event_id,event_digest,ledger_position,document_json,observed_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const item of items) {
        const violation = stargateProjectionViolation(item);
        if (violation) {
          this.db.prepare(`INSERT INTO overwind_card_projection_quarantine(card_id,reason,revision,event_id,observed_at)
            VALUES(?,?,?,?,?) ON CONFLICT(card_id) DO UPDATE SET reason=excluded.reason,revision=excluded.revision,event_id=excluded.event_id,observed_at=excluded.observed_at`)
            .run(item.card_id, violation, Number(item.revision || 0), item.event_id || '', now);
          continue;
        }
        this.db.prepare('DELETE FROM overwind_card_projection_quarantine WHERE card_id=?').run(item.card_id);
        const row = [item.card_id, decodeLocalId(item.card_id), item.card_type || '', item.title || item.card_id, item.status || 'active', Number(item.revision || 0), item.event_id || '', item.event_digest || '', Number(item.ledger_position || watermark || 0), JSON.stringify(item), now];
        upsert.run(...row);
        preserveRevision.run(item.card_id, Number(item.revision || 0), decodeLocalId(item.card_id), item.card_type || '', item.title || item.card_id, item.status || 'active', item.event_id || '', item.event_digest || '', Number(item.ledger_position || watermark || 0), JSON.stringify(item), now);
      }
      if (watermark) this.setState('cursor', watermark);
      this.setState('synced_at', now);
      this.setState('truth_state', 'overwind-acknowledged');
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  rememberEvents(items = []) {
    const insert = this.db.prepare(`INSERT OR IGNORE INTO overwind_card_projection_events
      (event_id,card_id,event_type,revision,event_digest,ledger_position,event_json,observed_at) VALUES(?,?,?,?,?,?,?,?)`);
    const now = new Date().toISOString();
    for (const item of items) insert.run(item.event_id, item.card_id, item.event_type || '', Number(item.event?.revision?.resulting || 0), item.event?.digests?.event || '', Number(item.cursor || 0), JSON.stringify(item), now);
  }

  async hydrateSecuritySensitiveDocuments(items = []) {
    return Promise.all(items.map(async item => {
      if (item.card_type !== 'stargate_context' || item.envelope?.content?.authoritative) return item;
      try {
        const full = await this.request(`/v1/cards/${encodeURIComponent(item.card_id)}`);
        return { ...item, ...(full.card || {}), envelope: full.envelope || null };
      } catch {
        return item;
      }
    }));
  }

  async rebuild() {
    await this.request('/v1/cards/subscriptions/register', { method: 'POST', body: { subscriber_id: this.subscriberId, max_batch: 500, backpressure_threshold: 5000, config: { consumer: '.hapaCatalog', projection: 'commerce-preserving' } } });
    let cursor = '', watermark = 0, total = 0;
    do {
      const page = await this.search({ cursor, limit: 200, statuses: 'active,tombstoned' });
      const documents = await this.hydrateSecuritySensitiveDocuments(page.items || []);
      this.rememberDocuments(documents, page.as_of_watermark);
      total += (page.items || []).length;
      watermark = Number(page.as_of_watermark || watermark);
      cursor = String(page.next_cursor || '');
    } while (cursor);
    this.setState('cursor', watermark);
    if (watermark) {
      const tail = await this.request(`/v1/cards/subscriptions/deltas?${new URLSearchParams({ subscriber_id: this.subscriberId, after: String(watermark - 1), limit: '1' })}`);
      const event = (tail.items || []).find(item => Number(item.cursor) === watermark);
      if (event) await this.request('/v1/cards/subscriptions/ack', { method: 'POST', body: { subscriber_id: this.subscriberId, cursor: watermark, event_id: event.event_id } });
    }
    return { ok: true, mode: 'rebuild', total, watermark, counts: this.counts(), digest: this.digest(), preserved: this.commerceCounts(), truth_state: 'overwind-acknowledged' };
  }

  async sync() {
    let cursor = Number(this.state('cursor') || 0);
    if (!cursor) return this.rebuild();
    await this.request('/v1/cards/subscriptions/register', { method: 'POST', body: { subscriber_id: this.subscriberId, max_batch: 500, backpressure_threshold: 5000, config: { consumer: '.hapaCatalog', projection: 'commerce-preserving' } } });
    let applied = 0, head = cursor;
    while (true) {
      const page = await this.request(`/v1/cards/subscriptions/deltas?${new URLSearchParams({ subscriber_id: this.subscriberId, after: String(cursor), limit: '500' })}`);
      const items = page.items || []; head = Number(page.head || head); this.rememberEvents(items);
      for (const item of items) if (this.sourceOrigins.has(item.event?.origin?.node)) {
        if (item.event_type === 'card.tombstoned') this.db.prepare("UPDATE overwind_card_projection_heads SET status='tombstoned',revision=?,event_id=?,event_digest=?,ledger_position=?,updated_at=? WHERE card_id=?").run(Number(item.event?.revision?.resulting || 0), item.event_id, item.event?.digests?.event || '', Number(item.cursor), new Date().toISOString(), item.card_id);
        else { const full = await this.request(`/v1/cards/${encodeURIComponent(item.card_id)}`); this.rememberDocuments([{ ...full.card, envelope: full.envelope }], item.cursor); }
      }
      applied += items.length;
      if (items.length) { cursor = Number(items.at(-1).cursor); await this.request('/v1/cards/subscriptions/ack', { method: 'POST', body: { subscriber_id: this.subscriberId, cursor, event_id: items.at(-1).event_id } }); }
      if (!page.has_more || !items.length) break;
    }
    this.setState('cursor', cursor);
    return { ok: true, mode: 'delta-sync', applied, cursor, head, lag: Math.max(0, head - cursor), counts: this.counts(), preserved: this.commerceCounts(), truth_state: 'overwind-acknowledged' };
  }

  async searchProducts(options = {}, hydrate) {
    const catalogOnlyFilters = ['source_family','category','topic','team','media_type','stock_state','offer_type','entity_id','group_id','min_price_minor','max_price_minor'].some(key => options[key] != null && options[key] !== '');
    if (catalogOnlyFilters) return { ...hydrate(null, options), candidate_backend: 'catalog-commerce-projection', truth_state: 'overwind-acknowledged', fallback_reason: 'commerce_only_filter' };
    try {
      const page = await this.search({ q: options.q || options.query || '', cursor: options.cursor || '', limit: options.limit || 100, sort: options.sort || 'title,card_id', types: [PRODUCT_TYPE], sources: ORIGIN });
      this.rememberDocuments(page.items || [], page.as_of_watermark);
      const ids = (page.items || []).map(item => productId(item.card_id));
      const hydrated = hydrate(ids, options);
      const byId = new Map((hydrated.items || []).map(item => [item.product_id, item]));
      return { ...hydrated, items: ids.map(id => byId.get(id)).filter(Boolean), total: page.total, offset: 0, limit: Number(options.limit || 100), next_cursor: page.next_cursor, facets: { ...hydrated.facets, overwind: page.facets }, as_of_watermark: page.as_of_watermark, origin_watermark: page.origin_watermark, projection_watermarks: page.projection_watermarks, consistency_state: page.consistency_state, serving_backend: page.serving_backend, candidate_backend: 'overwind-elasticsearch', truth_state: 'overwind-acknowledged', degraded: page.degraded };
    } catch (error) {
      const cached = this.db.prepare("SELECT document_json FROM overwind_card_projection_heads WHERE card_type=? AND status='active' ORDER BY title,card_id LIMIT ?").all(PRODUCT_TYPE, Math.max(1, Math.min(200, Number(options.limit) || 100))).map(row => JSON.parse(row.document_json));
      const ids = cached.map(item => productId(item.card_id));
      return { ...hydrate(ids, options), total: Number(this.db.prepare("SELECT count(*) n FROM overwind_card_projection_heads WHERE card_type=? AND status='active'").get(PRODUCT_TYPE)?.n || 0), candidate_backend: 'catalog-overwind-local-stale', truth_state: 'local-stale', consistency_state: 'bounded_stale_local_fallback', degraded: { reason: error.message }, fallback_policy: { bounded: true, reversible: true, max_stale_seconds: 86400 } };
    }
  }

  counts() { return Object.fromEntries(this.db.prepare('SELECT card_type,count(*) n FROM overwind_card_projection_heads GROUP BY card_type').all().map(row => [row.card_type, Number(row.n)])); }
  commerceCounts() { const one = name => Number(this.db.prepare(`SELECT count(*) n FROM ${name}`).get()?.n || 0); return { products: Number(this.db.prepare("SELECT count(*) n FROM products WHERE id LIKE 'hapa-card:%'").get()?.n || 0), all_products: one('products'), governance_cards: one('hapa_cards'), source_snapshots: one('card_source_snapshots'), offers: one('card_offers'), pools: one('card_media_pools') }; }
  digest() { const rows = this.db.prepare('SELECT card_id,revision,event_digest FROM overwind_card_projection_heads ORDER BY card_id').all(); return sha(rows.map(row => `${row.card_id}|${row.revision}|${row.event_digest}`).join('\n')); }
  status() { const counts = this.counts(); return { ok: true, subscriber_id: this.subscriberId, cursor: Number(this.state('cursor') || 0), counts, total: Object.values(counts).reduce((a,b) => a+b,0), digest: this.digest(), preserved: this.commerceCounts(), truth_state: this.state('truth_state') || 'local-stale', synced_at: this.state('synced_at') || null, token_configured: Boolean(this.token), source_origins:[...this.sourceOrigins].sort(), quarantine:Number(this.db.prepare('SELECT count(*) n FROM overwind_card_projection_quarantine').get()?.n||0) }; }
  statusForCard(cardId, expectedRevision = 0) {
    const row = this.db.prepare('SELECT * FROM overwind_card_projection_heads WHERE card_id=?').get(cardId);
    const exactRow = expectedRevision ? this.db.prepare('SELECT * FROM overwind_card_projection_revisions WHERE card_id=? AND revision=?').get(cardId, Number(expectedRevision)) : row;
    const quarantine = this.db.prepare('SELECT * FROM overwind_card_projection_quarantine WHERE card_id=?').get(cardId);
    const truthState = this.state('truth_state') || 'local-stale';
    const expected = Math.max(0, Number(expectedRevision || 0));
    let state = 'catalog_pending';
    if (quarantine) state = 'quarantined';
    else if (row && expected && !exactRow) state = 'revision_mismatch';
    else if (exactRow && truthState === 'overwind-acknowledged') state = 'catalog_indexed';
    else if (exactRow) state = 'local-stale';
    return {
      ok: !['quarantined','revision_mismatch'].includes(state),
      schemaVersion: 'hapa.catalog.card-projection-status.v1',
      state,
      card_id: cardId,
      expected_revision: expected || null,
      indexed_revision: exactRow ? Number(exactRow.revision) : row ? Number(row.revision) : null,
      source_head_revision: row ? Number(row.revision) : null,
      newer_revision_available: Boolean(expected && row && Number(row.revision) > expected),
      exact_revision_available: Boolean(exactRow),
      card_type: exactRow?.card_type || row?.card_type || null,
      source_origin: sourceOrigin(cardId),
      event_id: exactRow?.event_id || row?.event_id || null,
      event_digest: exactRow?.event_digest || row?.event_digest || null,
      ledger_position: exactRow ? Number(exactRow.ledger_position) : row ? Number(row.ledger_position) : null,
      subscriber_cursor: Number(this.state('cursor') || 0),
      truth_state: truthState,
      freshness: { synced_at: this.state('synced_at') || null, status: row ? truthState : 'not_observed' },
      quarantine: quarantine ? { reason: quarantine.reason, revision: Number(quarantine.revision), event_id: quarantine.event_id } : null,
      identity: { second_card_head_created: false, projection_owner: '.hapaCatalog', record_owner: 'Overwind' },
      commerce: { eligibility: 'not_inferred', source_only: true, offer_count: 0, sellable: false }
    };
  }
  localDocument(cardId) {
    const row = this.db.prepare('SELECT * FROM overwind_card_projection_heads WHERE card_id=?').get(cardId);
    if (!row) return null;
    return { ...JSON.parse(row.document_json), origin_local_id: row.origin_local_id, card_id: row.card_id, card_type: row.card_type, title: row.title, status: row.status, revision: Number(row.revision), event_id: row.event_id, event_digest: row.event_digest, ledger_position: Number(row.ledger_position), projection_updated_at: row.updated_at };
  }
  localRevisionDocument(cardId, revision = 0) {
    const expected = Number(revision || 0);
    if (!expected) return this.localDocument(cardId);
    const row = this.db.prepare('SELECT * FROM overwind_card_projection_revisions WHERE card_id=? AND revision=?').get(cardId, expected);
    if (!row) return null;
    return { ...JSON.parse(row.document_json), origin_local_id: row.origin_local_id, card_id: row.card_id, card_type: row.card_type, title: row.title, status: row.status, revision: Number(row.revision), event_id: row.event_id, event_digest: row.event_digest, ledger_position: Number(row.ledger_position), projection_updated_at: row.observed_at };
  }
  async convergencePortal(cardId, expectedRevision = 0) {
    const document = this.localRevisionDocument(cardId, expectedRevision);
    if (!document) {
      const head = this.localDocument(cardId);
      const error = new Error(head && expectedRevision ? `Pinned revision ${expectedRevision} is not present in the local Catalog projection; revision ${head.revision} was not substituted.` : 'Stargate Context Card is not present in the local Catalog projection.');
      error.statusCode = head ? 409 : 404;
      throw error;
    }
    const projection = this.statusForCard(cardId, expectedRevision);
    if (projection.card_type !== 'stargate_context') {
      const error = new Error('Only projected Stargate Context Cards can open a Convergence Portal.');
      error.statusCode = 422;
      throw error;
    }
    const settled = await Promise.allSettled([this.history(cardId), this.lineage(cardId), this.comments(cardId)]);
    const value = index => settled[index].status === 'fulfilled' ? settled[index].value : null;
    const portal = buildStargateConvergencePortal({ document, projection, history: value(0), lineage: value(1), comments: value(2), observedAt: new Date().toISOString() });
    return {
      ...portal,
      provider_states: {
        history: settled[0].status === 'fulfilled' ? 'observed' : 'unavailable',
        lineage: settled[1].status === 'fulfilled' ? 'observed' : 'unavailable',
        comments: settled[2].status === 'fulfilled' ? 'observed' : 'unavailable'
      }
    };
  }
  cardIdForProduct(id) { return this.db.prepare('SELECT card_id FROM overwind_card_projection_heads WHERE origin_local_id=?').get(`commerce-product/${id}`)?.card_id || ''; }
  get(cardId) { return this.request(`/v1/cards/${encodeURIComponent(cardId)}`); }
  history(cardId) { return this.request(`/v1/cards/${encodeURIComponent(cardId)}/history`); }
  comments(cardId) { return this.request(`/v1/cards/${encodeURIComponent(cardId)}/comments`); }
  lineage(cardId) { return this.request(`/v1/cards/${encodeURIComponent(cardId)}/lineage`); }
  comment(cardId, body) { return this.request(`/v1/cards/${encodeURIComponent(cardId)}/comments`, { method: 'POST', body }); }
}
