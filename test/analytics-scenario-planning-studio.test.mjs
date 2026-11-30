import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScenarioPlanningStudio, promoteScenarioPlan, reviseScenario, rollbackScenario, scenarioPlanningFixture } from '../src/domains/analytics/scenario-planning-studio.mjs';

test('four scenarios preserve locked actuals and expose all consequence diffs', () => {
  const model = scenarioPlanningFixture();
  const canonical = model.scenarios.find(scenario => scenario.kind === 'canonical');
  assert.equal(model.scenarios.length, 4);
  assert.deepEqual(model.metrics, ['demand', 'stock', 'service', 'revenue', 'margin', 'cash', 'capacity', 'spend']);
  assert.deepEqual(canonical.outcomes, Object.fromEntries(model.metrics.map(metric => [metric, model.actuals[metric]])));
  assert.ok(Object.values(canonical.diffs).every(diff => diff.delta === 0));
  assert.ok(model.context.actuals_locked && model.scenarios.every(scenario => scenario.digest.startsWith('sha256:')));
  assert.ok(model.comparison.every(row => row.values.length === 4));
  assert.deepEqual(model.effects, { actual_mutations: 0, plan_promotions: 0, operational_actions: 0, external_writes: 0 });
});

test('revision promotion and rollback preserve exact digests and plan-only authority', () => {
  const model = scenarioPlanningFixture({ selected_scenario_id: 'scenario:custom' });
  const revision = reviseScenario(model, { scenario_id: 'scenario:custom', assumptions: { demand_pct: .12 } });
  assert.equal(revision.parent_digest, model.selected.digest);
  assert.equal(revision.scenario.diffs.demand.next, 1120);
  assert.equal(revision.actual_mutated, false);
  const promotion = promoteScenarioPlan(model, { scenario_id: 'scenario:upside' });
  assert.equal(promotion.promotion_target, 'plan_only');
  assert.equal(promotion.operational_authority, 'none');
  assert.throws(() => promoteScenarioPlan(model, { scenario_id: 'scenario:canonical' }), error => error.code === 'canonical_promotion_forbidden');
  const rollback = rollbackScenario(model, { digest: model.scenarios[2].digest });
  assert.equal(rollback.restored_scenario_id, 'scenario:downside');
  assert.equal(rollback.actual_mutated, false);
});

test('missing actuals, invalid branches, assumptions, selections and digests fail closed', () => {
  assert.throws(() => buildScenarioPlanningStudio(), error => error.code === 'actual_required');
  const model = scenarioPlanningFixture();
  const rows = model.scenarios.map(scenario => structuredClone(scenario));
  assert.throws(() => buildScenarioPlanningStudio({ actuals: model.actuals, query_version: 'v', scenarios: rows.slice(0, 3) }), error => error.code === 'four_scenarios_required');
  rows[0].assumptions.demand_pct = Number.NaN;
  assert.throws(() => buildScenarioPlanningStudio({ actuals: model.actuals, query_version: 'v', scenarios: rows }), error => error.code === 'invalid_assumption');
  const drift = model.scenarios.map(scenario => structuredClone(scenario));
  drift[0].assumptions.price_pct = .01;
  assert.throws(() => buildScenarioPlanningStudio({ actuals: model.actuals, query_version: 'v', scenarios: drift }), error => error.code === 'canonical_isolation');
  assert.throws(() => scenarioPlanningFixture({ selected_scenario_id: 'missing' }), error => error.code === 'unknown_selected_scenario');
  assert.throws(() => rollbackScenario(model, { digest: 'bad' }), error => error.code === 'unknown_rollback_digest');
});
