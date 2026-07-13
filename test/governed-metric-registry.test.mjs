import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GOVERNED_METRIC_CONTRACT_ID,
  GOVERNED_METRIC_REQUIRED_FIELDS,
  METRIC_LIFECYCLE_STATES,
  validateGovernedMetric
} from '../src/domains/metric-registry/schema.mjs';
import { GovernedMetricRegistry } from '../src/domains/metric-registry/registry.mjs';

const schema = JSON.parse(readFileSync(new URL('../docs/contracts/hapa.governed-metric.v1.schema.json', import.meta.url)));
const fixture = JSON.parse(readFileSync(new URL('../docs/contracts/examples/hapa.governed-metric-registry.v1.example.json', import.meta.url)));
const documentation = readFileSync(new URL('../docs/GOVERNED_METRIC_REGISTRY.md', import.meta.url), 'utf8');

const metricFromSeed = seed => ({
  contract_id: GOVERNED_METRIC_CONTRACT_ID,
  ...structuredClone(seed),
  truth: structuredClone(fixture.common.truth),
  freshness: structuredClone(fixture.common.freshness),
  lineage: structuredClone(fixture.common.lineage),
  created_at: fixture.common.created_at,
  updated_at: fixture.common.updated_at
});

const createRegistry = () => {
  const registry = new GovernedMetricRegistry();
  fixture.metric_seeds.map(metricFromSeed).forEach(metric => registry.register(metric));
  return registry;
};

test('HCAT-608 schema requires the complete governed metric vocabulary', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, GOVERNED_METRIC_REQUIRED_FIELDS);
  for (const field of ['expression','aggregation','numerator','denominator','additivity','entity_grain','time_grain','null_behavior','zero_behavior','unit','format','dimensions','owner','sensitivity','certification','version']) assert.ok(schema.required.includes(field), field);
  assert.deepEqual(schema.properties.lifecycle.properties.state.enum, METRIC_LIFECYCLE_STATES);
});

test('every fixture metric is complete, versioned, explainable, and auditable', () => {
  const registry = new GovernedMetricRegistry();
  const metrics = fixture.metric_seeds.map(metricFromSeed);
  for (const metric of metrics) {
    assert.deepEqual(validateGovernedMetric(metric), { ok: true, errors: [] }, metric.id);
    assert.equal(registry.register(metric).inserted, true);
    assert.ok(metric.dimensions.every(dimension => dimension.reason.length > 0));
  }
  assert.equal(registry.auditLog().length, metrics.length);
  assert.deepEqual([...new Set(registry.auditLog().map(event => event.lifecycle))].sort(), [...METRIC_LIFECYCLE_STATES].sort());
  assert.ok(registry.auditLog().every(event => event.payload_digest.startsWith('sha256:') && event.decision_effect === 'none'));
});

test('registration is idempotent and conflicting immutable versions fail closed', () => {
  const registry = new GovernedMetricRegistry();
  const metric = metricFromSeed(fixture.metric_seeds[0]);
  assert.equal(registry.register(metric).inserted, true);
  assert.deepEqual(registry.register(structuredClone(metric)), { inserted: false, deduped: true, metric });
  const changed = structuredClone(metric); changed.expression = 'sum(unreviewed_value)';
  assert.throws(() => registry.register(changed), /metric version collision/);
  assert.equal(registry.auditLog().length, 1);
});

test('search handles questions and IDs plus every governed filter without recomputation', () => {
  const registry = createRegistry();
  assert.deepEqual(registry.search({ q: 'after refunds' }).map(metric => metric.id), ['hapa://analytics/metric/net-revenue']);
  assert.deepEqual(registry.search({ q: 'hapa://analytics/metric/available-units' }).map(metric => metric.id), ['hapa://analytics/metric/available-units']);
  assert.deepEqual(registry.search({ domain: 'commerce' }).map(metric => metric.id), ['hapa://analytics/metric/net-revenue']);
  assert.equal(registry.search({ owner: 'supply' }).length, 2);
  assert.deepEqual(registry.search({ lifecycle: 'draft' }).map(metric => metric.id), ['hapa://analytics/metric/available-units']);
  assert.deepEqual(registry.search({ sensitivity: 'restricted' }).map(metric => metric.id), ['hapa://analytics/metric/available-units']);
  assert.deepEqual(registry.search({ certification: 'expired' }).map(metric => metric.id), ['hapa://analytics/metric/sell-through-rate']);
  assert.equal(registry.search({ latest_only: false }).length, fixture.metric_seeds.length);
});

test('compatibility keeps valid, constrained, rejected, and unknown dimensions visible with exact reasons', () => {
  const registry = createRegistry();
  const result = registry.compatibility('hapa://analytics/metric/available-units', '1.0.0', [
    'hapa://analytics/dimension/product',
    'hapa://analytics/dimension/time',
    'hapa://analytics/dimension/customer-cohort',
    'hapa://analytics/dimension/supplier'
  ]);
  assert.equal(result.entity_grain, 'inventory_snapshot');
  assert.equal(result.time_grain, 'instant');
  assert.deepEqual(result.dimensions.map(({ status, valid }) => [status, valid]), [
    ['compatible', true], ['requires_filter', false], ['incompatible', false], ['incompatible', false]
  ]);
  assert.ok(result.dimensions.every(dimension => dimension.reason));
  assert.match(result.dimensions.at(-1).reason, /inventory_snapshot × instant/);
});

test('version compare materializes field-level semantic, lifecycle, and usage changes', () => {
  const registry = createRegistry();
  const comparison = registry.compareVersions('hapa://analytics/metric/net-revenue', '1.0.0', '2.0.0');
  const paths = new Set(comparison.differences.map(item => item.path));
  assert.equal(comparison.changed, true);
  assert.ok(paths.has('expression'));
  assert.ok(paths.has('numerator.expression'));
  assert.ok(paths.has('lifecycle.state'));
  assert.ok(paths.has('certification.status'));
  assert.ok(paths.has('usage_lineage'));
  assert.equal(comparison.decision_effect, 'none');
});

test('lifecycle preview is separately authorized, pure, and incapable of implicit action', () => {
  const registry = createRegistry();
  const auditBefore = registry.auditLog();
  const metricBefore = registry.get('hapa://analytics/metric/net-revenue', '2.0.0');

  const denied = registry.previewLifecycleTransition({
    id: metricBefore.id, version: metricBefore.version, to_state: 'deprecated', actor_ref: 'hapa://actor/operator', authorization: {}
  });
  assert.equal(denied.authorized, false);
  assert.ok(denied.reasons.length >= 2);

  const allowed = registry.previewLifecycleTransition({
    id: metricBefore.id, version: metricBefore.version, to_state: 'deprecated', actor_ref: 'hapa://actor/operator',
    authorization: { actor_ref: 'hapa://actor/operator', capability: 'analytics.metric.lifecycle.preview', decision: 'allow' }
  });
  assert.equal(allowed.authorized, true);
  assert.deepEqual({ implicit_actions: allowed.implicit_actions, registry_mutations: allowed.registry_mutations, decision_effect: allowed.decision_effect, external_writes: allowed.external_writes },
    { implicit_actions: 0, registry_mutations: 0, decision_effect: 'none', external_writes: 0 });
  assert.deepEqual(registry.get(metricBefore.id, metricBefore.version), metricBefore);
  assert.deepEqual(registry.auditLog(), auditBefore);
  assert.equal(registry.transitionLifecycle, undefined);
});

test('summary provides Metric Codex lifecycle, certification, owner, and sensitivity readouts', () => {
  const summary = createRegistry().summary();
  assert.equal(summary.metric_count, 4);
  assert.equal(summary.version_count, 5);
  assert.deepEqual(summary.lifecycle, { draft: 1, superseded: 1, certified: 1, deprecated: 1 });
  assert.deepEqual(summary.certification, { uncertified: 1, revoked: 1, certified: 1, expired: 1 });
  assert.equal(summary.owners.supply, 2);
});

test('documentation preserves one metric spine and identifies the exact remaining rendered integration', () => {
  assert.match(documentation, /may not redefine or recompute a metric independently/);
  assert.match(documentation, /search\/filter rail, certification\/ownership readouts, card\/table library, resident dossier, compatibility lattice, and version timeline/);
  assert.match(documentation, /Visual\/Narrative\/Table\/JSON\/Explain parity/);
  assert.match(documentation, /implicit_actions: 0/);
});
