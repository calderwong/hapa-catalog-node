#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';

const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-golden-path-'));
const boardLogPath = join(temp, 'events.ndjson');
writeFileSync(boardLogPath, '');
const core = createCore({ root: process.cwd(), dataDir: temp, artifactDir: join(temp, 'artifacts'), boardLogPath, token: 'golden-path-token' });

try {
  const first = core.seedAgentNativeDemo({ actor: 'golden-path-smoke' });
  const golden = core.agentNativeGoldenPath();
  assert.deepEqual(golden.steps.map(step => step.step), ['signal', 'thesis', 'forecast', 'opportunity', 'proposal', 'allocation', 'approval', 'reference_action_receipt', 'outcome', 'learning']);
  assert.equal(golden.external_writes, 0);
  assert.equal(golden.human_gate_project_blockers, 0);
  assert.equal(golden.truth_class, 'fixture_proof');
  assert.equal(golden.production_credit, false);

  const actionRuns = core.actionRuns({ limit: 500 }).runs;
  const receipts = core.actionReceipts({ limit: 500 }).receipts;
  assert.ok(actionRuns.some(run => run.status === 'denied'));
  assert.ok(actionRuns.some(run => run.status === 'timed_out'));
  assert.ok(actionRuns.some(run => run.status === 'retryable'));
  assert.ok(actionRuns.some(run => run.status === 'rolled_back'));
  assert.ok(receipts.some(receipt => receipt.status === 'partial'));
  assert.ok(receipts.some(receipt => receipt.receipt_type === 'rollback'));
  assert.equal(first.governed_actions.scenarios.duplicate.duplicate, true);
  assert.equal(actionRuns.every(run => run.external_writes === 0), true);

  const scopeKey = core.resolveOperatorShellScope('shell-demo-cascadia').resolved_scope.intersection_key;
  const insufficient = core.evaluateAgentAuthority({ shell_id: 'shell-demo-cascadia', action_type: 'inventory.transfer', scope_key: scopeKey, amount: 1_000_000, units: 100, margin: 0.4, risk_score: 0.1, account_id: 'budget-demo-cascadia-inventory_otb' });
  assert.equal(insufficient.execute_allowed, false);
  assert.ok(insufficient.violations.some(violation => ['amount_threshold', 'budget_exceeded'].includes(violation.code)));
  assert.ok(first.signals.deliveries.deliveries.some(delivery => delivery.warnings.some(warning => warning.code === 'stale' || warning.code === 'missing')));
  assert.ok(first.councils.sessions[0].conflicts.length >= 5);
  assert.throws(() => core.runShellForecast({ shell_id: 'shell-demo-current' }), /shell_retired_new_work_frozen/);

  const beforeRepeat = {
    shells: core.listOperatorShells().shells.length,
    actions: core.actionRuns({ limit: 500 }).runs.length,
    outcomes: core.outcomes({ limit: 500 }).outcomes.length,
    stories: core.businessOutcomeStories().stories.length,
    readiness: core.truthMetrics()
  };
  core.seedAgentNativeDemo({ actor: 'golden-path-smoke-repeat' });
  const afterRepeat = {
    shells: core.listOperatorShells().shells.length,
    actions: core.actionRuns({ limit: 500 }).runs.length,
    outcomes: core.outcomes({ limit: 500 }).outcomes.length,
    stories: core.businessOutcomeStories().stories.length,
    readiness: core.truthMetrics()
  };
  assert.equal(afterRepeat.shells, beforeRepeat.shells);
  assert.equal(afterRepeat.actions, beforeRepeat.actions);
  assert.equal(afterRepeat.outcomes, beforeRepeat.outcomes);
  assert.equal(afterRepeat.stories, beforeRepeat.stories);
  assert.deepEqual(afterRepeat.readiness.primary, beforeRepeat.readiness.primary);

  console.log(JSON.stringify({
    ok: true,
    golden_steps: golden.steps,
    failure_paths: ['denial', 'conflict', 'stale_or_missing_data', 'insufficient_budget', 'timeout', 'duplicate', 'partial_receipt', 'rollback', 'retirement_freeze'],
    counts: { shells: afterRepeat.shells, action_runs: afterRepeat.actions, receipts: receipts.length, outcomes: afterRepeat.outcomes, stories: afterRepeat.stories },
    truth: { class: golden.truth_class, production_credit: golden.production_credit, external_writes: golden.external_writes, project_blockers: golden.human_gate_project_blockers },
    repeated_seed_idempotent: true
  }, null, 2));
} finally {
  core.close();
}
