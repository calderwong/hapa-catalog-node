import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../src/server.mjs';
import { readRecordsFromFile } from '../src/catalog-core.mjs';

async function makeServer(overrides = {}) {
  const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-api-'));
  const boardLogPath = join(temp, 'events.ndjson');
  writeFileSync(boardLogPath, [
    JSON.stringify({
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'created-1',
      ts: '2026-06-05T21:00:00.000Z',
      actor: 'Test',
      type: 'task_created',
      task_id: 'HCAT-001',
      links: [],
      payload: {
        taskId: 'HCAT-001',
        title: 'Expose board endpoint',
        description: 'Serve board cards to the frontend.',
        column: 'ready',
        lane: 'API',
        owner: 'Blue',
        priority: 'P0',
        tags: ['board'],
        requirements: ['HAPA-006'],
        acceptance: ['Endpoint returns columns']
      }
    }),
    JSON.stringify({
      project_id: 'hapa-app-hapa-catalog-node',
      id: 'moved-1',
      ts: '2026-06-05T21:01:00.000Z',
      actor: 'Test',
      type: 'task_moved',
      task_id: 'HCAT-001',
      links: [],
      payload: { from: 'ready', to: 'done', reason: 'Verified.', evidence: ['API smoke'] }
    })
  ].join('\n'));
  return startServer({
    root: process.cwd(),
    dataDir: temp,
    artifactDir: join(temp, 'artifacts'),
    token: 'test-token',
    authCredentials: [
      { token: 'test-token', identityId: 'local_operator' },
      { token: 'supplier-token', identityId: 'supplier_demo' }
    ],
    port: 0,
    boardLogPath,
    enableLegacyDrain: true,
    ...overrides
  });
}

function auth(token = 'test-token') {
  return { Authorization: `Bearer ${token}` };
}

function marketHtmlFixture() {
  return `
    <h1>Garmin Approach R10, Portable Golf Launch Monitor</h1>
    <p>ASIN: B095QX1FSR UPC: 075375927016 EAN: 0753759270162 PRODUCT GROUP: Sports CATEGORY: Golf Swing Trainers MANUFACTURER: Garmin MODEL: 010-02356-00</p>
    <script>{"price_amazon":[["2026-01-01T00:00:00.000Z",468.95]],"price_new":[["2026-01-02T00:00:00.000Z",455]],"price_used":[["2026-01-03T00:00:00.000Z",350]]}</script>
  `;
}

function amazonListingFixture() {
  return `
    <link rel="canonical" href="https://www.amazon.com/Garmin-Approach-Portable-Monitor-Indoors/dp/B095QX1FSR">
    <h1 id="pqv-title">Product Summary: Garmin Approach R10, Portable Golf Launch Monitor, Take Your Game Home, Indoors or to The Driving Range, Up to 10 Hours Battery Life - 010-02356-00</h1>
    <p id="pqv-byline">From Garmin</p>
    <p id="pqv-ratings">4.2 out of 5 stars, 1,112 ratings</p>
    <p id="pqv-bought-in-last-month">1K+ bought in past month</p>
    <div><h2 id="pqv-price">Price</h2><p><span>One-time purchase: $399.98</span> 33% Savings</p><p id="pqv-price-list-price">List Price: <span>$599.99</span></p></div>
    <div id="pqv-feature-bullets"><ul><li><span>Track key metrics.</span></li><li><span>Up to 10 hours of battery life.</span></li></ul></div>
    <div id="pqv-description"><div>Approach R10 portable launch monitor.</div></div>
    <div id="pqv-documents"><a href="https://m.media-amazon.com/images/I/B172-Jc1w0L.pdf?ref=dp_product_quick_view">User Manual (PDF)</a></div>
    <img id="landingImage" alt="Garmin Approach R10" src="https://m.media-amazon.com/images/I/61POLvv99xS._AC_SY300_SX300_QL70_ML2_.jpg" data-old-hires="https://m.media-amazon.com/images/I/61POLvv99xS._AC_SL1500_.jpg">
    <script>var data = {'asin':'B095QX1FSR','colorImages':{'initial':[{"hiRes":"https://m.media-amazon.com/images/I/61POLvv99xS._AC_SL1500_.jpg","large":"https://m.media-amazon.com/images/I/31R1XdujCjS._AC_.jpg","main":{"https://m.media-amazon.com/images/I/61POLvv99xS._AC_SX679_.jpg":[679,679]}}]}};</script>
  `;
}

test('serves Hapa health and token-gated API surfaces', async () => {
  const handle = await makeServer();
  try {
    const health = await fetch(`${handle.url}/health`).then(res => res.json());
    assert.equal(health.ok, true);
    assert.equal(health.node_id, 'hapa-catalog-node');

    const denied = await fetch(`${handle.url}/v1/summary`);
    assert.equal(denied.status, 401);

    const capabilities = await fetch(`${handle.url}/capabilities`, { headers: auth() }).then(res => res.json());
    assert.equal(capabilities.ok, true);
    assert.equal(capabilities.parity.api, true);
    assert.equal(capabilities.endpoints.kanban_board, '/v1/kanban-board');
    assert.equal(capabilities.endpoints.market_retrieve, '/v1/market/retrieve');
    assert.equal(capabilities.endpoints.review_evidence_bundles, '/v1/review/evidence-bundles');
    assert.equal(capabilities.endpoints.decision_review_queue, '/v1/decision-review-queue');
    assert.equal(capabilities.endpoints.review_decision_records, '/v1/review/decision-records');
    assert.equal(capabilities.endpoints.agent_governance_records, '/v1/agent-governance/records');
    assert.equal(capabilities.endpoints.demo_catalog_fixture, '/v1/fixtures/demo-catalog-100');
    assert.equal(capabilities.endpoints.demo_catalog_import, '/v1/fixtures/demo-catalog-100/import');
    assert.ok(capabilities.supported_operations.includes('fixture.demo_catalog.read'));
    assert.ok(capabilities.supported_operations.includes('fixture.demo_catalog.import'));
    assert.ok(capabilities.supported_operations.includes('truth.readiness.read'));
    assert.equal(capabilities.supported_operations.some(operation => operation.startsWith('next_cycle.') && operation.endsWith('.run')), false);
    assert.equal(capabilities.evidence_policy.evidence.scaffold.excluded_from_readiness, true);

    const board = await fetch(`${handle.url}/v1/kanban-board`, { headers: auth() }).then(res => res.json());
    assert.equal(board.ok, true);
    assert.equal(board.board.summary.done, 1);

    const analyticsContext = await fetch(`${handle.url}/v1/analytics/context?role=distributor&sku=HCARD-001&currency=USD`, { headers: auth() }).then(res => res.json());
    assert.equal(analyticsContext.contract_id, 'hapa.analytics-context.v1');
    assert.equal(analyticsContext.context.role, 'distributor');
    assert.equal(analyticsContext.context.sku, 'HCARD-001');
    assert.deepEqual(analyticsContext.effects, { permission: 'none', truth: 'none', authority: 'none' });
    const metricCodex = await fetch(`${handle.url}/v1/analytics/metrics?q=revenue`, { headers: auth() }).then(res => res.json());
    assert.equal(metricCodex.contract_id, 'hapa.metric-codex-read-model.v1');
    assert.equal(metricCodex.selected.name, 'Net revenue');
    assert.ok(metricCodex.compatibility.dimensions.some(dimension => dimension.valid));
    assert.ok(metricCodex.compatibility.dimensions.some(dimension => !dimension.valid && dimension.reason));
    assert.equal(metricCodex.registry_mutations, 0);
    const lifecyclePreview = await fetch(`${handle.url}/v1/analytics/metrics/lifecycle-preview?metric_id=${encodeURIComponent(metricCodex.selected.id)}&version=${metricCodex.selected.version}&to_state=deprecated&authorized=true`, { headers: auth() }).then(res => res.json());
    assert.equal(lifecyclePreview.authorized, true);
    assert.deepEqual({ mutations:lifecyclePreview.registry_mutations,writes:lifecyclePreview.external_writes }, { mutations:0,writes:0 });
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves Operator Shell contract scope hierarchy and shell APIs', async () => {
  const handle = await makeServer();
  try {
    const contract = await fetch(`${handle.url}/v1/operator-shells/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(contract.contract, 'hapa.operator-shell.v1');

    const scopeResponse = await fetch(`${handle.url}/v1/business-scopes`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'brand-api-demo',
        dimension: 'brand',
        scope_key: 'api-demo',
        name: 'API Demo Brand',
        effective_from: '2026-01-01T00:00:00.000Z'
      })
    });
    assert.equal(scopeResponse.status, 200);

    const shellResponse = await fetch(`${handle.url}/v1/operator-shells`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'shell-api-demo',
        registry_agent_id: 'agent-api-demo',
        name: 'Brand Keeper',
        archetype: 'brand',
        mission: 'Own the API Demo Brand commercial outcome.',
        autonomy_mode: 'recommend',
        scope_selectors: { scope_ids: ['brand-api-demo'] }
      })
    });
    assert.equal(shellResponse.status, 200);
    const shell = await shellResponse.json();
    assert.equal(shell.shell.registry_agent_id, 'agent-api-demo');
    assert.equal(shell.resolved_scope.intersection_key, 'brand:api-demo');

    const resolved = await fetch(`${handle.url}/v1/operator-shells/shell-api-demo/scope`, { headers: auth() }).then(res => res.json());
    assert.equal(resolved.resolved_scope.scopes[0].id, 'brand-api-demo');
    const list = await fetch(`${handle.url}/v1/operator-shells?archetype=brand`, { headers: auth() }).then(res => res.json());
    assert.equal(list.shells.length, 1);
    const paused = await fetch(`${handle.url}/v1/operator-shells/shell-api-demo/lifecycle`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paused', reason: 'API lifecycle proof' })
    }).then(res => res.json());
    assert.equal(paused.shell.status, 'paused');
    const history = await fetch(`${handle.url}/v1/operator-shells/shell-api-demo/history`, { headers: auth() }).then(res => res.json());
    assert.equal(history.history.length, 2);
    const lattice = await fetch(`${handle.url}/v1/operator-shells/lattice`, { headers: auth() }).then(res => res.json());
    assert.equal(lattice.summary.active_shells, 0);
    const demo = await fetch(`${handle.url}/v1/demo/agent-native/seed`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ include_catalog: false })
    }).then(res => res.json());
    assert.equal(demo.truth_class, 'fixture_proof');
    assert.equal(demo.shells.length, 8);
    assert.equal(demo.commercial.records.length, 9);
    const registryContract = await fetch(`${handle.url}/v1/agent-registry-projections/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(registryContract.contract, 'hapa.registry-business-capability.v1');
    const registryProjection = await fetch(`${handle.url}/v1/agent-registry-projections/agent-demo-cascadia`, { headers: auth() }).then(res => res.json());
    assert.equal(registryProjection.projection.agent_id, 'agent-demo-cascadia');
    assert.equal(registryProjection.projection.shell_refs[0].shell_id, 'shell-demo-cascadia');
    assert.equal(JSON.stringify(registryProjection).includes('memory_refs'), false);
    const registrySearch = await fetch(`${handle.url}/v1/agent-registry-projections?capability=forecast.run`, { headers: auth() }).then(res => res.json());
    assert.ok(registrySearch.projections.length >= 3);
    const registryOffline = await fetch(`${handle.url}/v1/agent-registry-discovery?q=cascadia`, { headers: auth() }).then(res => res.json());
    assert.equal(registryOffline.registry_status, 'offline');
    assert.equal(registryOffline.results[0].agent_id, 'agent-demo-cascadia');
    const commercialContract = await fetch(`${handle.url}/v1/commercial-records/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(commercialContract.contract, 'hapa.commercial-decision.v1');
    const opportunities = await fetch(`${handle.url}/v1/commercial-records?record_type=opportunity`, { headers: auth() }).then(res => res.json());
    assert.equal(opportunities.records.length, 3);
    assert.equal(demo.authority_capital.rules.length, 11);
    assert.equal(demo.authority_capital.accounts.length, 15);
    assert.equal(demo.retail_adapters.profiles.length, 4);
    assert.equal(demo.retail_adapters.external_writes, 0);
    assert.equal(demo.sourcing.event.award.supplier_id, 'supplier-boreal');
    assert.equal(demo.marketplace.rejected_unsigned.error_code, 'package_validation_failed');
    const adapterContract = await fetch(`${handle.url}/v1/retail-adapters/contract`, { headers: auth() }).then(res => res.json());
    assert.deepEqual(adapterContract.families, ['inventory', 'commerce', 'media', 'logistics']);
    const adapterProfiles = await fetch(`${handle.url}/v1/retail-adapters/profiles`, { headers: auth() }).then(res => res.json());
    assert.equal(adapterProfiles.profiles.length, 4);
    const logisticsExceptions = await fetch(`${handle.url}/v1/logistics-exceptions`, { headers: auth() }).then(res => res.json());
    assert.equal(logisticsExceptions.exceptions.length, 5);
    const sourcingEvents = await fetch(`${handle.url}/v1/sourcing/events`, { headers: auth() }).then(res => res.json());
    assert.equal(sourcingEvents.events[0].external_supplier_contacts, 0);
    const marketplaceInstalls = await fetch(`${handle.url}/v1/shell-marketplace/installs?shell_id=shell-demo-cascadia`, { headers: auth() }).then(res => res.json());
    assert.equal(marketplaceInstalls.installs[0].package_version, '1.1.0');
    assert.equal(marketplaceInstalls.installs[0].action_authority, 'none');
    const a2aCardResponse = await fetch(`${handle.url}/v1/a2a/agents/agent-demo-cascadia/agent-card`, { headers: auth() });
    assert.equal(a2aCardResponse.status, 200);
    assert.match(a2aCardResponse.headers.get('content-type'), /application\/a2a\+json/);
    const a2aCard = await a2aCardResponse.json();
    assert.equal(a2aCard.supportedInterfaces[0].protocolVersion, '1.0');
    const a2aTasksResponse = await fetch(`${handle.url}/v1/a2a/tasks`, { headers: { ...auth(), 'A2A-Version': '1.0' } });
    assert.equal(a2aTasksResponse.status, 200);
    const a2aTasks = await a2aTasksResponse.json();
    assert.deepEqual(a2aTasks.tasks.map(task => task.status.state).sort(), ['TASK_STATE_CANCELED', 'TASK_STATE_COMPLETED', 'TASK_STATE_COMPLETED', 'TASK_STATE_FAILED', 'TASK_STATE_WORKING']);
    const completedTask = a2aTasks.tasks.find(task => task.status.state === 'TASK_STATE_COMPLETED' && task.delegation.targetAgentId === 'agent-demo-cascadia');
    const a2aTask = await fetch(`${handle.url}/v1/a2a/tasks/${completedTask.id}`, { headers: { ...auth(), 'A2A-Version': '1.0' } }).then(res => res.json());
    assert.equal(a2aTask.artifacts[0].metadata.provenance.targetAgentId, 'agent-demo-cascadia');
    const a2aUpdates = await fetch(`${handle.url}/v1/a2a/tasks/${completedTask.id}/updates?afterSequence=1`, { headers: { ...auth(), 'A2A-Version': '1.0' } }).then(res => res.json());
    assert.ok(a2aUpdates.updates.some(update => update.metadata.eventType === 'TaskArtifactUpdateEvent'));
    const unsupportedA2A = await fetch(`${handle.url}/v1/a2a/tasks`, { headers: { ...auth(), 'A2A-Version': '9.9' } });
    assert.equal(unsupportedA2A.status, 400);
    assert.equal((await unsupportedA2A.json()).error.code, 'VersionNotSupportedError');
    const federationContract = await fetch(`${handle.url}/v1/federation/contract`, { headers: auth() }).then(res => res.json());
    assert.deepEqual(federationContract.tenant_boundaries, ['identity', 'memory', 'signals', 'budgets', 'proposals', 'actions', 'outcomes']);
    const federationTenants = await fetch(`${handle.url}/v1/federation/tenants`, { headers: auth() }).then(res => res.json());
    assert.equal(federationTenants.tenants.length, 4);
    const federationArtifacts = await fetch(`${handle.url}/v1/federation/artifacts`, { headers: auth() }).then(res => res.json());
    assert.equal(federationArtifacts.artifacts.length, 4);
    assert.ok(federationArtifacts.artifacts.every(artifact => artifact.signature.verified && artifact.provenance.agreementId));
    const federationBudgets = await fetch(`${handle.url}/v1/federation/budgets`, { headers: auth() }).then(res => res.json());
    assert.equal(federationBudgets.budgets[0].remaining, 12000);
    const federationActions = await fetch(`${handle.url}/v1/federation/actions`, { headers: auth() }).then(res => res.json());
    assert.equal(federationActions.actions[0].reconciliation.variance, 0);
    assert.equal(federationActions.actions[0].external_writes, 0);
    const economicsContract = await fetch(`${handle.url}/v1/agent-economics/contract`, { headers: auth() }).then(res => res.json());
    assert.deepEqual(economicsContract.cost_types, ['compute', 'model', 'data', 'tool', 'adapter', 'human_review']);
    const economicCosts = await fetch(`${handle.url}/v1/agent-economics/costs`, { headers: auth() }).then(res => res.json());
    assert.equal(economicCosts.costs.length, 8);
    const economicScorecards = await fetch(`${handle.url}/v1/agent-economics/scorecards`, { headers: auth() }).then(res => res.json());
    assert.equal(economicScorecards.scorecards.length, 2);
    assert.ok(economicScorecards.scorecards.some(card => card.flags.some(flag => flag.code === 'uneconomic')));
    const retirements = await fetch(`${handle.url}/v1/agent-economics/retirements`, { headers: auth() }).then(res => res.json());
    assert.equal(retirements.retirements[0].status, 'completed');
    assert.equal(retirements.retirements[0].memory_transfer.raw_memory_transferred, false);
    assert.equal(retirements.retirements[0].budget_release.total_uncommitted_released, 55000);
    const authorityContract = await fetch(`${handle.url}/v1/agent-authority/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(authorityContract.contract, 'hapa.agent-authority-capital.v1');
    const apiRule = await fetch(`${handle.url}/v1/agent-authority/rules`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ shell_id: 'shell-api-demo', action_type: 'catalog.publish', mode: 'execute_bounded', scope_keys: ['brand:api-demo'], thresholds: { max_amount: 100, max_units: 10 } })
    }).then(res => res.json());
    assert.equal(apiRule.rule.mode, 'execute_bounded');
    const apiBudget = await fetch(`${handle.url}/v1/agent-budgets`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'budget-api-demo', shell_id: 'shell-api-demo', budget_type: 'content', currency: 'USD', period_start: '2026-07-01T00:00:00.000Z', period_end: '2026-10-01T00:00:00.000Z', allocated_amount: 100 })
    }).then(res => res.json());
    assert.equal(apiBudget.account.balances.remaining, 100);
    const apiReservation = await fetch(`${handle.url}/v1/agent-budgets/transactions`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ account_id: 'budget-api-demo', entry_type: 'reservation', amount: 60, idempotency_key: 'api-reservation-1' })
    }).then(res => res.json());
    assert.equal(apiReservation.account.balances.remaining, 40);
    const apiEvaluation = await fetch(`${handle.url}/v1/agent-authority/evaluate`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ shell_id: 'shell-api-demo', action_type: 'catalog.publish', scope_key: 'brand:api-demo', amount: 50, units: 12, account_id: 'budget-api-demo' })
    }).then(res => res.json());
    assert.equal(apiEvaluation.disposition, 'review_required');
    assert.equal(apiEvaluation.project_blocker, false);
    assert.ok(apiEvaluation.violations.some(violation => violation.code === 'volume_threshold'));
    assert.equal(demo.signals.definitions.length, 5);
    assert.equal(demo.signals.subscriptions.length, 8);
    const signalContract = await fetch(`${handle.url}/v1/signals/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(signalContract.contract, 'hapa.signal-registry.v1');
    const demoDeliveries = await fetch(`${handle.url}/v1/signal-deliveries?shell_id=shell-demo-cascadia`, { headers: auth() }).then(res => res.json());
    assert.equal(demoDeliveries.deliveries.length, 2);
    assert.equal(demoDeliveries.deliveries.every(delivery => delivery.truth_class === 'fixture_proof'), true);
    assert.equal(demoDeliveries.deliveries.every(delivery => delivery.production_credit === false), true);
    const apiSignal = await fetch(`${handle.url}/v1/signals`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'signal-api-demo', name: 'API signal', signal_type: 'market', provider: 'API Provider', entitlement: { license: 'test' }, grain: { time: 'day', dimensions: ['brand'] }, coverage: { scope_keys: ['brand:api-demo'] }, freshness_sla_seconds: 3600, quality: { score: 0.95 }, cost: { currency: 'USD', amount: 1 }, truth_class: 'live_integration', source: { acknowledgement: 'api-ack' } })
    }).then(res => res.json());
    assert.equal(apiSignal.signal.provider, 'API Provider');
    const apiObservation = await fetch(`${handle.url}/v1/signal-observations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ signal_id: 'signal-api-demo', scope_key: 'brand:api-demo', value: { index: 1.2 }, quality: { score: 0.95 }, lineage: { source_event_id: 'api-event' }, idempotency_key: 'api-observation-1' })
    }).then(res => res.json());
    assert.equal(apiObservation.created, true);
    const apiSubscription = await fetch(`${handle.url}/v1/signal-subscriptions`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ shell_id: 'shell-api-demo', signal_id: 'signal-api-demo', scope_filters: { include_scope_keys: ['brand:api-demo'] }, min_quality_score: 0.9, max_age_seconds: 3600 })
    }).then(res => res.json());
    assert.equal(apiSubscription.subscription.shell_id, 'shell-api-demo');
    const apiDelivery = await fetch(`${handle.url}/v1/signal-deliveries?shell_id=shell-api-demo`, { headers: auth() }).then(res => res.json());
    assert.equal(apiDelivery.deliveries.length, 1);
    assert.equal(apiDelivery.deliveries[0].warning_count, 0);
    assert.equal(demo.autonomy.programs.length, 2);
    assert.equal(demo.autonomy.runs.length, 2);
    const autonomyContract = await fetch(`${handle.url}/v1/autonomy/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(autonomyContract.contract, 'hapa.staged-autonomy.v1');
    const apiProgram = await fetch(`${handle.url}/v1/autonomy/programs`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'autonomy-api-demo', shell_id: 'shell-api-demo', action_type: 'catalog.publish', scope_keys: ['brand:api-demo'], thresholds: { max_units: 10 }, evidence_gate: { recommend: { min_replays: 1, min_policy_pass_rate: 1, min_direction_accuracy: 1, allowed_truth_classes: ['fixture_proof'] } } })
    }).then(res => res.json());
    assert.equal(apiProgram.program.stage, 'shadow');
    const apiReplay = await fetch(`${handle.url}/v1/autonomy/replays`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ program_id: 'autonomy-api-demo', as_of: '2026-06-01T00:00:00.000Z', snapshot: { page_count: 6 }, recommendation: { publish: 4 }, expected_value: { amount: 100 }, policy_checks: [{ key: 'claims', passed: true }], actual_outcome: { amount: 90 }, counterfactual_limitations: ['Concurrent media'], truth_class: 'fixture_proof', idempotency_key: 'autonomy-api-replay-1' })
    }).then(res => res.json());
    assert.equal(apiReplay.run.external_writes, 0);
    const apiPromotion = await fetch(`${handle.url}/v1/autonomy/programs/autonomy-api-demo/stage`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'recommend', reason: 'API fixture replay proves recommendation shape' })
    }).then(res => res.json());
    assert.equal(apiPromotion.program.stage, 'recommend');
    assert.equal(demo.market_intelligence.facts.length, 16);
    assert.equal(demo.market_intelligence.briefings.length, 2);
    const intelligenceContract = await fetch(`${handle.url}/v1/market-intelligence/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(intelligenceContract.contract, 'hapa.market-intelligence.v1');
    const apiFact = await fetch(`${handle.url}/v1/market-facts`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'market-fact-api-demo', shell_id: 'shell-api-demo', geography_scope_key: 'geography:api-west', fact_type: 'velocity', subject_key: 'api-brand', value: 1.2, unit: 'index', source_provider: 'API Provider', source_signal_id: 'signal-api-demo', observed_at: '2026-07-01T00:00:00.000Z', coverage: { geography: 'api-west' }, confidence: 0.9, entitlement: { license: 'test', usage_boundary: 'API test' }, truth_class: 'live_integration', provenance: { source_event_id: 'api-market-event' }, idempotency_key: 'market-fact-api-1' })
    }).then(res => res.json());
    assert.equal(apiFact.fact.source_provider, 'API Provider');
    const apiThesis = await fetch(`${handle.url}/v1/market-theses`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'market-thesis-api-demo-v1', shell_id: 'shell-api-demo', geography_scope_key: 'geography:api-west', status: 'active', title: 'API market thesis', thesis: { summary: 'API velocity is rising.' }, evidence_fact_ids: ['market-fact-api-demo'], assumptions: ['Fixture geography'], author_agent_id: 'agent-api-demo', source: { truth_class: 'human_review' } })
    }).then(res => res.json());
    assert.equal(apiThesis.thesis.version, 1);
    const apiBriefing = await fetch(`${handle.url}/v1/market-briefings?shell_id=shell-api-demo`, { headers: auth() }).then(res => res.json());
    assert.equal(apiBriefing.briefings[0].latest_thesis.id, 'market-thesis-api-demo-v1');
    assert.equal(apiBriefing.briefings[0].facts.length, 1);
    assert.equal(demo.shell_forecasting.runs.length, 3);
    assert.equal(demo.shell_forecasting.production_accuracy_credit, false);
    const forecastContract = await fetch(`${handle.url}/v1/shell-forecasts/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(forecastContract.contract, 'hapa.shell-forecast-opportunity.v1');
    const apiForecast = await fetch(`${handle.url}/v1/shell-forecasts`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'shell-forecast-api-demo-v1', shell_id: 'shell-api-demo', truth_class: 'live_integration',
        baseline_units: 10, growth_rate: 0.05, volatility: 0.2, period_count: 4,
        on_hand: 18, on_order: 4, unit_cost: 12, price: 30, actual_share: 0.08, target_share: 0.1, market_size: 100000,
        methodology: { key: 'api-driver-test', version: '1.0.0' }, assumptions: ['API test input'],
        drivers: [{ key: 'api_signal', impact_rate: 0.1, evidence_ref: 'signal-api-demo' }], source: { acknowledgement: 'api-ack' }
      })
    }).then(res => res.json());
    assert.equal(apiForecast.run.scope_key, 'brand:api-demo');
    assert.equal(apiForecast.run.truth_class, 'live_integration');
    assert.ok(apiForecast.opportunities.length >= 1);
    const apiForecastDetail = await fetch(`${handle.url}/v1/shell-forecasts/shell-forecast-api-demo-v1`, { headers: auth() }).then(res => res.json());
    assert.equal(apiForecastDetail.run.drivers[0].key, 'api_signal');
    const apiBacktest = await fetch(`${handle.url}/v1/shell-forecast-backtests`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ forecast_run_id: 'shell-forecast-api-demo-v1', as_of: '2026-08-01T00:00:00.000Z', actual: { series: [11, 12, 13, 14] }, limitations: ['API test fixture'], truth_class: 'fixture_proof' })
    }).then(res => res.json());
    assert.equal(apiBacktest.production_accuracy_credit, false);
    assert.ok(apiBacktest.backtest.metrics.mae >= 0);
    const shellOpportunities = await fetch(`${handle.url}/v1/shell-opportunities?shell_id=shell-api-demo`, { headers: auth() }).then(res => res.json());
    assert.ok(shellOpportunities.opportunities.length >= 1);
    assert.equal(demo.governed_actions.runs.length, 6);
    const actionSdk = await fetch(`${handle.url}/v1/action-contracts/sdk`, { headers: auth() }).then(res => res.json());
    assert.equal(actionSdk.contract, 'hapa.action-contract-sdk.v1');
    assert.equal(actionSdk.external_writes_in_reference_sandbox, 0);
    const actionContract = await fetch(`${handle.url}/v1/action-contracts`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'action-contract-api-demo', version: 1, action_type: 'catalog.publish', provider_family: 'commerce', input_schema: { type: 'object', required: ['sku'] }, output_schema: { type: 'object' }, permissions: { required_scopes: ['catalog:write'] }, risk: { level: 'low' }, idempotency: { required: true }, timeout_ms: 5000, preconditions: [{ key: 'sku', path: 'sku', operator: 'exists' }], reversible: true, rollback: { action: 'catalog.unpublish' }, source: { truth_class: 'live_integration' } })
    }).then(res => res.json());
    assert.equal(actionContract.contract.provider_family, 'commerce');
    const actionRun = await fetch(`${handle.url}/v1/action-runs`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'action-run-api-demo', contract_id: 'action-contract-api-demo', shell_id: 'shell-api-demo', scope_key: 'brand:api-demo', mode: 'reference_execute', idempotency_key: 'api-action-1', credential_ref: 'provider-config:commerce-demo', input: { sku: 'API-DEMO' }, permission_context: { scopes: ['catalog:write'] }, reference_scenario: 'partial', provider_identity: 'commerce-demo', provider_reference: 'commerce:publish:1' })
    }).then(res => res.json());
    assert.equal(actionRun.run.status, 'partial');
    assert.equal(actionRun.run.external_writes, 0);
    const duplicateActionRun = await fetch(`${handle.url}/v1/action-runs`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ contract_id: 'action-contract-api-demo', shell_id: 'shell-api-demo', scope_key: 'brand:api-demo', mode: 'reference_execute', idempotency_key: 'api-action-1', input: { sku: 'API-DEMO' }, permission_context: { scopes: ['catalog:write'] } })
    }).then(res => res.json());
    assert.equal(duplicateActionRun.duplicate, true);
    const actionRollback = await fetch(`${handle.url}/v1/action-runs/action-run-api-demo/rollback`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'API rollback proof' })
    }).then(res => res.json());
    assert.equal(actionRollback.run.status, 'rolled_back');
    const actionReceipts = await fetch(`${handle.url}/v1/action-receipts?run_id=action-run-api-demo`, { headers: auth() }).then(res => res.json());
    assert.equal(actionReceipts.receipts.length, 2);
    assert.equal(demo.inventory_purchasing.plans.length, 2);
    const planContract = await fetch(`${handle.url}/v1/inventory-purchase-plans/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(planContract.contract, 'hapa.inventory-purchasing-plan.v1');
    const apiPlan = await fetch(`${handle.url}/v1/inventory-purchase-plans`, {
      method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'inventory-plan-api-demo-v1', forecast_run_id: 'shell-forecast-api-demo-v1', budget_account_id: 'budget-api-demo', reserve_budget: true, constraints: { target_service_level: 0.95, margin_rate: 0.6, carrying_cost_rate: 0.2, lead_time_days: 21, moq: 6, case_pack: 6, shelf_life_days: 365, supplier_risk: 0.2, available_transfer_units: 5, transfer_cost_per_unit: 2, unit_cost: 1, price: 30 }, assumptions: ['API plan fixture'], truth_class: 'fixture_proof' })
    }).then(res => res.json());
    assert.equal(apiPlan.plan.reservation.reserved, true);
    assert.equal(apiPlan.plan.reservation.external_writes, 0);
    assert.equal(apiPlan.plan.options.length, 4);
    const planDetail = await fetch(`${handle.url}/v1/inventory-purchase-plans/inventory-plan-api-demo-v1`, { headers: auth() }).then(res => res.json());
    assert.equal(planDetail.plan.lineage.forecast_run_id, 'shell-forecast-api-demo-v1');
    assert.equal(demo.proposal_packs.packs.length, 5);
    const proposalPackContract = await fetch(`${handle.url}/v1/commercial-proposal-packs/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(proposalPackContract.contract, 'hapa.commercial-proposal-pack.v1');
    const proposalPacks = await fetch(`${handle.url}/v1/commercial-proposal-packs?proposal_type=media`, { headers: auth() }).then(res => res.json());
    assert.equal(proposalPacks.packs.length, 1);
    assert.equal(proposalPacks.packs[0].budget.external_writes, 0);
    assert.equal(demo.councils.sessions.length, 1);
    const councilContract = await fetch(`${handle.url}/v1/agent-councils/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(councilContract.contract, 'hapa.agent-council.v1');
    const councilSessions = await fetch(`${handle.url}/v1/agent-council-sessions?council_id=council-demo-atlas-portfolio`, { headers: auth() }).then(res => res.json());
    assert.equal(councilSessions.sessions[0].child_proposals.length, 5);
    assert.equal(councilSessions.sessions[0].conflicts.length, 5);
    assert.equal(demo.capital_allocation.scenarios.length, 2);
    const allocationContract = await fetch(`${handle.url}/v1/capital-allocation/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(allocationContract.contract, 'hapa.capital-allocation-scenario.v1');
    const allocationScenarios = await fetch(`${handle.url}/v1/capital-allocation/scenarios?council_session_id=council-session-demo-atlas-q3-v1`, { headers: auth() }).then(res => res.json());
    assert.equal(allocationScenarios.scenarios.length, 2);
    assert.ok(allocationScenarios.scenarios.every(scenario => scenario.summary.unused_budget >= 0));
    assert.equal(demo.outcomes_scorecards.outcomes.length, 2);
    const outcomeContract = await fetch(`${handle.url}/v1/outcomes/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(outcomeContract.contract, 'hapa.outcome-scorecard-autonomy.v1');
    const scorecards = await fetch(`${handle.url}/v1/agent-scorecards?shell_id=shell-demo-cascadia`, { headers: auth() }).then(res => res.json());
    assert.equal(scorecards.scorecards.length, 1);
    assert.ok(scorecards.scorecards[0].metrics.net_value > 0);
    const autonomyEvaluations = await fetch(`${handle.url}/v1/earned-autonomy/evaluations?program_id=autonomy-demo-cascadia-transfer`, { headers: auth() }).then(res => res.json());
    assert.equal(autonomyEvaluations.evaluations[0].decision.project_blocker, false);
    assert.equal(demo.daily_briefs.briefs.length, 4);
    const briefContract = await fetch(`${handle.url}/v1/agent-daily-briefs/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(briefContract.contract, 'hapa.agent-daily-brief.v1');
    const atlasBriefs = await fetch(`${handle.url}/v1/agent-daily-briefs?shell_id=shell-demo-atlas`, { headers: auth() }).then(res => res.json());
    assert.equal(atlasBriefs.briefs[0].child_summary.dissent.length, 1);
    assert.equal(atlasBriefs.briefs[0].child_summary.child_records_preserved, true);
    const evidenceExplain = await fetch(`${handle.url}/v1/evidence/explain?entity_type=outcome&id=outcome-demo-transfer-success-v1`, { headers: auth() }).then(res => res.json());
    assert.equal(evidenceExplain.claim_class, 'measured_outcome');
    assert.equal(evidenceExplain.truth_class, 'fixture_proof');
    assert.equal(evidenceExplain.redaction.secrets, 'removed');
    assert.equal(demo.action_inbox.items.length, 3);
    const inboxContract = await fetch(`${handle.url}/v1/action-inbox/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(inboxContract.contract, 'hapa.action-inbox.v1');
    const inboxItems = await fetch(`${handle.url}/v1/action-inbox?urgency=critical&status=undone`, { headers: auth() }).then(res => res.json());
    assert.equal(inboxItems.items.length, 1);
    const batchPreview = await fetch(`${handle.url}/v1/action-inbox/batch-preview`, { method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ item_ids: demo.action_inbox.items.map(item => item.id) }) }).then(res => res.json());
    assert.equal(batchPreview.combined_spend, 42204);
    assert.equal(batchPreview.conflicts.length, 2);
    assert.equal(demo.notifications.digests.length, 4);
    const notificationContract = await fetch(`${handle.url}/v1/notifications/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(notificationContract.contract, 'hapa.agent-notification-ritual.v1');
    const suppressedDigests = await fetch(`${handle.url}/v1/agent-digests?status=suppressed`, { headers: auth() }).then(res => res.json());
    assert.equal(suppressedDigests.digests.length, 1);
    const goldenPath = await fetch(`${handle.url}/v1/demo/agent-native/golden-path`, { headers: auth() }).then(res => res.json());
    assert.equal(goldenPath.steps.length, 10);
    assert.equal(goldenPath.external_writes, 0);
    assert.equal(goldenPath.truth_class, 'fixture_proof');
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('bootstraps a short-lived same-origin loopback session without exposing bearer credentials', async () => {
  const handle = await makeServer();
  try {
    const headers = {
      Origin: handle.url,
      'Sec-Fetch-Site': 'same-origin',
      'X-Hapa-Bootstrap': 'first-party-ui-v1'
    };
    const response = await fetch(`${handle.url}/auth/bootstrap`, { method: 'POST', headers });
    assert.equal(response.status, 200);
    const cookie = response.headers.get('set-cookie') || '';
    const payload = await response.json();
    assert.equal(payload.ok, true);
    assert.equal(payload.identity, 'local_operator');
    assert.equal(payload.auth_method, 'same_origin_session');
    assert.equal(payload.session_scoped, true);
    assert.match(cookie, /^hapa_catalog_session=/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.match(cookie, /Max-Age=1800/i);
    assert.equal(`${JSON.stringify(payload)}${cookie}`.includes('test-token'), false);

    const cookiePair = cookie.split(';')[0];
    const session = await fetch(`${handle.url}/auth/session`, { headers: { Cookie: cookiePair } }).then(result => result.json());
    assert.equal(session.identity, 'local_operator');
    assert.equal(session.auth_method, 'same_origin_session');
    const summary = await fetch(`${handle.url}/v1/summary`, { headers: { Cookie: cookiePair } });
    assert.equal(summary.status, 200);

    await new Promise(resolve => setTimeout(resolve, 5));
    const renewedResponse = await fetch(`${handle.url}/auth/bootstrap`, { method: 'POST', headers: { ...headers, Cookie: cookiePair } });
    const renewedCookie = renewedResponse.headers.get('set-cookie') || '';
    const renewed = await renewedResponse.json();
    assert.equal(renewedResponse.status, 200);
    assert.equal(renewedCookie.split(';')[0], cookiePair);
    assert.ok(new Date(renewed.expires_at).getTime() > new Date(payload.expires_at).getTime());

    const deniedOrigin = await fetch(`${handle.url}/auth/bootstrap`, {
      method: 'POST',
      headers: { ...headers, Origin: 'http://example.test' }
    });
    assert.equal(deniedOrigin.status, 403);

    await fetch(`${handle.url}/auth/session`, { method: 'DELETE', headers: { Cookie: cookiePair } });
    const signedOut = await fetch(`${handle.url}/v1/summary`, { headers: { Cookie: cookiePair } });
    assert.equal(signedOut.status, 401);
    const replacementResponse = await fetch(`${handle.url}/auth/bootstrap`, { method: 'POST', headers: { ...headers, Cookie: cookiePair } });
    const replacementCookie = (replacementResponse.headers.get('set-cookie') || '').split(';')[0];
    assert.equal(replacementResponse.status, 200);
    assert.notEqual(replacementCookie, cookiePair);
    assert.equal((await fetch(`${handle.url}/v1/summary`, { headers: { Cookie: replacementCookie } })).status, 200);
  } finally {
    handle.server.closeAllConnections?.();
    handle.server.close();
    handle.core.close();
  }

  const exposed = await makeServer({ host: '0.0.0.0' });
  try {
    const response = await fetch(`${exposed.url}/auth/bootstrap`, {
      method: 'POST',
      headers: {
        Origin: exposed.url,
        'Sec-Fetch-Site': 'same-origin',
        'X-Hapa-Bootstrap': 'first-party-ui-v1'
      }
    });
    assert.equal(response.status, 403);
  } finally {
    exposed.server.closeAllConnections?.();
    exposed.server.close();
    exposed.core.close();
  }
});

test('returns conflict without writes when the synthetic roadmap generator is frozen', async () => {
  const handle = await makeServer({ enableLegacyDrain: false });
  try {
    const before = await fetch(`${handle.url}/v1/summary`, { headers: auth() }).then(response => response.json());
    const response = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'all', actor: 'api-test' })
    });
    assert.equal(response.status, 409);
    const payload = await response.json();
    assert.equal(payload.error_code, 'synthetic_roadmap_frozen');
    const after = await fetch(`${handle.url}/v1/summary`, { headers: auth() }).then(result => result.json());
    assert.equal(after.summary.next_cycle_artifacts, before.summary.next_cycle_artifacts);
    assert.equal(after.summary.next_cycle_test_runs, before.summary.next_cycle_test_runs);
    assert.equal(after.readiness.synthetic_roadmap.frozen, true);
  } finally {
    handle.server.closeAllConnections?.();
    handle.server.close();
    handle.core.close();
  }
});

test('confines public static assets to the canonical web directory', async () => {
  const handle = await makeServer();
  try {
    const app = await fetch(`${handle.url}/web/app.js`);
    assert.equal(app.status, 200);
    assert.match(app.headers.get('content-type') || '', /javascript/);

    for (const path of [
      '/web/%2e%2e%2f.node_token',
      '/web/%2e%2e%2fdata%2fhapa-catalog.db',
      '/web/%2e%2e%2fsrc%2fserver.mjs',
      '/web/%252e%252e%252f.node_token'
    ]) {
      const response = await fetch(`${handle.url}${path}`);
      assert.equal(response.status, 404, `Traversal path must be rejected: ${path}`);
      const payload = await response.json();
      assert.equal(payload.error_code, 'file_not_found');
      assert.equal(payload.message, 'Static asset not found.');
      assert.equal(JSON.stringify(payload).includes(process.cwd()), false);
    }
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('binds authorization and audit actor to the bearer credential identity', async () => {
  const handle = await makeServer();
  try {
    const records = readRecordsFromFile('data/fixtures/sample_catalog.csv');
    const spoofHeaders = {
      ...auth('supplier-token'),
      'Content-Type': 'application/json',
      'x-hapa-identity': 'local_operator'
    };
    const denied = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: spoofHeaders,
      body: JSON.stringify({ identity: 'local_operator', actor: 'local_operator', source: 'spoof-attempt', records })
    });
    assert.equal(denied.status, 403);
    const denial = await denied.json();
    assert.equal(denial.identity, 'supplier_demo');
    assert.equal(denial.scope, 'catalog:write');

    const supplierDraft = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: spoofHeaders,
      body: JSON.stringify({ identity: 'local_operator', actor: 'local_operator', source: 'supplier-draft', dry_run: true, records })
    }).then(response => response.json());
    assert.equal(supplierDraft.ok, true);
    assert.equal(supplierDraft.totals.dry_run, true);

    const operatorCommit = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: {
        ...auth('test-token'),
        'Content-Type': 'application/json',
        'x-hapa-identity': 'supplier_demo'
      },
      body: JSON.stringify({ identity: 'supplier_demo', actor: 'supplier_demo', source: 'operator-commit', records })
    }).then(response => response.json());
    assert.equal(operatorCommit.ok, true);

    const audit = await fetch(`${handle.url}/v1/audit-events?limit=100`, { headers: auth() }).then(response => response.json());
    const deniedAudit = audit.audit_events.find(event => event.action === 'auth.denied');
    const supplierAudit = audit.audit_events.find(event => event.action === 'catalog.import.dry_run');
    const operatorAudit = audit.audit_events.find(event => event.action === 'catalog.import.commit');
    assert.equal(deniedAudit.actor, 'supplier_demo');
    assert.equal(deniedAudit.payload.asserted_identity, 'local_operator');
    assert.equal(supplierAudit.actor, 'supplier_demo');
    assert.equal(operatorAudit.actor, 'local_operator');
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('imports records over API and returns browse, inventory, forecast, and audit data', async () => {
  const handle = await makeServer();
  try {
    const records = readRecordsFromFile('data/fixtures/sample_catalog.csv');
    const imported = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'api-test', actor: 'api-test', records })
    }).then(res => res.json());
    assert.equal(imported.ok, true);
    assert.equal(imported.totals.valid, 3);

    const items = await fetch(`${handle.url}/v1/items?q=Alpha`, { headers: auth() }).then(res => res.json());
    assert.equal(items.items.length, 2);

    const inventory = await fetch(`${handle.url}/v1/inventory/positions?sku=ALPHA-RING-9`, { headers: auth() }).then(res => res.json());
    assert.equal(inventory.positions[0].available, 37);

    const forecast = await fetch(`${handle.url}/v1/forecasts/runs`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'ALPHA-RING-9', location: 'main-bin', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(forecast.ok, true);
    assert.equal(forecast.run.explanation.top_drivers.length, 5);

    const audit = await fetch(`${handle.url}/v1/audit-events`, { headers: auth() }).then(res => res.json());
    assert.ok(audit.audit_events.length >= 2);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves and imports the 100 SKU demo catalog fixture over API', async () => {
  const handle = await makeServer();
  try {
    const fixture = await fetch(`${handle.url}/v1/fixtures/demo-catalog-100`, { headers: auth() }).then(res => res.json());
    assert.equal(fixture.ok, true);
    assert.equal(fixture.count, 100);
    assert.equal(fixture.records[0].sku, 'DEMO-WEAR-001');

    const imported = await fetch(`${handle.url}/v1/fixtures/demo-catalog-100/import`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'api-test', limit: 100 })
    }).then(res => res.json());
    assert.equal(imported.ok, true);
    assert.equal(imported.totals.valid, 100);
    assert.equal(imported.fixture.count, 100);

    const items = await fetch(`${handle.url}/v1/items?limit=150`, { headers: auth() }).then(res => res.json());
    assert.equal(items.items.length, 100);
    assert.ok(items.items.some(item => item.sku === 'DEMO-WEAR-001'));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves forecast dashboard override supply and experimentation APIs', async () => {
  const handle = await makeServer();
  try {
    const imported = await fetch(`${handle.url}/v1/fixtures/demo-catalog-100/import`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'api-test', limit: 100 })
    }).then(res => res.json());
    assert.equal(imported.ok, true);

    const dashboard = await fetch(`${handle.url}/v1/forecasts/dashboard?granularity=category&increment=weeks&sort_by=supply_time_units`, { headers: auth() }).then(res => res.json());
    assert.equal(dashboard.ok, true);
    assert.equal(dashboard.table.buckets.length, 12);
    assert.ok(dashboard.table.rows.length >= 8);
    assert.ok(dashboard.purchase_orders.length >= 40);

    const row = dashboard.table.rows[0];
    const bucket = row.buckets.find(item => item.kind === 'forecast');
    const override = await fetch(`${handle.url}/v1/forecasts/overrides`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scope_level: row.level,
        scope_key: row.key,
        bucket_start: bucket.bucket_start,
        bucket_end: bucket.bucket_end,
        field: 'projected_units',
        value: 88,
        reason_code: 'api_override',
        rationale: 'API override test rationale.',
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(override.ok, true);
    assert.equal(override.override.effective_value, 88);

    const adjusted = await fetch(`${handle.url}/v1/forecasts/dashboard?granularity=${row.level}&increment=weeks`, { headers: auth() }).then(res => res.json());
    const adjustedBucket = adjusted.table.rows.find(item => item.key === row.key).buckets.find(item => item.bucket_start === bucket.bucket_start);
    assert.equal(adjustedBucket.effective.projected_units, 88);

    const assumptions = await fetch(`${handle.url}/v1/forecasts/assumption-sets`, { headers: auth() }).then(res => res.json());
    assert.ok(assumptions.assumption_sets.some(set => set.id === 'assume-base-case'));

    const savedAssumption = await fetch(`${handle.url}/v1/forecasts/assumption-sets`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'assume-api-test', name: 'API Test', assumptions: { promotion_uplift: 0.11 }, actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(savedAssumption.assumption_set.id, 'assume-api-test');

    const purchaseOrder = await fetch(`${handle.url}/v1/forecasts/purchase-orders`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'DEMO-WEAR-001', units: 55, expected_delivery_date: '2026-06-28T00:00:00.000Z', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(purchaseOrder.ok, true);
    assert.equal(purchaseOrder.purchase_order.units, 55);

    const experiment = await fetch(`${handle.url}/v1/forecasts/experiments/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'DEMO-WEAR-001', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(experiment.ok, true);
    assert.equal(experiment.runs.length, 4);

    const comparison = await fetch(`${handle.url}/v1/forecasts/experiments/compare`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ run_ids: experiment.runs.slice(0, 2).map(run => run.id), actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(comparison.ok, true);
    assert.equal(comparison.rows.length, 2);

    const plan = await fetch(`${handle.url}/v1/forecasts/plan-of-record`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ run_id: experiment.runs[0].id, rationale: 'API plan promotion.', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(plan.ok, true);
    assert.equal(plan.plan_record.status, 'active');

    const payload = await fetch(`${handle.url}/v1/forecasts/subscriber-payload?sku=DEMO-WEAR-001`, { headers: auth() }).then(res => res.json());
    assert.equal(payload.ok, true);
    assert.equal(payload.payload.contract, 'forecast-effective-supply-subscriber-v1');
    assert.ok(payload.payload.plan_records.length >= 1);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves post-MVP operations scaffolds over API', async () => {
  const handle = await makeServer();
  try {
    const records = readRecordsFromFile('data/fixtures/sample_catalog.csv');
    await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'ops-api-test', actor: 'api-test', records })
    }).then(res => res.json());

    const migration = await fetch(`${handle.url}/v1/schema/migrations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 'test-ops-v1', name: 'Ops API test', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(migration.ok, true);

    const review = await fetch(`${handle.url}/v1/import-review`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'ops-review', actor: 'api-test', records: [{ sku: 'OPS-API-1', name: 'Ops API Item', gtin: '7000000000001' }] })
    }).then(res => res.json());
    assert.equal(review.rows.length, 1);

    const connector = await fetch(`${handle.url}/v1/connectors/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ connector_id: 'connector-erp-plm', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(connector.ok, true);

    const session = await fetch(`${handle.url}/v1/identity-sessions`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity_id: 'local_operator', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(session.ok, true);

    const rotated = await fetch(`${handle.url}/v1/identity-sessions/rotate`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: session.session.id, actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(rotated.session.status, 'active');

    const compare = await fetch(`${handle.url}/v1/forecasts/model-comparisons`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'ALPHA-RING-9', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(compare.ok, true);

    const projection = await fetch(`${handle.url}/v1/projections/sync`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: 'hapa-lance-node', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(projection.exports.length, 3);

    const pricing = await fetch(`${handle.url}/v1/pricing/scenarios`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'ALPHA-RING-9', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(pricing.scenario.sku, 'ALPHA-RING-9');

    const lifecycle = await fetch(`${handle.url}/v1/lifecycle/events`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'ALPHA-RING-9', to_state: 'published', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(lifecycle.event.to_state, 'published');

    const publish = await fetch(`${handle.url}/v1/publishing/runs`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: 'storefront', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(publish.run.channel, 'storefront');

    const telemetry = await fetch(`${handle.url}/v1/telemetry/registrations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: 'hapa-telemetry-node://api-test', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(telemetry.registration.status, 'registered');

    const org = await fetch(`${handle.url}/v1/organizations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'API Ops Org', identity_id: 'local_operator', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(org.ok, true);

    const ledger = await fetch(`${handle.url}/v1/inventory/ledger`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'ALPHA-RING-9', facility: 'main', location: 'main-bin', quantity: 1, actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(ledger.event.sku, 'ALPHA-RING-9');

    const reconciliation = await fetch(`${handle.url}/v1/inventory/reconciliations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ facility: 'main', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(reconciliation.ok, true);

    const quality = await fetch(`${handle.url}/v1/quality/evaluate`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(quality.ok, true);

    const desktop = await fetch(`${handle.url}/v1/desktop/packages`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform: 'test-desktop', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(desktop.package.platform, 'test-desktop');

    const lineage = await fetch(`${handle.url}/v1/lineage/exports`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset: 'catalog_items', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(lineage.export.dataset, 'catalog_items');

    const retention = await fetch(`${handle.url}/v1/retention/policies`, { headers: auth() }).then(res => res.json());
    assert.ok(retention.policies.length >= 2);

    const backup = await fetch(`${handle.url}/v1/backups`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(backup.backup.status, 'completed');

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.ok, true);
    assert.ok(ops.summary.connector_runs >= 1);
    assert.ok(ops.summary.backup_runs >= 1);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('retrieves market price history over API and resolves UPC identifiers', async () => {
  const handle = await makeServer();
  try {
    const retrieved = await fetch(`${handle.url}/v1/market/retrieve`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://camelcamelcamel.com/product/B095QX1FSR?active=price_amazon&context=popular&cpf=amazon-new-used',
        html: marketHtmlFixture(),
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(retrieved.ok, true);
    assert.equal(retrieved.item.sku, 'B095QX1FSR');
    assert.equal(retrieved.inserted_points, 3);

    const resolved = await fetch(`${handle.url}/v1/identifiers/resolve?scheme=upc&value=075375927016`, { headers: auth() }).then(res => res.json());
    assert.equal(resolved.found, true);
    assert.equal(resolved.item.sku, 'B095QX1FSR');

    const prices = await fetch(`${handle.url}/v1/market/prices?sku=B095QX1FSR`, { headers: auth() }).then(res => res.json());
    assert.equal(prices.points.length, 3);
    assert.ok(prices.summary.some(row => row.price_type === 'amazon'));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('retrieves Amazon listing media over API using the UPC identifier graph', async () => {
  const handle = await makeServer();
  try {
    await fetch(`${handle.url}/v1/market/retrieve`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://camelcamelcamel.com/product/B095QX1FSR',
        html: marketHtmlFixture(),
        actor: 'api-test'
      })
    }).then(res => res.json());

    const listing = await fetch(`${handle.url}/v1/market/amazon-listing/retrieve`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        upc: '075375927016',
        html: amazonListingFixture(),
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(listing.ok, true);
    assert.equal(listing.item.sku, 'B095QX1FSR');
    assert.ok(listing.inserted_media >= 4);

    const listings = await fetch(`${handle.url}/v1/market/listing?sku=B095QX1FSR`, { headers: auth() }).then(res => res.json());
    assert.equal(listings.listings.length, 1);
    assert.ok(listings.media.some(asset => asset.media_type === 'document'));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves mapping workbench, digital product, and scoped authorization APIs', async () => {
  const handle = await makeServer();
  try {
    const mappingBody = {
      id: 'mapping-api-supplier',
      name: 'API supplier mapping',
      source_type: 'supplier_portal',
      field_map: {
        sku: 'supplier_item',
        name: 'description',
        brand: 'brand_name',
        category: 'dept',
        gtin: 'barcode',
        supplier: 'supplier_name',
        pack_level: 'uom',
        weight: 'weight_oz'
      },
      defaults: {
        facility: 'api-main',
        location: 'api-bin',
        on_hand: 5,
        digital: 'true',
        version: 'api-1',
        license: 'seat'
      },
      conversions: { weight: { from: 'oz', to: 'lb', factor: 0.0625 } }
    };
    const saved = await fetch(`${handle.url}/v1/import-mappings`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify(mappingBody)
    }).then(res => res.json());
    assert.equal(saved.ok, true);

    const sourceRows = [{
      supplier_item: 'API-MAPPED-1',
      description: 'API Mapped Digital Item',
      brand_name: 'API Brand',
      dept: 'software',
      barcode: '9000000000001',
      supplier_name: 'API Supplier',
      uom: 'each',
      weight_oz: '16'
    }];
    const preview = await fetch(`${handle.url}/v1/import-mappings/preview`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ mapping_id: 'mapping-api-supplier', records: sourceRows })
    }).then(res => res.json());
    assert.equal(preview.ok, true);
    assert.equal(preview.preview[0].weight, 1);

    const denied = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth('supplier-token'), 'Content-Type': 'application/json', 'X-Hapa-Identity': 'local_operator' },
      body: JSON.stringify({ source: 'api-denied', records: sourceRows, mapping_id: 'mapping-api-supplier' })
    });
    assert.equal(denied.status, 403);

    const dryRun = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth('supplier-token'), 'Content-Type': 'application/json', 'X-Hapa-Identity': 'local_operator' },
      body: JSON.stringify({ source: 'api-dry-run', dry_run: true, records: sourceRows, mapping_id: 'mapping-api-supplier' })
    }).then(res => res.json());
    assert.equal(dryRun.ok, true);
    assert.equal(dryRun.totals.dry_run, true);

    const imported = await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'api-mapped', records: sourceRows, mapping_id: 'mapping-api-supplier' })
    }).then(res => res.json());
    assert.equal(imported.ok, true);

    const digital = await fetch(`${handle.url}/v1/digital-products?sku=API-MAPPED-1`, { headers: auth() }).then(res => res.json());
    assert.equal(digital.digital_products.length, 1);
    assert.equal(digital.digital_products[0].license, 'seat');

    const audit = await fetch(`${handle.url}/v1/audit-events`, { headers: auth() }).then(res => res.json());
    assert.ok(audit.audit_events.some(event => event.action === 'auth.denied'));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves MDM, forecast quality, connector, and performance APIs', async () => {
  const handle = await makeServer();
  try {
    const records = [
      { sku: 'API-DUP-1', name: 'API Duplicate Watch', brand: 'Northstar', category: 'wearables', gtin: '9100000000001', supplier: 'A', facility: 'main', location: 'bin', on_hand: 10, sales_30d: 12 },
      { sku: 'API-DUP-2', name: 'API Duplicate Watch', brand: 'Northstar', category: 'wearables', gtin: '9100000000001', supplier: 'B', facility: 'main', location: 'bin', on_hand: 8, sales_30d: 12 }
    ];
    await fetch(`${handle.url}/v1/import-batches`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'api-mdm', records })
    }).then(res => res.json());

    const detected = await fetch(`${handle.url}/v1/mdm/detect-duplicates`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ threshold: 0.5 })
    }).then(res => res.json());
    assert.equal(detected.ok, true);
    assert.equal(detected.candidates.length, 1);

    const merge = await fetch(`${handle.url}/v1/mdm/merge`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidate_id: detected.candidates[0].id, winner_sku: 'API-DUP-1', merged_sku: 'API-DUP-2' })
    }).then(res => res.json());
    assert.equal(merge.ok, true);

    const forecast = await fetch(`${handle.url}/v1/forecasts/runs`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku: 'API-DUP-1', location: 'bin', actor: 'api-test' })
    }).then(res => res.json());
    const actuals = await fetch(`${handle.url}/v1/forecasts/actuals`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        records: [{
          sku: 'API-DUP-1',
          location: 'bin',
          channel: 'default',
          bucket_start: forecast.run.series[0].bucket_start,
          bucket_end: forecast.run.series[0].bucket_end,
          actual: forecast.run.series[0].adjusted + 3
        }]
      })
    }).then(res => res.json());
    assert.equal(actuals.quality_events.length, 1);

    const quality = await fetch(`${handle.url}/v1/forecasts/quality?sku=API-DUP-1`, { headers: auth() }).then(res => res.json());
    assert.equal(quality.quality_events.length, 1);

    const contracts = await fetch(`${handle.url}/v1/connectors/contracts`, { headers: auth() }).then(res => res.json());
    assert.equal(contracts.contracts.length >= 7, true);
    const validation = await fetch(`${handle.url}/v1/connectors/validate`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }).then(res => res.json());
    assert.equal(validation.ok, true);

    const performance = await fetch(`${handle.url}/v1/performance/reports`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ measured_skus: 25, measured_inventory_events: 250 })
    }).then(res => res.json());
    assert.equal(performance.report.sku_target, 100000);
    const reports = await fetch(`${handle.url}/v1/performance/reports`, { headers: auth() }).then(res => res.json());
    assert.equal(reports.reports.length, 1);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves Hapa card placement, decision context, and process run APIs', async () => {
  const handle = await makeServer();
  try {
    const titleCollision = handle.core.importRecords([{
      sku: 'API-GOVERNANCE-TITLE-COLLISION',
      name: 'Forecasting Friend Avatar'
    }], { source: 'api-governance-title-collision-fixture', actor: 'api-test' });
    assert.equal(titleCollision.ok, true);

    const cards = await fetch(`${handle.url}/v1/hapa-cards`, { headers: auth() }).then(res => res.json());
    assert.equal(cards.ok, true);
    assert.ok(cards.cards.some(card => card.id === 'card-avatar-forecast-friend'));
    const forecastFriend = cards.cards.find(card => card.id === 'card-avatar-forecast-friend');
    assert.equal(forecastFriend.product_identity.contract_id, 'hapa.specialized-card-product-identity.v1');
    assert.equal(forecastFriend.product_identity.identity_class, 'specialized_hapa_card_product');
    assert.equal(forecastFriend.product_identity.card_id, forecastFriend.id);
    assert.equal(forecastFriend.product_identity.card_kind, 'avatar');
    assert.equal(forecastFriend.product_identity.source_node, 'hapa-avatar-node');
    assert.equal(forecastFriend.product_identity.card_ref, 'avatar://forecast-friend');
    assert.deepEqual(forecastFriend.product_identity.governance_identity, {
      local_id: 'governance-card/card-avatar-forecast-friend',
      distinct_from_commerce_product: true
    });
    assert.deepEqual(forecastFriend.product_identity.commerce, {
      link_state: 'unlinked',
      projection_state: 'not_projected',
      product_id: null,
      sku: null
    });
    assert.equal(forecastFriend.product_identity.primary_media, null);
    assert.doesNotMatch(JSON.stringify(forecastFriend.product_identity), /source_path|resolved_path|preview_path|poster_path|\/Users\//);

    const created = await fetch(`${handle.url}/v1/hapa-cards`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'card-avatar-api-demand-owner',
        card_kind: 'avatar',
        name: 'API Demand Owner Avatar',
        owner_identity_id: 'local_operator',
        source_node: 'hapa-avatar-node',
        card_ref: 'avatar://api-demand-owner',
        skills: ['forecasting', 'demand owner'],
        context: { voice: 'API-created demand owner.', checks: ['trend', 'actuals'] },
        tags: ['avatar', 'forecasting'],
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(created.ok, true);
    assert.equal(created.card.product_identity.card_id, created.card.id);
    assert.equal(created.card.product_identity.source_node, 'hapa-avatar-node');
    assert.equal(created.card.product_identity.card_ref, 'avatar://api-demand-owner');
    assert.equal(created.card.product_identity.primary_media, null);

    const placement = await fetch(`${handle.url}/v1/hapa-card-placements`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        card_id: 'card-avatar-api-demand-owner',
        placement_type: 'catalog_domain',
        target_type: 'catalog_domain',
        target_id: 'forecasting',
        role: 'advisor',
        decision_mode: 'context',
        priority: 14,
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(placement.ok, true);
    assert.equal(placement.placement.card.product_identity.card_id, created.card.id);
    assert.equal(placement.placement.card.product_identity.commerce.link_state, 'unlinked');

    const context = await fetch(`${handle.url}/v1/hapa-decision-context?process_key=forecast.cycle`, { headers: auth() }).then(res => res.json());
    assert.equal(context.ok, true);
    assert.ok(context.cards.some(card => card.id === 'card-avatar-api-demand-owner'));
    assert.equal(context.cards.find(card => card.id === 'card-avatar-api-demand-owner').product_identity.primary_media, null);
    assert.ok(context.context_bundle.routed_cards.every(card => card.product_identity?.commerce.projection_state === 'not_projected'));
    assert.ok(context.context_bundle.required_reviews.some(card => card.card_id === 'card-avatar-forecast-friend'));

    const decision = await fetch(`${handle.url}/v1/hapa-decisions/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ process_key: 'forecast.cycle', subject_type: 'sku', subject_id: 'B095QX1FSR', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(decision.ok, true);
    assert.ok(decision.result.routed_cards.some(card => card.card_id === 'card-avatar-api-demand-owner'));
    assert.equal(decision.result.routed_cards.find(card => card.card_id === 'card-avatar-api-demand-owner').product_identity.primary_media, null);

    const runs = await fetch(`${handle.url}/v1/hapa-decisions/runs?process_key=forecast.cycle`, { headers: auth() }).then(res => res.json());
    assert.equal(runs.runs.length >= 1, true);

    const processes = await fetch(`${handle.url}/v1/hapa-processes`, { headers: auth() }).then(res => res.json());
    assert.ok(processes.processes.some(process => process.process_key === 'forecast.cycle'));

    const due = await fetch(`${handle.url}/v1/hapa-processes/run-due`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: 'api-test', force: true })
    }).then(res => res.json());
    assert.equal(due.ok, true);
    assert.equal(due.ran >= 3, true);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves next-cycle drain, artifacts, test runs, and review docs over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'all', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 28);
    assert.equal(drained.test_runs.length, 5);

    const artifacts = await fetch(`${handle.url}/v1/next-cycle/artifacts`, { headers: auth() }).then(res => res.json());
    assert.equal(artifacts.ok, true);
    assert.equal(artifacts.artifacts.length, 28);
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-062')));
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-089')));

    const connected = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%206`, { headers: auth() }).then(res => res.json());
    assert.ok(connected.artifacts.length >= 6);

    const testRuns = await fetch(`${handle.url}/v1/next-cycle/test-runs`, { headers: auth() }).then(res => res.json());
    assert.equal(testRuns.test_runs.length, 5);
    assert.ok(testRuns.test_runs.every(run => run.status === 'passed'));

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 28);
    assert.equal(ops.summary.next_cycle_test_runs, 5);

    const docs = await fetch(`${handle.url}/v1/docs`, { headers: auth() }).then(res => res.json());
    assert.ok(docs.docs.some(doc => doc.id === 'NEXT_WORK_CYCLE'));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves continuation-cycle drain over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'continuation', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 20);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), ['pilot_ops', 'agent_ops', 'compliance_admin', 'test_scale', 'pilot_learning']);

    const artifacts = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2014`, { headers: auth() }).then(res => res.json());
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-109')));

    const tests = await fetch(`${handle.url}/v1/next-cycle/test-runs?test_type=pilot_learning_smoke`, { headers: auth() }).then(res => res.json());
    assert.equal(tests.test_runs.length, 1);
    assert.equal(tests.test_runs[0].status, 'passed');
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-prep drain over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-prep', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_room', 'design_partner', 'agent_model', 'data_hardening', 'productization']);

    const artifacts = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2019`, { headers: auth() }).then(res => res.json());
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-134')));

    const tests = await fetch(`${handle.url}/v1/next-cycle/test-runs?test_type=productization_prep_smoke`, { headers: auth() }).then(res => res.json());
    assert.equal(tests.test_runs.length, 1);
    assert.equal(tests.test_runs[0].status, 'passed');
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-execution drain over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-execution', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_execution', 'pilot_commitments', 'production_architecture', 'admin_governance_ux', 'next_cycle_planning']);

    const artifacts = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2024`, { headers: auth() }).then(res => res.json());
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-159')));
    assert.ok(artifacts.artifacts.some(artifact => artifact.artifact_type === 'next_cycle_acceptance_test_plan'));

    const tests = await fetch(`${handle.url}/v1/next-cycle/test-runs?test_type=review_execution_smoke`, { headers: auth() }).then(res => res.json());
    assert.equal(tests.test_runs.length, 1);
    assert.equal(tests.test_runs[0].status, 'passed');

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-readout drain over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-readout', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), ['review_readout', 'pilot_kickoff', 'build_alpha_plan', 'enterprise_trust', 'review_automation']);

    const artifacts = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2029`, { headers: auth() }).then(res => res.json());
    assert.ok(artifacts.artifacts.some(artifact => artifact.evidence.includes('HCAT-184')));
    assert.ok(artifacts.artifacts.some(artifact => artifact.artifact_type === 'post_review_board_refill_procedure'));

    const tests = await fetch(`${handle.url}/v1/next-cycle/test-runs?test_type=review_readout_smoke`, { headers: auth() }).then(res => res.json());
    assert.equal(tests.test_runs.length, 1);
    assert.equal(tests.test_runs[0].status, 'passed');

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-alpha drain and alpha operational endpoints over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-alpha', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_evidence_automation',
      'alpha_platform_foundations',
      'decision_quality_ops',
      'enterprise_trust_verification',
      'pilot_release_gate_readiness'
    ]);

    const phase34 = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2034`, { headers: auth() }).then(res => res.json());
    assert.ok(phase34.artifacts.some(artifact => artifact.evidence.includes('HCAT-209')));
    assert.ok(phase34.artifacts.some(artifact => artifact.artifact_type === 'post_drain_refill_decision'));

    const evidenceBundle = await fetch(`${handle.url}/v1/review/evidence-bundles`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ bundle_type: 'api-review', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(evidenceBundle.ok, true);
    assert.equal(evidenceBundle.bundle.bundle_type, 'api-review');
    assert.ok(evidenceBundle.bundle.redaction_manifest.forbidden_fields.includes('raw_secret'));

    const bundles = await fetch(`${handle.url}/v1/review/evidence-bundles`, { headers: auth() }).then(res => res.json());
    assert.ok(bundles.bundles.length >= 2);

    const event = await fetch(`${handle.url}/v1/events`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_type: 'catalog.test.event',
        object_type: 'sku',
        object_id: 'ALPHA-RING-9',
        idempotency_key: 'api-alpha-event',
        payload: { test: true },
        actor: 'api-test'
      })
    }).then(res => res.json());
    assert.equal(event.ok, true);
    assert.equal(event.event.idempotency_key, 'api-alpha-event');

    const checkpoint = await fetch(`${handle.url}/v1/projection-checkpoints`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ consumer: 'api-test-consumer', checkpoint_key: 'api-test-consumer:event_envelopes', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(checkpoint.ok, true);
    assert.equal(checkpoint.checkpoint.consumer, 'api-test-consumer');

    const credential = await fetch(`${handle.url}/v1/credential-refs`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'api-provider', label: 'API Provider', metadata: { raw_secret: 'do-not-store' }, actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(credential.ok, true);
    assert.equal(credential.credential_ref.metadata.raw_secret, '[redacted]');

    const decision = await fetch(`${handle.url}/v1/decision-review-queue`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ process_key: 'forecast.cycle', subject_id: 'ALPHA-RING-9', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(decision.ok, true);
    assert.equal(decision.decision.status, 'open');

    const action = await fetch(`${handle.url}/v1/decision-review-queue/actions`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: decision.decision.id, status: 'reviewed', action: 'approve', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(action.ok, true);
    assert.equal(action.decision.status, 'reviewed');

    const trust = await fetch(`${handle.url}/v1/trust/attestations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ attestation_type: 'api-trust', subject: 'api', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(trust.ok, true);
    assert.equal(trust.attestation.attestation_type, 'api-trust');

    const runbook = await fetch(`${handle.url}/v1/pilot/runbooks`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'API Pilot', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(runbook.ok, true);
    assert.equal(runbook.runbook.name, 'API Pilot');

    const gate = await fetch(`${handle.url}/v1/release-gates/evaluations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ gate: 'api-alpha-gate', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(gate.ok, true);
    assert.equal(gate.evaluation.gate, 'api-alpha-gate');

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
    assert.ok(ops.summary.review_evidence_bundles >= 2);
    assert.ok(ops.summary.decision_queue_items >= 2);
    assert.ok(ops.summary.release_gate_evaluations >= 2);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-next drain and operational readiness endpoints over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-next', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_room_decision_readiness',
      'pilot_operations_activation',
      'production_platform_hardening',
      'agent_governance_operations',
      'commercialization_refill_gates'
    ]);

    const phase39 = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2039`, { headers: auth() }).then(res => res.json());
    assert.ok(phase39.artifacts.some(artifact => artifact.evidence.includes('HCAT-234')));
    assert.ok(phase39.artifacts.some(artifact => artifact.artifact_type === 'post_review_refill_goal_trigger'));

    const reviewRecord = await fetch(`${handle.url}/v1/review/decision-records`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ record_type: 'api_review_decision', subject: 'API review decision', owner: 'api-test', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(reviewRecord.ok, true);
    assert.equal(reviewRecord.record.record_type, 'api_review_decision');

    const reviewRecords = await fetch(`${handle.url}/v1/review/decision-records?record_type=api_review_decision`, { headers: auth() }).then(res => res.json());
    assert.equal(reviewRecords.records.length, 1);

    const pilotOperation = await fetch(`${handle.url}/v1/pilot/operations`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation_type: 'api_pilot_activation', tenant_id: 'api-tenant', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(pilotOperation.ok, true);
    assert.equal(pilotOperation.operation.tenant_id, 'api-tenant');

    const pilotOperations = await fetch(`${handle.url}/v1/pilot/operations?tenant_id=api-tenant`, { headers: auth() }).then(res => res.json());
    assert.equal(pilotOperations.operations.length, 1);

    const hardening = await fetch(`${handle.url}/v1/platform/hardening`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ check_type: 'api_hardening_check', target: 'api-platform', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(hardening.ok, true);
    assert.equal(hardening.record.target, 'api-platform');

    const hardeningRecords = await fetch(`${handle.url}/v1/platform/hardening?target=api-platform`, { headers: auth() }).then(res => res.json());
    assert.equal(hardeningRecords.records.length, 1);

    const governance = await fetch(`${handle.url}/v1/agent-governance/records`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ governance_type: 'api_agent_policy', process_key: 'api.process', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(governance.ok, true);
    assert.equal(governance.record.process_key, 'api.process');

    const governanceRecords = await fetch(`${handle.url}/v1/agent-governance/records?process_key=api.process`, { headers: auth() }).then(res => res.json());
    assert.equal(governanceRecords.records.length, 1);

    const commercial = await fetch(`${handle.url}/v1/commercial/readiness`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ record_type: 'api_offer_package', audience: 'api-design-partner', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(commercial.ok, true);
    assert.equal(commercial.record.audience, 'api-design-partner');

    const commercialRecords = await fetch(`${handle.url}/v1/commercial/readiness?audience=api-design-partner`, { headers: auth() }).then(res => res.json());
    assert.equal(commercialRecords.records.length, 1);

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
    assert.ok(ops.summary.review_decision_records >= 3);
    assert.ok(ops.summary.pilot_operation_records >= 2);
    assert.ok(ops.summary.platform_hardening_records >= 2);
    assert.ok(ops.summary.agent_governance_records >= 2);
    assert.ok(ops.summary.commercial_readiness_records >= 2);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves review-operating drain and signoff evidence over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'review-operating', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'review_room_operating_session',
      'design_partner_pilot_entry',
      'production_reliability_slice',
      'governed_agent_runtime',
      'commercial_review_refill_signoff'
    ]);

    const phase44 = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2044`, { headers: auth() }).then(res => res.json());
    assert.ok(phase44.artifacts.some(artifact => artifact.evidence.includes('HCAT-259')));
    assert.ok(phase44.artifacts.some(artifact => artifact.artifact_type === 'follow_on_drain_goal_criteria'));

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
    assert.ok(ops.summary.review_decision_records >= 5);
    assert.ok(ops.summary.pilot_operation_records >= 2);
    assert.ok(ops.summary.import_review_rows >= 2);
    assert.ok(ops.summary.platform_hardening_records >= 1);
    assert.ok(ops.summary.agent_governance_records >= 2);
    assert.ok(ops.summary.commercial_readiness_records >= 3);
    assert.ok(ops.summary.release_gate_evaluations >= 2);
    assert.ok(ops.summary.hapa_decision_runs >= 1);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves parity docs UI drain and fixture evidence over API', async () => {
  const handle = await makeServer();
  try {
    const drained = await fetch(`${handle.url}/v1/next-cycle/run`, {
      method: 'POST',
      headers: { ...auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'parity-docs-ui', actor: 'api-test' })
    }).then(res => res.json());
    assert.equal(drained.ok, true);
    assert.equal(drained.artifacts.length, 25);
    assert.equal(drained.test_runs.length, 5);
    assert.deepEqual(drained.results.map(result => result.phase), [
      'surface_parity_audit',
      'documentation_completion',
      'demo_data_expansion',
      'operator_ui_enhancement',
      'review_rehearsal_refill_qa'
    ]);

    const phase49 = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2049`, { headers: auth() }).then(res => res.json());
    assert.ok(phase49.artifacts.some(artifact => artifact.evidence.includes('HCAT-284')));
    assert.ok(phase49.artifacts.some(artifact => artifact.artifact_type === 'next_drain_goal_acceptance'));

    const phase45 = await fetch(`${handle.url}/v1/next-cycle/artifacts?phase=Phase%2045`, { headers: auth() }).then(res => res.json());
    const matrix = phase45.artifacts.find(artifact => artifact.artifact_type === 'ui_cli_api_parity_matrix');
    assert.ok(matrix.payload.parity_rows.some(row => row.endpoint === '/v1/fixtures/demo-catalog-100/import'));

    const docs = await fetch(`${handle.url}/v1/docs`, { headers: auth() }).then(res => res.json());
    assert.ok(docs.docs.some(doc => doc.id === 'OPERATOR_GUIDE'));
    assert.ok(docs.docs.some(doc => doc.id === 'RELEASE_HANDOFF'));

    const ops = await fetch(`${handle.url}/v1/ops`, { headers: auth() }).then(res => res.json());
    assert.equal(ops.summary.next_cycle_artifacts, 25);
    assert.equal(ops.summary.next_cycle_test_runs, 5);
    assert.ok(ops.summary.skus >= 100);
    assert.ok(ops.summary.release_gate_evaluations >= 1);
  } finally {
    handle.server.close();
    handle.core.close();
  }
});

test('serves lovable agent workspaces and governed controls over API', async () => {
  const handle = await makeServer();
  const jsonHeaders = { ...auth(), 'Content-Type': 'application/json' };
  try {
    const seeded = await fetch(`${handle.url}/v1/demo/agent-native/seed`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ actor: 'api-lovable-test' }) }).then(res => res.json());
    assert.equal(seeded.lovable_workspaces.external_writes, 0);

    const contract = await fetch(`${handle.url}/v1/lovable-workspaces/contract`, { headers: auth() }).then(res => res.json());
    assert.equal(contract.contract, 'hapa.lovable-agent-workspaces.v1');
    const identity = await fetch(`${handle.url}/v1/agent-identity-scope-map`, { headers: auth() }).then(res => res.json());
    assert.equal(identity.cards.length, 8);

    const room = await fetch(`${handle.url}/v1/agent-operating-rooms/shell-demo-cascadia`, { headers: auth() }).then(res => res.json());
    assert.ok(room.evidence_lanes.recommendations.length >= 1);
    const compared = await fetch(`${handle.url}/v1/agent-operating-rooms/shell-demo-cascadia/control`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ action: 'compare', shell_ids: ['shell-demo-beacon'] }) }).then(res => res.json());
    assert.equal(compared.comparison.length, 2);

    const onboarding = await fetch(`${handle.url}/v1/onboarding/plans`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'onboarding-api-empty-v1', mode: 'empty', business_name: 'API Outdoor Co.' }) }).then(res => res.json());
    assert.equal(onboarding.plan.blueprint.credentials_required, false);
    const committed = await fetch(`${handle.url}/v1/onboarding/plans/${onboarding.plan.id}/commit`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ as_of: '2026-07-09T15:00:00.000Z' }) }).then(res => res.json());
    assert.equal(committed.plan.status, 'committed');
    assert.ok(committed.first_daily_brief.statements);

    const council = await fetch(`${handle.url}/v1/council-decision-rooms/council-session-demo-atlas-q3-v1`, { headers: auth() }).then(res => res.json());
    assert.equal(council.room.comparison.length, 5);
    const branch = await fetch(`${handle.url}/v1/council-decision-rooms/council-session-demo-atlas-q3-v1/scenarios`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'allocation-api-branch-v1', parent_scenario_id: 'allocation-demo-atlas-q3-base-v1', hard_constraints: { budget: 15000 } }) }).then(res => res.json());
    assert.equal(branch.scenario.parent_scenario_id, 'allocation-demo-atlas-q3-base-v1');
    assert.ok(branch.diff);

    const cockpit = await fetch(`${handle.url}/v1/budget-spend-cockpit`, { headers: auth() }).then(res => res.json());
    assert.ok(cockpit.rows.length >= 8);
    assert.equal(cockpit.authority_changed, false);
    const reallocation = await fetch(`${handle.url}/v1/budget-spend-cockpit/reallocations`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'budget-api-preview-v1', source_account_id: 'budget-demo-beacon-inventory_otb', target_account_id: 'budget-demo-cascadia-inventory_otb', amount: 100 }) }).then(res => res.json());
    assert.equal(reallocation.scenario.preview.commit_allowed, true);

    const scenario = await fetch(`${handle.url}/v1/scenario-sandbox`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: 'sandbox-api-branch-v1', parent_scenario_id: 'sandbox-demo-northstar-demand-media-v1', name: 'API price branch', levers: { price: 0.05, demand: -0.02 } }) }).then(res => res.json());
    assert.notEqual(scenario.comparison.delta.contribution, 0);
    const promoted = await fetch(`${handle.url}/v1/scenario-sandbox/${scenario.scenario.id}/promote`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({}) }).then(res => res.json());
    assert.equal(promoted.scenario.proposal_set.gates.authority_evaluation, 'required');

    const stories = await fetch(`${handle.url}/v1/business-outcome-stories`, { headers: auth() }).then(res => res.json());
    assert.ok(stories.stories.some(story => story.timeline.some(event => event.stage === 'outcome')));
    assert.ok(stories.stories.every(story => story.synthetic_demo === true));
  } finally {
    handle.server.close();
    handle.core.close();
  }
});
