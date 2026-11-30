import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ANALYTIC_RESULT_CELL_CONTRACT,
  aggregateAnalyticResultCell,
  createAnalyticResultCell
} from '../src/domains/analytics/result-cells.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/hapa_analytics_result_cell_cases.json', 'utf8'));
const byId = Object.fromEntries(fixture.contributions.map(item => [item.contribution_id, item]));
const baseOptions = { as_of: fixture.as_of, metric_ref: fixture.metric_ref, coordinates: fixture.coordinates };

test('HCAT-610 publishes a closed truth-safe zero-write result-cell schema and documentation', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.analytics-result-cell.v1.schema.json', 'utf8'));
  const document = readFileSync('docs/ANALYTICS_RESULT_CELL_TRUTH.md', 'utf8');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.analytics-result-cell.v1.schema.json');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.authority_effect.const, 'none');
  assert.equal(schema.properties.external_writes.const, 0);
  for (const term of ['fixture', 'production', 'forecast', 'scenario', 'missing', 'stale', 'observed and ingested', 'confidence eligibility', 'Privacy is fail-closed', 'external_writes: 0']) assert.match(document, new RegExp(term, 'i'));
});

test('single result cells preserve truth, freshness, quality, confidence, completeness, and lineage', () => {
  const source = byId['production-actual'];
  const result = createAnalyticResultCell(source, { ...baseOptions, aggregation: 'sum' });
  assert.equal(result.contract, ANALYTIC_RESULT_CELL_CONTRACT);
  assert.equal(result.value, 1200);
  assert.deepEqual(result.truth, { mode: 'single', kind: 'production', class: 'production_evidence' });
  assert.equal(result.freshness.state, 'fresh');
  assert.equal(result.freshness.oldest_observed_at, source.freshness.observed_at);
  assert.equal(result.freshness.newest_ingested_at, source.freshness.ingested_at);
  assert.deepEqual(result.quality, source.quality);
  assert.deepEqual(result.confidence, source.confidence);
  assert.equal(result.completeness, 'complete');
  assert.deepEqual(result.lineage, source.lineage);
  assert.deepEqual(result.composition.contributing_source_refs, ['hapa://orders/actual-1']);
  assert.equal(result.authority_effect, 'none');
  assert.equal(result.external_writes, 0);
});

test('fixture, production, forecast, scenario, missing, fresh, and stale never merge silently', () => {
  assert.throws(() => aggregateAnalyticResultCell([byId['production-actual'], byId['fixture-reference']], baseOptions), /mixed truth requires explicit/);
  const staleProduction = structuredClone(byId['production-actual']);
  staleProduction.contribution_id = 'production-stale';
  staleProduction.freshness.observed_at = '2026-07-01T00:00:00.000Z';
  staleProduction.freshness.ingested_at = '2026-07-01T00:01:00.000Z';
  assert.throws(() => aggregateAnalyticResultCell([byId['production-actual'], staleProduction], baseOptions), /mixed freshness requires explicit/);
});

test('explicitly mixed cells expose all contributing truth, source, completeness, time, quality, and confidence boundaries', () => {
  const inputs = ['production-actual', 'fixture-reference', 'forecast-stale', 'scenario-branch', 'missing-source'].map(id => byId[id]);
  const result = aggregateAnalyticResultCell(inputs, { ...baseOptions, aggregation: 'sum', allow_mixed_truth: true, allow_mixed_freshness: true });
  assert.equal(result.value, 4350);
  assert.equal(result.composition.mode, 'mixed');
  assert.equal(result.truth.mode, 'mixed');
  assert.deepEqual(result.composition.contributing_truth_kinds, ['fixture', 'forecast', 'missing', 'production', 'scenario']);
  assert.deepEqual(result.composition.contributing_truth_classes, ['assumption', 'fixture_proof', 'model_output', 'production_evidence', 'scaffold']);
  assert.deepEqual(result.composition.contributing_freshness_states, ['fresh', 'stale']);
  assert.equal(result.composition.contributing_source_refs.length, 5);
  assert.deepEqual(result.composition.contributing_completeness, ['complete', 'missing']);
  assert.equal(result.composition.contributors.length, 5);
  for (const contributor of result.composition.contributors) {
    assert.ok(contributor.observed_at);
    assert.ok(contributor.ingested_at);
    assert.ok(contributor.quality_status);
    assert.equal(typeof contributor.confidence_eligible, 'boolean');
    assert.ok(contributor.source_refs.length >= 1);
  }
  assert.equal(result.freshness.state, 'stale');
  assert.equal(result.freshness.oldest_observed_at, '2026-07-08T12:00:00.000Z');
  assert.equal(result.freshness.newest_ingested_at, '2026-07-10T19:31:00.000Z');
  assert.deepEqual(result.quality, { status: 'warning', score: 0.75, issue_codes: ['fixture_not_production', 'forecast_outdated', 'source_missing'] });
  assert.equal(result.confidence.eligible, false);
  assert.equal(result.confidence.score, null);
  assert.ok(result.confidence.reason_codes.includes('fixture_not_confidence_eligible'));
  assert.ok(result.confidence.reason_codes.includes('source_missing'));
  assert.equal(result.completeness, 'partial');
});

test('missing remains null rather than zero and never becomes confidence eligible', () => {
  const result = createAnalyticResultCell(byId['missing-source'], { ...baseOptions, aggregation: 'sum' });
  assert.equal(result.value, null);
  assert.equal(result.value_type, 'null');
  assert.equal(result.truth.mode, 'missing');
  assert.equal(result.composition.mode, 'missing');
  assert.equal(result.completeness, 'missing');
  assert.equal(result.confidence.eligible, false);
  assert.equal(result.confidence.score, null);
});

test('privacy suppression fails closed before truth mixing and leaks no protected metadata', () => {
  const result = aggregateAnalyticResultCell([byId['production-actual'], byId['privacy-suppressed']], baseOptions);
  assert.equal(result.value, null);
  assert.equal(result.value_type, 'null');
  assert.equal(result.completeness, 'suppressed');
  assert.equal(result.truth.mode, 'suppressed');
  assert.equal(result.composition.mode, 'suppressed');
  assert.deepEqual(result.composition.contributing_truth_kinds, []);
  assert.deepEqual(result.composition.contributing_truth_classes, []);
  assert.deepEqual(result.composition.contributing_source_refs, []);
  assert.deepEqual(result.composition.contributors, []);
  assert.deepEqual(result.lineage, []);
  assert.deepEqual(result.freshness, { state: 'suppressed', oldest_observed_at: null, newest_observed_at: null, oldest_ingested_at: null, newest_ingested_at: null, evaluated_at: fixture.as_of });
  assert.deepEqual(result.quality, { status: 'suppressed', score: null, issue_codes: [] });
  assert.deepEqual(result.confidence, { eligible: false, score: null, reason_codes: ['privacy_suppressed'] });
  assert.deepEqual(result.privacy, { decision: 'suppress', policy_refs: ['hapa://policy/customer-minimum-cohort-v1'], suppressed_contributors: 1 });
});

test('replay is deterministic across contribution and coordinate key order', () => {
  const first = aggregateAnalyticResultCell([byId['production-actual'], byId['scenario-branch']], { ...baseOptions, allow_mixed_truth: true });
  const second = aggregateAnalyticResultCell([reverseObjectKeys(byId['scenario-branch']), reverseObjectKeys(byId['production-actual'])], { ...baseOptions, coordinates: reverseObjectKeys(baseOptions.coordinates), allow_mixed_truth: true });
  assert.deepEqual(first, second);
});

test('inputs are unchanged, outputs are deeply immutable, and invalid evidence fails closed', () => {
  const input = structuredClone(byId['production-actual']);
  const before = structuredClone(input);
  const result = createAnalyticResultCell(input, baseOptions);
  assert.deepEqual(input, before);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.composition.contributors[0]), true);
  assert.throws(() => { result.value = 4; }, TypeError);
  assert.throws(() => createAnalyticResultCell({ ...input, freshness: { ...input.freshness, ingested_at: '2026-07-10T18:00:00.000Z' } }, baseOptions), /cannot precede/);
  assert.throws(() => createAnalyticResultCell({ ...byId['missing-source'], value: 0 }, baseOptions), /missing contribution value must be null/);
  assert.throws(() => createAnalyticResultCell({ ...input, confidence: { eligible: false, score: 0.5, reason_codes: [] } }, baseOptions), /ineligible confidence/);
});

test('the isolated result-cell module exposes no provider, network, filesystem, database, or write path', async () => {
  const source = readFileSync('src/domains/analytics/result-cells.mjs', 'utf8');
  assert.match(source, /node:crypto/);
  assert.doesNotMatch(source, /node:(fs|http|https|net)|fetch\s*\(|sqlite|writeFile|appendFile|spawn\s*\(|exec\s*\(/);
  assert.deepEqual(Object.keys(await import('../src/domains/analytics/result-cells.mjs')).sort(), [
    'ANALYTIC_RESULT_CELL_CONTRACT',
    'aggregateAnalyticResultCell',
    'createAnalyticResultCell'
  ]);
});

function reverseObjectKeys(value) {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).reverse().map(key => [key, reverseObjectKeys(value[key])]));
}
