import { randomUUID } from 'node:crypto';

const RECORD_TYPES = Object.freeze([
  'situation',
  'opportunity',
  'proposal',
  'approval',
  'action',
  'acknowledgement',
  'outcome',
  'attribution',
  'learning'
]);

const PARENT_TYPES = Object.freeze({
  situation: [],
  opportunity: ['situation'],
  proposal: ['opportunity'],
  approval: ['proposal'],
  action: ['proposal', 'approval'],
  acknowledgement: ['action'],
  outcome: ['acknowledgement'],
  attribution: ['outcome'],
  learning: ['outcome', 'attribution']
});

const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};
const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function decodeRecord(row) {
  if (!row) return null;
  return {
    ...row,
    assumptions: decode(row.assumptions, []),
    expected_effects: decode(row.expected_effects, {}),
    constraints: decode(row.constraints, []),
    alternatives: decode(row.alternatives, []),
    evidence: decode(row.evidence, []),
    source: decode(row.source, {})
  };
}

export class CommercialDecisionDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS commercial_records (
        id TEXT PRIMARY KEY,
        record_type TEXT NOT NULL,
        root_id TEXT NOT NULL,
        parent_id TEXT REFERENCES commercial_records(id),
        shell_id TEXT NOT NULL,
        scope_key TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        status TEXT NOT NULL,
        idempotency_key TEXT UNIQUE,
        assumptions TEXT NOT NULL DEFAULT '[]',
        expected_effects TEXT NOT NULL DEFAULT '{}',
        constraints TEXT NOT NULL DEFAULT '[]',
        alternatives TEXT NOT NULL DEFAULT '[]',
        evidence TEXT NOT NULL DEFAULT '[]',
        source TEXT NOT NULL DEFAULT '{}',
        actor TEXT NOT NULL,
        occurred_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_commercial_records_shell ON commercial_records(shell_id, record_type, status, occurred_at DESC);
      CREATE INDEX IF NOT EXISTS idx_commercial_records_root ON commercial_records(root_id, occurred_at, created_at);
      CREATE TABLE IF NOT EXISTS commercial_record_events (
        id TEXT PRIMARY KEY,
        record_id TEXT NOT NULL REFERENCES commercial_records(id),
        event_type TEXT NOT NULL,
        from_status TEXT,
        to_status TEXT,
        actor TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        evidence TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_commercial_record_events_record ON commercial_record_events(record_id, created_at);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.commercial-decision.v1',
      record_types: [...RECORD_TYPES],
      parent_types: PARENT_TYPES,
      principles: ['explicit-transition', 'idempotent-write', 'actor-bound', 'shell-and-scope-bound', 'alternatives-preserved', 'acknowledgement-before-outcome', 'truth-labeled-evidence']
    };
  }

  create(input = {}) {
    const recordType = required(input.record_type || input.recordType, 'record_type');
    if (!RECORD_TYPES.includes(recordType)) throw new Error(`unsupported commercial record type: ${recordType}`);
    const idempotencyKey = String(input.idempotency_key || input.idempotencyKey || '').trim() || null;
    if (idempotencyKey) {
      const replay = decodeRecord(this.db.prepare('SELECT * FROM commercial_records WHERE idempotency_key = ?').get(idempotencyKey));
      if (replay) return { ok: true, created: false, replayed: true, record: replay, lineage: this.get(replay.id).lineage };
    }
    const parentId = input.parent_id || input.parentId || null;
    const parent = parentId ? decodeRecord(this.db.prepare('SELECT * FROM commercial_records WHERE id = ?').get(parentId)) : null;
    if (parentId && !parent) throw new Error(`parent commercial record not found: ${parentId}`);
    if (PARENT_TYPES[recordType].length && !parent) throw new Error(`${recordType} requires a parent record`);
    if (parent && !PARENT_TYPES[recordType].includes(parent.record_type)) throw new Error(`${recordType} cannot follow ${parent.record_type}`);
    const shellId = required(input.shell_id || input.shellId || parent?.shell_id, 'shell_id');
    const scopeKey = required(input.scope_key || input.scopeKey || parent?.scope_key, 'scope_key');
    if (parent && (parent.shell_id !== shellId || parent.scope_key !== scopeKey)) throw new Error('child records must preserve the parent shell and scope');
    const id = String(input.id || '').trim() || makeId(recordType);
    const rootId = parent?.root_id || id;
    const actor = required(input.actor || 'local_operator', 'actor');
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO commercial_records (
        id, record_type, root_id, parent_id, shell_id, scope_key, title, summary, status, idempotency_key,
        assumptions, expected_effects, constraints, alternatives, evidence, source, actor, occurred_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, recordType, rootId, parentId, shellId, scopeKey,
      required(input.title, 'title'), required(input.summary, 'summary'), input.status || 'open', idempotencyKey,
      encode(input.assumptions || []), encode(input.expected_effects || input.expectedEffects || {}),
      encode(input.constraints || []), encode(input.alternatives || []), encode(input.evidence || []),
      encode(input.source || {}), actor, input.occurred_at || input.occurredAt || timestamp, timestamp, timestamp
    );
    const record = decodeRecord(this.db.prepare('SELECT * FROM commercial_records WHERE id = ?').get(id));
    this.appendEvent(record, 'created', null, record.status, actor, input.reason || '', input.evidence || []);
    this.store.audit({
      actor,
      action: `commercial.${recordType}.created`,
      objectType: 'commercial_record',
      objectId: id,
      summary: record.title,
      payload: { root_id: rootId, parent_id: parentId, shell_id: shellId, scope_key: scopeKey, truth_class: record.source?.truth_class || 'unclassified' }
    });
    return { ok: true, created: true, replayed: false, record, lineage: this.get(id).lineage };
  }

  appendEvent(record, eventType, fromStatus, toStatus, actor, reason = '', evidence = []) {
    this.db.prepare(`
      INSERT INTO commercial_record_events (id, record_id, event_type, from_status, to_status, actor, reason, evidence, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(makeId('commercial_event'), record.id, eventType, fromStatus, toStatus, actor, reason, encode(evidence), nowIso());
  }

  transition(id, input = {}) {
    const record = decodeRecord(this.db.prepare('SELECT * FROM commercial_records WHERE id = ?').get(id));
    if (!record) return { ok: false, error_code: 'commercial_record_not_found', message: id };
    const status = required(input.status, 'status');
    const actor = required(input.actor || 'local_operator', 'actor');
    if (status === record.status) return this.get(id);
    this.db.prepare('UPDATE commercial_records SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), id);
    this.appendEvent(record, 'status_changed', record.status, status, actor, input.reason || '', input.evidence || []);
    this.store.audit({ actor, action: 'commercial.record.transitioned', objectType: 'commercial_record', objectId: id, summary: `${record.status} -> ${status}`, payload: { reason: input.reason || '' } });
    return this.get(id);
  }

  list({ record_type = '', recordType = '', shell_id = '', shellId = '', status = '', root_id = '', rootId = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const type = record_type || recordType;
    const shell = shell_id || shellId;
    const root = root_id || rootId;
    if (type) { filters.push('record_type = ?'); values.push(type); }
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (status) { filters.push('status = ?'); values.push(status); }
    if (root) { filters.push('root_id = ?'); values.push(root); }
    values.push(Number(limit));
    const records = this.db.prepare(`SELECT * FROM commercial_records${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY occurred_at DESC, created_at DESC LIMIT ?`).all(...values).map(decodeRecord);
    return { ok: true, records };
  }

  get(id) {
    const record = decodeRecord(this.db.prepare('SELECT * FROM commercial_records WHERE id = ?').get(id));
    if (!record) return { ok: false, error_code: 'commercial_record_not_found', message: id };
    const lineage = this.db.prepare('SELECT * FROM commercial_records WHERE root_id = ? ORDER BY occurred_at, created_at').all(record.root_id).map(decodeRecord);
    const events = this.db.prepare('SELECT * FROM commercial_record_events WHERE record_id = ? ORDER BY created_at').all(id).map(row => ({ ...row, evidence: decode(row.evidence, []) }));
    return { ok: true, record, lineage, events };
  }
}

export function createCommercialDecisionDomain(store) {
  return new CommercialDecisionDomain(store);
}
