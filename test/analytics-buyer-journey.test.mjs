import test from 'node:test';
import assert from 'node:assert/strict';
import { BUYER_JOURNEY_STAGES, BuyerJourneyError, createBuyerJourney } from '../src/domains/analytics/buyer-journey.mjs';

const counts = [10000, 7600, 6100, 5000, 4300, 3500, 2900, 2500, 2480, 2460];
const stages = BUYER_JOURNEY_STAGES.map((id, index) => {
  const entered = counts[index], advanced = Math.max(0, entered - [2400, 1500, 1100, 700, 800, 600, 400, 20, 20, 0][index]);
  const scope = multiplier => ({ entered: Math.round(entered * multiplier), advanced: Math.round(advanced * multiplier), abandoned: Math.round((entered - advanced) * multiplier), excluded: index === 0 ? Math.round(100 * multiplier) : 0, revenue: index >= 7 ? Math.round(312500 * multiplier) : 0, lost_revenue: Math.round((entered - advanced) * 125 * multiplier) });
  return { id, label: id.replaceAll('_', ' '), scopes: { event: scope(1), item: scope(1.35) }, owner_ref: `agent:${id}`, freshness: { state: id === 'checkout' ? 'stale' : 'fresh', observed_at: '2026-07-11T22:00:00Z', age_seconds: id === 'checkout' ? 900 : 30 }, truth_class: id === 'entitlement' ? 'mixed' : 'production', cell_ids: [`cell:${id}:entered`, `cell:${id}:advanced`], source_refs: [`event:${id}`], drill_path: ['ecommerce', 'journey', id] };
});
const input = { context: { period: { start: '2026-06-01', end: '2026-07-01', timezone: 'America/Los_Angeles' }, scope: { sphere: 'all-business' }, currency: 'CAD', comparison: 'previous_period', minimum_cohort_size: 25 }, grain: 'event', stages, selected_stage: 'checkout', comparisons: [{ dimension: 'device', key: 'mobile', cohort_size: 4000, conversion_rate: .23, revenue: 140000, cell_ids: ['cell:device:mobile'] }, { dimension: 'cohort', key: 'new-west', cohort_size: 12, conversion_rate: .2, revenue: 3000, cell_ids: ['cell:cohort:new-west'] }] };

test('canonical buyer journey reconciles ten event-scoped stages and executive outcomes', () => {
  const journey = createBuyerJourney(input);
  assert.equal(journey.stages.length, 10);
  assert.equal(journey.grain, 'event');
  assert.equal(journey.summary.entered, 10000);
  assert.equal(journey.summary.revenue, 312500);
  assert.ok(journey.summary.conversion_rate > 0);
  assert.deepEqual(journey.supported_drilldowns, ['time', 'device', 'channel', 'collection', 'product', 'offer', 'cohort']);
  assert.deepEqual(journey.twins, ['visual', 'narrative', 'table', 'json', 'explain']);
  assert.deepEqual(journey.effects, { operational_writes: 0, configuration_writes: 0, external_writes: 0 });
  assert.ok(Object.isFrozen(journey));
});

test('item grain, selected dossier, fallout, stale truth, and proposal boundary retain evidence', () => {
  const journey = createBuyerJourney({ ...input, grain: 'item', selected_stage: 'checkout' });
  assert.equal(journey.grain, 'item');
  assert.equal(journey.selected_stage.id, 'checkout');
  assert.equal(journey.resident_dossier.populations.entered, Math.round(2900 * 1.35));
  assert.equal(journey.resident_dossier.freshness.state, 'stale');
  assert.equal(journey.resident_dossier.proposal.execution_authority, 'none');
  assert.ok(journey.fallout.find(row => row.stage_id === 'cart').lost_revenue > 0);
  assert.ok(journey.stable_cell_ids.includes('cell:checkout:advanced'));
});

test('privacy-small cohorts are suppressed before values or cells enter the result', () => {
  const comparison = createBuyerJourney(input).comparisons.find(row => row.dimension === 'cohort');
  assert.equal(comparison.privacy_state, 'suppressed');
  assert.equal(comparison.conversion_rate, null);
  assert.equal(comparison.revenue, null);
  assert.deepEqual(comparison.cell_ids, []);
});

test('missing/order/duplicate/grain/population/citation/selection and dimension violations fail closed', () => {
  const cases = [
    [() => createBuyerJourney({ ...input, stages: stages.slice(1) }), 'missing_stages'],
    [() => createBuyerJourney({ ...input, stages: [...stages].reverse() }), 'stage_order'],
    [() => createBuyerJourney({ ...input, stages: [...stages, stages[0]] }), 'duplicate_stage'],
    [() => createBuyerJourney({ ...input, grain: 'session' }), 'invalid_enum'],
    [() => createBuyerJourney({ ...input, stages: stages.map(row => row.id === 'cart' ? { ...row, scopes: { ...row.scopes, event: { ...row.scopes.event, advanced: row.scopes.event.entered + 1 } } } : row) }), 'invalid_population'],
    [() => createBuyerJourney({ ...input, stages: stages.map(row => row.id === 'cart' ? { ...row, cell_ids: [] } : row) }), 'citations_required'],
    [() => createBuyerJourney({ ...input, selected_stage: 'mystery' }), 'unknown_stage'],
    [() => createBuyerJourney({ ...input, comparisons: [{ dimension: 'secret', key: 'x', cohort_size: 30, conversion_rate: 1, revenue: 1, cell_ids: [] }] }), 'invalid_enum']
  ];
  for (const [run, code] of cases) assert.throws(run, error => error instanceof BuyerJourneyError && error.code === code && error.toJSON().external_writes === 0);
});
