import { createHash } from 'node:crypto';

export const CARD_READ_MODELS = Object.freeze(['browse', 'dossier', 'lineage', 'similarity', 'compatibility', 'composition', 'merchandising', 'owned']);
export const CARD_READ_MODEL_DEPENDENCIES = Object.freeze({
  browse: ['source', 'identity', 'eligibility'],
  dossier: ['source', 'identity', 'relationship', 'eligibility', 'composition', 'merchandising', 'ownership', 'experience'],
  lineage: ['identity', 'relationship'],
  similarity: ['relationship', 'experience'],
  compatibility: ['eligibility', 'composition'],
  composition: ['composition'],
  merchandising: ['eligibility', 'merchandising'],
  owned: ['ownership']
});

const stable = value => Array.isArray(value)
  ? value.map(stable)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))
    : value;
const checksum = value => createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const orderedEvents = events => [...events]
  .sort((a, b) => Number(a.global_sequence) - Number(b.global_sequence) || String(a.event_id).localeCompare(String(b.event_id)))
  .filter((event, index, all) => all.findIndex(candidate => candidate.event_id === event.event_id) === index);
const cardId = (event, state) => state.card_id || state.id || event.aggregate_id;

function materialize(events) {
  const cards = {};
  for (const event of orderedEvents(events)) {
    const after = event.payload?.state_after || {};
    const id = cardId(event, after);
    cards[id] = { ...(cards[id] || {}), ...after, id, _truth: event.truth_status, _provider: event.provider_fingerprint, _cursor: event.provider_cursor };
  }
  const projections = Object.fromEntries(CARD_READ_MODELS.map(name => [name, {}]));
  for (const [id, state] of Object.entries(cards).sort(([a], [b]) => a.localeCompare(b))) {
    const typed = (state.relationships || []).filter(edge => !['similarity', 'recommendation', 'similar_to'].includes(edge.type) && edge.truth_class !== 'recommendation_only');
    const suggested = [...(state.recommendations || []), ...(state.relationships || []).filter(edge => ['similarity', 'recommendation', 'similar_to'].includes(edge.type) || edge.truth_class === 'recommendation_only')];
    projections.dossier[id] = { ...state };
    if (state.title || state.card_type || state.universe) projections.browse[id] = { id, title: state.title || id, card_type: state.card_type || 'unknown', universe: state.universe || 'unknown', eligibility: state.eligibility || null, media: state.media?.[0] || null, truth_status: state._truth };
    if (typed.length) projections.lineage[id] = { id, edges: typed };
    if (suggested.length) projections.similarity[id] = { id, recommendations: suggested };
    if (state.compatibility || state.hardpoints) projections.compatibility[id] = { id, compatibility: state.compatibility || [], hardpoints: state.hardpoints || [] };
    if (state.composition || state.slots || state.deck || state.loadout) projections.composition[id] = { id, composition: state.composition || state.deck || state.loadout || { slots: state.slots || [] } };
    if (state.merchandising || state.offers || state.featured) projections.merchandising[id] = { id, merchandising: state.merchandising || {}, offers: state.offers || [], featured: Boolean(state.featured) };
    if (state.owned || state.entitlements || state.inventory) projections.owned[id] = { id, owned: Boolean(state.owned), entitlements: state.entitlements || [], inventory: state.inventory || [] };
  }
  return { cards, projections };
}

function expectedIds(cards, name) {
  return Object.entries(cards).filter(([, state]) => {
    if (name === 'dossier') return true;
    if (name === 'browse') return Boolean(state.title || state.card_type || state.universe);
    if (name === 'lineage') return (state.relationships || []).some(edge => !['similarity', 'recommendation', 'similar_to'].includes(edge.type) && edge.truth_class !== 'recommendation_only');
    if (name === 'similarity') return Boolean((state.recommendations || []).length || (state.relationships || []).some(edge => ['similarity', 'recommendation', 'similar_to'].includes(edge.type) || edge.truth_class === 'recommendation_only'));
    if (name === 'compatibility') return Boolean(state.compatibility || state.hardpoints);
    if (name === 'composition') return Boolean(state.composition || state.slots || state.deck || state.loadout);
    if (name === 'merchandising') return Boolean(state.merchandising || state.offers || state.featured);
    if (name === 'owned') return Boolean(state.owned || state.entitlements || state.inventory);
    return false;
  }).map(([id]) => id).sort();
}

export class CardOperationalReadModels {
  constructor(store) { this.store = store; this.db = store.db; this.migrate(); }
  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_operational_read_models(
        projection_name TEXT PRIMARY KEY,
        records TEXT NOT NULL,
        record_ids TEXT NOT NULL,
        record_count INTEGER NOT NULL,
        provider_version TEXT NOT NULL,
        index_version TEXT NOT NULL,
        strategy_version TEXT NOT NULL,
        watermark INTEGER NOT NULL,
        provider_cursor TEXT,
        lag_events INTEGER NOT NULL,
        freshness_state TEXT NOT NULL,
        last_good_records TEXT NOT NULL,
        last_good_checksum TEXT NOT NULL,
        last_error_code TEXT,
        rebuilt_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_operational_invalidations(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT NOT NULL,
        projection_name TEXT NOT NULL,
        cache_key TEXT NOT NULL,
        provider_version TEXT NOT NULL,
        index_version TEXT NOT NULL,
        strategy_version TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(event_id, projection_name, cache_key)
      );
      CREATE TABLE IF NOT EXISTS card_operational_rebuilds(
        id TEXT PRIMARY KEY,
        from_watermark INTEGER NOT NULL,
        to_watermark INTEGER NOT NULL,
        event_count INTEGER NOT NULL,
        variance_count INTEGER NOT NULL,
        status TEXT NOT NULL,
        truth_class TEXT NOT NULL,
        external_writes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
  }
  invalidate(event, versions = {}) {
    const names = CARD_READ_MODELS.filter(name => CARD_READ_MODEL_DEPENDENCIES[name].includes(event.domain));
    const meta = this.versions(versions);
    const at = event.occurred_at || new Date().toISOString();
    for (const name of names) this.db.prepare(`INSERT OR IGNORE INTO card_operational_invalidations(event_id,projection_name,cache_key,provider_version,index_version,strategy_version,created_at) VALUES(?,?,?,?,?,?,?)`).run(event.event_id, name, `${name}:${event.aggregate_id}`, meta.provider_version, meta.index_version, meta.strategy_version, at);
    return names.map(name => ({ projection_name: name, cache_key: `${name}:${event.aggregate_id}` }));
  }
  versions(input = {}) {
    return {
      provider_version: input.provider_version || 'provider-registry:v1',
      index_version: input.index_version || 'card-read-index:v1',
      strategy_version: input.strategy_version || 'card-operational-projection:v1'
    };
  }
  rebuild(events, options = {}) {
    const all = orderedEvents(events);
    const from = Number(options.from_watermark || 0);
    const selected = all.filter(event => Number(event.global_sequence) > from);
    const head = Number(all.at(-1)?.global_sequence || 0);
    const watermark = Number(selected.at(-1)?.global_sequence || from);
    const versions = this.versions(options);
    const at = options.rebuilt_at || new Date().toISOString();
    if (options.inject_failure) {
      this.markDegraded(options.inject_failure, head - from, at);
      return { ok: false, error_code: options.inject_failure, recovery: 'last_known_good', external_writes: 0 };
    }
    const built = materialize(selected);
    const reconciliation = CARD_READ_MODELS.map(name => {
      const expected = expectedIds(built.cards, name);
      const actual = Object.keys(built.projections[name]).sort();
      const missing = expected.filter(id => !actual.includes(id));
      const unexpected = actual.filter(id => !expected.includes(id));
      return { projection_name: name, expected_ids: expected, actual_ids: actual, expected_count: expected.length, actual_count: actual.length, missing, unexpected, variance: missing.length + unexpected.length };
    });
    const variance = reconciliation.reduce((sum, row) => sum + row.variance, 0);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const event of selected) this.invalidate(event, versions);
      for (const name of CARD_READ_MODELS) {
        const records = built.projections[name];
        const ids = Object.keys(records).sort();
        const recordChecksum = checksum(records);
        this.db.prepare(`INSERT INTO card_operational_read_models(projection_name,records,record_ids,record_count,provider_version,index_version,strategy_version,watermark,provider_cursor,lag_events,freshness_state,last_good_records,last_good_checksum,last_error_code,rebuilt_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(projection_name) DO UPDATE SET records=excluded.records,record_ids=excluded.record_ids,record_count=excluded.record_count,provider_version=excluded.provider_version,index_version=excluded.index_version,strategy_version=excluded.strategy_version,watermark=excluded.watermark,provider_cursor=excluded.provider_cursor,lag_events=excluded.lag_events,freshness_state=excluded.freshness_state,last_good_records=excluded.last_good_records,last_good_checksum=excluded.last_good_checksum,last_error_code=NULL,rebuilt_at=excluded.rebuilt_at`).run(name, encode(records), encode(ids), ids.length, versions.provider_version, versions.index_version, versions.strategy_version, watermark, selected.at(-1)?.provider_cursor || null, Math.max(0, head - watermark), head === watermark ? 'fresh' : 'stale', encode(records), recordChecksum, null, at);
      }
      const id = `card-rebuild:${watermark}:${checksum({ from, watermark, versions }).slice(0, 12)}`;
      this.db.prepare(`INSERT OR REPLACE INTO card_operational_rebuilds(id,from_watermark,to_watermark,event_count,variance_count,status,truth_class,external_writes,created_at) VALUES(?,?,?,?,?,?,?,?,?)`).run(id, from, watermark, selected.length, variance, variance ? 'variance' : 'reconciled', 'verified_local_projection', 0, at);
      this.db.exec('COMMIT');
      return { ok: variance === 0, rebuild_id: id, from_watermark: from, watermark, head_watermark: head, event_count: selected.length, reconciliation, variance_count: variance, projections: this.list(), invalidations: this.invalidations(), truth_class: 'verified_local_projection', external_writes: 0 };
    } catch (error) {
      this.db.exec('ROLLBACK');
      this.markDegraded(error.message, head - from, at);
      return { ok: false, error_code: error.message, recovery: 'last_known_good', external_writes: 0 };
    }
  }
  markDegraded(errorCode, lag = 0, at = new Date().toISOString()) {
    this.db.prepare(`UPDATE card_operational_read_models SET freshness_state='degraded',lag_events=?,last_error_code=?,records=last_good_records,rebuilt_at=?`).run(Math.max(0, Number(lag)), String(errorCode), at);
  }
  list() {
    return this.db.prepare('SELECT * FROM card_operational_read_models ORDER BY projection_name').all().map(row => ({ ...row, records: decode(row.records, {}), record_ids: decode(row.record_ids, []), last_good_records: decode(row.last_good_records, {}), record_count: Number(row.record_count), watermark: Number(row.watermark), lag_events: Number(row.lag_events) }));
  }
  get(name) { return this.list().find(row => row.projection_name === name) || null; }
  invalidations() { return this.db.prepare('SELECT * FROM card_operational_invalidations ORDER BY id').all(); }
  dependencyGraph() { return Object.entries(CARD_READ_MODEL_DEPENDENCIES).map(([projection_name, domains]) => ({ projection_name, domains: [...domains], lane: projection_name === 'similarity' ? 'recommendation' : projection_name === 'lineage' ? 'typed_lineage' : 'operational' })); }
}

export const createCardOperationalReadModels = store => new CardOperationalReadModels(store);
