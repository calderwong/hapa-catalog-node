import { copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCore } from '../src/catalog-core.mjs';
import { loadGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const docsDir = join(root, 'docs');
const assetsDir = join(docsDir, 'assets');
const outputPath = join(docsDir, 'demo-data.json');
const screenshotSource = join(root, '..', 'outputs', 'hapa-catalog-board-drained.png');
const screenshotTarget = join(assetsDir, 'hapa-catalog-board-drained.png');
const identityStaticFiles = ['identity-arbitration.html', 'identity-arbitration.css', 'identity-arbitration.js'];
const projectionStaticFiles = ['projection-observatory.html', 'projection-observatory.css', 'projection-observatory-layout.css', 'projection-observatory.js'];
const multiverseStaticFiles = ['multiverse-command.html', 'multiverse-command.css', 'multiverse-command.js'];
const capabilityStaticFiles = ['capability-circuit.html', 'capability-circuit.css', 'capability-circuit.js'];
const providerStaticFiles = ['provider-hangar.html', 'provider-hangar.css', 'provider-hangar.js'];
const cardFamilyStaticFiles = ['living-card-family.html', 'living-card-family.css', 'living-card-family.js'];
const formLexiconStaticFiles = ['form-lexicon.html', 'form-lexicon.css', 'form-lexicon.js'];
const merchandisingStaticFiles = ['shelf-flight-deck.html', 'shelf-flight-deck.css', 'shelf-flight-deck.js'];
const revisionForgeStaticFiles = ['revision-forge.html', 'revision-forge.css', 'revision-forge.js'];
const analyticsCardStaticFiles = ['analytics-card-cartridge.html', 'analytics-card-cartridge.css', 'analytics-card-cartridge.js'];
const analyticsEvidenceStaticFiles = ['analytics-evidence-vault.html', 'analytics-evidence-vault.css', 'analytics-evidence-vault.js'];
const questionForgeStaticFiles = ['question-forge.html', 'question-forge.css', 'question-forge.js'];
const dualChannelStaticFiles = ['dual-channel-analysis.html', 'dual-channel-analysis.css', 'dual-channel-analysis.js'];
const contextBusStaticFiles = ['context-bus.html', 'context-bus.css', 'context-bus-zoom.css', 'context-bus.js', 'context-bus-states.js'];
const dashboardFoundryStaticFiles = ['dashboard-foundry.html', 'dashboard-foundry.css', 'dashboard-foundry-zoom.css', 'dashboard-foundry.js'];
const selectionShockwaveStaticFiles = ['selection-shockwave.html', 'selection-shockwave.css', 'selection-shockwave-zoom.css', 'selection-shockwave.js'];
const analysisRelayStaticFiles = ['analysis-relay.html', 'analysis-relay.css', 'analysis-relay-zoom.css', 'analysis-relay.js'];
const roleLensStaticFiles = ['role-lens-deck.html', 'role-lens-deck.css', 'role-lens-polish.css', 'role-lens-deck.js'];
const businessVitalsStaticFiles = ['business-vitals-board.html', 'business-vitals-board.css', 'business-vitals-board.js'];
const buyerJourneyStaticFiles = ['buyer-journey-reactor.html', 'buyer-journey-reactor.css', 'buyer-journey-reactor.js'];
const cohortConstellationStaticFiles = ['cohort-constellation.html', 'cohort-constellation.css', 'cohort-constellation.js'];
const governanceObservatoryStaticFiles = ['governance-policy-observatory.html', 'governance-policy-observatory.css', 'governance-policy-observatory.js'];
const inventoryRiskStaticFiles = ['inventory-risk-grid.html', 'inventory-risk-grid.css', 'inventory-risk-grid.js'];
const inventoryPortfolioStaticFiles = ['inventory-portfolio-observatory.html', 'inventory-portfolio-observatory.css', 'inventory-portfolio-observatory.js'];
const logisticsControlStaticFiles = ['logistics-network-control.html', 'logistics-network-control.css', 'logistics-network-control.js'];
const b2bAccountStaticFiles = ['b2b-account-service-ledger.html', 'b2b-account-service-ledger.css', 'b2b-account-service-ledger.js'];
const factoryPulseStaticFiles = ['factory-pulse-spine.html', 'factory-pulse-spine.css', 'factory-pulse-spine.js'];
const constraintReactorStaticFiles = ['constraint-reactor.html', 'constraint-reactor.css', 'constraint-reactor.js'];
const lossPrismStaticFiles = ['loss-prism.html', 'loss-prism.css', 'loss-prism.js', 'loss-prism-selection.js'];
const valueCascadeStaticFiles = ['value-cascade.html', 'value-cascade.css', 'value-cascade.js'];
const payoutWaterfallStaticFiles = ['payout-waterfall-console.html', 'payout-waterfall-console.css', 'payout-waterfall-console.js', 'payout-truth-mode.js'];
const assortmentForgeStaticFiles = ['assortment-forge.html', 'assortment-forge.css', 'assortment-forge.js'];
const discoveryRadarStaticFiles = ['discovery-radar.html', 'discovery-radar.css', 'discovery-radar-polish.css', 'discovery-radar.js'];
const campaignSignalDeckStaticFiles = ['campaign-signal-deck.html', 'campaign-signal-deck.css', 'campaign-signal-deck.js', 'campaign-signal-filters.js'];
const readinessConstellationStaticFiles = ['readiness-constellation.html', 'readiness-constellation.css', 'readiness-constellation-fix.css', 'readiness-constellation.js'];
const cardFamilyDesignSystemFiles = ['hapa-neon.css', 'hapa-transitions.css', 'hapa-card.css', 'hapa-controls.css', 'hapa-panels.css'];

const pagesDataRoot = mkdtempSync(join(tmpdir(), 'hapa-catalog-pages-data-'));
const core = createCore({
  root,
  dataDir: pagesDataRoot,
  artifactDir: join(pagesDataRoot, 'artifacts'),
  token: 'pages-static-fixture',
  enableLegacyDrain: false
});
const pagesCatalogImport = core.importDemoCatalog({ limit: 100, actor: 'pages-build' });
if (!pagesCatalogImport.ok || pagesCatalogImport.totals?.valid !== 100) {
  throw new Error(`Pages fixture import failed: ${JSON.stringify(pagesCatalogImport.totals || {})}`);
}
core.saveHapaProcess({
  process_key: 'catalog.item-master.review',
  name: 'Static item-master review',
  cadence: 'weekly',
  target_domain: 'catalog',
  card_policy: { include_roles: ['protocol'], require_governor: false },
  metadata: { fixture: 'pages-static-v1', external_writes: 0 },
  actor: 'pages-build'
});
core.placeHapaCard({
  card_id: 'card-protocol-source-truth',
  placement_type: 'process',
  target_type: 'process',
  target_id: 'catalog.item-master.review',
  role: 'protocol',
  decision_mode: 'context',
  priority: 5,
  cadence: 'weekly',
  metadata: { fixture: 'pages-static-v1', external_writes: 0 },
  actor: 'pages-build'
});
const agentDemoRoot = mkdtempSync(join(tmpdir(), 'hapa-catalog-agent-demo-'));
const agentDemoCore = createCore({
  dataDir: agentDemoRoot,
  artifactDir: join(agentDemoRoot, 'artifacts'),
  token: 'pages-agent-demo',
  enableLegacyDrain: false
});
const agentDemo = agentDemoCore.seedAgentNativeDemo({ include_catalog: true, actor: 'pages-build' });

function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, nested] of Object.entries(value)) {
      if (key === 'source_path') continue;
      if (['db_path', 'data_dir', 'token_path', 'artifact_dir'].includes(key)) {
        clean[key] = '[runtime-path-redacted]';
        continue;
      }
      if (key === 'links' && Array.isArray(nested)) {
        clean[key] = nested.filter(link => typeof link === 'string' && !link.startsWith('/Users/'));
        continue;
      }
      clean[key] = sanitize(nested);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value
      .replace(/file:\/\/[^\s,)"']+/g, '[local-path-redacted]')
      .replace(/\/Users\/[^\s,)"']+/g, '[local-path-redacted]')
      .replace(/\/(?:private\/)?var\/folders\/[^\s,)"']+/g, '[temp-path-redacted]');
  }
  return value;
}

function compactBoard(board) {
  return {
    ...sanitize(board),
    columns: board.columns.map(column => ({
      id: column.id,
      title: column.title,
      tasks: column.tasks.map(task => ({
        id: task.id,
        title: task.title,
        description: task.description,
        column: task.column,
        lane: task.lane,
        owner: task.owner,
        priority: task.priority,
        tags: task.tags,
        requirements: task.requirements,
        evidence: task.evidence?.slice(0, 6) || [],
        updated_at: task.updated_at
      }))
    }))
  };
}

function compactOps(ops) {
  return {
    ok: true,
    summary: ops.summary,
    schema: ops.schema.slice(0, 6),
    connector_runs: ops.connector_runs.slice(0, 8),
    projection_exports: ops.projection_exports.slice(0, 8),
    quality_work_orders: ops.quality_work_orders.slice(0, 8),
    backup_runs: ops.backup_runs.slice(0, 8),
    release_gate_evaluations: ops.release_gate_evaluations.slice(0, 8),
    agent_governance_records: ops.agent_governance_records.slice(0, 8),
    commercial_readiness_records: ops.commercial_readiness_records.slice(0, 8)
  };
}

const FORECAST_GRAINS = ['category', 'brand', 'state', 'sku'];
const FORECAST_INCREMENTS = ['days', 'weeks', 'months', 'quarters', 'years'];

function compactForecastDashboard(dashboard) {
  return {
    ok: dashboard.ok,
    contract: dashboard.contract,
    filter_state: dashboard.filter_state,
    hierarchy: dashboard.hierarchy,
    assumption_set: dashboard.assumption_set,
    purchase_orders: dashboard.purchase_orders.map(order => ({
      id: order.id,
      sku_id: order.sku_id,
      units: order.units,
      status: order.status,
      expected_delivery_date: order.expected_delivery_date
    })),
    graph: {
      series: (dashboard.graph?.series || []).map(point => ({
        label: point.label,
        kind: point.kind,
        demand_units: point.demand_units,
        revenue: point.revenue,
        cost: point.cost,
        inventory_on_hand: point.inventory_on_hand
      }))
    },
    table: {
      increment: dashboard.table.increment,
      granularity: dashboard.table.granularity,
      buckets: dashboard.table.buckets.map(bucket => ({
        index: bucket.index,
        label: bucket.label,
        bucket_start: bucket.bucket_start,
        bucket_end: bucket.bucket_end,
        kind: bucket.kind,
        days: bucket.days
      })),
      rows: dashboard.table.rows.map(row => ({
        key: row.key,
        label: row.label,
        level: row.level,
        sku_count: row.sku_count,
        skus: row.skus,
        risk_state: row.risk_state,
        buckets: row.buckets.map(bucket => ({
          index: bucket.index,
          label: bucket.label,
          bucket_start: bucket.bucket_start,
          bucket_end: bucket.bucket_end,
          kind: bucket.kind,
          effective: {
            units_sold: bucket.effective?.units_sold,
            revenue_sold: bucket.effective?.revenue_sold,
            total_cost: bucket.effective?.total_cost,
            projected_units: bucket.effective?.projected_units,
            projected_revenue: bucket.effective?.projected_revenue,
            cost_of_goods_sold: bucket.effective?.cost_of_goods_sold,
            projected_inventory_on_hand: bucket.effective?.projected_inventory_on_hand,
            supply_on_order_units: bucket.effective?.supply_on_order_units
          },
          yoy: bucket.yoy,
          supply: {
            time_unit: bucket.supply?.time_unit,
            on_hand_units: bucket.supply?.on_hand_units,
            on_hand_time_units: bucket.supply?.on_hand_time_units,
            on_order_units: bucket.supply?.on_order_units,
            on_order_time_units: bucket.supply?.on_order_time_units,
            received_units: bucket.supply?.received_units,
            risk_state: bucket.supply?.risk_state
          }
        }))
      }))
    }
  };
}

function buildForecastDashboards() {
  return Object.fromEntries(FORECAST_INCREMENTS.map(increment => [
    increment,
    Object.fromEntries(FORECAST_GRAINS.map(granularity => [
      granularity,
      compactForecastDashboard(core.forecastDashboard({ granularity, increment, sort_by: 'supply_time_units' }))
    ]))
  ]));
}

function enrichItemMasterProjection(item, marketListing) {
  if (!item) return item;
  const matchesSku = row => row.sku === item.sku || row.sku_id === item.sku_id || row.asin === item.identifiers?.asin;
  const globalListings = (marketListing.listings || []).filter(matchesSku);
  const globalMedia = (marketListing.media || []).filter(matchesSku);
  return {
    ...item,
    market_listing: {
      ...(item.market_listing || {}),
      snapshots: dedupeBy([...(item.market_listing?.snapshots || []), ...globalListings], row => row.id || `${row.source}:${row.asin}:${row.created_at}`),
      media: dedupeBy([...(item.market_listing?.media || []), ...globalMedia], row => `${row.media_type}:${row.variant}:${row.url}`)
    }
  };
}

function dedupeBy(items, keyFn) {
  const seen = new Set();
  return items.filter(item => {
    const key = keyFn(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const items = core.listItems({ limit: 120 }).items;
const marketPrices = core.marketPrices({ limit: 120 });
const marketListing = core.marketListingData({ limit: 120 });
const itemMaster = items
  .map(item => core.getItem(item.sku).item)
  .map(item => enrichItemMasterProjection(item, marketListing))
  .filter(Boolean);
const selectedItem = itemMaster.find(item => item.market_listing?.media?.length || item.identifiers?.asin)
  || itemMaster[0]
  || null;
const demoFixture = core.demoCatalogRecords({ limit: 100 });
const forecastDashboards = buildForecastDashboards();
const forecastDashboard = forecastDashboards.weeks.category;
const forecastExperimentation = core.forecastExperimentation({ granularity: 'category', increment: 'weeks' });
const board = core.kanbanBoard().board;
const ops = core.opsOverview();
const docs = core.docs().docs;
const capabilities = core.capabilities();
const cardCatalog = loadGeneratedHapaCardCatalog(join(root, 'data', 'generated', 'hapa-card-catalog'));
const cardInventoryByProduct = new Map(cardCatalog.inventory.map(record => [record.pool.product_id, record.pool]));
const cardOffersByProduct = new Map();
for (const offer of cardCatalog.offers) {
  if (!cardOffersByProduct.has(offer.product_id)) cardOffersByProduct.set(offer.product_id, []);
  cardOffersByProduct.get(offer.product_id).push(offer);
}
const cardEntityById = new Map(cardCatalog.parties.entities.map(entity => [entity.entity_id, entity]));
const cardAssignmentsByOffer = new Map();
for (const assignment of cardCatalog.parties.offer_party_assignments) {
  if (!cardAssignmentsByOffer.has(assignment.offer_id)) cardAssignmentsByOffer.set(assignment.offer_id, []);
  cardAssignmentsByOffer.get(assignment.offer_id).push(assignment);
}
const cardRightsByProduct = new Map();
for (const right of cardCatalog.parties.product_rights) {
  const entity = cardEntityById.get(right.entity_id);
  if (!cardRightsByProduct.has(right.product_id)) cardRightsByProduct.set(right.product_id, []);
  cardRightsByProduct.get(right.product_id).push({ ...right, display_name: entity?.display_name || right.entity_id, entity_kind: entity?.entity_kind || 'entity' });
}
const cardGroupsByProduct = new Map();
for (const group of cardCatalog.groups) for (const membership of group.memberships) {
  if (!cardGroupsByProduct.has(membership.product_id)) cardGroupsByProduct.set(membership.product_id, []);
  cardGroupsByProduct.get(membership.product_id).push({ id: group.group_id, label: group.label, type: group.group_type });
}
const redCard = cardCatalog.products.find(record => record.sku.sku === 'HCARD-AVATAR-RED-REAPER');
const sampledCardProducts = [redCard, ...cardCatalog.products.filter(record => record !== redCard).slice(0, 119)].filter(Boolean).map(record => ({
  product: record.product,
  sku: record.sku,
  provenance: record.provenance,
  inventory: cardInventoryByProduct.get(record.product.product_id),
  offers: (cardOffersByProduct.get(record.product.product_id) || []).map(offer => ({
    ...offer,
    party_entities: Object.fromEntries((cardAssignmentsByOffer.get(offer.offer_id) || []).map(assignment => {
      const entity = cardEntityById.get(assignment.entity_id);
      return [assignment.role, entity ? { ...entity, assignment_provenance: assignment.provenance } : { entity_id: assignment.entity_id, display_name: null, entity_kind: 'unknown', provenance: assignment.provenance }];
    }))
  })),
  rights: cardRightsByProduct.get(record.product.product_id) || [],
  groups: cardGroupsByProduct.get(record.product.product_id) || []
}));

mkdirSync(assetsDir, { recursive: true });
for (const name of identityStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of projectionStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of multiverseStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of capabilityStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of providerStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of cardFamilyStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of formLexiconStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of merchandisingStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of revisionForgeStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of analyticsCardStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of analyticsEvidenceStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of questionForgeStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of dualChannelStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of contextBusStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of dashboardFoundryStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of selectionShockwaveStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of analysisRelayStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of roleLensStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of businessVitalsStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of buyerJourneyStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of cohortConstellationStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of governanceObservatoryStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of inventoryRiskStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of inventoryPortfolioStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of logisticsControlStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of b2bAccountStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of factoryPulseStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of constraintReactorStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of lossPrismStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of valueCascadeStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of payoutWaterfallStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of assortmentForgeStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of discoveryRadarStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of campaignSignalDeckStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
for (const name of readinessConstellationStaticFiles) copyFileSync(join(root, 'web', name), join(docsDir, name));
mkdirSync(join(docsDir, 'design-system'), { recursive: true });
for (const name of cardFamilyDesignSystemFiles) copyFileSync(join(root, 'web', 'design-system', name), join(docsDir, 'design-system', name));
copyFileSync(join(root, 'web', 'design-system', 'hapa-card-forms.css'), join(docsDir, 'design-system', 'hapa-card-forms.css'));
if (existsSync(screenshotSource)) {
  copyFileSync(screenshotSource, screenshotTarget);
}

const payload = sanitize({
  ok: true,
  generated_at: new Date().toISOString(),
  repo: {
    name: 'hapa-catalog-node',
    github_url: 'https://github.com/calderwong/hapa-catalog-node',
    pages_url: 'https://calderwong.github.io/hapa-catalog-node/',
    live_local_url: 'http://127.0.0.1:8770',
    mode: 'static GitHub Pages snapshot'
  },
  health: core.health(),
  summary: core.summary().summary,
  capabilities: {
    supported_operations: capabilities.supported_operations,
    endpoints: capabilities.endpoints,
    cli_commands: core.cliCommandCatalog(),
    web_controls: core.webControlCatalog()
  },
  agent_network: {
    contract: agentDemoCore.operatorShellContract(),
    company: agentDemo.company,
    shells: agentDemoCore.listOperatorShells().shells,
    scopes: agentDemo.scopes,
    lattice: agentDemo.lattice,
    commercial_records: agentDemo.commercial.records,
    items: agentDemoCore.listItems({ limit: 100 }).items,
    inventory: agentDemoCore.inventory({ limit: 100 }).positions,
    authority_rules: agentDemo.authority_capital.rules,
    budget_accounts: agentDemo.authority_capital.accounts,
    signals: agentDemo.signals.definitions,
    signal_observations: agentDemo.signals.observations,
    signal_subscriptions: agentDemo.signals.subscriptions,
    signal_deliveries: agentDemo.signals.deliveries.deliveries,
    autonomy_programs: agentDemo.autonomy.programs,
    autonomy_replays: agentDemo.autonomy.runs,
    autonomy_stage_events: agentDemo.autonomy.stage_events,
    market_facts: agentDemo.market_intelligence.facts,
    market_theses: agentDemo.market_intelligence.theses,
    market_briefings: agentDemo.market_intelligence.briefings,
    shell_forecasts: agentDemoCore.shellForecastRuns().runs,
    shell_opportunities: agentDemo.shell_forecasting.opportunities,
    shell_forecast_aggregate: agentDemo.shell_forecasting.aggregate,
    shell_forecast_backtests: agentDemo.shell_forecasting.backtests,
    action_contracts: [agentDemo.governed_actions.contract],
    action_runs: agentDemo.governed_actions.runs,
    action_receipts: agentDemo.governed_actions.receipts,
    inventory_purchase_plans: agentDemo.inventory_purchasing.plans,
    commercial_proposal_packs: agentDemo.proposal_packs.packs,
    councils: agentDemo.councils.councils,
    council_sessions: agentDemo.councils.sessions,
    capital_allocation_scenarios: agentDemo.capital_allocation.scenarios,
    outcomes: agentDemo.outcomes_scorecards.outcomes,
    agent_scorecards: agentDemo.outcomes_scorecards.scorecards,
    earned_autonomy_evaluations: agentDemo.outcomes_scorecards.evaluations,
    daily_briefs: agentDemo.daily_briefs.briefs,
    evidence_examples: [
      agentDemoCore.explainEvidence({ entity_type: 'market_fact', id: 'market-fact-demo-west-share' }),
      agentDemoCore.explainEvidence({ entity_type: 'shell_forecast', id: 'shell-forecast-demo-cascadia-v1' }),
      agentDemoCore.explainEvidence({ entity_type: 'proposal_pack', id: 'proposal-pack-demo-media-summit-v1' }),
      agentDemoCore.explainEvidence({ entity_type: 'allocation_scenario', id: 'allocation-demo-atlas-q3-content-priority-v1' }),
      agentDemoCore.explainEvidence({ entity_type: 'action_run', id: 'action-run-demo-success' }),
      agentDemoCore.explainEvidence({ entity_type: 'outcome', id: 'outcome-demo-transfer-success-v1' })
    ],
    action_inbox: agentDemo.action_inbox.items,
    action_inbox_batch_preview: agentDemo.action_inbox.batch_preview,
    digests: agentDemo.notifications.digests,
    retail_adapter_profiles: agentDemo.retail_adapters.profiles,
    retail_adapter_runs: agentDemo.retail_adapters.runs,
    logistics_exceptions: agentDemo.retail_adapters.exceptions,
    sourcing_templates: [agentDemo.sourcing.template],
    sourcing_events: [agentDemo.sourcing.event],
    marketplace_packages: agentDemo.marketplace.packages,
    marketplace_installs: agentDemoCore.shellPackageInstalls().installs,
    a2a_agent_cards: [agentDemoCore.a2aAgentCard('agent-demo-cascadia').agentCard],
    a2a_tasks: agentDemoCore.a2aTasks().tasks,
    federation_tenants: agentDemo.federation.tenants,
    federation_agreements: agentDemo.federation.agreements,
    federation_artifacts: agentDemo.federation.artifacts,
    federation_budgets: [agentDemo.federation.delegated_budget],
    federation_actions: [agentDemo.federation.action],
    agent_costs: agentDemo.economics.costs,
    agent_economic_scorecards: agentDemo.economics.scorecards,
    agent_retirements: agentDemo.economics.retirements,
    lovable_contract: agentDemoCore.lovableWorkspacesContract(),
    identity_scope_map: agentDemoCore.agentIdentityScopeMap(),
    onboarding_plans: agentDemoCore.onboardingPlans().plans,
    operating_rooms: agentDemoCore.agentOperatingRooms().rooms,
    council_decision_rooms: agentDemoCore.councilDecisionRooms().rooms,
    budget_spend_cockpit: agentDemoCore.budgetSpendCockpit(),
    scenario_sandbox: agentDemoCore.scenarioSandbox().scenarios,
    outcome_stories: agentDemoCore.businessOutcomeStories().stories,
    golden_path: agentDemo.golden_path,
    truth_class: agentDemo.truth_class,
    production_credit: agentDemo.production_credit
  },
  items,
  item_master: itemMaster,
  selected_item: selectedItem,
  inventory: core.inventory({ limit: 120 }).positions,
  forecast_runs: core.store.listForecastRuns().slice(0, 40),
  forecast_dashboard: forecastDashboard,
  forecast_dashboards: forecastDashboards,
  forecast_experimentation: forecastExperimentation,
  market: {
    snapshots: marketPrices.snapshots,
    points: marketPrices.points,
    summary: marketPrices.summary,
    listings: marketListing.listings,
    media: marketListing.media,
    listing_summary: marketListing.summary
  },
  hapa: {
    cards: core.hapaCards({ limit: 200 }).cards,
    placements: core.cardPlacements({ limit: 300 }).placements,
    processes: core.hapaProcesses({ limit: 100 }).processes,
    decision_runs: core.hapaDecisionRuns({ limit: 50 }).runs
  },
  card_commerce: {
    mode: 'static fixture snapshot; writes unsupported',
    production_credit: false,
    summary: cardCatalog.summary,
    sampled_product_count: sampledCardProducts.length,
    total_product_count: cardCatalog.products.length,
    products: sampledCardProducts,
    collections: cardCatalog.groups.filter(group => group.group_type === 'collection').map(group => ({ id: group.group_id, label: group.label, members: group.memberships.length })),
    quarantine: cardCatalog.quarantine,
    manifest: cardCatalog.manifest
  },
  board: compactBoard(board),
  ops: compactOps(ops),
  docs,
  demo_fixture: {
    source: demoFixture.source,
    count: demoFixture.count,
    diversity: core.demoCatalogDiversity(demoFixture.records)
  },
  screenshot: existsSync(screenshotTarget) ? 'assets/hapa-catalog-board-drained.png' : ''
});

writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(JSON.stringify({
  ok: true,
  output: 'docs/demo-data.json',
  items: payload.items.length,
  board: payload.board.summary,
  docs: payload.docs.length,
  screenshot: payload.screenshot || null
}, null, 2));
agentDemoCore.close();
core.close();
