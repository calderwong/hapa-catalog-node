import { createHash } from 'node:crypto';
import {
  GOVERNED_METRIC_CONTRACT_ID,
  METRIC_LIFECYCLE_STATES,
  METRIC_REGISTRY_CONTRACT_ID,
  validateGovernedMetric
} from './schema.mjs';

const canonicalize = value => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  return value;
};
const json = value => JSON.stringify(canonicalize(value));
const digest = value => `sha256:${createHash('sha256').update(json(value)).digest('hex')}`;
const clone = value => structuredClone(value);
const keyFor = (id, version) => `${id}@${version}`;
const text = value => String(value || '').toLowerCase();

const ALLOWED_TRANSITIONS = Object.freeze({
  draft: ['certified', 'deprecated'],
  certified: ['deprecated', 'superseded'],
  deprecated: ['superseded'],
  superseded: []
});

export class GovernedMetricRegistry {
  #metrics = new Map();
  #digests = new Map();
  #audit = [];

  register(metric) {
    const validation = validateGovernedMetric(metric);
    if (!validation.ok) throw new Error(validation.errors.join('; '));
    const key = keyFor(metric.id, metric.version);
    const payloadDigest = digest(metric);
    if (this.#metrics.has(key)) {
      if (this.#digests.get(key) !== payloadDigest) throw new Error(`metric version collision: ${key}`);
      return { inserted: false, deduped: true, metric: clone(this.#metrics.get(key)) };
    }
    const stored = clone(metric);
    this.#metrics.set(key, stored);
    this.#digests.set(key, payloadDigest);
    this.#audit.push(Object.freeze({
      event_id: `hapa://audit/metric-registry/register/${encodeURIComponent(metric.id)}/${metric.version}`,
      event_type: 'metric_version_registered', metric_id: metric.id, version: metric.version,
      lifecycle: metric.lifecycle.state, certification: metric.certification.status,
      actor_ref: metric.owner.identity_ref, occurred_at: metric.updated_at, payload_digest: payloadDigest,
      decision_effect: 'none'
    }));
    return { inserted: true, deduped: false, metric: clone(stored) };
  }

  get(id, version = null) {
    if (version) return clone(this.#metrics.get(keyFor(id, version)) || null);
    return this.listVersions(id).at(-1) || null;
  }

  listVersions(id) {
    return [...this.#metrics.values()].filter(metric => metric.id === id).sort((a, b) => compareVersions(a.version, b.version)).map(clone);
  }

  search({ q = '', domain = null, owner = null, lifecycle = null, sensitivity = null, certification = null, latest_only = true } = {}) {
    let rows = [...this.#metrics.values()];
    if (latest_only) {
      const latest = new Map();
      for (const metric of rows) if (!latest.has(metric.id) || compareVersions(latest.get(metric.id).version, metric.version) < 0) latest.set(metric.id, metric);
      rows = [...latest.values()];
    }
    const needle = text(q).trim();
    if (needle) rows = rows.filter(metric => [metric.id, metric.name, metric.description, metric.expression, ...metric.question_aliases].some(value => text(value).includes(needle)));
    if (domain) rows = rows.filter(metric => metric.domain === domain);
    if (owner) rows = rows.filter(metric => metric.owner.identity_ref === owner || metric.owner.team === owner);
    if (lifecycle) rows = rows.filter(metric => metric.lifecycle.state === lifecycle);
    if (sensitivity) rows = rows.filter(metric => metric.sensitivity.class === sensitivity);
    if (certification) rows = rows.filter(metric => metric.certification.status === certification);
    return rows.sort((a, b) => a.id.localeCompare(b.id) || compareVersions(a.version, b.version)).map(clone);
  }

  compatibility(id, version, dimensionRefs = []) {
    const metric = this.get(id, version);
    if (!metric) throw new Error(`unknown metric version: ${keyFor(id, version)}`);
    const declared = new Map(metric.dimensions.map(item => [item.dimension_ref, item]));
    return {
      contract_id: METRIC_REGISTRY_CONTRACT_ID,
      metric_ref: metric.id,
      version: metric.version,
      entity_grain: metric.entity_grain,
      time_grain: metric.time_grain,
      dimensions: dimensionRefs.map(dimensionRef => {
        const item = declared.get(dimensionRef);
        return item ? { ...clone(item), valid: item.status === 'compatible' } : {
          dimension_ref: dimensionRef, status: 'incompatible', valid: false,
          reason: `Not declared for ${metric.entity_grain} × ${metric.time_grain} grain.`
        };
      })
    };
  }

  compareVersions(id, beforeVersion, afterVersion) {
    const before = this.get(id, beforeVersion);
    const after = this.get(id, afterVersion);
    if (!before || !after) throw new Error('both metric versions are required');
    const differences = diff(before, after).filter(item => !['updated_at','freshness.as_of'].includes(item.path));
    return {
      contract_id: METRIC_REGISTRY_CONTRACT_ID,
      metric_id: id,
      before_version: beforeVersion,
      after_version: afterVersion,
      differences,
      changed: differences.length > 0,
      decision_effect: 'none'
    };
  }

  previewLifecycleTransition({ id, version, to_state, successor_ref = null, actor_ref, authorization = {} } = {}) {
    const metric = this.get(id, version);
    if (!metric) throw new Error(`unknown metric version: ${keyFor(id, version)}`);
    if (!METRIC_LIFECYCLE_STATES.includes(to_state)) throw new Error(`invalid lifecycle state: ${to_state}`);
    const reasons = [];
    if (!ALLOWED_TRANSITIONS[metric.lifecycle.state].includes(to_state)) reasons.push(`transition ${metric.lifecycle.state} → ${to_state} is not allowed`);
    if (to_state === 'certified' && metric.certification.status !== 'certified') reasons.push('certification evidence is not certified');
    if (to_state === 'superseded' && !successor_ref) reasons.push('successor_ref is required');
    if (authorization.capability !== 'analytics.metric.lifecycle.preview') reasons.push('missing preview capability');
    if (authorization.decision !== 'allow') reasons.push('authorization decision is not allow');
    if (!actor_ref || authorization.actor_ref !== actor_ref) reasons.push('actor does not match authorization');
    return {
      contract_id: 'hapa.metric-lifecycle-preview.v1',
      preview_id: `hapa://analytics/metric-lifecycle-preview/${encodeURIComponent(id)}/${version}/${to_state}`,
      metric_id: id, version, from_state: metric.lifecycle.state, to_state, successor_ref,
      actor_ref: actor_ref || null, authorized: reasons.length === 0, reasons,
      action_contract_required: true, implicit_actions: 0, registry_mutations: 0,
      decision_effect: 'none', external_writes: 0
    };
  }

  auditLog({ metric_id = null } = {}) {
    return this.#audit.filter(event => !metric_id || event.metric_id === metric_id).map(clone);
  }

  summary() {
    const metrics = this.search({ latest_only: true });
    const countBy = selector => Object.fromEntries(metrics.reduce((map, metric) => map.set(selector(metric), (map.get(selector(metric)) || 0) + 1), new Map()));
    return {
      contract_id: METRIC_REGISTRY_CONTRACT_ID,
      metric_count: metrics.length,
      version_count: this.#metrics.size,
      lifecycle: countBy(metric => metric.lifecycle.state),
      certification: countBy(metric => metric.certification.status),
      owners: countBy(metric => metric.owner.team),
      sensitivities: countBy(metric => metric.sensitivity.class)
    };
  }
}

function compareVersions(a, b) {
  const pa = a.split(/[.-]/).slice(0, 3).map(Number);
  const pb = b.split(/[.-]/).slice(0, 3).map(Number);
  for (let index = 0; index < 3; index += 1) if (pa[index] !== pb[index]) return pa[index] - pb[index];
  return a.localeCompare(b);
}

function diff(before, after, prefix = '') {
  if (json(before) === json(after)) return [];
  if (!before || !after || typeof before !== 'object' || typeof after !== 'object' || Array.isArray(before) || Array.isArray(after)) return [{ path: prefix, before: clone(before), after: clone(after) }];
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys.flatMap(key => diff(before[key], after[key], prefix ? `${prefix}.${key}` : key));
}
