import { randomUUID } from 'node:crypto';

const TRUTH_CLASSES = Object.freeze(['fixture_proof', 'scaffold', 'live_integration', 'human_review', 'production_evidence']);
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

function finiteNonNegative(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${field} must be a non-negative number`);
  return number;
}

function decodeSignal(row) {
  if (!row) return null;
  return {
    ...row,
    entitlement: decode(row.entitlement, {}),
    grain: decode(row.grain, {}),
    coverage: decode(row.coverage, {}),
    quality: decode(row.quality, {}),
    cost: decode(row.cost, {}),
    source: decode(row.source, {})
  };
}

function decodeObservation(row) {
  if (!row) return null;
  return {
    ...row,
    value: decode(row.value, null),
    quality: decode(row.quality, {}),
    lineage: decode(row.lineage, {}),
    assumptions: decode(row.assumptions, []),
    evidence: decode(row.evidence, [])
  };
}

function decodeSubscription(row) {
  if (!row) return null;
  return { ...row, scope_filters: decode(row.scope_filters, {}), preferences: decode(row.preferences, {}) };
}

function scopeMatches(scopeKey, filters = {}) {
  const includes = filters.include_scope_keys || filters.includeScopeKeys || ['*'];
  const excludes = filters.exclude_scope_keys || filters.excludeScopeKeys || [];
  const matches = pattern => pattern === '*' || scopeKey === pattern || scopeKey.startsWith(`${pattern}|`) || scopeKey.includes(`|${pattern}`);
  return includes.some(matches) && !excludes.some(matches);
}

export class SignalDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS signal_definitions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        signal_type TEXT NOT NULL,
        provider TEXT NOT NULL,
        entitlement TEXT NOT NULL DEFAULT '{}',
        grain TEXT NOT NULL DEFAULT '{}',
        coverage TEXT NOT NULL DEFAULT '{}',
        freshness_sla_seconds INTEGER NOT NULL,
        quality TEXT NOT NULL DEFAULT '{}',
        cost TEXT NOT NULL DEFAULT '{}',
        truth_class TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        source TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_signal_definitions_provider ON signal_definitions(provider, signal_type, status);

      CREATE TABLE IF NOT EXISTS signal_observations (
        id TEXT PRIMARY KEY,
        signal_id TEXT NOT NULL REFERENCES signal_definitions(id),
        scope_key TEXT NOT NULL,
        observed_at TEXT NOT NULL,
        ingested_at TEXT NOT NULL,
        value TEXT NOT NULL,
        quality TEXT NOT NULL DEFAULT '{}',
        lineage TEXT NOT NULL DEFAULT '{}',
        assumptions TEXT NOT NULL DEFAULT '[]',
        evidence TEXT NOT NULL DEFAULT '[]',
        idempotency_key TEXT UNIQUE,
        actor TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_signal_observations_latest ON signal_observations(signal_id, scope_key, observed_at DESC);

      CREATE TABLE IF NOT EXISTS signal_subscriptions (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        signal_id TEXT NOT NULL REFERENCES signal_definitions(id),
        scope_filters TEXT NOT NULL DEFAULT '{}',
        min_quality_score REAL NOT NULL DEFAULT 0,
        max_age_seconds INTEGER,
        preferences TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(shell_id, signal_id)
      );
      CREATE INDEX IF NOT EXISTS idx_signal_subscriptions_shell ON signal_subscriptions(shell_id, status);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.signal-registry.v1',
      truth_classes: [...TRUTH_CLASSES],
      required_definition_fields: ['provider', 'entitlement', 'grain', 'coverage', 'freshness_sla_seconds', 'quality', 'cost', 'truth_class'],
      delivery_warnings: ['stale', 'below_quality_floor', 'no_matching_observation', 'coverage_mismatch'],
      fixture_production_credit: false
    };
  }

  saveSignal(input = {}) {
    const id = String(input.id || '').trim() || makeId('signal');
    const truthClass = required(input.truth_class || input.truthClass, 'truth_class');
    if (!TRUTH_CLASSES.includes(truthClass)) throw new Error(`unsupported signal truth class: ${truthClass}`);
    const freshness = finiteNonNegative(input.freshness_sla_seconds ?? input.freshnessSlaSeconds, 'freshness_sla_seconds');
    const quality = input.quality || {};
    if (quality.score != null && (Number(quality.score) < 0 || Number(quality.score) > 1)) throw new Error('quality.score must be between 0 and 1');
    const existing = this.db.prepare('SELECT created_at FROM signal_definitions WHERE id = ?').get(id);
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO signal_definitions (id, name, signal_type, provider, entitlement, grain, coverage, freshness_sla_seconds, quality, cost, truth_class, status, source, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name, signal_type = excluded.signal_type, provider = excluded.provider,
        entitlement = excluded.entitlement, grain = excluded.grain, coverage = excluded.coverage,
        freshness_sla_seconds = excluded.freshness_sla_seconds, quality = excluded.quality,
        cost = excluded.cost, truth_class = excluded.truth_class, status = excluded.status,
        source = excluded.source, updated_at = excluded.updated_at
    `).run(
      id, required(input.name, 'name'), required(input.signal_type || input.signalType, 'signal_type'), required(input.provider, 'provider'),
      encode(input.entitlement || {}), encode(input.grain || {}), encode(input.coverage || {}), freshness,
      encode(quality), encode(input.cost || {}), truthClass, input.status || 'active', encode(input.source || {}), existing?.created_at || timestamp, timestamp
    );
    const signal = decodeSignal(this.db.prepare('SELECT * FROM signal_definitions WHERE id = ?').get(id));
    this.store.audit({ actor: input.actor || 'local_operator', action: existing ? 'signal.updated' : 'signal.created', objectType: 'signal_definition', objectId: id, summary: `${signal.provider} / ${signal.name}`, payload: { truth_class: truthClass, freshness_sla_seconds: freshness, grain: signal.grain, coverage: signal.coverage } });
    return { ok: true, signal };
  }

  signals({ provider = '', signal_type = '', signalType = '', truth_class = '', truthClass = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const type = signal_type || signalType;
    const truth = truth_class || truthClass;
    if (provider) { filters.push('provider = ?'); values.push(provider); }
    if (type) { filters.push('signal_type = ?'); values.push(type); }
    if (truth) { filters.push('truth_class = ?'); values.push(truth); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, signals: this.db.prepare(`SELECT * FROM signal_definitions${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY provider, name LIMIT ?`).all(...values).map(decodeSignal) };
  }

  appendObservation(input = {}) {
    const signalId = required(input.signal_id || input.signalId, 'signal_id');
    const signal = decodeSignal(this.db.prepare('SELECT * FROM signal_definitions WHERE id = ?').get(signalId));
    if (!signal) return { ok: false, error_code: 'signal_not_found', message: signalId };
    const idempotencyKey = String(input.idempotency_key || input.idempotencyKey || '').trim() || null;
    if (idempotencyKey) {
      const replay = decodeObservation(this.db.prepare('SELECT * FROM signal_observations WHERE idempotency_key = ?').get(idempotencyKey));
      if (replay) return { ok: true, created: false, replayed: true, observation: replay };
    }
    const id = String(input.id || '').trim() || makeId('observation');
    const observation = {
      id,
      signal_id: signalId,
      scope_key: required(input.scope_key || input.scopeKey, 'scope_key'),
      observed_at: input.observed_at || input.observedAt || nowIso(),
      ingested_at: input.ingested_at || input.ingestedAt || nowIso(),
      value: input.value,
      quality: input.quality || signal.quality || {},
      lineage: input.lineage || {},
      assumptions: input.assumptions || [],
      evidence: input.evidence || [],
      idempotency_key: idempotencyKey,
      actor: input.actor || 'local_operator'
    };
    this.db.prepare(`
      INSERT INTO signal_observations (id, signal_id, scope_key, observed_at, ingested_at, value, quality, lineage, assumptions, evidence, idempotency_key, actor)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, signalId, observation.scope_key, observation.observed_at, observation.ingested_at, encode(observation.value), encode(observation.quality), encode(observation.lineage), encode(observation.assumptions), encode(observation.evidence), idempotencyKey, observation.actor);
    this.store.audit({ actor: observation.actor, action: 'signal.observation.appended', objectType: 'signal_observation', objectId: id, summary: `${signal.name} / ${observation.scope_key}`, payload: { signal_id: signalId, truth_class: signal.truth_class, lineage: observation.lineage } });
    return { ok: true, created: true, replayed: false, observation: decodeObservation(this.db.prepare('SELECT * FROM signal_observations WHERE id = ?').get(id)) };
  }

  observations({ signal_id = '', signalId = '', scope_key = '', scopeKey = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const signal = signal_id || signalId;
    const scope = scope_key || scopeKey;
    if (signal) { filters.push('signal_id = ?'); values.push(signal); }
    if (scope) { filters.push('scope_key = ?'); values.push(scope); }
    values.push(Number(limit));
    return { ok: true, observations: this.db.prepare(`SELECT * FROM signal_observations${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY observed_at DESC LIMIT ?`).all(...values).map(decodeObservation) };
  }

  subscribe(input = {}) {
    const id = String(input.id || '').trim() || makeId('subscription');
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const signalId = required(input.signal_id || input.signalId, 'signal_id');
    if (!this.db.prepare('SELECT id FROM signal_definitions WHERE id = ?').get(signalId)) throw new Error(`signal not found: ${signalId}`);
    const filters = input.scope_filters || input.scopeFilters || {};
    const includes = filters.include_scope_keys || filters.includeScopeKeys || [];
    if (!includes.length) throw new Error('signal subscription requires explicit include_scope_keys');
    const minQuality = Number(input.min_quality_score ?? input.minQualityScore ?? 0);
    if (!Number.isFinite(minQuality) || minQuality < 0 || minQuality > 1) throw new Error('min_quality_score must be between 0 and 1');
    const maxAge = input.max_age_seconds ?? input.maxAgeSeconds;
    if (maxAge != null) finiteNonNegative(maxAge, 'max_age_seconds');
    const existing = this.db.prepare('SELECT created_at FROM signal_subscriptions WHERE id = ? OR (shell_id = ? AND signal_id = ?)').get(id, shellId, signalId);
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO signal_subscriptions (id, shell_id, signal_id, scope_filters, min_quality_score, max_age_seconds, preferences, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(shell_id, signal_id) DO UPDATE SET
        scope_filters = excluded.scope_filters, min_quality_score = excluded.min_quality_score,
        max_age_seconds = excluded.max_age_seconds, preferences = excluded.preferences,
        status = excluded.status, updated_at = excluded.updated_at
    `).run(id, shellId, signalId, encode(filters), minQuality, maxAge ?? null, encode(input.preferences || {}), input.status || 'active', existing?.created_at || timestamp, timestamp);
    const subscription = decodeSubscription(this.db.prepare('SELECT * FROM signal_subscriptions WHERE shell_id = ? AND signal_id = ?').get(shellId, signalId));
    this.store.audit({ actor: input.actor || 'local_operator', action: existing ? 'signal.subscription.updated' : 'signal.subscription.created', objectType: 'signal_subscription', objectId: subscription.id, summary: `${shellId} subscribes to ${signalId}`, payload: { scope_filters: filters, min_quality_score: minQuality, max_age_seconds: maxAge ?? null } });
    return { ok: true, subscription };
  }

  subscriptions({ shell_id = '', shellId = '', signal_id = '', signalId = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const signal = signal_id || signalId;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (signal) { filters.push('signal_id = ?'); values.push(signal); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, subscriptions: this.db.prepare(`SELECT * FROM signal_subscriptions${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY shell_id, signal_id LIMIT ?`).all(...values).map(decodeSubscription) };
  }

  deliveries({ shell_id = '', shellId = '', at = nowIso(), limit = 500 } = {}) {
    const effectiveAt = at || nowIso();
    const subscriptions = this.subscriptions({ shell_id: shell_id || shellId, status: 'active', limit }).subscriptions;
    const deliveries = subscriptions.map(subscription => {
      const signal = decodeSignal(this.db.prepare('SELECT * FROM signal_definitions WHERE id = ?').get(subscription.signal_id));
      const candidates = this.db.prepare('SELECT * FROM signal_observations WHERE signal_id = ? ORDER BY observed_at DESC LIMIT 500').all(subscription.signal_id).map(decodeObservation);
      const matching = candidates.filter(observation => scopeMatches(observation.scope_key, subscription.scope_filters));
      const latest = matching[0] || null;
      const warnings = [];
      if (!latest) warnings.push({ code: 'no_matching_observation', severity: 'warning', message: 'No observation matches the subscription scope filters.' });
      if (latest) {
        const ageSeconds = Math.max(0, (new Date(effectiveAt).getTime() - new Date(latest.observed_at).getTime()) / 1000);
        const maxAge = subscription.max_age_seconds ?? signal.freshness_sla_seconds;
        if (ageSeconds > maxAge) warnings.push({ code: 'stale', severity: 'warning', message: `Signal is ${Math.round(ageSeconds)} seconds old; maximum is ${maxAge}.` });
        const qualityScore = Number(latest.quality?.score ?? signal.quality?.score ?? 0);
        if (qualityScore < subscription.min_quality_score) warnings.push({ code: 'below_quality_floor', severity: 'warning', message: `Quality ${qualityScore} is below ${subscription.min_quality_score}.` });
      }
      return {
        subscription,
        signal,
        latest_observation: latest,
        warning_count: warnings.length,
        warnings,
        truth_class: signal.truth_class,
        production_credit: ['production_evidence'].includes(signal.truth_class)
      };
    });
    return {
      ok: true,
      at: effectiveAt,
      deliveries,
      summary: {
        subscriptions: deliveries.length,
        warning_count: deliveries.reduce((total, delivery) => total + delivery.warning_count, 0),
        by_truth_class: Object.fromEntries(TRUTH_CLASSES.map(truth => [truth, deliveries.filter(delivery => delivery.truth_class === truth).length]))
      }
    };
  }
}

export function createSignalDomain(store) {
  return new SignalDomain(store);
}
