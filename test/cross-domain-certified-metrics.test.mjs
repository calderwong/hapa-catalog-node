import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateGovernedMetric } from '../src/domains/metric-registry/schema.mjs';
import { GovernedMetricRegistry } from '../src/domains/metric-registry/registry.mjs';
import {
  CERTIFIED_METRIC_FORMULAS,
  CERTIFIED_METRIC_LIBRARY_EFFECTS,
  buildCertifiedMetricCatalog,
  evaluateCertifiedMetric
} from '../src/domains/metric-library/certified-catalog.mjs';

const fixture = JSON.parse(readFileSync(new URL('../data/fixtures/hapa_cross_domain_certified_metrics.json', import.meta.url)));
const documentation = readFileSync(new URL('../docs/CROSS_DOMAIN_CERTIFIED_METRIC_LIBRARY.md', import.meta.url), 'utf8');
const catalog = buildCertifiedMetricCatalog(fixture);

const REQUIRED_DOMAINS = [
  'revenue_margin', 'funnel_customer_marketing', 'inventory_purchasing_logistics', 'manufacturing',
  'reseller_economics', 'catalog_quality', 'forecasts', 'agent_performance'
];

test('HCAT-609 seeds twenty certified metrics across every required operating domain', () => {
  assert.equal(catalog.entries.length, 20);
  assert.deepEqual([...new Set(catalog.entries.map(entry => entry.metric.domain))].sort(), [...REQUIRED_DOMAINS].sort());
  for (const domain of REQUIRED_DOMAINS) assert.ok(catalog.entries.filter(entry => entry.metric.domain === domain).length >= 2, domain);
  assert.equal(new Set(catalog.entries.map(entry => entry.metric.id)).size, catalog.entries.length);
});

test('every seeded metric fully satisfies the governed schema and certification contract', () => {
  for (const entry of catalog.entries) {
    const { metric } = entry;
    assert.deepEqual(validateGovernedMetric(metric), { ok: true, errors: [] }, metric.id);
    assert.equal(metric.lifecycle.state, 'certified');
    assert.equal(metric.certification.status, 'certified');
    assert.equal(metric.certification.certifier_ref, 'hapa://agent/metric-council');
    assert.ok(metric.certification.evidence_refs.some(ref => ref.startsWith('hapa://evidence/metric-certification/')));
    assert.ok(metric.owner.identity_ref.startsWith('hapa://agent/'));
    assert.ok(metric.expression && metric.aggregation && metric.numerator.expression && metric.denominator.expression);
    assert.ok(metric.additivity.reason && metric.entity_grain && metric.time_grain);
    assert.ok(metric.zero_behavior.meaning && metric.null_behavior.input_null);
    assert.ok(metric.unit.code && metric.format.style);
    assert.ok(metric.lineage.transformation_digest.startsWith('sha256:'));
    assert.equal(Object.isFrozen(metric), true);
  }
});

test('every formula example has at least two executable vectors and exact expected behavior', () => {
  assert.deepEqual(new Set(catalog.entries.map(entry => entry.formula_key)), new Set(Object.keys(CERTIFIED_METRIC_FORMULAS)));
  for (const entry of catalog.entries) {
    assert.ok(entry.formula_example.includes('='), `${entry.metric.id} needs an equation example`);
    assert.ok(entry.test_vectors.length >= 2, entry.metric.id);
    for (const vector of entry.test_vectors) {
      const inputBefore = structuredClone(vector.input);
      const actual = evaluateCertifiedMetric(entry.formula_key, vector.input);
      if (vector.expected === null) assert.equal(actual, null, `${entry.metric.id}/${vector.name}`);
      else assert.ok(Math.abs(actual - vector.expected) <= (vector.tolerance ?? 1e-12), `${entry.metric.id}/${vector.name}: expected ${vector.expected}, received ${actual}`);
      assert.deepEqual(vector.input, inputBefore, `${entry.metric.id}/${vector.name} mutated input`);
    }
  }
});

test('all dimensions remain explicit, reasoned, and compatible with registry queries', () => {
  const registry = new GovernedMetricRegistry();
  for (const entry of catalog.entries) registry.register(entry.metric);
  for (const entry of catalog.entries) {
    const dimensions = entry.metric.dimensions;
    assert.ok(dimensions.some(dimension => dimension.status === 'compatible'), `${entry.metric.id} needs a compatible dimension`);
    assert.ok(dimensions.every(dimension => dimension.reason.length >= 12), `${entry.metric.id} needs compatibility reasons`);
    const result = registry.compatibility(entry.metric.id, entry.metric.version, dimensions.map(item => item.dimension_ref));
    assert.equal(result.dimensions.length, dimensions.length);
    assert.deepEqual(result.dimensions.map(item => item.reason), dimensions.map(item => item.reason));
    assert.equal(result.entity_grain, entry.metric.entity_grain);
    assert.equal(result.time_grain, entry.metric.time_grain);
  }
});

test('the existing governed registry registers and searches the full certified library', () => {
  const registry = new GovernedMetricRegistry();
  for (const entry of catalog.entries) assert.equal(registry.register(entry.metric).inserted, true);
  assert.equal(registry.search({ certification: 'certified' }).length, 20);
  assert.equal(registry.search({ lifecycle: 'certified' }).length, 20);
  for (const domain of REQUIRED_DOMAINS) assert.equal(registry.search({ domain }).length, catalog.entries.filter(entry => entry.metric.domain === domain).length);
  assert.deepEqual(registry.search({ q: 'How accurate is the forecast?' }).map(metric => metric.id), ['hapa://analytics/metric/forecast-accuracy-wape']);
  assert.deepEqual(registry.search({ q: 'hapa://analytics/metric/catalog-completeness' }).map(metric => metric.id), ['hapa://analytics/metric/catalog-completeness']);
  assert.equal(registry.auditLog().length, 20);
  assert.ok(registry.auditLog().every(event => event.lifecycle === 'certified' && event.certification === 'certified' && event.decision_effect === 'none'));
});

test('formula and registration replay are deterministic and idempotent', () => {
  const second = buildCertifiedMetricCatalog(structuredClone(fixture));
  assert.deepEqual(second, catalog);
  const registry = new GovernedMetricRegistry();
  for (const entry of catalog.entries) {
    assert.equal(registry.register(entry.metric).inserted, true);
    assert.equal(registry.register(structuredClone(entry.metric)).deduped, true);
  }
  assert.equal(registry.auditLog().length, 20);
});

test('certified catalog evaluation performs zero business or external writes', () => {
  assert.deepEqual(CERTIFIED_METRIC_LIBRARY_EFFECTS, { registry_writes: 0, business_writes: 0, external_writes: 0 });
  assert.deepEqual(catalog.effects, CERTIFIED_METRIC_LIBRARY_EFFECTS);
  assert.equal('write' in catalog, false);
  assert.equal('publish' in catalog, false);
  assert.equal('execute' in catalog, false);
});

test('documentation names every operating area and preserves fixture and authority truth', () => {
  for (const phrase of ['Revenue and margin', 'Funnel, customer, and marketing', 'Inventory, purchasing, and logistics', 'Manufacturing', 'Reseller economics', 'Catalog quality', 'Forecasts', 'Agent performance']) assert.match(documentation, new RegExp(phrase));
  assert.match(documentation, /deterministic fixture proof, not production evidence/);
  assert.match(documentation, /registry_writes: 0/);
  assert.match(documentation, /must use governed result cells/);
});
