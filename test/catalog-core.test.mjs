import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as createHttpServer } from 'node:http';
import { createCore } from '../src/catalog-core.mjs';
import { parseAmazonListingHtml, parseCamelCamelCamelHtml } from '../src/market-price.mjs';

function makeCore(overrides = {}) {
  const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-core-'));
  const boardLogPath = join(temp, 'events.ndjson');
  writeFileSync(boardLogPath, sampleBoardLog());
  return createCore({
    root: process.cwd(),
    dataDir: temp,
    artifactDir: join(temp, 'artifacts'),
    token: 'test-token',
    boardLogPath,
    enableLegacyDrain: true,
    ...overrides
  });
}

function sampleBoardLog() {
  return [
    {
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'created-1',
      ts: '2026-06-05T21:00:00.000Z',
      actor: 'Test',
      type: 'task_created',
      task_id: 'HCAT-001',
      links: [],
      payload: {
        taskId: 'HCAT-001',
        title: 'Wire board view',
        description: 'Expose board state in the app.',
        column: 'ready',
        lane: 'Web',
        owner: 'Blue',
        priority: 'P0',
        tags: ['board'],
        requirements: ['HAPA-006'],
        acceptance: ['Board renders']
      }
    },
    {
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'created-2',
      ts: '2026-06-05T21:01:00.000Z',
      actor: 'Test',
      type: 'task_created',
      task_id: 'HCAT-002',
      links: [],
      payload: {
        taskId: 'HCAT-002',
        title: 'Future connector',
        description: 'Connector backlog.',
        column: 'backlog',
        lane: 'Connectors',
        owner: 'Green',
        priority: 'P2',
        tags: ['future'],
        requirements: ['CONN-001'],
        acceptance: ['Deferred']
      }
    },
    {
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'moved-1',
      ts: '2026-06-05T21:02:00.000Z',
      actor: 'Test',
      type: 'task_moved',
      task_id: 'HCAT-001',
      links: [],
      payload: {
        from: 'ready',
        to: 'done',
        reason: 'Verified in test.',
        evidence: ['Unit parser passed']
      }
    },
    {
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'checkpoint-1',
      ts: '2026-06-05T21:03:00.000Z',
      actor: 'Test',
      type: 'checkpoint',
      task_id: null,
      links: [],
      payload: {
        title: 'Board checkpoint',
        summary: 'Parser fixture checkpoint.',
        verified: ['done card counted'],
        future_backlog: ['HCAT-002']
      }
    }
  ].map(event => JSON.stringify(event)).join('\n');
}

test('models agent identity as a registry-owned Operator Shell with effective business scope', () => {
  const core = makeCore();
  try {
    const contract = core.operatorShellContract();
    assert.equal(contract.contract, 'hapa.operator-shell.v1');
    assert.equal(contract.identity_boundary.registry_owner, 'hapa-agent-registry-node');
    assert.ok(contract.scope_dimensions.includes('geography'));
    assert.ok(contract.scope_dimensions.includes('brand'));

    const region = core.saveBusinessScope({
      id: 'geo-us-west',
      dimension: 'geography',
      scope_key: 'us-west',
      name: 'US West',
      effective_from: '2026-01-01T00:00:00.000Z',
      actor: 'test'
    }).scope;
    const market = core.saveBusinessScope({
      id: 'geo-pnw',
      dimension: 'geography',
      scope_key: 'pacific-northwest',
      name: 'Pacific Northwest',
      parent_scope_id: region.id,
      effective_from: '2026-01-01T00:00:00.000Z',
      attributes: { store_clusters: ['urban-outdoor'], trade_area_refs: ['trade-area-cascadia'], external_keys: { dma: '819' }, overlap: { with: ['geo-mountain-west'], weight: 0.12 } },
      actor: 'test'
    }).scope;
    const brand = core.saveBusinessScope({
      id: 'brand-summit-track',
      dimension: 'brand',
      scope_key: 'summit-track',
      name: 'Summit Track',
      effective_from: '2026-01-01T00:00:00.000Z',
      actor: 'test'
    }).scope;

    const result = core.saveOperatorShell({
      id: 'shell-pnw-summit-track',
      registry_agent_id: 'agent-pnw-summit-track',
      name: 'Cascadia',
      archetype: 'cross_functional',
      mission: 'Grow Summit Track profitably in the Pacific Northwest.',
      autonomy_mode: 'simulate',
      scope_selectors: { scope_ids: [market.id, brand.id] },
      capabilities: ['market.sense', 'forecast.run', 'purchase.propose'],
      budget_envelope: { currency: 'USD', period: 'month', limit: 25000 },
      actor: 'test'
    });

    assert.equal(result.ok, true);
    assert.equal(result.shell.registry_agent_id, 'agent-pnw-summit-track');
    assert.equal(result.resolved_scope.intersection_key, 'geography:us-west|geography:pacific-northwest|brand:summit-track');
    assert.deepEqual(result.resolved_scope.scopes.map(scope => scope.id), ['geo-us-west', 'geo-pnw', 'brand-summit-track']);
    assert.equal(core.listOperatorShells().shells.length, 1);
    assert.equal(core.businessScopes({ active: true }).scopes.length, 3);
    assert.equal(result.shell.version, 1);
    assert.equal(core.operatorShellHistory(result.shell.id).history.length, 1);
    assert.equal(core.validateOperatorShellLattice().summary.gaps, 0);

    const paused = core.changeOperatorShellStatus(result.shell.id, 'paused', { actor: 'test', reason: 'cadence reset' });
    assert.equal(paused.shell.status, 'paused');
    assert.equal(paused.shell.version, 2);
    const resumed = core.changeOperatorShellStatus(result.shell.id, 'active', { actor: 'test' });
    assert.equal(resumed.shell.version, 3);
    assert.equal(core.operatorShellHistory(result.shell.id).history.length, 3);
    const cloned = core.cloneOperatorShell(result.shell.id, { id: 'shell-pnw-summit-track-copy', name: 'Cascadia Sandbox', actor: 'test' });
    assert.equal(cloned.shell.status, 'draft');
    assert.equal(cloned.shell.source.cloned_from_shell_id, result.shell.id);

    assert.throws(() => core.saveOperatorShell({
      ...result.shell,
      id: 'shell-negative-budget',
      budget_envelope: { limit: -1 }
    }), /cannot be negative/);
    assert.throws(() => core.saveOperatorShell({
      ...result.shell,
      id: 'shell-unsafe-execution',
      autonomy_mode: 'execute_bounded',
      policies: {}
    }), /explicitly allowed action/);

    const demo = core.seedAgentNativeDemo({ actor: 'test' });
    assert.equal(demo.truth_class, 'fixture_proof');
    assert.equal(demo.production_credit, false);
    assert.equal(demo.shells.length, 8);
    assert.equal(demo.created.shells, 8);
    assert.equal(demo.commercial.records.length, 9);
    assert.equal(demo.catalog.batch.totals.valid, 8);
    assert.equal(demo.authority_capital.rules.length, 11);
    assert.equal(demo.authority_capital.accounts.length, 15);
    assert.equal(demo.signals.definitions.length, 5);
    assert.equal(demo.signals.observations.length, 7);
    assert.equal(demo.signals.subscriptions.length, 8);
    assert.equal(demo.signals.deliveries.summary.by_truth_class.fixture_proof, 8);
    assert.equal(demo.signals.deliveries.deliveries.every(delivery => delivery.production_credit === false), true);
    assert.equal(demo.autonomy.programs.length, 2);
    assert.equal(demo.autonomy.runs.length, 2);
    assert.equal(demo.autonomy.programs.find(program => program.id === 'autonomy-demo-cascadia-transfer').stage, 'recommend');
    assert.equal(demo.autonomy.programs.find(program => program.id === 'autonomy-demo-mercator-content').stage, 'shadow');
    assert.equal(demo.market_intelligence.facts.length, 16);
    assert.equal(demo.market_intelligence.theses.length, 2);
    assert.equal(demo.market_intelligence.briefings.length, 2);
    assert.equal(demo.market_intelligence.briefings.find(briefing => briefing.shell_id === 'shell-demo-cascadia').contradiction_count, 2);
    assert.equal(demo.shell_forecasting.runs.length, 3);
    assert.equal(demo.shell_forecasting.opportunities.length, 6);
    assert.equal(demo.shell_forecasting.aggregate.children.length, 2);
    assert.equal(demo.shell_forecasting.backtests.length, 2);
    assert.equal(demo.shell_forecasting.production_accuracy_credit, false);
    const cascadiaForecast = core.getShellForecastRun('shell-forecast-demo-cascadia-v1');
    assert.equal(cascadiaForecast.run.shell_id, 'shell-demo-cascadia');
    assert.match(cascadiaForecast.run.scope_key, /geography:northstar-us-west/);
    assert.ok(cascadiaForecast.run.forecast.totals.p10 < cascadiaForecast.run.forecast.totals.p50);
    assert.ok(cascadiaForecast.run.forecast.totals.p50 < cascadiaForecast.run.forecast.totals.p90);
    assert.equal(cascadiaForecast.run.freshness.subscriptions, 2);
    assert.equal(cascadiaForecast.run.drivers.length, 2);
    assert.ok(cascadiaForecast.run.exposure.inventory_cash > 0);
    assert.ok(cascadiaForecast.run.share_gap.revenue_white_space > 0);
    assert.equal(cascadiaForecast.opportunities.every(opportunity => (
      opportunity.expected_contribution
      && opportunity.required_spend
      && opportunity.capacity_requirements
      && opportunity.alternatives.length
      && opportunity.evidence.length
      && opportunity.expires_at
    )), true);
    const atlasForecast = core.getShellForecastRun('shell-forecast-demo-atlas-bottom-up-v1');
    assert.equal(atlasForecast.run.forecast.child_forecasts_preserved, true);
    assert.equal(atlasForecast.children.length, 2);
    assert.equal(atlasForecast.children.some(child => child.dissent.dissenting), true);
    assert.equal(atlasForecast.run.forecast.totals.p50,
      core.getShellForecastRun('shell-forecast-demo-cascadia-v1').run.forecast.totals.p50
      + core.getShellForecastRun('shell-forecast-demo-beacon-v1').run.forecast.totals.p50);
    const fixtureBacktest = core.shellForecastBacktests({ forecast_run_id: 'shell-forecast-demo-cascadia-v1' }).backtests[0];
    assert.equal(fixtureBacktest.truth_class, 'fixture_proof');
    assert.ok(fixtureBacktest.metrics.mae >= 0);
    assert.equal(demo.governed_actions.contract.id, 'action-contract-demo-inventory-transfer');
    assert.equal(demo.governed_actions.runs.length, 6);
    assert.equal(demo.governed_actions.receipts.length, 7);
    assert.equal(demo.governed_actions.scenarios.success.run.status, 'acknowledged');
    assert.equal(demo.governed_actions.scenarios.success.run.external_writes, 0);
    assert.equal(demo.governed_actions.scenarios.duplicate.duplicate, true);
    assert.equal(demo.governed_actions.scenarios.denial.run.status, 'denied');
    assert.equal(demo.governed_actions.scenarios.timeout.run.status, 'timed_out');
    assert.equal(demo.governed_actions.scenarios.retryable.run.status, 'retryable');
    assert.equal(demo.governed_actions.scenarios.retry.run.attempt, 2);
    assert.equal(demo.governed_actions.scenarios.rollback.run.status, 'rolled_back');
    assert.equal(demo.governed_actions.scenarios.rollback.receipt.detail.zero_write_reference_sandbox, true);
    assert.throws(() => core.executeActionContract({
      contract_id: demo.governed_actions.contract.id, shell_id: 'shell-demo-cascadia', scope_key: 'geography:northstar-us-west',
      idempotency_key: 'secret-negative-test', input: { units: 1, from: 'a', to: 'b', api_key: 'forbidden' }
    }), /credential_ref/);
    assert.equal(demo.inventory_purchasing.plans.length, 2);
    const purchasePlan = demo.inventory_purchasing.plans.find(plan => plan.id === 'inventory-plan-demo-cascadia-v1');
    assert.equal(purchasePlan.selected_option.outcome, 'buy');
    assert.deepEqual(purchasePlan.options.map(option => option.outcome).sort(), ['buy', 'cancel', 'hold', 'transfer']);
    assert.equal(purchasePlan.constraints.moq, 96);
    assert.equal(purchasePlan.constraints.case_pack, 12);
    assert.equal(purchasePlan.reservation.reserved, true);
    assert.equal(purchasePlan.reservation.external_writes, 0);
    assert.equal(purchasePlan.explanation.external_system_mutated, false);
    assert.equal(purchasePlan.explanation.factors_considered.includes('supplier_risk'), true);
    assert.equal(purchasePlan.lineage.forecast_run_id, 'shell-forecast-demo-cascadia-v1');
    assert.equal(demo.proposal_packs.packs.length, 5);
    assert.deepEqual(demo.proposal_packs.packs.map(pack => pack.proposal_type).sort(), ['assortment', 'content', 'inventory', 'media', 'promotion']);
    const mediaPack = demo.proposal_packs.packs.find(pack => pack.proposal_type === 'media');
    assert.equal(mediaPack.budget.reserved, true);
    assert.equal(mediaPack.budget.external_writes, 0);
    assert.equal(mediaPack.authority.action_type, 'marketing.spend');
    assert.equal(mediaPack.authority.project_blocker, false);
    assert.ok(mediaPack.expected_value.net_expected_value > 0);
    const assortmentPack = demo.proposal_packs.packs.find(pack => pack.proposal_type === 'assortment');
    assert.equal(assortmentPack.operating_factors.assortment_actions[0].action, 'localize');
    assert.equal(assortmentPack.operating_factors.demand_transfer_assumptions.length, 1);
    const contentPack = demo.proposal_packs.packs.find(pack => pack.proposal_type === 'content');
    assert.deepEqual(Object.keys(contentPack.constraints).sort(), ['brand', 'channel', 'legal', 'locale', 'product_truth']);
    assert.equal(demo.councils.councils.length, 1);
    const councilSession = demo.councils.sessions[0];
    assert.equal(councilSession.child_proposals.length, 5);
    assert.deepEqual(councilSession.conflicts.map(conflict => conflict.type).sort(), ['brand_vs_local_policy', 'budget_collision', 'competing_inventory_claim', 'double_counted_demand', 'supplier_constraint']);
    assert.equal(councilSession.consensus.status, 'consensus_with_dissent');
    assert.equal(councilSession.dissent[0].shell_id, 'shell-demo-beacon');
    assert.equal(councilSession.selected_actions.length, 2);
    assert.equal(councilSession.rejected_alternatives.length, 3);
    assert.equal(councilSession.proposal_pack_ids.every(id => councilSession.child_proposals.some(pack => pack.id === id)), true);
    assert.equal(demo.capital_allocation.scenarios.length, 2);
    const allocationBase = demo.capital_allocation.scenarios[0];
    const allocationManual = demo.capital_allocation.scenarios[1];
    assert.equal(allocationBase.selected_proposals.length, 4);
    assert.equal(allocationBase.rejected_proposals[0].reason, 'budget');
    assert.ok(allocationBase.binding_constraints.some(constraint => constraint.constraint === 'budget'));
    assert.ok(allocationBase.shadow_prices.budget > 0);
    assert.ok(allocationBase.summary.expected_contribution > 0);
    assert.ok(allocationBase.summary.unused_budget >= 0);
    assert.equal(allocationManual.parent_scenario_id, allocationBase.id);
    assert.equal(allocationManual.manual_changes.force_exclude[0], 'proposal-pack-demo-media-summit-v1');
    assert.notDeepEqual(allocationManual.selected_proposals.map(row => row.proposal_pack_id), allocationBase.selected_proposals.map(row => row.proposal_pack_id));
    assert.equal(demo.outcomes_scorecards.outcomes.length, 2);
    const scorecard = demo.outcomes_scorecards.scorecards[0];
    assert.equal(scorecard.metrics.outcomes, 2);
    assert.ok(scorecard.metrics.net_value > 0);
    assert.ok(scorecard.metrics.reversal_rate > 0);
    assert.ok(scorecard.metrics.unauthorized_action_rate > 0);
    assert.ok(scorecard.metrics.forecast_mae >= 0);
    assert.equal(scorecard.costs.compute, 55);
    assert.equal(scorecard.costs.data, 95);
    assert.equal(demo.outcomes_scorecards.evaluations[0].decision.passed, false);
    assert.equal(demo.outcomes_scorecards.evaluations[0].decision.project_blocker, false);
    const governedRollback = core.evaluateEarnedAutonomy({ id: 'earned-autonomy-test-policy-rollback', scorecard_id: scorecard.id, program_id: 'autonomy-demo-cascadia-transfer', target_stage: 'shadow', policy: { min_outcomes: 2, min_net_value: 1000, max_reversal_rate: 0.6, max_unauthorized_action_rate: 0.2, min_evidence_score: 0.2 }, apply: true, actor: 'test' });
    assert.equal(governedRollback.evaluation.decision.passed, true);
    assert.equal(governedRollback.evaluation.decision.applied, true);
    assert.equal(core.autonomyPrograms({ shell_id: 'shell-demo-cascadia' }).programs[0].stage, 'shadow');
    assert.equal(demo.daily_briefs.briefs.length, 4);
    const leafBrief = demo.daily_briefs.briefs.find(brief => brief.shell_id === 'shell-demo-cascadia');
    const portfolioBrief = demo.daily_briefs.briefs.find(brief => brief.shell_id === 'shell-demo-atlas');
    assert.ok(leafBrief.changes.length > 0);
    assert.ok(leafBrief.warnings.length > 0);
    assert.ok(leafBrief.opportunities.length > 0);
    assert.ok(leafBrief.proposed_actions.length > 0);
    assert.ok(leafBrief.deadlines.length > 0);
    assert.equal(leafBrief.statements.every(statement => statement.evidence && statement.lineage && statement.agent_id && statement.scope_key), true);
    assert.equal(portfolioBrief.child_brief_ids.length, 3);
    assert.equal(portfolioBrief.child_summary.child_records_preserved, true);
    assert.equal(portfolioBrief.child_summary.dissent.length, 1);
    assert.equal(portfolioBrief.child_summary.deduplicated_opportunity_count, 6);
    assert.deepEqual(demo.daily_briefs.actions.map(result => result.statement_action.action).sort(), ['convert_to_proposal', 'dismiss']);
    const evidenceClasses = [
      core.explainEvidence({ entity_type: 'market_fact', id: 'market-fact-demo-west-share' }),
      core.explainEvidence({ entity_type: 'shell_forecast', id: 'shell-forecast-demo-cascadia-v1' }),
      core.explainEvidence({ entity_type: 'proposal_pack', id: 'proposal-pack-demo-media-summit-v1' }),
      core.explainEvidence({ entity_type: 'allocation_scenario', id: 'allocation-demo-atlas-q3-content-priority-v1' }),
      core.explainEvidence({ entity_type: 'action_run', id: 'action-run-demo-success' }),
      core.explainEvidence({ entity_type: 'outcome', id: 'outcome-demo-transfer-success-v1' })
    ];
    assert.deepEqual(evidenceClasses.map(row => row.claim_class), ['verified_fact', 'model_output', 'agent_inference', 'operator_override', 'external_receipt', 'measured_outcome']);
    assert.equal(evidenceClasses.every(row => row.sources && row.agent_id && row.scope_key && row.freshness && row.uncertainty && row.prior_decisions), true);
    assert.equal(JSON.stringify(evidenceClasses).includes('api_key'), false);
    assert.equal(demo.action_inbox.items.length, 3);
    const inboxHistory = demo.action_inbox.items.find(item => item.id === 'action-inbox-demo-west-transfer');
    assert.deepEqual(inboxHistory.history.map(event => event.action), ['created', 'simulate', 'approve', 'execute', 'undo']);
    assert.equal(inboxHistory.status, 'undone');
    assert.ok(inboxHistory.action_run_id);
    assert.equal(demo.action_inbox.batch_preview.combined_spend, 42204);
    assert.equal(demo.action_inbox.batch_preview.conflicts.length, 2);
    assert.equal(core.actionInboxItems({ urgency: 'high', max_risk: 0.3 }).items.length, 1);
    assert.equal(demo.notifications.digests.length, 4);
    assert.deepEqual(demo.notifications.digests.map(digest => digest.status).sort(), ['read', 'resolved', 'snoozed', 'suppressed']);
    assert.equal(demo.notifications.digests.flatMap(digest => digest.history).some(event => event.status === 'delivered'), true);
    assert.equal(demo.notifications.digests.flatMap(digest => digest.items).every(item => item.links.agent), true);
    assert.deepEqual(demo.golden_path.steps.map(step => step.step), ['signal', 'thesis', 'forecast', 'opportunity', 'proposal', 'allocation', 'approval', 'reference_action_receipt', 'outcome', 'learning']);
    assert.equal(demo.golden_path.lattice.shells, 8);
    assert.equal(demo.golden_path.external_writes, 0);
    assert.equal(demo.golden_path.human_gate_project_blockers, 0);
    assert.equal(demo.golden_path.production_credit, false);
    assert.equal(core.listItems({ q: 'Summit', limit: 20 }).items.length, 2);
    assert.equal(core.inventory({ sku: 'NST-SUMMIT-PULSE' }).positions.length, 2);
    const demoProposal = demo.commercial.records.find(record => record.record_type === 'proposal');
    const proposalDetail = core.getCommercialRecord(demoProposal.id);
    assert.deepEqual(proposalDetail.lineage.map(record => record.record_type), ['situation', 'opportunity', 'proposal']);
    assert.equal(proposalDetail.record.alternatives.length, 2);
    const rejected = core.transitionCommercialRecord(demoProposal.id, { status: 'rejected', reason: 'Prefer inventory-only alternative', actor: 'test' });
    assert.equal(rejected.record.status, 'rejected');
    assert.equal(rejected.record.alternatives.length, 2);
    const repeatedDemo = core.seedAgentNativeDemo({ actor: 'test' });
    assert.equal(repeatedDemo.created.shells, 0);
    assert.equal(repeatedDemo.shells.length, 8);
    assert.equal(repeatedDemo.catalog.skipped, true);
    assert.equal(repeatedDemo.daily_briefs.actions.every(action => action.replayed), true);
    assert.deepEqual(repeatedDemo.action_inbox.items.find(item => item.id === 'action-inbox-demo-west-transfer').history.map(event => event.action), ['created', 'simulate', 'approve', 'execute', 'undo']);
    assert.equal(repeatedDemo.notifications.digests.every(digest => digest.history.length <= 2), true);
    assert.equal(core.commercialRecords().records.length, 9);
    assert.equal(core.shellForecastRuns().runs.length, 4);
    assert.equal(core.shellForecastBacktests().backtests.length, 2);
  } finally {
    core.close();
  }
});

test('projects canonical Shell identities into offline-safe registry discovery and reconciles an online registry round trip', async () => {
  const core = makeCore();
  let registryServer;
  try {
    core.seedAgentNativeDemo({ actor: 'test', include_catalog: false });
    const contract = core.agentRegistryProjectionContract();
    assert.equal(contract.contract, 'hapa.registry-business-capability.v1');
    assert.ok(contract.excluded_fields.includes('private_memory'));

    const projection = core.getAgentRegistryProjection('agent-demo-cascadia').projection;
    assert.equal(projection.agent_id, 'agent-demo-cascadia');
    assert.equal(projection.shell_refs[0].shell_id, 'shell-demo-cascadia');
    assert.ok(projection.capabilities.some(item => item.id === 'forecast.run'));
    assert.ok(projection.supported_artifact_types.includes('forecast'));
    const serialized = JSON.stringify(projection);
    assert.equal(serialized.includes('memory_refs'), false);
    assert.equal(serialized.includes('budget_envelope'), false);
    assert.equal(serialized.includes('credential'), false);

    const offline = await core.discoverAgentRegistryCapabilities({ q: 'cascadia' });
    assert.equal(offline.registry_status, 'offline');
    assert.equal(offline.degraded_mode, 'catalog_projection');
    assert.equal(offline.results[0].agent_id, projection.agent_id);

    registryServer = createHttpServer((req, res) => {
      assert.equal(req.headers.authorization, 'Bearer registry-test-token');
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: true, results: [{ ...projection, registry_status: undefined }] }));
    });
    await new Promise(resolve => registryServer.listen(0, '127.0.0.1', resolve));
    const registryUrl = `http://127.0.0.1:${registryServer.address().port}`;
    const online = await core.discoverAgentRegistryCapabilities({ registry_url: registryUrl, registry_token: 'registry-test-token', q: 'cascadia' });
    assert.equal(online.registry_status, 'online');
    assert.equal(online.canonical_agent_id_agreement, true);
    assert.equal(online.results[0].identity_status, 'registry_and_catalog');
    assert.equal(online.results[0].agent_id, 'agent-demo-cascadia');
    assert.equal(online.results[0].catalog_shell_refs[0].shell_id, 'shell-demo-cascadia');
  } finally {
    if (registryServer) await new Promise(resolve => registryServer.close(resolve));
    core.close();
  }
});

test('runs provider-neutral retail adapters, sourcing playbooks, and signed Shell packages without live writes or implicit authority', () => {
  const core = makeCore();
  try {
    const demo = core.seedAgentNativeDemo({ actor: 'test', include_catalog: false });
    assert.equal(demo.retail_adapters.profiles.length, 4);
    assert.equal(demo.retail_adapters.external_writes, 0);
    assert.deepEqual(demo.retail_adapters.runs.map(run => run.status), ['acknowledged', 'acknowledged', 'acknowledged', 'acknowledged']);
    assert.equal(demo.retail_adapters.media_reconciliation.account.balances.actual, 5000);
    assert.equal(core.actionContractDefinitions({ provider_family: 'reference_inventory' }).contracts.length, 5);
    assert.equal(core.actionContractDefinitions({ provider_family: 'reference_commerce' }).contracts.length, 7);
    assert.equal(core.actionContractDefinitions({ provider_family: 'reference_media' }).contracts.length, 6);
    assert.equal(core.actionContractDefinitions({ provider_family: 'reference_logistics' }).contracts.length, 5);

    const deniedMedia = core.executeRetailAdapter({
      family: 'media', operation: 'budget.change', shell_id: 'shell-demo-cascadia',
      scope_key: 'geography:northstar-us-west|product_line:northstar-outdoor-tech', mode: 'reference_execute',
      approved_by: 'test', idempotency_key: 'test:media:not-ready', account_id: 'budget-demo-cascadia-media',
      input: { product_scope: ['NST-GPS-100'], amount: 1000, inventory_ready: false, margin: 0.34 },
      amount: 1000, margin: 0.34, risk_score: 0.2, actor: 'test'
    });
    assert.equal(deniedMedia.run.status, 'denied');
    assert.ok(deniedMedia.run.precondition_results.some(result => result.key === 'inventory_readiness' && !result.passed));
    assert.equal(deniedMedia.project_blocker, false);

    const commerceRun = demo.retail_adapters.runs.find(run => run.contract_id === 'adapter.commerce.digital_shelf.correct');
    assert.deepEqual(commerceRun.input.brand_constraints, ['premium_positioning']);
    assert.equal(commerceRun.external_writes, 0);
    assert.equal(core.logisticsExceptions().exceptions.length, 5);
    assert.ok(core.logisticsExceptions().exceptions.every(row => row.shipment_id && row.order_id && row.item_ids.length && row.evaluated_effects.customer));

    assert.equal(demo.sourcing.external_supplier_contacts, 0);
    assert.equal(demo.sourcing.event.award.supplier_id, 'supplier-boreal');
    assert.equal(demo.sourcing.event.bids.find(bid => bid.supplier_id === 'supplier-apex').unit_cost, 79);
    assert.equal(demo.sourcing.event.award.lowest_price_wins_automatically, false);
    assert.equal(demo.sourcing.event.truth_class, 'fixture_proof');

    assert.equal(demo.marketplace.rejected_unsigned.ok, false);
    assert.equal(demo.marketplace.rejected_unsigned.error_code, 'package_validation_failed');
    assert.equal(demo.marketplace.upgraded.package_version, '1.1.0');
    assert.equal(demo.marketplace.upgraded.history.length, 3);
    assert.equal(demo.marketplace.upgraded.action_authority, 'none');
    assert.equal(demo.marketplace.action_authority_granted, false);
    assert.deepEqual(demo.marketplace.upgraded.secret_refs, ['hapa-keys:provider:inventory']);
    assert.throws(() => core.saveShellPackage({ id: 'unsafe', version: '1', kind: 'skill', name: 'Unsafe', publisher: 'test', api_key: 'nope' }), /cannot embed secret material/);

    const card = core.a2aAgentCard('agent-demo-cascadia').agentCard;
    assert.equal(card.supportedInterfaces[0].protocolVersion, '1.0');
    assert.equal(card.supportedInterfaces[0].protocolBinding, 'HTTP+JSON');
    assert.ok(card.skills.some(skill => skill.id === 'forecast.run'));
    assert.equal(JSON.stringify(card).includes('memory_refs'), false);
    assert.equal(JSON.stringify(card).includes('credential_value'), false);
    assert.deepEqual(Object.values(demo.a2a.tasks).map(task => task.status.state), ['TASK_STATE_COMPLETED', 'TASK_STATE_FAILED', 'TASK_STATE_CANCELED', 'TASK_STATE_WORKING']);
    assert.equal(demo.a2a.tasks.completed.artifacts[0].metadata.provenance.targetAgentId, 'agent-demo-cascadia');
    assert.equal(demo.a2a.tasks.completed.artifacts[0].metadata.provenance.truthClass, 'fixture_proof');
    assert.ok(demo.a2a.tasks.long_running.updates.some(update => update.status?.state === 'TASK_STATE_WORKING'));
    assert.equal(demo.a2a.private_state_projected, false);
    assert.equal(demo.a2a.credentials_projected, false);
    const deniedScope = core.sendA2AMessage({
      clientAgentId: 'agent-demo-atlas', targetAgentId: 'agent-demo-cascadia', skillId: 'forecast.run',
      requestedScopeKeys: ['brand:not-advertised'], authorization: { permissions: ['a2a:delegate'], scopeKeys: ['*'] },
      costLimit: 1, estimatedCost: 0.2, message: { messageId: 'a2a-denied-scope', role: 'ROLE_USER', parts: [{ text: 'Out of scope.' }] }
    });
    assert.equal(deniedScope.error_code, 'a2a_scope_denied');
    const deniedCost = core.sendA2AMessage({
      clientAgentId: 'agent-demo-atlas', targetAgentId: 'agent-demo-cascadia', skillId: 'forecast.run',
      requestedScopeKeys: ['geography:northstar-us|geography:northstar-us-west|product_line:northstar-outdoor-tech'], authorization: { permissions: ['a2a:delegate'], scopeKeys: ['*'] },
      costLimit: 1, estimatedCost: 2, message: { messageId: 'a2a-denied-cost', role: 'ROLE_USER', parts: [{ text: 'Too expensive.' }] }
    });
    assert.equal(deniedCost.error_code, 'a2a_cost_limit_exceeded');
    assert.throws(() => core.sendA2AMessage({ private_memory: 'never', message: {} }), /outside the A2A projection boundary/);

    assert.equal(demo.federation.tenants.length, 4);
    assert.equal(demo.federation.agreements.length, 4);
    assert.equal(demo.federation.artifacts.length, 4);
    assert.deepEqual(demo.federation.tenant_boundary_classes, ['identity', 'memory', 'signals', 'budgets', 'proposals', 'actions', 'outcomes']);
    assert.equal(demo.federation.delegated_budget.amount, 20000);
    assert.equal(demo.federation.delegated_budget.spent, 8000);
    assert.equal(demo.federation.delegated_budget.remaining, 12000);
    assert.equal(demo.federation.action.status, 'acknowledged');
    assert.equal(demo.federation.action.external_writes, 0);
    assert.equal(demo.federation.action.reconciliation.variance, 0);
    assert.equal(demo.federation.action.receipt.parent_authority_rule_id, 'authority-demo-atlas-capital-allocate');
    assert.equal(core.getA2ATask(demo.federation.action.a2a_task_id).task.status.state, 'TASK_STATE_COMPLETED');
    assert.equal(JSON.stringify(demo.federation).includes('private_memory'), false);
    assert.equal(JSON.stringify(demo.federation).includes('credential_value'), false);
    const identityDenied = core.exchangeFederationArtifact({
      agreement_id: 'federation-agreement-distributor-supplier', artifact_type: 'rfq',
      issuer_agent_id: 'agent-demo-atlas', recipient_agent_id: 'agent-demo-pulse',
      scope_key: 'product_line:northstar-outdoor-tech', payload: { item_ids: ['NST-GPS-100'], annual_units: 100, service_target: 0.9 }
    });
    assert.equal(identityDenied.error_code, 'federation_identity_boundary_denied');
    assert.throws(() => core.exchangeFederationArtifact({ private_memory: 'never' }), /not portable across a tenant boundary/);
    const preservedBefore = core.federationArtifacts({ agreement_id: 'federation-agreement-distributor-supplier' }).artifacts.length;
    const revoked = core.revokeFederationAgreement('federation-agreement-distributor-supplier', { reason: 'Conformance revocation', actor: 'test' });
    assert.equal(revoked.agreement.status, 'revoked');
    assert.equal(core.federationArtifacts({ agreement_id: 'federation-agreement-distributor-supplier' }).artifacts.length, preservedBefore);
    const afterRevoke = core.exchangeFederationArtifact({ agreement_id: 'federation-agreement-distributor-supplier', artifact_type: 'rfq', issuer_agent_id: 'agent-demo-trail', recipient_agent_id: 'agent-demo-pulse', scope_key: 'product_line:northstar-outdoor-tech', payload: { item_ids: [], annual_units: 1, service_target: 1 } });
    assert.equal(afterRevoke.error_code, 'federation_access_revoked');

    assert.equal(demo.economics.costs.length, 8);
    assert.deepEqual([...new Set(demo.economics.costs.map(entry => entry.cost_type))].sort(), ['adapter', 'compute', 'data', 'human_review', 'model', 'tool']);
    const linkedCosts = demo.economics.costs.filter(entry => entry.shell_id === 'shell-demo-cascadia');
    assert.ok(linkedCosts.some(entry => entry.run_id));
    assert.ok(linkedCosts.some(entry => entry.decision_id));
    assert.ok(linkedCosts.some(entry => entry.proposal_id));
    assert.ok(linkedCosts.some(entry => entry.action_id));
    assert.ok(linkedCosts.every(entry => entry.agent_id && entry.scope_key && entry.provider && entry.period_start && entry.period_end));
    const cascadiaEconomic = demo.economics.scorecards.find(card => card.shell_id === 'shell-demo-cascadia');
    assert.equal(cascadiaEconomic.realized_value, 18850);
    assert.equal(cascadiaEconomic.operating_cost, 620);
    assert.equal(cascadiaEconomic.net_value, 18230);
    assert.ok(cascadiaEconomic.flags.some(flag => flag.code === 'potentially_duplicative'));
    const currentEconomic = demo.economics.scorecards.find(card => card.shell_id === 'shell-demo-current');
    assert.equal(currentEconomic.net_value, -300);
    assert.deepEqual(currentEconomic.flags.map(flag => flag.code), ['idle', 'uneconomic']);
    const retirement = demo.economics.retirement;
    assert.equal(retirement.status, 'completed');
    assert.equal(core.getOperatorShell('shell-demo-current').shell.status, 'retired');
    assert.ok(core.getOperatorShell('shell-demo-summit').shell.scope_selectors.scope_ids.includes('scope-demo-tidewater'));
    assert.ok(core.getOperatorShell('shell-demo-summit').shell.memory_refs.includes('memory-ref:market-thesis:tidewater-v1'));
    assert.equal(retirement.memory_transfer.raw_memory_transferred, false);
    assert.equal(retirement.budget_release.total_uncommitted_released, 55000);
    assert.equal(core.agentBudgetAccounts({ shell_id: 'shell-demo-current' }).accounts[0].status, 'closed');
    assert.equal(retirement.credential_release.references[0].status, 'released');
    assert.equal(retirement.credential_release.credential_values_exposed, false);
    assert.ok(retirement.lineage.source_history_refs.length >= 1);
    assert.throws(() => core.runShellForecast({ shell_id: 'shell-demo-current' }), /shell_retired_new_work_frozen/);
    assert.throws(() => core.sendA2AMessage({ targetAgentId: 'agent-demo-current' }), /shell_retired_new_work_frozen/);
    assert.equal(core.retireAgentShell({ shell_id: 'shell-demo-current', successor_shell_id: 'shell-demo-summit' }).replayed, true);
  } finally {
    core.close();
  }
});

test('enforces per-action authority and auditable capital envelopes without project blockers', () => {
  const core = makeCore();
  try {
    const rule = core.saveAgentAuthorityRule({
      id: 'authority-test-west-transfer',
      shell_id: 'shell-test-west',
      action_type: 'inventory.transfer',
      mode: 'execute_bounded',
      scope_keys: ['geography:west|brand:summit'],
      thresholds: { max_amount: 1000, max_units: 100, min_margin: 0.3, max_risk_score: 0.4 },
      actor: 'test'
    }).rule;
    assert.equal(rule.mode, 'execute_bounded');

    const account = core.saveAgentBudgetAccount({
      id: 'budget-test-west-otb',
      shell_id: 'shell-test-west',
      budget_type: 'inventory_otb',
      currency: 'USD',
      period_start: '2026-07-01T00:00:00.000Z',
      period_end: '2026-10-01T00:00:00.000Z',
      allocated_amount: 1000,
      actor: 'test'
    }).account;
    assert.equal(account.balances.remaining, 1000);

    const allowed = core.evaluateAgentAuthority({
      shell_id: 'shell-test-west', action_type: 'inventory.transfer', scope_key: 'geography:west|brand:summit',
      amount: 900, units: 80, margin: 0.34, risk_score: 0.2, account_id: account.id, actor: 'test'
    });
    assert.equal(allowed.execute_allowed, true);
    assert.equal(allowed.violations.length, 0);

    const reviewed = core.evaluateAgentAuthority({
      shell_id: 'shell-test-west', action_type: 'inventory.transfer', scope_key: 'geography:east|brand:summit',
      amount: 1200, units: 120, margin: 0.2, risk_score: 0.8, account_id: account.id, actor: 'test'
    });
    assert.equal(reviewed.execute_allowed, false);
    assert.equal(reviewed.disposition, 'review_required');
    assert.equal(reviewed.project_blocker, false);
    assert.ok(reviewed.violations.length >= 5);
    assert.equal(core.decisionQueueItems({ status: 'open' }).decisions.length, 1);

    const reserved = core.transactAgentBudget({ account_id: account.id, entry_type: 'reservation', amount: 600, idempotency_key: 'reserve:test:1', actor: 'test' });
    assert.equal(reserved.account.balances.reserved, 600);
    assert.equal(reserved.account.balances.remaining, 400);
    const replay = core.transactAgentBudget({ account_id: account.id, entry_type: 'reservation', amount: 600, idempotency_key: 'reserve:test:1', actor: 'test' });
    assert.equal(replay.replayed, true);
    assert.equal(replay.account.entries.length, 1);
    assert.throws(() => core.transactAgentBudget({ account_id: account.id, entry_type: 'reservation', amount: 401, actor: 'test' }), /exceeds remaining/);

    const committed = core.transactAgentBudget({ account_id: account.id, entry_type: 'commitment', amount: 400, actor: 'test' });
    assert.deepEqual(committed.account.balances, { allocated: 1000, reserved: 200, committed: 400, actual: 0, released: 0, remaining: 400 });
    const actual = core.transactAgentBudget({ account_id: account.id, entry_type: 'actual', amount: 250, actor: 'test' });
    assert.equal(actual.account.balances.actual, 250);
    const released = core.transactAgentBudget({ account_id: account.id, entry_type: 'release', amount: 100, actor: 'test' });
    assert.deepEqual(released.account.balances, { allocated: 1000, reserved: 100, committed: 150, actual: 250, released: 100, remaining: 500 });
    assert.throws(() => core.transactAgentBudget({ account_id: account.id, entry_type: 'actual', amount: 151, actor: 'test' }), /exceeds committed/);

    const denied = core.evaluateAgentAuthority({ shell_id: 'shell-test-west', action_type: 'marketing.spend', scope_key: 'geography:west', create_review: false, actor: 'test' });
    assert.equal(denied.mode, 'default_deny');
    assert.equal(denied.execute_allowed, false);
  } finally {
    core.close();
  }
});

test('governs signal definitions observations subscriptions and freshness warnings', () => {
  const core = makeCore();
  try {
    const signal = core.saveSignal({
      id: 'signal-test-demand',
      name: 'Test demand pulse',
      signal_type: 'demand',
      provider: 'Test Provider',
      entitlement: { license: 'test-only', usage_boundary: 'unit test' },
      grain: { time: 'hour', dimensions: ['geography', 'brand'] },
      coverage: { scope_keys: ['geography:west'] },
      freshness_sla_seconds: 60,
      quality: { score: 0.9 },
      cost: { currency: 'USD', amount: 0.01, model: 'per_observation' },
      truth_class: 'live_integration',
      source: { connector: 'test-connector', acknowledgement: 'ack-test-1' },
      actor: 'test'
    }).signal;
    assert.equal(signal.truth_class, 'live_integration');
    const staleAt = new Date(Date.now() - 120000).toISOString();
    const observation = core.appendSignalObservation({
      signal_id: signal.id,
      scope_key: 'geography:west|brand:summit',
      observed_at: staleAt,
      value: { units: 42 },
      quality: { score: 0.7 },
      lineage: { source_event_id: 'source-event-1', transform: 'passthrough' },
      assumptions: ['Test assumption'],
      evidence: [{ kind: 'connector_ack', ref: 'ack-test-1' }],
      idempotency_key: 'signal-observation-test-1',
      actor: 'test'
    });
    assert.equal(observation.created, true);
    const replay = core.appendSignalObservation({
      signal_id: signal.id, scope_key: 'geography:west|brand:summit', value: { units: 99 },
      idempotency_key: 'signal-observation-test-1', actor: 'test'
    });
    assert.equal(replay.replayed, true);
    assert.equal(core.signalObservations().observations.length, 1);

    const subscription = core.saveSignalSubscription({
      id: 'subscription-test-west', shell_id: 'shell-test-west', signal_id: signal.id,
      scope_filters: { include_scope_keys: ['geography:west'], exclude_scope_keys: ['brand:blocked'] },
      min_quality_score: 0.8, max_age_seconds: 60, actor: 'test'
    }).subscription;
    assert.equal(subscription.shell_id, 'shell-test-west');
    const deliveries = core.signalDeliveries({ shell_id: 'shell-test-west' });
    assert.equal(deliveries.deliveries.length, 1);
    assert.deepEqual(deliveries.deliveries[0].warnings.map(warning => warning.code).sort(), ['below_quality_floor', 'stale']);
    assert.equal(deliveries.deliveries[0].truth_class, 'live_integration');
    assert.equal(deliveries.summary.by_truth_class.live_integration, 1);
    assert.throws(() => core.saveSignalSubscription({ shell_id: 'shell-no-scope', signal_id: signal.id, scope_filters: {}, actor: 'test' }), /explicit include_scope_keys/);
    assert.throws(() => core.saveSignal({ ...signal, id: 'signal-invalid-truth', truth_class: 'synthetic_success', actor: 'test' }), /unsupported signal truth class/);
  } finally {
    core.close();
  }
});

test('replays immutable zero-write decisions and gates reversible autonomy promotion', () => {
  const core = makeCore();
  try {
    const program = core.saveAutonomyProgram({
      id: 'autonomy-test-transfer', shell_id: 'shell-test-west', action_type: 'inventory.transfer',
      scope_keys: ['geography:west|brand:summit'], thresholds: { max_amount: 1000, max_units: 100 },
      evidence_gate: {
        recommend: { min_replays: 2, min_policy_pass_rate: 1, min_direction_accuracy: 1, allowed_truth_classes: ['fixture_proof'] },
        approval_required: { min_replays: 2, min_policy_pass_rate: 1, min_direction_accuracy: 1, allowed_truth_classes: ['fixture_proof'] },
        execute_bounded: { min_replays: 1, min_policy_pass_rate: 1, min_direction_accuracy: 1, allowed_truth_classes: ['live_integration'] }
      },
      source: { truth_class: 'scaffold' }, actor: 'test'
    }).program;
    assert.equal(program.stage, 'shadow');
    assert.equal(core.agentAuthorityRules({ shell_id: 'shell-test-west' }).rules[0].mode, 'observe');
    const replayInput = index => ({
      id: `replay-test-${index}`, program_id: program.id, as_of: `2026-06-${10 + index}T00:00:00.000Z`,
      snapshot: { inventory: 100 + index, demand: 75, policy_version: 'test-v1' },
      recommendation: { action: 'inventory.transfer', units: 20 },
      expected_value: { amount: 500 }, policy_checks: [{ key: 'scope', passed: true }, { key: 'amount', passed: true }],
      actual_outcome: { amount: 450 }, counterfactual_limitations: ['No randomized control'],
      truth_class: 'fixture_proof', idempotency_key: `replay-test-key-${index}`, actor: 'test'
    });
    const first = core.runAutonomyReplay(replayInput(1));
    assert.equal(first.run.external_writes, 0);
    assert.equal(first.run.snapshot_hash.length, 64);
    assert.equal(first.run.comparison.policy_passed, true);
    assert.equal(core.runAutonomyReplay(replayInput(1)).replayed, true);
    assert.throws(() => core.runAutonomyReplay({ ...replayInput(9), external_writes: true }), /forbid external writes/);
    const failed = core.changeAutonomyStage(program.id, { stage: 'recommend', actor: 'test' });
    assert.equal(failed.ok, false);
    assert.equal(failed.error_code, 'autonomy_evidence_gate_failed');
    core.runAutonomyReplay(replayInput(2));
    const recommend = core.changeAutonomyStage(program.id, { stage: 'recommend', reason: 'Two clean fixture replays', actor: 'test' });
    assert.equal(recommend.program.stage, 'recommend');
    assert.equal(core.agentAuthorityRules({ shell_id: 'shell-test-west' }).rules[0].mode, 'recommend');
    const approval = core.changeAutonomyStage(program.id, { stage: 'approval_required', actor: 'test' });
    assert.equal(approval.program.stage, 'approval_required');
    const fixtureCannotExecute = core.changeAutonomyStage(program.id, { stage: 'execute_bounded', actor: 'test' });
    assert.equal(fixtureCannotExecute.ok, false);
    assert.equal(fixtureCannotExecute.evidence.checks.truth_classes.passed, false);
    core.runAutonomyReplay({ ...replayInput(3), truth_class: 'live_integration', idempotency_key: 'replay-test-live-1', source: { acknowledgement: 'live-ack' } });
    const bounded = core.changeAutonomyStage(program.id, { stage: 'execute_bounded', reason: 'Acknowledged live replay met the gate', actor: 'test' });
    assert.equal(bounded.program.stage, 'execute_bounded');
    assert.equal(core.agentAuthorityRules({ shell_id: 'shell-test-west' }).rules[0].mode, 'execute_bounded');
    const rollback = core.changeAutonomyStage(program.id, { stage: 'shadow', reason: 'Operator rollback drill', actor: 'test' });
    assert.equal(rollback.event_type, 'rollback');
    assert.equal(rollback.program.stage, 'shadow');
    assert.equal(core.autonomyStageEvents({ program_id: program.id }).events.length, 4);
  } finally {
    core.close();
  }
});

test('builds source-backed market briefings and append-only agent thesis versions', () => {
  const core = makeCore();
  try {
    const first = core.appendMarketFact({
      id: 'fact-test-market-size-a', shell_id: 'shell-test-west', geography_scope_key: 'geography:west',
      fact_type: 'market_size', subject_key: 'wearables-tam', value: { amount: 1000000, currency: 'USD' }, unit: 'USD',
      source_provider: 'Provider A', source_signal_id: 'signal-a', observed_at: '2026-06-01T00:00:00.000Z',
      coverage: { geography: 'west', product_type: 'wearables' }, confidence: 0.8,
      entitlement: { license: 'research', usage_boundary: 'internal planning' }, truth_class: 'live_integration',
      provenance: { source_event_id: 'event-a' }, idempotency_key: 'fact-test-a', actor: 'test'
    });
    assert.equal(first.fact.contradiction_status, 'consistent');
    assert.equal(core.appendMarketFact({ ...first.fact, id: 'ignored', idempotency_key: 'fact-test-a', actor: 'test' }).replayed, true);
    const second = core.appendMarketFact({
      id: 'fact-test-market-size-b', shell_id: 'shell-test-west', geography_scope_key: 'geography:west',
      fact_type: 'market_size', subject_key: 'wearables-tam', value: { amount: 820000, currency: 'USD' }, unit: 'USD',
      source_provider: 'Provider B', observed_at: '2026-06-02T00:00:00.000Z', coverage: { geography: 'west', product_type: 'wearables' }, confidence: 0.75,
      entitlement: { license: 'panel', usage_boundary: 'aggregate only' }, contradicts_fact_id: first.fact.id,
      truth_class: 'live_integration', provenance: { source_event_id: 'event-b' }, idempotency_key: 'fact-test-b', actor: 'test'
    });
    assert.equal(second.fact.contradiction_status, 'contradicted');
    assert.equal(core.marketFacts({ contradiction_status: 'contradicted' }).facts.length, 2);

    const thesisV1 = core.createMarketThesis({
      id: 'thesis-test-v1', shell_id: 'shell-test-west', geography_scope_key: 'geography:west', status: 'active',
      title: 'West wearables thesis', thesis: { summary: 'Growth with uncertain TAM.', drivers: ['velocity'], risks: ['TAM contradiction'], white_space: ['premium navigation'] },
      evidence_fact_ids: [first.fact.id, second.fact.id], assumptions: ['TAM lies between sources'], author_agent_id: 'agent-test-west', source: { truth_class: 'human_review' }, actor: 'test'
    }).thesis;
    assert.equal(thesisV1.version, 1);
    const thesisV2 = core.createMarketThesis({
      id: 'thesis-test-v2', shell_id: 'shell-test-west', geography_scope_key: 'geography:west', status: 'active',
      title: 'West wearables thesis revised', thesis: { summary: 'Prioritize profitable share while resolving TAM.', drivers: ['velocity'], risks: ['source disagreement'] },
      evidence_fact_ids: [first.fact.id, second.fact.id], assumptions: ['Use conservative TAM'], author_agent_id: 'agent-test-west', source: { truth_class: 'human_review' }, actor: 'test'
    }).thesis;
    assert.equal(thesisV2.version, 2);
    assert.equal(thesisV2.parent_thesis_id, thesisV1.id);
    assert.equal(core.marketTheses({ shell_id: 'shell-test-west', status: 'superseded' }).theses[0].id, thesisV1.id);
    const briefing = core.marketBriefings({ shell_id: 'shell-test-west' }).briefings[0];
    assert.equal(briefing.latest_thesis.id, thesisV2.id);
    assert.equal(briefing.source_providers.length, 2);
    assert.equal(briefing.contradiction_count, 2);
    assert.equal(briefing.by_fact_type.market_size.length, 2);
  } finally {
    core.close();
  }
});

test('freezes synthetic roadmap generation and keeps legacy evidence idempotent', () => {
  const frozen = makeCore({ enableLegacyDrain: false });
  try {
    const before = frozen.store.summary();
    const first = frozen.runNextCycle({ phase: 'all', actor: 'test' });
    const second = frozen.runNextCycle({ phase: 'all', actor: 'test' });
    const after = frozen.store.summary();
    assert.equal(first.ok, false);
    assert.equal(first.error_code, 'synthetic_roadmap_frozen');
    assert.equal(second.error_code, 'synthetic_roadmap_frozen');
    assert.equal(after.next_cycle_artifacts, before.next_cycle_artifacts);
    assert.equal(after.next_cycle_test_runs, before.next_cycle_test_runs);
    assert.equal(frozen.truthMetrics().evidence.scaffold.excluded_from_readiness, true);
  } finally {
    frozen.close();
  }

  const enabled = makeCore();
  try {
    assert.equal(enabled.runNextCycle({ phase: 'all', actor: 'test' }).ok, true);
    const afterFirst = enabled.store.summary();
    assert.equal(enabled.runNextCycle({ phase: 'all', actor: 'test' }).ok, true);
    const afterSecond = enabled.store.summary();
    assert.equal(afterSecond.next_cycle_artifacts, afterFirst.next_cycle_artifacts);
    assert.equal(afterSecond.next_cycle_test_runs, afterFirst.next_cycle_test_runs);
  } finally {
    enabled.close();
  }
});

test('repeated self-tests do not inflate truth-weighted readiness', () => {
  const core = makeCore({ enableLegacyDrain: false });
  try {
    assert.equal(core.selfTest().ok, true);
    const first = core.truthMetrics().primary;
    assert.equal(core.selfTest().ok, true);
    const second = core.truthMetrics().primary;
    assert.deepEqual(second, first);
    assert.equal(core.store.summary().next_cycle_artifacts, 0);
    assert.equal(core.store.summary().next_cycle_test_runs, 0);
  } finally {
    core.close();
  }
});

function sampleCamelHtml() {
  return `
    <html>
      <head><title>Garmin Approach R10 | Amazon price tracker</title></head>
      <body>
        <h1>Garmin Approach R10, Portable Golf Launch Monitor</h1>
        <p>ASIN: B095QX1FSR UPC: 075375927016 EAN: 0753759270162 PRODUCT GROUP: Sports CATEGORY: Golf Swing Trainers MANUFACTURER: Garmin MODEL: 010-02356-00</p>
        <table>
          <tr><th>Price Type</th><th>Lowest Ever</th><th>Highest Ever</th><th>Current +</th><th>Average</th></tr>
          <tr><td>Amazon</td><td>$399.99 (Mar 15, 2026)</td><td>$599.99 (Jun 01, 2024)</td><td>$468.95 (Jan 06, 2026)</td><td>$510.55</td></tr>
          <tr><td>3rd Party New</td><td>$410.00 (Jan 10, 2026)</td><td>$650.00 (May 01, 2024)</td><td>-</td><td>$544.20</td></tr>
          <tr><td>3rd Party Used</td><td>$320.00 (Feb 05, 2026)</td><td>$500.00 (Apr 02, 2024)</td><td>$350.00 (Mar 04, 2026)</td><td>$405.10</td></tr>
        </table>
        <script>
          window.__camel = {
            "price_amazon": [["2026-01-01T00:00:00.000Z", 468.95], ["2026-02-01T00:00:00.000Z", 399.99]],
            "price_new": [["2026-01-01T00:00:00.000Z", 455.00]],
            "price_used": [["2026-01-01T00:00:00.000Z", 350.00]]
          };
        </script>
      </body>
    </html>
  `;
}

function sampleAmazonHtml() {
  return `
    <html>
      <head>
        <link rel="canonical" href="https://www.amazon.com/Garmin-Approach-Portable-Monitor-Indoors/dp/B095QX1FSR">
        <meta property="og:image" content="https://m.media-amazon.com/images/I/31R1XdujCjS._AC_.jpg">
      </head>
      <body>
        <h1 id="pqv-title">Product Summary: Garmin Approach R10, Portable Golf Launch Monitor, Take Your Game Home, Indoors or to The Driving Range, Up to 10 Hours Battery Life - 010-02356-00</h1>
        <p id="pqv-byline">From Garmin</p>
        <p id="pqv-ratings">4.2 out of 5 stars, 1,112 ratings</p>
        <p id="pqv-bought-in-last-month">1K+ bought in past month</p>
        <div class="a-section a-spacing-medium">
          <h2 id="pqv-price">Price</h2>
          <p><span class="a-text-bold">One-time purchase: $399.98</span> 33% Savings</p>
          <p id="pqv-price-list-price">List Price: <span>$599.99</span></p>
        </div>
        <div id="pqv-feature-bullets">
          <ul>
            <li><span>Track key metrics when paired with a compatible smartphone.</span></li>
            <li><span>Enjoy more time on the range with up to 10 hours of battery life.</span></li>
          </ul>
        </div>
        <div id="pqv-description"><h2>Product Description</h2><div>Get more from your game with the Approach R10 portable launch monitor.</div></div>
        <div id="pqv-options-available"><h2>Options Available</h2><h3>Style</h3><ul><li><span>Golf Launch Monitor</span></li></ul></div>
        <div id="pqv-documents"><a href="https://m.media-amazon.com/images/I/B172-Jc1w0L.pdf?ref=dp_product_quick_view">User Manual (PDF)</a></div>
        <img id="landingImage"
          alt="Garmin Approach R10, Portable Golf Launch Monitor"
          src="https://m.media-amazon.com/images/I/61POLvv99xS._AC_SY300_SX300_QL70_ML2_.jpg"
          data-old-hires="https://m.media-amazon.com/images/I/61POLvv99xS._AC_SL1500_.jpg"
          data-a-dynamic-image="{&quot;https://m.media-amazon.com/images/I/61POLvv99xS._AC_SX342_.jpg&quot;:[342,342]}">
        <script>
          var data = {
            'asin': 'B095QX1FSR',
            'colorImages': { 'initial': [
              {"hiRes":"https://m.media-amazon.com/images/I/61POLvv99xS._AC_SL1500_.jpg","thumb":"https://m.media-amazon.com/images/I/31R1XdujCjS._AC_SR38,50_.jpg","large":"https://m.media-amazon.com/images/I/31R1XdujCjS._AC_.jpg","main":{"https://m.media-amazon.com/images/I/61POLvv99xS._AC_SX679_.jpg":[679,679]},"variant":"MAIN"}
            ] }
          };
        </script>
        <img alt="Garmin Approach R10" data-src="https://m.media-amazon.com/images/S/aplus-media-library-service-media/example.__CR0,0,2928,1200_PT0_SX1464_V1___.jpg">
      </body>
    </html>
  `;
}

test('imports sample catalog into a typed item master', () => {
  const core = makeCore();
  try {
    const result = core.importFile('data/fixtures/sample_catalog.csv', { actor: 'test' });
    assert.equal(result.ok, true);
    assert.equal(result.totals.valid, 3);

    const items = core.listItems().items;
    assert.equal(items.length, 3);
    assert.equal(items[0].product_id.startsWith('PG-'), true);

    const item = core.getItem('ALPHA-RING-9').item;
    assert.equal(item.sku, 'ALPHA-RING-9');
    assert.equal(item.packaging.length, 1);
    assert.equal(item.inventory.length, 1);
    assert.equal(item.identifiers.gtin, '0001112223331');
  } finally {
    core.close();
  }
});

test('reads and imports the 100 SKU demo catalog fixture', () => {
  const core = makeCore();
  try {
    const fixture = core.demoCatalogRecords();
    assert.equal(fixture.ok, true);
    assert.equal(fixture.count, 100);
    assert.equal(fixture.schema.includes('sku'), true);

    const imported = core.importDemoCatalog({ actor: 'test' });
    assert.equal(imported.ok, true);
    assert.equal(imported.totals.valid, 100);
    assert.equal(imported.fixture.count, 100);
    assert.equal(core.listItems({ limit: 150 }).items.length, 100);

    const item = core.getItem('DEMO-WEAR-001').item;
    assert.equal(item.brand, 'Hapa Forge');
    assert.equal(item.inventory.length, 1);
  } finally {
    core.close();
  }
});

test('dry-run import records validation without committing items', () => {
  const core = makeCore();
  try {
    const result = core.importRecords([{ sku: '', name: 'No SKU' }], { source: 'bad-file', dryRun: true });
    assert.equal(result.ok, false);
    assert.equal(result.errors.length, 1);
    assert.equal(core.listItems().items.length, 0);
  } finally {
    core.close();
  }
});

test('runs explainable demand forecast and stores audit evidence', () => {
  const core = makeCore();
  try {
    core.importFile('data/fixtures/sample_catalog.csv', { actor: 'test' });
    const forecast = core.runForecast({ sku: 'ALPHA-RING-9', location: 'main-bin', actor: 'test' });
    assert.equal(forecast.ok, true);
    assert.equal(forecast.run.sku, 'ALPHA-RING-9');
    assert.equal(forecast.run.series.length, 1);
    assert.equal(forecast.run.explanation.model, 'hapa-deterministic-baseline-v2');
    assert.ok(forecast.run.explanation.top_drivers.some(driver => driver.driver === 'seasonality_factor'));
    assert.ok(forecast.run.explanation.confidence > 0);

    const audit = core.auditEvents().audit_events;
    assert.ok(audit.some(event => event.action === 'forecast.run'));
  } finally {
    core.close();
  }
});

test('drains post-MVP operations scaffolds through the core API', () => {
  const core = makeCore();
  try {
    core.importFile('data/fixtures/sample_catalog.csv', { actor: 'test' });

    assert.equal(core.applySchemaMigration({ version: 'core-ops-v1', actor: 'test' }).ok, true);
    assert.equal(core.schemaMigrations().migrations.some(row => row.version === 'core-ops-v1'), true);

    const review = core.createBulkImportReview({
      source: 'core-review',
      actor: 'test',
      records: [{ sku: 'CORE-OPS-1', name: 'Core Ops Item', gtin: '7100000000001' }]
    });
    assert.equal(review.rows.length, 1);
    assert.equal(core.importReviewRows({ batch_id: review.batch.id }).rows.length, 1);

    const connector = core.runConnectorAdapter({ connector_id: 'connector-erp-plm', actor: 'test' });
    assert.equal(connector.ok, true);
    assert.equal(core.connectorRuns().runs.length >= 1, true);

    const session = core.createIdentitySession({ identity_id: 'local_operator', actor: 'test' });
    assert.equal(session.ok, true);
    assert.equal(core.rotateIdentitySession({ session_id: session.session.id, actor: 'test' }).session.status, 'active');

    const comparison = core.compareForecastModels({ sku: 'ALPHA-RING-9', actor: 'test' });
    assert.equal(comparison.ok, true);
    assert.equal(core.forecastComparisons({ sku: 'ALPHA-RING-9' }).comparisons.length, 1);

    const projection = core.syncProjection({ target: 'hapa-lance-node', actor: 'test' });
    assert.equal(projection.exports.length, 3);

    const pricing = core.createPricingScenario({ sku: 'ALPHA-RING-9', actor: 'test' });
    assert.equal(pricing.scenario.sku, 'ALPHA-RING-9');

    const lifecycle = core.transitionLifecycle({ sku: 'ALPHA-RING-9', to_state: 'published', actor: 'test' });
    assert.equal(lifecycle.event.to_state, 'published');

    const publishing = core.runPublishing({ channel: 'storefront', actor: 'test' });
    assert.equal(publishing.run.channel, 'storefront');

    assert.equal(core.registerTelemetry({ endpoint: 'hapa-telemetry-node://core-test', actor: 'test' }).registration.status, 'registered');
    assert.equal(core.createOrganization({ name: 'Core Ops Org', identity_id: 'local_operator', actor: 'test' }).ok, true);

    const ledger = core.appendInventoryLedger({
      sku: 'ALPHA-RING-9',
      facility: 'main',
      location: 'main-bin',
      quantity: 2,
      actor: 'test'
    });
    assert.equal(ledger.event.sku, 'ALPHA-RING-9');
    assert.equal(core.reconcileInventory({ facility: 'main', actor: 'test' }).ok, true);

    assert.equal(core.qualityRules().rules.length >= 2, true);
    assert.equal(core.evaluateQualityRules({ actor: 'test' }).ok, true);

    assert.equal(core.createDesktopPackage({ platform: 'core-desktop', actor: 'test' }).package.platform, 'core-desktop');
    assert.equal(core.createLineageExport({ dataset: 'catalog_items', actor: 'test' }).export.dataset, 'catalog_items');
    assert.equal(core.retentionPolicies().policies.length >= 2, true);
    assert.equal(core.runBackup({ actor: 'test' }).backup.status, 'completed');

    const ops = core.opsOverview();
    assert.equal(ops.ok, true);
    assert.equal(ops.summary.connector_runs >= 1, true);
    assert.equal(ops.summary.backup_runs >= 1, true);
  } finally {
    core.close();
  }
});

test('exposes governance roles and Hapa capabilities', () => {
  const core = makeCore();
  try {
    const roles = core.roles().roles;
    assert.ok(roles.some(role => role.id === 'supplier_contributor'));
    assert.ok(roles.some(role => role.id === 'demand_planner'));
    const capabilities = core.capabilities();
    assert.equal(capabilities.node_id, 'hapa-catalog-node');
    assert.equal(capabilities.parity.web, true);
    assert.equal(capabilities.parity.desktop, true);
  } finally {
    core.close();
  }
});

test('reconstructs Hapa Kanban board columns from append-only events', () => {
  const core = makeCore();
  try {
    const board = core.kanbanBoard().board;
    assert.equal(board.available, true);
    assert.equal(board.summary.total_tasks, 2);
    assert.equal(board.summary.done, 1);
    assert.equal(board.summary.future_backlog, 1);
    assert.equal(board.columns.find(column => column.id === 'done').tasks[0].id, 'HCAT-001');
    assert.equal(board.checkpoints[0].title, 'Board checkpoint');
  } finally {
    core.close();
  }
});

test('parses CamelCamelCamel identifiers and price history scaffold', () => {
  const parsed = parseCamelCamelCamelHtml(sampleCamelHtml(), 'https://camelcamelcamel.com/product/B095QX1FSR');
  assert.equal(parsed.identifiers.asin, 'B095QX1FSR');
  assert.equal(parsed.identifiers.upc, '075375927016');
  assert.equal(parsed.identifiers.ean, '0753759270162');
  assert.equal(parsed.identifiers.model, '010-02356-00');
  assert.equal(parsed.history.amazon.length, 2);
  assert.equal(parsed.history.new.length, 1);
  assert.equal(parsed.history.used.length, 1);
});

test('parses Amazon listing data and product media scaffold', () => {
  const parsed = parseAmazonListingHtml(sampleAmazonHtml(), 'https://www.amazon.com/dp/B095QX1FSR');
  assert.equal(parsed.asin, 'B095QX1FSR');
  assert.equal(parsed.title.startsWith('Garmin Approach R10'), true);
  assert.equal(parsed.brand, 'Garmin');
  assert.equal(parsed.rating, 4.2);
  assert.equal(parsed.review_count, 1112);
  assert.equal(parsed.price, 399.98);
  assert.equal(parsed.list_price, 599.99);
  assert.equal(parsed.feature_bullets.length, 2);
  assert.equal(parsed.documents.length, 1);
  assert.ok(parsed.media.length >= 4);
  assert.equal(parsed.identifiers.model, '010-02356-00');
});

test('retrieves market price scaffold and appends Amazon/New/Used points', async () => {
  const core = makeCore();
  try {
    const result = await core.retrieveMarketPrices({
      url: 'https://camelcamelcamel.com/product/B095QX1FSR?active=price_amazon&context=popular&cpf=amazon-new-used',
      html: sampleCamelHtml(),
      actor: 'test'
    });
    assert.equal(result.ok, true);
    assert.equal(result.item.sku, 'B095QX1FSR');
    assert.equal(result.inserted_points, 4);

    const resolved = core.resolveIdentifier({ scheme: 'upc', value: '075375927016' });
    assert.equal(resolved.found, true);
    assert.equal(resolved.item.sku, 'B095QX1FSR');

    const market = core.marketPrices({ sku: 'B095QX1FSR' });
    assert.equal(market.points.length, 4);
    assert.ok(market.summary.some(row => row.price_type === 'amazon' && row.points === 2));
  } finally {
    core.close();
  }
});

test('retrieves Amazon listing by UPC and appends media assets', async () => {
  const core = makeCore();
  try {
    await core.retrieveMarketPrices({
      url: 'https://camelcamelcamel.com/product/B095QX1FSR?active=price_amazon&context=popular&cpf=amazon-new-used',
      html: sampleCamelHtml(),
      actor: 'test'
    });
    const result = await core.retrieveAmazonListing({
      upc: '075375927016',
      html: sampleAmazonHtml(),
      actor: 'test'
    });
    assert.equal(result.ok, true);
    assert.equal(result.item.sku, 'B095QX1FSR');
    assert.equal(result.listing_snapshot.brand, 'Garmin');
    assert.ok(result.inserted_media >= 5);

    const listing = core.marketListingData({ sku: 'B095QX1FSR' });
    assert.equal(listing.listings.length, 1);
    assert.ok(listing.media.some(asset => asset.media_type === 'document'));

    const item = core.getItem('B095QX1FSR').item;
    assert.ok(item.market_listing.media.length >= 5);
    assert.equal(item.product_attributes.amazon_listing.rating, 4.2);
  } finally {
    core.close();
  }
});

test('saves source mappings, previews conversions, and imports mapped records', () => {
  const core = makeCore();
  try {
    const mapping = core.saveImportMapping({
      id: 'mapping-supplier-feed',
      name: 'Supplier feed mapping',
      source_type: 'supplier_portal',
      field_map: {
        sku: 'supplier_item',
        name: 'description',
        brand: 'brand_name',
        category: 'dept',
        gtin: 'barcode',
        supplier: 'supplier_name',
        pack_level: 'uom',
        units_per_pack: 'case_qty',
        weight: 'weight_oz'
      },
      defaults: { facility: 'mapped-main', location: 'mapped-bin', on_hand: 7 },
      conversions: { weight: { from: 'oz', to: 'lb', factor: 0.0625 } },
      actor: 'test'
    });
    assert.equal(mapping.ok, true);

    const records = [{
      supplier_item: 'MAP-ALPHA-1',
      description: 'Mapped Alpha Item',
      brand_name: 'Mapped Brand',
      dept: 'mapped',
      barcode: '123456789012',
      supplier_name: 'Mapped Supplier',
      uom: 'case',
      case_qty: '6',
      weight_oz: '32'
    }];
    const preview = core.previewImportMapping({ records, mappingId: 'mapping-supplier-feed' });
    assert.equal(preview.ok, true);
    assert.equal(preview.preview[0].weight, 2);
    assert.equal(preview.preview[0].weight_unit, 'lb');
    assert.ok(preview.cells.some(cell => cell.target === 'sku' && cell.mapped === 'MAP-ALPHA-1'));

    const imported = core.importRecords(records, { source: 'supplier-feed', mappingId: 'mapping-supplier-feed', actor: 'test' });
    assert.equal(imported.ok, true);
    assert.equal(core.getItem('MAP-ALPHA-1').item.packaging[0].weight, 2);
  } finally {
    core.close();
  }
});

test('tracks digital product objects in the item master', () => {
  const core = makeCore();
  try {
    const imported = core.importRecords([{
      sku: 'DIGI-COURSE-1',
      name: 'Digital Training Course',
      brand: 'Hapa Learning',
      category: 'training',
      gtin: '5000000000001',
      supplier: 'Digital Supplier',
      digital: 'true',
      version: '2026.1',
      file_ref: 's3://catalog/course.zip',
      download_url: 'https://example.test/course.zip',
      license: 'seat',
      entitlement: 'subscriber',
      rights_usage: 'internal',
      seats: '25',
      file_format: 'zip'
    }], { source: 'digital-test', actor: 'test' });
    assert.equal(imported.ok, true);
    const digital = core.digitalProducts({ sku: 'DIGI-COURSE-1' }).digital_products;
    assert.equal(digital.length, 1);
    assert.equal(digital[0].version, '2026.1');
    assert.equal(core.getItem('DIGI-COURSE-1').item.digital_product.license, 'seat');
  } finally {
    core.close();
  }
});

test('detects duplicate candidates and records merge survivorship', () => {
  const core = makeCore();
  try {
    core.importRecords([
      { sku: 'DUP-ALPHA-1', name: 'Alpha Watch Black', brand: 'Northstar', category: 'wearables', gtin: '7000000000001', supplier: 'A' },
      { sku: 'DUP-ALPHA-2', name: 'Alpha Watch Black', brand: 'Northstar', category: 'wearables', gtin: '7000000000001', supplier: 'B' }
    ], { source: 'dup-test', actor: 'test' });
    const detected = core.detectDuplicates({ threshold: 0.5, actor: 'test' });
    assert.equal(detected.ok, true);
    assert.equal(detected.candidates.length, 1);
    assert.ok(detected.candidates[0].reasons.includes('same_gtin'));

    const merged = core.mergeDuplicate({
      candidate_id: detected.candidates[0].id,
      winner_sku: 'DUP-ALPHA-1',
      merged_sku: 'DUP-ALPHA-2',
      survivorship: { identifiers: 'winner', content: 'winner', inventory: 'winner' },
      actor: 'test'
    });
    assert.equal(merged.ok, true);
    assert.equal(core.getItem('DUP-ALPHA-2').item.status, 'merged');
    assert.equal(core.duplicateQueue().merge_events.length, 1);
  } finally {
    core.close();
  }
});

test('imports forecast actuals and creates quality remediation events', () => {
  const core = makeCore();
  try {
    core.importFile('data/fixtures/sample_catalog.csv', { actor: 'test' });
    const forecast = core.runForecast({ sku: 'ALPHA-RING-9', location: 'main-bin', actor: 'test' });
    const actuals = core.importForecastActuals({
      records: [{
        sku: 'ALPHA-RING-9',
        location: 'main-bin',
        channel: 'default',
        bucket_start: forecast.run.series[0].bucket_start,
        bucket_end: forecast.run.series[0].bucket_end,
        actual: forecast.run.series[0].adjusted + 5,
        stockout_days: 1
      }],
      actor: 'test'
    });
    assert.equal(actuals.ok, true);
    assert.equal(actuals.quality_events.length, 1);
    assert.match(actuals.quality_events[0].remediation, /stockout/i);
    const quality = core.forecastQuality({ sku: 'ALPHA-RING-9' });
    assert.equal(quality.actuals.length, 1);
    assert.equal(quality.quality_events.length, 1);
  } finally {
    core.close();
  }
});

test('builds forecast dashboard overrides supply and experimentation contracts', () => {
  const core = makeCore();
  try {
    core.importDemoCatalog({ limit: 100, actor: 'test' });
    const dashboard = core.forecastDashboard({
      granularity: 'category',
      increment: 'weeks',
      sort_by: 'supply_time_units'
    });
    assert.equal(dashboard.ok, true);
    assert.equal(dashboard.table.buckets.length, 12);
    assert.equal(dashboard.table.buckets.filter(bucket => bucket.kind === 'actual').length, 6);
    assert.equal(dashboard.table.buckets.filter(bucket => bucket.kind === 'forecast').length, 6);
    assert.ok(dashboard.table.rows.length >= 8);
    assert.ok(dashboard.graph.series.some(point => point.inventory_on_hand >= 0));
    assert.ok(dashboard.purchase_orders.length >= 40);
    assert.ok(dashboard.subscriber_payload.rows[0].buckets.some(bucket => bucket.effective));

    const row = dashboard.table.rows[0];
    const bucket = row.buckets.find(item => item.kind === 'forecast');
    const override = core.createForecastOverride({
      scope_level: row.level,
      scope_key: row.key,
      bucket_start: bucket.bucket_start,
      bucket_end: bucket.bucket_end,
      field: 'projected_units',
      value: 77,
      reason_code: 'test_override',
      rationale: 'Testing override rationale capture.',
      actor: 'test'
    });
    assert.equal(override.ok, true);
    assert.equal(override.override.reason_code, 'test_override');

    const adjusted = core.forecastDashboard({ granularity: row.level, increment: 'weeks' });
    const adjustedBucket = adjusted.table.rows.find(item => item.key === row.key).buckets.find(item => item.bucket_start === bucket.bucket_start);
    assert.equal(adjustedBucket.effective.projected_units, 77);
    assert.equal(adjustedBucket.overrides.length, 1);

    const assumptions = core.forecastAssumptionSets();
    assert.ok(assumptions.assumption_sets.some(set => set.id === 'assume-promo-lift'));
    const custom = core.saveForecastAssumptionSet({
      id: 'assume-test-launch',
      name: 'Test Launch',
      assumptions: { launch_ramp: 0.2, seasonality_factor: 1.1 },
      actor: 'test'
    });
    assert.equal(custom.assumption_set.id, 'assume-test-launch');

    const purchaseOrder = core.saveForecastPurchaseOrder({
      sku: 'DEMO-WEAR-001',
      units: 44,
      expected_delivery_date: '2026-06-28T00:00:00.000Z',
      actor: 'test'
    });
    assert.equal(purchaseOrder.ok, true);
    assert.equal(purchaseOrder.purchase_order.units, 44);

    const experiment = core.runForecastExperiment({ sku: 'DEMO-WEAR-001', actor: 'test' });
    assert.equal(experiment.ok, true);
    assert.equal(experiment.runs.length, 4);
    assert.equal(experiment.comparison.models.length, 4);
    assert.ok(experiment.branches.length >= 3);

    const compare = core.compareForecastRuns({ run_ids: experiment.runs.slice(0, 2).map(run => run.id), actor: 'test' });
    assert.equal(compare.ok, true);
    assert.equal(compare.rows.length, 2);
    assert.ok(compare.diffs[1].metric_effects.delta_percent !== undefined);

    const plan = core.promoteForecastPlan({
      run_id: experiment.runs[0].id,
      rationale: 'Testing plan-of-record promotion.',
      actor: 'test'
    });
    assert.equal(plan.ok, true);
    assert.equal(plan.plan_record.status, 'active');
    assert.ok(plan.decision.result.routed_cards.length >= 1);

    const payload = core.forecastSubscriberPayload({ sku: 'DEMO-WEAR-001' });
    assert.equal(payload.ok, true);
    assert.equal(payload.payload.contract, 'forecast-effective-supply-subscriber-v1');
    assert.ok(payload.payload.plan_records.length >= 1);
  } finally {
    core.close();
  }
});

test('validates connector contracts, performance target evidence, and scoped authorization', () => {
  const core = makeCore();
  try {
    const contracts = core.connectorContracts();
    assert.equal(contracts.contracts.length >= 7, true);
    const validation = core.validateConnectorContracts();
    assert.equal(validation.ok, true);

    const performance = core.runPerformanceCheck({ measured_skus: 25, measured_inventory_events: 250 });
    assert.equal(performance.ok, true);
    assert.equal(performance.report.sku_target, 100000);
    assert.equal(core.performanceReports().reports.length, 1);

    assert.equal(core.authorize('local_operator', 'catalog:write').ok, true);
    assert.equal(core.authorize('supplier_demo', 'supplier:draft').ok, true);
    assert.equal(core.authorize('supplier_demo', 'catalog:write').ok, false);
    assert.equal(core.authorize('read_only_viewer', 'forecast:write').ok, false);
  } finally {
    core.close();
  }
});

test('routes Hapa cards into governance roles, SKU domains, and repeating process decisions', () => {
  const core = makeCore();
  try {
    const titleCollision = core.importRecords([{
      sku: 'GOVERNANCE-TITLE-COLLISION',
      name: 'Forecasting Friend Avatar'
    }], { source: 'governance-title-collision-fixture', actor: 'test' });
    assert.equal(titleCollision.ok, true);

    const cards = core.hapaCards().cards;
    assert.ok(cards.some(card => card.id === 'card-avatar-inventory-governor'));
    assert.ok(cards.some(card => card.id === 'card-avatar-forecast-friend'));
    assert.ok(cards.some(card => card.id === 'card-protocol-source-truth'));
    assert.ok(cards.every(card => card.product_identity?.contract_id === 'hapa.specialized-card-product-identity.v1'));

    const forecastFriend = cards.find(card => card.id === 'card-avatar-forecast-friend');
    assert.deepEqual(forecastFriend.product_identity, {
      contract_id: 'hapa.specialized-card-product-identity.v1',
      identity_class: 'specialized_hapa_card_product',
      name: 'Forecasting Friend Avatar',
      card_id: 'card-avatar-forecast-friend',
      card_kind: 'avatar',
      source_node: 'hapa-avatar-node',
      card_ref: 'avatar://forecast-friend',
      governance_identity: {
        local_id: 'governance-card/card-avatar-forecast-friend',
        distinct_from_commerce_product: true
      },
      commerce: {
        link_state: 'unlinked',
        projection_state: 'not_projected',
        product_id: null,
        sku: null
      },
      primary_media: null
    });
    assert.equal(core.getItem('GOVERNANCE-TITLE-COLLISION').item.sku_name, forecastFriend.name);
    assert.equal(forecastFriend.product_identity.commerce.product_id, null);
    assert.equal(forecastFriend.product_identity.primary_media, null);

    const forecastContext = core.decisionContext({ process_key: 'forecast.cycle' });
    assert.equal(forecastContext.ok, true);
    assert.ok(forecastContext.cards.some(card => card.id === 'card-avatar-forecast-friend'));
    assert.ok(forecastContext.cards.some(card => card.id === 'card-protocol-source-truth'));
    assert.ok(forecastContext.context_bundle.required_reviews.length >= 1);
    assert.ok(forecastContext.cards.every(card => card.product_identity?.governance_identity.distinct_from_commerce_product === true));
    assert.ok(forecastContext.context_bundle.routed_cards.every(card => card.product_identity?.commerce.projection_state === 'not_projected'));

    const inventoryContext = core.decisionContext({ process_key: 'inventory.instock.cycle' });
    assert.ok(inventoryContext.cards.some(card => card.id === 'card-avatar-inventory-governor'));

    const created = core.createHapaCard({
      id: 'card-avatar-api-forecast-coach',
      card_kind: 'avatar',
      name: 'API Forecast Coach Avatar',
      owner_identity_id: 'local_operator',
      source_node: 'hapa-avatar-node',
      card_ref: 'avatar://api-forecast-coach',
      skills: ['forecast review', 'promotion planning'],
      context: { voice: 'Forecast coach context.', checks: ['actuals', 'uplift'] },
      tags: ['avatar', 'forecasting'],
      actor: 'test'
    });
    assert.equal(created.ok, true);
    assert.equal(created.card.product_identity.card_id, created.card.id);
    assert.equal(created.card.product_identity.source_node, 'hapa-avatar-node');
    assert.equal(created.card.product_identity.primary_media, null);

    const placed = core.placeHapaCard({
      card_id: 'card-avatar-api-forecast-coach',
      placement_type: 'catalog_domain',
      target_type: 'catalog_domain',
      target_id: 'forecasting',
      role: 'advisor',
      decision_mode: 'context',
      priority: 15,
      actor: 'test'
    });
    assert.equal(placed.ok, true);
    assert.equal(placed.placement.card.product_identity.card_id, created.card.id);

    const decision = core.runHapaDecision({
      process_key: 'forecast.cycle',
      subject_type: 'sku',
      subject_id: 'B095QX1FSR',
      actor: 'test'
    });
    assert.equal(decision.ok, true);
    assert.ok(decision.result.routed_cards.some(card => card.card_id === 'card-avatar-api-forecast-coach'));
    assert.equal(decision.result.routed_cards.find(card => card.card_id === 'card-avatar-api-forecast-coach').product_identity.primary_media, null);
    assert.ok(decision.result.required_reviews.some(card => card.card_id === 'card-avatar-forecast-friend'));
    assert.equal(core.hapaDecisionRuns({ process_key: 'forecast.cycle' }).runs.length >= 1, true);

    const due = core.runDueHapaProcesses({ actor: 'test' });
    assert.equal(due.ok, true);
    assert.equal(due.ran >= 3, true);
  } finally {
    core.close();
  }
});

test('drains next-cycle phases into review, pilot, governance, intelligence, release, and test evidence', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'all', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), ['review', 'connected', 'governance', 'intelligence', 'release']);
    assert.equal(drained.artifacts.length, 28);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 28);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-062')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-089')));
    assert.ok(tests.every(run => run.status === 'passed'));

    const connectorRuntime = artifacts.find(artifact => artifact.artifact_type === 'connector_plugin_runtime');
    assert.equal(connectorRuntime.payload.credential_policy.stores_plain_secret, false);
    assert.ok(connectorRuntime.payload.plugins.every(plugin => plugin.credential_ref.startsWith('credref://')));

    const e2ePlan = artifacts.find(artifact => artifact.artifact_type === 'web_desktop_e2e_tests');
    assert.equal(e2ePlan.payload.npm_script, 'web:e2e');

    const ops = core.opsOverview();
    assert.equal(ops.summary.next_cycle_artifacts, 28);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
  } finally {
    core.close();
  }
});

test('drains continuation cycle into pilot operations and learning artifacts', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'continuation', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), ['pilot_ops', 'agent_ops', 'compliance_admin', 'test_scale', 'pilot_learning']);
    assert.equal(drained.artifacts.length, 20);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 20);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-090')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-109')));

    const credentialHealth = artifacts.find(artifact => artifact.artifact_type === 'connector_credential_health');
    assert.ok(credentialHealth.payload.checks.every(check => check.stores_plain_secret === false));

    const policySimulation = artifacts.find(artifact => artifact.artifact_type === 'card_policy_simulation');
    assert.equal(policySimulation.payload.policy_effects.conflicts.length, 0);

    const loadMatrix = artifacts.find(artifact => artifact.artifact_type === 'load_test_matrix');
    assert.equal(loadMatrix.payload.matrix.length, 4);
  } finally {
    core.close();
  }
});

test('drains review-prep cycle into review room and productization artifacts', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-prep', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_room', 'design_partner', 'agent_model', 'data_hardening', 'productization']);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-110')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-134')));

    const narrative = artifacts.find(artifact => artifact.artifact_type === 'executive_review_narrative');
    assert.ok(narrative.payload.review_asks.includes('choose first connector activation'));

    const cardPolicy = artifacts.find(artifact => artifact.artifact_type === 'card_placement_policy_spec');
    assert.ok(cardPolicy.payload.placement_types.includes('process'));

    const rubric = artifacts.find(artifact => artifact.artifact_type === 'next_drain_acceptance_rubric');
    assert.equal(rubric.payload.done_criteria.length, 5);
  } finally {
    core.close();
  }
});

test('drains review-execution cycle into review, pilot, architecture, UX, and planning artifacts', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-execution', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_execution', 'pilot_commitments', 'production_architecture', 'admin_governance_ux', 'next_cycle_planning']);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-135')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-159')));

    const briefing = artifacts.find(artifact => artifact.artifact_type === 'review_room_briefing_deck_outline');
    assert.ok(briefing.payload.sections.some(section => section.slide === 'Decision asks'));

    const compliance = artifacts.find(artifact => artifact.artifact_type === 'marketplace_provider_compliance_architecture');
    assert.ok(compliance.payload.forbidden_paths.includes('challenge bypass'));

    const ux = artifacts.find(artifact => artifact.artifact_type === 'decision_review_queue_ux');
    assert.ok(ux.payload.actions.includes('append follow-up card'));

    const rubric = artifacts.find(artifact => artifact.artifact_type === 'next_cycle_board_fill_rubric');
    assert.ok(rubric.payload.rubric.some(item => item.criterion === 'append-only'));
  } finally {
    core.close();
  }
});

test('drains review-readout cycle into closure, pilot kickoff, alpha, trust, and automation artifacts', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-readout', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_readout', 'pilot_kickoff', 'build_alpha_plan', 'enterprise_trust', 'review_automation']);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-160')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-184')));

    const readout = artifacts.find(artifact => artifact.artifact_type === 'review_readout_packet');
    assert.ok(readout.payload.sections.includes('decisions made'));

    const adrQueue = artifacts.find(artifact => artifact.artifact_type === 'decision_register_adr_queue');
    assert.ok(adrQueue.payload.queue.some(item => item.adr_id === 'ADR-001'));

    const compliance = artifacts.find(artifact => artifact.artifact_type === 'provider_compliance_audit_checklist');
    assert.ok(compliance.payload.forbidden_paths.includes('challenge bypass'));

    const refill = artifacts.find(artifact => artifact.artifact_type === 'post_review_board_refill_procedure');
    assert.ok(refill.payload.procedure.some(step => step.includes('Append task_created events only')));
  } finally {
    core.close();
  }
});

test('drains review-alpha cycle into evidence, platform, decision, trust, and pilot features', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-alpha', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_evidence_automation',
      'alpha_platform_foundations',
      'decision_quality_ops',
      'enterprise_trust_verification',
      'pilot_release_gate_readiness'
    ]);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts().artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-185')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-209')));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'evidence_bundle_runner'));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'post_drain_refill_decision'));

    const ops = core.opsOverview();
    assert.ok(ops.summary.review_evidence_bundles >= 1);
    assert.ok(ops.summary.event_envelopes >= 1);
    assert.ok(ops.summary.projection_checkpoints >= 1);
    assert.ok(ops.summary.credential_refs >= 1);
    assert.ok(ops.summary.decision_queue_items >= 1);
    assert.ok(ops.summary.trust_attestations >= 1);
    assert.ok(ops.summary.pilot_runbooks >= 1);
    assert.ok(ops.summary.release_gate_evaluations >= 1);

    const credential = ops.credential_refs[0];
    assert.equal(credential.metadata.raw_secret, '[redacted]');

    const gate = artifacts.find(artifact => artifact.artifact_type === 'board_release_gate_evaluator');
    assert.equal(gate.payload.evaluation.gate, 'review-alpha-pilot-gate');
  } finally {
    core.close();
  }
});

test('drains review-next cycle into review room, pilot ops, hardening, governance, and commercialization features', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-next', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_room_decision_readiness',
      'pilot_operations_activation',
      'production_platform_hardening',
      'agent_governance_operations',
      'commercialization_refill_gates'
    ]);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts({ limit: 30 }).artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-210')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-234')));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'review_evidence_binder_index'));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'post_review_refill_goal_trigger'));

    const ops = core.opsOverview();
    assert.ok(ops.summary.review_decision_records >= 2);
    assert.ok(ops.summary.pilot_operation_records >= 1);
    assert.ok(ops.summary.platform_hardening_records >= 1);
    assert.ok(ops.summary.agent_governance_records >= 1);
    assert.ok(ops.summary.commercial_readiness_records >= 1);

    const governance = ops.agent_governance_records[0];
    assert.equal(governance.process_key, 'inventory.instock.cycle');

    const scorecard = artifacts.find(artifact => artifact.artifact_type === 'release_readiness_scorecard');
    assert.equal(scorecard.payload.evaluation.gate, 'review-next-readiness-scorecard');
  } finally {
    core.close();
  }
});

test('drains review-operating cycle into operating review, pilot entry, reliability, runtime, and signoff features', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'review-operating', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_room_operating_session',
      'design_partner_pilot_entry',
      'production_reliability_slice',
      'governed_agent_runtime',
      'commercial_review_refill_signoff'
    ]);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts({ limit: 30 }).artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-235')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-259')));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'live_review_room_agenda'));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'follow_on_drain_goal_criteria'));

    const ops = core.opsOverview();
    assert.ok(ops.summary.review_decision_records >= 5);
    assert.ok(ops.summary.pilot_operation_records >= 2);
    assert.ok(ops.summary.import_review_rows >= 2);
    assert.ok(ops.summary.platform_hardening_records >= 1);
    assert.ok(ops.summary.agent_governance_records >= 2);
    assert.ok(ops.summary.commercial_readiness_records >= 3);
    assert.ok(ops.summary.release_gate_evaluations >= 2);
    assert.ok(ops.summary.hapa_decision_runs >= 1);

    const runtime = ops.agent_governance_records.find(record => record.governance_type === 'governed_execution_runtime');
    assert.equal(runtime.process_key, 'inventory.instock.cycle');

    const signoff = artifacts.find(artifact => artifact.artifact_type === 'release_readiness_signoff');
    assert.equal(signoff.payload.evaluation.gate, 'commercial-review-refill-signoff');
  } finally {
    core.close();
  }
});

test('drains parity docs UI cycle into parity, docs, fixture, UI, and QA artifacts', () => {
  const core = makeCore();
  try {
    const drained = core.runNextCycle({ phase: 'parity-docs-ui', actor: 'test' });
    assert.equal(drained.ok, true);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'surface_parity_audit',
      'documentation_completion',
      'demo_data_expansion',
      'operator_ui_enhancement',
      'review_rehearsal_refill_qa'
    ]);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = core.nextCycleArtifacts({ limit: 30 }).artifacts;
    const tests = core.nextCycleTestRuns().test_runs;
    assert.equal(artifacts.length, 25);
    assert.equal(tests.length, 5);
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-260')));
    assert.ok(artifacts.some(artifact => artifact.evidence.includes('HCAT-284')));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'ui_cli_api_parity_matrix'));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'demo_fixture_taxonomy_validation'));
    assert.ok(artifacts.some(artifact => artifact.artifact_type === 'ops_actions_by_parity_domain'));

    const matrix = artifacts.find(artifact => artifact.artifact_type === 'ui_cli_api_parity_matrix');
    assert.ok(matrix.payload.parity_rows.some(row => row.endpoint === '/v1/fixtures/demo-catalog-100/import'));

    const fixture = artifacts.find(artifact => artifact.artifact_type === 'demo_fixture_taxonomy_validation');
    assert.equal(fixture.payload.records, 100);
    assert.ok(fixture.payload.categories.length >= 10);
    assert.ok(fixture.payload.stock_states.includes('below_reorder'));

    const ops = core.opsOverview();
    assert.ok(ops.summary.skus >= 100);
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
    assert.ok(ops.summary.release_gate_evaluations >= 1);
  } finally {
    core.close();
  }
});

test('operates the lovable agent workspaces through governed shared state', () => {
  const core = makeCore();
  try {
    const seeded = core.seedAgentNativeDemo({ actor: 'lovable-test' });
    assert.equal(seeded.lovable_workspaces.external_writes, 0);

    const contract = core.lovableWorkspacesContract();
    assert.equal(contract.contract, 'hapa.lovable-agent-workspaces.v1');
    assert.equal(contract.safety.authority_bypass, false);

    const map = core.agentIdentityScopeMap();
    assert.equal(map.cards.length, 8);
    assert.ok(map.cards.every(card => Number.isFinite(card.visual.hue) && card.visual.accessible_label));
    assert.ok(map.hierarchy.councils.some(council => council.id === 'council-demo-atlas-portfolio'));
    assert.ok(map.handoffs.some(handoff => handoff.from_shell_id === 'shell-demo-current' && handoff.to_shell_id === 'shell-demo-summit'));

    const room = core.getAgentOperatingRoom('shell-demo-cascadia');
    assert.equal(room.ok, true);
    assert.ok(room.evidence_lanes.facts.length >= 1);
    assert.ok(room.evidence_lanes.recommendations.length >= 1);
    assert.ok(room.evidence_lanes.acknowledged_writes.every(receipt => receipt.external_writes === 0));
    assert.deepEqual(room.controls, ['compare', 'constrain', 'approve', 'pause', 'resume', 'replay', 'clone', 'reassign', 'retire']);

    const comparison = core.controlAgentOperatingRoom('shell-demo-cascadia', { action: 'compare', shell_ids: ['shell-demo-beacon'], actor: 'lovable-test' });
    assert.equal(comparison.comparison.length, 2);
    assert.equal(core.controlAgentOperatingRoom('shell-demo-cascadia', { action: 'pause', actor: 'lovable-test' }).shell.status, 'paused');
    assert.equal(core.controlAgentOperatingRoom('shell-demo-cascadia', { action: 'resume', actor: 'lovable-test' }).shell.status, 'active');
    const clone = core.controlAgentOperatingRoom('shell-demo-cascadia', { action: 'clone', shell: { id: 'shell-test-cascadia-clone', name: 'Cascadia Scenario Twin' }, actor: 'lovable-test' });
    assert.equal(clone.shell.status, 'draft');
    const reassigned = core.controlAgentOperatingRoom('shell-test-cascadia-clone', { action: 'reassign', scope_selectors: { scope_ids: ['scope-demo-northeast'] }, actor: 'lovable-test' });
    assert.ok(reassigned.resolved_scope.scopes.some(scope => scope.id === 'scope-demo-northeast'));

    const empty = core.previewOnboarding({ id: 'onboarding-test-empty', mode: 'empty', business_name: 'Field & Stream Test', actor: 'lovable-test' });
    assert.equal(empty.plan.blueprint.credentials_required, false);
    const committed = core.commitOnboarding(empty.plan.id, { as_of: '2026-07-09T12:00:00.000Z', actor: 'lovable-test' });
    assert.equal(committed.plan.status, 'committed');
    assert.equal(committed.first_daily_brief.title, 'Field & Stream Test first daily brief');
    assert.equal(committed.plan.commit_result.external_writes, 0);
    const imported = core.previewOnboarding({ id: 'onboarding-test-import', mode: 'import_preview', blueprint: { business: { name: 'Import Test' }, scopes: [], agents: [] }, actor: 'lovable-test' });
    assert.ok(imported.plan.warnings.some(warning => warning.code === 'missing_data'));

    const decisionRoom = core.getCouncilDecisionRoom('council-session-demo-atlas-q3-v1').room;
    assert.equal(decisionRoom.comparison.length, 5);
    assert.ok(decisionRoom.durable_record.dissent.length >= 1);
    const branch = core.branchCouncilDecisionScenario(decisionRoom.session.id, { id: 'allocation-test-tight-budget', parent_scenario_id: 'allocation-demo-atlas-q3-base-v1', name: 'Tight budget proof', hard_constraints: { budget: 12000 }, actor: 'lovable-test' });
    assert.equal(branch.scenario.parent_scenario_id, 'allocation-demo-atlas-q3-base-v1');
    assert.ok(branch.diff.summary_delta.selected_spend <= 0);

    const cockpitBefore = core.budgetSpendCockpit();
    assert.ok(cockpitBefore.rows.length >= 8);
    for (const key of ['allocated', 'reserved', 'committed', 'actual', 'released', 'remaining', 'expected_return', 'weighted_risk']) assert.ok(key in cockpitBefore.portfolio);
    const source = core.getAgentBudgetAccount('budget-demo-beacon-inventory_otb').account;
    const target = core.getAgentBudgetAccount('budget-demo-cascadia-inventory_otb').account;
    const transfer = core.previewBudgetReallocation({ id: 'budget-reallocation-test-v1', source_account_id: source.id, target_account_id: target.id, amount: 100, actor: 'lovable-test' });
    assert.equal(transfer.scenario.preview.commit_allowed, true);
    assert.equal(transfer.scenario.preview.authority_changed, false);
    const moved = core.commitBudgetReallocation(transfer.scenario.id, { approved: true, actor: 'lovable-test' });
    assert.equal(moved.scenario.status, 'committed');
    assert.equal(moved.scenario.commit_result.authority_changed, false);
    assert.equal(core.getAgentBudgetAccount(source.id).account.balances.allocated, source.balances.allocated - 100);

    const sandbox = core.branchScenarioSandbox({ id: 'sandbox-test-multi-lever-v1', parent_scenario_id: 'sandbox-demo-northstar-demand-media-v1', name: 'Price and lead-time branch', as_of: '2026-07-09T13:00:00.000Z', levers: { price: 0.04, lead_time: 0.15, promotion: 0.1 }, assumptions: ['Fixture elasticity only.'], actor: 'lovable-test' });
    assert.notEqual(sandbox.comparison.delta.contribution, 0);
    assert.ok(sandbox.scenario.affected_agents.length >= 1);
    const promoted = core.promoteScenarioSandbox(sandbox.scenario.id, { actor: 'lovable-test' });
    assert.equal(promoted.scenario.proposal_set.status, 'draft_pending_authority');
    assert.equal(promoted.scenario.proposal_set.gates.external_write, 'not_permitted');

    const stories = core.businessOutcomeStories();
    assert.ok(stories.stories.length >= 5);
    const completedStory = stories.stories.find(story => story.timeline.some(event => event.stage === 'outcome'));
    assert.equal(completedStory.synthetic_demo, true);
    assert.ok(completedStory.timeline.some(event => event.stage === 'proposal'));
    assert.ok(completedStory.learning.scorecard_changes.length >= 1);
  } finally {
    core.close();
  }
});
