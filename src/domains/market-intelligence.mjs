import { randomUUID } from 'node:crypto';

const TRUTH_CLASSES = Object.freeze(['fixture_proof', 'scaffold', 'live_integration', 'human_review', 'production_evidence']);
const FACT_TYPES = Object.freeze(['market_size', 'market_share', 'velocity', 'price', 'distribution', 'promotion', 'demographics', 'event', 'weather', 'competitor', 'audience', 'demand_driver', 'white_space']);
const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function decodeFact(row) {
  if (!row) return null;
  return {
    ...row,
    value: decode(row.value, null),
    coverage: decode(row.coverage, {}),
    entitlement: decode(row.entitlement, {}),
    provenance: decode(row.provenance, {}),
    confidence: Number(row.confidence || 0)
  };
}

function decodeThesis(row) {
  if (!row) return null;
  return {
    ...row,
    thesis: decode(row.thesis, {}),
    evidence_fact_ids: decode(row.evidence_fact_ids, []),
    assumptions: decode(row.assumptions, []),
    source: decode(row.source, {})
  };
}

export class MarketIntelligenceDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS market_facts (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        geography_scope_key TEXT NOT NULL,
        fact_type TEXT NOT NULL,
        subject_key TEXT NOT NULL,
        value TEXT NOT NULL,
        unit TEXT NOT NULL DEFAULT '',
        source_signal_id TEXT,
        source_provider TEXT NOT NULL,
        observed_at TEXT NOT NULL,
        coverage TEXT NOT NULL DEFAULT '{}',
        confidence REAL NOT NULL,
        entitlement TEXT NOT NULL DEFAULT '{}',
        contradiction_status TEXT NOT NULL DEFAULT 'consistent',
        contradicts_fact_id TEXT REFERENCES market_facts(id),
        truth_class TEXT NOT NULL,
        provenance TEXT NOT NULL DEFAULT '{}',
        idempotency_key TEXT UNIQUE,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_market_facts_briefing ON market_facts(shell_id, geography_scope_key, fact_type, observed_at DESC);
      CREATE INDEX IF NOT EXISTS idx_market_facts_subject ON market_facts(geography_scope_key, subject_key, fact_type, observed_at DESC);

      CREATE TABLE IF NOT EXISTS market_theses (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        geography_scope_key TEXT NOT NULL,
        version INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        title TEXT NOT NULL,
        thesis TEXT NOT NULL,
        evidence_fact_ids TEXT NOT NULL DEFAULT '[]',
        assumptions TEXT NOT NULL DEFAULT '[]',
        parent_thesis_id TEXT REFERENCES market_theses(id),
        author_agent_id TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        UNIQUE(shell_id, geography_scope_key, version)
      );
      CREATE INDEX IF NOT EXISTS idx_market_theses_active ON market_theses(shell_id, geography_scope_key, status, version DESC);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.market-intelligence.v1',
      fact_types: [...FACT_TYPES],
      contradiction_states: ['consistent', 'contradicted', 'resolved'],
      thesis_policy: 'append_new_version',
      provider_neutral: true,
      required_fact_evidence: ['source_provider', 'observed_at', 'coverage', 'confidence', 'entitlement', 'truth_class']
    };
  }

  appendFact(input = {}) {
    const factType = required(input.fact_type || input.factType, 'fact_type');
    if (!FACT_TYPES.includes(factType)) throw new Error(`unsupported market fact type: ${factType}`);
    const truthClass = required(input.truth_class || input.truthClass, 'truth_class');
    if (!TRUTH_CLASSES.includes(truthClass)) throw new Error(`unsupported market fact truth class: ${truthClass}`);
    const confidence = Number(input.confidence);
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) throw new Error('confidence must be between 0 and 1');
    const idempotencyKey = String(input.idempotency_key || input.idempotencyKey || '').trim() || null;
    if (idempotencyKey) {
      const replay = decodeFact(this.db.prepare('SELECT * FROM market_facts WHERE idempotency_key = ?').get(idempotencyKey));
      if (replay) return { ok: true, created: false, replayed: true, fact: replay };
    }
    const contradictsFactId = input.contradicts_fact_id || input.contradictsFactId || null;
    if (contradictsFactId && !this.db.prepare('SELECT id FROM market_facts WHERE id = ?').get(contradictsFactId)) throw new Error(`contradicted fact not found: ${contradictsFactId}`);
    const id = String(input.id || '').trim() || makeId('market_fact');
    const fact = {
      id,
      shell_id: required(input.shell_id || input.shellId, 'shell_id'),
      geography_scope_key: required(input.geography_scope_key || input.geographyScopeKey, 'geography_scope_key'),
      fact_type: factType,
      subject_key: required(input.subject_key || input.subjectKey, 'subject_key'),
      value: input.value,
      unit: input.unit || '',
      source_signal_id: input.source_signal_id || input.sourceSignalId || null,
      source_provider: required(input.source_provider || input.sourceProvider, 'source_provider'),
      observed_at: required(input.observed_at || input.observedAt, 'observed_at'),
      coverage: input.coverage || {},
      confidence,
      entitlement: input.entitlement || {},
      contradiction_status: contradictsFactId ? 'contradicted' : (input.contradiction_status || input.contradictionStatus || 'consistent'),
      contradicts_fact_id: contradictsFactId,
      truth_class: truthClass,
      provenance: input.provenance || {},
      idempotency_key: idempotencyKey,
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.db.prepare(`
      INSERT INTO market_facts (id, shell_id, geography_scope_key, fact_type, subject_key, value, unit, source_signal_id, source_provider, observed_at, coverage, confidence, entitlement, contradiction_status, contradicts_fact_id, truth_class, provenance, idempotency_key, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(fact.id, fact.shell_id, fact.geography_scope_key, fact.fact_type, fact.subject_key, encode(fact.value), fact.unit, fact.source_signal_id, fact.source_provider, fact.observed_at, encode(fact.coverage), fact.confidence, encode(fact.entitlement), fact.contradiction_status, fact.contradicts_fact_id, fact.truth_class, encode(fact.provenance), fact.idempotency_key, fact.actor, fact.created_at);
    if (contradictsFactId) this.db.prepare("UPDATE market_facts SET contradiction_status = 'contradicted' WHERE id = ?").run(contradictsFactId);
    this.store.audit({ actor: fact.actor, action: 'market_fact.appended', objectType: 'market_fact', objectId: id, summary: `${fact.geography_scope_key} / ${factType} / ${fact.subject_key}`, payload: { source_provider: fact.source_provider, source_signal_id: fact.source_signal_id, observed_at: fact.observed_at, coverage: fact.coverage, confidence, entitlement: fact.entitlement, contradiction_status: fact.contradiction_status, truth_class: truthClass } });
    return { ok: true, created: true, replayed: false, fact: decodeFact(this.db.prepare('SELECT * FROM market_facts WHERE id = ?').get(id)) };
  }

  facts({ shell_id = '', shellId = '', geography_scope_key = '', geographyScopeKey = '', fact_type = '', factType = '', contradiction_status = '', contradictionStatus = '', limit = 1000 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const geography = geography_scope_key || geographyScopeKey;
    const type = fact_type || factType;
    const contradiction = contradiction_status || contradictionStatus;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (geography) { filters.push('geography_scope_key = ?'); values.push(geography); }
    if (type) { filters.push('fact_type = ?'); values.push(type); }
    if (contradiction) { filters.push('contradiction_status = ?'); values.push(contradiction); }
    values.push(Number(limit));
    return { ok: true, facts: this.db.prepare(`SELECT * FROM market_facts${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY observed_at DESC, created_at DESC LIMIT ?`).all(...values).map(decodeFact) };
  }

  createThesis(input = {}) {
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const geography = required(input.geography_scope_key || input.geographyScopeKey, 'geography_scope_key');
    const evidenceFactIds = [...new Set((input.evidence_fact_ids || input.evidenceFactIds || []).map(String))];
    const missing = evidenceFactIds.filter(id => !this.db.prepare('SELECT id FROM market_facts WHERE id = ?').get(id));
    if (missing.length) throw new Error(`market thesis facts not found: ${missing.join(', ')}`);
    const previous = decodeThesis(this.db.prepare('SELECT * FROM market_theses WHERE shell_id = ? AND geography_scope_key = ? ORDER BY version DESC LIMIT 1').get(shellId, geography));
    const version = Number(previous?.version || 0) + 1;
    const id = String(input.id || '').trim() || makeId('market_thesis');
    const status = input.status || 'draft';
    if (!['draft', 'active'].includes(status)) throw new Error('new market thesis status must be draft or active');
    if (status === 'active') this.db.prepare("UPDATE market_theses SET status = 'superseded' WHERE shell_id = ? AND geography_scope_key = ? AND status = 'active'").run(shellId, geography);
    this.db.prepare(`
      INSERT INTO market_theses (id, shell_id, geography_scope_key, version, status, title, thesis, evidence_fact_ids, assumptions, parent_thesis_id, author_agent_id, source, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, shellId, geography, version, status, required(input.title, 'title'), encode(input.thesis || {}), encode(evidenceFactIds), encode(input.assumptions || []),
      input.parent_thesis_id || input.parentThesisId || previous?.id || null,
      required(input.author_agent_id || input.authorAgentId, 'author_agent_id'), encode(input.source || {}), nowIso()
    );
    const thesis = decodeThesis(this.db.prepare('SELECT * FROM market_theses WHERE id = ?').get(id));
    this.store.audit({ actor: input.actor || 'local_operator', action: 'market_thesis.version_created', objectType: 'market_thesis', objectId: id, summary: `${shellId} / ${geography} / v${version}`, payload: { status, parent_thesis_id: thesis.parent_thesis_id, evidence_fact_ids: evidenceFactIds, author_agent_id: thesis.author_agent_id } });
    return { ok: true, thesis };
  }

  theses({ shell_id = '', shellId = '', geography_scope_key = '', geographyScopeKey = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const geography = geography_scope_key || geographyScopeKey;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (geography) { filters.push('geography_scope_key = ?'); values.push(geography); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, theses: this.db.prepare(`SELECT * FROM market_theses${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY shell_id, geography_scope_key, version DESC LIMIT ?`).all(...values).map(decodeThesis) };
  }

  briefings({ shell_id = '', shellId = '', geography_scope_key = '', geographyScopeKey = '' } = {}) {
    const shell = shell_id || shellId;
    const geography = geography_scope_key || geographyScopeKey;
    const facts = this.facts({ shell_id: shell, geography_scope_key: geography, limit: 5000 }).facts;
    const theses = this.theses({ shell_id: shell, geography_scope_key: geography, limit: 500 }).theses;
    const keys = [...new Set(facts.map(fact => `${fact.shell_id}::${fact.geography_scope_key}`))];
    const briefings = keys.map(key => {
      const [briefingShell, briefingGeography] = key.split('::');
      const localFacts = facts.filter(fact => fact.shell_id === briefingShell && fact.geography_scope_key === briefingGeography);
      const localTheses = theses.filter(thesis => thesis.shell_id === briefingShell && thesis.geography_scope_key === briefingGeography);
      const latestThesis = localTheses.find(thesis => thesis.status === 'active') || localTheses[0] || null;
      return {
        shell_id: briefingShell,
        geography_scope_key: briefingGeography,
        generated_at: nowIso(),
        latest_thesis: latestThesis,
        thesis_versions: localTheses.length,
        facts: localFacts,
        by_fact_type: Object.fromEntries(FACT_TYPES.map(type => [type, localFacts.filter(fact => fact.fact_type === type)])),
        source_providers: [...new Set(localFacts.map(fact => fact.source_provider))],
        contradiction_count: localFacts.filter(fact => fact.contradiction_status === 'contradicted').length,
        average_confidence: localFacts.length ? localFacts.reduce((total, fact) => total + fact.confidence, 0) / localFacts.length : 0,
        by_truth_class: Object.fromEntries(TRUTH_CLASSES.map(truth => [truth, localFacts.filter(fact => fact.truth_class === truth).length]))
      };
    });
    return { ok: true, briefings };
  }
}

export function createMarketIntelligenceDomain(store) {
  return new MarketIntelligenceDomain(store);
}
