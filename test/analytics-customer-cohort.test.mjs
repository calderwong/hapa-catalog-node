import test from 'node:test';
import assert from 'node:assert/strict';
import { CustomerCohortError, createCustomerCohortIntelligence } from '../src/domains/analytics/customer-cohort.mjs';

const visible = { id: 'cohort_jan', label: 'January acquisition', dimension: 'acquisition_month', eligible_population: 120, new_customers: 80, repeat_customers: 40, orders: 210, revenue: 31500, frequency: 1.75, aov: 150, lifetime_contribution: 16800, refunds: 1200, returns: 8, rfm_band: 'loyal', retention_curve: [{ age: 0, rate: 1, cell_id: 'cell:jan:retention:0' }, { age: 1, rate: .62, cell_id: 'cell:jan:retention:1' }, { age: 2, rate: .48, cell_id: 'cell:jan:retention:2' }], category_migration: [{ from: 'Avatars', to: 'Protocol', customers: 22, contribution: 4400, cell_id: 'cell:jan:migration:1' }], cell_ids: ['cell:jan:retention:0', 'cell:jan:retention:1', 'cell:jan:retention:2', 'cell:jan:value'], pseudonymous_ids: ['cust_a19f', 'cust_b72e'], owner_ref: 'agent:customer-intelligence', freshness: { state: 'fresh', observed_at: '2026-07-11T22:00:00Z', age_seconds: 45 }, truth_class: 'production' };
const small = { ...visible, id: 'cohort_small', label: 'Small West cohort', eligible_population: 12, pseudonymous_ids: ['raw-person'], cell_ids: ['secret-cell'] };
const sensitive = { ...visible, id: 'cohort_sensitive', label: 'Sensitive cohort', dimension: 'health_status', eligible_population: 200, pseudonymous_ids: ['raw-person'], cell_ids: ['secret-cell'] };
const input = { policy: { minimum_cohort_size: 25, sensitive_dimensions: ['health_status'], allowed_dimensions: ['acquisition_month', 'first_category', 'channel', 'region'], pseudonymous_prefix: 'cust_' }, context: { period: { start: '2026-01-01', end: '2026-07-01', timezone: 'America/Los_Angeles' }, cohort_basis: 'acquisition_month', cohort_age: 6, comparison: 'previous_period', mode: 'retention', currency: 'CAD' }, cohorts: [visible, small, sensitive], selected_cohort: 'cohort_jan' };

test('eligible cohorts support retention, RFM, migration, value, refunds, returns, and pseudonymous detail', () => {
  const result = createCustomerCohortIntelligence(input);
  assert.equal(result.summary.eligible_customers, 120);
  assert.equal(result.summary.new_customers, 80);
  assert.equal(result.summary.repeat_customers, 40);
  assert.equal(result.summary.frequency, 1.75);
  assert.equal(result.summary.aov, 150);
  assert.equal(result.summary.lifetime_contribution, 16800);
  assert.equal(result.summary.refunds, 1200);
  assert.equal(result.summary.returns, 8);
  assert.equal(result.retention_curves[0].points.length, 3);
  assert.equal(result.rfm_matrix.find(row => row.band === 'loyal').population, 120);
  assert.equal(result.category_migration[0].to, 'Protocol');
  assert.deepEqual(result.resident_dossier.pseudonymous_ids, ['cust_a19f', 'cust_b72e']);
  assert.deepEqual(result.effects, { operational_writes: 0, configuration_writes: 0, external_writes: 0 });
});

test('undersized and sensitive cohorts are value-less before cells or identities enter the result', () => {
  const result = createCustomerCohortIntelligence(input);
  for (const id of ['cohort_small', 'cohort_sensitive']) {
    const row = result.cohorts.find(item => item.id === id);
    assert.equal(row.privacy_state, 'suppressed');
    assert.equal(row.metrics, null);
    assert.deepEqual(row.cell_ids, []);
    assert.deepEqual(row.pseudonymous_ids, []);
  }
  assert.ok(!JSON.stringify(result).includes('raw-person'));
  assert.ok(!JSON.stringify(result).includes('secret-cell'));
});

test('suppressed selected dossier stays locked and value-less', () => {
  const result = createCustomerCohortIntelligence({ ...input, selected_cohort: 'cohort_small' });
  assert.equal(result.resident_dossier.privacy_state, 'suppressed');
  assert.equal(result.resident_dossier.values, null);
  assert.deepEqual(result.resident_dossier.cell_ids, []);
  assert.deepEqual(result.resident_dossier.pseudonymous_ids, []);
});

test('raw identities, unsafe policy, denied basis, retention inflation, duplicates, citations, and selection fail closed', () => {
  const cases = [
    [() => createCustomerCohortIntelligence({ ...input, cohorts: [{ ...visible, pseudonymous_ids: ['person@example.com'] }] }), 'raw_identity'],
    [() => createCustomerCohortIntelligence({ ...input, policy: { ...input.policy, minimum_cohort_size: 1 } }), 'unsafe_minimum'],
    [() => createCustomerCohortIntelligence({ ...input, context: { ...input.context, cohort_basis: 'health_status' } }), 'dimension_denied'],
    [() => createCustomerCohortIntelligence({ ...input, cohorts: [{ ...visible, retention_curve: [{ age: 0, rate: .5, cell_id: 'a' }, { age: 1, rate: .7, cell_id: 'b' }] }] }), 'invalid_retention'],
    [() => createCustomerCohortIntelligence({ ...input, cohorts: [visible, visible] }), 'duplicate_cohort'],
    [() => createCustomerCohortIntelligence({ ...input, cohorts: [{ ...visible, cell_ids: [] }] }), 'citations_required'],
    [() => createCustomerCohortIntelligence({ ...input, selected_cohort: 'missing' }), 'unknown_cohort']
  ];
  for (const [run, code] of cases) assert.throws(run, error => error instanceof CustomerCohortError && error.code === code && error.toJSON().external_writes === 0);
});
