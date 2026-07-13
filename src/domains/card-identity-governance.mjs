import { createHash, randomUUID } from 'node:crypto';

const ACTIONS = new Set(['link', 'unlink', 'same_as', 'projection', 'edition', 'no_merge']);
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const stable = value => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
const digest = value => createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
const now = () => new Date().toISOString();
const tableExists = (db, table) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table));

function rowCase(row) { return row ? { ...row, candidate_product_ids: decode(row.candidate_product_ids, []), evidence: decode(row.evidence, []), source_versions: decode(row.source_versions, {}), downstream_scope: decode(row.downstream_scope, {}) } : null; }
function rowDecision(row) { return row ? { ...row, evidence: decode(row.evidence, []), source_versions: decode(row.source_versions, {}), impact_preview: decode(row.impact_preview, {}), compensating: Boolean(row.compensating), source_mutated: Boolean(row.source_mutated) } : null; }

export class CardIdentityGovernanceDomain {
  constructor(store) { this.store = store; this.db = store.db; this.migrate(); }
  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_identity_cases (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL,
        candidate_product_ids TEXT NOT NULL, evidence TEXT NOT NULL, confidence REAL NOT NULL,
        source_versions TEXT NOT NULL, downstream_scope TEXT NOT NULL, created_by TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_card_identity_cases_queue ON card_identity_cases(status, priority, updated_at);
      CREATE TABLE IF NOT EXISTS card_identity_governance_decisions (
        id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES card_identity_cases(id), sequence INTEGER NOT NULL,
        action TEXT NOT NULL, actor TEXT NOT NULL, reason TEXT NOT NULL, evidence TEXT NOT NULL,
        confidence REAL NOT NULL, source_versions TEXT NOT NULL, impact_preview TEXT NOT NULL,
        impact_digest TEXT NOT NULL, reverses_decision_id TEXT REFERENCES card_identity_governance_decisions(id),
        compensating INTEGER NOT NULL DEFAULT 0, source_mutated INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL, UNIQUE(case_id, sequence)
      );
      CREATE INDEX IF NOT EXISTS idx_card_identity_decisions_case ON card_identity_governance_decisions(case_id, sequence);
    `);
  }
  enqueue(input = {}) {
    const candidates = [...new Set((input.candidate_product_ids || []).map(String))];
    if (candidates.length !== 2) throw new Error('identity case requires exactly two distinct candidate product IDs');
    const evidence = Array.isArray(input.evidence) ? input.evidence : [];
    if (!evidence.length) throw new Error('identity case evidence is required');
    const versions = input.source_versions || {};
    if (Object.keys(versions).length < 2) throw new Error('identity case requires source versions for both candidates');
    const at = input.created_at || now(); const id = input.id || `identity-case:${randomUUID()}`;
    this.db.prepare(`INSERT INTO card_identity_cases(id,title,status,priority,candidate_product_ids,evidence,confidence,source_versions,downstream_scope,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, String(input.title || id), 'pending', input.priority || 'P1', encode(candidates), encode(evidence), Number(input.confidence || 0), encode(versions), encode(input.downstream_scope || {}), input.created_by || 'identity:local-operator', at, at);
    return this.getCase(id).case;
  }
  listCases({ status = '', limit = 100 } = {}) { const rows = status ? this.db.prepare('SELECT * FROM card_identity_cases WHERE status=? ORDER BY priority,updated_at LIMIT ?').all(status, limit) : this.db.prepare('SELECT * FROM card_identity_cases ORDER BY priority,updated_at LIMIT ?').all(limit); return { ok: true, cases: rows.map(rowCase) }; }
  getCase(id) { const item = rowCase(this.db.prepare('SELECT * FROM card_identity_cases WHERE id=?').get(id)); return item ? { ok: true, case: item, history: this.history(id).decisions } : { ok: false, error_code: 'identity_case_not_found' }; }
  history(caseId) { return { ok: true, decisions: this.db.prepare('SELECT * FROM card_identity_governance_decisions WHERE case_id=? ORDER BY sequence').all(caseId).map(rowDecision) }; }
  preview(caseId, action) {
    if (!ACTIONS.has(action)) throw new Error('unsupported identity action');
    const found = this.getCase(caseId); if (!found.ok) return found; const candidates = found.case.candidate_product_ids;
    const placeholders = candidates.map(() => '?').join(','); const refs = {};
    const selectIds = (table, column, idColumn = 'id') => tableExists(this.db, table) ? this.db.prepare(`SELECT ${idColumn} id FROM ${table} WHERE ${column} IN (${placeholders}) ORDER BY ${idColumn}`).all(...candidates).map(row => row.id) : [];
    refs.offers = selectIds('card_offers', 'product_id');
    refs.stock_pools = selectIds('card_media_pools', 'product_id');
    refs.entitlements = selectIds('storefront_entitlements', 'product_id');
    refs.edges = tableExists(this.db, 'relationships') ? this.db.prepare(`SELECT id FROM relationships WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders}) ORDER BY id`).all(...candidates, ...candidates).map(row => row.id) : [];
    refs.orders = [];
    if (tableExists(this.db, 'storefront_orders')) for (const row of this.db.prepare('SELECT id,lines FROM storefront_orders ORDER BY id').all()) { const lines = decode(row.lines, []); if (lines.some(line => candidates.includes(String(line.product_id)))) refs.orders.push(row.id); }
    const counts = Object.fromEntries(Object.entries(refs).map(([key, values]) => [key, values.length]));
    const preview = { contract_id: 'hapa.card-identity-impact-preview.v1', case_id: caseId, action, candidate_product_ids: candidates, counts, refs, consequence: ['link', 'same_as', 'projection'].includes(action) ? 'canonical identity and downstream de-duplication keys may change after a separately applied resolution event' : action === 'edition' ? 'identities remain distinct and gain an edition relationship' : 'identities remain or become distinct', applies_changes: false, source_mutated: false };
    return { ok: true, preview: { ...preview, impact_digest: digest(preview) } };
  }
  decide(caseId, input = {}) {
    const found = this.getCase(caseId); if (!found.ok) return found; const item = found.case;
    const action = String(input.action || ''); if (!ACTIONS.has(action)) return { ok: false, error_code: 'unsupported_identity_action' };
    if (!String(input.actor || '').startsWith('identity:')) return { ok: false, error_code: 'identity_actor_required' };
    if (!String(input.reason || '').trim()) return { ok: false, error_code: 'decision_reason_required' };
    const evidence = Array.isArray(input.evidence) && input.evidence.length ? input.evidence : item.evidence;
    if (!evidence.length || evidence.every(entry => entry.kind === 'normalized_title')) return { ok: false, error_code: 'title_only_identity_decision_forbidden' };
    if (JSON.stringify(input.expected_source_versions || {}) !== JSON.stringify(item.source_versions)) return { ok: false, error_code: 'stale_source_version', current_source_versions: item.source_versions };
    const confidence = Number(input.confidence ?? item.confidence); if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return { ok: false, error_code: 'invalid_confidence' };
    const impact = this.preview(caseId, action).preview; const sequence = Number(this.db.prepare('SELECT COALESCE(MAX(sequence),0)+1 next FROM card_identity_governance_decisions WHERE case_id=?').get(caseId).next); const at = input.created_at || now(); const id = input.id || `identity-governance-decision:${randomUUID()}`;
    this.db.exec('BEGIN IMMEDIATE');
    try { this.db.prepare(`INSERT INTO card_identity_governance_decisions(id,case_id,sequence,action,actor,reason,evidence,confidence,source_versions,impact_preview,impact_digest,reverses_decision_id,compensating,source_mutated,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, caseId, sequence, action, input.actor, input.reason.trim(), encode(evidence), confidence, encode(item.source_versions), encode(impact), impact.impact_digest, null, 0, 0, at); this.db.prepare('UPDATE card_identity_cases SET status=?,updated_at=? WHERE id=?').run('resolved', at, caseId); this.db.exec('COMMIT'); } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return { ok: true, decision: this.history(caseId).decisions.at(-1), case: this.getCase(caseId).case, resolution_applied: false, source_mutated: false };
  }
  reverse(decisionId, input = {}) {
    const source = rowDecision(this.db.prepare('SELECT * FROM card_identity_governance_decisions WHERE id=?').get(decisionId)); if (!source) return { ok: false, error_code: 'identity_decision_not_found' };
    if (!String(input.actor || '').startsWith('identity:') || !String(input.reason || '').trim()) return { ok: false, error_code: 'identity_actor_and_reason_required' };
    const item = this.getCase(source.case_id).case; if (JSON.stringify(input.expected_source_versions || {}) !== JSON.stringify(item.source_versions)) return { ok: false, error_code: 'stale_source_version', current_source_versions: item.source_versions };
    const inverse = { link: 'unlink', unlink: 'link', same_as: 'unlink', projection: 'unlink', edition: 'unlink', no_merge: 'link' }[source.action]; const impact = this.preview(source.case_id, inverse).preview; const sequence = Number(this.db.prepare('SELECT COALESCE(MAX(sequence),0)+1 next FROM card_identity_governance_decisions WHERE case_id=?').get(source.case_id).next); const at = input.created_at || now(); const id = input.id || `identity-governance-decision:${randomUUID()}`;
    this.db.exec('BEGIN IMMEDIATE'); try { this.db.prepare(`INSERT INTO card_identity_governance_decisions(id,case_id,sequence,action,actor,reason,evidence,confidence,source_versions,impact_preview,impact_digest,reverses_decision_id,compensating,source_mutated,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, source.case_id, sequence, inverse, input.actor, input.reason.trim(), encode(input.evidence || [{ kind: 'compensating_reversal', ref: decisionId }]), source.confidence, encode(item.source_versions), encode(impact), impact.impact_digest, decisionId, 1, 0, at); this.db.prepare('UPDATE card_identity_cases SET status=?,updated_at=? WHERE id=?').run('reopened', at, source.case_id); this.db.exec('COMMIT'); } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return { ok: true, decision: this.history(source.case_id).decisions.at(-1), case: this.getCase(source.case_id).case, resolution_applied: false, source_mutated: false };
  }
}

export function createCardIdentityGovernanceDomain(store) { return new CardIdentityGovernanceDomain(store); }
