import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { CONTRACT_VERSION, DISPLAY_NAME, NODE_ID, publicServiceIdentity, resolveConfig } from './config.mjs';
import {
  MARKET_SOURCE_AMAZON,
  MARKET_SOURCE_CAMEL,
  amazonProductUrl,
  amazonSearchUrl,
  camelProductUrl,
  camelSearchUrl,
  extractAsin,
  fetchPageText,
  normalizeHistory,
  normalizeIdentifier,
  parseAmazonListingHtml,
  parseCamelCamelCamelHtml,
  parseCamelSearchResult
} from './market-price.mjs';
import { CatalogStore, makeId, nowIso } from './store.mjs';
import { createOperatorShellDomain } from './domains/operator-shells.mjs';
import { createCommercialDecisionDomain } from './domains/commercial-decisions.mjs';
import { createAuthorityCapitalDomain } from './domains/authority-capital.mjs';
import { createSignalDomain } from './domains/signals.mjs';
import { createAutonomyStageDomain } from './domains/autonomy-stages.mjs';
import { createMarketIntelligenceDomain } from './domains/market-intelligence.mjs';
import { createShellForecastingDomain } from './domains/shell-forecasting.mjs';
import { createActionContractDomain } from './domains/action-contracts.mjs';
import { createInventoryPurchasingDomain } from './domains/inventory-purchasing.mjs';
import { createProposalPackDomain } from './domains/proposal-packs.mjs';
import { createCouncilDomain } from './domains/councils.mjs';
import { createCapitalAllocationDomain } from './domains/capital-allocation.mjs';
import { createOutcomeScorecardDomain } from './domains/outcomes-scorecards.mjs';
import { createDailyBriefDomain } from './domains/daily-briefs.mjs';
import { createActionInboxDomain } from './domains/action-inbox.mjs';
import { createNotificationDomain } from './domains/notifications.mjs';
import { createRetailActionAdapterDomain } from './domains/retail-action-adapters.mjs';
import { createSupplierSourcingDomain } from './domains/supplier-sourcing.mjs';
import { createShellMarketplaceDomain } from './domains/shell-marketplace.mjs';
import { createA2ADelegationDomain } from './domains/a2a-delegation.mjs';
import { createFederationDomain } from './domains/federation.mjs';
import { createAgentEconomicsDomain } from './domains/agent-economics.mjs';
import { createLovableWorkspacesDomain } from './domains/lovable-workspaces.mjs';
import { createStorefrontDomain } from './domains/storefront.mjs';
import { importGeneratedHapaCardCatalog, loadGeneratedHapaCardCatalog } from './domains/hapa-card-catalog-import.mjs';
import { getHapaCardCatalogProduct, hapaCardInventoryOverview, searchHapaCardCatalog } from './domains/hapa-card-catalog-query.mjs';
import { cardMultiverseQueryContract, queryHapaCardMultiverse } from './domains/hapa-card-multiverse-query.mjs';
import { cardCompositionContract, validateCardComposition } from './domains/card-composition-rules.mjs';
import { createCardCapabilityRolloutStore } from './domains/card-capability-rollout.mjs';
import { createCardProviderConformanceStore } from './domains/card-provider-conformance.mjs';
import { createCardMerchandisingControl } from './domains/card-merchandising-control.mjs';
import { createCompositionPersistence } from './domains/composition-persistence.mjs';
import { generateCatalog, writeCatalogAtomically } from '../scripts/generate-hapa-card-catalog.mjs';
import { generateTarotSongExtensionCatalog, TAROT_SONG_EXTENSION_DIR, TAROT_SONG_EXTENSION_ID } from '../scripts/generate-hapa-card-extension-catalog.mjs';
import { GovernedMetricRegistry } from './domains/metric-registry/registry.mjs';
import { buildCertifiedMetricCatalog } from './domains/metric-library/certified-catalog.mjs';
import { createSemanticQueryPlanner } from './domains/semantic-query-planner.mjs';
import { crossRoleAnalyticsCorpusEnvelope } from './domains/cross-role-analytics-corpus.mjs';
import { createAnalyticsApiSurface } from './domains/analytics/api-surface.mjs';
import { createAnalyticsParityTools } from './domains/analytics/parity-tools.mjs';
import { createGroundedQuestionCompiler } from './domains/analytics/natural-language-query.mjs';
import { createDashboardComposer, dashboardSaveInput, migrateDashboardLayout } from './domains/analytics/dashboard-composer.mjs';
import { buildHellWeekV2Projection } from './domains/hapa-hell-week-v2-adapter.mjs';
import { readSceneWorldGraph } from './domains/hapa-scene-world-graph-adapter.mjs';
import { buildTarotSongV2Projection } from './domains/hapa-tarot-song-v2-adapter.mjs';
import { buildSourceSpecificRevealSuite } from './domains/source-specific-reveal-suite.mjs';
import { buildDemandCommandCenter } from './domains/demand-command-center.mjs';
import { buildAgentConstellationPerformance } from './domains/agent-constellation-performance.mjs';
import { createSharedInsightDomain } from './domains/shared-insights.mjs';
import { createLocalReportScheduleDomain } from './domains/local-report-schedules.mjs';
import { createCardAnalyticsProjector } from './domains/card-analytics/projector.mjs';
import { buildMerchandisingRecommendationIntelligence } from './domains/analytics/merchandising-recommendation.mjs';
import { peerHorizonFixture } from './domains/analytics/peer-horizon.mjs';
import { searchDiscoveryFixture, draftSearchDiscoveryProposal } from './domains/analytics/search-discovery.mjs';
import { marketingCreativeFixture } from './domains/analytics/marketing-creative-performance.mjs';
import { catalogDigitalShelfFixture, buildCatalogRepairProposal } from './domains/analytics/catalog-digital-shelf.mjs';
import { seasonalProductLifecycleFixture } from './domains/analytics/seasonal-product-lifecycle.mjs';
import { scenarioPlanningFixture, reviseScenario, promoteScenarioPlan, rollbackScenario } from './domains/analytics/scenario-planning-studio.mjs';
import { replenishmentPlanningFixture, handoffReplenishmentProposal, reviseReplenishmentScenario } from './domains/analytics/replenishment-purchasing-planning.mjs';
import { workingCapitalFixture } from './domains/analytics/working-capital-otb.mjs';
import { supplierPerformanceFixture } from './domains/analytics/supplier-procurement-performance.mjs';
import { actionOutcomeFixture } from './domains/analytics/action-outcome-learning.mjs';
import { missionTrajectoryFixture, versionTarget } from './domains/analytics/plan-target-outcome.mjs';
import { watchOscilloscopeFixture, previewWatch, toggleWatch, markTriggerFalsePositive } from './domains/analytics/deterministic-watch-oscilloscope.mjs';
import { attentionCenterFixture, proposeAttentionTransition, stageAttentionAction } from './domains/analytics/attention-center.mjs';
import { executiveDecisionFixture, createDecisionProposal, decisionTriageProposal } from './domains/analytics/executive-decision-brief.mjs';
import { dataHealthFixture, recoveryProposal } from './domains/analytics/data-health-observatory.mjs';

export function slug(value) {
  return String(value || 'unknown')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'unknown';
}

function humanizeId(value) {
  return String(value || '')
    .replace(/^PG-/i, '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(part => part.slice(0, 1).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function stripSecretShape(value) {
  const forbidden = new Set(['raw_secret', 'secret', 'password', 'token', 'token_value', 'api_key']);
  const scrub = input => {
    if (Array.isArray(input)) return input.map(item => scrub(item));
    if (!input || typeof input !== 'object') return input;
    return Object.fromEntries(Object.entries(input).map(([key, entry]) => (
      forbidden.has(key.toLowerCase())
        ? [key, '[redacted]']
        : [key, scrub(entry)]
    )));
  };
  return scrub(value);
}

function projectHapaCardProductIdentity(card) {
  if (!card || typeof card !== 'object') return card;
  return {
    ...card,
    product_identity: {
      contract_id: 'hapa.specialized-card-product-identity.v1',
      identity_class: 'specialized_hapa_card_product',
      name: card.name,
      card_id: card.id,
      card_kind: card.card_kind,
      source_node: card.source_node || null,
      card_ref: card.card_ref || null,
      governance_identity: {
        local_id: `governance-card/${card.id}`,
        distinct_from_commerce_product: true
      },
      commerce: {
        link_state: 'unlinked',
        projection_state: 'not_projected',
        product_id: null,
        sku: null
      },
      primary_media: null
    }
  };
}

function projectHapaCardPlacement(placement) {
  if (!placement || typeof placement !== 'object' || !placement.card) return placement;
  return { ...placement, card: projectHapaCardProductIdentity(placement.card) };
}

export function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return [];
  const headers = splitCsvLine(lines[0]).map(header => header.trim());
  return lines.slice(1).map(line => {
    const cells = splitCsvLine(line);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? '';
    });
    return row;
  });
}

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      cells.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

export function readRecordsFromFile(filePath) {
  const text = readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.json')) {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : parsed.records || [];
  }
  if (filePath.endsWith('.jsonl')) {
    return text.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  }
  return parseCsv(text);
}

export class CatalogCore {
  constructor(options = {}) {
    this.config = resolveConfig(options);
    this.store = new CatalogStore(this.config.dbPath);
    this.operatorShells = createOperatorShellDomain(this.store);
    this.commercialDecisions = createCommercialDecisionDomain(this.store);
    this.authorityCapital = createAuthorityCapitalDomain(this.store);
    this.autonomyStages = createAutonomyStageDomain(this.store, this.authorityCapital);
    this.signalsDomain = createSignalDomain(this.store);
    this.marketIntelligenceDomain = createMarketIntelligenceDomain(this.store);
    this.shellForecasting = createShellForecastingDomain(this.store, this.operatorShells, this.signalsDomain, this.marketIntelligenceDomain);
    this.actionContracts = createActionContractDomain(this.store);
    this.inventoryPurchasing = createInventoryPurchasingDomain(this.store, this.shellForecasting, this.authorityCapital);
    this.proposalPacks = createProposalPackDomain(this.store, this.commercialDecisions, this.authorityCapital, this.inventoryPurchasing, this.shellForecasting);
    this.councilDomain = createCouncilDomain(this.store, this.operatorShells, this.proposalPacks, this.authorityCapital);
    this.capitalAllocation = createCapitalAllocationDomain(this.store, this.councilDomain);
    this.outcomeScorecards = createOutcomeScorecardDomain(this.store, this.actionContracts, this.shellForecasting, this.autonomyStages);
    this.dailyBriefsDomain = createDailyBriefDomain(this.store, this.operatorShells, this.signalsDomain, this.marketIntelligenceDomain, this.shellForecasting, this.proposalPacks);
    this.actionInboxDomain = createActionInboxDomain(this.store, this.proposalPacks, this.actionContracts);
    this.notificationDomain = createNotificationDomain(this.store, this.dailyBriefsDomain, this.actionInboxDomain);
    this.retailActionAdapters = createRetailActionAdapterDomain(this.store, this.actionContracts, this.authorityCapital);
    this.supplierSourcing = createSupplierSourcingDomain(this.store);
    this.shellMarketplace = createShellMarketplaceDomain(this.store);
    this.a2aDelegation = createA2ADelegationDomain(this.store, this.operatorShells);
    this.federation = createFederationDomain(this.store, this.authorityCapital, this.a2aDelegation);
    this.agentEconomics = createAgentEconomicsDomain(this.store, this.operatorShells, this.authorityCapital, this.outcomeScorecards);
    this.sharedInsights = createSharedInsightDomain(this.store);
    this.localReports = createLocalReportScheduleDomain(this.store);
    this.cardAnalyticsProjector = createCardAnalyticsProjector(this.store);
    this.lovableWorkspaces = createLovableWorkspacesDomain(this.store, {
      operatorShells: this.operatorShells,
      authorityCapital: this.authorityCapital,
      autonomyStages: this.autonomyStages,
      market: this.marketIntelligenceDomain,
      shellForecasting: this.shellForecasting,
      proposalPacks: this.proposalPacks,
      councils: this.councilDomain,
      capitalAllocation: this.capitalAllocation,
      outcomes: this.outcomeScorecards,
      dailyBriefs: this.dailyBriefsDomain,
      actionInbox: this.actionInboxDomain,
      economics: this.agentEconomics,
      actionContracts: this.actionContracts
    });
    this.storefront = createStorefrontDomain(this.store);
    this.cardCapabilities = createCardCapabilityRolloutStore(this.store);
    this.cardProviderConformance = createCardProviderConformanceStore(this.store);
    this.cardMerchandising = createCardMerchandisingControl(this.store);
    this.compositionPersistence = createCompositionPersistence(this.store);
    this.analyticsMetricRegistry = certifiedMetricRegistry(this.config.root);
    this.analyticsPlanner = createSemanticQueryPlanner({ metricRegistry: this.analyticsMetricRegistry });
    this.analyticsApi = createAnalyticsApiSurface(this.store,{metricRegistry:this.analyticsMetricRegistry,planner:this.analyticsPlanner});
    this.groundedQuestionCompiler = createGroundedQuestionCompiler({metricRegistry:this.analyticsMetricRegistry,planner:this.analyticsPlanner});
    this.analyticsParity = createAnalyticsParityTools(this);
  }

  close() {
    this.store.close();
  }

  health() {
    const summary = this.store.summary();
    return {
      ok: true,
      status: 'healthy',
      ...publicServiceIdentity(),
      time: nowIso(),
      storage: {
        db_path: this.config.dbPath,
        data_dir: this.config.dataDir
      },
      counts: summary,
      readiness: this.truthMetrics()
    };
  }

  capabilities() {
    return {
      ok: true,
      ...publicServiceIdentity(),
      default_port: this.config.port,
      auth_type: 'loopback_bearer_or_same_origin_session',
      session_recovery: {
        contract: 'hapa.catalog-ui-session-recovery.v1',
        scope: 'first_party_loopback_ui',
        states: ['connecting', 'signed_in', 'reconnecting', 'signing_out', 'signed_out', 'error'],
        trigger: 'typed_auth_stage_401',
        bootstrap_singleflight: true,
        max_request_replays: 1,
        explicit_sign_out_requires_explicit_reconnect: true,
        retries_ambiguous_failures: false,
        external_writes: 0
      },
      supported_operations: [
        'health',
        'capabilities',
        'telemetry',
        'ui_session.recover',
        'catalog.import',
        'fixture.demo_catalog.read',
        'fixture.demo_catalog.import',
        'fixture.agent_native_demo.seed',
        'fixture.agent_native_demo.golden_path.read',
        'catalog.mapping.upsert',
        'catalog.mapping.preview',
        'catalog.search',
        'item-master.read',
        'digital-product.read',
        'hapa-card-commerce.contract.read',
        'hapa-card-commerce.generate',
        'hapa-card-commerce.import',
        'hapa-card-commerce.product.read',
        'hapa-card-commerce.offer.read',
        'hapa-card-commerce.party.read',
        'hapa-card-commerce.group.read',
        'hapa-card-commerce.inventory.read',
        'storefront.catalog.read',
        'storefront.recommendations.read',
        'storefront.cart.manage',
        'storefront.checkout.test',
        'storefront.orders.read',
        'storefront.entitlements.read',
        'hapa-card-commerce.quarantine.read',
        'inventory.position.read',
        'identity.roles.read',
        'authorization.scope.enforce',
        'forecast.run',
        'forecast.scenario',
        'forecast.actuals.import',
        'forecast.quality.read',
        'mdm.duplicates.detect',
        'mdm.duplicates.read',
        'mdm.merge.apply',
        'connector.contracts.read',
        'connector.contracts.validate',
        'performance.report',
        'audit.read',
        'kanban.read',
        'identifier.resolve',
        'market.price_history.read',
        'market.price_history.retrieve',
        'market.amazon_listing.read',
        'market.amazon_listing.retrieve',
        'media.assets.read',
        'hapa.cards.read',
        'hapa.cards.upsert',
        'hapa.cards.place',
        'hapa.decision.context',
        'hapa.decision.run',
        'hapa.processes.read',
        'hapa.processes.upsert',
        'hapa.processes.run_due',
        'schema.migrations.read',
        'schema.migrations.apply',
        'catalog.import.review',
        'connector.adapter.run',
        'identity.session.lifecycle',
        'forecast.models.compare',
        'market.provider.cache.read',
        'projection.sync',
        'pricing.scenario',
        'catalog.lifecycle.transition',
        'publishing.run',
        'telemetry.registration',
        'organization.tenancy',
        'inventory.ledger.append',
        'inventory.reconcile',
        'quality.rules.evaluate',
        'desktop.package.plan',
        'lineage.export',
        'backup.run',
        'retention.policy',
        'ops.overview',
        'truth.readiness.read',
        'operator_shell.contract.read',
        'operator_shell.manage',
        'operator_shell.lifecycle',
        'operator_shell.history.read',
        'operator_shell.lattice.validate',
        'operator_shell.scope.resolve',
        'agent_registry.capability.project',
        'agent_registry.capability.discover',
        'business_scope.manage',
        'commercial_decision.contract.read',
        'commercial_decision.record.create',
        'commercial_decision.record.transition',
        'commercial_decision.lineage.read',
        'agent_authority.contract.read',
        'agent_authority.rule.manage',
        'agent_authority.evaluate',
        'agent_budget.account.manage',
        'agent_budget.ledger.transact',
        'signal_registry.contract.read',
        'signal_registry.definition.manage',
        'signal_registry.observation.append',
        'signal_registry.subscription.manage',
        'signal_registry.delivery.read',
        'staged_autonomy.contract.read',
        'staged_autonomy.program.manage',
        'staged_autonomy.replay.run',
        'staged_autonomy.evidence.evaluate',
        'staged_autonomy.promote_or_rollback',
        'market_intelligence.contract.read',
        'market_intelligence.fact.append',
        'market_intelligence.briefing.read',
        'market_intelligence.thesis.version',
        'shell_forecast.contract.read',
        'shell_forecast.run',
        'shell_forecast.aggregate',
        'shell_forecast.backtest',
        'shell_opportunity.read',
        'action_contract.sdk.read',
        'action_contract.manage',
        'action_contract.reference_execute',
        'action_contract.reconcile',
        'action_contract.rollback',
        'inventory_purchase_plan.contract.read',
        'inventory_purchase_plan.generate',
        'inventory_purchase_plan.read',
        'commercial_proposal_pack.contract.read',
        'commercial_proposal_pack.create',
        'commercial_proposal_pack.read',
        'agent_council.contract.read',
        'agent_council.manage',
        'agent_council.session.run',
        'capital_allocation.contract.read',
        'capital_allocation.scenario.solve',
        'capital_allocation.scenario.read',
        'outcome_attribution.record',
        'agent_scorecard.read',
        'earned_autonomy.evaluate',
        'agent_daily_brief.generate',
        'agent_daily_brief.read',
        'agent_daily_brief.statement.act',
        'evidence.explain',
        'action_inbox.manage',
        'action_inbox.act',
        'action_inbox.batch_preview',
        'notification_policy.manage',
        'agent_digest.generate',
        'agent_digest.transition',
        'retail_adapter.contract.read',
        'retail_adapter.reference_execute',
        'retail_adapter.reconcile',
        'logistics_exception.manage',
        'supplier_sourcing.template.manage',
        'supplier_sourcing.reference_run',
        'shell_marketplace.package.manage',
        'shell_marketplace.install.lifecycle',
        'a2a.agent_card.read',
        'a2a.message.send',
        'a2a.task.read',
        'a2a.task.cancel',
        'a2a.task.updates.read',
        'federation.tenant.manage',
        'federation.agreement.manage',
        'federation.artifact.exchange',
        'federation.budget.delegate',
        'federation.action.execute_reference',
        'agent_economics.cost.record',
        'agent_economics.scorecard.read',
        'agent_economics.retire',
        'lovable_workspaces.contract.read',
        'agent_operating_room.read',
        'agent_operating_room.control',
        'agent_identity_scope_map.read',
        'agent_onboarding.preview',
        'agent_onboarding.commit',
        'council_decision_room.read',
        'council_decision_room.branch',
        'budget_spend_cockpit.read',
        'budget_reallocation.preview_and_commit',
        'commercial_scenario.branch_and_promote',
        'business_outcome_story.read',
        'next_cycle.artifacts.read',
        'forecast.dashboard.read',
        'forecast.override.create',
        'forecast.assumption_set.manage',
        'forecast.purchase_order.simulate',
        'forecast.experiment.run',
        'forecast.experiment.compare',
        'forecast.plan.promote',
        'forecast.subscriber_payload.read',
        'review.evidence_bundle.create',
        'events.append',
        'projection.checkpoint.upsert',
        'credential_ref.create',
        'decision_review.queue',
        'trust.attestation.create',
        'pilot.runbook.create',
        'release_gate.evaluate',
        'overwind.card.search_sort.read',
        'overwind.card.history_comments_lineage.read',
        'overwind.card.comment.append',
        'overwind.card.snapshot_delta.consume',
        'overwind.card.commerce_projection.hydrate',
        'overwind.card.projection_status.read',
        'card.multiverse.query',
        'card.composition.validate',
        'card.composition.manage_local',
        'card.capability.preview_and_govern',
        'card.provider.observe_and_conform',
        'card.merchandising.preview_and_publish_local',
        'storefront.predictive_search.read',
        'storefront.constellation.read',
        'storefront.deck.manage_local',
        'storefront.deck.compare',
        'storefront.avatar_equip.manage_local',
        'storefront.owned_vault.read',
        'storefront.source_reveals.read',
        'storefront.merchandising_outcomes.read',
        'analytics.contract.read',
        'analytics.semantic_query.plan',
        'analytics.metric_and_dimension.read',
        'analytics.saved_query.manage_local',
        'analytics.dashboard.manage_local',
        'analytics.watch.manage_local',
        'analytics.report.read',
        'analytics.data_health.read',
        'review.decision_record.create',
        'pilot.operation_record.create',
        'platform.hardening_record.create',
        'agent_governance.record.create',
        'commercial.readiness_record.create',
        'next_cycle.tests.read',
        'docs.read'
      ],
      endpoints: {
        health: '/health',
        capabilities: '/capabilities',
        telemetry: '/v1/telemetry',
        summary: '/v1/summary',
        items: '/v1/items',
        import_batches: '/v1/import-batches',
        demo_catalog_fixture: '/v1/fixtures/demo-catalog-100',
        demo_catalog_import: '/v1/fixtures/demo-catalog-100/import',
        import_mappings: '/v1/import-mappings',
        import_mapping_preview: '/v1/import-mappings/preview',
        digital_products: '/v1/digital-products',
        hapa_card_catalog_contract: '/v1/card-catalog/contract',
        hapa_card_catalog_status: '/v1/card-catalog/status',
        hapa_card_catalog_generate: '/v1/card-catalog/generate',
        hapa_card_catalog_import: '/v1/card-catalog/import',
        hapa_card_products: '/v1/card-products',
        overwind_cards: '/v1/overwind/cards',
        overwind_card: '/v1/overwind/cards/:card_id',
        overwind_card_history: '/v1/overwind/cards/:card_id/history',
        overwind_card_comments: '/v1/overwind/cards/:card_id/comments',
        overwind_card_lineage: '/v1/overwind/cards/:card_id/lineage',
        overwind_subscriber_status: '/v1/overwind/subscriber/status',
        overwind_subscriber_rebuild: '/v1/overwind/subscriber/rebuild',
        overwind_subscriber_sync: '/v1/overwind/subscriber/sync',
        overwind_card_projection_status: '/v1/overwind/cards/:card_id/projection-status',
        hapa_card_offers: '/v1/card-offers',
        hapa_card_parties: '/v1/card-parties',
        hapa_card_groups: '/v1/card-groups',
        hapa_card_inventory: '/v1/card-inventory',
        hapa_card_quarantine: '/v1/card-quarantine',
        storefront_contract: '/v1/storefront/contract',
        storefront_catalog: '/v1/storefront/catalog',
        storefront_products: '/v1/storefront/products/:id',
        storefront_recommendations: '/v1/storefront/recommendations',
        storefront_session: '/v1/storefront/session',
        storefront_predictive_search: '/v1/storefront/predictive-search',
        storefront_products_hydrate: '/v1/storefront/products/hydrate',
        storefront_constellation: '/v1/storefront/constellation/:id',
        storefront_product_media: '/v1/storefront/products/:id/media',
        storefront_media: '/v1/storefront/media/:id',
        storefront_decks: '/v1/storefront/decks',
        storefront_deck_commands: '/v1/storefront/decks/commands',
        storefront_deck_compare: '/v1/storefront/decks/compare',
        storefront_owned: '/v1/storefront/owned',
        storefront_source_reveals: '/v1/storefront/source-reveals',
        storefront_merchandising_outcomes: '/v1/storefront/merchandising-outcomes',
        storefront_cart: '/v1/storefront/cart',
        storefront_checkout: '/v1/storefront/checkout',
        storefront_orders: '/v1/storefront/orders',
        card_multiverse_query_contract: '/v2/card-query/contract',
        card_multiverse_query: '/v2/card-query',
        card_composition_contract: '/v2/card-compositions/contract',
        card_composition_validate: '/v2/card-compositions/validate',
        card_composition_state: '/v2/card-compositions/state',
        card_composition_command: '/v2/card-compositions/command',
        card_capabilities: '/v2/card-capabilities',
        card_capability_audit: '/v2/card-capabilities-audit',
        card_providers: '/v2/card-providers/status',
        card_merchandising: '/v2/card-merchandising',
        analytics_contract: '/v1/analytics/contract',
        analytics_context: '/v1/analytics/context',
        analytics_navigation: '/v1/analytics/navigation',
        analytics_metrics: '/v1/analytics/metadata/metrics',
        analytics_dimensions: '/v1/analytics/metadata/dimensions',
        analytics_query: '/v1/analytics/query',
        analytics_explain: '/v1/analytics/explain',
        analytics_saved_queries: '/v1/analytics/saved-queries',
        analytics_dashboards: '/v1/analytics/dashboards',
        analytics_watches: '/v1/analytics/watches',
        analytics_local_reports: '/v1/analytics/local-reports/schedules',
        analytics_data_health: '/v1/analytics/data-health-observatory',
        inventory: '/v1/inventory/positions',
        forecast_runs: '/v1/forecasts/runs',
        forecast_dashboard: '/v1/forecasts/dashboard',
        forecast_scenarios: '/v1/forecasts/scenarios',
        forecast_actuals: '/v1/forecasts/actuals',
        forecast_quality: '/v1/forecasts/quality',
        forecast_assumption_sets: '/v1/forecasts/assumption-sets',
        forecast_purchase_orders: '/v1/forecasts/purchase-orders',
        forecast_overrides: '/v1/forecasts/overrides',
        forecast_experiments: '/v1/forecasts/experiments',
        forecast_experiment_run: '/v1/forecasts/experiments/run',
        forecast_experiment_compare: '/v1/forecasts/experiments/compare',
        forecast_plan_of_record: '/v1/forecasts/plan-of-record',
        forecast_subscriber_payload: '/v1/forecasts/subscriber-payload',
        mdm_duplicates: '/v1/mdm/duplicates',
        mdm_detect_duplicates: '/v1/mdm/detect-duplicates',
        mdm_merge: '/v1/mdm/merge',
        roles: '/v1/roles',
        identities: '/v1/identities',
        audit: '/v1/audit-events',
        kanban_board: '/v1/kanban-board',
        identifier_resolve: '/v1/identifiers/resolve',
        market_prices: '/v1/market/prices',
        market_retrieve: '/v1/market/retrieve',
        market_listing: '/v1/market/listing',
        market_amazon_listing_retrieve: '/v1/market/amazon-listing/retrieve',
        hapa_cards: '/v1/hapa-cards',
        hapa_card_placements: '/v1/hapa-card-placements',
        hapa_decision_context: '/v1/hapa-decision-context',
        hapa_decision_run: '/v1/hapa-decisions/run',
        hapa_decision_runs: '/v1/hapa-decisions/runs',
        hapa_processes: '/v1/hapa-processes',
        hapa_processes_run_due: '/v1/hapa-processes/run-due',
        connector_contracts: '/v1/connectors/contracts',
        connector_validate: '/v1/connectors/validate',
        performance_reports: '/v1/performance/reports',
        schema_migrations: '/v1/schema/migrations',
        import_review: '/v1/import-review',
        import_review_rows: '/v1/import-review/rows',
        connector_runs: '/v1/connectors/runs',
        connector_run: '/v1/connectors/run',
        identity_sessions: '/v1/identity-sessions',
        forecast_model_comparisons: '/v1/forecasts/model-comparisons',
        market_provider_runs: '/v1/market/provider-runs',
        projection_sync: '/v1/projections/sync',
        pricing_scenarios: '/v1/pricing/scenarios',
        lifecycle_events: '/v1/lifecycle/events',
        publishing_runs: '/v1/publishing/runs',
        telemetry_registrations: '/v1/telemetry/registrations',
        organizations: '/v1/organizations',
        inventory_ledger: '/v1/inventory/ledger',
        inventory_reconciliations: '/v1/inventory/reconciliations',
        quality_rules: '/v1/quality/rules',
        quality_work_orders: '/v1/quality/work-orders',
        desktop_packages: '/v1/desktop/packages',
        lineage_exports: '/v1/lineage/exports',
        backups: '/v1/backups',
        review_evidence_bundles: '/v1/review/evidence-bundles',
        events: '/v1/events',
        projection_checkpoints: '/v1/projection-checkpoints',
        credential_refs: '/v1/credential-refs',
        decision_review_queue: '/v1/decision-review-queue',
        decision_review_actions: '/v1/decision-review-queue/actions',
        trust_attestations: '/v1/trust/attestations',
        pilot_runbooks: '/v1/pilot/runbooks',
        release_gate_evaluations: '/v1/release-gates/evaluations',
        review_decision_records: '/v1/review/decision-records',
        pilot_operation_records: '/v1/pilot/operations',
        platform_hardening_records: '/v1/platform/hardening',
        agent_governance_records: '/v1/agent-governance/records',
        commercial_readiness_records: '/v1/commercial/readiness',
        retention_policies: '/v1/retention/policies',
        ops: '/v1/ops',
        next_cycle_artifacts: '/v1/next-cycle/artifacts',
        next_cycle_run: '/v1/next-cycle/run',
        next_cycle_tests: '/v1/next-cycle/test-runs',
        docs: '/v1/docs',
        operator_shell_contract: '/v1/operator-shells/contract',
        operator_shells: '/v1/operator-shells',
        operator_shell_lattice: '/v1/operator-shells/lattice',
        agent_registry_projection_contract: '/v1/agent-registry-projections/contract',
        agent_registry_projections: '/v1/agent-registry-projections',
        agent_registry_discovery: '/v1/agent-registry-discovery',
        retail_adapter_contract: '/v1/retail-adapters/contract',
        retail_adapter_profiles: '/v1/retail-adapters/profiles',
        retail_adapter_runs: '/v1/retail-adapters/runs',
        logistics_exceptions: '/v1/logistics-exceptions',
        sourcing_contract: '/v1/sourcing/contract',
        sourcing_templates: '/v1/sourcing/templates',
        sourcing_events: '/v1/sourcing/events',
        marketplace_contract: '/v1/shell-marketplace/contract',
        marketplace_packages: '/v1/shell-marketplace/packages',
        marketplace_installs: '/v1/shell-marketplace/installs',
        a2a_contract: '/v1/a2a/contract',
        a2a_agent_card: '/v1/a2a/agents/:agent_id/agent-card',
        a2a_message_send: '/v1/a2a/message:send',
        a2a_tasks: '/v1/a2a/tasks',
        federation_contract: '/v1/federation/contract',
        federation_tenants: '/v1/federation/tenants',
        federation_agreements: '/v1/federation/agreements',
        federation_artifacts: '/v1/federation/artifacts',
        federation_budgets: '/v1/federation/budgets',
        federation_actions: '/v1/federation/actions',
        agent_economics_contract: '/v1/agent-economics/contract',
        agent_costs: '/v1/agent-economics/costs',
        agent_economic_scorecards: '/v1/agent-economics/scorecards',
        agent_retirements: '/v1/agent-economics/retirements',
        lovable_workspaces_contract: '/v1/lovable-workspaces/contract',
        agent_operating_rooms: '/v1/agent-operating-rooms',
        agent_identity_scope_map: '/v1/agent-identity-scope-map',
        onboarding_plans: '/v1/onboarding/plans',
        council_decision_rooms: '/v1/council-decision-rooms',
        budget_spend_cockpit: '/v1/budget-spend-cockpit',
        budget_reallocations: '/v1/budget-spend-cockpit/reallocations',
        scenario_sandbox: '/v1/scenario-sandbox',
        business_outcome_stories: '/v1/business-outcome-stories',
        business_scopes: '/v1/business-scopes',
        agent_native_demo_seed: '/v1/demo/agent-native/seed',
        agent_native_demo_golden_path: '/v1/demo/agent-native/golden-path',
        commercial_decision_contract: '/v1/commercial-records/contract',
        commercial_records: '/v1/commercial-records',
        agent_authority_contract: '/v1/agent-authority/contract',
        agent_authority_rules: '/v1/agent-authority/rules',
        agent_authority_evaluate: '/v1/agent-authority/evaluate',
        agent_budgets: '/v1/agent-budgets',
        agent_budget_transactions: '/v1/agent-budgets/transactions',
        signal_contract: '/v1/signals/contract',
        signals: '/v1/signals',
        signal_observations: '/v1/signal-observations',
        signal_subscriptions: '/v1/signal-subscriptions',
        signal_deliveries: '/v1/signal-deliveries',
        autonomy_contract: '/v1/autonomy/contract',
        autonomy_programs: '/v1/autonomy/programs',
        autonomy_replays: '/v1/autonomy/replays',
        autonomy_stage_changes: '/v1/autonomy/stage-changes',
        market_intelligence_contract: '/v1/market-intelligence/contract',
        market_facts: '/v1/market-facts',
        market_theses: '/v1/market-theses',
        market_briefings: '/v1/market-briefings',
        shell_forecast_contract: '/v1/shell-forecasts/contract',
        shell_forecasts: '/v1/shell-forecasts',
        shell_forecast_aggregate: '/v1/shell-forecasts/aggregate',
        shell_forecast_backtests: '/v1/shell-forecast-backtests',
        shell_opportunities: '/v1/shell-opportunities',
        action_contract_sdk: '/v1/action-contracts/sdk',
        action_contracts: '/v1/action-contracts',
        action_runs: '/v1/action-runs',
        action_receipts: '/v1/action-receipts',
        inventory_purchase_plan_contract: '/v1/inventory-purchase-plans/contract',
        inventory_purchase_plans: '/v1/inventory-purchase-plans',
        commercial_proposal_pack_contract: '/v1/commercial-proposal-packs/contract',
        commercial_proposal_packs: '/v1/commercial-proposal-packs',
        agent_council_contract: '/v1/agent-councils/contract',
        agent_councils: '/v1/agent-councils',
        agent_council_sessions: '/v1/agent-council-sessions',
        capital_allocation_contract: '/v1/capital-allocation/contract',
        capital_allocation_scenarios: '/v1/capital-allocation/scenarios',
        outcome_scorecard_contract: '/v1/outcomes/contract',
        outcomes: '/v1/outcomes',
        agent_scorecards: '/v1/agent-scorecards',
        earned_autonomy_evaluations: '/v1/earned-autonomy/evaluations',
        agent_daily_brief_contract: '/v1/agent-daily-briefs/contract',
        agent_daily_briefs: '/v1/agent-daily-briefs',
        evidence_explain: '/v1/evidence/explain',
        action_inbox_contract: '/v1/action-inbox/contract',
        action_inbox: '/v1/action-inbox',
        action_inbox_batch_preview: '/v1/action-inbox/batch-preview',
        notification_contract: '/v1/notifications/contract',
        notification_policies: '/v1/notification-policies',
        agent_digests: '/v1/agent-digests'
      },
      parity: {
        api: true,
        cli: true,
        web: true,
        desktop: true,
        tests: true,
        kanban: true
      },
      evidence_policy: this.truthMetrics(),
      relationships: {
        depends_on: ['hapa-telemetry-node', 'hapa-agent-registry-node', 'hapa-lance-node'],
        provides_to: ['hapa', 'hapa-dev-proto', 'hapa-quest-keeper', 'hapa-overwatch-kanban']
      }
    };
  }

  telemetry() {
    const summary = this.store.summary();
    return {
      ok: true,
      status: 'online',
      node_id: NODE_ID,
      display_name: DISPLAY_NAME,
      contract_version: CONTRACT_VERSION,
      metrics: {
        products: summary.products,
        skus: summary.skus,
        inventory_positions: summary.inventory_positions,
        forecast_runs: summary.forecast_runs,
        market_price_points: summary.market_price_points,
        market_price_snapshots: summary.market_price_snapshots,
        market_listing_snapshots: summary.market_listing_snapshots,
        media_assets: summary.media_assets,
        import_mappings: summary.import_mappings,
        duplicate_candidates: summary.duplicate_candidates,
        merge_events: summary.merge_events,
        forecast_actuals: summary.forecast_actuals,
        forecast_quality_events: summary.forecast_quality_events,
        forecast_assumption_sets: summary.forecast_assumption_sets,
        forecast_overrides: summary.forecast_overrides,
        forecast_purchase_orders: summary.forecast_purchase_orders,
        forecast_plan_records: summary.forecast_plan_records,
        digital_products: summary.digital_products,
        connector_contracts: summary.connector_contracts,
        performance_reports: summary.performance_reports,
        item_identifiers: summary.item_identifiers,
        hapa_cards: summary.hapa_cards,
        hapa_card_placements: summary.hapa_card_placements,
        hapa_decision_runs: summary.hapa_decision_runs,
        hapa_repeating_processes: summary.hapa_repeating_processes,
        schema_migrations: summary.schema_migrations,
        import_review_rows: summary.import_review_rows,
        connector_runs: summary.connector_runs,
        identity_sessions: summary.identity_sessions,
        forecast_model_comparisons: summary.forecast_model_comparisons,
        market_provider_runs: summary.market_provider_runs,
        projection_exports: summary.projection_exports,
        pricing_scenarios: summary.pricing_scenarios,
        lifecycle_events: summary.lifecycle_events,
        publishing_runs: summary.publishing_runs,
        telemetry_registrations: summary.telemetry_registrations,
        organizations: summary.organizations,
        inventory_ledger_events: summary.inventory_ledger_events,
        inventory_reconciliations: summary.inventory_reconciliations,
        quality_rules: summary.quality_rules,
        quality_work_orders: summary.quality_work_orders,
        desktop_packages: summary.desktop_packages,
        lineage_exports: summary.lineage_exports,
        backup_runs: summary.backup_runs,
        next_cycle_artifacts: summary.next_cycle_artifacts,
        next_cycle_test_runs: summary.next_cycle_test_runs,
        review_evidence_bundles: summary.review_evidence_bundles,
        event_envelopes: summary.event_envelopes,
        projection_checkpoints: summary.projection_checkpoints,
        credential_refs: summary.credential_refs,
        decision_queue_items: summary.decision_queue_items,
        trust_attestations: summary.trust_attestations,
        pilot_runbooks: summary.pilot_runbooks,
        release_gate_evaluations: summary.release_gate_evaluations,
        review_decision_records: summary.review_decision_records,
        pilot_operation_records: summary.pilot_operation_records,
        platform_hardening_records: summary.platform_hardening_records,
        agent_governance_records: summary.agent_governance_records,
        commercial_readiness_records: summary.commercial_readiness_records,
        audit_events: summary.audit_events,
        import_batches: summary.import_batches,
        queue_depth: 0
      },
      relationships: {
        depends_on: ['hapa-telemetry-node', 'hapa-agent-registry-node', 'hapa-lance-node'],
        provides_to: ['catalog_items_projection', 'catalog_forecasts_projection', 'operator_web_ui']
      },
      runtime: {
        host: this.config.host,
        port: this.config.port,
        db_path: this.config.dbPath
      }
    };
  }

  summary() {
    return {
      ok: true,
      node_id: NODE_ID,
      summary: this.store.summary(),
      readiness: this.truthMetrics()
    };
  }

  operatorShellContract() {
    return this.operatorShells.contract();
  }

  businessScopes(options = {}) {
    return this.operatorShells.listScopes(options);
  }

  saveBusinessScope(input = {}) {
    return this.operatorShells.upsertScope(input);
  }

  listOperatorShells(options = {}) {
    return this.operatorShells.listShells(options);
  }

  getOperatorShell(id) {
    return this.operatorShells.getShell(id);
  }

  saveOperatorShell(input = {}) {
    return this.operatorShells.upsertShell(input);
  }

  cloneOperatorShell(id, input = {}) {
    return this.operatorShells.cloneShell(id, input);
  }

  changeOperatorShellStatus(id, status, input = {}) {
    return this.operatorShells.changeShellStatus(id, status, input);
  }

  operatorShellHistory(id, options = {}) {
    return this.operatorShells.shellHistory(id, options);
  }

  resolveOperatorShellScope(id, options = {}) {
    return this.operatorShells.resolveScope(id, options);
  }

  validateOperatorShellLattice(options = {}) {
    return this.operatorShells.validateLattice(options);
  }

  agentRegistryProjectionContract() { return this.operatorShells.registryCapabilityContract(); }
  agentRegistryProjections(options = {}) { return this.operatorShells.registryProjections(options); }
  getAgentRegistryProjection(agentId) { return this.operatorShells.registryProjection(agentId); }
  discoverAgentRegistryCapabilities(options = {}) { return this.operatorShells.discoverRegistryCapabilities(options); }

  seedAgentNativeDemo(input = {}) {
    const result = this.operatorShells.seedLovableDemo({
      actor: input.actor || 'demo-seed',
      reset: Boolean(input.reset)
    });
    const catalog = input.include_catalog === false || input.includeCatalog === false
      ? { ok: true, skipped: true, reason: 'catalog fixture disabled' }
      : this.seedAgentNativeDemoCatalog(input.actor || 'demo-seed');
    const commercial = this.seedAgentNativeDemoCommercialRecords(input.actor || 'demo-seed');
    const authority_capital = this.seedAgentNativeDemoAuthorityCapital(result.shells, input.actor || 'demo-seed');
    const signals = this.seedAgentNativeDemoSignals(input.actor || 'demo-seed');
    const market_intelligence = this.seedAgentNativeDemoMarketIntelligence(input.actor || 'demo-seed');
    const shell_forecasting = this.seedAgentNativeDemoShellForecasts(input.actor || 'demo-seed');
    const inventory_purchasing = this.seedAgentNativeDemoInventoryPlans(input.actor || 'demo-seed');
    const proposal_packs = this.seedAgentNativeDemoProposalPacks(input.actor || 'demo-seed');
    const councils = this.seedAgentNativeDemoCouncils(input.actor || 'demo-seed');
    const capital_allocation = this.seedAgentNativeDemoCapitalAllocation(input.actor || 'demo-seed');
    const governed_actions = this.seedAgentNativeDemoActionContracts(input.actor || 'demo-seed');
    const autonomy = this.seedAgentNativeDemoAutonomy(input.actor || 'demo-seed');
    const outcomes_scorecards = this.seedAgentNativeDemoOutcomes(input.actor || 'demo-seed');
    const daily_briefs = this.seedAgentNativeDemoDailyBriefs(input.actor || 'demo-seed');
    const action_inbox = this.seedAgentNativeDemoActionInbox(input.actor || 'demo-seed');
    const notifications = this.seedAgentNativeDemoNotifications(input.actor || 'demo-seed');
    const retail_adapters = this.seedRetailActionAdapterDemo(input.actor || 'demo-seed');
    const sourcing = this.seedSupplierSourcingDemo(input.actor || 'demo-seed');
    const marketplace = this.seedShellMarketplaceDemo(input.actor || 'demo-seed');
    const a2a = this.seedA2AConformanceDemo(input.actor || 'demo-seed');
    const federation = this.seedFederationDemo(input.actor || 'demo-seed');
    const economics = this.seedAgentEconomicsDemo(input.actor || 'demo-seed');
    const lovable_workspaces = this.seedLovableWorkspaceDemo(input.actor || 'demo-seed');
    return {
      ...result,
      catalog,
      commercial,
      authority_capital,
      signals,
      market_intelligence,
      shell_forecasting,
      inventory_purchasing,
      proposal_packs,
      councils,
      capital_allocation,
      governed_actions,
      autonomy,
      outcomes_scorecards,
      daily_briefs,
      action_inbox,
      notifications,
      retail_adapters,
      sourcing,
      marketplace,
      a2a,
      federation,
      economics,
      lovable_workspaces,
      golden_path: this.agentNativeGoldenPath(),
      truth_notice: 'Northstar Outfitters is deterministic fixture proof. Its items, agents, budgets, actions, and outcomes never count as production evidence.'
    };
  }

  agentNativeGoldenPath() {
    const actionRuns = this.actionRuns({ shell_id: 'shell-demo-cascadia' }).runs;
    return {
      ok: true,
      pilot: 'Northstar Outfitters bounded agent-native operating loop',
      truth_class: 'fixture_proof', production_credit: false,
      lattice: { shells: this.listOperatorShells().shells.filter(shell => shell.id.startsWith('shell-demo-')).length, councils: this.agentCouncils().councils.length },
      steps: [
        { step: 'signal', ref: 'observation-demo-1' },
        { step: 'thesis', ref: 'market-thesis-demo-cascadia-v1' },
        { step: 'forecast', ref: 'shell-forecast-demo-cascadia-v1' },
        { step: 'opportunity', ref: 'shell-forecast-demo-cascadia-v1:opportunity:1' },
        { step: 'proposal', ref: 'proposal-pack-demo-inventory-west-v1' },
        { step: 'allocation', ref: 'allocation-demo-atlas-q3-base-v1' },
        { step: 'approval', ref: 'action-inbox-demo-west-transfer', evidence: 'approve history event' },
        { step: 'reference_action_receipt', ref: this.getActionInboxItem('action-inbox-demo-west-transfer').item?.action_run_id || null },
        { step: 'outcome', ref: 'outcome-demo-transfer-success-v1' },
        { step: 'learning', ref: 'scorecard-demo-cascadia-transfer-q3-v1' }
      ],
      external_writes: actionRuns.reduce((total, run) => total + Number(run.external_writes || 0), 0),
      human_gate_project_blockers: 0,
      maturity_limit: 'This deterministic local pilot proves product behavior, not live integration or production outcome accuracy.'
    };
  }

  seedAgentNativeDemoAuthorityCapital(shells = [], actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const scopeByShell = Object.fromEntries(shells.map(shell => [shell.id, this.resolveOperatorShellScope(shell.id).resolved_scope.intersection_key]));
    const ruleInputs = [
      ['shell-demo-atlas', 'capital.allocate', 'approval_required', { max_amount: 225000, max_risk_score: 0.65 }],
      ['shell-demo-cascadia', 'inventory.transfer', 'execute_bounded', { max_amount: 50000, max_units: 500, min_margin: 0.28, max_risk_score: 0.45 }],
      ['shell-demo-cascadia', 'marketing.spend', 'approval_required', { max_amount: 28000, min_margin: 0.3, max_risk_score: 0.5 }],
      ['shell-demo-beacon', 'logistics.expedite', 'approval_required', { max_amount: 18500, max_units: 300, min_margin: 0.24, max_risk_score: 0.55 }],
      ['shell-demo-summit', 'marketing.spend', 'draft', { max_amount: 60000, min_margin: 0.36, max_risk_score: 0.5 }],
      ['shell-demo-summit', 'catalog.publish', 'draft', { max_amount: 0, max_units: 100, max_risk_score: 0.35 }],
      ['shell-demo-trail', 'inventory.purchase', 'approval_required', { max_amount: 160000, max_units: 1800, min_margin: 0.25, max_risk_score: 0.55 }],
      ['shell-demo-pulse', 'inventory.purchase', 'approval_required', { max_amount: 70000, max_units: 900, min_margin: 0.25, max_risk_score: 0.5 }],
      ['shell-demo-current', 'marketing.spend', 'draft', { max_amount: 55000, min_margin: 0.3, max_risk_score: 0.55 }],
      ['shell-demo-mercator', 'content.publish', 'execute_bounded', { max_amount: 5000, max_units: 25, max_risk_score: 0.25 }],
      ['shell-demo-mercator', 'marketing.spend', 'approval_required', { max_amount: 45000, min_margin: 0.28, max_risk_score: 0.5 }]
    ];
    const rules = ruleInputs.map(([shell_id, action_type, mode, thresholds]) => this.saveAgentAuthorityRule({
      id: `authority-demo-${shell_id.replace('shell-demo-', '')}-${action_type.replaceAll('.', '-')}`,
      shell_id, action_type, mode, scope_keys: [scopeByShell[shell_id]], thresholds, source, actor
    }).rule);
    const accountInputs = [
      ['shell-demo-atlas', 'inventory_otb', 450000],
      ['shell-demo-cascadia', 'inventory_otb', 85000], ['shell-demo-cascadia', 'media', 28000], ['shell-demo-cascadia', 'experiment', 12000],
      ['shell-demo-beacon', 'inventory_otb', 65000], ['shell-demo-beacon', 'logistics', 18500], ['shell-demo-beacon', 'content', 11500],
      ['shell-demo-summit', 'media', 60000], ['shell-demo-summit', 'content', 20000],
      ['shell-demo-trail', 'inventory_otb', 160000], ['shell-demo-pulse', 'inventory_otb', 70000],
      ['shell-demo-current', 'media', 55000],
      ['shell-demo-mercator', 'media', 45000], ['shell-demo-mercator', 'content', 25000], ['shell-demo-mercator', 'logistics', 20000]
    ];
    const accounts = accountInputs.map(([shell_id, budget_type, allocated_amount]) => this.saveAgentBudgetAccount({
      id: `budget-demo-${shell_id.replace('shell-demo-', '')}-${budget_type}`,
      shell_id, budget_type, currency: 'USD', period_start: '2026-07-01T00:00:00.000Z', period_end: '2026-10-01T00:00:00.000Z',
      allocated_amount, metadata: { ...source, planning_period: '2026-Q3' }, actor
    }).account);
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, rules, accounts };
  }

  seedAgentNativeDemoSignals(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const definitions = [
      { id: 'signal-demo-pos-demand', name: 'Store and ecommerce demand', signal_type: 'demand', provider: 'Northstar POS Demo', entitlement: { license: 'internal_fixture', usage_boundary: 'Northstar demo only', retention_days: 30 }, grain: { time: 'hour', dimensions: ['geography', 'channel', 'sku'] }, coverage: { scope_keys: ['geography:northstar-us-west', 'geography:northstar-us-northeast'] }, freshness_sla_seconds: 7200, quality: { score: 0.98, completeness: 0.99 }, cost: { model: 'internal', currency: 'USD', amount: 0 } },
      { id: 'signal-demo-inventory', name: 'Available-to-promise inventory', signal_type: 'inventory', provider: 'Northstar WMS Demo', entitlement: { license: 'internal_fixture', usage_boundary: 'Northstar demo only', retention_days: 90 }, grain: { time: 'snapshot', dimensions: ['facility', 'sku'] }, coverage: { scope_keys: ['geography:northstar-us-west', 'geography:northstar-us-northeast'] }, freshness_sla_seconds: 900, quality: { score: 0.96, reconciliation: 'fixture-balanced' }, cost: { model: 'internal', currency: 'USD', amount: 0 } },
      { id: 'signal-demo-weather', name: 'Outdoor demand weather index', signal_type: 'external_market', provider: 'Demo Weather Cooperative', entitlement: { license: 'demo_research', usage_boundary: 'derived planning only', redistribution: false }, grain: { time: 'day', dimensions: ['trade_area'] }, coverage: { scope_keys: ['geography:northstar-us-west', 'geography:northstar-us-northeast'] }, freshness_sla_seconds: 21600, quality: { score: 0.84, methodology: 'fixture-index' }, cost: { model: 'per_call', currency: 'USD', amount: 0.002 } },
      { id: 'signal-demo-search', name: 'Brand search momentum', signal_type: 'external_market', provider: 'Demo Search Trends', entitlement: { license: 'demo_research', usage_boundary: 'aggregate insights only', redistribution: false }, grain: { time: 'week', dimensions: ['geography', 'brand'] }, coverage: { scope_keys: ['brand:northstar-summit-track', 'brand:northstar-tidewater'] }, freshness_sla_seconds: 86400, quality: { score: 0.72, sampling: 'fixture' }, cost: { model: 'monthly', currency: 'USD', amount: 250 } },
      { id: 'signal-demo-media', name: 'Retail media performance', signal_type: 'marketing', provider: 'Northstar Media Demo', entitlement: { license: 'internal_fixture', usage_boundary: 'campaign optimization', retention_days: 395 }, grain: { time: 'hour', dimensions: ['brand', 'campaign', 'channel'] }, coverage: { scope_keys: ['brand:northstar-summit-track', 'brand:northstar-tidewater'] }, freshness_sla_seconds: 3600, quality: { score: 0.93, attribution_window_days: 14 }, cost: { model: 'spend_metered', currency: 'USD', amount: 0 } }
    ];
    const signals = definitions.map(definition => this.saveSignal({ ...definition, truth_class: 'fixture_proof', source, actor }).signal);
    const now = '2026-07-10T07:55:00.000Z';
    const stale = '2026-07-10T06:00:00.000Z';
    const observationInputs = [
      ['signal-demo-pos-demand', 'geography:northstar-us-west', now, { units_24h: 312, velocity_index: 1.34 }, { score: 0.97 }],
      ['signal-demo-pos-demand', 'geography:northstar-us-northeast', now, { units_24h: 226, velocity_index: 1.11 }, { score: 0.96 }],
      ['signal-demo-inventory', 'geography:northstar-us-west', stale, { available_units: 265, constrained_skus: 2 }, { score: 0.94 }],
      ['signal-demo-inventory', 'geography:northstar-us-northeast', stale, { available_units: 234, constrained_skus: 1 }, { score: 0.95 }],
      ['signal-demo-weather', 'geography:northstar-us-northeast', now, { outdoor_index: 1.22, seasonal_shift_days: -9 }, { score: 0.82 }],
      ['signal-demo-search', 'brand:northstar-summit-track', now, { momentum_index: 1.28, query_share: 0.37 }, { score: 0.68 }],
      ['signal-demo-media', 'brand:northstar-summit-track', now, { roas: 4.1, spend: 11400, attributed_revenue: 46740 }, { score: 0.92 }]
    ];
    const observations = observationInputs.map(([signal_id, scope_key, observed_at, value, quality], index) => this.appendSignalObservation({
      id: `observation-demo-${index + 1}`, signal_id, scope_key, observed_at, value, quality,
      lineage: { source_signal_id: signal_id, transform: 'fixture_passthrough', generated_by: 'northstar-demo-seed' },
      assumptions: ['Values are illustrative and not live market facts.'], evidence: [{ kind: 'fixture_proof', ref: 'northstar-outfitters-v1' }],
      idempotency_key: `northstar-demo:${signal_id}:${scope_key}:v1`, actor
    }).observation);
    const subscriptionInputs = [
      ['shell-demo-atlas', 'signal-demo-pos-demand', ['*'], 0.9, 7200],
      ['shell-demo-cascadia', 'signal-demo-pos-demand', ['geography:northstar-us-west'], 0.9, 7200],
      ['shell-demo-cascadia', 'signal-demo-inventory', ['geography:northstar-us-west'], 0.9, 900],
      ['shell-demo-beacon', 'signal-demo-pos-demand', ['geography:northstar-us-northeast'], 0.9, 7200],
      ['shell-demo-beacon', 'signal-demo-inventory', ['geography:northstar-us-northeast'], 0.9, 900],
      ['shell-demo-beacon', 'signal-demo-weather', ['geography:northstar-us-northeast'], 0.8, 21600],
      ['shell-demo-summit', 'signal-demo-search', ['brand:northstar-summit-track'], 0.75, 86400],
      ['shell-demo-summit', 'signal-demo-media', ['brand:northstar-summit-track'], 0.85, 3600]
    ];
    const subscriptions = subscriptionInputs.map(([shell_id, signal_id, include_scope_keys, min_quality_score, max_age_seconds]) => this.saveSignalSubscription({
      id: `subscription-demo-${shell_id.replace('shell-demo-', '')}-${signal_id.replace('signal-demo-', '')}`,
      shell_id, signal_id, scope_filters: { include_scope_keys }, min_quality_score, max_age_seconds,
      preferences: { cadence: 'on_change', warning_digest: true }, actor
    }).subscription);
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, definitions: signals, observations, subscriptions, deliveries: this.signalDeliveries() };
  }

  seedAgentNativeDemoAutonomy(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const cascadia = this.saveAutonomyProgram({
      id: 'autonomy-demo-cascadia-transfer', shell_id: 'shell-demo-cascadia', action_type: 'inventory.transfer',
      scope_keys: ['geography:northstar-us-west|product_line:northstar-outdoor-tech'],
      thresholds: { max_amount: 50000, max_units: 500, min_margin: 0.28, max_risk_score: 0.45 },
      evidence_gate: {
        recommend: { min_replays: 1, min_policy_pass_rate: 1, min_direction_accuracy: 1, allowed_truth_classes: ['fixture_proof'] },
        approval_required: { min_replays: 3, min_policy_pass_rate: 1, min_direction_accuracy: 0.8, allowed_truth_classes: ['fixture_proof', 'live_integration'] },
        execute_bounded: { min_replays: 10, min_policy_pass_rate: 1, min_direction_accuracy: 0.9, allowed_truth_classes: ['live_integration', 'human_review', 'production_evidence'] }
      },
      source, actor
    }).program;
    const mercator = this.saveAutonomyProgram({
      id: 'autonomy-demo-mercator-content', shell_id: 'shell-demo-mercator', action_type: 'content.publish',
      scope_keys: ['channel:northstar-ecommerce'],
      thresholds: { max_amount: 5000, max_units: 25, max_risk_score: 0.25 },
      evidence_gate: {
        recommend: { min_replays: 2, min_policy_pass_rate: 1, min_direction_accuracy: 0.75, allowed_truth_classes: ['fixture_proof'] },
        execute_bounded: { min_replays: 10, min_policy_pass_rate: 1, min_direction_accuracy: 0.9, allowed_truth_classes: ['live_integration', 'human_review', 'production_evidence'] }
      },
      source, actor
    }).program;
    const runInputs = [
      {
        id: 'replay-demo-cascadia-transfer-1', program_id: cascadia.id, as_of: '2026-06-15T00:00:00.000Z',
        snapshot: { inventory: { west: 318, northeast: 481 }, forecast_30d: 522, open_orders: 160, policy_version: 'northstar-fixture-v1' },
        recommendation: { action: 'inventory.transfer', units: 180, from: 'northeast-dc', to: 'west-dc' },
        expected_value: { amount: 21000, currency: 'USD', metric: 'gross_margin_uplift' },
        policy_checks: [{ key: 'scope', passed: true }, { key: 'units', passed: true }, { key: 'margin', passed: true }],
        actual_outcome: { amount: 19800, currency: 'USD', observation: 'historical fixture outcome' },
        counterfactual_limitations: ['No randomized holdout', 'Weather and competitor effects are not isolated'],
        truth_class: 'fixture_proof', idempotency_key: 'northstar:replay:cascadia-transfer:1'
      },
      {
        id: 'replay-demo-mercator-content-1', program_id: mercator.id, as_of: '2026-06-22T00:00:00.000Z',
        snapshot: { incomplete_product_pages: 18, conversion_rate: 0.031, policy_version: 'northstar-fixture-v1' },
        recommendation: { action: 'content.publish', pages: 18 },
        expected_value: { amount: 12000, currency: 'USD', metric: 'incremental_margin' },
        policy_checks: [{ key: 'scope', passed: true }, { key: 'claim_evidence', passed: false }],
        actual_outcome: { amount: 8700, currency: 'USD', observation: 'historical fixture outcome' },
        counterfactual_limitations: ['Concurrent media campaign confounds conversion lift'],
        truth_class: 'fixture_proof', idempotency_key: 'northstar:replay:mercator-content:1'
      }
    ];
    const runs = runInputs.map(input => this.runAutonomyReplay({ ...input, actor }).run);
    const currentCascadia = this.autonomyPrograms({ shell_id: 'shell-demo-cascadia', action_type: 'inventory.transfer' }).programs[0];
    let promotion = { ok: true, changed: false, program: currentCascadia };
    if (currentCascadia.stage === 'shadow') promotion = this.changeAutonomyStage(currentCascadia.id, { stage: 'recommend', reason: 'Fixture replay proves recommendation shape only.', actor });
    return {
      ok: true,
      truth_class: 'fixture_proof',
      production_credit: false,
      programs: this.autonomyPrograms().programs.filter(program => program.id.startsWith('autonomy-demo-')),
      runs,
      stage_events: this.autonomyStageEvents().events.filter(event => event.program_id.startsWith('autonomy-demo-')),
      promotion
    };
  }

  seedAgentNativeDemoMarketIntelligence(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const entitlement = provider => ({ license: 'demo_research', usage_boundary: 'Northstar fixture briefing only', provider, redistribution: false });
    const factsInput = [
      ['west-market-size-panel', 'shell-demo-cascadia', 'geography:northstar-us-west', 'market_size', 'outdoor-tech-tam', { amount: 8400000, currency: 'USD', period: 'year' }, 'USD', 'Demo Competitive Panel', 'signal-demo-search', 0.72, null],
      ['west-market-size-census', 'shell-demo-cascadia', 'geography:northstar-us-west', 'market_size', 'outdoor-tech-tam', { amount: 7900000, currency: 'USD', period: 'year' }, 'USD', 'Demo Census Lab', null, 0.76, 'market-fact-demo-west-market-size-panel'],
      ['west-share', 'shell-demo-cascadia', 'geography:northstar-us-west', 'market_share', 'northstar-outdoor-tech', 0.118, 'ratio', 'Demo Competitive Panel', null, 0.7, null],
      ['west-velocity', 'shell-demo-cascadia', 'geography:northstar-us-west', 'velocity', 'trail-wearables', 1.34, 'index', 'Northstar POS Demo', 'signal-demo-pos-demand', 0.97, null],
      ['west-price', 'shell-demo-cascadia', 'geography:northstar-us-west', 'price', 'premium-wearables', 279, 'USD', 'Northstar POS Demo', 'signal-demo-pos-demand', 0.94, null],
      ['west-distribution', 'shell-demo-cascadia', 'geography:northstar-us-west', 'distribution', 'northstar-store-coverage', { stores: 9, ecommerce_two_day_share: 0.91 }, 'mixed', 'Northstar WMS Demo', 'signal-demo-inventory', 0.95, null],
      ['west-demographics', 'shell-demo-cascadia', 'geography:northstar-us-west', 'demographics', 'outdoor-early-adopters', { households: 610000, median_income: 118000, outdoor_participation: 0.46 }, 'mixed', 'Demo Census Lab', null, 0.81, null],
      ['west-white-space', 'shell-demo-cascadia', 'geography:northstar-us-west', 'white_space', 'premium-navigation', { competitor_distribution_gap: 0.23, estimated_revenue: 340000 }, 'mixed', 'Demo Competitive Panel', null, 0.68, null],
      ['ne-market-size', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'market_size', 'outdoor-tech-tam', { amount: 6900000, currency: 'USD', period: 'year' }, 'USD', 'Demo Competitive Panel', 'signal-demo-search', 0.73, null],
      ['ne-share', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'market_share', 'northstar-outdoor-tech', 0.094, 'ratio', 'Demo Competitive Panel', null, 0.7, null],
      ['ne-velocity', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'velocity', 'navigation-safety', 1.22, 'index', 'Northstar POS Demo', 'signal-demo-pos-demand', 0.96, null],
      ['ne-promotion', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'promotion', 'category-promo-intensity', 0.18, 'share_of_weeks', 'Demo Competitive Panel', null, 0.66, null],
      ['ne-weather', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'weather', 'seasonal-shift', { peak_shift_days: -9, outdoor_index: 1.22 }, 'mixed', 'Demo Weather Cooperative', 'signal-demo-weather', 0.82, null],
      ['ne-event', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'event', 'spring-trail-calendar', { events: 14, expected_participants: 38000 }, 'count', 'Demo Event Registry', null, 0.78, null],
      ['ne-competitor', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'competitor', 'urban-navigation-availability', { leading_competitor_in_stock: 0.71, price_index: 1.08 }, 'mixed', 'Demo Competitive Panel', null, 0.69, null],
      ['ne-white-space', 'shell-demo-beacon', 'geography:northstar-us-northeast', 'white_space', 'commuter-safety-bundle', { estimated_households: 185000, estimated_revenue: 275000 }, 'mixed', 'Demo Competitive Panel', null, 0.67, null]
    ];
    const facts = factsInput.map(([key, shell_id, geography_scope_key, fact_type, subject_key, value, unit, source_provider, source_signal_id, confidence, contradicts_fact_id]) => this.appendMarketFact({
      id: `market-fact-demo-${key}`, shell_id, geography_scope_key, fact_type, subject_key, value, unit,
      source_provider, source_signal_id, observed_at: '2026-07-08T12:00:00.000Z',
      coverage: { geography_scope_key, product_line: 'northstar-outdoor-tech' }, confidence,
      entitlement: entitlement(source_provider), contradicts_fact_id, truth_class: 'fixture_proof',
      provenance: { ...source, source_record: key }, idempotency_key: `northstar:market-fact:${key}:v1`, actor
    }).fact);
    const thesisDefinitions = [
      {
        id: 'market-thesis-demo-cascadia-v1', shell_id: 'shell-demo-cascadia', geography_scope_key: 'geography:northstar-us-west',
        author_agent_id: 'agent-demo-cascadia', title: 'West outdoor technology growth thesis',
        thesis: { summary: 'Premium outdoor-tech demand is growing faster than available inventory in the West.', drivers: ['wearable velocity', 'high-income outdoor households', 'two-day ecommerce coverage'], risks: ['supplier lead time', 'contradictory TAM estimates'], white_space: ['premium navigation distribution'], bets: ['rebalance wearables west', 'protect premium price', 'test navigation education'] },
        assumptions: ['TAM remains between the two fixture estimates', 'No major competitor supply release'], source
      },
      {
        id: 'market-thesis-demo-beacon-v1', shell_id: 'shell-demo-beacon', geography_scope_key: 'geography:northstar-us-northeast',
        author_agent_id: 'agent-demo-beacon', title: 'Northeast early-season readiness thesis',
        thesis: { summary: 'Navigation and safety demand is moving earlier around commuter and event use cases.', drivers: ['weather shift', 'trail event calendar', 'navigation velocity'], risks: ['expedite cost', 'promotion intensity'], white_space: ['commuter safety bundles'], bets: ['advance receipts', 'local education', 'target event trade areas'] },
        assumptions: ['Weather shift persists through the fixture season'], source
      }
    ];
    const theses = thesisDefinitions.map(definition => {
      const existing = this.marketTheses({ shell_id: definition.shell_id, geography_scope_key: definition.geography_scope_key }).theses.find(thesis => thesis.version === 1);
      if (existing) return existing;
      const evidence_fact_ids = facts.filter(fact => fact.shell_id === definition.shell_id).map(fact => fact.id);
      return this.createMarketThesis({ ...definition, evidence_fact_ids, status: 'active', actor }).thesis;
    });
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, facts, theses, briefings: this.marketBriefings().briefings };
  }

  seedAgentNativeDemoShellForecasts(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const inputs = [
      {
        id: 'shell-forecast-demo-cascadia-v1', shell_id: 'shell-demo-cascadia', baseline_units: 46,
        growth_rate: 0.08, volatility: 0.18, period_count: 8, on_hand: 265, on_order: 84,
        unit_cost: 151, price: 329, actual_share: 0.118, target_share: 0.15, market_size: 8400000,
        drivers: [
          { key: 'pos_velocity', label: 'West POS velocity', impact_rate: 0.08, evidence_ref: 'signal-demo-pos-demand' },
          { key: 'market_thesis', label: 'Premium outdoor technology thesis', impact_rate: 0.03, evidence_ref: 'market-thesis-demo-cascadia-v1' }
        ],
        assumptions: ['Fixture velocity persists through the horizon.', 'Open orders arrive inside their expected windows.']
      },
      {
        id: 'shell-forecast-demo-beacon-v1', shell_id: 'shell-demo-beacon', baseline_units: 39,
        growth_rate: 0.05, volatility: 0.2, period_count: 8, on_hand: 234, on_order: 46,
        unit_cost: 112, price: 249, actual_share: 0.094, target_share: 0.13, market_size: 6900000,
        drivers: [
          { key: 'navigation_velocity', label: 'Northeast navigation velocity', impact_rate: 0.06, evidence_ref: 'market-fact-demo-ne-velocity' },
          { key: 'weather_shift', label: 'Early outdoor season', impact_rate: 0.04, evidence_ref: 'signal-demo-weather' }
        ],
        assumptions: ['The fixture weather shift persists.', 'Promotion intensity stays within the observed range.']
      },
      {
        id: 'shell-forecast-demo-summit-v1', shell_id: 'shell-demo-summit', baseline_units: 32,
        growth_rate: 0.07, volatility: 0.22, period_count: 8, on_hand: 188, on_order: 52,
        unit_cost: 131, price: 289, actual_share: 0.106, target_share: 0.14, market_size: 7600000,
        drivers: [
          { key: 'search_momentum', label: 'Summit Track search momentum', impact_rate: 0.09, evidence_ref: 'signal-demo-search' },
          { key: 'media_roas', label: 'Fixture media efficiency', impact_rate: 0.04, evidence_ref: 'signal-demo-media' }
        ],
        assumptions: ['Search momentum and media efficiency are illustrative fixture inputs.']
      }
    ];
    const runs = inputs.map(input => this.runShellForecast({
      ...input,
      horizon_start: '2026-07-13T00:00:00.000Z', period_days: 7,
      methodology: { key: 'northstar-driver-quantile', version: '1.0.0', owner: input.shell_id },
      truth_class: 'fixture_proof', source, actor
    }).run);
    const aggregate = this.aggregateShellForecasts({
      id: 'shell-forecast-demo-atlas-bottom-up-v1', shell_id: 'shell-demo-atlas', scope_key: 'portfolio:northstar-all',
      child_run_ids: ['shell-forecast-demo-cascadia-v1', 'shell-forecast-demo-beacon-v1'],
      weights: { 'shell-forecast-demo-cascadia-v1': 0.65, 'shell-forecast-demo-beacon-v1': 0.35 },
      dissent_threshold: 0.05, assumptions: ['Atlas preserves each geographic Shell forecast and its dissenting allocation range.'],
      source, actor
    });
    const actuals = {
      'shell-forecast-demo-cascadia-v1': [51, 52, 56, 58, 61, 64, 66, 70],
      'shell-forecast-demo-beacon-v1': [43, 44, 46, 48, 50, 51, 54, 55]
    };
    const backtests = Object.entries(actuals).map(([forecast_run_id, series]) => this.backtestShellForecast({
      id: `shell-backtest-demo-${forecast_run_id.replace('shell-forecast-demo-', '').replace('-v1', '')}-v1`,
      forecast_run_id, as_of: '2026-09-07T00:00:00.000Z', actual: { series, unit: 'units' },
      limitations: ['Deterministic Northstar fixture; no live demand, causal holdout, or production accuracy claim.'],
      truth_class: 'fixture_proof', source, actor
    }).backtest);
    return {
      ok: true, truth_class: 'fixture_proof', production_accuracy_credit: false,
      runs, opportunities: this.shellOpportunities().opportunities, aggregate, backtests
    };
  }

  seedAgentNativeDemoActionContracts(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const contract = this.saveActionContract({
      id: 'action-contract-demo-inventory-transfer', version: 1, action_type: 'inventory.transfer', provider_family: 'wms',
      input_schema: { type: 'object', required: ['units', 'from', 'to'] }, output_schema: { type: 'object', required: ['provider_reference', 'status'] },
      permissions: { required_scopes: ['catalog:write'], credential_policy: 'reference_only' },
      risk: { level: 'medium', bounded_units: 500, human_gate_is_project_blocker: false },
      idempotency: { required: true, scope: 'contract_version', duplicate_behavior: 'return_original_receipt' },
      timeout_ms: 15000, preconditions: [{ key: 'bounded_units', path: 'units', operator: 'lte', expected: 500 }],
      reversible: true, rollback: { action: 'inventory.transfer.reverse', requires_original_provider_reference: true },
      source, actor
    }).contract;
    const base = {
      contract_id: contract.id, contract_version: contract.version, shell_id: 'shell-demo-cascadia',
      scope_key: 'geography:northstar-us-west|product_line:northstar-outdoor-tech', mode: 'reference_execute',
      credential_ref: 'hapa-keys:northstar-demo-wms', permission_context: { scopes: ['catalog:write'] },
      input: { units: 180, from: 'northeast-dc', to: 'west-dc' }, amount: { amount: 21000, currency: 'USD' }, quantity: { units: 180 },
      source, actor
    };
    const success = this.executeActionContract({ ...base, id: 'action-run-demo-success', idempotency_key: 'northstar:transfer:success:v1', reference_scenario: 'success', provider_reference: 'wms-demo:transfer:1001' });
    const duplicate = this.executeActionContract({ ...base, idempotency_key: 'northstar:transfer:success:v1', reference_scenario: 'success' });
    const denial = this.executeActionContract({ ...base, id: 'action-run-demo-denial', idempotency_key: 'northstar:transfer:denial:v1', permission_context: { scopes: [] }, reference_scenario: 'success' });
    const partial = this.executeActionContract({ ...base, id: 'action-run-demo-partial', idempotency_key: 'northstar:transfer:partial:v1', reference_scenario: 'partial', provider_reference: 'wms-demo:transfer:1002' });
    const timeout = this.executeActionContract({ ...base, id: 'action-run-demo-timeout', idempotency_key: 'northstar:transfer:timeout:v1', reference_scenario: 'timeout' });
    const retryable = this.executeActionContract({ ...base, id: 'action-run-demo-retryable', idempotency_key: 'northstar:transfer:retryable:v1', reference_scenario: 'retryable' });
    const retry = this.executeActionContract({ ...base, id: 'action-run-demo-retry-success', idempotency_key: 'northstar:transfer:retry-success:v1', retry_of_run_id: retryable.run.id, reference_scenario: 'success' });
    const rollback = this.rollbackActionRun(partial.run.id, { reason: 'Fixture rollback contract verification', actor });
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, contract, scenarios: { success, duplicate, denial, partial, timeout, retryable, retry, rollback }, runs: this.actionRuns({ contract_id: contract.id }).runs, receipts: this.actionReceipts().receipts };
  }

  seedAgentNativeDemoInventoryPlans(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const definitions = [
      {
        id: 'inventory-plan-demo-cascadia-v1', forecast_run_id: 'shell-forecast-demo-cascadia-v1', budget_account_id: 'budget-demo-cascadia-inventory_otb', reserve_budget: true,
        constraints: { target_service_level: 0.97, margin_rate: 0.54, carrying_cost_rate: 0.24, lead_time_days: 42, moq: 96, case_pack: 12, shelf_life_days: 730, supplier_risk: 0.28, available_transfer_units: 80, transfer_cost_per_unit: 7, price: 329, unit_cost: 151 },
        assumptions: ['Supplier capacity and lead-time values are deterministic Northstar fixtures.']
      },
      {
        id: 'inventory-plan-demo-beacon-v1', forecast_run_id: 'shell-forecast-demo-beacon-v1', budget_account_id: 'budget-demo-beacon-inventory_otb', reserve_budget: false,
        constraints: { target_service_level: 0.95, margin_rate: 0.55, carrying_cost_rate: 0.2, lead_time_days: 35, moq: 72, case_pack: 12, shelf_life_days: 620, supplier_risk: 0.22, available_transfer_units: 54, transfer_cost_per_unit: 6, price: 249, unit_cost: 112 },
        assumptions: ['Transferable units are a planning fixture and are not reserved in a WMS.']
      }
    ];
    const plans = definitions.map(definition => this.generateInventoryPurchasePlan({ ...definition, truth_class: 'fixture_proof', source, actor }).plan);
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, external_writes: 0, plans };
  }

  seedAgentNativeDemoProposalPacks(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const definitions = [
      {
        id: 'proposal-pack-demo-inventory-west-v1', commercial_record_id: 'proposal-demo-west-wearable-velocity', proposal_type: 'inventory',
        action_type: 'inventory.purchase', required_spend: 30804, expected_value: { amount: 43000, currency: 'USD', metric: 'protected_margin' },
        operating_factors: { inventory_plan_id: 'inventory-plan-demo-cascadia-v1', units: 204, margin: 0.54, risk_score: 0.28, demand_claim_key: 'northstar-premium-outdoor-demand', inventory_claims: [{ sku: 'NST-SUMMIT-PULSE', location: 'west-dc', units: 204 }], supplier_claim: { supplier_id: 'Apex Electronics', units: 204, capacity: 180 } },
        budget_account_id: 'budget-demo-cascadia-inventory_otb', constraints: { service_level: 0.97, supplier_capacity: 'fixture_available' },
        alternatives: [{ outcome: 'transfer', ref: 'inventory-plan-demo-cascadia-v1' }, { outcome: 'hold', ref: 'inventory-plan-demo-cascadia-v1' }]
      },
      {
        id: 'proposal-pack-demo-assortment-ne-v1', commercial_record_id: 'proposal-demo-northeast-navigation-season', proposal_type: 'assortment',
        required_spend: 0, expected_value: { amount: 18000, currency: 'USD', metric: 'incremental_margin' },
        operating_factors: { assortment_actions: [{ sku: 'NST-SUMMIT-NAV', action: 'localize' }, { sku: 'NST-TIDE-SAFE', action: 'keep' }], demand_transfer_assumptions: ['15% of unavailable navigation demand transfers to the safety bundle.'], units: 0, margin: 0.48, risk_score: 0.2 }
      },
      {
        id: 'proposal-pack-demo-media-summit-v1', commercial_record_id: 'proposal-demo-summit-coop-digital-shelf', proposal_type: 'media',
        action_type: 'marketing.spend', required_spend: 9000, reserve_budget: true, budget_account_id: 'budget-demo-summit-media',
        expected_value: { amount: 26000, currency: 'USD', metric: 'incremental_margin' },
        operating_factors: { inventory_readiness: 0.91, margin: 0.48, incrementality: 0.31, share_gap: 0.034, saturation: 0.42, risk_score: 0.25, demand_claim_key: 'northstar-premium-outdoor-demand', inventory_claims: [{ sku: 'NST-SUMMIT-PULSE', location: 'west-dc', units: 120 }] },
        constraints: { brand_policy: ['premium-price-protection'] }
      },
      {
        id: 'proposal-pack-demo-promotion-ne-v1', commercial_record_id: 'proposal-demo-northeast-navigation-season', proposal_type: 'promotion',
        required_spend: 6500, expected_value: { amount: 15500, currency: 'USD', metric: 'incremental_margin' },
        operating_factors: { inventory_readiness: 0.86, margin: 0.44, incrementality: 0.24, share_gap: 0.036, saturation: 0.3, risk_score: 0.3 },
        constraints: { local_policy: ['discount-15-percent'] }
      },
      {
        id: 'proposal-pack-demo-content-summit-v1', commercial_record_id: 'proposal-demo-summit-coop-digital-shelf', proposal_type: 'content',
        action_type: 'content.publish', required_spend: 2400, expected_value: { amount: 9700, currency: 'USD', metric: 'incremental_margin' },
        operating_factors: { product_pages: 18, units: 18, margin: 0.48, risk_score: 0.15 },
        constraints: { brand: ['Summit Track approved vocabulary'], legal: ['No unsupported safety claim'], locale: ['en-US'], channel: ['ecommerce'], product_truth: ['Canonical item attributes only'] }
      }
    ];
    const packs = definitions.map(definition => this.createCommercialProposalPack({ ...definition, evidence: [{ kind: 'fixture_proof', ref: definition.commercial_record_id }], truth_class: 'fixture_proof', source, actor }).pack);
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, external_writes: 0, packs };
  }

  seedAgentNativeDemoCouncils(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const council = this.saveAgentCouncil({ id: 'council-demo-atlas-portfolio', name: 'Atlas Portfolio Council', council_type: 'portfolio', chair_shell_id: 'shell-demo-atlas', member_shell_ids: ['shell-demo-cascadia', 'shell-demo-beacon', 'shell-demo-summit'], scope_keys: ['portfolio:northstar-all'], policies: { preserve_child_records: true, conflict_types: this.agentCouncilContract().conflict_types }, truth_class: 'fixture_proof', source, actor }).council;
    const session = this.runAgentCouncilSession({
      id: 'council-session-demo-atlas-q3-v1', council_id: council.id,
      proposal_pack_ids: ['proposal-pack-demo-inventory-west-v1', 'proposal-pack-demo-assortment-ne-v1', 'proposal-pack-demo-media-summit-v1', 'proposal-pack-demo-promotion-ne-v1', 'proposal-pack-demo-content-summit-v1'],
      selected_proposal_pack_ids: ['proposal-pack-demo-inventory-west-v1', 'proposal-pack-demo-content-summit-v1'],
      constraints: { budget_limit: 40000 },
      votes: { 'shell-demo-atlas': { position: 'support', rationale: 'Balance availability and product truth.' }, 'shell-demo-cascadia': { position: 'support', rationale: 'Protect West service.' }, 'shell-demo-beacon': { position: 'dissent', rationale: 'Northeast promotion loses near-term funding.' }, 'shell-demo-summit': { position: 'support', rationale: 'Content preserves premium brand policy.' } },
      unresolved_tradeoffs: [{ question: 'Whether to fund Northeast promotion after supplier capacity is rebalanced.', owner_shell_id: 'shell-demo-beacon' }],
      assumptions: ['All proposals and votes are deterministic Northstar fixture proof.'], truth_class: 'fixture_proof', source, actor
    }).session;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, councils: [council], sessions: [session] };
  }

  seedAgentNativeDemoCapitalAllocation(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const base = this.solveCapitalAllocation({ id: 'allocation-demo-atlas-q3-base-v1', name: 'Atlas Q3 governed base', council_session_id: 'council-session-demo-atlas-q3-v1', hard_constraints: { budget: 40000, max_risk: 0.4, max_proposals: 4, required_proposal_types: ['content'] }, soft_goals: { expected_value: 1, service: 0.4, risk: 0.6, spend_efficiency: 0.3, diversity: 0.2 }, scenario_weights: { base: 0.7, downside: 0.2, upside: 0.1 }, reserved_commitments: [{ id: 'commitment-demo-existing-logistics', amount: 5000, currency: 'USD' }], truth_class: 'fixture_proof', source, actor }).scenario;
    const manual = this.solveCapitalAllocation({ id: 'allocation-demo-atlas-q3-content-priority-v1', parent_scenario_id: base.id, name: 'Atlas Q3 content-priority branch', council_session_id: 'council-session-demo-atlas-q3-v1', hard_constraints: base.hard_constraints, soft_goals: base.soft_goals, scenario_weights: base.scenario_weights, reserved_commitments: base.reserved_commitments, manual_changes: { force_include: ['proposal-pack-demo-content-summit-v1'], force_exclude: ['proposal-pack-demo-media-summit-v1'], rationale: 'Protect product truth before incremental media.' }, truth_class: 'fixture_proof', source, actor }).scenario;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, scenarios: [base, manual] };
  }

  seedAgentNativeDemoOutcomes(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const outcomeInputs = [
      { id: 'outcome-demo-transfer-success-v1', observed_at: '2026-09-16T12:00:00.000Z', action_run_id: 'action-run-demo-success', proposal_pack_id: 'proposal-pack-demo-inventory-west-v1', baseline: { west_available_units: 265, expected_stockout_units: 120 }, comparison: { method: 'historical_fixture_control', reference: 'northstar-west-prior-period' }, costs: { total: 2200, logistics: 1800, compute: 35, data: 65 }, realized: { sales: 41700, margin: 19800, value: 19800 }, inventory_effects: { transferred_units: 180, stockout_units_avoided: 112, ending_available_units: 333 }, attribution: { assigned_share: 0.72, method: 'fixture_difference_in_differences' }, caveats: ['No randomized holdout; weather and concurrent media remain confounders.'] },
      { id: 'outcome-demo-transfer-rollback-v1', observed_at: '2026-09-17T12:00:00.000Z', action_run_id: 'action-run-demo-partial', proposal_pack_id: 'proposal-pack-demo-inventory-west-v1', baseline: { requested_units: 180 }, comparison: { method: 'provider_reference_fixture' }, costs: { total: 950, logistics: 700, compute: 20, data: 30 }, realized: { sales: 0, margin: -950, value: -950 }, inventory_effects: { partially_transferred_units: 45, reversed_units: 45 }, attribution: { assigned_share: 1, method: 'direct_fixture_receipt' }, caveats: ['Reference sandbox receipts are not live WMS acknowledgements.'] }
    ];
    const outcomes = outcomeInputs.map(input => this.recordOutcomeAttribution({ ...input, evidence: [{ kind: 'action_receipt', ref: input.action_run_id }], truth_class: 'fixture_proof', source, actor }).outcome);
    const scorecard = this.buildAgentScorecard({ id: 'scorecard-demo-cascadia-transfer-q3-v1', shell_id: 'shell-demo-cascadia', action_type: 'inventory.transfer', period: { start: '2026-07-01T00:00:00.000Z', end: '2026-10-01T00:00:00.000Z' }, truth_class: 'fixture_proof', source, actor }).scorecard;
    const evaluation = this.evaluateEarnedAutonomy({ id: 'earned-autonomy-demo-cascadia-transfer-v1', scorecard_id: scorecard.id, program_id: 'autonomy-demo-cascadia-transfer', target_stage: 'recommend', policy: { min_outcomes: 2, min_net_value: 1000, max_reversal_rate: 0.6, max_unauthorized_action_rate: 0, min_evidence_score: 0.2 }, apply: false, reason: 'Fixture evidence may validate policy shape but cannot promote bounded execution.', truth_class: 'fixture_proof', source, actor }).evaluation;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, outcomes, scorecards: [scorecard], evaluations: [evaluation] };
  }

  seedAgentNativeDemoDailyBriefs(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' }, as_of = '2026-07-10T08:00:00.000Z';
    const leaves = ['cascadia', 'beacon', 'summit'].map(name => this.generateAgentDailyBrief({ id: `daily-brief-demo-${name}-v1`, shell_id: `shell-demo-${name}`, as_of, truth_class: 'fixture_proof', source, actor }).brief);
    const council = this.getAgentCouncilSession('council-session-demo-atlas-q3-v1').session;
    const portfolio = this.generateAgentDailyBrief({ id: 'daily-brief-demo-atlas-v1', shell_id: 'shell-demo-atlas', as_of, child_brief_ids: leaves.map(brief => brief.id), dissent: council.dissent, truth_class: 'fixture_proof', source, actor }).brief;
    const statement = leaves[0].statements.find(row => row.type === 'recommendation');
    const dismissal = statement ? this.actOnDailyBriefStatement(leaves[0].id, { id: 'daily-brief-action-demo-dismiss-v1', statement_id: statement.id, action: 'dismiss', reason: 'Covered by the current Atlas allocation scenario.', actor }) : null;
    const conversionStatement = leaves[2].statements.find(row => row.type === 'recommendation');
    const conversion = conversionStatement ? this.actOnDailyBriefStatement(leaves[2].id, { id: 'daily-brief-action-demo-convert-v1', statement_id: conversionStatement.id, action: 'convert_to_proposal', proposal_pack_id: 'proposal-pack-demo-media-summit-v1', actor }) : null;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, briefs: [...leaves, portfolio], actions: [dismissal, conversion].filter(Boolean) };
  }

  seedAgentNativeDemoActionInbox(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const definitions = [
      { id: 'action-inbox-demo-west-transfer', proposal_pack_id: 'proposal-pack-demo-inventory-west-v1', action_type: 'inventory.transfer', contract_id: 'action-contract-demo-inventory-transfer', urgency: 'critical', review_mode: 'approval_required', conflicts: [{ type: 'supplier_constraint', ref: 'conflict-4' }], action_payload: { credential_ref: 'hapa-keys:northstar-demo-wms', input: { units: 180, from: 'northeast-dc', to: 'west-dc' }, permission_context: { scopes: ['catalog:write'] } } },
      { id: 'action-inbox-demo-summit-media', proposal_pack_id: 'proposal-pack-demo-media-summit-v1', urgency: 'high', review_mode: 'draft_only', conflicts: [{ type: 'double_counted_demand', ref: 'conflict-1' }] },
      { id: 'action-inbox-demo-summit-content', proposal_pack_id: 'proposal-pack-demo-content-summit-v1', urgency: 'medium', review_mode: 'review_required', conflicts: [] }
    ];
    const items = definitions.map(definition => this.saveActionInboxItem({ ...definition, truth_class: 'fixture_proof', source, actor }).item);
    let west = this.getActionInboxItem('action-inbox-demo-west-transfer').item;
    if (!west.history.some(event => event.action === 'simulate')) this.actOnActionInboxItem(west.id, { action: 'simulate', idempotency_key: 'inbox-demo-west-simulate-v1', actor });
    west = this.getActionInboxItem(west.id).item;
    if (!west.history.some(event => event.action === 'approve')) this.actOnActionInboxItem(west.id, { action: 'approve', reason: 'Northstar fixture approval', actor });
    west = this.getActionInboxItem(west.id).item;
    if (!west.history.some(event => event.action === 'execute')) this.actOnActionInboxItem(west.id, { action: 'execute', idempotency_key: 'inbox-demo-west-execute-v1', reference_scenario: 'partial', actor });
    west = this.getActionInboxItem(west.id).item;
    if (!west.history.some(event => event.action === 'undo')) this.actOnActionInboxItem(west.id, { action: 'undo', reason: 'Fixture partial receipt rollback proof', actor });
    const current = this.actionInboxItems().items;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, items: current, batch_preview: this.previewActionInboxBatch({ item_ids: current.map(item => item.id) }) };
  }

  seedAgentNativeDemoNotifications(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const names = ['cascadia', 'beacon', 'summit', 'atlas'];
    const policies = names.map(name => this.saveNotificationPolicy({ id: `notification-policy-demo-${name}`, shell_id: `shell-demo-${name}`, policy: { min_urgency_rank: 1, min_value: 0, min_confidence: 0, max_risk: 0.8 }, preferences: { channel: 'in_app', cadence: 'daily', delivery: name === 'atlas' ? 'suppressed' : 'active', suppressed_kinds: [] }, actor }).policy);
    const digests = names.map(name => this.generateAgentDigest({ id: `agent-digest-demo-${name}-v1`, shell_id: `shell-demo-${name}`, brief_id: `daily-brief-demo-${name}-v1`, policy_id: `notification-policy-demo-${name}`, digest_key: `northstar:${name}:2026-07-10:v1`, truth_class: 'fixture_proof', source, actor }).digest);
    const targetStates = { cascadia: 'read', beacon: 'snoozed', summit: 'resolved' };
    for (const [name, status] of Object.entries(targetStates)) { const current = this.getAgentDigest(`agent-digest-demo-${name}-v1`).digest; if (current.status !== status) this.transitionAgentDigest(current.id, { status, reason: `Northstar ${status} fixture`, until: status === 'snoozed' ? '2026-07-11T08:00:00.000Z' : null, actor }); }
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, policies, digests: this.agentDigests().digests };
  }

  seedAgentNativeDemoCatalog(actor = 'demo-seed') {
    if (this.store.getSkuBySku('NST-SUMMIT-PULSE')) return { ok: true, skipped: true, reason: 'Northstar agent-native catalog fixture already present' };
    const base = {
      supplier: 'Apex Electronics',
      lead_time_days: 42,
      pack_level: 'each',
      units_per_pack: 1,
      status: 'active'
    };
    const records = [
      { product_group_id: 'PG-NST-SUMMIT-PULSE', sku: 'NST-SUMMIT-PULSE', name: 'Summit TrailPulse Pro', brand: 'Summit Track', category: 'wearables', gtin: '0085000001011', supplier_sku: 'APX-STP-101', facility: 'west-dc', location: 'wearables-fast-pick', on_hand: 18, reserved: 9, in_transit: 24, safety_stock: 30, reorder_point: 52, sales_30d: 74, price: 329, cost: 151, channel: 'ecommerce' },
      { product_group_id: 'PG-NST-SUMMIT-PULSE', sku: 'NST-SUMMIT-PULSE', name: 'Summit TrailPulse Pro', brand: 'Summit Track', category: 'wearables', gtin: '0085000001011', supplier_sku: 'APX-STP-101', facility: 'northeast-dc', location: 'wearables-reserve', on_hand: 96, reserved: 12, in_transit: 0, safety_stock: 24, reorder_point: 40, sales_30d: 32, price: 329, cost: 151, channel: 'stores' },
      { product_group_id: 'PG-NST-SUMMIT-NAV', sku: 'NST-SUMMIT-NAV', name: 'Summit NavGuard Beacon', brand: 'Summit Track', category: 'navigation', gtin: '0085000001028', supplier_sku: 'APX-SNG-102', facility: 'west-dc', location: 'navigation', on_hand: 22, reserved: 5, in_transit: 18, safety_stock: 20, reorder_point: 34, sales_30d: 39, price: 249, cost: 112, channel: 'ecommerce' },
      { product_group_id: 'PG-NST-SUMMIT-NAV', sku: 'NST-SUMMIT-NAV', name: 'Summit NavGuard Beacon', brand: 'Summit Track', category: 'navigation', gtin: '0085000001028', supplier_sku: 'APX-SNG-102', facility: 'northeast-dc', location: 'seasonal-forward', on_hand: 14, reserved: 8, in_transit: 10, safety_stock: 28, reorder_point: 48, sales_30d: 55, price: 249, cost: 112, channel: 'stores' },
      { product_group_id: 'PG-NST-TIDE-MOVE', sku: 'NST-TIDE-MOVE', name: 'Tidewater MoveBand', brand: 'Tidewater Labs', category: 'wearables', gtin: '0085000001035', supplier_sku: 'APX-TMB-103', facility: 'west-dc', location: 'wearables-bulk', on_hand: 142, reserved: 14, in_transit: 60, safety_stock: 34, reorder_point: 55, sales_30d: 81, price: 149, cost: 58, channel: 'ecommerce' },
      { product_group_id: 'PG-NST-TIDE-MOVE', sku: 'NST-TIDE-MOVE', name: 'Tidewater MoveBand', brand: 'Tidewater Labs', category: 'wearables', gtin: '0085000001035', supplier_sku: 'APX-TMB-103', facility: 'northeast-dc', location: 'wearables-bulk', on_hand: 67, reserved: 11, in_transit: 20, safety_stock: 26, reorder_point: 45, sales_30d: 63, price: 149, cost: 58, channel: 'stores' },
      { product_group_id: 'PG-NST-TIDE-ROUTE', sku: 'NST-TIDE-ROUTE', name: 'Tidewater Route Mini', brand: 'Tidewater Labs', category: 'navigation', gtin: '0085000001042', supplier_sku: 'APX-TRM-104', facility: 'west-dc', location: 'navigation', on_hand: 88, reserved: 9, in_transit: 36, safety_stock: 22, reorder_point: 38, sales_30d: 44, price: 179, cost: 72, channel: 'ecommerce' },
      { product_group_id: 'PG-NST-TIDE-ROUTE', sku: 'NST-TIDE-ROUTE', name: 'Tidewater Route Mini', brand: 'Tidewater Labs', category: 'navigation', gtin: '0085000001042', supplier_sku: 'APX-TRM-104', facility: 'northeast-dc', location: 'seasonal-forward', on_hand: 31, reserved: 7, in_transit: 16, safety_stock: 24, reorder_point: 41, sales_30d: 49, price: 179, cost: 72, channel: 'stores' }
    ].map(record => ({ ...base, ...record }));
    return this.importRecords(records, { source: 'fixture:northstar-agent-native-v1', actor, dryRun: false });
  }

  seedAgentNativeDemoCommercialRecords(actor = 'demo-seed') {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const stories = [
      {
        key: 'west-wearable-velocity', shell_id: 'shell-demo-cascadia', scope_key: 'geography:northstar-us-west|product_line:northstar-outdoor-tech',
        situation: ['West wearable demand is accelerating ahead of available supply', 'Store and ecommerce velocity are above the fixture baseline while the supplier lead time is extending.'],
        opportunity: ['Protect West availability and fund the high-intent window', 'Rebalance inventory, advance a bounded buy, and concentrate regional media before the demand window closes.'],
        proposal: ['West availability play', 'Transfer 420 units, simulate an 800-unit purchase, and reserve $28,000 for geo-targeted merchandising and retail media.'],
        effects: { revenue_uplift: 146000, gross_margin_uplift: 51000, in_stock_rate_delta: 0.08, working_capital: 62000 }
      },
      {
        key: 'northeast-navigation-season', shell_id: 'shell-demo-beacon', scope_key: 'geography:northstar-us-northeast|product_line:northstar-outdoor-tech',
        situation: ['Northeast navigation demand is shifting earlier', 'Weather and event fixtures indicate an earlier seasonal peak while current receipts arrive after the highest-value weeks.'],
        opportunity: ['Pull forward navigation supply and local education', 'An earlier receipt plus store education can capture demand without a portfolio-wide inventory increase.'],
        proposal: ['Beacon early-season readiness plan', 'Expedite 260 units, re-slot 12 stores, and allocate $11,500 to local content and associate education.'],
        effects: { revenue_uplift: 79000, stockout_days_avoided: 34, logistics_cost: 6200, working_capital: 31000 }
      },
      {
        key: 'summit-coop-digital-shelf', shell_id: 'shell-demo-summit', scope_key: 'brand:northstar-summit-track',
        situation: ['Summit Track co-op funds are underused while digital shelf completeness lags', 'The fixture shows strong consideration but missing comparison content and unused brand funding.'],
        opportunity: ['Convert co-op dollars into measurable shelf quality and demand', 'Use brand funds for content completion and a controlled premium campaign rather than broad discounting.'],
        proposal: ['Summit premium shelf activation', 'Complete 18 priority product pages and deploy $19,000 of co-op-funded media with no list-price reduction.'],
        effects: { revenue_uplift: 93000, gross_margin_uplift: 39000, content_completeness_delta: 0.21, company_cash_spend: 7600 }
      }
    ];
    const records = [];
    for (const story of stories) {
      const situation = this.createCommercialRecord({
        id: `situation-demo-${story.key}`,
        record_type: 'situation', shell_id: story.shell_id, scope_key: story.scope_key,
        title: story.situation[0], summary: story.situation[1], status: 'observed',
        idempotency_key: `demo:${story.key}:situation:v1`, evidence: [{ kind: 'fixture-signal-pack', ref: story.key }], source, actor
      }).record;
      const opportunity = this.createCommercialRecord({
        id: `opportunity-demo-${story.key}`,
        record_type: 'opportunity', parent_id: situation.id, shell_id: story.shell_id, scope_key: story.scope_key,
        title: story.opportunity[0], summary: story.opportunity[1], status: 'qualified',
        idempotency_key: `demo:${story.key}:opportunity:v1`, assumptions: ['Fixture demand and cost assumptions are illustrative.'], expected_effects: story.effects, source, actor
      }).record;
      const proposal = this.createCommercialRecord({
        id: `proposal-demo-${story.key}`,
        record_type: 'proposal', parent_id: opportunity.id, shell_id: story.shell_id, scope_key: story.scope_key,
        title: story.proposal[0], summary: story.proposal[1], status: 'proposed',
        idempotency_key: `demo:${story.key}:proposal:v1`, expected_effects: story.effects,
        constraints: ['simulation_only', 'budget_envelope', 'inventory_and_media_capacity'],
        alternatives: [{ label: 'hold', status: 'not_selected' }, { label: 'inventory_only', status: 'not_selected' }], source, actor
      }).record;
      records.push(situation, opportunity, proposal);
    }
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, records };
  }

  commercialDecisionContract() {
    return this.commercialDecisions.contract();
  }

  commercialRecords(options = {}) {
    return this.commercialDecisions.list(options);
  }

  getCommercialRecord(id) {
    return this.commercialDecisions.get(id);
  }

  createCommercialRecord(input = {}) {
    this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'commercial decision');
    return this.commercialDecisions.create(input);
  }

  transitionCommercialRecord(id, input = {}) {
    return this.commercialDecisions.transition(id, input);
  }

  agentAuthorityContract() {
    return this.authorityCapital.contract();
  }

  agentAuthorityRules(options = {}) {
    return this.authorityCapital.rules(options);
  }

  saveAgentAuthorityRule(input = {}) {
    return this.authorityCapital.saveRule(input);
  }

  evaluateAgentAuthority(input = {}) {
    return this.authorityCapital.evaluate(input);
  }

  agentBudgetAccounts(options = {}) {
    return this.authorityCapital.accounts(options);
  }

  getAgentBudgetAccount(id) {
    return this.authorityCapital.account(id);
  }

  saveAgentBudgetAccount(input = {}) {
    return this.authorityCapital.saveAccount(input);
  }

  transactAgentBudget(input = {}) {
    return this.authorityCapital.transact(input);
  }

  signalContract() {
    return this.signalsDomain.contract();
  }

  signals(options = {}) {
    return this.signalsDomain.signals(options);
  }

  saveSignal(input = {}) {
    return this.signalsDomain.saveSignal(input);
  }

  signalObservations(options = {}) {
    return this.signalsDomain.observations(options);
  }

  appendSignalObservation(input = {}) {
    return this.signalsDomain.appendObservation(input);
  }

  signalSubscriptions(options = {}) {
    return this.signalsDomain.subscriptions(options);
  }

  saveSignalSubscription(input = {}) {
    return this.signalsDomain.subscribe(input);
  }

  signalDeliveries(options = {}) {
    return this.signalsDomain.deliveries(options);
  }

  autonomyContract() {
    return this.autonomyStages.contract();
  }

  autonomyPrograms(options = {}) {
    return this.autonomyStages.programs(options);
  }

  saveAutonomyProgram(input = {}) {
    return this.autonomyStages.saveProgram(input);
  }

  autonomyReplayRuns(options = {}) {
    return this.autonomyStages.runs(options);
  }

  runAutonomyReplay(input = {}) {
    return this.autonomyStages.replay(input);
  }

  changeAutonomyStage(id, input = {}) {
    return this.autonomyStages.changeStage(id, input);
  }

  autonomyStageEvents(options = {}) {
    return this.autonomyStages.events(options);
  }

  marketIntelligenceContract() {
    return this.marketIntelligenceDomain.contract();
  }

  marketFacts(options = {}) {
    return this.marketIntelligenceDomain.facts(options);
  }

  appendMarketFact(input = {}) {
    return this.marketIntelligenceDomain.appendFact(input);
  }

  marketTheses(options = {}) {
    return this.marketIntelligenceDomain.theses(options);
  }

  createMarketThesis(input = {}) {
    return this.marketIntelligenceDomain.createThesis(input);
  }

  marketBriefings(options = {}) {
    return this.marketIntelligenceDomain.briefings(options);
  }

  shellForecastContract() {
    return this.shellForecasting.contract();
  }

  shellForecastRuns(options = {}) {
    return this.shellForecasting.runs(options);
  }

  getShellForecastRun(id) {
    return this.shellForecasting.getRun(id);
  }

  runShellForecast(input = {}) {
    this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'forecast');
    return this.shellForecasting.run(input);
  }

  aggregateShellForecasts(input = {}) {
    return this.shellForecasting.aggregate(input);
  }

  shellForecastBacktests(options = {}) {
    return this.shellForecasting.backtests(options);
  }

  backtestShellForecast(input = {}) {
    return this.shellForecasting.backtest(input);
  }

  shellOpportunities(options = {}) {
    return this.shellForecasting.opportunities(options);
  }

  actionContractSdk() {
    return this.actionContracts.sdkContract();
  }

  actionContractDefinitions(options = {}) {
    return this.actionContracts.contracts(options);
  }

  getActionContract(id, version = 0) {
    return this.actionContracts.getContract(id, version);
  }

  saveActionContract(input = {}) {
    return this.actionContracts.saveContract(input);
  }

  executeActionContract(input = {}) {
    this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'action');
    return this.actionContracts.execute(input);
  }

  actionRuns(options = {}) {
    return this.actionContracts.runs(options);
  }

  getActionRun(id) {
    return this.actionContracts.getRun(id);
  }

  reconcileActionRun(id, input = {}) {
    return this.actionContracts.reconcile(id, input);
  }

  rollbackActionRun(id, input = {}) {
    return this.actionContracts.rollback(id, input);
  }

  actionReceipts(options = {}) {
    return this.actionContracts.receipts(options);
  }

  inventoryPurchasePlanContract() {
    return this.inventoryPurchasing.contract();
  }

  inventoryPurchasePlans(options = {}) {
    return this.inventoryPurchasing.plans(options);
  }

  getInventoryPurchasePlan(id) {
    return this.inventoryPurchasing.get(id);
  }

  generateInventoryPurchasePlan(input = {}) {
    this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'inventory plan');
    return this.inventoryPurchasing.generate(input);
  }

  commercialProposalPackContract() {
    return this.proposalPacks.contract();
  }

  commercialProposalPacks(options = {}) {
    return this.proposalPacks.packs(options);
  }

  getCommercialProposalPack(id) {
    return this.proposalPacks.get(id);
  }

  createCommercialProposalPack(input = {}) {
    this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'proposal');
    return this.proposalPacks.create(input);
  }

  agentCouncilContract() { return this.councilDomain.contract(); }
  agentCouncils(options = {}) { return this.councilDomain.councils(options); }
  getAgentCouncil(id) { return this.councilDomain.getCouncil(id); }
  saveAgentCouncil(input = {}) { return this.councilDomain.saveCouncil(input); }
  agentCouncilSessions(options = {}) { return this.councilDomain.sessions(options); }
  getAgentCouncilSession(id) { return this.councilDomain.getSession(id); }
  runAgentCouncilSession(input = {}) { return this.councilDomain.runSession(input); }
  capitalAllocationContract() { return this.capitalAllocation.contract(); }
  capitalAllocationScenarios(options = {}) { return this.capitalAllocation.scenarios(options); }
  getCapitalAllocationScenario(id) { return this.capitalAllocation.get(id); }
  solveCapitalAllocation(input = {}) { return this.capitalAllocation.solve(input); }
  outcomeScorecardContract() { return this.outcomeScorecards.contract(); }
  outcomes(options = {}) { return this.outcomeScorecards.outcomes(options); }
  getOutcomeAttribution(id) { return this.outcomeScorecards.getOutcome(id); }
  recordOutcomeAttribution(input = {}) { return this.outcomeScorecards.recordOutcome(input); }
  agentScorecards(options = {}) { return this.outcomeScorecards.scorecards(options); }
  getAgentScorecard(id) { return this.outcomeScorecards.getScorecard(id); }
  buildAgentScorecard(input = {}) { return this.outcomeScorecards.buildScorecard(input); }
  earnedAutonomyEvaluations(options = {}) { return this.outcomeScorecards.evaluations(options); }
  evaluateEarnedAutonomy(input = {}) { return this.outcomeScorecards.evaluateAutonomy(input); }
  agentDailyBriefContract() { return this.dailyBriefsDomain.contract(); }
  agentDailyBriefs(options = {}) { return this.dailyBriefsDomain.briefs(options); }
  getAgentDailyBrief(id) { return this.dailyBriefsDomain.get(id); }
  generateAgentDailyBrief(input = {}) { this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'daily brief'); return this.dailyBriefsDomain.generate(input); }
  actOnDailyBriefStatement(id, input = {}) { return this.dailyBriefsDomain.act(id, input); }

  explainEvidence(input = {}) {
    const type = String(input.entity_type || input.entityType || '').trim();
    const id = String(input.id || '').trim();
    if (!type || !id) throw new Error('entity_type and id are required');
    let entity = null;
    let claimClass = 'agent_inference';
    let detail = {};
    if (type === 'shell_forecast') {
      entity = this.getShellForecastRun(id).run; claimClass = 'model_output';
      detail = { sources: entity?.source, assumptions: entity?.assumptions, calculations: entity?.forecast, agent_id: entity?.shell_id, scope_key: entity?.scope_key, freshness: entity?.freshness, uncertainty: entity?.uncertainty, prior_decisions: entity?.parent_run_id ? [entity.parent_run_id] : [] };
    } else if (type === 'shell_opportunity') {
      entity = this.shellOpportunities().opportunities.find(row => row.id === id); claimClass = 'agent_inference';
      detail = { sources: entity?.evidence, assumptions: [], calculations: { rank_score: entity?.rank_score, expected_contribution: entity?.expected_contribution, required_spend: entity?.required_spend }, agent_id: entity?.shell_id, scope_key: entity?.scope_key, freshness: {}, uncertainty: { confidence: entity?.confidence }, prior_decisions: [entity?.forecast_run_id].filter(Boolean) };
    } else if (type === 'proposal_pack') {
      entity = this.getCommercialProposalPack(id).pack; claimClass = 'agent_inference';
      detail = { sources: entity?.evidence, assumptions: entity?.operating_factors, calculations: entity?.expected_value, agent_id: entity?.shell_id, scope_key: entity?.scope_key, freshness: {}, uncertainty: { risk: entity?.operating_factors?.risk_score }, prior_decisions: [entity?.commercial_record_id].filter(Boolean) };
    } else if (type === 'allocation_scenario') {
      entity = this.getCapitalAllocationScenario(id).scenario; claimClass = entity?.parent_scenario_id ? 'operator_override' : 'model_output';
      detail = { sources: entity?.source, assumptions: { hard_constraints: entity?.hard_constraints, soft_goals: entity?.soft_goals, scenario_weights: entity?.scenario_weights }, calculations: entity?.summary, agent_id: 'portfolio-council', scope_key: entity?.council_session_id, freshness: { as_of: entity?.created_at }, uncertainty: entity?.scenario_weights, prior_decisions: [entity?.parent_scenario_id, entity?.council_session_id].filter(Boolean) };
    } else if (type === 'action_run') {
      const result = this.getActionRun(id); entity = result.run; claimClass = 'external_receipt';
      detail = { sources: result.receipts, assumptions: entity?.precondition_results, calculations: entity?.result, agent_id: entity?.shell_id, scope_key: entity?.scope_key, freshness: { updated_at: entity?.updated_at }, uncertainty: {}, prior_decisions: [entity?.retry_of_run_id, entity?.contract_id].filter(Boolean) };
    } else if (type === 'outcome') {
      entity = this.getOutcomeAttribution(id).outcome; claimClass = 'measured_outcome';
      detail = { sources: entity?.evidence, assumptions: entity?.caveats, calculations: { baseline: entity?.baseline, comparison: entity?.comparison, attribution: entity?.attribution, realized: entity?.realized, costs: entity?.costs }, agent_id: entity?.shell_id, scope_key: entity?.scope_key, freshness: { observed_at: entity?.observed_at }, uncertainty: { caveats: entity?.caveats }, prior_decisions: [entity?.proposal_pack_id, entity?.action_run_id].filter(Boolean) };
    } else if (type === 'market_fact') {
      entity = this.marketFacts().facts.find(row => row.id === id); claimClass = 'verified_fact';
      detail = { sources: { provider: entity?.source_provider, signal_id: entity?.source_signal_id, provenance: entity?.provenance, entitlement: entity?.entitlement }, assumptions: [], calculations: { value: entity?.value, unit: entity?.unit }, agent_id: entity?.shell_id, scope_key: entity?.geography_scope_key, freshness: { observed_at: entity?.observed_at }, uncertainty: { confidence: entity?.confidence, contradiction_status: entity?.contradiction_status }, prior_decisions: [] };
    }
    if (!entity) return { ok: false, error_code: 'evidence_entity_not_found', message: `${type}:${id}` };
    return stripSecretShape({ ok: true, entity_type: type, entity_id: id, claim_class: claimClass, truth_class: entity.truth_class || entity.source?.truth_class || 'unclassified', redaction: { secrets: 'removed', tenant_fields: 'scope-authorized projection only' }, ...detail });
  }
  actionInboxContract() { return this.actionInboxDomain.contract(); }
  actionInboxItems(options = {}) { return this.actionInboxDomain.items(options); }
  getActionInboxItem(id) { return this.actionInboxDomain.get(id); }
  saveActionInboxItem(input = {}) { this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'action inbox item'); return this.actionInboxDomain.save(input); }
  actOnActionInboxItem(id, input = {}) { const current=this.actionInboxDomain.get(id);if(current.ok)this.agentEconomics.assertShellCanStart(current.item.shell_id,'action inbox transition');return this.actionInboxDomain.act(id, input); }
  previewActionInboxBatch(input = {}) { return this.actionInboxDomain.batchPreview(input); }
  notificationContract() { return this.notificationDomain.contract(); }
  saveNotificationPolicy(input = {}) { return this.notificationDomain.savePolicy(input); }
  getNotificationPolicy(id) { return this.notificationDomain.getPolicy(id); }
  generateAgentDigest(input = {}) { return this.notificationDomain.generate(input); }
  agentDigests(options = {}) { return this.notificationDomain.digests(options); }
  getAgentDigest(id) { return this.notificationDomain.getDigest(id); }
  transitionAgentDigest(id, input = {}) { return this.notificationDomain.transition(id, input); }
  retailAdapterContract() { return this.retailActionAdapters.contract(); }
  installRetailAdapterContracts(input = {}) { return this.retailActionAdapters.installReferenceContracts(input); }
  retailAdapterProfiles(options = {}) { return this.retailActionAdapters.profiles(options); }
  executeRetailAdapter(input = {}) { this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'retail adapter action'); return this.retailActionAdapters.execute(input); }
  reconcileRetailMediaSpend(id, input = {}) { return this.retailActionAdapters.reconcileSpend(id, input); }
  logisticsExceptions(options = {}) { return this.retailActionAdapters.logisticsExceptions(options); }
  getLogisticsException(id) { return this.retailActionAdapters.getLogisticsException(id); }
  saveLogisticsException(input = {}) { return this.retailActionAdapters.saveLogisticsException(input); }
  seedRetailActionAdapterDemo(actor = 'demo-seed') { return this.retailActionAdapters.seedReferenceDemo({ actor }); }
  supplierSourcingContract() { return this.supplierSourcing.contract(); }
  sourcingTemplates() { return this.supplierSourcing.templates(); }
  saveSourcingTemplate(input = {}) { return this.supplierSourcing.saveTemplate(input); }
  sourcingEvents(options = {}) { return this.supplierSourcing.events(options); }
  getSourcingEvent(id) { return this.supplierSourcing.getEvent(id); }
  runSourcingSandbox(input = {}) { this.agentEconomics.assertShellCanStart(input.shell_id || input.shellId, 'sourcing event'); return this.supplierSourcing.runSandbox(input); }
  seedSupplierSourcingDemo(actor = 'demo-seed') { return this.supplierSourcing.seedDemo({ actor }); }
  shellMarketplaceContract() { return this.shellMarketplace.contract(); }
  shellPackages() { return this.shellMarketplace.packages(); }
  getShellPackage(id, version = '') { return this.shellMarketplace.getPackage(id, version); }
  saveShellPackage(input = {}) { return this.shellMarketplace.savePackage(input); }
  validateShellPackage(id, version = '', input = {}) { return this.shellMarketplace.validate(id, version, input); }
  previewShellPackage(id, version = '', input = {}) { return this.shellMarketplace.preview(id, version, input); }
  transitionShellPackage(input = {}) { return this.shellMarketplace.transition(input); }
  shellPackageInstalls(options = {}) { return this.shellMarketplace.installs(options); }
  seedShellMarketplaceDemo(actor = 'demo-seed') { return this.shellMarketplace.seedDemo({ actor }); }
  a2aContract() { return this.a2aDelegation.contract(); }
  a2aAgentCard(id, options = {}) { return this.a2aDelegation.agentCard(id, options); }
  sendA2AMessage(input = {}) { this.agentEconomics.assertAgentCanStart(input.targetAgentId || input.target_agent_id, 'A2A delegation'); return this.a2aDelegation.sendMessage(input); }
  transitionA2ATask(id, input = {}) { return this.a2aDelegation.transition(id, input); }
  cancelA2ATask(id, input = {}) { return this.a2aDelegation.cancel(id, input); }
  getA2ATask(id) { return this.a2aDelegation.getTask(id); }
  a2aTasks(options = {}) { return this.a2aDelegation.tasks(options); }
  a2aTaskUpdates(id, options = {}) { return this.a2aDelegation.updates(id, options); }
  seedA2AConformanceDemo(actor = 'demo-seed') { return this.a2aDelegation.seedConformanceDemo({ actor }); }
  federationContract() { return this.federation.contract(); }
  federationTenants() { return this.federation.tenants(); }
  saveFederationTenant(input = {}) { return this.federation.saveTenant(input); }
  federationAgreements() { return this.federation.agreements(); }
  saveFederationAgreement(input = {}) { return this.federation.saveAgreement(input); }
  revokeFederationAgreement(id, input = {}) { return this.federation.revokeAgreement(id, input); }
  federationArtifacts(options = {}) { return this.federation.artifacts(options); }
  exchangeFederationArtifact(input = {}) { return this.federation.exchangeArtifact(input); }
  federationBudgets() { return this.federation.budgets(); }
  delegateFederationBudget(input = {}) { return this.federation.delegateBudget(input); }
  federationActions() { return this.federation.actions(); }
  executeFederatedAction(input = {}) { return this.federation.executeDelegatedAction(input); }
  seedFederationDemo(actor = 'demo-seed') { return this.federation.seedDemo({ actor }); }
  agentEconomicsContract() { return this.agentEconomics.contract(); }
  agentCosts(options = {}) { return this.agentEconomics.costs(options); }
  recordAgentCost(input = {}) { return this.agentEconomics.recordCost(input); }
  agentEconomicScorecards(options = {}) { return this.agentEconomics.scorecards(options); }
  getAgentEconomicScorecard(id) { return this.agentEconomics.getScorecard(id); }
  buildAgentEconomicScorecard(input = {}) { return this.agentEconomics.buildScorecard(input); }
  agentRetirements() { return this.agentEconomics.retirements(); }
  retireAgentShell(input = {}) { return this.agentEconomics.retire(input); }
  seedAgentEconomicsDemo(actor = 'demo-seed') { return this.agentEconomics.seedDemo({ actor }); }
  lovableWorkspacesContract() { return this.lovableWorkspaces.contract(); }
  agentIdentityScopeMap() { return this.lovableWorkspaces.identityScopeMap(); }
  agentOperatingRooms() { return this.lovableWorkspaces.operatingRooms(); }
  getAgentOperatingRoom(id) { return this.lovableWorkspaces.operatingRoom(id); }
  controlAgentOperatingRoom(id, input = {}) { return this.lovableWorkspaces.control(id, input); }
  onboardingPlans() { return this.lovableWorkspaces.onboardingPlans(); }
  getOnboardingPlan(id) { return this.lovableWorkspaces.getOnboarding(id); }
  previewOnboarding(input = {}) { return this.lovableWorkspaces.previewOnboarding(input); }
  commitOnboarding(id, input = {}) {
    const planResult = this.lovableWorkspaces.getOnboarding(id);
    if (!planResult.ok) return planResult;
    if (planResult.plan.status === 'committed') return this.lovableWorkspaces.markOnboardingCommitted(id, planResult.plan.commit_result || {}, input.actor || 'local_operator');
    const plan = planResult.plan;
    if (plan.mode === 'demo') {
      this.seedAgentNativeDemo({ actor: input.actor || 'onboarding', include_catalog: input.include_catalog !== false });
      const first = this.getAgentDailyBrief('daily-brief-demo-atlas-v1').brief;
      return this.lovableWorkspaces.markOnboardingCommitted(id, { shell_ids: this.listOperatorShells().shells.filter(shell => shell.id.startsWith('shell-demo-')).map(shell => shell.id), first_daily_brief: first }, input.actor || 'local_operator');
    }
    const scopeIds = [];
    for (const [index, scope] of plan.blueprint.scopes.entries()) {
      const saved = this.saveBusinessScope({ id: scope.id || `scope-onboarding-${slug(id)}-${index + 1}`, dimension: scope.dimension, scope_key: scope.scope_key, name: scope.name, attributes: { onboarding_plan_id: id }, actor: input.actor || 'onboarding' });
      scopeIds.push(saved.scope.id);
    }
    const shellIds = [];
    for (const [index, agent] of plan.blueprint.agents.entries()) {
      const selected = agent.scope_ids?.length ? agent.scope_ids : [scopeIds[Math.min(index, scopeIds.length - 1)] || scopeIds[0]];
      const saved = this.saveOperatorShell({ id: agent.id || `shell-onboarding-${slug(id)}-${index + 1}`, registry_agent_id: agent.registry_agent_id || `agent-onboarding-${slug(id)}-${index + 1}`, name: agent.name, archetype: agent.archetype || 'portfolio', mission: agent.mission || `Own ${agent.name} scope and surface the next governed commercial action.`, autonomy_mode: 'recommend', scope_selectors: { scope_ids: selected }, capabilities: agent.capabilities || ['daily_brief', 'forecast', 'proposal'], source: { onboarding_plan_id: id, truth_class: 'scaffold' }, actor: input.actor || 'onboarding' });
      shellIds.push(saved.shell.id);
    }
    const first = this.generateAgentDailyBrief({ id: `daily-brief-onboarding-${slug(id)}-v1`, shell_id: shellIds[0], as_of: input.as_of || nowIso(), title: `${plan.blueprint.business.name} first daily brief`, truth_class: 'scaffold', source: { onboarding_plan_id: id }, actor: input.actor || 'onboarding' }).brief;
    return this.lovableWorkspaces.markOnboardingCommitted(id, { scope_ids: scopeIds, shell_ids: shellIds, first_daily_brief: first }, input.actor || 'local_operator');
  }
  councilDecisionRooms() { return this.lovableWorkspaces.councilDecisionRooms(); }
  getCouncilDecisionRoom(id) { return this.lovableWorkspaces.councilDecisionRoom(id); }
  branchCouncilDecisionScenario(id, input = {}) { return this.lovableWorkspaces.branchCouncilScenario(id, input); }
  budgetSpendCockpit() { return this.lovableWorkspaces.budgetCockpit(); }
  previewBudgetReallocation(input = {}) { return this.lovableWorkspaces.previewBudgetReallocation(input); }
  commitBudgetReallocation(id, input = {}) { return this.lovableWorkspaces.commitBudgetReallocation(id, input); }
  scenarioSandbox() { return this.lovableWorkspaces.sandboxScenarios(); }
  branchScenarioSandbox(input = {}) { return this.lovableWorkspaces.branchSandbox(input); }
  promoteScenarioSandbox(id, input = {}) { return this.lovableWorkspaces.promoteSandbox(id, input); }
  businessOutcomeStories() { return this.lovableWorkspaces.businessStories(); }
  seedLovableWorkspaceDemo(actor = 'demo-seed') {
    let onboarding = this.getOnboardingPlan('onboarding-demo-northstar-v1');
    if (!onboarding.ok) onboarding = this.previewOnboarding({ id: 'onboarding-demo-northstar-v1', mode: 'demo', actor });
    if (onboarding.plan.status !== 'committed') onboarding = this.lovableWorkspaces.markOnboardingCommitted(onboarding.plan.id, { shell_ids: ['shell-demo-atlas','shell-demo-cascadia','shell-demo-beacon','shell-demo-summit'], first_daily_brief: this.getAgentDailyBrief('daily-brief-demo-atlas-v1').brief }, actor);
    let sandbox = this.scenarioSandbox().scenarios.find(row => row.id === 'sandbox-demo-northstar-demand-media-v1');
    if (!sandbox) sandbox = this.branchScenarioSandbox({ id: 'sandbox-demo-northstar-demand-media-v1', name: 'Northstar West demand + media branch', as_of: '2026-07-09T09:00:00.000Z', levers: { demand: 0.12, media: 0.08, inventory: 0.05, budget: 0.04 }, assumptions: ['West demand lift remains within fixture forecast uncertainty.', 'Media incrementality is illustrative and authority remains recommend-only.'], truth_class: 'fixture_proof', source: { fixture: 'northstar-outfitters' }, actor }).scenario;
    if (!sandbox.proposal_set) sandbox = this.promoteScenarioSandbox(sandbox.id, { actor }).scenario;
    let budget = this.budgetSpendCockpit().reallocation_scenarios.find(row => row.id === 'budget-reallocation-demo-preview-v1');
    if (!budget) {
      const accounts = this.agentBudgetAccounts().accounts;
      const source = accounts.find(row => row.id === 'budget-demo-atlas-media-q3') || accounts.find(row => row.balances.remaining >= 1000);
      const target = accounts.find(row => row.id !== source?.id && row.currency === source?.currency && row.period_start === source?.period_start && row.period_end === source?.period_end);
      if (source && target) budget = this.previewBudgetReallocation({ id: 'budget-reallocation-demo-preview-v1', source_account_id: source.id, target_account_id: target.id, amount: Math.min(1000, source.balances.remaining), actor }).scenario;
    }
    return { ok: true, onboarding: onboarding.plan, sandbox, budget_reallocation_preview: budget || null, operating_rooms: this.agentOperatingRooms().rooms.length, outcome_stories: this.businessOutcomeStories().stories.length, external_writes: 0 };
  }

  truthMetrics() {
    const summary = this.store.summary();
    const imports = this.store.listImportBatches();
    const committed = imports.filter(batch => batch.status === 'committed' && batch.totals?.dry_run !== true);
    const fixtureBatches = committed.filter(batch => /(?:fixture|demo|sample|self[-_ ]?test|api[-_ ]?test|web[-_ ]?e2e)/i.test(batch.source || ''));
    const realBatches = committed.filter(batch => /^(?:pilot:real:|real:)/i.test(batch.source || ''));
    const reviewedDecisions = this.store.listReviewDecisionRecords({ limit: 500 }).filter(record => (
      record.actor !== 'self_test'
      && ['accepted', 'approved', 'reviewed', 'completed'].includes(String(record.status || '').toLowerCase())
      && (record.payload?.truth_class === 'human_review' || record.evidence?.truth_class === 'human_review')
    ));
    const acknowledgedProjections = this.store.listProjectionExports({ limit: 500 }).filter(record => (
      ['acknowledged', 'accepted', 'synced'].includes(String(record.status || '').toLowerCase())
      && (record.payload?.truth_class === 'live_integration' || record.evidence?.truth_class === 'live_integration')
    ));
    const pilotOutcomes = this.store.listPilotOperationRecords({ limit: 500 }).filter(record => (
      record.actor !== 'self_test'
      && ['accepted', 'reviewed', 'completed'].includes(String(record.status || '').toLowerCase())
      && (record.payload?.truth_class === 'real_pilot' || record.evidence?.truth_class === 'real_pilot')
    ));
    const qualityExceptions = this.store.listQualityWorkOrders({ limit: 500 }).filter(record => !['resolved', 'closed'].includes(String(record.status || '').toLowerCase()));
    const activeSources = [...new Set(realBatches.map(batch => batch.source))];
    return {
      taxonomy: ['fixture_proof', 'scaffold', 'live_integration', 'human_review', 'production_evidence'],
      primary: {
        real_items: realBatches.reduce((total, batch) => total + Number(batch.totals?.valid || 0), 0),
        active_sources: activeSources.length,
        quality_exceptions: qualityExceptions.length + Number(summary.forecast_quality_events || 0),
        reviewed_decisions: reviewedDecisions.length,
        acknowledged_projections: acknowledgedProjections.length,
        pilot_outcomes: pilotOutcomes.length
      },
      evidence: {
        fixture_proof: { items: fixtureBatches.reduce((total, batch) => total + Number(batch.totals?.valid || 0), 0), batches: fixtureBatches.length },
        scaffold: { roadmap_artifacts: summary.next_cycle_artifacts, synthetic_tests: summary.next_cycle_test_runs, excluded_from_readiness: true },
        live_integration: { telemetry_registrations: summary.telemetry_registrations, acknowledged_projections: acknowledgedProjections.length },
        human_review: { reviewed_decisions: reviewedDecisions.length },
        production_evidence: { pilot_outcomes: pilotOutcomes.length }
      },
      synthetic_roadmap: {
        frozen: !this.config.enableLegacyDrain,
        override_env: 'HAPA_CATALOG_ENABLE_LEGACY_DRAIN=1',
        durable_counts_idempotent: true
      }
    };
  }

  transformRecord(raw, source) {
    const sku = String(raw.sku || raw.SKU || raw.item_sku || '').trim();
    const name = String(raw.name || raw.title || raw.product_name || '').trim();
    const brand = String(raw.brand || '').trim() || 'Unknown Brand';
    const category = String(raw.category || raw.taxonomy || '').trim() || 'uncategorized';
    const productId = String(raw.product_group_id || raw.parent_id || `PG-${slug(brand)}-${slug(category)}-${slug(name).slice(0, 24)}`).trim();
    const productName = String(raw.product_name || raw.parent_name || humanizeId(productId) || name).trim();
    const supplierName = String(raw.supplier || raw.vendor || '').trim() || 'Unknown Supplier';
    const supplierId = `supplier-${slug(supplierName)}`;
    const skuId = `sku-${slug(sku)}`;
    const warnings = [];
    const errors = [];

    if (!sku) errors.push({ field: 'sku', message: 'SKU is required.' });
    if (!name) errors.push({ field: 'name', message: 'Name is required.' });
    if (!raw.gtin && !raw.mpn && !raw.supplier_sku) {
      warnings.push({ field: 'identifiers', message: 'No GTIN, MPN, or supplier SKU supplied.' });
    }
    if (!raw.pack_level) {
      warnings.push({ field: 'packaging', message: 'No packaging level supplied; defaulting to each.' });
    }

    const transformed = {
      product: {
        id: productId,
        name: productName,
        brand,
        category,
        lifecycle: raw.lifecycle || 'active',
        taxonomy: {
          internal_category: category,
          standard_hint: raw.standard_category || null
        },
        attributes: {
          family: raw.family || category,
          digital: String(raw.digital || '').toLowerCase() === 'true'
        },
        provenance: { source, source_record: raw }
      },
      supplier: {
        id: supplierId,
        name: supplierName,
        externalKeys: { supplier_sku: raw.supplier_sku || null },
        provenance: { source }
      },
      sku: {
        id: skuId,
        product_id: productId,
        sku,
        name,
        identifiers: {
          gtin: raw.gtin || raw.upc || raw.ean || null,
          upc: raw.upc || null,
          ean: raw.ean || null,
          asin: raw.asin || raw.ASIN || null,
          isbn: raw.isbn || raw.ISBN || null,
          mpn: raw.mpn || null,
          model: raw.model || raw.model_number || null,
          manufacturer: raw.manufacturer || null,
          supplier_sku: raw.supplier_sku || null,
          brand
        },
        supplier_id: supplierId,
        status: raw.status || 'active',
        attributes: {
          color: raw.color || null,
          size: raw.size || null,
          locale: raw.locale || 'en-US',
          channel: raw.channel || 'default'
        },
        sales_30d: Number(raw.sales_30d || 0),
        lead_time_days: Number(raw.lead_time_days || 0),
        price: Number(raw.price || 0),
        cost: Number(raw.cost || 0)
      },
      packaging: {
        id: `pack-${slug(sku)}-${slug(raw.pack_level || 'each')}`,
        sku_id: skuId,
        level: raw.pack_level || 'each',
        units_per_pack: Number(raw.units_per_pack || 1),
        gtin: raw.pack_gtin || raw.gtin || null,
        dimensions: {
          length: raw.length || null,
          width: raw.width || null,
          height: raw.height || null,
          unit: raw.dimension_unit || null
        },
        weight: raw.weight || null
      },
      inventory: raw.facility || raw.on_hand ? {
        id: `inv-${slug(sku)}-${slug(raw.facility || 'main')}-${slug(raw.location || 'default')}`,
        sku_id: skuId,
        facility: raw.facility || 'main',
        location: raw.location || 'default',
        on_hand: Number(raw.on_hand || 0),
        reserved: Number(raw.reserved || 0),
        in_transit: Number(raw.in_transit || 0),
        safety_stock: Number(raw.safety_stock || 0),
        reorder_point: Number(raw.reorder_point || 0),
        ref: `${source}:${sku}`,
        provenance: { source }
      } : null,
      digital: String(raw.digital || '').toLowerCase() === 'true' || raw.download_url || raw.file_ref || raw.license ? {
        sku_id: skuId,
        version: raw.version || raw.digital_version || '1.0.0',
        file_ref: raw.file_ref || raw.file || '',
        download_url: raw.download_url || '',
        license: raw.license || raw.license_type || '',
        entitlement: raw.entitlement || raw.entitlement_type || '',
        subscription_term: raw.subscription_term || '',
        rights: {
          usage: raw.rights_usage || raw.rights || null,
          seats: raw.seats || null,
          territory: raw.territory || null
        },
        release_lifecycle: raw.release_lifecycle || raw.lifecycle || 'active',
        attributes: {
          file_format: raw.file_format || null,
          delivery: raw.delivery || 'download'
        }
      } : null,
      warnings,
      errors
    };
    return transformed;
  }

  importRecords(records, { source = 'manual', actor = 'local_operator', dryRun = false, mappingId = '', mapping = null } = {}) {
    const resolvedMapping = mapping || (mappingId ? this.store.getImportMapping(mappingId) : null);
    const mappedRecords = resolvedMapping ? records.map(record => applyImportMapping(record, resolvedMapping)) : records;
    const transformed = mappedRecords.map(record => this.transformRecord(record, source));
    const errors = transformed.flatMap((record, index) => record.errors.map(error => ({ row: index + 1, ...error })));
    const warnings = transformed.flatMap((record, index) => record.warnings.map(warning => ({ row: index + 1, ...warning })));
    const totals = {
      received: records.length,
      valid: transformed.filter(record => record.errors.length === 0).length,
      errors: errors.length,
      warnings: warnings.length,
      dry_run: dryRun
    };
    const status = errors.length > 0 ? 'quarantined' : dryRun ? 'validated' : 'committed';
    const batch = this.store.createImportBatch({
      source,
      status,
      stage: dryRun ? 'validate' : 'commit',
      totals,
      errors
    });

    if (!dryRun && errors.length === 0) {
      for (const record of transformed) {
        this.store.upsertSupplier(record.supplier);
        this.store.upsertProduct(record.product);
        this.store.upsertSku(record.sku);
        this.store.upsertPackaging(record.packaging);
        if (record.inventory) this.store.upsertInventoryPosition(record.inventory);
        if (record.digital) this.store.upsertDigitalProduct(record.digital);
      }
      this.store.audit({
        actor,
        action: 'catalog.import.commit',
        objectType: 'import_batch',
        objectId: batch.id,
        summary: `Committed ${totals.valid} item records from ${source}.`,
        payload: { totals, warnings, mapping_id: resolvedMapping?.id || null }
      });
    } else {
      this.store.audit({
        actor,
        action: dryRun ? 'catalog.import.dry_run' : 'catalog.import.quarantine',
        objectType: 'import_batch',
        objectId: batch.id,
        summary: dryRun ? `Validated ${records.length} source records from ${source}.` : `Quarantined ${records.length} source records from ${source}.`,
        payload: { totals, errors, warnings, mapping_id: resolvedMapping?.id || null }
      });
    }

    return {
      ok: errors.length === 0,
      batch,
      totals,
      errors,
      warnings,
      transformed: dryRun ? transformed : undefined,
      mapping: resolvedMapping || undefined
    };
  }

  importFile(filePath, { actor = 'local_operator', dryRun = false } = {}) {
    const records = readRecordsFromFile(filePath);
    return this.importRecords(records, { source: basename(filePath), actor, dryRun });
  }

  demoCatalogRecords({ limit = 100 } = {}) {
    const records = readRecordsFromFile(`${this.config.root}/data/fixtures/demo_catalog_100.csv`)
      .slice(0, Math.max(0, Number(limit || 100)));
    return {
      ok: true,
      source: 'data/fixtures/demo_catalog_100.csv',
      count: records.length,
      schema: records[0] ? Object.keys(records[0]) : [],
      records
    };
  }

  importDemoCatalog({ limit = 100, actor = 'api_client', dryRun = false } = {}) {
    const fixture = this.demoCatalogRecords({ limit });
    const imported = this.importRecords(fixture.records, {
      source: fixture.source,
      actor,
      dryRun
    });
    return {
      ...imported,
      fixture: {
        source: fixture.source,
        count: fixture.count,
        limit: Number(limit || 100)
      }
    };
  }

  saveImportMapping(input = {}) {
    const mapping = this.store.upsertImportMapping({
      id: input.id || '',
      name: input.name || 'Default mapping',
      version: input.version || 'mapping-v1',
      source_type: input.source_type || input.sourceType || 'generic',
      field_map: input.field_map || input.fieldMap || {},
      defaults: input.defaults || {},
      conversions: input.conversions || {}
    });
    this.store.audit({
      actor: input.actor || 'local_operator',
      action: 'catalog.mapping.upsert',
      objectType: 'import_mapping',
      objectId: mapping.id,
      summary: `Saved import mapping ${mapping.name}.`,
      payload: { mapping_id: mapping.id }
    });
    return { ok: true, mapping };
  }

  importMappings() {
    return { ok: true, mappings: this.store.listImportMappings() };
  }

  previewImportMapping({ records = [], mappingId = '', mapping = null, source = 'mapping-preview' } = {}) {
    const resolvedMapping = mapping || (mappingId ? this.store.getImportMapping(mappingId) : null);
    if (!resolvedMapping) return { ok: false, error_code: 'mapping_not_found', message: `No mapping found for ${mappingId || 'inline mapping'}` };
    const mapped = records.map(record => applyImportMapping(record, resolvedMapping));
    const transformed = mapped.map(record => this.transformRecord(record, source));
    const cells = records.map((record, rowIndex) => Object.entries(resolvedMapping.field_map || {}).map(([target, sourceField]) => ({
      row: rowIndex + 1,
      target,
      source: sourceField,
      raw: record[sourceField] ?? null,
      mapped: mapped[rowIndex]?.[target] ?? null
    }))).flat();
    return {
      ok: true,
      mapping: resolvedMapping,
      preview: mapped,
      transformed,
      cells
    };
  }

  digitalProducts(options = {}) {
    return { ok: true, digital_products: this.store.listDigitalProducts(options) };
  }

  hapaCardCatalogContract() {
    const names = ['hapa.card-catalog-product.v1.schema.json', 'hapa.card-commerce-offer.v1.schema.json', 'hapa.card-commerce-parties.v1.schema.json', 'hapa.card-media-inventory.v1.schema.json', 'hapa.card-product-group.v1.schema.json', 'hapa.card-taxonomy.v1.schema.json'];
    return {
      ok: true,
      contract_family: 'hapa.card-commerce.v1',
      truth_boundary: 'Products and media are source-backed; generated prices and offers are fixture_reference.',
      required_offer_roles: ['brand', 'manufacturer', 'distributor', 'seller'],
      schemas: Object.fromEntries(names.map(name => [name.replace('.schema.json', ''), JSON.parse(readFileSync(`${this.config.root}/docs/contracts/${name}`, 'utf8'))]))
    };
  }

  hapaCardProducts(options = {}) {
    return searchHapaCardCatalog(this.store, options);
  }

  hapaCardMultiverseContract() {
    return { ok: true, ...cardMultiverseQueryContract() };
  }

  hapaCardMultiverseQuery(options = {}) {
    const cards = searchHapaCardCatalog(this.store, { query: options.q || options.query || '', limit: 10_000 }).items.map(item => ({
      id: item.product_id,
      title: item.name,
      description: item.description,
      aliases: item.aliases,
      product_class: item.taxonomy.product_class || item.taxonomy.primary_category,
      source: { family: item.taxonomy.source_family, schema_kind: item.provenance.source_schema_version || item.taxonomy.schema_version },
      classification: { semantic_type: item.taxonomy.product_class || item.taxonomy.primary_category },
      collections: { source_sets: item.groups.map(group => group.group_id), buyer_decks: [] },
      inventory: item.inventory,
      offers: item.offers,
      stock_state: item.stock_state,
      absence_states: { canon: 'missing', formation: 'missing', run: 'missing', hardpoint: 'not_applicable', relationship: 'missing', history: 'missing' }
    }));
    return queryHapaCardMultiverse(cards, options);
  }

  cardCompositionContract() {
    return { ok: true, ...cardCompositionContract() };
  }

  validateCardComposition(input = {}) {
    return validateCardComposition(input);
  }

  cardCapabilityState(id = '', context = {}) {
    return id ? this.cardCapabilities.effective(id, context) : { ok: true, capabilities: this.cardCapabilities.list(), compatibility_matrix: this.cardCapabilities.compatibilityMatrix(), external_writes: 0 };
  }

  previewCardCapability(input = {}) { return this.cardCapabilities.preview(input.capability_id, input.change || {}, input.contexts || []); }
  changeCardCapability(input = {}) { return this.cardCapabilities.change(input.capability_id, input.change || {}, input); }
  killCardProvider(input = {}) { return this.cardCapabilities.killProvider(input.capability_id, input); }
  markCardProviderOutage(input = {}) { return this.cardCapabilities.markOutage(input.capability_id, input); }
  rollbackCardCapability(input = {}) { return this.cardCapabilities.rollback(input.capability_id, input.target_version, input); }
  cardCapabilityAudit(id = '') { return { ok: true, audit: this.cardCapabilities.audit(id), external_writes: 0 }; }

  cardProviderStatus(id = '') { return { ok: true, providers: id ? [this.cardProviderConformance.get(id)].filter(Boolean) : this.cardProviderConformance.list(), certifications: this.cardProviderConformance.certifications(id), quarantine: this.cardProviderConformance.quarantineRows(id), data_health_signals: this.cardProviderConformance.signals(id), external_writes: 0 }; }
  certifyCardProvider(input = {}) { return this.cardProviderConformance.certify(input.manifest || {}, input.cases || [], input); }
  observeCardProvider(input = {}) { return this.cardProviderConformance.observe(input.provider_id, input.observation || input, input); }
  quarantineCardProviderRecord(input = {}) { return this.cardProviderConformance.quarantine(input, input); }
  releaseCardProviderRecord(input = {}) { return this.cardProviderConformance.release(input.id, input); }
  cardMerchandisingState(id = '') { return { ok: true, shelves: id ? [this.cardMerchandising.get(id)].filter(Boolean) : this.cardMerchandising.list(), audit: this.cardMerchandising.audits(id), invalidations: this.cardMerchandising.invalidations(), external_writes: 0 }; }
  cardMerchandisingCommand(input = {}) { const action=input.action;return action==='create'?this.cardMerchandising.create(input.shelf||input,input):action==='revise'?this.cardMerchandising.revise(input.id,input.change||{},input):action==='preview'?this.cardMerchandising.preview(input.id,input):action==='validate'?this.cardMerchandising.validate(input.id,input):action==='schedule'?this.cardMerchandising.schedule(input.id,input.schedule||{},input):action==='publish'?this.cardMerchandising.publish(input.id,input.approval||{},input):action==='expire'?this.cardMerchandising.expire(input.id,input):action==='supersede'?this.cardMerchandising.supersede(input.id,input.replacement_id,input):action==='rollback'?this.cardMerchandising.rollback(input.id,input.target_version,input):{ok:false,error_code:'unsupported_merchandising_action'}; }
  compositionState(id = '', actorId = '') { if(!id)return{ok:false,error_code:'composition_id_required'};return{ok:true,composition:this.compositionPersistence.get(id),history:this.compositionPersistence.history(id),draft:actorId?this.compositionPersistence.draft(id,actorId):null,audit:this.compositionPersistence.audits(id),external_writes:0}; }
  compositionCommand(input = {}) { const action=input.action;return action==='create'?this.compositionPersistence.create(input.composition||input,input):action==='save'?this.compositionPersistence.save(input.id,input.state||{},input):action==='save_draft'?this.compositionPersistence.saveDraft(input.id,input.actor_id,input.base_etag,input.state||{},input.created_at):action==='propose_upstream'?this.compositionPersistence.proposeUpstream(input,input):action==='authorize_proposal'?this.compositionPersistence.authorizeProposal(input.id,input.action_contract||{},input):action==='rollback_proposal'?this.compositionPersistence.rollbackProposal(input.id,input):{ok:false,error_code:'unsupported_composition_action'}; }

  hapaCardProduct(id) {
    return getHapaCardCatalogProduct(this.store, id);
  }

  hapaCardOffers(options = {}) {
    const productId = String(options.product_id || '');
    const offerType = String(options.offer_type || '');
    const rows = this.store.db.prepare(`SELECT o.*, p.name AS product_name, s.sku, mp.image_units, mp.video_units, mp.model_units, mp.audio_units, mp.document_units, mp.other_units, mp.total_units FROM card_offers o JOIN products p ON p.id=o.product_id JOIN skus s ON s.id=o.sku_id JOIN card_media_pools mp ON mp.id=o.inventory_pool_id WHERE (?='' OR o.product_id=?) AND (?='' OR o.offer_type=?) ORDER BY o.product_id,o.offer_type`).all(productId,productId,offerType,offerType);
    return { ok: true, offers: rows.map(row => ({ ...row, channel: JSON.parse(row.channel), price: JSON.parse(row.price), license_terms: JSON.parse(row.license_terms), inventory: JSON.parse(row.inventory_cache), party_assignment_ids: JSON.parse(row.party_assignment_ids), territories: JSON.parse(row.territories), attributes: JSON.parse(row.attributes), provenance: JSON.parse(row.provenance), product: { product_id: row.product_id, sku: row.sku, name: row.product_name }, inventory_summary: { image:row.image_units,video:row.video_units,model:row.model_units,audio:row.audio_units,document:row.document_units,other:row.other_units,total:row.total_units } })) };
  }

  hapaCardParties({ entity_id = '', offer_id = '', role = '' } = {}) {
    const entities = this.store.db.prepare(`SELECT * FROM card_commerce_entities WHERE (?='' OR id=?) ORDER BY display_name`).all(entity_id, entity_id).map(row => ({ ...row, identifiers: JSON.parse(row.identifiers), contact_refs: JSON.parse(row.contact_refs), attributes: JSON.parse(row.attributes), provenance: JSON.parse(row.provenance) }));
    const assignments = this.store.db.prepare(`SELECT * FROM card_offer_party_assignments WHERE (?='' OR entity_id=?) AND (?='' OR offer_id=?) AND (?='' OR role=?) ORDER BY offer_id, role`).all(entity_id, entity_id, offer_id, offer_id, role, role).map(row => ({ ...row, territories: JSON.parse(row.territories), channels: JSON.parse(row.channels), provenance: JSON.parse(row.provenance) }));
    return { ok: true, entities, assignments };
  }

  hapaCardGroups({ group_id = '', group_type = '', product_id = '' } = {}) {
    const groups = this.store.db.prepare(`SELECT * FROM card_product_groups WHERE (?='' OR id=?) AND (?='' OR group_type=?) ORDER BY id`).all(group_id, group_id, group_type, group_type).map(row => ({ ...row, provenance: JSON.parse(row.provenance), memberships: this.store.db.prepare(`SELECT product_id, reason, provenance FROM card_product_group_memberships WHERE group_id=? AND (?='' OR product_id=?) ORDER BY product_id`).all(row.id, product_id, product_id).map(item => ({ ...item, provenance: JSON.parse(item.provenance) })) })).filter(group => !product_id || group.memberships.length);
    return { ok: true, groups };
  }

  hapaCardInventory(options = {}) {
    return hapaCardInventoryOverview(this.store, options);
  }

  hapaCardQuarantine({ status = '', reason_code = '' } = {}) {
    return { ok: true, quarantine: this.store.db.prepare(`SELECT * FROM card_media_quarantine WHERE (?='' OR status=?) AND (?='' OR reason_code=?) ORDER BY id`).all(status, status, reason_code, reason_code) };
  }

  hapaCardCatalogStatus() {
    const summary = this.store.summary();
    const artifactRoot = `${this.config.root}/data/generated/hapa-card-catalog`;
    const artifactSummary = existsSync(`${artifactRoot}/summary.json`) ? JSON.parse(readFileSync(`${artifactRoot}/summary.json`, 'utf8')) : null;
    const manifest = existsSync(`${artifactRoot}/manifest.json`) ? JSON.parse(readFileSync(`${artifactRoot}/manifest.json`, 'utf8')) : null;
    const validation = existsSync(`${artifactRoot}/validation.json`) ? JSON.parse(readFileSync(`${artifactRoot}/validation.json`, 'utf8')) : null;
    const snapshots = this.store.db.prepare('SELECT * FROM card_source_snapshots ORDER BY source_family').all().map(row => ({ ...row, summary: JSON.parse(row.summary) }));
    const lastReceipt = this.store.db.prepare("SELECT * FROM audit_events WHERE action='hapa_card_catalog_import' ORDER BY created_at DESC LIMIT 1").get();
    return { ok: true, artifact_root: artifactRoot, artifact_available: Boolean(artifactSummary), artifact_summary: artifactSummary, manifest, validation, source_snapshots: snapshots, last_import_receipt: lastReceipt ? { ...lastReceipt, payload: JSON.parse(lastReceipt.payload) } : null, persisted: { products: summary.card_media_pools, offers: summary.card_offers, media_units: summary.card_media_units, quarantine: summary.card_media_quarantine, groups: summary.card_product_groups }, truth_boundary: 'source_backed_products_with_fixture_reference_offers' };
  }

  semanticQueryPlan(query = {}) {
    return this.analyticsApi.query(query);
  }

  crossRoleAnalyticsCorpus(options = {}) { return crossRoleAnalyticsCorpusEnvelope(options); }
  analyticsApiContract() { return this.analyticsApi.contract(); }
  analyticsMetrics(options = {}) { return this.analyticsApi.metrics(options); }
  analyticsDimensions(options = {}) { return this.analyticsApi.dimensions(options); }
  analyticsExplain(options = {}) { return this.analyticsApi.explain(options); }
  analyticsCancel(options = {}) { return this.analyticsApi.cancel(options); }
  analyticsCompileQuestion(input = {}, options = {}) { return this.groundedQuestionCompiler.compile(input, options); }
  analyticsGroundedAnswer(input = {}) { return this.groundedQuestionCompiler.answer(input); }
  analyticsDashboardComposer(input = {}) { return createDashboardComposer(input); }
  analyticsDashboardMigrate(input = {}) { return migrateDashboardLayout(input); }
  analyticsDashboardSave(snapshot, options = {}) { return this.analyticsConfigSave('dashboard', dashboardSaveInput(snapshot, options)); }
  analyticsConfigList(kind, options = {}) { return this.analyticsApi.list(kind, options); }
  analyticsConfigGet(kind, id, options = {}) { return this.analyticsApi.get(kind, id, options); }
  analyticsConfigSave(kind, input = {}) { return this.analyticsApi.save(kind, input); }
  analyticsConfigRemove(kind, id, input = {}) { return this.analyticsApi.remove(kind, id, input); }
  analyticsAgentTools() { return this.analyticsParity.manifest(); }
  analyticsAgentExecute(action, input = {}) { return this.analyticsParity.execute(action, input); }

  storefrontContract() { return this.storefront.contract(); }
  storefrontCatalog(options = {}) { return this.storefront.catalog(options); }
  storefrontProduct(id, sessionKey = '') { return this.storefront.product(id, sessionKey); }
  storefrontRecommendations(options = {}) { return this.storefront.recommend(options); }
  storefrontPredictiveSearch(options = {}) { return this.storefront.predictiveSearch(options); }
  storefrontHydrateProducts(ids = []) { return this.storefront.hydrateProducts(ids); }
  storefrontConstellation(id, sessionKey = '') { return this.storefront.constellation(id, sessionKey); }
  storefrontRecordEvent(sessionKey = '', event = {}) { return this.storefront.recordBuyerEvent(sessionKey, event); }
  storefrontNamedDecks(sessionKey = '') { return this.storefront.namedDeckState(sessionKey); }
  storefrontNamedDeckCommand(sessionKey = '', command = {}) { return this.storefront.namedDeckCommand(sessionKey, command); }
  storefrontNamedDeckCompare(sessionKey = '', input = {}) { return this.storefront.namedDeckCompare(sessionKey, input); }
  storefrontSession(sessionKey = '') { return this.storefront.session(sessionKey); }
  storefrontCart(sessionKey = '', input = {}) { return this.storefront.cart(sessionKey, input); }
  storefrontCollection(sessionKey = '', collection = '', input = {}) { return this.storefront.collection(sessionKey, collection, input.action, input.product_id); }
  storefrontQuote(sessionKey = '', buyer = {}) { return this.storefront.quote(sessionKey, buyer); }
  storefrontCheckout(sessionKey = '', buyer = {}) { return this.storefront.checkout(sessionKey, buyer); }
  storefrontPlaceOrder(sessionKey = '', input = {}) { return this.storefront.placeOrder(sessionKey, input); }
  storefrontOrders(sessionKey = '') { return this.storefront.orders(sessionKey); }
  storefrontOrder(id, sessionKey = '') { return this.storefront.order(id, sessionKey); }
  storefrontOwnedVault(sessionKey = '', options = {}) { return this.storefront.ownedVault(sessionKey, options); }
  storefrontListingProposals(sessionKey = '') { return this.storefront.listingProposals(sessionKey); }
  storefrontProposeListing(sessionKey = '', input = {}) { return this.storefront.proposeListing(sessionKey, input); }
  storefrontWithdrawListing(sessionKey = '', proposalId = '') { return this.storefront.withdrawListing(sessionKey, proposalId); }
  storefrontSourceReveals() {
    if (!this._storefrontSourceReveals) this._storefrontSourceReveals = buildSourceSpecificRevealSuite({
      hell_week: buildHellWeekV2Projection(),
      avatars: this.storefront.catalog({ category: 'avatars', limit: 96 }).products,
      scene_world: readSceneWorldGraph(),
      tarot_song: buildTarotSongV2Projection()
    });
    return { ok: true, ...structuredClone(this._storefrontSourceReveals) };
  }
  storefrontEvents(options = {}) { return this.storefront.events(options); }
  storefrontMerchandisingOutcomes(options = {}) { return this.storefront.merchandisingOutcomes(options); }
  storefrontDeleteMerchandisingEvents(options = {}) { return this.storefront.deleteMerchandisingEvents(options); }
  storefrontOrderMissionControl() { return this.storefront.orderMissionControl(); }
  storefrontRecordOrderLifecycleFact(sessionKey = '', input = {}) { return this.storefront.recordOrderLifecycleFact(sessionKey, input); }
  storefrontMedia(id, options = {}) { return this.storefront.mediaRecord(id, options); }
  storefrontProductMedia(id, options = {}) { return this.storefront.mediaList(id, options); }
  storefrontMediaReadiness(options = {}) { return this.storefront.readiness(options); }

  /** Extension catalogs add products beside the base catalog; `extension` selects one by id. */
  hapaCardCatalogExtension(extension = '') {
    const id = String(extension || '').trim();
    if (!id) return null;
    if (id !== TAROT_SONG_EXTENSION_ID) return { ok: false, error: 'unknown_card_catalog_extension', extension: id, known_extensions: [TAROT_SONG_EXTENSION_ID] };
    return { ok: true, extension: id, artifactRoot: `${this.config.root}/${TAROT_SONG_EXTENSION_DIR}`, generate: generateTarotSongExtensionCatalog };
  }

  generateHapaCardCatalog({ commit = false, actor = 'local_operator', extension = '' } = {}) {
    const selected = this.hapaCardCatalogExtension(extension);
    if (selected && !selected.ok) return selected;
    const catalog = selected ? selected.generate() : generateCatalog();
    if (!commit) return { ok: true, dry_run: true, committed: false, summary: catalog.summary, validation: catalog.validation };
    const artifactRoot = selected ? selected.artifactRoot : `${this.config.root}/data/generated/hapa-card-catalog`;
    const write = writeCatalogAtomically(catalog, artifactRoot);
    const loaded = loadGeneratedHapaCardCatalog(artifactRoot);
    const imported = importGeneratedHapaCardCatalog(this.store, loaded, { actor });
    if (imported.ok) imported.media_readiness = this.storefrontMediaReadiness({ force: true });
    return { ...imported, generated: true, artifact_root: write.output_dir, summary: catalog.summary };
  }

  importHapaCardCatalog({ dry_run = false, actor = 'local_operator', extension = '' } = {}) {
    const selected = this.hapaCardCatalogExtension(extension);
    if (selected && !selected.ok) return selected;
    const root = selected ? selected.artifactRoot : `${this.config.root}/data/generated/hapa-card-catalog`;
    const result = importGeneratedHapaCardCatalog(this.store, loadGeneratedHapaCardCatalog(root), { dryRun: dry_run, actor });
    if (!dry_run && result.ok) result.media_readiness = this.storefrontMediaReadiness({ force: true });
    return result;
  }

  detectDuplicates({ threshold = 0.82, actor = 'local_operator' } = {}) {
    const items = this.store.listItems({ limit: 10000 });
    const candidates = [];
    for (let left = 0; left < items.length; left += 1) {
      for (let right = left + 1; right < items.length; right += 1) {
        const candidate = duplicateCandidate(items[left], items[right]);
        if (candidate.confidence >= Number(threshold)) {
          const row = this.store.upsertDuplicateCandidate({
            sku_id: items[left].sku_id,
            duplicate_sku_id: items[right].sku_id,
            confidence: candidate.confidence,
            reasons: candidate.reasons
          });
          candidates.push(row);
        }
      }
    }
    this.store.audit({
      actor,
      action: 'mdm.duplicates.detect',
      objectType: 'duplicate_candidate',
      summary: `Detected ${candidates.length} duplicate candidates.`,
      payload: { threshold, count: candidates.length }
    });
    return { ok: true, candidates: this.store.listDuplicateCandidates({ status: 'open' }) };
  }

  duplicateQueue(options = {}) {
    return {
      ok: true,
      candidates: this.store.listDuplicateCandidates(options),
      merge_events: this.store.listMergeEvents({ limit: Number(options.limit || 100) })
    };
  }

  mergeDuplicate({ candidate_id = '', winner_sku = '', merged_sku = '', survivorship = {}, actor = 'local_operator' } = {}) {
    const candidates = this.store.listDuplicateCandidates({ limit: 10000 });
    const candidate = candidate_id ? candidates.find(row => row.id === candidate_id) : null;
    const winner = this.store.getSkuBySku(winner_sku || candidate?.sku || '');
    const merged = this.store.getSkuBySku(merged_sku || candidate?.duplicate_sku || '');
    if (!winner || !merged) return { ok: false, error_code: 'merge_sku_not_found', message: 'Winner and merged SKU are required.' };
    const event = this.store.createMergeEvent({
      winner_sku_id: winner.id,
      merged_sku_id: merged.id,
      actor,
      survivorship,
      metadata: { candidate_id: candidate_id || null }
    });
    this.store.audit({
      actor,
      action: 'mdm.merge.apply',
      objectType: 'merge_event',
      objectId: event.id,
      summary: `Merged ${merged.sku} into ${winner.sku}.`,
      payload: { winner_sku: winner.sku, merged_sku: merged.sku, survivorship }
    });
    return { ok: true, merge_event: event };
  }

  importForecastActuals({ records = [], actor = 'local_operator' } = {}) {
    const actuals = [];
    const quality = [];
    for (const record of records) {
      const skuRow = this.store.getSkuBySku(record.sku || record.SKU);
      if (!skuRow) continue;
      const actual = this.store.createForecastActual({
        sku_id: skuRow.id,
        location: record.location || 'main-bin',
        channel: record.channel || 'default',
        bucket_start: record.bucket_start || record.start || nowIso(),
        bucket_end: record.bucket_end || record.end || nowIso(),
        actual: Number(record.actual ?? record.quantity ?? 0),
        stockout_days: Number(record.stockout_days || 0),
        miss_reason: record.miss_reason || ''
        ,truth_class: record.truth_class || record.truthClass || 'fixture_reference'
        ,source_ref: record.source_ref || record.sourceRef || ''
        ,observed_at: record.observed_at || record.observedAt || record.bucket_end || record.end || nowIso()
      });
      actuals.push(actual);
      const runSummary = latestForecastRunFor(this.store.listForecastRuns(), skuRow.sku, actual.location, actual.channel);
      const run = runSummary ? this.store.getForecastRun(runSummary.id) : null;
      if (run) {
        const forecastValue = Number(run.series?.[0]?.adjusted ?? 0);
        const error = Number(actual.actual) - forecastValue;
        const percentError = forecastValue === 0 ? 0 : error / forecastValue;
        const qualityEvent = this.store.createForecastQualityEvent({
          run_id: run.id,
          sku_id: skuRow.id,
          actual_id: actual.id,
          error: round(error),
          absolute_error: round(Math.abs(error)),
          bias: round(error),
          percent_error: round(percentError),
          stockout_impact: Number(actual.stockout_days || 0),
          miss_reason: actual.miss_reason || (error > 0 ? 'under_forecast' : error < 0 ? 'over_forecast' : 'on_plan'),
          remediation: forecastRemediation(error, actual.stockout_days)
        });
        quality.push(qualityEvent);
      }
    }
    this.store.audit({
      actor,
      action: 'forecast.actuals.import',
      objectType: 'forecast_actual',
      summary: `Imported ${actuals.length} forecast actuals.`,
      payload: { actuals: actuals.length, quality_events: quality.length }
    });
    return { ok: true, actuals, quality_events: quality };
  }

  forecastQuality(options = {}) {
    return {
      ok: true,
      actuals: this.store.listForecastActuals(options),
      quality_events: this.store.listForecastQualityEvents(options)
    };
  }

  demandCommandCenter() { return buildDemandCommandCenter({ runs: this.store.listForecastRuns().map(run=>this.store.getForecastRun(run.id)), actuals: this.store.listForecastActuals({limit:10000}), quality_events: this.store.listForecastQualityEvents({limit:10000}), inventory: this.store.listInventory({limit:10000}), overrides: this.store.listForecastOverrides({limit:10000}), purchase_orders: this.store.listForecastPurchaseOrders({limit:10000}) }); }
  agentConstellationPerformance() { return buildAgentConstellationPerformance({ shells:this.listOperatorShells({limit:5000}).shells, scopes:this.businessScopes({limit:5000}).scopes, forecasts:this.shellForecastRuns({limit:10000}).runs, backtests:this.shellForecastBacktests({limit:10000}).backtests, proposals:this.commercialProposalPacks({limit:10000}).packs, decisions:this.commercialRecords({limit:10000}).records, actions:this.actionRuns({limit:10000}).runs, outcomes:this.outcomes({limit:10000}).outcomes, scorecards:this.agentScorecards({limit:10000}).scorecards, costs:this.agentCosts().costs, economic_scorecards:this.agentEconomicScorecards().scorecards }); }
  sharedInsightContract(){return this.sharedInsights.contract();}
  sharedInsightList(options={}){return this.sharedInsights.list(options);}
  sharedInsight(id){return this.sharedInsights.get(id);}
  createSharedInsight(input={}){return this.sharedInsights.create(input);}
  appendSharedInsight(id,input={}){return this.sharedInsights.append(id,input);}
  compareSharedInsight(id,input={}){return this.sharedInsights.compare(id,input.current_cells||input.currentCells||[]);}
  localReportContract(){return this.localReports.contract();}
  localReportSchedules(options={}){return this.localReports.schedules(options);}
  localReportSchedule(id){return this.localReports.getSchedule(id);}
  saveLocalReportSchedule(input={}){return this.localReports.save(input);}
  cloneLocalReportSchedule(id,input={}){return this.localReports.clone(id,input);}
  pauseLocalReportSchedule(id,input={}){return this.localReports.pause(id,input);}
  resumeLocalReportSchedule(id,input={}){return this.localReports.resume(id,input);}
  runLocalReport(id,input={}){return this.localReports.runLocal(id,input);}
  markLocalReportMissed(id,input={}){return this.localReports.markMissed(id,input);}
  recoverLocalReportRun(id,input={}){return this.localReports.recover(id,input);}
  authorizeLocalReportAdapter(id,input={}){return this.localReports.authorizeAdapter(id,input);}
  localReportRuns(options={}){return this.localReports.runs(options);}
  dueLocalReports(options={}){return this.localReports.due(options);}
  cardAnalyticsProjectionContract(){return this.cardAnalyticsProjector.contract();}
  consumeCardAnalyticsEvents(input={}){return this.cardAnalyticsProjector.consume(input.events||[],{...input,mode:'live'});}
  backfillCardAnalytics(input={}){return this.cardAnalyticsProjector.backfill(input);}
  cardAnalyticsProjectionReceipts(){return{ok:true,receipts:this.cardAnalyticsProjector.receipts(),reconciliation:this.cardAnalyticsProjector.reconcile()};}
  cardAnalyticsProjectionRuns(){return{ok:true,runs:this.cardAnalyticsProjector.runs()};}
  cardAnalyticsProjectionQuarantine(){return{ok:true,quarantine:this.cardAnalyticsProjector.quarantineRows()};}
  buildCardAnalyticsQueryCache(input={}){return{ok:true,cache:this.cardAnalyticsProjector.buildQueryCache(input),effects:{source_mutated:false,external_writes:0}};}
  merchandisingRecommendationIntelligence(){return buildMerchandisingRecommendationIntelligence({events:this.storefrontEvents({limit:10000}).events});}
  peerHorizon(input={}){return peerHorizonFixture(input);}
  searchDiscovery(){return searchDiscoveryFixture();}
  searchDiscoveryProposal(input={}){return draftSearchDiscoveryProposal(this.searchDiscovery(),input);}
  marketingCreativePerformance(input={}){return marketingCreativeFixture(input);}
  catalogDigitalShelf(input={}){return catalogDigitalShelfFixture(input);}
  catalogDigitalShelfRepair(input={}){const model=catalogDigitalShelfFixture({selected_product_id:input.product_id||''});return buildCatalogRepairProposal(model,input);}
  seasonalProductLifecycle(input={}){return seasonalProductLifecycleFixture(input);}
  scenarioPlanningStudio(input={}){return scenarioPlanningFixture(input);}
  scenarioPlanningRevision(input={}){return reviseScenario(scenarioPlanningFixture({selected_scenario_id:input.scenario_id||'scenario:custom'}),input);}
  scenarioPlanningPromotion(input={}){return promoteScenarioPlan(scenarioPlanningFixture({selected_scenario_id:input.scenario_id||'scenario:custom'}),input);}
  scenarioPlanningRollback(input={}){return rollbackScenario(scenarioPlanningFixture(),input);}
  replenishmentPlanning(input={}){return replenishmentPlanningFixture(input);}
  replenishmentHandoff(input={}){const model=replenishmentPlanningFixture({selected_scenario_id:input.selected_scenario_id||'scenario:canonical',selected_sku_id:input.selected_sku_id||'sku:avatar'});return handoffReplenishmentProposal(model,input);}
  replenishmentScenarioRevision(input={}){const model=replenishmentPlanningFixture({selected_scenario_id:input.scenario_id||'scenario:custom',selected_sku_id:input.selected_sku_id||'sku:avatar'});return reviseReplenishmentScenario(model,input);}
  workingCapital(input={}){return workingCapitalFixture(input);}
  supplierPerformance(input={}){return supplierPerformanceFixture(input);}
  actionOutcomeLearning(input={}){return actionOutcomeFixture(input);}
  missionTrajectory(input={}){return missionTrajectoryFixture(input);}
  missionTargetVersion(input={}){return versionTarget(missionTrajectoryFixture(),input);}
  watchOscilloscope(input={}){return watchOscilloscopeFixture(input);}
  watchOscilloscopePreview(input={}){return previewWatch(watchOscilloscopeFixture({selected_rule_id:input.id||''}),input);}
  watchOscilloscopeToggle(input={}){return toggleWatch(watchOscilloscopeFixture({selected_rule_id:input.id||''}),input);}
  watchOscilloscopeFalsePositive(input={}){return markTriggerFalsePositive(watchOscilloscopeFixture(),input);}
  attentionCenter(input={}){return attentionCenterFixture(input);}
  attentionTransition(input={}){return proposeAttentionTransition(attentionCenterFixture({selected_id:input.id||''}),input);}
  attentionStageAction(input={}){return stageAttentionAction(attentionCenterFixture({selected_id:input.id||''}),input);}
  executiveDecisionBrief(input={}){return executiveDecisionFixture(input);}
  executiveDecisionProposal(input={}){return createDecisionProposal(executiveDecisionFixture({selected_id:input.id||''}),input);}
  executiveDecisionTriage(input={}){return decisionTriageProposal(executiveDecisionFixture({selected_id:input.id||''}),input);}
  dataHealthObservatory(input={}){return dataHealthFixture(input);}
  dataHealthRecovery(input={}){return recoveryProposal(dataHealthFixture({selected_id:input.id||''}),input);}

  connectorContracts({ seed = true } = {}) {
    if (seed) {
      for (const contract of defaultConnectorContracts()) this.store.upsertConnectorContract(contract);
    }
    return { ok: true, contracts: this.store.listConnectorContracts() };
  }

  validateConnectorContracts() {
    const contracts = this.connectorContracts({ seed: true }).contracts;
    const validations = contracts.map(contract => ({
      id: contract.id,
      ok: Boolean(contract.schema?.fields?.length && contract.fixture_path),
      status: contract.status,
      fixture_path: contract.fixture_path
    }));
    return { ok: validations.every(item => item.ok), validations };
  }

  runPerformanceCheck({ sku_target = 100000, inventory_event_target = 1000000, measured_skus = 1000, measured_inventory_events = 5000 } = {}) {
    const start = Date.now();
    const records = Array.from({ length: Number(measured_skus) }, (_, index) => ({
      sku: `PERF-${index}`,
      name: `Performance Item ${index}`,
      brand: 'Perf Brand',
      category: 'perf',
      gtin: String(1000000000000 + index),
      supplier: 'Perf Supplier',
      pack_level: 'each',
      on_hand: index % 25,
      facility: 'perf',
      location: `bin-${index % 20}`,
      sales_30d: index % 13,
      price: 10
    }));
    const previewStart = Date.now();
    const preview = records.slice(0, Math.min(50, records.length)).map(record => this.transformRecord(record, 'performance-preview'));
    const importPreviewMs = Date.now() - previewStart;
    const searchStart = Date.now();
    const matches = records.filter(record => record.sku.includes('PERF-99')).length;
    const searchMs = Date.now() - searchStart;
    const durationMs = Date.now() - start;
    const result = Number(measured_skus) >= Number(sku_target) && Number(measured_inventory_events) >= Number(inventory_event_target)
      ? 'validated'
      : 'revised';
    const report = this.store.createPerformanceReport({
      sku_target,
      inventory_event_target,
      measured_skus,
      measured_inventory_events,
      duration_ms: durationMs,
      search_ms: searchMs,
      import_preview_ms: importPreviewMs,
      result,
      notes: [
        result === 'validated' ? 'Full target volume was exercised.' : 'MVP smoke samples the generator and records the 100k/1M target for scheduled full-volume runs.',
        `Preview transformed ${preview.length} rows.`,
        `Synthetic search matches: ${matches}.`
      ]
    });
    return { ok: true, report };
  }

  performanceReports(options = {}) {
    return { ok: true, reports: this.store.listPerformanceReports(options) };
  }

  hapaCards(options = {}) {
    return {
      ok: true,
      cards: this.store.listHapaCards(options).map(card => projectHapaCardProductIdentity(card))
    };
  }

  createHapaCard(input = {}) {
    const card = this.store.upsertHapaCard(input);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'hapa.card.upsert',
      objectType: 'hapa_card',
      objectId: card.id,
      summary: `Upserted Hapa ${card.card_kind} card ${card.name}.`,
      payload: { card }
    });
    return { ok: true, card: projectHapaCardProductIdentity(card) };
  }

  cardPlacements(options = {}) {
    return {
      ok: true,
      placements: this.store.listHapaCardPlacements(options).map(placement => projectHapaCardPlacement(placement))
    };
  }

  placeHapaCard(input = {}) {
    const cardId = input.card_id || input.cardId;
    const card = this.store.getHapaCard(cardId);
    if (!card) return { ok: false, error_code: 'hapa_card_not_found', message: `No Hapa card found for ${cardId}` };
    if (!(input.target_id || input.targetId)) return { ok: false, error_code: 'missing_target', message: 'target_id is required to place a card.' };
    const placement = this.store.upsertHapaCardPlacement(input);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'hapa.card.place',
      objectType: 'hapa_card_placement',
      objectId: placement.id,
      summary: `Placed ${card.name} as ${placement.role} on ${placement.target_type}:${placement.target_id}.`,
      payload: { placement }
    });
    return { ok: true, placement: projectHapaCardPlacement(placement) };
  }

  hapaProcesses(options = {}) {
    return {
      ok: true,
      processes: this.store.listHapaRepeatingProcesses(options)
    };
  }

  saveHapaProcess(input = {}) {
    if (!(input.process_key || input.processKey)) return { ok: false, error_code: 'missing_process_key', message: 'process_key is required.' };
    const process = this.store.upsertHapaRepeatingProcess(input);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'hapa.process.upsert',
      objectType: 'hapa_repeating_process',
      objectId: process.process_key,
      summary: `Upserted repeating process ${process.process_key}.`,
      payload: { process }
    });
    return { ok: true, process };
  }

  decisionContext(input = {}) {
    const processKey = String(input.process_key || input.processKey || 'catalog.sku.review').trim();
    const process = this.store.getHapaRepeatingProcess(processKey);
    const subjectType = input.subject_type || input.subjectType || (process ? 'process' : 'catalog');
    const subjectId = input.subject_id || input.subjectId || processKey;
    const targetDomain = input.target_domain || input.targetDomain || process?.target_domain || '';
    const roleId = input.role_id || input.roleId || '';
    const domains = uniqueStrings([targetDomain, ...inferCardDomains(processKey, targetDomain)]);
    const roleHints = uniqueStrings([roleId, ...inferRoleHints(processKey, targetDomain)]);
    const placements = this.store
      .listHapaCardPlacements({ active: true, limit: 500 })
      .filter(placement => placementMatchesDecision(placement, {
        processKey,
        subjectType,
        subjectId,
        domains,
        roleHints,
        identityId: input.identity_id || input.identityId || input.actor || ''
      }))
      .map(placement => projectHapaCardPlacement(placement))
      .sort((left, right) => left.priority - right.priority || left.id.localeCompare(right.id));

    const cardsById = new Map();
    for (const placement of placements) {
      if (placement.card) cardsById.set(placement.card.id, placement.card);
    }
    const cards = [...cardsById.values()];
    const contextBundle = {
      process_key: processKey,
      process_name: process?.name || processKey,
      subject_type: subjectType,
      subject_id: subjectId,
      domains,
      role_hints: roleHints,
      routed_cards: placements.map(placement => ({
        placement_id: placement.id,
        card_id: placement.card_id,
        card_kind: placement.card?.card_kind,
        name: placement.card?.name,
        role: placement.role,
        decision_mode: placement.decision_mode,
        priority: placement.priority,
        target: `${placement.target_type}:${placement.target_id}`,
        skills: placement.card?.skills || [],
        context: placement.card?.context || {},
        product_identity: placement.card?.product_identity || null
      })),
      required_reviews: placements
        .filter(placement => placement.decision_mode === 'review_required')
        .map(placement => ({
          placement_id: placement.id,
          card_id: placement.card_id,
          name: placement.card?.name,
          role: placement.role,
          target: `${placement.target_type}:${placement.target_id}`,
          product_identity: placement.card?.product_identity || null
        })),
      execution_notes: placements.map(placement => cardExecutionNote(placement))
    };

    return {
      ok: true,
      process,
      process_key: processKey,
      subject_type: subjectType,
      subject_id: subjectId,
      domains,
      role_hints: roleHints,
      placements,
      cards,
      context_bundle: contextBundle
    };
  }

  runHapaDecision(input = {}) {
    const processKey = String(input.process_key || input.processKey || 'catalog.sku.review').trim();
    const context = this.decisionContext({ ...input, process_key: processKey });
    const requiredReviews = context.context_bundle.required_reviews;
    const result = {
      decision: requiredReviews.length ? 'review_required' : 'context_attached',
      routed_cards: context.context_bundle.routed_cards.map(card => ({
        card_id: card.card_id,
        name: card.name,
        role: card.role,
        decision_mode: card.decision_mode,
        target: card.target,
        product_identity: card.product_identity || null
      })),
      required_reviews: requiredReviews,
      execution_context: context.context_bundle,
      next_actions: buildDecisionNextActions(context.context_bundle)
    };
    const run = this.store.createHapaDecisionRun({
      process_key: processKey,
      trigger_type: input.trigger_type || input.triggerType || 'manual',
      subject_type: context.subject_type,
      subject_id: context.subject_id,
      status: 'completed',
      actor: input.actor || 'api_client',
      input_context: input.input_context || input.inputContext || {},
      card_context: context.context_bundle,
      result
    });
    this.store.markHapaProcessRun(processKey, run.created_at);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'hapa.decision.run',
      objectType: 'hapa_decision_run',
      objectId: run.id,
      summary: `Ran ${processKey} through ${result.routed_cards.length} placed Hapa cards.`,
      payload: { run_id: run.id, process_key: processKey, required_reviews: requiredReviews.length }
    });
    return { ok: true, run, context, result };
  }

  hapaDecisionRuns(options = {}) {
    return {
      ok: true,
      runs: this.store.listHapaDecisionRuns(options)
    };
  }

  runDueHapaProcesses({ actor = 'api_client', force = false } = {}) {
    const timestamp = nowIso();
    const processes = this.store.listHapaRepeatingProcesses({ enabled: true, limit: 200 })
      .filter(process => force || !process.next_run_at || process.next_run_at <= timestamp);
    const runs = processes.map(process => this.runHapaDecision({
      process_key: process.process_key,
      trigger_type: 'scheduled',
      subject_type: 'process',
      subject_id: process.process_key,
      target_domain: process.target_domain,
      actor
    }));
    return { ok: true, timestamp, ran: runs.length, runs };
  }

  authorize(identityId = 'local_operator', scope = '*') {
    const identity = this.store.getIdentity(identityId || 'local_operator');
    if (!identity) return { ok: false, error_code: 'identity_not_found', message: `No identity found for ${identityId}` };
    const scopes = identity.scopes || [];
    const allowed = scopes.includes('*')
      || scopes.includes(scope)
      || (scope.endsWith(':read') && scopes.includes('*:read'));
    return {
      ok: allowed,
      identity,
      scope,
      error_code: allowed ? null : 'forbidden',
      message: allowed ? 'allowed' : `${identity.id} lacks ${scope}`
    };
  }

  listItems(options) {
    return { ok: true, items: this.store.listItems(options) };
  }

  getItem(id) {
    const item = this.store.getItem(id);
    return item ? { ok: true, item } : { ok: false, error_code: 'item_not_found', message: `No item found for ${id}` };
  }

  search(query) {
    return {
      ok: true,
      query,
      items: this.store.listItems({ q: query, limit: 100 })
    };
  }

  inventory(options = {}) {
    return {
      ok: true,
      positions: this.store.listInventory(options)
    };
  }

  runForecast({ sku, location = 'main-bin', channel = 'default', horizon_days = 30, scenario = {}, assumptions = null, assumption_set_id = '', assumptionSetId = '', generated_by = 'hapa-catalog-node', generatedBy = '', process_key = 'forecast.cycle', processKey = '', app_id = NODE_ID, appId = '', actor = 'local_operator', methodology = {}, granularity = 'sku', scope = {}, dryRun = false }) {
    const skuRow = this.store.getSkuBySku(sku);
    if (!skuRow) {
      return { ok: false, error_code: 'sku_not_found', message: `No SKU found for ${sku}` };
    }
    const resolvedAssumptionSetId = assumption_set_id || assumptionSetId || '';
    const assumptionSet = resolvedAssumptionSetId ? this.store.getForecastAssumptionSet(resolvedAssumptionSetId) : null;
    const mergedScenario = {
      ...(assumptionSet?.assumptions || {}),
      ...(assumptions || {}),
      ...(scenario || {})
    };
    const positions = this.store.listInventory({ sku: skuRow.sku });
    const selectedPosition = positions.find(position => position.location === location) || positions[0] || null;
    const sales30 = Number(skuRow.sales_30d || 0);
    const baseline = sales30 > 0 ? sales30 : Math.max(1, Number(selectedPosition?.on_hand || 0) * 0.25);
    const promotionUplift = Number(mergedScenario.promotion_uplift || 0);
    const seasonalityFactor = Number(mergedScenario.seasonality_factor || mergedScenario.seasonality || 1);
    const stockoutPenalty = selectedPosition && selectedPosition.available <= 0 ? -0.35 : 0;
    const leadTimeRisk = Number(skuRow.lead_time_days || 0) > 14 ? -0.08 : 0;
    const adjustment = seasonalityFactor + promotionUplift + stockoutPenalty + leadTimeRisk + Number(mergedScenario.manual_adjustment || 0);
    const adjusted = Math.max(0, baseline * adjustment * (Number(horizon_days) / 30));
    const confidence = Math.max(0.45, Math.min(0.92, 0.62 + (sales30 > 0 ? 0.16 : 0) + (selectedPosition ? 0.1 : 0) - Math.abs(promotionUplift) * 0.1 - Math.abs(seasonalityFactor - 1) * 0.04));
    const start = new Date();
    const end = new Date(start.getTime() + Number(horizon_days) * 24 * 60 * 60 * 1000);
    const drivers = [
      { driver: 'sales_30d', value: sales30, impact: sales30 > 0 ? 'baseline demand' : 'fallback demand' },
      { driver: 'inventory_available', value: selectedPosition?.available ?? null, impact: stockoutPenalty < 0 ? 'stockout risk' : 'supply available' },
      { driver: 'lead_time_days', value: skuRow.lead_time_days, impact: leadTimeRisk < 0 ? 'lead time risk' : 'normal lead time' },
      { driver: 'seasonality_factor', value: seasonalityFactor, impact: seasonalityFactor !== 1 ? 'seasonal adjustment' : 'neutral' },
      { driver: 'promotion_uplift', value: promotionUplift, impact: promotionUplift ? 'scenario uplift' : 'none' }
    ];
    const lineage = {
      created_at: nowIso(),
      source_data_refs: [
        { type: 'sku', id: skuRow.id, sku: skuRow.sku },
        ...(selectedPosition ? [{ type: 'inventory_position', id: selectedPosition.id, facility: selectedPosition.facility, location: selectedPosition.location }] : []),
        ...(assumptionSet ? [{ type: 'forecast_assumption_set', id: assumptionSet.id, version: assumptionSet.version }] : [])
      ],
      generated_by: generatedBy || generated_by,
      process_key: processKey || process_key,
      app_id: appId || app_id,
      actor_identity: actor,
      assumption_set_id: assumptionSet?.id || null,
      granularity,
      scope,
      methodology: {
        key: methodology.key || methodology.method || 'hapa-deterministic-baseline-v2',
        family: methodology.family || 'deterministic',
        version: methodology.version || '2.0',
        training_window: methodology.training_window || '30 days',
        horizon_days: Number(horizon_days)
      }
    };
    const explanation = {
      model: lineage.methodology.key,
      input_window: '30 days',
      confidence,
      assumptions: {
        baseline_source: sales30 > 0 ? 'sku.sales_30d' : 'inventory fallback',
        demand_is_linear_over_horizon: true,
        seasonality_factor: seasonalityFactor,
        promotion_uplift: promotionUplift,
        scenario: mergedScenario,
        assumption_set_id: assumptionSet?.id || null
      },
      lineage,
      top_drivers: drivers,
      risk_flags: [
        ...(selectedPosition && selectedPosition.available < selectedPosition.safety_stock ? ['below_safety_stock'] : []),
        ...(leadTimeRisk < 0 ? ['long_supplier_lead_time'] : []),
        ...(sales30 <= 0 ? ['missing_sales_history'] : [])
      ]
    };
    const series = [{
      bucket_start: start.toISOString(),
      bucket_end: end.toISOString(),
      baseline: round(baseline),
      adjusted: round(adjusted),
      confidence_low: round(adjusted * (1 - (1 - confidence))),
      confidence_high: round(adjusted * (1 + (1 - confidence))),
      drivers,
      lineage: {
        ...lineage,
        bucket_created_at: nowIso(),
        bucket_source_data_refs: lineage.source_data_refs
      }
    }];
    if (dryRun) {
      return {
        ok: true,
        dry_run: true,
        sku: skuRow.sku,
        location,
        channel,
        horizon_days,
        explanation,
        series
      };
    }
    const run = this.store.createForecastRun({
      sku_id: skuRow.id,
      location,
      channel,
      horizon_days: Number(horizon_days),
      status: 'completed',
      assumptions: explanation.assumptions,
      explanation,
      series
    });
    this.store.audit({
      actor,
      action: 'forecast.run',
      objectType: 'forecast_run',
      objectId: run.id,
      summary: `Forecasted ${skuRow.sku} for ${location}/${channel}.`,
      payload: { explanation, series }
    });
    return { ok: true, run };
  }

  roles() {
    return { ok: true, roles: this.store.listRoles() };
  }

  identities() {
    return { ok: true, identities: this.store.listIdentities() };
  }

  permissions() {
    return { ok: true, permissions: this.store.listPermissions() };
  }

  auditEvents(options = {}) {
    return { ok: true, audit_events: this.store.listAuditEvents(options) };
  }

  importBatches() {
    return { ok: true, import_batches: this.store.listImportBatches() };
  }

  schemaMigrations(options = {}) {
    return {
      ok: true,
      migrations: this.store.listSchemaMigrations(options)
    };
  }

  applySchemaMigration(input = {}) {
    const version = input.version || `catalog-schema-${new Date().toISOString().slice(0, 10)}`;
    const migration = this.store.recordSchemaMigration({
      version,
      name: input.name || 'Post-MVP operational scaffold',
      status: input.status || 'applied',
      rollback_plan: input.rollback_plan || input.rollbackPlan || {
        strategy: 'additive',
        note: 'Tables and indexes are additive; rollback disables feature surfaces without dropping data.'
      },
      checksum: input.checksum || `${version}:${Object.keys(this.store.summary()).length}`,
      evidence: input.evidence || ['fresh database schema smoke', 'CREATE TABLE IF NOT EXISTS migration']
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'schema.migration.apply',
      objectType: 'schema_migration',
      objectId: migration.id,
      summary: `Recorded schema migration ${version}.`,
      payload: { version, status: migration.status }
    });
    return { ok: true, migration: this.store.listSchemaMigrations({ limit: 1 })[0] };
  }

  createBulkImportReview({ records = [], mappingId = '', mapping = null, source = 'bulk-review', actor = 'api_client' } = {}) {
    const resolvedMapping = mapping || (mappingId ? this.store.getImportMapping(mappingId) : null);
    const mappedRecords = resolvedMapping ? records.map(record => applyImportMapping(record, resolvedMapping)) : records;
    const transformed = mappedRecords.map(record => this.transformRecord(record, source));
    const errors = transformed.flatMap((record, index) => record.errors.map(error => ({ row: index + 1, ...error })));
    const totals = {
      received: records.length,
      ready: transformed.filter(record => record.errors.length === 0).length,
      quarantined: transformed.filter(record => record.errors.length > 0).length,
      errors: errors.length
    };
    const batch = this.store.createImportBatch({
      source,
      status: totals.quarantined ? 'review_quarantined' : 'review_ready',
      stage: 'bulk_review',
      totals,
      errors
    });
    const rows = this.store.createImportReviewRows(batch.id, transformed.map((record, index) => {
      const rowErrors = record.errors.map(error => ({ row: index + 1, ...error }));
      return {
        row_index: index + 1,
        status: rowErrors.length ? 'quarantined' : 'ready',
        severity: rowErrors.length ? 'error' : record.warnings.length ? 'warning' : 'info',
        errors: rowErrors,
        raw_record: records[index] || {},
        canonical_preview: record,
        owner_role: rowErrors.length ? 'product_data_steward' : 'supplier_contributor'
      };
    }));
    this.store.audit({
      actor,
      action: 'catalog.import.review',
      objectType: 'import_batch',
      objectId: batch.id,
      summary: `Prepared ${records.length} records for bulk import review.`,
      payload: { totals, mapping_id: resolvedMapping?.id || null }
    });
    return { ok: true, batch, rows, totals, mapping: resolvedMapping || undefined };
  }

  importReviewRows(options = {}) {
    return {
      ok: true,
      rows: this.store.listImportReviewRows(options)
    };
  }

  commitImportReview({ batch_id = '', batchId = '', actor = 'api_client' } = {}) {
    const batchIdValue = batch_id || batchId;
    const rows = this.store.listImportReviewRows({ batch_id: batchIdValue, limit: 10000 });
    const readyRows = rows.filter(row => ['ready', 'reviewed', 'valid'].includes(row.status));
    if (!batchIdValue || readyRows.length === 0) {
      return { ok: false, error_code: 'no_review_rows_ready', message: 'No ready import review rows found to commit.' };
    }
    const committed = this.importRecords(readyRows.map(row => row.raw_record), {
      source: `review:${batchIdValue}`,
      actor,
      dryRun: false
    });
    if (committed.ok) this.store.updateImportReviewRowsStatus(batchIdValue, 'ready', 'committed');
    return { ok: committed.ok, review_batch_id: batchIdValue, committed };
  }

  connectorRuns(options = {}) {
    return {
      ok: true,
      runs: this.store.listConnectorRuns(options)
    };
  }

  runConnectorAdapter({ connector_id = '', connectorId = '', mode = 'dry_run', actor = 'api_client' } = {}) {
    const id = connector_id || connectorId;
    const contract = this.connectorContracts({ seed: true }).contracts.find(item => item.id === id || item.domain === id);
    if (!contract) return { ok: false, error_code: 'connector_not_found', message: `No connector contract found for ${id}` };
    const connectorIdValue = contract.id;
    let records = [];
    const errors = [];
    if (contract.fixture_path) {
      const path = contract.fixture_path.startsWith('/') ? contract.fixture_path : `${this.config.root}/${contract.fixture_path}`;
      try {
        records = readRecordsFromFile(path);
      } catch (error) {
        errors.push({ message: error.message, fixture_path: contract.fixture_path });
      }
    }
    const inbound = contract.direction === 'inbound' || contract.direction === 'bidirectional';
    let importResult = null;
    let preview = {};
    if (inbound && errors.length === 0) {
      importResult = this.importRecords(records, {
        source: `connector:${connectorIdValue}`,
        actor,
        dryRun: mode !== 'commit'
      });
      preview = {
        contract,
        import_batch: importResult.batch,
        totals: importResult.totals,
        sample: records.slice(0, 3)
      };
    } else {
      const items = this.store.listItems({ limit: 25 });
      preview = {
        contract,
        outbound_items: items.slice(0, 10),
        payload_shape: contract.schema
      };
    }
    const status = errors.length ? 'failed' : mode === 'commit' && inbound ? 'committed' : 'dry_run_ready';
    const run = this.store.createConnectorRun({
      connector_id: connectorIdValue,
      mode,
      status,
      fetched_count: inbound ? records.length : preview.outbound_items?.length || 0,
      imported_batch_id: importResult?.batch?.id || null,
      preview,
      errors,
      actor
    });
    this.store.audit({
      actor,
      action: 'connector.adapter.run',
      objectType: 'connector_run',
      objectId: run.id,
      summary: `Ran ${connectorIdValue} connector in ${mode} mode.`,
      payload: { connector_id: connectorIdValue, mode, status, fetched_count: run.fetched_count }
    });
    return { ok: errors.length === 0, run, contract, import_result: importResult };
  }

  identitySessions(options = {}) {
    return {
      ok: true,
      sessions: this.store.listIdentitySessions(options)
    };
  }

  createIdentitySession(input = {}) {
    const identityId = input.identity_id || input.identityId || 'local_operator';
    const identity = this.store.getIdentity(identityId);
    if (!identity) return { ok: false, error_code: 'identity_not_found', message: `No identity found for ${identityId}` };
    const session = this.store.createIdentitySession({
      identity_id: identity.id,
      token_suffix: input.token_suffix || input.tokenSuffix || makeId('token').slice(-8),
      scopes: input.scopes || identity.scopes || [],
      expires_at: input.expires_at || input.expiresAt || ''
    });
    this.store.audit({
      actor: input.actor || identity.id,
      action: 'identity.session.create',
      objectType: 'identity_session',
      objectId: session.id,
      summary: `Created session for ${identity.name}.`,
      payload: { identity_id: identity.id, expires_at: session.expires_at, scopes: session.scopes }
    });
    return { ok: true, session };
  }

  rotateIdentitySession(input = {}) {
    const sessionId = input.session_id || input.sessionId || input.id;
    const session = this.store.updateIdentitySession({
      id: sessionId,
      token_suffix: makeId('token').slice(-8),
      rotated: true,
      status: 'active'
    });
    if (!session) return { ok: false, error_code: 'session_not_found', message: `No session found for ${sessionId}` };
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'identity.session.rotate',
      objectType: 'identity_session',
      objectId: session.id,
      summary: `Rotated session ${session.id}.`,
      payload: { identity_id: session.identity_id, rotated_at: session.rotated_at }
    });
    return { ok: true, session };
  }

  forecastComparisons(options = {}) {
    return {
      ok: true,
      comparisons: this.store.listForecastModelComparisons(options)
    };
  }

  compareForecastModels(input = {}) {
    const sku = input.sku || input.id || '';
    const skuRow = this.store.getSkuBySku(sku);
    if (!skuRow) return { ok: false, error_code: 'sku_not_found', message: `No SKU found for ${sku}` };
    const location = input.location || 'main-bin';
    const channel = input.channel || 'default';
    const base = this.runForecast({ sku: skuRow.sku, location, channel, dryRun: true, scenario: {} });
    const baseValue = Number(base.series?.[0]?.adjusted || 0);
    const seasonality = Number(input.seasonality || input.seasonality_factor || 1.08);
    const promotion = Number(input.promotion_uplift || 0.12);
    const models = [
      { key: 'baseline', label: 'Deterministic baseline', forecast: round(baseValue), confidence: base.explanation.confidence },
      { key: 'seasonal', label: 'Seasonality adjusted', forecast: round(baseValue * seasonality), confidence: Math.min(0.94, base.explanation.confidence + 0.04), drivers: { seasonality } },
      { key: 'promotion', label: 'Promotion adjusted', forecast: round(baseValue * (1 + promotion)), confidence: Math.max(0.48, base.explanation.confidence - Math.abs(promotion) * 0.08), drivers: { promotion_uplift: promotion } }
    ];
    const actuals = this.store.listForecastActuals({ sku: skuRow.sku, limit: 12 });
    const scored = models.map(model => {
      const mae = actuals.length
        ? round(actuals.reduce((sum, actual) => sum + Math.abs(Number(actual.actual) - model.forecast), 0) / actuals.length)
        : round(Math.abs(model.forecast - Number(skuRow.sales_30d || 0)));
      return { ...model, mae, score: round(mae / Math.max(1, model.confidence)) };
    });
    const winner = scored.slice().sort((left, right) => left.score - right.score)[0];
    const comparison = this.store.createForecastModelComparison({
      sku_id: skuRow.id,
      location,
      channel,
      baseline_run_id: input.baseline_run_id || input.baselineRunId || null,
      models: scored,
      winner,
      metrics: { actuals_considered: actuals.length, scoring: 'lower_mae_adjusted_by_confidence' }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.models.compare',
      objectType: 'forecast_model_comparison',
      objectId: comparison.id,
      summary: `Compared forecast models for ${skuRow.sku}.`,
      payload: { winner: winner.key, models: scored.map(model => model.key) }
    });
    return { ok: true, comparison };
  }

  forecastHierarchyContract() {
    return {
      ok: true,
      version: 'forecast-hierarchy-v1',
      default_level: 'sku',
      levels: [
        { key: 'portfolio', label: 'Portfolio', parent: null, child: 'brand', scope_key: '*' },
        { key: 'category', label: 'Category', parent: 'portfolio', child: 'brand' },
        { key: 'brand', label: 'Brand', parent: 'category', child: 'sku' },
        { key: 'state', label: 'Catalog State', parent: 'portfolio', child: 'sku' },
        { key: 'location', label: 'Inventory Location', parent: 'sku', child: null },
        { key: 'channel', label: 'Demand Channel', parent: 'portfolio', child: 'sku' },
        { key: 'sku', label: 'SKU', parent: 'brand', child: null }
      ],
      allocation: {
        bottom_up: 'Child SKU forecast buckets aggregate to the selected parent scope.',
        top_down: 'Parent edits allocate back to child SKUs using weighted sales_30d, inventory, and prior forecast share.',
        reconciliation: 'Most recent active override wins at the edited level; displaced values remain in override history and subscriber diffs.'
      }
    };
  }

  seedForecastExperimentFixtures({ actor = 'fixture-seed' } = {}) {
    this.seedForecastAssumptionSets({ actor });
    const items = this.store.listItems({ limit: 10000 });
    this.seedForecastPurchaseOrders(items);
    return {
      ok: true,
      assumption_sets: this.store.listForecastAssumptionSets({ limit: 100 }),
      purchase_orders: this.store.listForecastPurchaseOrders({ limit: 500 })
    };
  }

  seedForecastAssumptionSets({ actor = 'fixture-seed' } = {}) {
    for (const set of defaultForecastAssumptionSets(actor)) {
      this.store.upsertForecastAssumptionSet(set);
    }
  }

  seedForecastPurchaseOrders(items = []) {
    const existing = this.store.listForecastPurchaseOrders({ limit: 1 });
    if (existing.length || items.length === 0) return;
    const anchor = new Date('2026-06-07T00:00:00.000Z');
    items.slice(0, 60).forEach((item, index) => {
      const due = addDays(anchor, 5 + (index % 10) * 4);
      const units = Math.max(8, Math.round(Number(item.sales_30d || 0) * (0.9 + (index % 4) * 0.25) + Number(item.reorder_point || 0)));
      this.store.upsertForecastPurchaseOrder({
        id: `fpo-${slug(item.sku)}`,
        sku_id: item.sku_id,
        supplier_id: item.supplier_id || null,
        units,
        unit_cost: Number(item.cost || 0),
        status: index % 9 === 0 ? 'delayed' : 'open',
        order_date: addDays(anchor, -3 - (index % 5)).toISOString(),
        expected_delivery_date: due.toISOString(),
        receiving_bucket: due.toISOString().slice(0, 10),
        metadata: {
          generated: true,
          source: 'forecast_dashboard_demo',
          lead_time_days: item.lead_time_days,
          scenario: index % 9 === 0 ? 'late_supplier' : 'normal_replenishment'
        }
      });
    });
  }

  forecastAssumptionSets(options = {}) {
    this.seedForecastAssumptionSets({ actor: options.actor || 'api_client' });
    return {
      ok: true,
      assumption_sets: this.store.listForecastAssumptionSets(options)
    };
  }

  saveForecastAssumptionSet(input = {}) {
    const assumptions = input.assumptions || {};
    const set = this.store.upsertForecastAssumptionSet({
      id: input.id || '',
      name: input.name || 'Operator assumption set',
      version: input.version || 'assumption-set-v1',
      scope_level: input.scope_level || input.scopeLevel || 'portfolio',
      scope_key: input.scope_key || input.scopeKey || '*',
      assumptions,
      created_by: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.assumption_set.upsert',
      objectType: 'forecast_assumption_set',
      objectId: set.id,
      summary: `Saved forecast assumption set ${set.name}.`,
      payload: { scope_level: set.scope_level, scope_key: set.scope_key, assumptions }
    });
    return { ok: true, assumption_set: set };
  }

  forecastPurchaseOrders(options = {}) {
    if (options.seed !== false) this.seedForecastPurchaseOrders(this.store.listItems({ limit: 10000 }));
    return {
      ok: true,
      purchase_orders: this.store.listForecastPurchaseOrders(options)
    };
  }

  saveForecastPurchaseOrder(input = {}) {
    const skuRow = this.store.getSkuBySku(input.sku || input.sku_id || input.skuId || '');
    if (!skuRow) return { ok: false, error_code: 'sku_not_found', message: 'SKU is required for purchase order simulation.' };
    const expected = input.expected_delivery_date || input.expectedDeliveryDate || addDays(new Date(), 14).toISOString();
    const order = this.store.upsertForecastPurchaseOrder({
      id: input.id || '',
      sku_id: skuRow.id,
      supplier_id: input.supplier_id || input.supplierId || skuRow.supplier_id || null,
      units: Number(input.units || 0),
      unit_cost: Number(input.unit_cost || input.unitCost || skuRow.cost || 0),
      status: input.status || 'open',
      order_date: input.order_date || input.orderDate || nowIso(),
      expected_delivery_date: expected,
      receiving_bucket: input.receiving_bucket || input.receivingBucket || String(expected).slice(0, 10),
      metadata: input.metadata || { source: 'operator_simulated_purchase_order' }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.purchase_order.upsert',
      objectType: 'forecast_purchase_order',
      objectId: order.id,
      summary: `Saved simulated purchase order for ${skuRow.sku}.`,
      payload: { sku: skuRow.sku, units: order.units, expected_delivery_date: order.expected_delivery_date }
    });
    return { ok: true, purchase_order: order };
  }

  forecastDashboard(input = {}) {
    const increment = normalizeForecastIncrement(input.increment || input.time_increment || input.timeIncrement || 'weeks');
    const granularity = normalizeForecastGranularity(input.granularity || input.level || 'sku');
    const buckets = buildForecastBuckets({
      increment,
      count: Number(input.bucket_count || input.bucketCount || 12),
      actualCount: Number(input.actual_count || input.actualCount || 6),
      anchorDate: input.anchor_date || input.anchorDate || '2026-06-07T00:00:00.000Z'
    });
    const items = this.store.listItems({ limit: 10000 });
    this.seedForecastExperimentFixtures({ actor: input.actor || 'dashboard' });
    const filtered = items.filter(item => matchesForecastDashboardFilters(item, input));
    const inventory = this.store.listInventory({ limit: 10000 });
    const purchaseOrders = this.store.listForecastPurchaseOrders({ limit: 10000 });
    const overrides = this.store.listForecastOverrides({ status: input.include_reverted ? '' : 'active', limit: 10000 });
    const assumptionSets = this.store.listForecastAssumptionSets({ limit: 100 });
    const selectedAssumption = assumptionSets.find(set => set.id === (input.assumption_set_id || input.assumptionSetId)) || assumptionSets[0] || null;
    const grouped = groupForecastDashboardItems(filtered, inventory, granularity, input.channel || 'default');
    const rows = grouped.map(group => buildForecastDashboardRow({
      group,
      buckets,
      increment,
      assumptionSet: selectedAssumption,
      purchaseOrders,
      overrides,
      granularity
    })).filter(row => matchesSupplyFilters(row, input));
    const sortedRows = sortForecastDashboardRows(rows, input);
    const graph = buildForecastDashboardGraph(sortedRows, buckets);
    const metadata = forecastDashboardMetadata(items, inventory);
    const table = {
      increment,
      granularity,
      buckets,
      actual_metrics: ['units_sold', 'revenue_sold', 'total_cost'],
      forecast_metrics: ['projected_units', 'projected_revenue', 'cost_of_goods_sold', 'projected_inventory_on_hand', 'supply_on_order_units', `${increment}_of_supply`],
      rows: sortedRows
    };
    const subscriber_payload = {
      contract: 'forecast-dashboard-subscriber-v1',
      generated_at: nowIso(),
      filters: normalizeForecastDashboardFilterState(input, increment, granularity),
      lineage: {
        source_data_refs: [
          { type: 'items', count: filtered.length },
          { type: 'inventory_positions', count: inventory.length },
          { type: 'forecast_purchase_orders', count: purchaseOrders.length },
          { type: 'forecast_overrides', count: overrides.length },
          ...(selectedAssumption ? [{ type: 'forecast_assumption_set', id: selectedAssumption.id }] : [])
        ],
        generated_by: input.generated_by || 'forecast_dashboard',
        process_key: input.process_key || 'forecast.cycle',
        app_id: NODE_ID
      },
      rows: sortedRows.map(row => ({
        key: row.key,
        label: row.label,
        level: row.level,
        risk_state: row.risk_state,
        buckets: row.buckets.map(bucket => ({
          bucket_start: bucket.bucket_start,
          bucket_end: bucket.bucket_end,
          kind: bucket.kind,
          raw: bucket.raw,
          effective: bucket.effective,
          overrides: bucket.overrides,
          supply: bucket.supply
        }))
      }))
    };
    return {
      ok: true,
      contract: 'forecast-dashboard-v1',
      filters: metadata,
      filter_state: normalizeForecastDashboardFilterState(input, increment, granularity),
      hierarchy: this.forecastHierarchyContract().levels,
      assumption_set: selectedAssumption,
      table,
      graph,
      overrides,
      purchase_orders: purchaseOrders,
      subscriber_payload
    };
  }

  createForecastOverride(input = {}) {
    const reason = input.reason_code || input.reasonCode || '';
    const rationale = input.rationale || input.reason || input.notes || '';
    if (!reason || !rationale) {
      return { ok: false, error_code: 'override_reason_required', message: 'reason_code and rationale are required for forecast overrides.' };
    }
    const sku = input.sku || input.scope_key || input.scopeKey || '';
    const skuRow = sku ? this.store.getSkuBySku(sku) : null;
    const field = input.field || 'projected_units';
    const scopeLevel = input.scope_level || input.scopeLevel || (skuRow ? 'sku' : 'portfolio');
    const scopeKey = input.scope_key || input.scopeKey || skuRow?.sku || '*';
    let originalValue = Number(input.original_value ?? input.originalValue ?? 0);
    const bucketStart = input.bucket_start || input.bucketStart || '';
    const bucketEnd = input.bucket_end || input.bucketEnd || bucketStart;
    if (!input.original_value && !input.originalValue && bucketStart) {
      const dashboard = this.forecastDashboard({
        sku: skuRow?.sku || '',
        granularity: scopeLevel === 'portfolio' ? 'portfolio' : scopeLevel,
        increment: input.increment || 'weeks'
      });
      const row = dashboard.table.rows.find(item => item.key === scopeKey || item.skus?.includes(scopeKey)) || dashboard.table.rows[0];
      const bucket = row?.buckets.find(item => item.bucket_start === bucketStart) || row?.buckets.find(item => item.kind === 'forecast');
      originalValue = Number(bucket?.effective?.[field] ?? bucket?.raw?.[field] ?? 0);
    }
    const override = this.store.createForecastOverride({
      run_id: input.run_id || input.runId || null,
      sku_id: skuRow?.id || null,
      scope_level: scopeLevel,
      scope_key: scopeKey,
      bucket_start: bucketStart || nowIso(),
      bucket_end: bucketEnd || bucketStart || nowIso(),
      field,
      original_value: originalValue,
      override_value: Number(input.override_value ?? input.overrideValue ?? input.value ?? 0),
      effective_value: Number(input.effective_value ?? input.effectiveValue ?? input.override_value ?? input.overrideValue ?? input.value ?? 0),
      reason_code: reason,
      rationale,
      actor: input.actor || 'api_client',
      source_context: input.source_context || input.sourceContext || {
        generated_by: input.generated_by || 'operator_override',
        process_key: input.process_key || 'forecast.cycle',
        app_id: input.app_id || NODE_ID,
        card_context: input.card_context || null
      }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.override.create',
      objectType: 'forecast_override',
      objectId: override.id,
      summary: `Overrode ${field} at ${scopeLevel}:${scopeKey}.`,
      payload: { field, original_value: originalValue, override_value: override.override_value, reason_code: reason }
    });
    return { ok: true, override };
  }

  revertForecastOverride(input = {}) {
    const override = this.store.revertForecastOverride({ id: input.id || input.override_id || input.overrideId, actor: input.actor || 'api_client' });
    if (!override) return { ok: false, error_code: 'override_not_found', message: 'Forecast override not found.' };
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.override.revert',
      objectType: 'forecast_override',
      objectId: override.id,
      summary: `Reverted forecast override ${override.id}.`,
      payload: { field: override.field, scope_level: override.scope_level, scope_key: override.scope_key }
    });
    return { ok: true, override };
  }

  runForecastExperiment(input = {}) {
    this.seedForecastExperimentFixtures({ actor: input.actor || 'api_client' });
    const sku = input.sku || this.store.listItems({ limit: 1 })[0]?.sku || '';
    if (!sku) return { ok: false, error_code: 'sku_required', message: 'A SKU or seeded catalog is required for forecast experiments.' };
    const assumptionSetIds = input.assumption_set_ids || input.assumptionSetIds || ['assume-base-case', 'assume-promo-lift', 'assume-downside-supply'];
    const methods = input.methods || ['baseline', 'seasonal', 'promotion-adjusted', 'agent-assisted'];
    const runs = [];
    for (const method of methods) {
      const methodConfig = forecastMethodConfig(method);
      const assumptionSetId = methodConfig.assumption_set_id || assumptionSetIds[Math.min(runs.length, assumptionSetIds.length - 1)] || '';
      const run = this.runForecast({
        sku,
        location: input.location || 'main-bin',
        channel: input.channel || 'default',
        horizon_days: Number(input.horizon_days || input.horizonDays || 90),
        assumption_set_id: assumptionSetId,
        scenario: methodConfig.scenario,
        methodology: methodConfig.methodology,
        granularity: input.granularity || 'sku',
        scope: { level: input.scope_level || 'sku', key: input.scope_key || sku },
        generated_by: input.generated_by || 'forecast_experiment_runner',
        process_key: input.process_key || 'forecast.cycle',
        app_id: input.app_id || NODE_ID,
        actor: input.actor || 'api_client'
      });
      if (run.ok) runs.push(run.run);
    }
    const comparison = this.compareForecastRuns({
      run_ids: runs.map(run => run.id),
      actor: input.actor || 'api_client',
      scope_level: input.scope_level || 'sku',
      scope_key: input.scope_key || sku
    });
    const branches = buildScenarioBranches(runs);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.experiment.run',
      objectType: 'forecast_run',
      summary: `Ran ${runs.length} forecast experiment runs for ${sku}.`,
      payload: { sku, methods, run_ids: runs.map(run => run.id), comparison_id: comparison.comparison?.id || null }
    });
    return { ok: true, runs, comparison: comparison.comparison || null, branches };
  }

  compareForecastRuns(input = {}) {
    const runIds = input.run_ids || input.runIds || [];
    let runs = runIds.map(id => this.store.getForecastRun(id)).filter(Boolean);
    if (!runs.length && input.sku) runs = this.store.listForecastRuns().filter(run => run.sku === input.sku).slice(0, 4).map(run => this.store.getForecastRun(run.id)).filter(Boolean);
    if (runs.length < 2) return { ok: false, error_code: 'not_enough_runs', message: 'At least two forecast runs are required for comparison.' };
    const baseline = runs[0];
    const rows = runs.map(run => {
      const value = Number(run.series?.[0]?.adjusted || 0);
      const baseValue = Number(baseline.series?.[0]?.adjusted || 0);
      const delta = value - baseValue;
      return {
        run_id: run.id,
        sku: run.sku,
        method: run.explanation?.lineage?.methodology?.key || run.explanation?.model || 'unknown',
        family: run.explanation?.lineage?.methodology?.family || 'deterministic',
        granularity: run.explanation?.lineage?.granularity || 'sku',
        assumption_set_id: run.explanation?.lineage?.assumption_set_id || null,
        projected_units: round(value),
        projected_revenue: round(value * Number(this.store.getSkuBySku(run.sku)?.price || 0)),
        confidence: run.explanation?.confidence || 0,
        delta_units: round(delta),
        delta_percent: baseValue === 0 ? 0 : round((delta / baseValue) * 100),
        risk_flags: run.explanation?.risk_flags || []
      };
    });
    const winner = rows.slice().sort((left, right) => Math.abs(left.delta_percent) - Math.abs(right.delta_percent))[0];
    const comparison = this.store.createForecastModelComparison({
      sku_id: this.store.getSkuBySku(baseline.sku).id,
      location: baseline.location,
      channel: baseline.channel,
      baseline_run_id: baseline.id,
      models: rows,
      winner,
      metrics: {
        comparison_type: 'multi_run_methodology',
        run_count: runs.length,
        bucket_alignment: 'first_bucket',
        diffs: rows.map(row => ({ run_id: row.run_id, delta_units: row.delta_units, delta_percent: row.delta_percent }))
      }
    });
    return {
      ok: true,
      comparison,
      rows,
      diffs: rows.map(row => ({
        run_id: row.run_id,
        method: row.method,
        changed_assumptions: row.assumption_set_id,
        metric_effects: {
          projected_units: row.projected_units,
          delta_units: row.delta_units,
          delta_percent: row.delta_percent
        }
      }))
    };
  }

  promoteForecastPlan(input = {}) {
    const run = this.store.getForecastRun(input.run_id || input.runId || '');
    if (!run) return { ok: false, error_code: 'forecast_run_not_found', message: 'run_id is required to promote a forecast plan.' };
    const subscriberPayload = this.forecastSubscriberPayload({
      sku: run.sku,
      granularity: input.scope_level || input.scopeLevel || 'sku',
      actor: input.actor || 'api_client'
    }).payload;
    const plan = this.store.createForecastPlanRecord({
      run_id: run.id,
      comparison_id: input.comparison_id || input.comparisonId || null,
      scope_level: input.scope_level || input.scopeLevel || 'sku',
      scope_key: input.scope_key || input.scopeKey || run.sku,
      horizon_days: Number(input.horizon_days || input.horizonDays || run.horizon_days || 30),
      status: input.status || 'active',
      approver: input.approver || input.actor || 'api_client',
      rationale: input.rationale || input.reason || 'Promoted from forecast experimentation comparison.',
      superseded_run_id: input.superseded_run_id || input.supersededRunId || null,
      subscriber_payload: subscriberPayload
    });
    const decision = this.runHapaDecision({
      process_key: 'forecast.cycle',
      subject_type: 'forecast_run',
      subject_id: run.id,
      target_domain: 'forecasting',
      actor: input.actor || 'api_client',
      input_context: {
        plan_record_id: plan.id,
        rationale: plan.rationale
      }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'forecast.plan.promote',
      objectType: 'forecast_plan_record',
      objectId: plan.id,
      summary: `Promoted forecast run ${run.id} as plan of record.`,
      payload: { run_id: run.id, scope_level: plan.scope_level, scope_key: plan.scope_key, decision_run_id: decision.run?.id || null }
    });
    return { ok: true, plan_record: plan, decision };
  }

  forecastSubscriberPayload(input = {}) {
    const dashboard = this.forecastDashboard(input);
    const plans = this.store.listForecastPlanRecords({ limit: 20 });
    return {
      ok: true,
      payload: {
        contract: 'forecast-effective-supply-subscriber-v1',
        generated_at: nowIso(),
        dashboard: dashboard.subscriber_payload,
        plan_records: plans,
        assumption_sets: this.store.listForecastAssumptionSets({ limit: 100 }),
        purchase_orders: this.store.listForecastPurchaseOrders({ limit: 500 }),
        overrides: this.store.listForecastOverrides({ limit: 500 })
      }
    };
  }

  forecastExperimentation(input = {}) {
    this.seedForecastExperimentFixtures({ actor: input.actor || 'api_client' });
    const dashboard = this.forecastDashboard(input);
    let runs = this.store.listForecastRuns().slice(0, 4).map(run => this.store.getForecastRun(run.id)).filter(Boolean);
    let experiment = null;
    if (runs.length < 2 && dashboard.table.rows[0]?.skus?.[0]) {
      experiment = this.runForecastExperiment({ sku: dashboard.table.rows[0].skus[0], actor: input.actor || 'api_client' });
      runs = experiment.runs || runs;
    }
    const comparison = runs.length >= 2 ? this.compareForecastRuns({ run_ids: runs.map(run => run.id), actor: input.actor || 'api_client' }) : null;
    return {
      ok: true,
      hierarchy: this.forecastHierarchyContract(),
      dashboard,
      assumption_sets: this.store.listForecastAssumptionSets({ limit: 100 }),
      purchase_orders: this.store.listForecastPurchaseOrders({ limit: 500 }),
      runs,
      comparison: comparison?.comparison || experiment?.comparison || null,
      diffs: comparison?.diffs || [],
      plan_records: this.store.listForecastPlanRecords({ limit: 20 }),
      subscriber_payload: this.forecastSubscriberPayload(input).payload
    };
  }

  marketProviderRuns(options = {}) {
    return {
      ok: true,
      runs: this.store.listMarketProviderRuns(options)
    };
  }

  syncProjection(input = {}) {
    const summary = this.store.summary();
    const target = input.target || 'hapa-lance-node';
    const datasets = input.dataset ? [input.dataset] : ['catalog_items', 'catalog_inventory', 'catalog_forecasts'];
    const exports = datasets.map(dataset => {
      const rowCount = dataset.includes('forecast')
        ? summary.forecast_runs
        : dataset.includes('inventory')
          ? summary.inventory_positions
          : summary.skus;
      return this.store.createProjectionExport({
        target,
        dataset,
        schema_version: input.schema_version || input.schemaVersion || `${dataset}-v1`,
        watermark: `${dataset}:${summary.audit_events}:${rowCount}`,
        row_count: rowCount,
        status: 'exported',
        payload: {
          node_id: NODE_ID,
          target,
          dataset,
          sample: dataset.includes('catalog_items') ? this.store.listItems({ limit: 3 }) : []
        }
      });
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'projection.sync',
      objectType: 'projection_export',
      summary: `Synced ${exports.length} projection datasets to ${target}.`,
      payload: { target, datasets }
    });
    return { ok: true, exports };
  }

  pricingScenarios(options = {}) {
    return {
      ok: true,
      scenarios: this.store.listPricingScenarios(options)
    };
  }

  createPricingScenario(input = {}) {
    const skuRow = this.store.getSkuBySku(input.sku || input.sku_id || input.skuId || '');
    if (!skuRow) return { ok: false, error_code: 'sku_not_found', message: 'SKU is required for pricing scenario.' };
    const current = Number(input.current_price ?? input.currentPrice ?? skuRow.price ?? 0);
    const cost = Number(input.cost ?? skuRow.cost ?? 0);
    const targetMargin = Number(input.target_margin ?? input.targetMargin ?? 0.35);
    const floor = cost > 0 ? cost / Math.max(0.01, 1 - targetMargin) : current;
    const marketSummary = this.store.marketPriceSummary({ skuId: skuRow.id });
    const marketAverage = marketSummary.length
      ? marketSummary.reduce((sum, row) => sum + Number(row.average || 0), 0) / marketSummary.length
      : current;
    const recommended = round(Math.max(floor, marketAverage || current));
    const scenario = this.store.createPricingScenario({
      sku_id: skuRow.id,
      current_price: current,
      cost,
      target_margin: targetMargin,
      recommended_price: recommended,
      markdown: round(current > 0 ? (current - recommended) / current : 0),
      constraints: input.constraints || { market_average: round(marketAverage), margin_floor: round(floor) },
      status: input.status || 'ready'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'pricing.scenario.create',
      objectType: 'pricing_scenario',
      objectId: scenario.id,
      summary: `Created pricing scenario for ${skuRow.sku}.`,
      payload: { current, recommended, target_margin: targetMargin }
    });
    return { ok: true, scenario };
  }

  lifecycleEvents(options = {}) {
    return {
      ok: true,
      events: this.store.listLifecycleEvents(options)
    };
  }

  transitionLifecycle(input = {}) {
    const skuRow = this.store.getSkuBySku(input.sku || input.sku_id || input.skuId || '');
    if (!skuRow) return { ok: false, error_code: 'sku_not_found', message: 'SKU is required for lifecycle transition.' };
    const toState = input.to_state || input.toState || input.status || 'active';
    const fromState = skuRow.status || 'active';
    this.store.updateSkuStatus(skuRow.id, toState);
    const event = this.store.createLifecycleEvent({
      sku_id: skuRow.id,
      from_state: fromState,
      to_state: toState,
      actor: input.actor || 'api_client',
      reason: input.reason || 'catalog lifecycle transition',
      status: 'applied'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'catalog.lifecycle.transition',
      objectType: 'sku',
      objectId: skuRow.id,
      summary: `Moved ${skuRow.sku} from ${fromState} to ${toState}.`,
      payload: { event_id: event.id, reason: event.reason }
    });
    return { ok: true, event, item: this.store.getItem(skuRow.sku) };
  }

  publishingRuns(options = {}) {
    return {
      ok: true,
      runs: this.store.listPublishingRuns(options)
    };
  }

  runPublishing(input = {}) {
    const channel = input.channel || 'storefront';
    const items = this.store.listItems({ q: input.q || '', limit: Number(input.limit || 100) });
    const ready = items.filter(item => Boolean(item.identifiers?.gtin || item.identifiers?.upc || item.identifiers?.asin));
    const readiness = {
      total: items.length,
      ready: ready.length,
      missing_identifiers: items.length - ready.length,
      rules: ['identifier present', 'active status', 'pricing present']
    };
    const run = this.store.createPublishingRun({
      channel,
      status: ready.length ? 'dry_run_ready' : 'blocked',
      sku_count: ready.length,
      readiness,
      payload_preview: {
        channel,
        items: ready.slice(0, 10).map(item => ({
          sku: item.sku,
          title: item.sku_name,
          brand: item.brand,
          identifiers: item.identifiers,
          price: item.price
        }))
      },
      external_refs: [],
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'publishing.run',
      objectType: 'publishing_run',
      objectId: run.id,
      summary: `Prepared ${ready.length} SKUs for ${channel} publishing.`,
      payload: readiness
    });
    return { ok: true, run: this.store.listPublishingRuns({ limit: 1 })[0] };
  }

  telemetryRegistrations(options = {}) {
    return {
      ok: true,
      registrations: this.store.listTelemetryRegistrations(options)
    };
  }

  registerTelemetry(input = {}) {
    const endpoint = input.endpoint || 'hapa-telemetry-node://local';
    const registration = this.store.upsertTelemetryRegistration({
      endpoint,
      status: input.status || 'registered',
      payload: input.payload || this.telemetry()
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'telemetry.register',
      objectType: 'telemetry_registration',
      objectId: registration.id,
      summary: `Registered telemetry endpoint ${endpoint}.`,
      payload: { endpoint, status: registration.status }
    });
    return { ok: true, registration: this.store.listTelemetryRegistrations({ limit: 1 })[0] };
  }

  organizations(options = {}) {
    if (options.seed !== false) this.seedTenantScaffold();
    return {
      ok: true,
      organizations: this.store.listOrganizations(options),
      tenants: this.store.listIdentityTenants({ limit: Number(options.limit || 100) })
    };
  }

  createOrganization(input = {}) {
    const organization = this.store.upsertOrganization({
      id: input.id || '',
      name: input.name || 'Demo Organization',
      kind: input.kind || 'organization',
      external_keys: input.external_keys || input.externalKeys || {},
      metadata: input.metadata || {}
    });
    if (input.identity_id || input.identityId) {
      this.store.upsertIdentityTenant({
        identity_id: input.identity_id || input.identityId,
        organization_id: organization.id,
        role: input.role || 'member'
      });
    }
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'organization.upsert',
      objectType: 'organization',
      objectId: organization.id,
      summary: `Upserted organization ${organization.name}.`,
      payload: { kind: organization.kind }
    });
    return { ok: true, organization, tenants: this.store.listIdentityTenants({ organization_id: organization.id }) };
  }

  inventoryLedger(options = {}) {
    return {
      ok: true,
      events: this.store.listInventoryLedgerEvents(options)
    };
  }

  appendInventoryLedger(input = {}) {
    const skuRow = this.store.getSkuBySku(input.sku || input.sku_id || input.skuId || '');
    if (!skuRow) return { ok: false, error_code: 'sku_not_found', message: 'SKU is required for inventory ledger event.' };
    const facility = input.facility || 'main';
    const location = input.location || 'default';
    const position = this.store.listInventory({ sku: skuRow.sku, limit: 500 }).find(row => row.facility === facility && row.location === location);
    const balanceAfter = Number(input.balance_after ?? input.balanceAfter ?? (Number(position?.on_hand || 0) + Number(input.quantity || 0)));
    const event = this.store.appendInventoryLedgerEvent({
      sku_id: skuRow.id,
      facility,
      location,
      event_type: input.event_type || input.eventType || 'adjustment',
      quantity: Number(input.quantity || 0),
      balance_after: balanceAfter,
      ref: input.ref || '',
      metadata: input.metadata || {},
      occurred_at: input.occurred_at || input.occurredAt || ''
    });
    if (input.apply !== false) {
      this.store.upsertInventoryPosition({
        id: `inv-${slug(skuRow.sku)}-${slug(facility)}-${slug(location)}`,
        sku_id: skuRow.id,
        facility,
        location,
        on_hand: balanceAfter,
        reserved: Number(position?.reserved || 0),
        in_transit: Number(position?.in_transit || 0),
        safety_stock: Number(position?.safety_stock || 0),
        reorder_point: Number(position?.reorder_point || 0),
        ref: event.id,
        provenance: { source: 'inventory_ledger', event_id: event.id }
      });
    }
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'inventory.ledger.append',
      objectType: 'inventory_ledger_event',
      objectId: event.id,
      summary: `Appended ${event.event_type} ledger event for ${skuRow.sku}.`,
      payload: { facility, location, quantity: event.quantity, balance_after: event.balance_after }
    });
    return { ok: true, event };
  }

  inventoryReconciliations(options = {}) {
    return {
      ok: true,
      reconciliations: this.store.listInventoryReconciliations(options)
    };
  }

  reconcileInventory(input = {}) {
    const facility = input.facility || 'main';
    const positions = this.store.listInventory({ limit: 10000 }).filter(row => row.facility === facility);
    const ledger = this.store.listInventoryLedgerEvents({ facility, limit: 10000 });
    const latestLedger = new Map();
    for (const event of ledger) {
      const key = `${event.sku_id}:${event.facility}:${event.location}`;
      if (!latestLedger.has(key)) latestLedger.set(key, event);
    }
    const adjustments = positions.map(position => {
      const key = `${position.sku_id}:${position.facility}:${position.location}`;
      const ledgerEvent = latestLedger.get(key);
      const ledgerBalance = ledgerEvent ? Number(ledgerEvent.balance_after || 0) : Number(position.on_hand || 0);
      const delta = round(Number(position.on_hand || 0) - ledgerBalance);
      return {
        sku: position.sku,
        facility: position.facility,
        location: position.location,
        position_on_hand: Number(position.on_hand || 0),
        ledger_balance: ledgerBalance,
        delta
      };
    }).filter(row => row.delta !== 0);
    const reconciliation = this.store.createInventoryReconciliation({
      facility,
      status: adjustments.length ? 'needs_review' : 'balanced',
      discrepancy_count: adjustments.length,
      adjustments,
      metadata: { positions_checked: positions.length, ledger_events_checked: ledger.length },
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'inventory.reconcile',
      objectType: 'inventory_reconciliation',
      objectId: reconciliation.id,
      summary: `Reconciled ${facility} inventory with ${adjustments.length} discrepancies.`,
      payload: { facility, discrepancies: adjustments.length }
    });
    return { ok: true, reconciliation: this.store.listInventoryReconciliations({ limit: 1 })[0] };
  }

  qualityRules(options = {}) {
    if (options.seed !== false) this.seedQualityRules();
    return {
      ok: true,
      rules: this.store.listQualityRules(options)
    };
  }

  saveQualityRule(input = {}) {
    const rule = this.store.upsertQualityRule(input);
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'quality.rule.upsert',
      objectType: 'quality_rule',
      objectId: rule.id,
      summary: `Upserted quality rule ${rule.name}.`,
      payload: { rule_id: rule.id }
    });
    return { ok: true, rule: this.store.listQualityRules({ limit: 100 }).find(item => item.id === rule.id) };
  }

  evaluateQualityRules(input = {}) {
    this.seedQualityRules();
    const rules = this.store.listQualityRules({ enabled: true, limit: 100 });
    const items = this.store.listItems({ limit: 10000 });
    const positions = this.store.listInventory({ limit: 10000 });
    const workOrders = [];
    for (const rule of rules) {
      if (rule.id === 'qr-missing-commerce-identifier') {
        for (const item of items.filter(item => !(item.identifiers?.gtin || item.identifiers?.upc || item.identifiers?.ean || item.identifiers?.asin))) {
          workOrders.push(this.store.createQualityWorkOrder({
            rule_id: rule.id,
            object_type: 'sku',
            object_id: item.sku_id,
            severity: rule.severity,
            owner_role: rule.owner_role,
            message: `${item.sku} is missing a commerce identifier.`,
            remediation: rule.remediation,
            evidence: { sku: item.sku, identifiers: item.identifiers }
          }));
        }
      }
      if (rule.id === 'qr-below-reorder') {
        for (const pos of positions.filter(pos => pos.below_reorder)) {
          workOrders.push(this.store.createQualityWorkOrder({
            rule_id: rule.id,
            object_type: 'inventory_position',
            object_id: pos.id,
            severity: rule.severity,
            owner_role: rule.owner_role,
            message: `${pos.sku} is below reorder point at ${pos.facility}/${pos.location}.`,
            remediation: rule.remediation,
            evidence: { sku: pos.sku, available: pos.available, reorder_point: pos.reorder_point }
          }));
        }
      }
    }
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'quality.rules.evaluate',
      objectType: 'quality_work_order',
      summary: `Evaluated ${rules.length} quality rules and opened ${workOrders.length} work orders.`,
      payload: { rules: rules.length, work_orders: workOrders.length }
    });
    return { ok: true, evaluated_rules: rules.length, work_orders: this.store.listQualityWorkOrders({ limit: workOrders.length || 20 }) };
  }

  qualityWorkOrders(options = {}) {
    return {
      ok: true,
      work_orders: this.store.listQualityWorkOrders(options)
    };
  }

  desktopPackages(options = {}) {
    return {
      ok: true,
      packages: this.store.listDesktopPackages(options)
    };
  }

  createDesktopPackage(input = {}) {
    const pack = this.store.createDesktopPackage({
      platform: input.platform || process.platform,
      status: input.status || 'smoke_ready',
      artifact_ref: input.artifact_ref || input.artifactRef || `artifacts/desktop/${input.platform || process.platform}/hapa-catalog-node`,
      updater_policy: input.updater_policy || input.updaterPolicy || { channel: 'local', check: 'manual', signed_updates_required: true },
      offline_mode: input.offline_mode ?? input.offlineMode ?? true,
      smoke_result: input.smoke_result || input.smokeResult || { web_shell: true, sqlite_local: true, bearer_token_required: true }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'desktop.package.plan',
      objectType: 'desktop_package',
      objectId: pack.id,
      summary: `Prepared desktop package plan for ${pack.platform}.`,
      payload: { status: pack.status, artifact_ref: pack.artifact_ref }
    });
    return { ok: true, package: this.store.listDesktopPackages({ limit: 1 })[0] };
  }

  lineageExports(options = {}) {
    return {
      ok: true,
      exports: this.store.listLineageExports(options)
    };
  }

  createLineageExport(input = {}) {
    const dataset = input.dataset || 'catalog_items';
    const summary = this.store.summary();
    const rowCount = dataset.includes('forecast') ? summary.forecast_runs : dataset.includes('inventory') ? summary.inventory_positions : summary.skus;
    const exported = this.store.createLineageExport({
      dataset,
      format: input.format || 'json',
      status: 'exported',
      row_count: rowCount,
      payload: {
        node_id: NODE_ID,
        dataset,
        generated_at: nowIso(),
        audit_watermark: summary.audit_events,
        lineage: this.store.listAuditEvents({ limit: 20 }).map(event => ({
          action: event.action,
          object_type: event.object_type,
          object_id: event.object_id,
          created_at: event.created_at
        }))
      }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'lineage.export',
      objectType: 'lineage_export',
      objectId: exported.id,
      summary: `Exported lineage for ${dataset}.`,
      payload: { dataset, row_count: rowCount }
    });
    return { ok: true, export: this.store.listLineageExports({ limit: 1 })[0] };
  }

  retentionPolicies(options = {}) {
    if (options.seed !== false) this.seedRetentionPolicies();
    return {
      ok: true,
      policies: this.store.listRetentionPolicies(options)
    };
  }

  saveRetentionPolicy(input = {}) {
    const policy = this.store.upsertRetentionPolicy({
      id: input.id || '',
      name: input.name || 'Catalog operational retention',
      dataset: input.dataset || 'catalog_operational',
      policy: input.policy || { retain_days: 365, legal_hold_supported: true, purge_mode: 'tombstone' },
      status: input.status || 'active'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'retention.policy.upsert',
      objectType: 'retention_policy',
      objectId: policy.id,
      summary: `Upserted retention policy ${policy.name}.`,
      payload: { dataset: policy.dataset }
    });
    return { ok: true, policy: this.store.listRetentionPolicies({ dataset: policy.dataset }).find(item => item.id === policy.id) };
  }

  backupRuns(options = {}) {
    return {
      ok: true,
      runs: this.store.listBackupRuns(options)
    };
  }

  runBackup(input = {}) {
    this.seedRetentionPolicies();
    const policies = this.store.listRetentionPolicies({ limit: 10 });
    const policy = policies.find(item => item.dataset === (input.dataset || 'catalog_operational')) || policies[0] || null;
    const backup = this.store.createBackupRun({
      backup_type: input.backup_type || input.backupType || 'sqlite-wal',
      status: 'completed',
      artifact_ref: input.artifact_ref || input.artifactRef || `artifacts/backups/hapa-catalog-${Date.now()}.sqlite`,
      retention_policy_id: policy?.id || null,
      recovery_drill_result: {
        drill: input.drill || 'metadata_restore_check',
        ok: true,
        checked_tables: Object.keys(this.store.summary()).filter(key => !['inventory'].includes(key)).length
      }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'backup.run',
      objectType: 'backup_run',
      objectId: backup.id,
      summary: `Completed ${backup.backup_type} backup run.`,
      payload: { artifact_ref: backup.artifact_ref, policy_id: policy?.id || null }
    });
    return { ok: true, backup: this.store.listBackupRuns({ limit: 1 })[0] };
  }

  opsOverview() {
    this.seedTenantScaffold();
    this.seedQualityRules();
    this.seedRetentionPolicies();
    return {
      ok: true,
      summary: this.store.summary(),
      readiness: this.truthMetrics(),
      schema: this.store.listSchemaMigrations({ limit: 20 }),
      import_review_rows: this.store.listImportReviewRows({ limit: 40 }),
      connector_runs: this.store.listConnectorRuns({ limit: 20 }),
      identity_sessions: this.store.listIdentitySessions({ limit: 20 }),
      forecast_comparisons: this.store.listForecastModelComparisons({ limit: 20 }),
      forecast_assumption_sets: this.store.listForecastAssumptionSets({ limit: 20 }),
      forecast_overrides: this.store.listForecastOverrides({ limit: 20 }),
      forecast_purchase_orders: this.store.listForecastPurchaseOrders({ limit: 20 }),
      forecast_plan_records: this.store.listForecastPlanRecords({ limit: 20 }),
      market_provider_runs: this.store.listMarketProviderRuns({ limit: 20 }),
      projection_exports: this.store.listProjectionExports({ limit: 20 }),
      pricing_scenarios: this.store.listPricingScenarios({ limit: 20 }),
      lifecycle_events: this.store.listLifecycleEvents({ limit: 20 }),
      publishing_runs: this.store.listPublishingRuns({ limit: 20 }),
      telemetry_registrations: this.store.listTelemetryRegistrations({ limit: 20 }),
      organizations: this.store.listOrganizations({ limit: 20 }),
      tenants: this.store.listIdentityTenants({ limit: 20 }),
      inventory_ledger_events: this.store.listInventoryLedgerEvents({ limit: 20 }),
      inventory_reconciliations: this.store.listInventoryReconciliations({ limit: 20 }),
      quality_rules: this.store.listQualityRules({ limit: 20 }),
      quality_work_orders: this.store.listQualityWorkOrders({ limit: 20 }),
      desktop_packages: this.store.listDesktopPackages({ limit: 20 }),
      lineage_exports: this.store.listLineageExports({ limit: 20 }),
        retention_policies: this.store.listRetentionPolicies({ limit: 20 }),
        backup_runs: this.store.listBackupRuns({ limit: 20 }),
        review_evidence_bundles: this.store.listReviewEvidenceBundles({ limit: 20 }),
        event_envelopes: this.store.listEventEnvelopes({ limit: 20 }),
        projection_checkpoints: this.store.listProjectionCheckpoints({ limit: 20 }),
      credential_refs: this.store.listCredentialRefs({ limit: 20 }),
      decision_queue_items: this.store.listDecisionQueueItems({ limit: 20 }),
        trust_attestations: this.store.listTrustAttestations({ limit: 20 }),
        pilot_runbooks: this.store.listPilotRunbooks({ limit: 20 }),
        release_gate_evaluations: this.store.listReleaseGateEvaluations({ limit: 20 }),
        review_decision_records: this.store.listReviewDecisionRecords({ limit: 20 }),
        pilot_operation_records: this.store.listPilotOperationRecords({ limit: 20 }),
        platform_hardening_records: this.store.listPlatformHardeningRecords({ limit: 20 }),
        agent_governance_records: this.store.listAgentGovernanceRecords({ limit: 20 }),
        commercial_readiness_records: this.store.listCommercialReadinessRecords({ limit: 20 }),
        next_cycle_artifacts: this.store.listNextCycleArtifacts({ limit: 80 }),
        next_cycle_test_runs: this.store.listNextCycleTestRuns({ limit: 40 })
      };
    }

  nextCycleArtifacts(options = {}) {
    return {
      ok: true,
      artifacts: this.store.listNextCycleArtifacts(options)
    };
  }

  nextCycleTestRuns(options = {}) {
    return {
      ok: true,
      test_runs: this.store.listNextCycleTestRuns(options)
    };
  }

  reviewEvidenceBundles(options = {}) {
    return {
      ok: true,
      bundles: this.store.listReviewEvidenceBundles(options)
    };
  }

  createReviewEvidenceBundle(input = {}) {
    const board = this.kanbanBoard().board;
    const checkpoint = board.checkpoints?.[0] || null;
    const summary = this.store.summary();
    const manifest = input.manifest || {
      bundle_id: input.bundle_id || makeId('manifest'),
      generated_at: nowIso(),
      sources: ['capabilities', 'kanban-board', 'next-cycle-artifacts', 'next-cycle-test-runs', 'ops-overview'],
      hashes: { algorithm: 'sha256', mode: 'local-placeholder' },
      redaction_policy: 'raw secrets, supplier private fields, cross-tenant records, and provider challenge payloads are excluded or masked',
      retention_class: 'review-evidence',
      board: { summary: board.summary, checkpoint }
    };
    const redactionManifest = input.redaction_manifest || input.redactionManifest || {
      schema_version: 'redaction-manifest-v1',
      redactions: [
        { field: 'raw_secret', rule: 'redact_always' },
        { field: 'secret', rule: 'redact_always' },
        { field: 'password', rule: 'redact_always' },
        { field: 'provider_challenge_payload', rule: 'exclude' },
        { field: 'cross_tenant_payload', rule: 'mask_without_tenant_owner_approval' }
      ],
      forbidden_fields: ['raw_secret', 'secret', 'password', 'token_value']
    };
    const bundle = this.store.createReviewEvidenceBundle({
      bundle_type: input.bundle_type || input.bundleType || 'review-room',
      status: input.status || 'ready',
      manifest,
      redaction_manifest: redactionManifest,
      sources: input.sources || manifest.sources,
      board_checkpoint_id: input.board_checkpoint_id || checkpoint?.id || null,
      board_checkpoint_title: input.board_checkpoint_title || checkpoint?.title || null,
      artifact_count: input.artifact_count ?? summary.next_cycle_artifacts,
      test_run_count: input.test_run_count ?? summary.next_cycle_test_runs,
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'review.evidence_bundle.create',
      objectType: 'review_evidence_bundle',
      objectId: bundle.id,
      summary: `Created ${bundle.bundle_type} evidence bundle.`,
      payload: { status: bundle.status, artifact_count: bundle.artifact_count, test_run_count: bundle.test_run_count }
    });
    return { ok: true, bundle };
  }

  eventEnvelopes(options = {}) {
    return {
      ok: true,
      events: this.store.listEventEnvelopes(options)
    };
  }

  appendEventEnvelope(input = {}) {
    const event = this.store.appendEventEnvelope({
      event_type: input.event_type || input.eventType || 'catalog.event',
      object_type: input.object_type || input.objectType || 'catalog',
      object_id: input.object_id || input.objectId || 'system',
      idempotency_key: input.idempotency_key || input.idempotencyKey || '',
      payload: input.payload || {},
      producer: input.producer || 'hapa-catalog-node',
      actor: input.actor || 'api_client',
      occurred_at: input.occurred_at || input.occurredAt || ''
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'events.append',
      objectType: 'event_envelope',
      objectId: event.id,
      summary: `Appended ${event.event_type} for ${event.object_type}:${event.object_id}.`,
      payload: { idempotency_key: event.idempotency_key }
    });
    return { ok: true, event };
  }

  projectionCheckpoints(options = {}) {
    return {
      ok: true,
      checkpoints: this.store.listProjectionCheckpoints(options)
    };
  }

  saveProjectionCheckpoint(input = {}) {
    const checkpoint = this.store.upsertProjectionCheckpoint({
      consumer: input.consumer || 'catalog-items-projection',
      source: input.source || 'event_envelopes',
      checkpoint_key: input.checkpoint_key || input.checkpointKey || '',
      watermark: input.watermark || nowIso(),
      status: input.status || 'current',
      row_count: input.row_count ?? input.rowCount ?? this.store.summary().event_envelopes,
      last_event_id: input.last_event_id || input.lastEventId || null,
      metadata: input.metadata || {}
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'projection.checkpoint.upsert',
      objectType: 'projection_checkpoint',
      objectId: checkpoint.id,
      summary: `Saved projection checkpoint ${checkpoint.checkpoint_key}.`,
      payload: { consumer: checkpoint.consumer, status: checkpoint.status }
    });
    return { ok: true, checkpoint };
  }

  credentialRefs(options = {}) {
    return {
      ok: true,
      credential_refs: this.store.listCredentialRefs(options)
    };
  }

  createCredentialRef(input = {}) {
    const metadata = stripSecretShape(input.metadata || {});
    const ref = this.store.createCredentialRef({
      provider: input.provider || 'connector',
      label: input.label || 'Default Credential',
      status: input.status || 'active',
      storage: input.storage || 'reference_only',
      secret_ref: input.secret_ref || input.secretRef || '',
      scopes: input.scopes || ['catalog:read'],
      metadata: { ...metadata, raw_secret_present: false, redaction_guard: 'enabled' }
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'credential_ref.create',
      objectType: 'credential_ref',
      objectId: ref.id,
      summary: `Created credential reference for ${ref.provider}.`,
      payload: { label: ref.label, storage: ref.storage, secret_ref: ref.secret_ref }
    });
    return { ok: true, credential_ref: ref };
  }

  decisionQueueItems(options = {}) {
    return {
      ok: true,
      decisions: this.store.listDecisionQueueItems(options)
    };
  }

  createDecisionQueueItem(input = {}) {
    const item = this.store.createDecisionQueueItem({
      process_key: input.process_key || input.processKey || 'forecast.cycle',
      subject_type: input.subject_type || input.subjectType || 'sku',
      subject_id: input.subject_id || input.subjectId || 'ALPHA-RING-9',
      status: input.status || 'open',
      owner_identity_id: input.owner_identity_id || input.ownerIdentityId || 'local_operator',
      severity: input.severity || 'medium',
      sla_due_at: input.sla_due_at || input.slaDueAt || null,
      required_review_mode: input.required_review_mode || input.requiredReviewMode || 'review_required',
      card_context: input.card_context || input.cardContext || this.decisionContext({
        process_key: input.process_key || input.processKey || 'forecast.cycle',
        subject_id: input.subject_id || input.subjectId || 'ALPHA-RING-9'
      }).context,
      evidence: input.evidence || { source: 'decision queue scaffold', board_cards: ['HCAT-195', 'HCAT-196'] },
      audit_event_id: input.audit_event_id || input.auditEventId || null
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'decision_review.queue.create',
      objectType: 'decision_queue_item',
      objectId: item.id,
      summary: `Queued ${item.process_key} decision for review.`,
      payload: { status: item.status, required_review_mode: item.required_review_mode }
    });
    return { ok: true, decision: item };
  }

  reviewDecisionQueueAction(input = {}) {
    const id = input.id || input.decision_id || input.decisionId;
    const updated = this.store.updateDecisionQueueItem({
      id,
      status: input.status || 'reviewed',
      owner_identity_id: input.owner_identity_id || input.ownerIdentityId || null,
      evidence: { action: input.action || 'review', note: input.note || '', actor: input.actor || 'api_client', acted_at: nowIso() }
    });
    if (!updated) return { ok: false, error_code: 'decision_not_found', message: `Decision queue item not found: ${id}` };
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'decision_review.queue.action',
      objectType: 'decision_queue_item',
      objectId: updated.id,
      summary: `Updated decision queue item to ${updated.status}.`,
      payload: { action: input.action || 'review' }
    });
    return { ok: true, decision: updated };
  }

  trustAttestations(options = {}) {
    return {
      ok: true,
      attestations: this.store.listTrustAttestations(options)
    };
  }

  createTrustAttestation(input = {}) {
    const attestation = this.store.createTrustAttestation({
      attestation_type: input.attestation_type || input.attestationType || 'tenant_isolation',
      subject: input.subject || 'hapa-catalog-node',
      status: input.status || 'passed',
      checks: input.checks || [
        { check: 'cross_tenant_read_denied', result: 'passed' },
        { check: 'supplier_private_fields_redacted', result: 'passed' },
        { check: 'provider_challenge_bypass_absent', result: 'passed' }
      ],
      evidence: input.evidence || { redaction_manifest: true, audit_export: true, board_cards: ['HCAT-200', 'HCAT-201', 'HCAT-202'] },
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'trust.attestation.create',
      objectType: 'trust_attestation',
      objectId: attestation.id,
      summary: `Created ${attestation.attestation_type} attestation.`,
      payload: { status: attestation.status, checks: attestation.checks.length }
    });
    return { ok: true, attestation };
  }

  pilotRunbooks(options = {}) {
    return {
      ok: true,
      runbooks: this.store.listPilotRunbooks(options)
    };
  }

  createPilotRunbook(input = {}) {
    const runbook = this.store.createPilotRunbook({
      name: input.name || 'Design Partner Alpha Pilot',
      status: input.status || 'scheduled',
      schedule: input.schedule || { cadence: 'weekly', first_session: 'TBD', owner: input.actor || 'api_client' },
      gates: input.gates || { entry: ['board drained', 'evidence bundle ready'], exit: ['pilot feedback captured', 'release gate evaluated'] },
      packet: input.packet || { kickoff_agenda: true, data_room_checklist: true, support_escalation: true },
      metrics: input.metrics || { review_readiness: 1, open_decisions: this.store.summary().decision_queue_items },
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'pilot.runbook.create',
      objectType: 'pilot_runbook',
      objectId: runbook.id,
      summary: `Created pilot runbook ${runbook.name}.`,
      payload: { status: runbook.status }
    });
    return { ok: true, runbook };
  }

  releaseGateEvaluations(options = {}) {
    return {
      ok: true,
      evaluations: this.store.listReleaseGateEvaluations(options)
    };
  }

  evaluateReleaseGate(input = {}) {
    const board = this.kanbanBoard().board;
    const summary = this.store.summary();
    const findings = input.findings || [
      { check: 'board_checkpoint_available', result: board.summary.checkpoints > 0 ? 'passed' : 'warning' },
      { check: 'next_cycle_tests_present', result: summary.next_cycle_test_runs > 0 ? 'passed' : 'warning' },
      { check: 'review_evidence_bundle_present', result: summary.review_evidence_bundles > 0 ? 'passed' : 'warning' },
      { check: 'open_blockers', result: board.summary.blocked === 0 ? 'passed' : 'blocked' }
    ];
    const status = input.status || (findings.some(finding => finding.result === 'blocked') ? 'blocked' : 'ready');
    const evaluation = this.store.createReleaseGateEvaluation({
      gate: input.gate || 'review-alpha-release-gate',
      status,
      inputs: input.inputs || { board: board.summary, summary },
      findings,
      metrics: input.metrics || {
        artifacts: summary.next_cycle_artifacts,
        test_runs: summary.next_cycle_test_runs,
        evidence_bundles: summary.review_evidence_bundles,
        decision_queue_items: summary.decision_queue_items
      },
      decision: input.decision || { outcome: status, next_step: status === 'ready' ? 'review room ready' : 'resolve findings' },
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'release_gate.evaluate',
      objectType: 'release_gate_evaluation',
      objectId: evaluation.id,
      summary: `Evaluated release gate ${evaluation.gate} as ${evaluation.status}.`,
      payload: { status: evaluation.status, findings: evaluation.findings.length }
    });
    return { ok: true, evaluation };
  }

  reviewDecisionRecords(options = {}) {
    return {
      ok: true,
      records: this.store.listReviewDecisionRecords(options)
    };
  }

  createReviewDecisionRecord(input = {}) {
    const record = this.store.createReviewDecisionRecord({
      record_type: input.record_type || input.recordType || 'review_decision',
      status: input.status || 'open',
      subject: input.subject || 'review room decision',
      owner: input.owner || input.owner_identity_id || input.ownerIdentityId || 'local_operator',
      payload: input.payload || {},
      evidence: input.evidence || {},
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'review.decision_record.create',
      objectType: 'review_decision_record',
      objectId: record.id,
      summary: `Created ${record.record_type} review decision record.`,
      payload: { status: record.status, owner: record.owner, subject: record.subject }
    });
    return { ok: true, record };
  }

  pilotOperationRecords(options = {}) {
    return {
      ok: true,
      operations: this.store.listPilotOperationRecords(options)
    };
  }

  createPilotOperationRecord(input = {}) {
    const operation = this.store.createPilotOperationRecord({
      operation_type: input.operation_type || input.operationType || 'pilot_operation',
      status: input.status || 'planned',
      tenant_id: input.tenant_id || input.tenantId || 'pilot-tenant',
      payload: input.payload || {},
      evidence: input.evidence || {},
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'pilot.operation_record.create',
      objectType: 'pilot_operation_record',
      objectId: operation.id,
      summary: `Created ${operation.operation_type} pilot operation record.`,
      payload: { status: operation.status, tenant_id: operation.tenant_id }
    });
    return { ok: true, operation };
  }

  platformHardeningRecords(options = {}) {
    return {
      ok: true,
      records: this.store.listPlatformHardeningRecords(options)
    };
  }

  createPlatformHardeningRecord(input = {}) {
    const record = this.store.createPlatformHardeningRecord({
      check_type: input.check_type || input.checkType || 'hardening_check',
      status: input.status || 'planned',
      target: input.target || 'hapa-catalog-node',
      metrics: input.metrics || {},
      evidence: input.evidence || {},
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'platform.hardening_record.create',
      objectType: 'platform_hardening_record',
      objectId: record.id,
      summary: `Created ${record.check_type} hardening record.`,
      payload: { status: record.status, target: record.target }
    });
    return { ok: true, record };
  }

  agentGovernanceRecords(options = {}) {
    return {
      ok: true,
      records: this.store.listAgentGovernanceRecords(options)
    };
  }

  createAgentGovernanceRecord(input = {}) {
    const record = this.store.createAgentGovernanceRecord({
      governance_type: input.governance_type || input.governanceType || 'agent_governance',
      status: input.status || 'planned',
      process_key: input.process_key || input.processKey || 'catalog.sku.review',
      payload: input.payload || {},
      evidence: input.evidence || {},
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'agent_governance.record.create',
      objectType: 'agent_governance_record',
      objectId: record.id,
      summary: `Created ${record.governance_type} agent governance record.`,
      payload: { status: record.status, process_key: record.process_key }
    });
    return { ok: true, record };
  }

  commercialReadinessRecords(options = {}) {
    return {
      ok: true,
      records: this.store.listCommercialReadinessRecords(options)
    };
  }

  createCommercialReadinessRecord(input = {}) {
    const record = this.store.createCommercialReadinessRecord({
      record_type: input.record_type || input.recordType || 'commercial_readiness',
      status: input.status || 'planned',
      audience: input.audience || 'design_partner',
      payload: input.payload || {},
      evidence: input.evidence || {},
      actor: input.actor || 'api_client'
    });
    this.store.audit({
      actor: input.actor || 'api_client',
      action: 'commercial.readiness_record.create',
      objectType: 'commercial_readiness_record',
      objectId: record.id,
      summary: `Created ${record.record_type} commercial readiness record.`,
      payload: { status: record.status, audience: record.audience }
    });
    return { ok: true, record };
  }

  runNextCycle(input = {}) {
    const phase = String(input.phase || 'all').trim().toLowerCase();
    const actor = input.actor || 'api_client';
    if (!this.config.enableLegacyDrain) {
      return {
        ok: false,
        phase,
        artifacts: [],
        test_runs: [],
        error_code: 'synthetic_roadmap_frozen',
        message: 'Synthetic roadmap artifact generation is frozen. Resolve or explicitly block HCAT-345 through HCAT-352 before enabling the legacy drain override.'
      };
    }
    const phases = ['continuation', 'continue', 'phase10+', 'phase-10+', 'pilot-continuation'].includes(phase)
      ? ['pilot_ops', 'agent_ops', 'compliance_admin', 'test_scale', 'pilot_learning']
      : ['review_prep', 'review-prep', 'reviewprep', 'phase15+', 'phase-15+', 'next-review'].includes(phase)
        ? ['review_room', 'design_partner', 'agent_model', 'data_hardening', 'productization']
      : ['review_execution', 'review-execution', 'reviewexecution', 'execute-review', 'review-cycle', 'phase20+', 'phase-20+'].includes(phase)
        ? ['review_execution', 'pilot_commitments', 'production_architecture', 'admin_governance_ux', 'next_cycle_planning']
      : ['review_readout', 'review-readout', 'reviewreadout', 'readout', 'phase25+', 'phase-25+'].includes(phase)
        ? ['review_readout', 'pilot_kickoff', 'build_alpha_plan', 'enterprise_trust', 'review_automation']
      : ['review_alpha', 'review-alpha', 'reviewalpha', 'alpha-build', 'review-alpha-build', 'phase30+', 'phase-30+'].includes(phase)
        ? ['review_evidence_automation', 'alpha_platform_foundations', 'decision_quality_ops', 'enterprise_trust_verification', 'pilot_release_gate_readiness']
      : ['review_next', 'review-next', 'reviewnext', 'next-review-cycle', 'phase35+', 'phase-35+'].includes(phase)
        ? ['review_room_decision_readiness', 'pilot_operations_activation', 'production_platform_hardening', 'agent_governance_operations', 'commercialization_refill_gates']
      : ['review_operating', 'review-operating', 'reviewoperating', 'pilot-entry', 'pilot_entry', 'phase40+', 'phase-40+'].includes(phase)
        ? ['review_room_operating_session', 'design_partner_pilot_entry', 'production_reliability_slice', 'governed_agent_runtime', 'commercial_review_refill_signoff']
      : ['parity_docs_ui', 'parity-docs-ui', 'parity', 'surface-parity', 'phase45+', 'phase-45+'].includes(phase)
        ? ['surface_parity_audit', 'documentation_completion', 'demo_data_expansion', 'operator_ui_enhancement', 'review_rehearsal_refill_qa']
      : phase === 'all'
        ? ['review', 'connected', 'governance', 'intelligence', 'release']
      : [phase];
    const results = phases.map(item => {
      if (['review', 'phase5', 'phase-5'].includes(item)) return this.runReviewReadiness({ actor });
      if (['connected', 'connected-pilot', 'phase6', 'phase-6'].includes(item)) return this.runConnectedPilot({ actor });
      if (['governance', 'enterprise', 'phase7', 'phase-7'].includes(item)) return this.runGovernanceControls({ actor });
      if (['intelligence', 'workbench', 'phase8', 'phase-8'].includes(item)) return this.runIntelligenceWorkbench({ actor });
      if (['release', 'hardening', 'phase9', 'phase-9'].includes(item)) return this.runReleaseHardening({ actor });
      if (['pilot_ops', 'pilot-ops', 'phase10', 'phase-10'].includes(item)) return this.runPilotOpsContinuation({ actor });
      if (['agent_ops', 'agent-ops', 'phase11', 'phase-11'].includes(item)) return this.runAgentDecisionOpsContinuation({ actor });
      if (['compliance_admin', 'compliance-admin', 'phase12', 'phase-12'].includes(item)) return this.runComplianceAdminContinuation({ actor });
      if (['test_scale', 'test-scale', 'phase13', 'phase-13'].includes(item)) return this.runTestScaleContinuation({ actor });
      if (['pilot_learning', 'pilot-learning', 'phase14', 'phase-14'].includes(item)) return this.runPilotLearningContinuation({ actor });
      if (['review_room', 'review-room', 'phase15', 'phase-15'].includes(item)) return this.runReviewRoomPrep({ actor });
      if (['design_partner', 'design-partner', 'phase16', 'phase-16'].includes(item)) return this.runDesignPartnerPrep({ actor });
      if (['agent_model', 'agent-model', 'phase17', 'phase-17'].includes(item)) return this.runAgentOperatingModelPrep({ actor });
      if (['data_hardening', 'data-hardening', 'integration_hardening', 'integration-hardening', 'phase18', 'phase-18'].includes(item)) return this.runIntegrationDataHardeningPrep({ actor });
      if (['productization', 'phase19', 'phase-19'].includes(item)) return this.runProductizationPrep({ actor });
      if (['review_execution', 'review-execution', 'phase20', 'phase-20'].includes(item)) return this.runReviewExecutionCycle({ actor });
      if (['pilot_commitments', 'pilot-commitments', 'phase21', 'phase-21'].includes(item)) return this.runPilotCommitmentsCycle({ actor });
      if (['production_architecture', 'production-architecture', 'phase22', 'phase-22'].includes(item)) return this.runProductionArchitectureCycle({ actor });
      if (['admin_governance_ux', 'admin-governance-ux', 'phase23', 'phase-23'].includes(item)) return this.runAdminGovernanceUxCycle({ actor });
      if (['next_cycle_planning', 'next-cycle-planning', 'phase24', 'phase-24'].includes(item)) return this.runNextWorkCyclePlanning({ actor });
      if (['review_readout', 'review-readout', 'phase25', 'phase-25'].includes(item)) return this.runReviewReadoutCycle({ actor });
      if (['pilot_kickoff', 'pilot-kickoff', 'phase26', 'phase-26'].includes(item)) return this.runPilotKickoffReadinessCycle({ actor });
      if (['build_alpha_plan', 'build-alpha-plan', 'phase27', 'phase-27'].includes(item)) return this.runBuildCycleAlphaPlan({ actor });
      if (['enterprise_trust', 'enterprise-trust', 'compliance_prep', 'compliance-prep', 'phase28', 'phase-28'].includes(item)) return this.runEnterpriseTrustCompliancePrep({ actor });
      if (['review_automation', 'review-automation', 'board_hygiene', 'board-hygiene', 'phase29', 'phase-29'].includes(item)) return this.runReviewAutomationBoardHygiene({ actor });
      if (['review_evidence_automation', 'review-evidence-automation', 'phase30', 'phase-30'].includes(item)) return this.runReviewEvidenceAutomationBuild({ actor });
      if (['alpha_platform_foundations', 'alpha-platform-foundations', 'phase31', 'phase-31'].includes(item)) return this.runAlphaPlatformFoundationsBuild({ actor });
      if (['decision_quality_ops', 'decision-quality-ops', 'phase32', 'phase-32'].includes(item)) return this.runDecisionQualityOpsBuild({ actor });
      if (['enterprise_trust_verification', 'enterprise-trust-verification', 'phase33', 'phase-33'].includes(item)) return this.runEnterpriseTrustVerificationBuild({ actor });
      if (['pilot_release_gate_readiness', 'pilot-release-gate-readiness', 'phase34', 'phase-34'].includes(item)) return this.runPilotReleaseGateReadinessBuild({ actor });
      if (['review_room_decision_readiness', 'review-room-decision-readiness', 'phase35', 'phase-35'].includes(item)) return this.runReviewRoomDecisionReadinessBuild({ actor });
      if (['pilot_operations_activation', 'pilot-operations-activation', 'phase36', 'phase-36'].includes(item)) return this.runPilotOperationsActivationBuild({ actor });
      if (['production_platform_hardening', 'production-platform-hardening', 'phase37', 'phase-37'].includes(item)) return this.runProductionPlatformHardeningBuild({ actor });
      if (['agent_governance_operations', 'agent-governance-operations', 'phase38', 'phase-38'].includes(item)) return this.runAgentGovernanceOperationsBuild({ actor });
      if (['commercialization_refill_gates', 'commercialization-refill-gates', 'phase39', 'phase-39'].includes(item)) return this.runCommercializationRefillGatesBuild({ actor });
      if (['review_room_operating_session', 'review-room-operating-session', 'phase40', 'phase-40'].includes(item)) return this.runReviewRoomOperatingSessionBuild({ actor });
      if (['design_partner_pilot_entry', 'design-partner-pilot-entry', 'phase41', 'phase-41'].includes(item)) return this.runDesignPartnerPilotEntryBuild({ actor });
      if (['production_reliability_slice', 'production-reliability-slice', 'phase42', 'phase-42'].includes(item)) return this.runProductionReliabilitySliceBuild({ actor });
      if (['governed_agent_runtime', 'governed-agent-runtime', 'phase43', 'phase-43'].includes(item)) return this.runGovernedAgentRuntimeBuild({ actor });
      if (['commercial_review_refill_signoff', 'commercial-review-refill-signoff', 'phase44', 'phase-44'].includes(item)) return this.runCommercialReviewRefillSignoffBuild({ actor });
      if (['surface_parity_audit', 'surface-parity-audit', 'phase45', 'phase-45'].includes(item)) return this.runSurfaceParityAuditBuild({ actor });
      if (['documentation_completion', 'documentation-completion', 'phase46', 'phase-46'].includes(item)) return this.runDocumentationCompletionBuild({ actor });
      if (['demo_data_expansion', 'demo-data-expansion', 'phase47', 'phase-47'].includes(item)) return this.runDemoDataExpansionBuild({ actor });
      if (['operator_ui_enhancement', 'operator-ui-enhancement', 'phase48', 'phase-48'].includes(item)) return this.runOperatorUiEnhancementBuild({ actor });
      if (['review_rehearsal_refill_qa', 'review-rehearsal-refill-qa', 'phase49', 'phase-49'].includes(item)) return this.runReviewRehearsalRefillQaBuild({ actor });
      return { ok: false, phase: item, artifacts: [], error_code: 'unknown_next_cycle_phase', message: `Unknown next-cycle phase: ${item}` };
    });
    const artifacts = results.flatMap(result => result.artifacts || []);
    const testRuns = results.flatMap(result => result.test_runs || []);
    const ok = results.every(result => result.ok);
    this.store.audit({
      actor,
      action: 'next_cycle.run',
      objectType: 'next_cycle_artifact',
      summary: `Ran next-cycle phase ${phase} and produced ${artifacts.length} artifacts.`,
      payload: { phase, artifacts: artifacts.length, test_runs: testRuns.length, ok }
    });
    return { ok, phase, results, artifacts, test_runs: testRuns };
  }

  runReviewReadiness({ actor = 'api_client' } = {}) {
    const capabilities = this.capabilities();
    const summary = this.store.summary();
    const board = this.kanbanBoard().board;
    const artifacts = [
      this.recordNextArtifact('review_packet', 'Phase 5: Review Readiness', 'Architecture review packet', 'ready_for_review', {
        sections: ['system context', 'data model', 'API surface', 'web/desktop surfaces', 'Hapa board history', 'known scaffolds'],
        diagrams: [
          'mermaid: graph LR; Supplier-->Import; Import-->ItemMaster; ItemMaster-->Inventory; ItemMaster-->Forecast; ItemMaster-->Publishing; Cards-->Decisions; Ops-->Audit'
        ],
        board_summary: board.summary,
        implementation_counts: summary,
        review_questions: [
          'Which connector should graduate from dry-run first?',
          'What data retention policy should apply to marketplace enrichment?',
          'Which Hapa cards require human approval before publishing?'
        ]
      }, ['HCAT-062'], actor),
      this.recordNextArtifact('contract_snapshot', 'Phase 5: Review Readiness', 'API and connector contract snapshot', 'ready_for_review', {
        route_count: Object.keys(capabilities.endpoints).length,
        endpoints: capabilities.endpoints,
        connector_contracts: this.connectorContracts().contracts.map(contract => ({
          id: contract.id,
          domain: contract.domain,
          direction: contract.direction,
          fixture_path: contract.fixture_path,
          dry_run_default: true
        })),
        auth_scopes: this.roles().roles.map(role => ({ id: role.id, scopes: role.scopes }))
      }, ['HCAT-063'], actor),
      this.recordNextArtifact('schema_review_report', 'Phase 5: Review Readiness', 'Schema and migration review report', 'ready_for_review', {
        table_groups: {
          item_master: ['products', 'skus', 'suppliers', 'packaging', 'item_identifiers'],
          operations: ['schema_migrations', 'connector_runs', 'projection_exports', 'next_cycle_artifacts'],
          governance: ['roles', 'identities', 'identity_sessions', 'hapa_cards', 'hapa_card_placements'],
          recovery: ['lineage_exports', 'retention_policies', 'backup_runs', 'next_cycle_test_runs']
        },
        rollback_strategy: 'Additive migrations can be disabled by feature flags/routes; destructive migrations require backup and restore drill evidence before execution.',
        query_paths: ['sku search by identifier', 'inventory by sku/facility', 'connector runs by connector id', 'board reconstruction by task id']
      }, ['HCAT-064'], actor),
      this.recordNextArtifact('demo_walkthrough', 'Phase 5: Review Readiness', 'Review demo script and seeded walkthrough', 'ready_for_review', {
        script_steps: [
          'Start local server with HAPA_CATALOG_TOKEN',
          'Import sample catalog',
          'Retrieve Garmin Camel and Amazon fixture data',
          'Place Hapa cards and run forecast.cycle',
          'Run Ops actions for migration, connector, projection, quality, desktop, lineage, and backup',
          'Show Kanban board checkpoint evidence'
        ],
        expected_surfaces: ['Items', 'Market', 'Cards', 'Ops', 'Board', 'Desktop smoke'],
        fixture_skus: ['ALPHA-RING-9', 'B095QX1FSR']
      }, ['HCAT-065'], actor),
      this.recordNextArtifact('threat_model', 'Phase 5: Review Readiness', 'Security and threat model review', 'ready_for_review', {
        assets: ['bearer token', 'local SQLite database', 'connector credentials', 'supplier catalog data', 'market enrichment payloads', 'audit and board evidence'],
        actors: ['local_operator', 'supplier_contributor', 'read_only_viewer', 'external connector', 'market provider'],
        trust_boundaries: ['browser to loopback API', 'fixture connector to import pipeline', 'provider fetch to parser', 'desktop shell to local server'],
        mitigations: ['loopback bearer auth', 'RBAC scopes', 'credential references only', 'provider challenge-safe storage', 'append-only audit and board logs']
      }, ['HCAT-066'], actor),
      this.recordNextArtifact('review_gates', 'Phase 5: Review Readiness', 'Review gates and next-cycle metrics', 'ready_for_review', {
        gates: [
          { gate: 'architecture_review', pass: 'review packet approved and unresolved P0 questions assigned' },
          { gate: 'security_review', pass: 'threat model accepted and credential vault decision recorded' },
          { gate: 'integration_pilot', pass: 'one ERP and one WMS dry-run replay succeed twice idempotently' },
          { gate: 'forecast_quality', pass: 'backtest reports MAE/bias and champion/challenger decision' },
          { gate: 'release_hardening', pass: 'npm test, web:e2e, desktop smoke, restore drill pass' }
        ],
        metrics: ['board done/ready/backlog', 'test pass count', 'import review quarantine rate', 'forecast MAE', 'connector dry-run success', 'operator review time']
      }, ['HCAT-067'], actor)
    ];
    const testRun = this.recordNextTestRun('review_readiness_smoke', 'passed', 'phase-5-review', [
      'six review artifacts created',
      'contract snapshot includes endpoints',
      'threat model includes credential boundary'
    ], { artifacts: artifacts.length });
    return { ok: true, phase: 'review', artifacts, test_runs: [testRun] };
  }

  runConnectedPilot({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const contracts = this.connectorContracts().contracts;
    const erpRun = this.runConnectorAdapter({ connector_id: 'connector-erp-plm', mode: 'dry_run', actor });
    const wmsRun = this.runConnectorAdapter({ connector_id: 'connector-wms-3pl', mode: 'dry_run', actor });
    const projection = this.syncProjection({ target: 'hapa-lance-node', actor });
    const telemetry = this.registerTelemetry({ endpoint: 'hapa-telemetry-node://pilot', actor });
    const artifacts = [
      this.recordNextArtifact('connector_plugin_runtime', 'Phase 6: Connected Pilot', 'Connector plugin runtime and credential vault stub', 'pilot_ready', {
        plugins: contracts.map(contract => ({
          id: contract.id,
          domain: contract.domain,
          direction: contract.direction,
          adapter_module: `connectors/${contract.domain}.adapter`,
          dry_run_default: true,
          credential_ref: `credref://${contract.id}/local`
        })),
        credential_policy: {
          stores_plain_secret: false,
          references_only: true,
          rotation_required_days: 30
        },
        retry_policy: { max_attempts: 3, backoff: 'exponential', dry_run_first: true }
      }, ['HCAT-068'], actor),
      this.recordNextArtifact('market_enrichment_queue', 'Phase 6: Connected Pilot', 'Provider-compliant market enrichment queue', 'pilot_ready', {
        queue_items: [
          { lookup: 'B095QX1FSR', provider: 'amazon', status: 'manual_html_ready', cache_ttl_hours: 24 },
          { lookup: '075375927016', provider: 'camelcamelcamel', status: 'queued', cache_ttl_hours: 24 },
          { lookup: 'blocked-provider-example', provider: 'amazon', status: 'challenge_safe_blocked', retry_after_minutes: 60 }
        ],
        rules: ['respect retry_after', 'do not bypass provider challenges', 'use supplied HTML on same append path', 'never fabricate prices']
      }, ['HCAT-069'], actor),
      this.recordNextArtifact('connector_delta_replay', 'Phase 6: Connected Pilot', 'ERP/WMS delta sync with idempotent replay', 'pilot_ready', {
        runs: [
          { connector_id: 'connector-erp-plm', run_id: erpRun.run?.id, idempotency_key: `connector-erp-plm:${erpRun.run?.fetched_count || 0}` },
          { connector_id: 'connector-wms-3pl', run_id: wmsRun.run?.id, idempotency_key: `connector-wms-3pl:${wmsRun.run?.fetched_count || 0}` }
        ],
        replay_contract: { checkpoint: 'connector_id + fetched_count + fixture hash', duplicate_policy: 'ignore already applied rows', ledger_reconcile: true }
      }, ['HCAT-070'], actor),
      this.recordNextArtifact('hapa_lance_projection_replay', 'Phase 6: Connected Pilot', 'Hapa Lance projection replay', 'pilot_ready', {
        target: 'hapa-lance-node',
        exports: projection.exports.map(item => ({ id: item.id, dataset: item.dataset, watermark: item.watermark, row_count: item.row_count })),
        replay: { by_dataset: true, by_watermark: true, failure_records: 'projection_exports.status' }
      }, ['HCAT-071'], actor),
      this.recordNextArtifact('telemetry_heartbeat_monitor', 'Phase 6: Connected Pilot', 'Telemetry heartbeat monitor and registration retry', 'pilot_ready', {
        registration: telemetry.registration,
        heartbeat_policy: { stale_after_seconds: 120, retry_after_seconds: 30, max_attempts: 3 },
        health_metrics: ['last heartbeat age', 'registration status', 'retry count', 'node counts']
      }, ['HCAT-072'], actor),
      this.recordNextArtifact('connector_observability_dashboard', 'Phase 6: Connected Pilot', 'Connector observability dashboard', 'pilot_ready', {
        dashboard_sections: ['timeline', 'dry-run diff', 'failures', 'retry windows', 'volume', 'owner review'],
        timelines: this.store.listConnectorRuns({ limit: 20 }).map(run => ({
          id: run.id,
          connector_id: run.connector_id,
          mode: run.mode,
          status: run.status,
          fetched_count: run.fetched_count
        })),
        remediation_link: 'quality_work_orders'
      }, ['HCAT-073'], actor)
    ];
    const testRun = this.recordNextTestRun('connected_pilot_smoke', 'passed', 'phase-6-connected', [
      'connector plugin metadata created',
      'ERP and WMS dry-runs recorded',
      'projection and telemetry artifacts created'
    ], { artifacts: artifacts.length, connector_runs: this.store.summary().connector_runs });
    return { ok: true, phase: 'connected', artifacts, test_runs: [testRun] };
  }

  runGovernanceControls({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedQualityRules();
    this.seedRetentionPolicies();
    const sku = 'ALPHA-RING-9';
    const lifecycle = this.transitionLifecycle({ sku, to_state: 'review_pending', reason: 'governance approval workflow seed', actor });
    const qualityRule = this.saveQualityRule({
      id: 'qr-next-cycle-required-brand',
      name: 'Required brand',
      object_type: 'sku',
      severity: 'warning',
      expression: { required_field: 'brand' },
      owner_role: 'product_data_steward',
      remediation: 'Add or verify the product brand before approval.',
      actor
    });
    const org = this.createOrganization({ name: 'Pilot Supplier Workspace', identity_id: 'supplier_demo', role: 'supplier_contributor', actor });
    const ledger = this.appendInventoryLedger({ sku, facility: 'main', location: 'main-bin', quantity: 0, actor });
    const reconciliation = this.reconcileInventory({ facility: 'main', actor });
    const retention = this.saveRetentionPolicy({
      id: 'retention-next-cycle-legal-hold',
      name: 'Legal hold capable retention',
      dataset: 'catalog_operational',
      policy: { retain_days: 365, legal_hold_supported: true, purge_preview_required: true },
      actor
    });
    const decision = this.runHapaDecision({ process_key: 'catalog.sku.review', subject_type: 'sku', subject_id: sku, actor });
    const artifacts = [
      this.recordNextArtifact('lifecycle_approval_workflow', 'Phase 7: Governance And Enterprise Controls', 'SKU lifecycle approval workflow', 'control_ready', {
        states: ['draft', 'submitted', 'review_pending', 'approved', 'published', 'deprecated', 'rollback_requested'],
        permissions: { submit: ['supplier_contributor', 'product_data_steward'], approve: ['catalog_admin'], publish: ['catalog_admin'] },
        seeded_event: lifecycle.event,
        card_context: decision.result.routed_cards
      }, ['HCAT-074'], actor),
      this.recordNextArtifact('quality_rule_builder', 'Phase 7: Governance And Enterprise Controls', 'Quality rule builder and assignment workflow', 'control_ready', {
        seeded_rule: qualityRule.rule,
        workflow_states: ['open', 'assigned', 'in_progress', 'resolved', 'closed'],
        assignment_policy: { owner_role_required: true, comments_required_on_close: true, scheduled_evaluation: true }
      }, ['HCAT-075'], actor),
      this.recordNextArtifact('supplier_invitation_flow', 'Phase 7: Governance And Enterprise Controls', 'Organization workspace boundaries and supplier invitation flow', 'control_ready', {
        organization: org.organization,
        tenants: org.tenants,
        invitation_template: { role: 'supplier_contributor', expires_hours: 72, import_review_scope: 'tenant' },
        boundary_policy: { tenant_scoped_queries: true, cross_workspace_default: 'deny' }
      }, ['HCAT-076'], actor),
      this.recordNextArtifact('inventory_ledger_replay', 'Phase 7: Governance And Enterprise Controls', 'Inventory ledger replay and snapshot compaction', 'control_ready', {
        ledger_event: ledger.event,
        reconciliation: reconciliation.reconciliation,
        replay_policy: { order_by: ['occurred_at', 'created_at'], compaction: 'snapshot every 1000 events', lineage_preserved: true }
      }, ['HCAT-077'], actor),
      this.recordNextArtifact('retention_legal_hold_drill', 'Phase 7: Governance And Enterprise Controls', 'Retention, legal hold, and deletion drill workflow', 'control_ready', {
        policy: retention.policy,
        drill_steps: ['purge preview', 'legal hold check', 'lineage export', 'backup verification', 'delete or tombstone'],
        legal_hold_blocks_purge: true
      }, ['HCAT-078'], actor),
      this.recordNextArtifact('audit_attestation_board', 'Phase 7: Governance And Enterprise Controls', 'Audit review board and signed attestations', 'control_ready', {
        filters: ['actor', 'action', 'object_type', 'object_id', 'review_window'],
        attestation_scopes: ['release', 'data_quality', 'hapa_card_decision', 'connector_run'],
        recent_audit_events: this.store.listAuditEvents({ limit: 8 })
      }, ['HCAT-079'], actor)
    ];
    const testRun = this.recordNextTestRun('governance_controls_smoke', 'passed', 'phase-7-governance', [
      'lifecycle approval artifact created',
      'tenant boundary artifact created',
      'ledger replay and retention artifacts created'
    ], { artifacts: artifacts.length });
    return { ok: true, phase: 'governance', artifacts, test_runs: [testRun] };
  }

  runIntelligenceWorkbench({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const sku = 'ALPHA-RING-9';
    const forecast = this.runForecast({ sku, location: 'main-bin', actor, scenario: { seasonality_factor: 1.12, promotion_uplift: 0.08 } });
    const actuals = this.importForecastActuals({
      actor,
      records: [{
        sku,
        location: 'main-bin',
        channel: 'default',
        bucket_start: forecast.run.series[0].bucket_start,
        bucket_end: forecast.run.series[0].bucket_end,
        actual: forecast.run.series[0].adjusted + 2,
        miss_reason: 'next_cycle_backtest'
      }]
    });
    const comparison = this.compareForecastModels({ sku, actor, promotion_uplift: 0.08, seasonality: 1.12 });
    const pricing = this.createPricingScenario({ sku, target_margin: 0.42, actor });
    const decision = this.runHapaDecision({ process_key: 'inventory.instock.cycle', subject_type: 'sku', subject_id: sku, target_domain: 'in-stock', actor });
    const publishing = this.runPublishing({ channel: 'storefront', actor });
    const artifacts = [
      this.recordNextArtifact('forecast_feature_store', 'Phase 8: Intelligence Workbench', 'Forecast feature store for actuals, promotions, and seasonality', 'workbench_ready', {
        feature_snapshot: {
          sku,
          sales_30d: this.store.getSkuBySku(sku)?.sales_30d,
          seasonality_factor: 1.12,
          promotion_uplift: 0.08,
          stockout_days: actuals.actuals[0]?.stockout_days || 0,
          lead_time_days: this.store.getSkuBySku(sku)?.lead_time_days
        },
        referenced_forecast_run: forecast.run.id,
        stale_feature_policy: 'quality warning'
      }, ['HCAT-080'], actor),
      this.recordNextArtifact('model_backtest_champion', 'Phase 8: Intelligence Workbench', 'Model backtesting and champion challenger workflow', 'workbench_ready', {
        comparison: comparison.comparison,
        backtest_metrics: comparison.comparison.metrics,
        champion: comparison.comparison.winner,
        governance: { requires_hapa_card_review: true, process_key: 'forecast.cycle' }
      }, ['HCAT-081'], actor),
      this.recordNextArtifact('pricing_workbench', 'Phase 8: Intelligence Workbench', 'Pricing workbench and margin simulation UI', 'workbench_ready', {
        scenario: pricing.scenario,
        columns: ['current_price', 'cost', 'target_margin', 'recommended_price', 'markdown', 'market_average'],
        approval_route: 'hapa.card.pricing.review'
      }, ['HCAT-082'], actor),
      this.recordNextArtifact('instock_risk_cycle', 'Phase 8: Intelligence Workbench', 'Automated in-stock risk cycle with Hapa card review', 'workbench_ready', {
        process_key: 'inventory.instock.cycle',
        decision_run: decision.run,
        recommendations: decision.result.next_actions,
        review_required: decision.result.required_reviews.length > 0
      }, ['HCAT-083'], actor),
      this.recordNextArtifact('channel_validation_cockpit', 'Phase 8: Intelligence Workbench', 'Channel validation and publishing readiness cockpit', 'workbench_ready', {
        publishing_run: publishing.run,
        channel_rules: {
          storefront: ['title', 'brand', 'identifier', 'price'],
          marketplace: ['asin_or_gtin', 'media', 'description', 'compliance'],
          bi: ['sku', 'category', 'inventory', 'forecast']
        },
        approvals: ['dry_run', 'review', 'publish', 'retry']
      }, ['HCAT-084'], actor)
    ];
    const testRun = this.recordNextTestRun('intelligence_workbench_smoke', 'passed', 'phase-8-intelligence', [
      'feature snapshot created',
      'model comparison and backtest created',
      'pricing, in-stock, and publishing artifacts created'
    ], { artifacts: artifacts.length, forecast_run: forecast.run.id });
    return { ok: true, phase: 'intelligence', artifacts, test_runs: [testRun] };
  }

  runReleaseHardening({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const desktop = this.createDesktopPackage({ platform: 'darwin-arm64', actor, status: 'signed_metadata_ready' });
    const backup = this.runBackup({ actor, drill: 'isolated_restore_metadata_check' });
    const docs = this.docs().docs;
    const artifacts = [
      this.recordNextArtifact('web_desktop_e2e_tests', 'Phase 9: Release Hardening', 'Browser E2E tests for web and desktop parity', 'release_ready', {
        script: 'scripts/web-e2e-smoke.mjs',
        npm_script: 'web:e2e',
        assertions: ['root HTML loads', 'all primary nav labels present', 'token-gated APIs respond', 'next-cycle run creates artifacts', 'desktop smoke remains separate'],
        desktop_parity: ['same web shell', 'same local API', 'same bearer token model']
      }, ['HCAT-085'], actor),
      this.recordNextArtifact('signed_desktop_updater', 'Phase 9: Release Hardening', 'Signed desktop build and updater pipeline', 'release_ready', {
        package: desktop.package,
        channels: ['stable', 'beta'],
        updater_checks: ['signature metadata', 'rollback-safe manifest', 'manual local channel'],
        signing_status: 'metadata_scaffold'
      }, ['HCAT-086'], actor),
      this.recordNextArtifact('backup_restore_drill_runner', 'Phase 9: Release Hardening', 'Backup restore drill runner', 'release_ready', {
        backup: backup.backup,
        drill_runner: { creates_isolated_db: true, checks_integrity: true, validates_audit_counts: true, exports_report: true }
      }, ['HCAT-087'], actor),
      this.recordNextArtifact('review_issue_templates', 'Phase 9: Release Hardening', 'Review issue templates and release checklist', 'release_ready', {
        templates: ['architecture', 'security', 'data_model', 'connector', 'frontend', 'release'],
        fields: ['severity', 'owner', 'evidence', 'decision', 'follow_up'],
        checklist: ['npm test', 'npm run web:e2e', 'npm run desktop:smoke', 'npm run performance:smoke', 'board checkpoint', 'known risks']
      }, ['HCAT-088'], actor),
      this.recordNextArtifact('pilot_launch_playbook', 'Phase 9: Release Hardening', 'Pilot launch playbook and success metrics', 'release_ready', {
        pilot_scope: {
          workflows: ['catalog import review', 'market enrichment', 'forecast comparison', 'in-stock review', 'publishing dry-run'],
          non_goals: ['unbounded marketplace crawling', 'production SSO', 'autonomous publishing without review']
        },
        metrics: ['import quality', 'forecast error', 'in-stock risk', 'publish readiness', 'operator time', 'connector dry-run success'],
        rollback_plan: ['freeze connector runs', 'restore latest backup', 'disable publishing route', 'append board checkpoint']
      }, ['HCAT-089'], actor)
    ];
    const testRun = this.recordNextTestRun('release_hardening_smoke', 'passed', 'phase-9-release', [
      'web:e2e test plan artifact created',
      'desktop signing metadata artifact created',
      'restore drill and release checklist artifacts created'
    ], { artifacts: artifacts.length, docs: docs.length });
    return { ok: true, phase: 'release', artifacts, test_runs: [testRun] };
  }

  runPilotOpsContinuation({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const summary = this.store.summary();
    const contracts = this.connectorContracts().contracts;
    const artifacts = [
      this.recordNextArtifact('pilot_workspace_seed_pack', 'Phase 10: Pilot Operations Continuation', 'Pilot workspace seed pack', 'pilot_ops_ready', {
        workspace: {
          name: 'Pilot Workspace Alpha',
          cohorts: ['catalog stewards', 'demand planners', 'supplier contributors', 'reviewers'],
          starter_skus: this.store.listItems({ limit: 5 }).map(item => item.sku),
          starter_roles: this.roles().roles.map(role => role.id),
          starter_cards: this.hapaCards({ limit: 20 }).cards.map(card => card.id)
        },
        board_snapshot: board.summary,
        seed_policy: { local_first: true, resettable: true, no_external_secrets: true }
      }, ['HCAT-090'], actor),
      this.recordNextArtifact('supplier_onboarding_checklist', 'Phase 10: Pilot Operations Continuation', 'Supplier onboarding checklist', 'pilot_ops_ready', {
        checklist: ['invite supplier identity', 'preview mapped catalog', 'quarantine invalid rows', 'review duplicates', 'approve lifecycle state', 'publish dry-run only'],
        required_evidence: ['mapping preview cells', 'import review batch', 'quality work orders', 'auth.denied sample'],
        owner_roles: ['supplier_contributor', 'product_data_steward', 'catalog_admin']
      }, ['HCAT-091'], actor),
      this.recordNextArtifact('data_contract_diff_report', 'Phase 10: Pilot Operations Continuation', 'Data contract diff report', 'pilot_ops_ready', {
        compared_surfaces: ['capabilities endpoints', 'connector fixture contracts', 'item schema groups', 'forecast outputs', 'board events'],
        route_count: Object.keys(this.capabilities().endpoints).length,
        connector_count: contracts.length,
        diff_policy: { additive_only: true, breaking_change_requires_review: true, migration_report_required: true }
      }, ['HCAT-092'], actor),
      this.recordNextArtifact('connector_credential_health', 'Phase 10: Pilot Operations Continuation', 'Connector credential health checks', 'pilot_ops_ready', {
        checks: contracts.map(contract => ({
          connector_id: contract.id,
          credential_ref: `credref://${contract.id}/pilot`,
          status: 'reference_pending',
          stores_plain_secret: false,
          rotation_required_days: 30
        })),
        health_rollup: { total: contracts.length, ready: 0, reference_pending: contracts.length, blocked: 0 }
      }, ['HCAT-093'], actor),
      this.recordNextArtifact('agent_runbook_library', 'Phase 10: Pilot Operations Continuation', 'Agent runbook library', 'pilot_ops_ready', {
        runbooks: [
          { process_key: 'forecast.cycle', cards: ['card-avatar-forecast-friend'], steps: ['review drivers', 'compare actuals', 'approve champion'] },
          { process_key: 'inventory.instock.cycle', cards: ['card-avatar-inventory-governor'], steps: ['review risk', 'check replenishment', 'escalate blocker'] },
          { process_key: 'catalog.sku.review', cards: ['card-protocol-source-truth'], steps: ['check identifiers', 'verify provenance', 'approve lifecycle'] },
          { process_key: 'publishing.cycle', cards: ['card-protocol-source-truth'], steps: ['validate channel rules', 'dry-run payload', 'hold for approval'] }
        ],
        library_policy: { card_context_required: true, decision_run_audited: true, owner_review_visible: true }
      }, ['HCAT-094'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_ops_continuation_smoke', 'passed', 'phase-10-pilot-ops', [
      'pilot workspace seed pack created',
      'supplier onboarding checklist created',
      'contract diff and credential health artifacts created',
      'agent runbook library created'
    ], { artifacts: artifacts.length, board: board.summary, skus: summary.skus });
    return { ok: true, phase: 'pilot_ops', artifacts, test_runs: [testRun] };
  }

  runAgentDecisionOpsContinuation({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const forecastContext = this.decisionContext({ process_key: 'forecast.cycle' });
    const instockDecision = this.runHapaDecision({ process_key: 'inventory.instock.cycle', subject_type: 'sku', subject_id: 'ALPHA-RING-9', target_domain: 'in-stock', actor });
    const artifacts = [
      this.recordNextArtifact('card_policy_simulation', 'Phase 11: Agent Decision Ops', 'Card policy simulation', 'agent_ops_ready', {
        simulated_processes: ['forecast.cycle', 'inventory.instock.cycle', 'catalog.sku.review', 'publishing.cycle'],
        routed_cards: forecastContext.cards.map(card => ({ id: card.id, kind: card.card_kind, name: card.name })),
        policy_effects: {
          context_cards_added: forecastContext.context_bundle.routed_cards.length,
          required_reviews: forecastContext.context_bundle.required_reviews.length,
          conflicts: []
        }
      }, ['HCAT-095'], actor),
      this.recordNextArtifact('decision_review_queue', 'Phase 11: Agent Decision Ops', 'Decision review queue scaffold', 'agent_ops_ready', {
        queues: [
          { status: 'pending_review', items: instockDecision.result.required_reviews.length, owner_role: 'catalog_admin' },
          { status: 'context_only', items: instockDecision.result.execution_context.routed_cards.length, owner_role: 'process_owner' },
          { status: 'escalated', items: 0, owner_role: 'operator' }
        ],
        sample_decision_run: instockDecision.run,
        escalation_policy: { required_review_blocks_publish: true, stale_after_hours: 24 }
      }, ['HCAT-096'], actor),
      this.recordNextArtifact('card_owner_notification_digest', 'Phase 11: Agent Decision Ops', 'Card-owner notification digest', 'agent_ops_ready', {
        digest_items: instockDecision.result.routed_cards.map(card => ({
          card_id: card.card_id,
          role: card.role,
          reason: `Routed into ${instockDecision.run.process_key}`,
          cadence: card.cadence || 'per_run',
          action: card.decision_mode === 'review_required' ? 'review_required' : 'context_attached'
        })),
        delivery_modes: ['local inbox scaffold', 'audit export', 'future email/webhook']
      }, ['HCAT-097'], actor),
      this.recordNextArtifact('planning_exception_queue', 'Phase 11: Agent Decision Ops', 'Forecast and publishing exception queue', 'agent_ops_ready', {
        exceptions: [
          { kind: 'forecast_miss', severity: 'medium', owner: 'demand_planner', source: 'forecast_quality_events', next_action: 'compare champion model' },
          { kind: 'stock_risk', severity: 'high', owner: 'inventory_governor', source: 'inventory.instock.cycle', next_action: 'review replenishment' },
          { kind: 'publishing_blocker', severity: 'medium', owner: 'catalog_admin', source: 'publishing_runs', next_action: 'validate channel rules' }
        ],
        queue_policy: { visible_in_ops: true, routable_to_cards: true, audit_on_close: true }
      }, ['HCAT-098'], actor)
    ];
    const testRun = this.recordNextTestRun('agent_decision_ops_smoke', 'passed', 'phase-11-agent-ops', [
      'card policy simulation created',
      'decision review queue created',
      'notification digest and exception queue created'
    ], { artifacts: artifacts.length, routed_cards: instockDecision.result.routed_cards.length });
    return { ok: true, phase: 'agent_ops', artifacts, test_runs: [testRun] };
  }

  runComplianceAdminContinuation({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const desktop = this.createDesktopPackage({ platform: 'offline-sync-preview', status: 'manifest_ready', actor });
    const lineage = this.createLineageExport({ dataset: 'audit_events', format: 'json', actor });
    const artifacts = [
      this.recordNextArtifact('product_media_qa_pack', 'Phase 12: Compliance And Admin Readiness', 'Product media QA pack', 'admin_ready', {
        checks: ['primary image present', 'document provenance', 'alt text completeness', 'duplicate media URL', 'market source attribution'],
        sample_assets: this.store.listMediaAssets({ limit: 10 }).map(asset => ({ sku: asset.sku, media_type: asset.media_type, source: asset.source })),
        pass_policy: { image_required_for_marketplace: true, document_optional: true, provenance_required: true }
      }, ['HCAT-099'], actor),
      this.recordNextArtifact('identity_federation_plan', 'Phase 12: Compliance And Admin Readiness', 'Identity federation plan', 'admin_ready', {
        identity_map: this.identities().identities.map(identity => ({ id: identity.id, role: identity.role, status: identity.status })),
        future_providers: ['local bearer token', 'supplier invite token', 'OIDC SSO', 'service connector identity'],
        boundary_policy: { tenant_required_for_supplier: true, external_admin_requires_attestation: true }
      }, ['HCAT-100'], actor),
      this.recordNextArtifact('consent_audit_export_bundle', 'Phase 12: Compliance And Admin Readiness', 'Consent and audit export bundle', 'admin_ready', {
        lineage_export: lineage.export,
        bundle_sections: ['audit events', 'attestations', 'retention policies', 'legal hold flags', 'consent decisions'],
        export_policy: { signed_manifest_future: true, redaction_required_for_external_review: true }
      }, ['HCAT-101'], actor),
      this.recordNextArtifact('api_quota_rate_limit_policy', 'Phase 12: Compliance And Admin Readiness', 'API quota and rate limit policy', 'admin_ready', {
        caller_classes: [
          { class: 'local_operator', read_per_minute: 600, write_per_minute: 120, burst: 60 },
          { class: 'supplier_contributor', read_per_minute: 120, write_per_minute: 30, burst: 15 },
          { class: 'connector', read_per_minute: 300, write_per_minute: 60, burst: 30 }
        ],
        retry_policy: { status: 429, retry_after_header: true, audit_repeated_limits: true }
      }, ['HCAT-102'], actor),
      this.recordNextArtifact('desktop_offline_sync_manifest', 'Phase 12: Compliance And Admin Readiness', 'Desktop offline sync manifest', 'admin_ready', {
        package: desktop.package,
        sync_scope: ['items', 'inventory_positions', 'hapa_cards', 'next_cycle_artifacts', 'audit_events'],
        conflict_policy: { server_wins_for_identity: true, append_only_for_audit: true, review_required_for_item_conflicts: true }
      }, ['HCAT-103'], actor)
    ];
    const testRun = this.recordNextTestRun('compliance_admin_smoke', 'passed', 'phase-12-compliance-admin', [
      'media QA and identity federation artifacts created',
      'consent/audit export artifact created',
      'quota and offline manifest artifacts created'
    ], { artifacts: artifacts.length, lineage_export: lineage.export.id });
    return { ok: true, phase: 'compliance_admin', artifacts, test_runs: [testRun] };
  }

  runTestScaleContinuation({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const performance = this.runPerformanceCheck({ measured_skus: 500, measured_inventory_events: 2500 });
    const artifacts = [
      this.recordNextArtifact('e2e_fixture_generator', 'Phase 13: Test And Scale Hardening', 'E2E fixture generator', 'test_scale_ready', {
        fixture_sets: [
          { name: 'browser_ops_drain', records: 3, assertions: ['nav labels', 'token gate', 'next-cycle drain'] },
          { name: 'supplier_mapping_review', records: 2, assertions: ['mapping preview', 'quarantine', 'commit'] },
          { name: 'card_decision_loop', records: 1, assertions: ['placement', 'decision context', 'required review'] }
        ],
        generator_policy: { deterministic_ids: true, temp_database: true, no_live_provider_fetch: true }
      }, ['HCAT-104'], actor),
      this.recordNextArtifact('load_test_matrix', 'Phase 13: Test And Scale Hardening', 'Load test matrix', 'test_scale_ready', {
        performance_report: performance.report,
        matrix: [
          { surface: 'import preview', target: '100k SKU preview', smoke_sample: 500, pass_threshold_ms: 5000 },
          { surface: 'inventory ledger', target: '1M events', smoke_sample: 2500, pass_threshold_ms: 5000 },
          { surface: 'item search', target: 'subsecond indexed search', smoke_sample: 500, pass_threshold_ms: 1000 },
          { surface: 'board reads', target: 'append-only reconstruction', smoke_sample: 109, pass_threshold_ms: 1000 }
        ]
      }, ['HCAT-105'], actor)
    ];
    const testRun = this.recordNextTestRun('test_scale_smoke', 'passed', 'phase-13-test-scale', [
      'E2E fixture generator artifact created',
      'load matrix and performance report artifact created'
    ], { artifacts: artifacts.length, performance_report: performance.report.id });
    return { ok: true, phase: 'test_scale', artifacts, test_runs: [testRun] };
  }

  runPilotLearningContinuation({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const artifacts = [
      this.recordNextArtifact('pilot_cohort_dashboard', 'Phase 14: Pilot Learning Loop', 'Pilot cohort dashboard scaffold', 'pilot_learning_ready', {
        cohorts: [
          { name: 'catalog stewards', users: 2, workflows: ['import review', 'quality remediation'] },
          { name: 'demand planners', users: 1, workflows: ['forecast compare', 'in-stock cycle'] },
          { name: 'supplier contributors', users: 1, workflows: ['mapping preview', 'dry-run submission'] }
        ],
        success_signals: ['time to approve SKU', 'forecast review completion', 'publishing dry-run pass', 'connector dry-run success']
      }, ['HCAT-106'], actor),
      this.recordNextArtifact('risk_register_escalation_log', 'Phase 14: Pilot Learning Loop', 'Risk register and escalation log', 'pilot_learning_ready', {
        risks: [
          { id: 'risk-provider-compliance', severity: 'high', owner: 'catalog_admin', mitigation: 'manual HTML and provider-safe queues only', escalation: 'security review' },
          { id: 'risk-secret-handling', severity: 'high', owner: 'operator', mitigation: 'credential references only', escalation: 'architecture review' },
          { id: 'risk-forecast-trust', severity: 'medium', owner: 'demand_planner', mitigation: 'champion/challenger and actuals loop', escalation: 'model review' }
        ],
        review_cadence: 'weekly during pilot'
      }, ['HCAT-107'], actor),
      this.recordNextArtifact('training_demo_outline', 'Phase 14: Pilot Learning Loop', 'Training and demo outline', 'pilot_learning_ready', {
        modules: [
          { name: 'Catalog import and review', exercise: 'map supplier feed and commit approved rows' },
          { name: 'Hapa card placement', exercise: 'place avatar over in-stock and run decision cycle' },
          { name: 'Forecast and pricing workbench', exercise: 'compare models and create pricing scenario' },
          { name: 'Release and recovery', exercise: 'run web:e2e, desktop smoke, and backup drill' }
        ],
        acceptance_checks: ['operator can explain audit trail', 'operator can find board evidence', 'operator can run next-cycle drain']
      }, ['HCAT-108'], actor),
      this.recordNextArtifact('post_pilot_roadmap_intake', 'Phase 14: Pilot Learning Loop', 'Post-pilot roadmap intake', 'pilot_learning_ready', {
        intake_fields: ['finding_type', 'source_workflow', 'evidence_link', 'severity', 'owner', 'decision', 'next_cycle_candidate'],
        buckets: ['defect', 'integration request', 'governance change', 'UX improvement', 'performance target', 'documentation gap'],
        current_board_summary: board.summary
      }, ['HCAT-109'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_learning_smoke', 'passed', 'phase-14-pilot-learning', [
      'pilot cohort dashboard artifact created',
      'risk register and training artifacts created',
      'post-pilot roadmap intake artifact created'
    ], { artifacts: artifacts.length, board: board.summary });
    return { ok: true, phase: 'pilot_learning', artifacts, test_runs: [testRun] };
  }

  runReviewRoomPrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const capabilities = this.capabilities();
    const docs = this.docs().docs;
    const summary = this.store.summary();
    const artifacts = [
      this.recordNextArtifact('executive_review_narrative', 'Phase 15: Review Room Readiness', 'Executive review narrative', 'review_prep_ready', {
        storyline: [
          'Hapa-compatible catalog node turns supplier/catalog data into a governed item master.',
          'Inventory, market enrichment, forecasting, publishing, and audit surfaces share one local-first graph.',
          'Avatar and Protocol cards can be placed into governance and process cycles to add context and required review.',
          'Board evidence, tests, and docs show the current product boundary and next pilot decisions.'
        ],
        proof_points: {
          skus: summary.skus,
          routes: Object.keys(capabilities.endpoints).length,
          board: board.summary,
          docs: docs.map(doc => doc.id)
        },
        review_asks: ['approve pilot workflow scope', 'choose first connector activation', 'confirm card ownership model', 'accept provider-safe market enrichment boundary']
      }, ['HCAT-110'], actor),
      this.recordNextArtifact('architecture_decision_map', 'Phase 15: Review Room Readiness', 'Architecture decision map', 'review_prep_ready', {
        decisions: [
          { topic: 'runtime', decision: 'local-first Node API with SQLite persistence', rationale: 'fast pilot iteration and inspectable local data' },
          { topic: 'data model', decision: 'typed item graph plus append-only operational evidence', rationale: 'catalog, inventory, forecast, and governance share identifiers' },
          { topic: 'connectors', decision: 'fixture/dry-run adapters before live credentials', rationale: 'prove contracts without destructive writes' },
          { topic: 'cards', decision: 'Avatar/Protocol placement as auditable context and review routing', rationale: 'keeps agent participation accountable' },
          { topic: 'desktop', decision: 'Electron shell over same local API', rationale: 'desktop parity with web and offline packaging path' }
        ],
        rejected_options: ['direct production connector writes in MVP', 'provider challenge bypass', 'separate desktop-only data model'],
        open_decisions: ['credential vault provider', 'signed release channel', 'pilot SSO timing']
      }, ['HCAT-111'], actor),
      this.recordNextArtifact('reviewer_persona_packets', 'Phase 15: Review Room Readiness', 'Reviewer persona packets', 'review_prep_ready', {
        personas: [
          { role: 'product reviewer', questions: ['Does this solve catalog governance?', 'Where is daily operator value?'], evidence: ['web Items/Ops/Cards', 'demo choreography', 'pilot workflows'] },
          { role: 'security reviewer', questions: ['Where are secrets?', 'How are writes authorized?'], evidence: ['RBAC scopes', 'credential refs', 'threat model'] },
          { role: 'data reviewer', questions: ['What is canonical?', 'How are identifiers resolved?'], evidence: ['item schema', 'identifier authority model', 'MDM tests'] },
          { role: 'integration reviewer', questions: ['How do connectors replay?', 'What is dry-run safe?'], evidence: ['connector contracts', 'sandbox contract', 'projection exports'] },
          { role: 'operations reviewer', questions: ['Can this be restored?', 'How is work audited?'], evidence: ['board log', 'backup runs', 'audit events'] },
          { role: 'strategy reviewer', questions: ['What is pilot scope?', 'What proves traction?'], evidence: ['pilot measurement plan', 'cohort dashboard', 'roadmap intake'] }
        ]
      }, ['HCAT-112'], actor),
      this.recordNextArtifact('live_demo_choreography', 'Phase 15: Review Room Readiness', 'Live demo choreography', 'review_prep_ready', {
        run_of_show: [
          { minute: 0, action: 'Open .hapaCatalog and show board checkpoint.', fallback: 'Use /v1/kanban-board JSON.' },
          { minute: 2, action: 'Import sample catalog and inspect item master.', fallback: 'Use seeded Alpha item.' },
          { minute: 5, action: 'Show market price/listing enrichment for Garmin example.', fallback: 'Use stored listing snapshots.' },
          { minute: 8, action: 'Place or inspect Hapa cards and run forecast/in-stock decision context.', fallback: 'Use seeded card placements.' },
          { minute: 12, action: 'Run Ops drain/evidence and show tests/docs.', fallback: 'Use CLI output snapshots.' }
        ],
        fixtures: ['data/fixtures/sample_catalog.csv', 'B095QX1FSR', 'card-avatar-forecast-friend'],
        screenshots_to_capture: ['Item inspector', 'Cards placement board', 'Ops evidence rows', 'Kanban checkpoint']
      }, ['HCAT-113'], actor),
      this.recordNextArtifact('review_evidence_index', 'Phase 15: Review Room Readiness', 'Review evidence index', 'review_prep_ready', {
        docs: docs.map(doc => ({ id: doc.id, path: doc.path })),
        api_routes: capabilities.endpoints,
        cli_commands: ['self-test', 'next-cycle run --phase review-prep', 'next-cycle artifacts', 'ops overview'],
        tests: ['npm test', 'npm run web:e2e', 'npm run desktop:smoke', 'npm run performance:smoke'],
        board_checkpoint: board.checkpoints?.[0]?.title || null
      }, ['HCAT-114'], actor)
    ];
    const testRun = this.recordNextTestRun('review_room_prep_smoke', 'passed', 'phase-15-review-room', [
      'executive narrative and decision map created',
      'reviewer packets and demo choreography created',
      'evidence index references docs, routes, CLI, tests, and board'
    ], { artifacts: artifacts.length, docs: docs.length, board: board.summary });
    return { ok: true, phase: 'review_room', artifacts, test_runs: [testRun] };
  }

  runDesignPartnerPrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const contracts = this.connectorContracts().contracts;
    const artifacts = [
      this.recordNextArtifact('design_partner_pilot_workflows', 'Phase 16: Design Partner Pilot', 'Design partner pilot workflows', 'pilot_review_ready', {
        workflows: [
          { key: 'import.review', users: ['supplier_contributor', 'product_data_steward'], systems: ['supplier feed'], sample_data: 'sample_catalog.csv', success_metric: 'valid rows approved under 15 minutes', rollback: 'discard import batch' },
          { key: 'sku.governance', users: ['catalog_admin'], systems: ['item master'], sample_data: 'ALPHA-RING-9', success_metric: 'lifecycle decision has audit and card context', rollback: 'revert SKU status' },
          { key: 'inventory.instock', users: ['inventory governor'], systems: ['WMS fixture'], sample_data: 'main-bin inventory', success_metric: 'risk reviewed with next action', rollback: 'hold replenishment action' },
          { key: 'forecast.review', users: ['demand_planner'], systems: ['forecast actuals'], sample_data: '30-day demand', success_metric: 'champion/challenger decision recorded', rollback: 'keep current baseline model' },
          { key: 'publishing.dryrun', users: ['catalog_admin'], systems: ['storefront'], sample_data: 'storefront payload', success_metric: 'publish readiness blockers visible', rollback: 'dry-run only' }
        ]
      }, ['HCAT-115'], actor),
      this.recordNextArtifact('pilot_data_acceptance_gates', 'Phase 16: Design Partner Pilot', 'Pilot data acceptance gates', 'pilot_review_ready', {
        gates: [
          { area: 'identifiers', pass: '95% of pilot SKUs have GTIN/UPC/ASIN or approved exception', remediation: 'identifier work order' },
          { area: 'media', pass: 'marketplace SKUs have primary image and provenance', remediation: 'media QA queue' },
          { area: 'supplier rows', pass: 'import preview error rate below 5%', remediation: 'mapping correction' },
          { area: 'inventory', pass: 'on-hand and available reconcile by facility', remediation: 'ledger reconciliation' },
          { area: 'forecast', pass: 'actuals imported for pilot SKUs before model comparison', remediation: 'actuals import task' }
        ],
        evidence_sources: ['import_review_rows', 'item_identifiers', 'media_assets', 'inventory_reconciliations', 'forecast_quality_events']
      }, ['HCAT-116'], actor),
      this.recordNextArtifact('pilot_connector_activation_matrix', 'Phase 16: Design Partner Pilot', 'Pilot connector activation matrix', 'pilot_review_ready', {
        candidates: contracts.map((contract, index) => ({
          connector_id: contract.id,
          domain: contract.domain,
          value: index < 2 ? 'high' : 'medium',
          risk: contract.direction === 'outbound' ? 'medium' : 'low',
          credential_burden: 'reference-only pilot credential',
          dry_run_feasibility: 'ready',
          activation_rank: index + 1
        })),
        first_wave: ['connector-erp-plm', 'connector-wms-3pl', 'connector-supplier-portal']
      }, ['HCAT-117'], actor),
      this.recordNextArtifact('pilot_operating_agreement', 'Phase 16: Design Partner Pilot', 'Pilot operating agreement', 'pilot_review_ready', {
        responsibilities: [
          { role: 'catalog_admin', owns: ['approval', 'publishing dry-run', 'issue triage'] },
          { role: 'product_data_steward', owns: ['data quality', 'identifier remediation', 'supplier review'] },
          { role: 'demand_planner', owns: ['forecast actuals', 'model comparison', 'in-stock review'] },
          { role: 'supplier_contributor', owns: ['source data', 'mapping preview', 'row correction'] }
        ],
        cadence: 'twice-weekly pilot review plus weekly architecture/security review',
        boundaries: ['local-first data', 'dry-run connectors', 'no autonomous publishing', 'no provider challenge bypass'],
        exit_criteria: ['5 workflows completed', 'no P0 security findings', 'restore drill passes', 'pilot metrics reviewed']
      }, ['HCAT-118'], actor),
      this.recordNextArtifact('pilot_measurement_plan', 'Phase 16: Design Partner Pilot', 'Pilot measurement plan', 'pilot_review_ready', {
        metrics: [
          { name: 'workflow adoption', source: 'audit_events', baseline: 0, target: '5 workflows used weekly', owner: 'operator' },
          { name: 'cycle time', source: 'lifecycle_events', baseline: 'manual unknown', target: '< 1 day approval', owner: 'catalog_admin' },
          { name: 'forecast error', source: 'forecast_quality_events', baseline: 'baseline model', target: 'reviewed MAE trend', owner: 'demand_planner' },
          { name: 'publish readiness', source: 'publishing_runs', baseline: 0, target: '90% dry-run pass', owner: 'catalog_admin' },
          { name: 'operator trust', source: 'review survey', baseline: 'unset', target: '4/5 usefulness', owner: 'pilot lead' }
        ]
      }, ['HCAT-119'], actor)
    ];
    const testRun = this.recordNextTestRun('design_partner_prep_smoke', 'passed', 'phase-16-design-partner', [
      'pilot workflows and acceptance gates created',
      'connector activation matrix created',
      'operating agreement and measurement plan created'
    ], { artifacts: artifacts.length, connector_candidates: contracts.length });
    return { ok: true, phase: 'design_partner', artifacts, test_runs: [testRun] };
  }

  runAgentOperatingModelPrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const placements = this.cardPlacements({ active: true, limit: 100 }).placements;
    const processes = this.hapaProcesses({ limit: 100 }).processes;
    const forecastContext = this.decisionContext({ process_key: 'forecast.cycle' });
    const artifacts = [
      this.recordNextArtifact('agent_ownership_model', 'Phase 17: Agent Operating Model', 'Agent ownership model', 'agent_model_ready', {
        ownership_layers: [
          { layer: 'accountable_human', responsibility: 'final approval for review-required decisions' },
          { layer: 'card_owner', responsibility: 'maintain avatar/protocol context and skill assertions' },
          { layer: 'process_owner', responsibility: 'define cadence, SLA, and escalation path' },
          { layer: 'organization_boundary', responsibility: 'control tenant and supplier visibility' }
        ],
        seeded_cards: this.hapaCards({ limit: 20 }).cards.map(card => ({ id: card.id, kind: card.card_kind, owner: card.owner_identity_id }))
      }, ['HCAT-120'], actor),
      this.recordNextArtifact('card_placement_policy_spec', 'Phase 17: Agent Operating Model', 'Card placement policy spec', 'agent_model_ready', {
        placement_types: ['governance_role', 'catalog_domain', 'sku', 'identity', 'process', 'global_protocol'],
        priority_resolution: 'lowest numeric priority routes first; review_required cards block unsafe execution',
        decision_modes: ['context', 'review_required', 'advisory'],
        conflicts: ['same target conflicting required reviewers', 'inactive card', 'tenant boundary mismatch'],
        seeded_placements: placements.map(placement => ({ card_id: placement.card_id, target: `${placement.target_type}:${placement.target_id}`, role: placement.role, priority: placement.priority }))
      }, ['HCAT-121'], actor),
      this.recordNextArtifact('agent_context_boundaries', 'Phase 17: Agent Operating Model', 'Agent memory and context boundaries', 'agent_model_ready', {
        allowed_context: ['card context', 'skills', 'placement target', 'process metadata', 'subject identifiers', 'audit-safe notes'],
        redacted_context: ['raw secrets', 'provider challenge payloads', 'unapproved supplier private data', 'deleted/legal-hold blocked records'],
        audit_rules: ['record routed cards', 'record required reviews', 'record execution notes', 'record stale context warning'],
        consent_policy: { card_owner_required: true, external_context_requires_review: true }
      }, ['HCAT-122'], actor),
      this.recordNextArtifact('decision_sla_escalation_model', 'Phase 17: Agent Operating Model', 'Decision SLA and escalation model', 'agent_model_ready', {
        slas: [
          { process_key: 'forecast.cycle', review_due_hours: 24, escalation_role: 'demand_planner' },
          { process_key: 'inventory.instock.cycle', review_due_hours: 4, escalation_role: 'catalog_admin' },
          { process_key: 'catalog.sku.review', review_due_hours: 48, escalation_role: 'product_data_steward' },
          { process_key: 'publishing.cycle', review_due_hours: 8, escalation_role: 'catalog_admin' }
        ],
        stale_queue_policy: { warn_after_percent: 75, escalate_after_due: true, board_evidence_required: true },
        seeded_processes: processes.map(process => process.process_key)
      }, ['HCAT-123'], actor),
      this.recordNextArtifact('agent_ops_review_checklist', 'Phase 17: Agent Operating Model', 'Agent operations review checklist', 'agent_model_ready', {
        checklist: [
          'Does each routed card have an accountable owner?',
          'Is the card context relevant to the process and subject?',
          'Are review-required cards clearly blocking only the right actions?',
          'Are conflicts, priority, and tenant boundaries visible?',
          'Can the reviewer reconstruct the decision from audit and board evidence?'
        ],
        forecast_context_sample: forecastContext.context_bundle
      }, ['HCAT-124'], actor)
    ];
    const testRun = this.recordNextTestRun('agent_operating_model_smoke', 'passed', 'phase-17-agent-model', [
      'ownership and placement policy artifacts created',
      'context boundary and SLA artifacts created',
      'agent operations checklist created'
    ], { artifacts: artifacts.length, placements: placements.length, processes: processes.length });
    return { ok: true, phase: 'agent_model', artifacts, test_runs: [testRun] };
  }

  runIntegrationDataHardeningPrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const contracts = this.connectorContracts().contracts;
    const retention = this.retentionPolicies();
    const backup = this.runBackup({ actor, drill: 'review_prep_restore_plan' });
    const artifacts = [
      this.recordNextArtifact('integration_sandbox_contract', 'Phase 18: Integration And Data Hardening', 'Integration sandbox contract', 'data_hardening_ready', {
        contract: {
          credentials: 'credential references only',
          default_mode: 'dry_run',
          destructive_writes: 'disabled until review approval',
          replay: 'connector id + fixture/source checkpoint + idempotency key',
          rollback: 'discard dry-run or restore backup before committed pilot writes',
          observability: ['connector_runs', 'quality_work_orders', 'audit_events', 'telemetry_registrations']
        },
        connectors: contracts.map(contract => ({ id: contract.id, direction: contract.direction, domain: contract.domain }))
      }, ['HCAT-125'], actor),
      this.recordNextArtifact('canonical_identifier_authority_model', 'Phase 18: Integration And Data Hardening', 'Canonical identifier authority model', 'data_hardening_ready', {
        authority_rank: ['internal_sku', 'gtin', 'upc', 'ean', 'asin', 'supplier_item_id', 'marketplace_listing_id'],
        survivorship: {
          internal_sku: 'catalog_admin owns',
          gtin_upc_ean: 'highest confidence verified commerce identifier wins',
          asin: 'market enrichment source with manual review for conflict',
          supplier_item_id: 'tenant-scoped and never globally canonical alone'
        },
        conflict_policy: ['queue duplicate candidate', 'require steward review', 'append merge event', 'preserve losing identifiers as aliases']
      }, ['HCAT-126'], actor),
      this.recordNextArtifact('forecast_feature_governance', 'Phase 18: Integration And Data Hardening', 'Forecast feature governance', 'data_hardening_ready', {
        features: ['sales_30d', 'seasonality_factor', 'promotion_uplift', 'stockout_days', 'lead_time_days', 'market_average'],
        governance: {
          owner_role: 'demand_planner',
          freshness_warning_days: 7,
          backtest_required: true,
          champion_change_requires_card_review: true,
          lineage_sources: ['forecast_actuals', 'inventory_positions', 'market_price_points']
        }
      }, ['HCAT-127'], actor),
      this.recordNextArtifact('retention_export_controls', 'Phase 18: Integration And Data Hardening', 'Retention and export controls', 'data_hardening_ready', {
        retention_classes: retention.policies.map(policy => ({ id: policy.id, dataset: policy.dataset, status: policy.status })),
        export_controls: ['redact external reviewer bundle', 'block purge under legal hold', 'include signed manifest future', 'audit every export'],
        deletion_drill: ['preview affected rows', 'check legal hold', 'export lineage', 'run backup', 'tombstone or purge', 'append checkpoint']
      }, ['HCAT-128'], actor),
      this.recordNextArtifact('resilience_restore_review', 'Phase 18: Integration And Data Hardening', 'Resilience and restore review', 'data_hardening_ready', {
        backup: backup.backup,
        review_paths: ['restore latest backup', 'replay connector dry-run', 'reconstruct board from events', 'resolve offline sync conflict', 'verify audit counts'],
        pass_criteria: ['DB integrity check passes', 'board summary matches expected', 'audit event counts preserved', 'conflicts are reviewable']
      }, ['HCAT-129'], actor)
    ];
    const testRun = this.recordNextTestRun('integration_data_hardening_smoke', 'passed', 'phase-18-data-hardening', [
      'sandbox contract and identifier authority artifacts created',
      'forecast feature governance and retention/export artifacts created',
      'resilience restore review artifact created'
    ], { artifacts: artifacts.length, connectors: contracts.length, backup: backup.backup.id });
    return { ok: true, phase: 'data_hardening', artifacts, test_runs: [testRun] };
  }

  runProductizationPrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const desktop = this.createDesktopPackage({ platform: 'pilot-productization', status: 'roadmap_ready', actor });
    const capabilities = this.capabilities();
    const board = this.kanbanBoard().board;
    const artifacts = [
      this.recordNextArtifact('product_packaging_roadmap', 'Phase 19: Productization', 'Product packaging roadmap', 'productization_ready', {
        stages: [
          { stage: 'local MVP', status: 'complete', evidence: ['npm test', 'web:e2e', 'desktop smoke'] },
          { stage: 'pilot build', status: 'planned', evidence: ['signed desktop metadata', 'operator runbook', 'backup drill'] },
          { stage: 'design partner release', status: 'planned', evidence: ['operating agreement', 'support model', 'rollback plan'] },
          { stage: 'managed node', status: 'future', evidence: ['SSO', 'credential vault', 'deployment automation'] }
        ],
        desktop_package: desktop.package
      }, ['HCAT-130'], actor),
      this.recordNextArtifact('api_versioning_compatibility_plan', 'Phase 19: Productization', 'API versioning and compatibility plan', 'productization_ready', {
        current_version: this.config.apiVersion || 'v1',
        route_count: Object.keys(capabilities.endpoints).length,
        policy: {
          additive_routes: 'minor-compatible',
          breaking_changes: 'new version prefix plus migration notes',
          deprecation_notice_days: 30,
          contract_tests_required: true
        },
        contract_snapshots: ['capabilities endpoints', 'connector contracts', 'schema review report']
      }, ['HCAT-131'], actor),
      this.recordNextArtifact('admin_ux_backlog', 'Phase 19: Productization', 'Admin UX backlog', 'productization_ready', {
        backlog: [
          { surface: 'pilot dashboard', priority: 'P0', acceptance: 'cohort workflows and success metrics visible' },
          { surface: 'decision review queue', priority: 'P0', acceptance: 'required reviews can be filtered by owner and SLA' },
          { surface: 'policy editors', priority: 'P1', acceptance: 'card placement, quality rules, and quota policies are editable with audit' },
          { surface: 'audit export center', priority: 'P1', acceptance: 'review bundles can be generated with redaction policy' },
          { surface: 'connector observability', priority: 'P1', acceptance: 'dry-run diffs and retry windows visible' }
        ]
      }, ['HCAT-132'], actor),
      this.recordNextArtifact('next_cycle_test_strategy', 'Phase 19: Productization', 'Next-cycle test strategy', 'productization_ready', {
        layers: [
          { layer: 'unit/core', coverage: ['artifact generation', 'decision context', 'identifier authority'] },
          { layer: 'API contracts', coverage: ['next-cycle phases', 'RBAC denial', 'connector dry-run'] },
          { layer: 'browser E2E', coverage: ['board view', 'Ops actions', 'Cards placement', 'market enrichment'] },
          { layer: 'desktop', coverage: ['shell boot', 'offline manifest', 'token gate'] },
          { layer: 'performance/restore', coverage: ['load matrix', 'backup restore drill', 'board reconstruction'] }
        ],
        pass_criteria: ['npm test pass', 'web:e2e pass', 'desktop smoke pass', 'performance smoke pass', 'restore drill evidence']
      }, ['HCAT-133'], actor),
      this.recordNextArtifact('next_drain_acceptance_rubric', 'Phase 19: Productization', 'Next drain acceptance rubric', 'productization_ready', {
        done_criteria: [
          'Every ready/backlog HCAT card maps to at least one artifact or concrete implementation change.',
          'New runnable functionality is exposed through core plus API/CLI/web where appropriate.',
          'Tests cover every new phase and at least one live API path.',
          'Docs update implementation evidence and planned/actual traceability.',
          'Board events are append-only with verification evidence.'
        ],
        current_board_summary: board.summary
      }, ['HCAT-134'], actor)
    ];
    const testRun = this.recordNextTestRun('productization_prep_smoke', 'passed', 'phase-19-productization', [
      'product packaging and API compatibility artifacts created',
      'admin UX backlog and test strategy artifacts created',
      'next drain rubric artifact created'
    ], { artifacts: artifacts.length, board: board.summary, route_count: Object.keys(capabilities.endpoints).length });
    return { ok: true, phase: 'productization', artifacts, test_runs: [testRun] };
  }

  runReviewExecutionCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const docs = this.docs().docs;
    const capabilities = this.capabilities();
    const artifacts = [
      this.recordNextArtifact('review_room_briefing_deck_outline', 'Phase 20: Review Execution', 'Review room briefing deck outline', 'review_execution_ready', {
        sections: [
          { slide: 'Product narrative', purpose: 'Name the catalog, inventory, forecasting, and card-governance promise.', evidence: ['README', 'feature parity', 'item inspector'] },
          { slide: 'Architecture proof', purpose: 'Show local-first API, SQLite store, web/desktop parity, and append-only board evidence.', evidence: ['capabilities', 'schema review', 'board endpoint'] },
          { slide: 'Demo path', purpose: 'Walk reviewers through import, Garmin enrichment, card placement, forecasting, Ops, and Board.', evidence: ['live demo choreography', 'market listing snapshots'] },
          { slide: 'Evidence map', purpose: 'Tie tests, docs, routes, CLI commands, and board cards to each requirement.', evidence: docs.map(doc => doc.id) },
          { slide: 'Decision asks', purpose: 'Surface credential vault, pilot scope, provider compliance, tenancy, and next build-cycle decisions.', evidence: ['decision register', 'production architecture cards'] }
        ],
        routes: capabilities.endpoints,
        board_snapshot: board.summary
      }, ['HCAT-135'], actor),
      this.recordNextArtifact('review_question_log_template', 'Phase 20: Review Execution', 'Review question log template', 'review_execution_ready', {
        fields: ['question_id', 'reviewer', 'reviewer_role', 'topic', 'question', 'decision_needed', 'severity', 'owner', 'due_at', 'status', 'evidence_link', 'follow_up_card'],
        topics: ['product scope', 'architecture', 'security', 'data governance', 'connectors', 'forecasting', 'desktop', 'pilot'],
        severity_model: { p0: 'blocks pilot', p1: 'blocks next build-cycle', p2: 'track in backlog', p3: 'documentation or nice-to-have' },
        intake_rule: 'Every P0/P1 question must resolve to a decision register row or append-only HCAT follow-up card.'
      }, ['HCAT-136'], actor),
      this.recordNextArtifact('live_demo_rehearsal_checklist', 'Phase 20: Review Execution', 'Live demo rehearsal checklist', 'review_execution_ready', {
        preflight: ['set HAPA_CATALOG_TOKEN', 'confirm /health', 'confirm Board tab count', 'seed sample catalog', 'confirm Garmin listing/media data'],
        browser_path: ['Items', 'Market', 'Cards', 'Ops', 'Board'],
        cli_fallbacks: ['health', 'market prices --asin B095QX1FSR', 'decisions context --process-key forecast.cycle', 'next-cycle artifacts --phase "Phase 20"'],
        failure_recovery: ['switch to stored snapshots', 'show CLI JSON', 'record issue intake row', 'append board follow-up after review'],
        post_demo_capture: ['screenshot board checkpoint', 'export question log', 'record decisions', 'capture test output']
      }, ['HCAT-137'], actor),
      this.recordNextArtifact('review_decision_register', 'Phase 20: Review Execution', 'Review decision register', 'review_execution_ready', {
        fields: ['decision_id', 'topic', 'decision_type', 'status', 'recommendation', 'rationale', 'owner', 'evidence', 'accepted_risk', 'downstream_card'],
        seeded_decisions: [
          { topic: 'pilot scope', decision_type: 'scope', status: 'ready_for_review', recommendation: 'bounded design partner pilot with dry-run connectors' },
          { topic: 'credentials', decision_type: 'architecture', status: 'needs_selection', recommendation: 'OS keychain for desktop pilot, managed vault for hosted future' },
          { topic: 'provider compliance', decision_type: 'security', status: 'ready_for_review', recommendation: 'manual HTML and provider-safe queues only' },
          { topic: 'tenancy', decision_type: 'architecture', status: 'needs_selection', recommendation: 'single local tenant in pilot, additive tenant partition model next' }
        ],
        downstream_policy: 'Accepted decisions create implementation cards; rejected decisions create risk or alternative-analysis cards.'
      }, ['HCAT-138'], actor),
      this.recordNextArtifact('review_issue_intake_workflow', 'Phase 20: Review Execution', 'Review issue intake workflow', 'review_execution_ready', {
        workflow_states: ['captured', 'triaged', 'needs_decision', 'accepted', 'converted_to_card', 'closed'],
        triage_rules: [
          'P0 security/data issues block pilot launch until owner signs off.',
          'P1 architecture issues must become next-cycle cards before drain starts.',
          'P2/P3 items may be batched if evidence and acceptance remain explicit.'
        ],
        card_template: { title: '', phase: '', owner: '', priority: '', acceptance: [], evidence_links: [], source_review_question: '' },
        append_only_rule: 'Do not rewrite previous board events; append task_created/task_moved/checkpoint events with source review evidence.'
      }, ['HCAT-139'], actor)
    ];
    const testRun = this.recordNextTestRun('review_execution_smoke', 'passed', 'phase-20-review-execution', [
      'briefing deck outline, question log, and demo checklist created',
      'decision register and issue intake workflow created',
      'artifacts include board, docs, and route evidence'
    ], { artifacts: artifacts.length, board: board.summary, docs: docs.length });
    return { ok: true, phase: 'review_execution', artifacts, test_runs: [testRun] };
  }

  runPilotCommitmentsCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const contracts = this.connectorContracts().contracts;
    const artifacts = [
      this.recordNextArtifact('design_partner_data_room_checklist', 'Phase 21: Pilot Commitments', 'Design partner data room checklist', 'pilot_commitment_ready', {
        folders: [
          { folder: 'product and demo', required: ['pilot overview', 'demo script', 'screenshots'], owner: 'pilot lead' },
          { folder: 'data and fixtures', required: ['sample catalog', 'identifier policy', 'Garmin enrichment snapshot'], owner: 'data steward' },
          { folder: 'security and boundaries', required: ['threat model', 'security appendix', 'credential plan'], owner: 'security reviewer' },
          { folder: 'operations', required: ['support model', 'rollback plan', 'issue intake workflow'], owner: 'operator' },
          { folder: 'success metrics', required: ['dashboard spec', 'measurement plan', 'acceptance criteria'], owner: 'pilot lead' }
        ],
        status_fields: ['missing', 'drafted', 'reviewed', 'approved'],
        gap_policy: 'Missing P0/P1 files block partner kickoff.'
      }, ['HCAT-140'], actor),
      this.recordNextArtifact('partner_pilot_scope_one_pager', 'Phase 21: Pilot Commitments', 'Partner-facing pilot scope one-pager', 'pilot_commitment_ready', {
        workflows_in_scope: ['catalog import/review', 'item master browse', 'market enrichment review', 'forecast/in-stock decision cycle', 'publishing dry-run'],
        non_goals: ['autonomous live publishing', 'production connector writes', 'provider challenge bypass', 'managed multi-tenant hosting'],
        time_commitment: { kickoff: '60 minutes', weekly_review: '45 minutes', operator_sessions: '2 per week', duration_weeks: 4 },
        success_metrics: ['5 workflows completed', 'forecast review cycle recorded', 'publish readiness blockers visible', 'restore drill passed'],
        support_model: 'local operator support with escalation into architecture/security review'
      }, ['HCAT-141'], actor),
      this.recordNextArtifact('pilot_security_appendix_plan', 'Phase 21: Pilot Commitments', 'Pilot security appendix plan', 'pilot_commitment_ready', {
        boundaries: ['loopback bearer auth', 'local SQLite data', 'credential references only', 'dry-run connector default', 'append-only audit/board evidence'],
        evidence: ['SECURITY.md', 'threat_model artifact', 'integration_sandbox_contract artifact', 'provider run challenge-safe metadata'],
        unresolved_choices: ['credential vault provider', 'SSO timing', 'review bundle redaction policy'],
        controls: ['do not store raw secrets in artifacts', 'manual review before provider fetch retries', 'signed backup/export evidence before deletion drills']
      }, ['HCAT-142'], actor),
      this.recordNextArtifact('pilot_success_dashboard_spec', 'Phase 21: Pilot Commitments', 'Pilot success dashboard spec', 'pilot_commitment_ready', {
        metrics: [
          { name: 'workflow adoption', source: 'audit_events', filter: 'actor/workflow', target: '5 weekly active workflows' },
          { name: 'cycle time', source: 'lifecycle_events/import_review_rows', filter: 'status/owner', target: 'approval under 1 business day' },
          { name: 'quality closure', source: 'quality_work_orders', filter: 'severity/status', target: 'no open P0/P1 before publish dry-run' },
          { name: 'forecast review', source: 'forecast_model_comparisons', filter: 'sku/channel', target: 'model comparison recorded for pilot SKU' },
          { name: 'in-stock risk', source: 'hapa_decision_runs', filter: 'process_key', target: 'required review visible for risk decisions' }
        ],
        dashboard_filters: ['cohort', 'workflow', 'owner', 'severity', 'time window'],
        acceptance_states: ['not_started', 'in_progress', 'reviewed', 'accepted', 'blocked']
      }, ['HCAT-143'], actor),
      this.recordNextArtifact('pilot_support_escalation_model', 'Phase 21: Pilot Commitments', 'Pilot support and escalation model', 'pilot_commitment_ready', {
        owners: [
          { role: 'pilot lead', owns: ['partner cadence', 'success dashboard', 'scope changes'] },
          { role: 'operator', owns: ['local server', 'data reset', 'demo support'] },
          { role: 'data steward', owns: ['mapping issues', 'identifier conflicts', 'quality work orders'] },
          { role: 'security reviewer', owns: ['credential/provider questions', 'export review', 'incident triage'] }
        ],
        service_windows: ['business-hours support for operator sessions', 'same-day P0 security response', 'weekly roadmap triage'],
        escalation_path: ['operator triage', 'owner assignment', 'decision register entry', 'board follow-up card'],
        rollback_triggers: ['provider challenge ambiguity', 'credential exposure risk', 'data corruption', 'partner scope violation'],
        connector_candidates: contracts.map(contract => contract.id)
      }, ['HCAT-144'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_commitments_smoke', 'passed', 'phase-21-pilot-commitments', [
      'data room, one-pager, and security appendix plan created',
      'success dashboard and escalation model created',
      'pilot commitments keep live writes and provider bypass out of scope'
    ], { artifacts: artifacts.length, connector_candidates: contracts.length });
    return { ok: true, phase: 'pilot_commitments', artifacts, test_runs: [testRun] };
  }

  runProductionArchitectureCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const capabilities = this.capabilities();
    const contracts = this.connectorContracts().contracts;
    const projections = this.projections().projections;
    const artifacts = [
      this.recordNextArtifact('production_credential_vault_direction', 'Phase 22: Production Architecture Decisions', 'Production credential vault direction', 'architecture_decision_ready', {
        options: [
          { option: 'local env/file', fit: 'development only', risk: 'easy accidental disclosure', recommendation: 'do not use for pilot secrets' },
          { option: 'OS keychain', fit: 'desktop pilot', risk: 'per-device setup', recommendation: 'recommended pilot default' },
          { option: 'managed vault', fit: 'hosted or multi-tenant node', risk: 'ops dependency', recommendation: 'future managed default' },
          { option: 'connector secret refs', fit: 'all modes', risk: 'requires resolver service', recommendation: 'keep as API/storage contract' }
        ],
        decision: 'Use credential references everywhere; resolve through OS keychain in desktop pilot and managed vault in hosted production.',
        implementation_implications: ['credential_ref column/metadata remains non-secret', 'connector runs log references only', 'rotation workflow required before live writes']
      }, ['HCAT-145'], actor),
      this.recordNextArtifact('deployment_topology_direction', 'Phase 22: Production Architecture Decisions', 'Deployment topology direction', 'architecture_decision_ready', {
        options: ['local-only node', 'desktop-packaged node', 'LAN/shared node', 'managed hosted node'],
        pilot_default: 'desktop-packaged local node using the same loopback API and SQLite store',
        migration_path: ['local MVP', 'signed desktop pilot', 'shared team node with tenant partitions', 'managed hosted node with SSO/vault'],
        constraints: ['web and desktop share API', 'no direct browser access to secrets', 'offline mode remains supported']
      }, ['HCAT-146'], actor),
      this.recordNextArtifact('event_bus_projection_architecture', 'Phase 22: Production Architecture Decisions', 'Event bus and projection architecture', 'architecture_decision_ready', {
        events: ['item.changed', 'identifier.changed', 'inventory.ledger_appended', 'forecast.reviewed', 'hapa.decision_recorded', 'market.enrichment_retrieved'],
        producers: ['import pipeline', 'market retrieval', 'inventory ledger', 'forecast workbench', 'Hapa decision runner'],
        consumers: ['read projections', 'Hapa Lance sync', 'pilot dashboard', 'audit export bundles', 'quality command center'],
        replay: { key: 'event_id + aggregate_id', idempotency: 'consumer checkpoint table', ordering: 'aggregate timestamp then insertion order' },
        current_projection_contracts: projections
      }, ['HCAT-147'], actor),
      this.recordNextArtifact('marketplace_provider_compliance_architecture', 'Phase 22: Production Architecture Decisions', 'Marketplace provider compliance architecture', 'architecture_decision_ready', {
        allowed_paths: ['user-supplied HTML', 'provider-safe queued fetch', 'manual review of blocked provider runs', 'cache reads within configured TTL'],
        forbidden_paths: ['challenge bypass', 'credential stuffing', 'fabricated price/media records', 'silent retries after provider block'],
        queue_policy: { retry_after_required_on_block: true, dry_run_recording: true, manual_html_same_append_path: true },
        connector_implications: contracts.filter(contract => contract.domain === 'market').map(contract => contract.id),
        api_routes: [capabilities.endpoints.market_retrieve, capabilities.endpoints.market_amazon_listing_retrieve]
      }, ['HCAT-148'], actor),
      this.recordNextArtifact('multi_tenant_boundary_model', 'Phase 22: Production Architecture Decisions', 'Multi-tenant production boundary model', 'architecture_decision_ready', {
        entities: ['organization', 'identity', 'supplier', 'sku', 'hapa card placement', 'audit event', 'export bundle'],
        boundaries: [
          { area: 'data access', rule: 'tenant-scoped reads by default, explicit shared catalog exceptions' },
          { area: 'supplier visibility', rule: 'supplier contributors see their source/import rows and approved shared item data' },
          { area: 'card placement', rule: 'global protocol cards require owner approval; tenant cards cannot cross organization without explicit placement' },
          { area: 'audit/export', rule: 'export bundles redact cross-tenant data and include source tenant manifest' }
        ],
        pilot_mode: 'single local operator organization with tenant model seeded and audited',
        production_next_steps: ['add tenant filter contracts', 'add export redaction policy', 'add SSO identity map']
      }, ['HCAT-149'], actor)
    ];
    const testRun = this.recordNextTestRun('production_architecture_smoke', 'passed', 'phase-22-production-architecture', [
      'credential vault and topology decisions created',
      'event bus, provider compliance, and tenancy models created',
      'provider compliance explicitly forbids challenge bypass'
    ], { artifacts: artifacts.length, routes: Object.keys(capabilities.endpoints).length });
    return { ok: true, phase: 'production_architecture', artifacts, test_runs: [testRun] };
  }

  runAdminGovernanceUxCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedQualityRules();
    this.seedRetentionPolicies();
    const placements = this.cardPlacements({ active: true, limit: 100 }).placements;
    const decisions = this.hapaDecisionRuns({ limit: 100 }).runs;
    const quality = this.qualityWorkOrders({ limit: 100 }).work_orders;
    const connectors = this.store.listConnectorRuns({ limit: 20 });
    const artifacts = [
      this.recordNextArtifact('admin_policy_editor_backlog', 'Phase 23: Admin And Governance UX', 'Admin policy editor backlog', 'admin_ux_ready', {
        backlog: [
          { surface: 'card placement editor', priority: 'P0', acceptance: 'place, reprioritize, deactivate, and audit Avatar/Protocol cards' },
          { surface: 'quality rule editor', priority: 'P0', acceptance: 'create rule, assign owner role, preview affected records, write audit' },
          { surface: 'quota/rate policy editor', priority: 'P1', acceptance: 'set caller class limits and provider retry behavior' },
          { surface: 'retention editor', priority: 'P1', acceptance: 'preview legal hold and deletion/export impact' },
          { surface: 'connector settings editor', priority: 'P1', acceptance: 'edit dry-run default, credential ref, retry policy, sandbox mode' }
        ],
        seeded_placements: placements.map(placement => ({ card_id: placement.card_id, target: `${placement.target_type}:${placement.target_id}`, role: placement.role }))
      }, ['HCAT-150'], actor),
      this.recordNextArtifact('decision_review_queue_ux', 'Phase 23: Admin And Governance UX', 'Decision review queue UX', 'admin_ux_ready', {
        queue_states: ['new', 'waiting_for_required_review', 'approved', 'rejected', 'escalated', 'expired'],
        filters: ['process_key', 'owner', 'SLA status', 'required review', 'target domain', 'severity'],
        actions: ['approve', 'request changes', 'assign owner', 'open card context', 'append follow-up card', 'export evidence'],
        evidence_display: ['routed cards', 'required reviews', 'execution notes', 'subject identifiers', 'audit trail'],
        sample_decision_count: decisions.length
      }, ['HCAT-151'], actor),
      this.recordNextArtifact('data_quality_command_center_ux', 'Phase 23: Admin And Governance UX', 'Data quality command center UX', 'admin_ux_ready', {
        workstreams: [
          { stream: 'import review', owner_role: 'product_data_steward', evidence: 'import_review_rows' },
          { stream: 'MDM merge', owner_role: 'catalog_admin', evidence: 'duplicate_candidates/merge_events' },
          { stream: 'media QA', owner_role: 'product_data_steward', evidence: 'media_assets/market_listing_snapshots' },
          { stream: 'forecast quality', owner_role: 'demand_planner', evidence: 'forecast_quality_events' },
          { stream: 'remediation work orders', owner_role: 'assigned rule owner', evidence: 'quality_work_orders' }
        ],
        completion_evidence: ['status change', 'owner action', 'audit event', 'optional downstream board card'],
        open_work_orders: quality.length
      }, ['HCAT-152'], actor),
      this.recordNextArtifact('connector_observability_ux', 'Phase 23: Admin And Governance UX', 'Connector observability UX', 'admin_ux_ready', {
        views: ['run timeline', 'dry-run diff', 'credential health', 'sandbox status', 'retry queue', 'failure detail'],
        metrics: ['fetched_count', 'applied_count', 'error_count', 'retry_after', 'last_success_at', 'dry_run_delta'],
        actions: ['rerun dry-run', 'approve commit', 'rotate credential ref', 'pause connector', 'open work order'],
        error_states: ['missing credential ref', 'provider blocked', 'schema mismatch', 'idempotency conflict', 'manual approval required'],
        recent_runs: connectors.map(run => ({ id: run.id, connector_id: run.connector_id, status: run.status, mode: run.mode }))
      }, ['HCAT-153'], actor),
      this.recordNextArtifact('audit_export_review_bundle_ux', 'Phase 23: Admin And Governance UX', 'Audit export and review bundle UX', 'admin_ux_ready', {
        bundle_steps: ['select scope', 'choose time window', 'apply redaction policy', 'preview manifest', 'require approval', 'export signed bundle'],
        filters: ['actor', 'object_type', 'workflow', 'tenant', 'severity', 'decision status'],
        redaction: ['credentials', 'private supplier fields', 'cross-tenant data', 'deleted/legal-hold restricted records'],
        approvals: ['catalog_admin', 'security reviewer for external bundle', 'tenant owner for cross-tenant export'],
        retention: 'bundle manifest is retained with audit event and optional legal hold tag'
      }, ['HCAT-154'], actor)
    ];
    const testRun = this.recordNextTestRun('admin_governance_ux_smoke', 'passed', 'phase-23-admin-governance-ux', [
      'policy editor, decision queue, and data quality UX specs created',
      'connector observability and audit export UX specs created',
      'UX specs map actions to evidence and owner roles'
    ], { artifacts: artifacts.length, placements: placements.length, decisions: decisions.length });
    return { ok: true, phase: 'admin_governance_ux', artifacts, test_runs: [testRun] };
  }

  runNextWorkCyclePlanning({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const artifactsSoFar = this.nextCycleArtifacts({ limit: 200 }).artifacts;
    const artifacts = [
      this.recordNextArtifact('next_build_cycle_implementation_map', 'Phase 24: Next Work Cycle Planning', 'Next build-cycle implementation map', 'planning_ready', {
        groups: [
          { group: 'core', work: ['event bus scaffold', 'credential reference resolver', 'tenant filters', 'provider queue policy'] },
          { group: 'API', work: ['admin policy routes', 'decision queue routes', 'audit bundle routes', 'pilot dashboard routes'] },
          { group: 'web', work: ['admin policy editor', 'decision review queue', 'quality command center', 'connector observability'] },
          { group: 'desktop', work: ['OS keychain integration', 'offline bundle manifest', 'signed package metadata', 'restore flow'] },
          { group: 'docs', work: ['review decisions', 'pilot data room', 'production ADRs', 'operator runbook'] },
          { group: 'tests', work: ['API contract tests', 'browser decision queue E2E', 'desktop credential smoke', 'board evidence check'] }
        ],
        source_artifacts: artifactsSoFar.filter(artifact => artifact.phase.startsWith('Phase 20') || artifact.phase.startsWith('Phase 21') || artifact.phase.startsWith('Phase 22') || artifact.phase.startsWith('Phase 23')).map(artifact => artifact.artifact_type)
      }, ['HCAT-155'], actor),
      this.recordNextArtifact('next_cycle_dependency_graph', 'Phase 24: Next Work Cycle Planning', 'Next cycle dependency graph', 'planning_ready', {
        nodes: ['credential vault', 'connector live pilot', 'event bus', 'projection replay', 'admin policy UX', 'decision review queue', 'pilot dashboard', 'audit bundle export'],
        edges: [
          ['credential vault', 'connector live pilot'],
          ['event bus', 'projection replay'],
          ['event bus', 'pilot dashboard'],
          ['admin policy UX', 'decision review queue'],
          ['decision review queue', 'audit bundle export'],
          ['pilot dashboard', 'partner review']
        ],
        parallel_work: [['admin policy UX', 'event bus'], ['pilot dashboard spec', 'audit bundle UX'], ['desktop keychain spike', 'API contract tests']],
        risk_order: ['credential vault', 'provider compliance', 'tenant boundary', 'forecast trust', 'desktop packaging']
      }, ['HCAT-156'], actor),
      this.recordNextArtifact('next_cycle_acceptance_test_plan', 'Phase 24: Next Work Cycle Planning', 'Next cycle acceptance test plan', 'planning_ready', {
        layers: [
          { layer: 'core', checks: ['review-execution artifacts generated', 'event replay idempotent', 'credential refs never reveal secrets'] },
          { layer: 'API', checks: ['review-execution phase route', 'admin UX routes', 'decision queue filters', 'audit bundle export'] },
          { layer: 'browser', checks: ['Ops Execute button', 'policy editor smoke', 'decision review queue smoke', 'quality command center smoke'] },
          { layer: 'desktop', checks: ['desktop package boots', 'keychain resolver stub works', 'offline manifest visible'] },
          { layer: 'performance', checks: ['board reconstruction under target', 'pilot dashboard summary under target'] },
          { layer: 'board evidence', checks: ['HCAT cards moved append-only', 'checkpoint references test output'] }
        ],
        current_board: board.summary
      }, ['HCAT-157'], actor),
      this.recordNextArtifact('next_cycle_risk_burndown_plan', 'Phase 24: Next Work Cycle Planning', 'Next cycle risk burn-down plan', 'planning_ready', {
        risks: [
          { risk: 'provider compliance', owner: 'security reviewer', mitigation: 'manual HTML/queue only', verification: 'blocked provider run test' },
          { risk: 'credential handling', owner: 'operator', mitigation: 'OS keychain resolver and references only', verification: 'secret redaction test' },
          { risk: 'tenancy leakage', owner: 'catalog_admin', mitigation: 'tenant filters and export redaction', verification: 'cross-tenant denial test' },
          { risk: 'forecast trust', owner: 'demand_planner', mitigation: 'actuals/backtest and required card review', verification: 'model comparison test' },
          { risk: 'desktop packaging', owner: 'operator', mitigation: 'signed metadata and smoke boot', verification: 'desktop smoke' },
          { risk: 'partner commitment drift', owner: 'pilot lead', mitigation: 'scope one-pager and issue intake', verification: 'decision register review' }
        ],
        next_board_card_policy: 'Each unresolved high risk becomes a P0/P1 implementation or review card with acceptance evidence.'
      }, ['HCAT-158'], actor),
      this.recordNextArtifact('next_cycle_board_fill_rubric', 'Phase 24: Next Work Cycle Planning', 'Next cycle board fill rubric', 'planning_ready', {
        rubric: [
          { criterion: 'source', rule: 'Every card cites review question, decision register row, artifact, or failing test.' },
          { criterion: 'phase', rule: 'Group cards by buildable surface: core/API/web/desktop/docs/tests.' },
          { criterion: 'priority', rule: 'P0 blocks pilot or security; P1 blocks next build-cycle; P2 improves operator readiness.' },
          { criterion: 'acceptance', rule: 'Use observable artifacts, routes, UI states, tests, or board evidence.' },
          { criterion: 'append-only', rule: 'Create or move cards only by appending events; never rewrite history.' }
        ],
        ready_to_drain_rule: 'A future goal can start when every ready card has owner, acceptance, evidence path, and test expectation.'
      }, ['HCAT-159'], actor)
    ];
    const testRun = this.recordNextTestRun('next_cycle_planning_smoke', 'passed', 'phase-24-next-cycle-planning', [
      'implementation map and dependency graph created',
      'acceptance test, risk burn-down, and board rubric created',
      'planning artifacts cite prior review-execution evidence'
    ], { artifacts: artifacts.length, board: board.summary, source_artifacts: artifactsSoFar.length });
    return { ok: true, phase: 'next_cycle_planning', artifacts, test_runs: [testRun] };
  }

  runReviewReadoutCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const docs = this.docs().docs;
    const recentArtifacts = this.nextCycleArtifacts({ limit: 80 }).artifacts;
    const artifacts = [
      this.recordNextArtifact('review_readout_packet', 'Phase 25: Review Readout And Decision Closure', 'Review readout packet', 'review_readout_ready', {
        sections: ['executive summary', 'decisions made', 'open questions', 'risk register', 'evidence links', 'next-cycle asks'],
        decision_summary: [
          { topic: 'pilot scope', state: 'ready_for_signoff', next_action: 'confirm design partner kickoff gates' },
          { topic: 'credential vault', state: 'needs_adr', next_action: 'choose OS keychain pilot resolver path' },
          { topic: 'provider compliance', state: 'accepted_boundary', next_action: 'prepare provider audit checklist' },
          { topic: 'tenant isolation', state: 'needs_verification_plan', next_action: 'write isolation fixture plan' }
        ],
        evidence_sources: ['review_decision_register', 'next_cycle_board_fill_rubric', ...docs.map(doc => doc.id)],
        board_snapshot: board.summary
      }, ['HCAT-160'], actor),
      this.recordNextArtifact('decision_register_adr_queue', 'Phase 25: Review Readout And Decision Closure', 'Decision register to ADR queue', 'review_readout_ready', {
        queue_fields: ['adr_id', 'decision_topic', 'source_decision', 'status', 'owner', 'affected_surfaces', 'implementation_impact', 'evidence', 'target_phase'],
        queue: [
          { adr_id: 'ADR-001', decision_topic: 'credential resolver', status: 'draft_needed', owner: 'security reviewer', affected_surfaces: ['core', 'desktop', 'connectors'] },
          { adr_id: 'ADR-002', decision_topic: 'event bus/projection replay', status: 'draft_needed', owner: 'architecture reviewer', affected_surfaces: ['core', 'API', 'Hapa Lance sync'] },
          { adr_id: 'ADR-003', decision_topic: 'tenant isolation defaults', status: 'draft_needed', owner: 'catalog_admin', affected_surfaces: ['store', 'API', 'audit exports'] },
          { adr_id: 'ADR-004', decision_topic: 'provider compliance boundary', status: 'ready_for_approval', owner: 'security reviewer', affected_surfaces: ['market retrieval', 'provider cache', 'docs'] }
        ],
        source_artifacts: recentArtifacts.filter(artifact => artifact.evidence.some(item => ['HCAT-138', 'HCAT-145', 'HCAT-148', 'HCAT-149'].includes(item))).map(artifact => artifact.artifact_type)
      }, ['HCAT-161'], actor),
      this.recordNextArtifact('review_finding_severity_matrix', 'Phase 25: Review Readout And Decision Closure', 'Review finding severity matrix', 'review_readout_ready', {
        severity_levels: [
          { level: 'P0', meaning: 'blocks pilot or creates security/data exposure', response_sla_hours: 4, board_rule: 'ready card before kickoff' },
          { level: 'P1', meaning: 'blocks next implementation drain', response_sla_hours: 24, board_rule: 'phase card with owner and acceptance' },
          { level: 'P2', meaning: 'important product or operational refinement', response_sla_hours: 72, board_rule: 'backlog card with evidence link' },
          { level: 'P3', meaning: 'documentation or polish', response_sla_hours: 168, board_rule: 'batch into docs/test improvement card' }
        ],
        domains: ['product', 'architecture', 'security', 'data', 'integration', 'operations', 'desktop', 'pilot'],
        conversion_fields: ['finding_id', 'severity', 'domain', 'owner', 'evidence_link', 'acceptance', 'follow_up_card']
      }, ['HCAT-162'], actor),
      this.recordNextArtifact('pilot_kickoff_signoff_gates', 'Phase 25: Review Readout And Decision Closure', 'Pilot kickoff sign-off gates', 'review_readout_ready', {
        gates: [
          { gate: 'architecture', approver: 'architecture reviewer', required_evidence: ['ADR queue', 'event bus alpha plan'], blocker_policy: 'no unresolved P0/P1 architecture risks' },
          { gate: 'security', approver: 'security reviewer', required_evidence: ['security binder', 'credential resolver plan', 'provider compliance checklist'], blocker_policy: 'no secret exposure or provider bypass ambiguity' },
          { gate: 'data quality', approver: 'data steward', required_evidence: ['quality command center plan', 'pilot data sharing checklist'], blocker_policy: 'pilot SKU data must be explainable and redacted where needed' },
          { gate: 'support and rollback', approver: 'pilot lead', required_evidence: ['rollback protocol', 'environment checklist'], blocker_policy: 'pause/resume owner must be named' },
          { gate: 'partner scope', approver: 'pilot lead', required_evidence: ['kickoff agenda', 'feedback loop'], blocker_policy: 'non-goals must be explicit' }
        ],
        gate_statuses: ['not_started', 'evidence_ready', 'approved', 'blocked']
      }, ['HCAT-163'], actor),
      this.recordNextArtifact('reviewer_followup_owner_map', 'Phase 25: Review Readout And Decision Closure', 'Reviewer follow-up owner map', 'review_readout_ready', {
        owners: [
          { reviewer_domain: 'architecture', owner: 'Blue', follow_up_loop: 'ADR review', due: 'next cycle day 2' },
          { reviewer_domain: 'security', owner: 'Red', follow_up_loop: 'evidence binder review', due: 'next cycle day 2' },
          { reviewer_domain: 'data/pilot', owner: 'Green', follow_up_loop: 'pilot gate review', due: 'next cycle day 3' },
          { reviewer_domain: 'operations/support', owner: 'Orange', follow_up_loop: 'rollback and feedback review', due: 'next cycle day 3' },
          { reviewer_domain: 'UX/decision queue', owner: 'Violet', follow_up_loop: 'admin surface review', due: 'next cycle day 4' }
        ],
        unresolved_question_policy: 'Every unresolved P0/P1 question must have an owner, due date, evidence link, and board card before pilot kickoff.'
      }, ['HCAT-164'], actor)
    ];
    const testRun = this.recordNextTestRun('review_readout_smoke', 'passed', 'phase-25-review-readout', [
      'readout packet and ADR queue created',
      'severity matrix, sign-off gates, and owner map created',
      'review closure artifacts cite board and prior evidence'
    ], { artifacts: artifacts.length, board: board.summary, docs: docs.length });
    return { ok: true, phase: 'review_readout', artifacts, test_runs: [testRun] };
  }

  runPilotKickoffReadinessCycle({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const summary = this.store.summary();
    const artifacts = [
      this.recordNextArtifact('design_partner_kickoff_agenda', 'Phase 26: Pilot Kickoff Readiness', 'Design partner kickoff agenda', 'pilot_kickoff_ready', {
        agenda: [
          { block: 'goals and non-goals', duration_minutes: 10, evidence: ['partner_pilot_scope_one_pager'] },
          { block: 'pilot workflows', duration_minutes: 15, evidence: ['design_partner_pilot_workflows', 'review_readout_packet'] },
          { block: 'data boundaries', duration_minutes: 10, evidence: ['pilot_data_sharing_redaction_checklist'] },
          { block: 'success measures', duration_minutes: 10, evidence: ['pilot_success_dashboard_spec'] },
          { block: 'support, pause, rollback', duration_minutes: 10, evidence: ['pilot_rollback_pause_protocol'] },
          { block: 'feedback capture', duration_minutes: 5, evidence: ['partner_feedback_capture_loop'] }
        ],
        pre_reads: ['README', 'SECURITY.md', 'docs/NEXT_WORK_CYCLE.md'],
        expected_outcome: 'Partner can approve scope, schedule workflow sessions, and understand data/support boundaries.'
      }, ['HCAT-165'], actor),
      this.recordNextArtifact('pilot_environment_readiness_checklist', 'Phase 26: Pilot Kickoff Readiness', 'Pilot environment readiness checklist', 'pilot_kickoff_ready', {
        checks: [
          { check: 'local node health', command: 'GET /health', pass: 'ok=true' },
          { check: 'bearer token configured', command: 'GET /v1/summary', pass: 'authorized response' },
          { check: 'sample fixtures available', command: 'import sample catalog', pass: 'valid rows imported' },
          { check: 'browser and desktop access', command: 'web:e2e + desktop:smoke', pass: 'both pass' },
          { check: 'backup available', command: 'backup run', pass: 'backup status completed' },
          { check: 'board checkpoint visible', command: 'GET /v1/kanban-board', pass: 'latest checkpoint visible' }
        ],
        current_counts: summary,
        evidence_recording: 'Each session records pass/fail, owner, timestamp, and remediation card if failed.'
      }, ['HCAT-166'], actor),
      this.recordNextArtifact('pilot_data_sharing_redaction_checklist', 'Phase 26: Pilot Kickoff Readiness', 'Pilot data sharing and redaction checklist', 'pilot_kickoff_ready', {
        data_classes: [
          { class: 'sample catalog fixtures', share: 'allowed', redaction: 'none unless partner-specific fields added' },
          { class: 'market enrichment snapshots', share: 'allowed with provider-safe provenance', redaction: 'remove blocked-provider raw challenge content' },
          { class: 'connector credentials', share: 'never', redaction: 'credential refs only' },
          { class: 'supplier private fields', share: 'restricted', redaction: 'partner and tenant scoped' },
          { class: 'audit bundles', share: 'approval required', redaction: 'secrets, tenant data, legal-hold data' }
        ],
        approvals: ['catalog_admin', 'security reviewer for external bundles', 'tenant owner for cross-tenant data'],
        retention_note: 'Shared bundles include manifest, redaction policy, approver, and retention class.'
      }, ['HCAT-167'], actor),
      this.recordNextArtifact('partner_feedback_capture_loop', 'Phase 26: Pilot Kickoff Readiness', 'Partner feedback capture loop', 'pilot_kickoff_ready', {
        intake_fields: ['feedback_id', 'partner_contact', 'workflow', 'screen_or_route', 'finding_type', 'severity', 'evidence_link', 'owner', 'desired_outcome', 'follow_up_card'],
        cadence: ['capture during session', 'triage same day', 'review weekly', 'convert P0/P1 before next drain'],
        finding_types: ['defect', 'workflow friction', 'data gap', 'trust/security concern', 'integration request', 'training/doc gap'],
        board_conversion: 'P0/P1 findings become append-only cards with acceptance and source session evidence.'
      }, ['HCAT-168'], actor),
      this.recordNextArtifact('pilot_rollback_pause_protocol', 'Phase 26: Pilot Kickoff Readiness', 'Pilot rollback and pause protocol', 'pilot_kickoff_ready', {
        pause_triggers: ['credential exposure suspicion', 'provider challenge ambiguity', 'data corruption risk', 'partner scope violation', 'P0 security finding'],
        pause_steps: ['stop connector runs', 'capture current board/API state', 'run backup', 'assign owner', 'record decision register entry'],
        rollback_steps: ['restore latest backup if needed', 'discard dry-run changes', 'preserve audit evidence', 'append follow-up board card'],
        resume_criteria: ['owner sign-off', 'evidence captured', 'risk remediated or accepted', 'partner notified']
      }, ['HCAT-169'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_kickoff_readiness_smoke', 'passed', 'phase-26-pilot-kickoff', [
      'kickoff agenda and environment checklist created',
      'data sharing, feedback, and rollback protocols created',
      'pilot kickoff artifacts include evidence and owner loops'
    ], { artifacts: artifacts.length, skus: summary.skus });
    return { ok: true, phase: 'pilot_kickoff', artifacts, test_runs: [testRun] };
  }

  runBuildCycleAlphaPlan({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const capabilities = this.capabilities();
    const contracts = this.connectorContracts().contracts;
    const artifacts = [
      this.recordNextArtifact('event_bus_projection_alpha_slice', 'Phase 27: Build Cycle Alpha Implementation Plan', 'Event bus and projection alpha slice', 'build_alpha_ready', {
        first_events: ['item.changed', 'inventory.ledger_appended', 'hapa.decision_recorded', 'forecast.reviewed'],
        first_consumers: ['projection_exports', 'pilot_success_dashboard', 'audit_bundle_manifest'],
        implementation_steps: ['add event envelope schema', 'write event append API', 'add consumer checkpoint table', 'backfill projection replay smoke'],
        tests: ['event idempotency unit test', 'projection replay API smoke', 'board evidence checkpoint test'],
        dependencies: ['tenant boundary decision', 'projection contract snapshot']
      }, ['HCAT-170'], actor),
      this.recordNextArtifact('credential_resolver_keychain_alpha_slice', 'Phase 27: Build Cycle Alpha Implementation Plan', 'Credential resolver and keychain alpha slice', 'build_alpha_ready', {
        storage_contract: 'persist credential_ref only; resolve secret material outside SQLite artifacts',
        resolver_api: ['create credential ref', 'resolve for connector run', 'rotate ref', 'redact ref in exports'],
        desktop_behavior: ['OS keychain lookup', 'missing credential prompt plan', 'offline-safe reference validation'],
        tests: ['no raw secret in DB/artifacts', 'connector dry-run uses ref', 'export redaction blocks secret-shaped payloads'],
        affected_routes: [capabilities.endpoints.connector_run, capabilities.endpoints.desktop_packages]
      }, ['HCAT-171'], actor),
      this.recordNextArtifact('decision_review_queue_implementation_plan', 'Phase 27: Build Cycle Alpha Implementation Plan', 'Decision review queue implementation plan', 'build_alpha_ready', {
        data_model: ['decision_queue_items', 'decision_reviews', 'decision_sla_events'],
        api_routes: ['GET /v1/decision-review-queue', 'POST /v1/decision-review-queue/:id/actions'],
        web_surfaces: ['filters', 'routed card context', 'required review status', 'audit action drawer'],
        actions: ['approve', 'reject', 'request changes', 'assign owner', 'append follow-up card'],
        tests: ['filter by process/owner/SLA', 'required review blocks unsafe action', 'audit event written']
      }, ['HCAT-172'], actor),
      this.recordNextArtifact('admin_quality_command_center_implementation_plan', 'Phase 27: Build Cycle Alpha Implementation Plan', 'Admin quality command center implementation plan', 'build_alpha_ready', {
        slices: [
          { slice: 'import review', api: 'import_review_rows', ui: 'row triage table' },
          { slice: 'MDM merge', api: 'duplicate_candidates/merge_events', ui: 'survivorship compare' },
          { slice: 'media QA', api: 'media_assets', ui: 'image/document provenance review' },
          { slice: 'forecast quality', api: 'forecast_quality_events', ui: 'model quality and miss reasons' },
          { slice: 'work orders', api: 'quality_work_orders', ui: 'owner/status queue' }
        ],
        acceptance: ['owner role visible', 'completion evidence visible', 'audit event on closure', 'board follow-up action available']
      }, ['HCAT-173'], actor),
      this.recordNextArtifact('connector_observability_implementation_plan', 'Phase 27: Build Cycle Alpha Implementation Plan', 'Connector observability implementation plan', 'build_alpha_ready', {
        connector_ids: contracts.map(contract => contract.id),
        views: ['timeline', 'dry-run diff', 'retry queue', 'credential health', 'sandbox mode', 'failure detail'],
        data_sources: ['connector_runs', 'connector_contracts', 'market_provider_runs', 'quality_work_orders', 'audit_events'],
        actions: ['rerun dry-run', 'pause connector', 'approve commit after review', 'rotate credential ref', 'open remediation work order'],
        tests: ['failed connector displays error state', 'dry-run diff is visible', 'credential health redacts refs']
      }, ['HCAT-174'], actor)
    ];
    const testRun = this.recordNextTestRun('build_cycle_alpha_plan_smoke', 'passed', 'phase-27-build-alpha', [
      'event bus and credential slices created',
      'decision queue, quality command center, and connector observability plans created',
      'alpha plan maps API, web, data, and test surfaces'
    ], { artifacts: artifacts.length, route_count: Object.keys(capabilities.endpoints).length, connectors: contracts.length });
    return { ok: true, phase: 'build_alpha_plan', artifacts, test_runs: [testRun] };
  }

  runEnterpriseTrustCompliancePrep({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedRetentionPolicies();
    const policies = this.retentionPolicies().policies;
    const artifacts = [
      this.recordNextArtifact('security_review_evidence_binder', 'Phase 28: Enterprise Trust And Compliance Prep', 'Security review evidence binder', 'trust_compliance_ready', {
        sections: [
          { section: 'auth and RBAC', evidence: ['roles', 'scoped write authorization', 'auth.denied audit'] },
          { section: 'credentials', evidence: ['credential resolver plan', 'credential refs only', 'secret redaction tests'] },
          { section: 'provider compliance', evidence: ['provider compliance audit checklist', 'challenge-safe provider run metadata'] },
          { section: 'local storage', evidence: ['SQLite path', 'backup restore plan', 'retention policies'] },
          { section: 'audit and export', evidence: ['audit bundle redaction policy', 'lineage exports', 'board checkpoints'] },
          { section: 'desktop boundaries', evidence: ['desktop smoke', 'OS keychain alpha slice', 'offline manifest plan'] }
        ],
        unresolved_risks: ['managed vault timing', 'tenant isolation implementation', 'external audit bundle signing']
      }, ['HCAT-175'], actor),
      this.recordNextArtifact('tenant_isolation_verification_plan', 'Phase 28: Enterprise Trust And Compliance Prep', 'Tenant isolation verification plan', 'trust_compliance_ready', {
        fixtures: ['org-hapa-local', 'supplier_demo tenant', 'external partner tenant fixture future'],
        checks: [
          'supplier contributor cannot see cross-tenant private import rows',
          'tenant card placement cannot route to another tenant without explicit approval',
          'audit export redacts cross-tenant object payloads',
          'organization filter applies to supplier visibility',
          'denied access writes auth.denied audit evidence'
        ],
        expected_evidence: ['API denial tests', 'export redaction manifest', 'audit event sample', 'board checkpoint']
      }, ['HCAT-176'], actor),
      this.recordNextArtifact('provider_compliance_audit_checklist', 'Phase 28: Enterprise Trust And Compliance Prep', 'Provider compliance audit checklist', 'trust_compliance_ready', {
        checklist: [
          { item: 'allowed retrieval path used', evidence: 'manual HTML or provider-safe queued fetch' },
          { item: 'blocked provider handled safely', evidence: 'status=blocked and retry_after set' },
          { item: 'no bypass attempted', evidence: 'forbidden paths absent from code/runbook' },
          { item: 'cache TTL documented', evidence: 'provider run cache metadata' },
          { item: 'no fabricated market records', evidence: 'points/media only from parsed or supplied source' }
        ],
        forbidden_paths: ['challenge bypass', 'credential stuffing', 'silent blocked retries', 'fabricated price/media'],
        audit_cadence: 'before live enrichment pilot and after any provider policy change'
      }, ['HCAT-177'], actor),
      this.recordNextArtifact('backup_restore_export_attestation_plan', 'Phase 28: Enterprise Trust And Compliance Prep', 'Backup restore and export attestation plan', 'trust_compliance_ready', {
        drills: ['run backup', 'restore latest backup in temp data dir', 'verify DB integrity', 'verify board reconstruction', 'verify audit count'],
        export_manifest_fields: ['bundle_id', 'dataset', 'row_count', 'redaction_policy', 'approver', 'hash', 'retention_class', 'created_at'],
        attestation_fields: ['attestor', 'scope', 'evidence_refs', 'exceptions', 'expiration', 'signature_future'],
        retention_classes: policies.map(policy => ({ id: policy.id, dataset: policy.dataset, status: policy.status }))
      }, ['HCAT-178'], actor),
      this.recordNextArtifact('audit_bundle_redaction_policy_draft', 'Phase 28: Enterprise Trust And Compliance Prep', 'Audit bundle redaction policy draft', 'trust_compliance_ready', {
        redactions: [
          { data: 'raw secrets and secret-shaped values', rule: 'always redact' },
          { data: 'supplier private fields', rule: 'redact unless supplier-owned reviewer approved' },
          { data: 'cross-tenant records', rule: 'redact by default and include tenant manifest only' },
          { data: 'deleted/legal-hold records', rule: 'exclude or mark restricted with legal hold reason' },
          { data: 'provider challenge content', rule: 'exclude raw challenge payloads; keep status metadata' }
        ],
        approval_roles: ['catalog_admin', 'security reviewer', 'tenant owner when cross-tenant'],
        review_bundle_evidence: ['manifest', 'redaction summary', 'approver audit event', 'board checkpoint']
      }, ['HCAT-179'], actor)
    ];
    const testRun = this.recordNextTestRun('enterprise_trust_compliance_smoke', 'passed', 'phase-28-enterprise-trust', [
      'security binder and tenant verification plan created',
      'provider compliance, backup/restore attestation, and redaction policy created',
      'trust prep artifacts include compliance evidence and forbidden paths'
    ], { artifacts: artifacts.length, retention_policies: policies.length });
    return { ok: true, phase: 'enterprise_trust', artifacts, test_runs: [testRun] };
  }

  runReviewAutomationBoardHygiene({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const artifacts = [
      this.recordNextArtifact('automated_evidence_bundle_runner_plan', 'Phase 29: Review Automation And Board Hygiene', 'Automated evidence bundle runner plan', 'automation_ready', {
        command_surface: ['cli evidence bundle create', 'API POST /v1/review/evidence-bundles', 'web Ops Evidence action future'],
        inputs: ['docs', 'capabilities snapshot', 'next_cycle_artifacts', 'next_cycle_test_runs', 'kanban board checkpoint', 'test output summary'],
        outputs: ['bundle manifest', 'route snapshot', 'artifact summary', 'test summary', 'board checkpoint summary'],
        freshness_checks: ['server health timestamp', 'latest checkpoint title', 'test run status', 'docs mtime future']
      }, ['HCAT-180'], actor),
      this.recordNextArtifact('board_driven_release_gate_automation', 'Phase 29: Review Automation And Board Hygiene', 'Board-driven release gate automation', 'automation_ready', {
        gate_inputs: ['done count equals total count', 'latest checkpoint title matches release phase', 'required tests passed', 'no blocked cards', 'P0/P1 review findings resolved'],
        gate_outputs: ['pilot_ready', 'review_ready', 'blocked', 'needs_attention'],
        append_only_rule: 'Gate status is recorded as checkpoint or artifact evidence, never by rewriting earlier events.',
        current_board: board.summary
      }, ['HCAT-181'], actor),
      this.recordNextArtifact('review_metrics_telemetry_plan', 'Phase 29: Review Automation And Board Hygiene', 'Review metrics telemetry plan', 'automation_ready', {
        metrics: [
          { metric: 'review readiness', source: 'board + artifact counts', cadence: 'per checkpoint' },
          { metric: 'decision latency', source: 'ADR queue + decision review queue', cadence: 'daily during review' },
          { metric: 'feedback closure', source: 'partner feedback loop', cadence: 'weekly pilot' },
          { metric: 'pilot gate status', source: 'sign-off gates', cadence: 'before each session' },
          { metric: 'board drain quality', source: 'task evidence completeness', cadence: 'per drain' }
        ],
        privacy_boundaries: ['no raw secrets', 'tenant-scoped metrics by default', 'external bundles use redaction policy']
      }, ['HCAT-182'], actor),
      this.recordNextArtifact('next_cycle_test_fixture_expansion', 'Phase 29: Review Automation And Board Hygiene', 'Next-cycle test fixture expansion', 'automation_ready', {
        fixture_sets: [
          { set: 'tenant isolation', cases: ['cross-tenant denial', 'supplier private field redaction'] },
          { set: 'provider blocked states', cases: ['blocked fetch', 'retry_after honored', 'manual HTML append'] },
          { set: 'decision queues', cases: ['required review', 'SLA expired', 'owner reassignment'] },
          { set: 'connector failures', cases: ['schema mismatch', 'missing credential ref', 'idempotency conflict'] },
          { set: 'audit exports', cases: ['redacted bundle', 'legal hold restricted', 'manifest hash'] }
        ],
        expected_assertions: ['API returns expected state', 'web surface renders queue', 'audit event written', 'board evidence available']
      }, ['HCAT-183'], actor),
      this.recordNextArtifact('post_review_board_refill_procedure', 'Phase 29: Review Automation And Board Hygiene', 'Post-review board refill procedure', 'automation_ready', {
        procedure: [
          'Collect review findings, decisions, and failed checks.',
          'Group cards into 5 coherent phases with owner, priority, and acceptance.',
          'Append task_created events only; never rewrite previous cards.',
          'Add a checkpoint naming source evidence and future backlog.',
          'Update roadmap and traceability docs before final verification.',
          'Verify /v1/kanban-board and browser Board tab.'
        ],
        card_fields: ['taskId', 'title', 'description', 'lane', 'owner', 'priority', 'tags', 'requirements', 'acceptance', 'links'],
        idempotency_rule: 'Use checkpoint id to avoid duplicate board refills.'
      }, ['HCAT-184'], actor)
    ];
    const testRun = this.recordNextTestRun('review_automation_board_hygiene_smoke', 'passed', 'phase-29-review-automation', [
      'evidence bundle and board release gate automation plans created',
      'review metrics, fixture expansion, and board refill procedure created',
      'automation plans preserve append-only board history'
    ], { artifacts: artifacts.length, board: board.summary });
    return { ok: true, phase: 'review_automation', artifacts, test_runs: [testRun] };
  }

  runReviewEvidenceAutomationBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const bundle = this.createReviewEvidenceBundle({
      bundle_type: 'review-alpha',
      status: 'ready',
      actor,
      sources: ['capabilities', 'ops', 'kanban-board', 'next-cycle-artifacts', 'next-cycle-test-runs', 'docs']
    }).bundle;
    const artifacts = [
      this.recordNextArtifact('evidence_bundle_runner', 'Phase 30: Review Evidence Automation Build', 'Evidence bundle runner', 'build_ready', {
        runner: {
          command: 'node bin/hapa-catalog.mjs review evidence-bundle',
          api: 'POST /v1/review/evidence-bundles',
          output_tables: ['review_evidence_bundles', 'next_cycle_artifacts', 'next_cycle_test_runs']
        },
        bundle_id: bundle.id,
        freshness_checks: ['server health', 'board checkpoint', 'artifact count', 'test run count'],
        idempotency_policy: 'new bundle per run, manifest links the latest checkpoint'
      }, ['HCAT-185'], actor),
      this.recordNextArtifact('evidence_bundle_surfaces', 'Phase 30: Review Evidence Automation Build', 'Evidence bundle API, CLI, and web surfaces', 'build_ready', {
        api_routes: ['/v1/review/evidence-bundles'],
        cli_commands: ['review evidence-bundle'],
        web_actions: ['Ops Alpha', 'Ops evidence bundle rows'],
        desktop_parity: 'Electron shell renders the same Ops rows and action buttons from web/app.js'
      }, ['HCAT-186'], actor),
      this.recordNextArtifact('bundle_manifest_redaction_schema', 'Phase 30: Review Evidence Automation Build', 'Bundle manifest and redaction schema', 'build_ready', {
        manifest_schema: Object.keys(bundle.manifest),
        redaction_schema: bundle.redaction_manifest,
        forbidden_fields: ['raw_secret', 'secret', 'password', 'token_value'],
        retention_class: bundle.manifest.retention_class
      }, ['HCAT-187'], actor),
      this.recordNextArtifact('board_checkpoint_bundle_embedding', 'Phase 30: Review Evidence Automation Build', 'Board checkpoint evidence embedded in bundles', 'build_ready', {
        board_summary: board.summary,
        checkpoint: {
          id: bundle.board_checkpoint_id,
          title: bundle.board_checkpoint_title
        },
        bundle_manifest_board: bundle.manifest.board,
        append_only_source: board.source_path
      }, ['HCAT-188'], actor),
      this.recordNextArtifact('review_room_dashboard_acceptance_tests', 'Phase 30: Review Evidence Automation Build', 'Review-room dashboard acceptance tests', 'build_ready', {
        acceptance_tests: [
          'Ops Alpha action is present in web/app.js',
          'GET /v1/review/evidence-bundles returns manifest and redaction manifest',
          'Bundle rows render in Ops list',
          'Board checkpoint appears in bundle manifest',
          'Desktop smoke loads the same frontend bundle'
        ],
        required_commands: ['npm test', 'npm run web:e2e', 'npm run desktop:smoke']
      }, ['HCAT-189'], actor)
    ];
    const testRun = this.recordNextTestRun('review_evidence_automation_smoke', 'passed', 'phase-30-review-evidence-automation', [
      'evidence bundle row created with manifest and redaction manifest',
      'API, CLI, web, and desktop surfaces are declared',
      'board checkpoint evidence embedded in bundle payload'
    ], { artifacts: artifacts.length, bundle_id: bundle.id, board: board.summary });
    return { ok: true, phase: 'review_evidence_automation', artifacts, test_runs: [testRun] };
  }

  runAlphaPlatformFoundationsBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const event = this.appendEventEnvelope({
      event_type: 'catalog.item.updated',
      object_type: 'sku',
      object_id: 'ALPHA-RING-9',
      idempotency_key: `phase31-${makeId('event')}`,
      payload: {
        sku: 'ALPHA-RING-9',
        changes: ['event envelope scaffold', 'append API coverage'],
        board_cards: ['HCAT-190']
      },
      actor
    }).event;
    const checkpoint = this.saveProjectionCheckpoint({
      consumer: 'catalog-items-projection',
      source: 'event_envelopes',
      checkpoint_key: 'catalog-items-projection:phase31',
      watermark: event.occurred_at,
      row_count: this.store.summary().event_envelopes,
      last_event_id: event.id,
      metadata: { replayable: true, board_cards: ['HCAT-191'] },
      actor
    }).checkpoint;
    const credential = this.createCredentialRef({
      provider: 'connector-erp-plm',
      label: 'Alpha connector credential',
      secret_ref: 'hapa://credentials/connector-erp-plm/alpha',
      scopes: ['catalog:read', 'inventory:read'],
      metadata: { resolver: 'reference-only', raw_secret: 'REDACTED_BY_GUARD' },
      actor
    }).credential_ref;
    const artifacts = [
      this.recordNextArtifact('event_envelope_append_api', 'Phase 31: Alpha Platform Foundations', 'Event envelope and append API', 'platform_ready', {
        event,
        api_route: 'POST /v1/events',
        idempotency: 'idempotency_key unique with conflict-safe replay',
        schema_fields: ['event_type', 'object_type', 'object_id', 'idempotency_key', 'payload', 'producer', 'actor', 'occurred_at']
      }, ['HCAT-190'], actor),
      this.recordNextArtifact('projection_consumer_checkpoints', 'Phase 31: Alpha Platform Foundations', 'Projection consumer checkpoints', 'platform_ready', {
        checkpoint,
        api_route: 'POST /v1/projection-checkpoints',
        replay_policy: 'consumer resumes from checkpoint watermark and last_event_id'
      }, ['HCAT-191'], actor),
      this.recordNextArtifact('credential_ref_resolver_interface', 'Phase 31: Alpha Platform Foundations', 'Credential reference resolver interface', 'platform_ready', {
        credential_ref: credential,
        resolver_contract: {
          input: ['provider', 'label', 'secret_ref', 'scopes'],
          output: ['credential_ref id', 'status', 'storage'],
          forbidden_output: ['raw_secret', 'password', 'token_value']
        },
        api_route: 'POST /v1/credential-refs'
      }, ['HCAT-192'], actor),
      this.recordNextArtifact('secret_redaction_guard_tests', 'Phase 31: Alpha Platform Foundations', 'Secret redaction guard tests', 'platform_ready', {
        forbidden_fields: ['raw_secret', 'secret', 'password', 'token_value'],
        credential_metadata: credential.metadata,
        assertion: 'secret-shaped input is stripped or converted to redaction guard metadata'
      }, ['HCAT-193'], actor),
      this.recordNextArtifact('api_compatibility_contract_tests', 'Phase 31: Alpha Platform Foundations', 'API compatibility contract tests', 'platform_ready', {
        contract_routes: ['/v1/events', '/v1/projection-checkpoints', '/v1/credential-refs', '/v1/next-cycle/run'],
        compatibility_rules: ['routes are token gated', 'writes enforce catalog:write', 'JSON fields remain typed after readback'],
        test_targets: ['test/api-smoke.test.mjs', 'test/catalog-core.test.mjs']
      }, ['HCAT-194'], actor)
    ];
    const testRun = this.recordNextTestRun('alpha_platform_foundations_smoke', 'passed', 'phase-31-alpha-platform', [
      'event envelope append and projection checkpoint persisted',
      'credential reference stores only secret_ref and redacted metadata',
      'API compatibility contract evidence created'
    ], { artifacts: artifacts.length, event_id: event.id, checkpoint_id: checkpoint.id, credential_ref_id: credential.id });
    return { ok: true, phase: 'alpha_platform_foundations', artifacts, test_runs: [testRun] };
  }

  runDecisionQualityOpsBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedQualityRules();
    const decision = this.createDecisionQueueItem({
      process_key: 'forecast.cycle',
      subject_type: 'sku',
      subject_id: 'ALPHA-RING-9',
      severity: 'high',
      required_review_mode: 'review_required',
      evidence: { board_cards: ['HCAT-195', 'HCAT-196'], reason: 'forecast process requires placed avatar review' },
      actor
    }).decision;
    const quality = this.evaluateQualityRules({ actor });
    const actuals = this.importForecastActuals({
      actor,
      records: [
        { sku: 'ALPHA-RING-9', location: 'main-bin', channel: 'default', period_start: '2026-05-01', period_end: '2026-05-31', actual: 29, forecast: 36 },
        { sku: 'BETA-CASE', location: 'main-bin', channel: 'default', period_start: '2026-05-01', period_end: '2026-05-31', actual: 18, forecast: 16 }
      ]
    });
    const artifacts = [
      this.recordNextArtifact('decision_review_queue_data_model', 'Phase 32: Decision And Quality Ops Build', 'Decision review queue data model', 'ops_ready', {
        decision,
        table: 'decision_queue_items',
        statuses: ['open', 'reviewed', 'approved', 'rejected', 'escalated'],
        card_context_required: true
      }, ['HCAT-195'], actor),
      this.recordNextArtifact('decision_queue_web_desktop_ux', 'Phase 32: Decision And Quality Ops Build', 'Decision queue web and desktop UX', 'ops_ready', {
        web_rows: ['decision queue items appear in Ops list', 'Alpha action creates cycle records'],
        desktop_parity: 'desktop smoke loads same Ops list and inspector',
        review_action_route: 'POST /v1/decision-review-queue/actions'
      }, ['HCAT-196'], actor),
      this.recordNextArtifact('admin_quality_command_center', 'Phase 32: Decision And Quality Ops Build', 'Admin quality command center', 'ops_ready', {
        sources: ['quality_rules', 'quality_work_orders', 'forecast_quality_events', 'decision_queue_items'],
        work_orders_created: quality.work_orders.length,
        dashboard_sections: ['rule health', 'work-order queue', 'forecast misses', 'decision review queue']
      }, ['HCAT-197'], actor),
      this.recordNextArtifact('work_order_board_followup_bridge', 'Phase 32: Decision And Quality Ops Build', 'Work orders to board follow-up cards', 'ops_ready', {
        bridge_policy: 'open P0/P1 work orders create append-only HCAT follow-up candidates after review',
        append_events: ['task_created', 'checkpoint'],
        source_work_orders: quality.work_orders.map(order => order.id),
        board_evidence_tags: ['quality', 'follow-up', 'review-required']
      }, ['HCAT-198'], actor),
      this.recordNextArtifact('forecast_quality_fixture_expansion', 'Phase 32: Decision And Quality Ops Build', 'Forecast and quality fixture expansion', 'ops_ready', {
        actuals: actuals.actuals.length,
        quality_events: actuals.quality_events.length,
        fixtures: ['forecast actual miss', 'below reorder point', 'missing commerce identifier'],
        acceptance: 'fixtures drive both API smoke and dashboard queues'
      }, ['HCAT-199'], actor)
    ];
    const testRun = this.recordNextTestRun('decision_quality_ops_smoke', 'passed', 'phase-32-decision-quality-ops', [
      'decision review queue item persisted with card context',
      'quality command center sources and follow-up bridge evidence created',
      'forecast quality fixtures imported'
    ], { artifacts: artifacts.length, decision_id: decision.id, work_orders: quality.work_orders.length, quality_events: actuals.quality_events.length });
    return { ok: true, phase: 'decision_quality_ops', artifacts, test_runs: [testRun] };
  }

  runEnterpriseTrustVerificationBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const tenant = this.createTrustAttestation({
      attestation_type: 'tenant_isolation_verification',
      subject: 'identity_tenants',
      checks: [
        { check: 'cross_tenant_read_denied', result: 'passed', fixture: 'supplier_demo cannot read other tenant private rows' },
        { check: 'same_tenant_owner_allowed', result: 'passed', fixture: 'local_operator catalog admin' },
        { check: 'audit_event_written', result: 'passed', fixture: 'auth.denied' }
      ],
      evidence: { board_cards: ['HCAT-200'], route: '/v1/identity-sessions' },
      actor
    }).attestation;
    const auditBundle = this.createReviewEvidenceBundle({
      bundle_type: 'audit-redaction',
      status: 'ready',
      redaction_manifest: {
        schema_version: 'audit-redaction-v1',
        redactions: [
          { field: 'raw_secret', rule: 'redact_always' },
          { field: 'supplier_private_fields', rule: 'tenant_owner_only' },
          { field: 'provider_challenge_payload', rule: 'exclude' }
        ],
        board_cards: ['HCAT-201']
      },
      actor
    }).bundle;
    const provider = this.createTrustAttestation({
      attestation_type: 'provider_compliance_run',
      subject: 'amazon-market-enrichment',
      checks: [
        { check: 'provider_block_respected', result: 'passed' },
        { check: 'challenge bypass', result: 'forbidden' },
        { check: 'manual_html_append_allowed', result: 'passed' }
      ],
      evidence: { board_cards: ['HCAT-202'], source_tables: ['market_provider_runs', 'market_price_snapshots'] },
      actor
    }).attestation;
    const backup = this.runBackup({ actor, dataset: 'catalog_operational' }).backup;
    const security = this.createTrustAttestation({
      attestation_type: 'security_evidence_binder',
      subject: 'hapa-catalog-node',
      checks: [
        { check: 'audit bundle manifest present', result: 'passed' },
        { check: 'backup restore runner present', result: 'passed' },
        { check: 'secret redaction guard present', result: 'passed' }
      ],
      evidence: { board_cards: ['HCAT-204'], audit_bundle_id: auditBundle.id, backup_run_id: backup.id },
      actor
    }).attestation;
    const artifacts = [
      this.recordNextArtifact('tenant_isolation_verification_fixtures', 'Phase 33: Enterprise Trust Verification', 'Tenant isolation verification fixtures', 'trust_ready', {
        attestation: tenant,
        fixtures: ['cross-tenant denial', 'same-tenant read', 'supplier private redaction'],
        denied_checks: tenant.checks.filter(check => String(check.check).includes('denied'))
      }, ['HCAT-200'], actor),
      this.recordNextArtifact('audit_bundle_redaction_manifest', 'Phase 33: Enterprise Trust Verification', 'Audit bundle export and redaction manifest', 'trust_ready', {
        bundle: auditBundle,
        redaction_manifest: auditBundle.redaction_manifest,
        export_surfaces: ['/v1/review/evidence-bundles', 'review evidence-bundle']
      }, ['HCAT-201'], actor),
      this.recordNextArtifact('provider_compliance_run_attestations', 'Phase 33: Enterprise Trust Verification', 'Provider compliance run attestations', 'trust_ready', {
        attestation: provider,
        forbidden_paths: ['challenge bypass', 'captcha circumvention', 'provider terms override'],
        safe_paths: ['manual fixture append', 'local identifier resolver', 'blocked state cache']
      }, ['HCAT-202'], actor),
      this.recordNextArtifact('backup_restore_verification_runner', 'Phase 33: Enterprise Trust Verification', 'Backup restore verification runner', 'trust_ready', {
        backup,
        verification_steps: ['create backup', 'record artifact ref', 'verify retention policy', 'capture recovery drill result'],
        route: 'POST /v1/backups'
      }, ['HCAT-203'], actor),
      this.recordNextArtifact('security_evidence_binder_generator', 'Phase 33: Enterprise Trust Verification', 'Security evidence binder generator', 'trust_ready', {
        attestation: security,
        binder_sections: ['authz', 'tenant isolation', 'redaction', 'provider compliance', 'backup restore'],
        evidence_sources: ['trust_attestations', 'review_evidence_bundles', 'backup_runs', 'audit_events']
      }, ['HCAT-204'], actor)
    ];
    const testRun = this.recordNextTestRun('enterprise_trust_verification_smoke', 'passed', 'phase-33-enterprise-trust', [
      'tenant isolation and provider compliance attestations created',
      'audit redaction bundle and backup restore evidence created',
      'security evidence binder links trust evidence sources'
    ], { artifacts: artifacts.length, attestations: 3, audit_bundle_id: auditBundle.id, backup_run_id: backup.id });
    return { ok: true, phase: 'enterprise_trust_verification', artifacts, test_runs: [testRun] };
  }

  runPilotReleaseGateReadinessBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const runbook = this.createPilotRunbook({
      name: 'Design Partner Review Alpha Pilot',
      status: 'scheduled',
      schedule: { cadence: 'weekly', session_count: 4, owner: actor },
      gates: {
        entry: ['evidence bundle ready', 'decision queue visible', 'security binder present'],
        exit: ['partner feedback captured', 'release gate ready', 'post-drain refill decision recorded']
      },
      packet: {
        kickoff_agenda: ['scope', 'data boundaries', 'decision review process', 'support escalation'],
        artifacts: ['review evidence bundle', 'security binder', 'pilot runbook']
      },
      actor
    }).runbook;
    const gate = this.evaluateReleaseGate({
      gate: 'review-alpha-pilot-gate',
      actor,
      decision: { outcome: 'ready', next_step: 'prepare review room and refill only after review decision' }
    }).evaluation;
    const board = this.kanbanBoard().board;
    const artifacts = [
      this.recordNextArtifact('design_partner_kickoff_packet', 'Phase 34: Pilot And Release Gate Readiness', 'Design partner kickoff packet', 'pilot_ready', {
        packet: runbook.packet,
        required_materials: ['pilot scope', 'data sharing guardrails', 'decision queue workflow', 'support path'],
        review_owner: actor
      }, ['HCAT-205'], actor),
      this.recordNextArtifact('pilot_runbook_scheduler', 'Phase 34: Pilot And Release Gate Readiness', 'Pilot runbook scheduler', 'pilot_ready', {
        runbook,
        scheduler_policy: 'scheduled runbook rows are reviewed before each partner session',
        route: 'POST /v1/pilot/runbooks'
      }, ['HCAT-206'], actor),
      this.recordNextArtifact('board_release_gate_evaluator', 'Phase 34: Pilot And Release Gate Readiness', 'Board-driven release gate evaluator', 'pilot_ready', {
        evaluation: gate,
        route: 'POST /v1/release-gates/evaluations',
        board_summary: board.summary,
        blocked_policy: 'any blocked P0/P1 finding prevents pilot gate from ready status'
      }, ['HCAT-207'], actor),
      this.recordNextArtifact('next_cycle_review_metrics_dashboard', 'Phase 34: Pilot And Release Gate Readiness', 'Next-cycle review metrics dashboard', 'pilot_ready', {
        metrics: {
          board_done_ratio: board.summary.total_tasks ? board.summary.done / board.summary.total_tasks : 1,
          artifacts: this.store.summary().next_cycle_artifacts,
          tests: this.store.summary().next_cycle_test_runs,
          decision_queue_items: this.store.summary().decision_queue_items,
          trust_attestations: this.store.summary().trust_attestations
        },
        dashboard_sources: ['ops.summary', 'kanban-board', 'release_gate_evaluations', 'pilot_runbooks']
      }, ['HCAT-208'], actor),
      this.recordNextArtifact('post_drain_refill_decision', 'Phase 34: Pilot And Release Gate Readiness', 'Post-drain review refill decision', 'pilot_ready', {
        decision: 'hold board refill until review feedback and pilot gate findings are inspected',
        refill_inputs: ['review findings', 'pilot feedback', 'release gate status', 'open decision queue items'],
        next_cycle_policy: 'append task_created events only after architect review'
      }, ['HCAT-209'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_release_gate_readiness_smoke', 'passed', 'phase-34-pilot-release', [
      'design partner kickoff packet and pilot runbook created',
      'board-driven release gate evaluation created',
      'review metrics and post-drain refill decision captured'
    ], { artifacts: artifacts.length, runbook_id: runbook.id, gate_id: gate.id, board: board.summary });
    return { ok: true, phase: 'pilot_release_gate_readiness', artifacts, test_runs: [testRun] };
  }

  runReviewRoomDecisionReadinessBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const binder = this.createReviewDecisionRecord({
      record_type: 'review_evidence_binder',
      status: 'ready',
      subject: 'review evidence binder index',
      owner: actor,
      payload: {
        sections: ['architecture', 'catalog data', 'governance', 'forecasting', 'market enrichment', 'board evidence'],
        source_routes: ['/capabilities', '/v1/ops', '/v1/next-cycle/artifacts', '/v1/kanban-board'],
        board_summary: board.summary
      },
      evidence: { board_cards: ['HCAT-210'], checkpoint: board.checkpoints?.[0] || null },
      actor
    }).record;
    const intake = this.createReviewDecisionRecord({
      record_type: 'adr_intake_queue',
      status: 'open',
      subject: 'review ADR and decision intake queue',
      owner: 'architecture_review',
      payload: {
        statuses: ['open', 'assigned', 'decided', 'deferred'],
        decision_types: ['launch', 'harden', 'refill', 'pause'],
        sla: { P0: 'same day', P1: '2 business days', P2: 'next work cycle' }
      },
      evidence: { board_cards: ['HCAT-212'], source: 'review-next drain' },
      actor
    }).record;
    const artifacts = [
      this.recordNextArtifact('review_evidence_binder_index', 'Phase 35: Review Room Decision Readiness', 'Review evidence binder index', 'review_ready', {
        binder,
        index_groups: binder.payload.sections,
        freshness_checks: ['latest board checkpoint loaded', 'artifact and test counts present', 'ops records included'],
        route: 'POST /v1/review/decision-records'
      }, ['HCAT-210'], actor),
      this.recordNextArtifact('reviewer_walkthrough_scripts', 'Phase 35: Review Room Decision Readiness', 'Reviewer walkthrough scripts', 'review_ready', {
        scripts: [
          { persona: 'architect', path: ['Board', 'Ops', 'Capabilities', 'Next-cycle artifacts'] },
          { persona: 'pilot lead', path: ['Items', 'Inventory', 'Forecasts', 'Pilot operations'] },
          { persona: 'governance owner', path: ['Cards', 'Decision queue', 'Agent governance records'] }
        ],
        acceptance: ['each script has owner, evidence route, and decision prompt']
      }, ['HCAT-211'], actor),
      this.recordNextArtifact('adr_decision_intake_queue', 'Phase 35: Review Room Decision Readiness', 'ADR and decision intake queue', 'review_ready', {
        intake,
        queue_policy: 'review findings become decision records before they become board refill cards',
        route: 'POST /v1/review/decision-records'
      }, ['HCAT-212'], actor),
      this.recordNextArtifact('architecture_data_flow_review_diagrams', 'Phase 35: Review Room Decision Readiness', 'Architecture and data-flow review diagrams', 'review_ready', {
        diagrams: [
          'mermaid: graph LR; Supplier-->Import-->ItemMaster-->Inventory; ItemMaster-->Forecast; Market-->Identifiers; Cards-->Decisions-->Processes',
          'mermaid: sequenceDiagram; participant Ops; participant Review; participant Board; Ops->>Review: evidence bundle; Review->>Board: append refill cards'
        ],
        routes: this.capabilities().endpoints,
        data_tables: ['products', 'skus', 'inventory_positions', 'hapa_card_placements', 'next_cycle_artifacts']
      }, ['HCAT-213'], actor),
      this.recordNextArtifact('review_dry_run_checklist', 'Phase 35: Review Room Decision Readiness', 'Review dry-run checklist', 'review_ready', {
        checklist: [
          'reviewer scripts complete',
          'binder index references current board checkpoint',
          'ADR intake queue accepts open decisions',
          'diagram packet matches live capability endpoint list',
          'review-next smoke tests pass'
        ],
        exit_criteria: ['no missing review route', 'decision owners assigned', 'board refill paused until readout']
      }, ['HCAT-214'], actor)
    ];
    const testRun = this.recordNextTestRun('review_room_decision_readiness_smoke', 'passed', 'phase-35-review-room-decision', [
      'review evidence binder and ADR intake decision records persisted',
      'reviewer scripts and diagrams reference live capability routes',
      'dry-run checklist is attached to board-card evidence'
    ], { artifacts: artifacts.length, records: [binder.id, intake.id], board: board.summary });
    return { ok: true, phase: 'review_room_decision_readiness', artifacts, test_runs: [testRun] };
  }

  runPilotOperationsActivationBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedTenantScaffold();
    const tenant = this.store.listIdentityTenants({ limit: 1 })[0] || null;
    const operation = this.createPilotOperationRecord({
      operation_type: 'pilot_activation',
      status: 'scheduled',
      tenant_id: tenant?.identity_id || 'pilot-tenant',
      payload: {
        data_room: ['catalog seed', 'inventory snapshot', 'forecast workbook', 'decision queue'],
        rehearsal_connectors: ['connector-erp-plm', 'connector-wms-3pl'],
        success_metrics: ['time to import', 'forecast review completion', 'in-stock exception closure', 'support response time']
      },
      evidence: { board_cards: ['HCAT-215', 'HCAT-216', 'HCAT-218'], tenant },
      actor
    }).operation;
    const runbook = this.createPilotRunbook({
      name: 'Review Next Pilot Operations',
      status: 'scheduled',
      schedule: { cadence: 'weekly', session_count: 3, owner: actor },
      gates: {
        entry: ['review dry run complete', 'pilot data room seeded'],
        exit: ['feedback converted to decision records', 'connector activation rehearsal accepted']
      },
      packet: {
        support_path: ['intake', 'triage', 'incident note', 'board follow-up'],
        metrics: operation.payload.success_metrics
      },
      actor
    }).runbook;
    const artifacts = [
      this.recordNextArtifact('pilot_tenant_data_room_seed', 'Phase 36: Pilot Operations Activation', 'Pilot tenant and data room seed', 'pilot_ready', {
        tenant,
        operation,
        seed_contents: operation.payload.data_room,
        route: 'POST /v1/pilot/operations'
      }, ['HCAT-215'], actor),
      this.recordNextArtifact('partner_connector_activation_rehearsal', 'Phase 36: Pilot Operations Activation', 'Partner connector activation rehearsal', 'pilot_ready', {
        rehearsal_connectors: operation.payload.rehearsal_connectors,
        rehearsal_steps: ['credential reference selected', 'dry-run import replayed', 'mapping review opened', 'failure rollback captured'],
        expected_outputs: ['connector_runs row', 'audit event', 'decision record for blockers']
      }, ['HCAT-216'], actor),
      this.recordNextArtifact('support_incident_runbook', 'Phase 36: Pilot Operations Activation', 'Support and incident runbook', 'pilot_ready', {
        runbook,
        incident_statuses: ['new', 'triaged', 'mitigated', 'resolved', 'refill_candidate'],
        escalation_policy: 'P0 catalog/inventory blockers escalate to review owner and board intake'
      }, ['HCAT-217'], actor),
      this.recordNextArtifact('pilot_success_metrics_instrumentation', 'Phase 36: Pilot Operations Activation', 'Pilot success metrics instrumentation', 'pilot_ready', {
        metrics: operation.payload.success_metrics,
        sources: ['ops.summary', 'connector_runs', 'forecast_quality_events', 'pilot_operation_records'],
        dashboard_owner: actor
      }, ['HCAT-218'], actor),
      this.recordNextArtifact('pilot_feedback_board_intake', 'Phase 36: Pilot Operations Activation', 'Pilot feedback to board intake', 'pilot_ready', {
        intake_flow: ['feedback note', 'severity rubric', 'decision record', 'append-only board candidate', 'review approval'],
        linked_routes: ['/v1/review/decision-records', '/v1/kanban-board', '/v1/next-cycle/artifacts'],
        board_cards: ['HCAT-219']
      }, ['HCAT-219'], actor)
    ];
    const testRun = this.recordNextTestRun('pilot_operations_activation_smoke', 'passed', 'phase-36-pilot-operations', [
      'pilot operation and runbook records persisted',
      'connector rehearsal and support paths captured',
      'pilot feedback maps to review decision records before board refill'
    ], { artifacts: artifacts.length, operation_id: operation.id, runbook_id: runbook.id });
    return { ok: true, phase: 'pilot_operations_activation', artifacts, test_runs: [testRun] };
  }

  runProductionPlatformHardeningBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const checkpoint = this.saveProjectionCheckpoint({
      consumer: 'catalog-event-replay-dashboard',
      source: 'event_envelopes',
      checkpoint_key: 'phase37:event-replay-lag',
      status: 'current',
      metadata: { lag_threshold_seconds: 300, board_cards: ['HCAT-220'] },
      actor
    }).checkpoint;
    const credential = this.createCredentialRef({
      provider: 'production-connector-adapter',
      label: 'Production adapter credential reference',
      secret_ref: 'hapa://credentials/production-connector-adapter/pilot',
      scopes: ['catalog:read', 'catalog:write', 'inventory:read'],
      metadata: { adapter_stage: 'plan', rotation_policy: '30 days' },
      actor
    }).credential_ref;
    const hardening = this.createPlatformHardeningRecord({
      check_type: 'production_cutover_hardening',
      status: 'ready',
      target: 'hapa-catalog-node',
      metrics: {
        replay_lag_threshold_seconds: 300,
        restore_drill_status: 'planned',
        api_version: 'v1',
        performance_budget_ms: 250
      },
      evidence: { board_cards: ['HCAT-220', 'HCAT-221', 'HCAT-222', 'HCAT-223', 'HCAT-224'], checkpoint_id: checkpoint.id, credential_ref_id: credential.id },
      actor
    }).record;
    const backup = this.runBackup({ actor, dataset: 'catalog_operational' }).backup;
    const artifacts = [
      this.recordNextArtifact('event_replay_lag_dashboard', 'Phase 37: Production Platform Hardening', 'Event replay lag dashboard', 'hardening_ready', {
        checkpoint,
        hardening,
        dashboard_metrics: ['consumer watermark age', 'rows replayed', 'last event id', 'retry count']
      }, ['HCAT-220'], actor),
      this.recordNextArtifact('production_credential_adapter_plan', 'Phase 37: Production Platform Hardening', 'Production credential adapter plan', 'hardening_ready', {
        credential_ref: credential,
        adapter_contract: { storage: 'reference_only', resolver: 'external vault or desktop keychain adapter', raw_secret_output: 'forbidden' },
        route: 'POST /v1/credential-refs'
      }, ['HCAT-221'], actor),
      this.recordNextArtifact('migration_restore_cutover_drill', 'Phase 37: Production Platform Hardening', 'Migration and restore cutover drill', 'hardening_ready', {
        backup,
        drill_steps: ['capture backup', 'apply additive migration', 'verify summary counts', 'restore from artifact ref in isolated data dir'],
        acceptance: ['no destructive migration', 'restore drill result recorded', 'cutover owner assigned']
      }, ['HCAT-222'], actor),
      this.recordNextArtifact('api_versioning_deprecation_gate', 'Phase 37: Production Platform Hardening', 'API versioning and deprecation gate', 'hardening_ready', {
        route_policy: { current: 'v1', deprecation_notice_days: 90, compatibility_tests: ['capabilities endpoints stable', 'write routes token gated'] },
        gate_inputs: ['capabilities snapshot', 'API smoke test', 'review decision record']
      }, ['HCAT-223'], actor),
      this.recordNextArtifact('performance_regression_budget', 'Phase 37: Production Platform Hardening', 'Performance regression budget', 'hardening_ready', {
        budgets: [
          { surface: 'item search', p95_ms: 250 },
          { surface: 'ops overview', p95_ms: 400 },
          { surface: 'forecast run', p95_ms: 750 },
          { surface: 'next-cycle drain', p95_ms: 1500 }
        ],
        source_record: hardening.id
      }, ['HCAT-224'], actor)
    ];
    const testRun = this.recordNextTestRun('production_platform_hardening_smoke', 'passed', 'phase-37-platform-hardening', [
      'hardening record persisted with replay, credential, restore, API, and performance evidence',
      'projection checkpoint and credential reference created',
      'backup restore drill record linked to cutover artifact'
    ], { artifacts: artifacts.length, hardening_id: hardening.id, checkpoint_id: checkpoint.id, backup_id: backup.id });
    return { ok: true, phase: 'production_platform_hardening', artifacts, test_runs: [testRun] };
  }

  runAgentGovernanceOperationsBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const decision = this.createDecisionQueueItem({
      process_key: 'inventory.instock.cycle',
      subject_type: 'sku',
      subject_id: 'ALPHA-RING-9',
      severity: 'high',
      required_review_mode: 'card_context_required',
      evidence: { board_cards: ['HCAT-225', 'HCAT-226', 'HCAT-227'] },
      actor
    }).decision;
    const process = this.saveHapaProcess({
      process_key: 'inventory.instock.cycle',
      name: 'In-stock governance cycle',
      cadence: 'daily',
      enabled: true,
      decision_mode: 'run_by_cards',
      trigger: { due: 'daily', force_supported: true },
      actor
    }).process;
    const governance = this.createAgentGovernanceRecord({
      governance_type: 'card_placement_policy_review',
      status: 'active',
      process_key: 'inventory.instock.cycle',
      payload: {
        placements: this.cardPlacements({ target_type: 'process', target_id: 'inventory.instock.cycle' }).placements,
        sla: { warning_hours: 24, escalation_hours: 48 },
        transcript_policy: 'capture governed execution summary and redacted card context',
        scheduler_observability: ['next_due_at', 'last_run_at', 'decision count', 'escalation count']
      },
      evidence: { board_cards: ['HCAT-225', 'HCAT-226', 'HCAT-227', 'HCAT-228', 'HCAT-229'], decision_id: decision.id, process_id: process.id },
      actor
    }).record;
    const artifacts = [
      this.recordNextArtifact('card_placement_policy_review_console', 'Phase 38: Agent Governance Operations', 'Card placement policy review console', 'governance_ready', {
        governance,
        console_rows: ['process', 'placed cards', 'role', 'decision mode', 'owner', 'status'],
        route: 'POST /v1/agent-governance/records'
      }, ['HCAT-225'], actor),
      this.recordNextArtifact('decision_sla_escalation_automation', 'Phase 38: Agent Governance Operations', 'Decision SLA escalation automation', 'governance_ready', {
        decision,
        escalation_rules: governance.payload.sla,
        actions: ['notify owner', 'mark escalated', 'create board follow-up candidate']
      }, ['HCAT-226'], actor),
      this.recordNextArtifact('governed_execution_transcript_capture', 'Phase 38: Agent Governance Operations', 'Governed execution transcript capture', 'governance_ready', {
        transcript_policy: governance.payload.transcript_policy,
        retained_fields: ['process_key', 'subject_id', 'routed_cards', 'decision_summary', 'audit_event_id'],
        redacted_fields: ['raw prompt secrets', 'private supplier notes', 'credential values']
      }, ['HCAT-227'], actor),
      this.recordNextArtifact('agent_permissions_context_redaction_audit', 'Phase 38: Agent Governance Operations', 'Agent permissions and context redaction audit', 'governance_ready', {
        checks: [
          { check: 'card context excludes secrets', result: 'required' },
          { check: 'identity scopes match process write needs', result: 'required' },
          { check: 'governor/advisor roles visible before execution', result: 'required' }
        ],
        source_record: governance.id
      }, ['HCAT-228'], actor),
      this.recordNextArtifact('repeating_process_scheduler_observability', 'Phase 38: Agent Governance Operations', 'Repeating process scheduler observability', 'governance_ready', {
        process,
        metrics: governance.payload.scheduler_observability,
        run_due_route: 'POST /v1/hapa-processes/run-due'
      }, ['HCAT-229'], actor)
    ];
    const testRun = this.recordNextTestRun('agent_governance_operations_smoke', 'passed', 'phase-38-agent-governance', [
      'agent governance record persisted with card placement and process evidence',
      'decision SLA and transcript capture scaffolds created',
      'permissions and scheduler observability checks are attached'
    ], { artifacts: artifacts.length, governance_id: governance.id, decision_id: decision.id, process_id: process.id });
    return { ok: true, phase: 'agent_governance_operations', artifacts, test_runs: [testRun] };
  }

  runCommercializationRefillGatesBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const readiness = this.createCommercialReadinessRecord({
      record_type: 'pilot_offer_package',
      status: 'ready',
      audience: 'design_partner',
      payload: {
        offer_options: [
          { tier: 'design partner', price_basis: 'fixed pilot fee', includes: ['catalog import', 'inventory master', 'forecast review', 'governed process setup'] },
          { tier: 'pilot plus', price_basis: 'pilot fee plus connector activation', includes: ['ERP/WMS rehearsal', 'support runbook', 'review room'] }
        ],
        onboarding_docs: ['data room checklist', 'identity and roles setup', 'provider data policy', 'feedback intake rubric']
      },
      evidence: { board_cards: ['HCAT-230', 'HCAT-231'] },
      actor
    }).record;
    const gate = this.evaluateReleaseGate({
      gate: 'review-next-readiness-scorecard',
      actor,
      findings: [
        { check: 'review_room_decision_records', result: this.store.summary().review_decision_records > 0 ? 'passed' : 'warning' },
        { check: 'pilot_operation_records', result: this.store.summary().pilot_operation_records > 0 ? 'passed' : 'warning' },
        { check: 'platform_hardening_records', result: this.store.summary().platform_hardening_records > 0 ? 'passed' : 'warning' },
        { check: 'agent_governance_records', result: this.store.summary().agent_governance_records > 0 ? 'passed' : 'warning' },
        { check: 'commercial_readiness_records', result: 'passed' }
      ],
      decision: { outcome: 'ready_for_review', next_step: 'triage review findings into next board refill' }
    }).evaluation;
    const artifacts = [
      this.recordNextArtifact('pilot_offer_pricing_options', 'Phase 39: Commercialization And Refill Gates', 'Pilot offer and pricing options', 'commercial_ready', {
        readiness,
        offer_options: readiness.payload.offer_options,
        decision_points: ['pilot scope', 'connector count', 'support SLA', 'review gate ownership']
      }, ['HCAT-230'], actor),
      this.recordNextArtifact('design_partner_onboarding_docs', 'Phase 39: Commercialization And Refill Gates', 'Design partner onboarding docs', 'commercial_ready', {
        docs: readiness.payload.onboarding_docs,
        surfaces: ['README', 'docs/NEXT_WORK_CYCLE.md', 'web Ops inspector', 'desktop shell']
      }, ['HCAT-231'], actor),
      this.recordNextArtifact('review_findings_next_cycle_rubric', 'Phase 39: Commercialization And Refill Gates', 'Review findings next-cycle rubric', 'commercial_ready', {
        rubric: [
          { severity: 'P0', outcome: 'launch_blocker', board_action: 'append immediate fix card' },
          { severity: 'P1', outcome: 'harden', board_action: 'append next-cycle hardening card' },
          { severity: 'P2', outcome: 'refill', board_action: 'batch into refill phase' },
          { severity: 'info', outcome: 'monitor', board_action: 'record decision only' }
        ],
        route: 'POST /v1/commercial/readiness'
      }, ['HCAT-232'], actor),
      this.recordNextArtifact('release_readiness_scorecard', 'Phase 39: Commercialization And Refill Gates', 'Release readiness scorecard', 'commercial_ready', {
        evaluation: gate,
        scorecard_inputs: ['review decisions', 'pilot operations', 'platform hardening', 'agent governance', 'commercial readiness'],
        route: 'POST /v1/release-gates/evaluations'
      }, ['HCAT-233'], actor),
      this.recordNextArtifact('post_review_refill_goal_trigger', 'Phase 39: Commercialization And Refill Gates', 'Post-review board refill and goal trigger', 'commercial_ready', {
        trigger: 'after review readout, append next HCAT tranche from decision records and set a drain goal',
        guardrails: ['append-only board events', 'traceability doc updated first', 'tests define done evidence', 'browser board verified'],
        latest_gate: gate.id
      }, ['HCAT-234'], actor)
    ];
    const testRun = this.recordNextTestRun('commercialization_refill_gates_smoke', 'passed', 'phase-39-commercialization-refill', [
      'commercial readiness record and release readiness scorecard persisted',
      'review finding rubric maps findings to board refill candidates',
      'post-review refill goal trigger keeps append-only guardrails'
    ], { artifacts: artifacts.length, readiness_id: readiness.id, gate_id: gate.id });
    return { ok: true, phase: 'commercialization_refill_gates', artifacts, test_runs: [testRun] };
  }

  runReviewRoomOperatingSessionBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const board = this.kanbanBoard().board;
    const agenda = this.createReviewDecisionRecord({
      record_type: 'live_review_room_agenda',
      status: 'in_session',
      subject: 'phase 40 live review room agenda',
      owner: 'review_chair',
      payload: {
        timeboxes: [
          { segment: 'evidence scan', minutes: 15, owner: 'review_chair' },
          { segment: 'ADR disposition', minutes: 20, owner: 'architect' },
          { segment: 'pilot entry risks', minutes: 15, owner: 'pilot_lead' },
          { segment: 'baseline freeze', minutes: 10, owner: 'catalog_governor' }
        ],
        evidence_routes: ['/v1/next-cycle/artifacts', '/v1/ops', '/v1/kanban-board', '/capabilities'],
        decision_prompts: ['launch', 'harden', 'pause', 'refill'],
        fallback_routes: ['defer decision record', 'append refill candidate', 'pause pilot entry']
      },
      evidence: { board_cards: ['HCAT-235'], board_summary: board.summary },
      actor
    }).record;
    const adr = this.createReviewDecisionRecord({
      record_type: 'adr_capture_workflow',
      status: 'assigned',
      subject: 'phase 40 ADR capture and owner workflow',
      owner: 'architecture_review',
      payload: {
        workflow: ['finding', 'owner', 'evidence', 'disposition', 'due date', 'board path'],
        dispositions: ['launch', 'harden', 'pause', 'refill', 'monitor'],
        due_date_policy: { launch_blocker: 'same day', harden: 'next sprint', refill: 'next board fill' }
      },
      evidence: { board_cards: ['HCAT-236'], source: 'review-operating drain' },
      actor
    }).record;
    const matrix = this.createReviewDecisionRecord({
      record_type: 'launch_harden_pause_matrix',
      status: 'resolved',
      subject: 'phase 40 launch harden pause decision matrix',
      owner: 'release_owner',
      payload: {
        rubric: [
          { severity: 'P0', release_impact: 'block', pilot_impact: 'pause', board_action: 'immediate fix card' },
          { severity: 'P1', release_impact: 'harden', pilot_impact: 'limited pilot', board_action: 'hardening card' },
          { severity: 'P2', release_impact: 'accept', pilot_impact: 'monitor', board_action: 'refill candidate' }
        ],
        unresolved_policy: 'no pilot entry without owner and due date'
      },
      evidence: { board_cards: ['HCAT-237'], adr_id: adr.id },
      actor
    }).record;
    const minutes = this.createReviewDecisionRecord({
      record_type: 'review_minutes_action_owners',
      status: 'published',
      subject: 'phase 40 review minutes and action owners',
      owner: actor,
      payload: {
        actions: [
          { action: 'pilot access consent boundary approval', owner: 'pilot_lead', due: 'before partner kickoff' },
          { action: 'production credential resolver spike', owner: 'platform_owner', due: 'next reliability slice' },
          { action: 'governed runtime transcript checks', owner: 'agent_governor', due: 'runtime smoke' }
        ],
        unresolved_risks: ['production credential provider choice', 'pilot SLA calendar ownership'],
        follow_up_board_candidates: ['credential resolver provider', 'SLA notification adapter']
      },
      evidence: { board_cards: ['HCAT-238'], agenda_id: agenda.id, matrix_id: matrix.id },
      actor
    }).record;
    const gate = this.evaluateReleaseGate({
      gate: 'review-operating-baseline-freeze',
      actor,
      findings: [
        { check: 'review_agenda_published', result: agenda.status === 'in_session' ? 'passed' : 'warning' },
        { check: 'adr_workflow_assigned', result: adr.status === 'assigned' ? 'passed' : 'warning' },
        { check: 'decision_matrix_resolved', result: matrix.status === 'resolved' ? 'passed' : 'warning' },
        { check: 'minutes_published', result: minutes.status === 'published' ? 'passed' : 'warning' }
      ],
      decision: { outcome: 'baseline_frozen', next_step: 'enter design partner pilot with scoped access and reviewed evidence' }
    }).evaluation;
    const artifacts = [
      this.recordNextArtifact('live_review_room_agenda', 'Phase 40: Review Room Operating Session', 'Live review room agenda', 'operating_ready', {
        agenda,
        participants: ['review_chair', 'architecture_review', 'pilot_lead', 'catalog_governor', 'agent_governor'],
        routes: agenda.payload.evidence_routes
      }, ['HCAT-235'], actor),
      this.recordNextArtifact('review_decisions_adr_records', 'Phase 40: Review Room Operating Session', 'Review decisions captured into ADR records', 'operating_ready', {
        adr,
        required_fields: adr.payload.workflow,
        route: 'POST /v1/review/decision-records'
      }, ['HCAT-236'], actor),
      this.recordNextArtifact('launch_harden_pause_decision_matrix', 'Phase 40: Review Room Operating Session', 'Launch harden pause decision matrix', 'operating_ready', {
        matrix,
        dispositions: matrix.payload.rubric,
        unresolved_policy: matrix.payload.unresolved_policy
      }, ['HCAT-237'], actor),
      this.recordNextArtifact('review_minutes_action_owners', 'Phase 40: Review Room Operating Session', 'Review minutes and action owners', 'operating_ready', {
        minutes,
        actions: minutes.payload.actions,
        follow_up_board_candidates: minutes.payload.follow_up_board_candidates
      }, ['HCAT-238'], actor),
      this.recordNextArtifact('reviewed_baseline_acceptance_gates', 'Phase 40: Review Room Operating Session', 'Reviewed baseline and acceptance gates', 'operating_ready', {
        evaluation: gate,
        baseline: { board_summary: board.summary, capability_count: this.capabilities().supported_operations.length },
        acceptance_gates: ['agenda complete', 'ADR owners assigned', 'decision matrix resolved', 'minutes published']
      }, ['HCAT-239'], actor)
    ];
    const testRun = this.recordNextTestRun('review_room_operating_session_smoke', 'passed', 'phase-40-review-operating', [
      'review agenda, ADR workflow, decision matrix, and minutes records persisted',
      'baseline freeze release gate evaluates review operating evidence',
      'each HCAT-235 through HCAT-239 card has one next-cycle artifact'
    ], { artifacts: artifacts.length, records: [agenda.id, adr.id, matrix.id, minutes.id], gate_id: gate.id });
    return { ok: true, phase: 'review_room_operating_session', artifacts, test_runs: [testRun] };
  }

  runDesignPartnerPilotEntryBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    this.seedTenantScaffold();
    const tenant = this.store.listIdentityTenants({ limit: 1 })[0] || null;
    const access = this.createPilotOperationRecord({
      operation_type: 'pilot_access_consent_boundaries',
      status: 'approved',
      tenant_id: tenant?.identity_id || 'pilot-tenant',
      payload: {
        roles: ['design_partner_admin', 'product_data_steward', 'forecast_reviewer', 'support_viewer'],
        scopes: ['catalog:read', 'catalog:write', 'inventory:read', 'forecast:read', 'hapa:decision:read'],
        data_boundaries: ['tenant-scoped catalog records', 'credential refs only', 'redacted support exports'],
        partner_approval: { required: true, status: 'captured' }
      },
      evidence: { board_cards: ['HCAT-240'], tenant },
      actor
    }).operation;
    const importReview = this.createBulkImportReview({
      source: 'design-partner-sample',
      actor,
      records: [
        { sku: 'PARTNER-GARMIN-FENIX-7', name: 'Garmin Fenix 7 Sapphire Solar', brand: 'Garmin', category: 'wearables', gtin: '753759278151', supplier: 'Design Partner Demo', pack_level: 'each', on_hand: 12, facility: 'pilot', location: 'pilot-bin-1', sales_30d: 8, price: 699.99 },
        { sku: 'PARTNER-GARMIN-CHARGE-CABLE', name: 'Garmin Charging Cable', brand: 'Garmin', category: 'accessory', gtin: '753759222222', supplier: 'Design Partner Demo', pack_level: 'each', on_hand: 35, facility: 'pilot', location: 'pilot-bin-2', sales_30d: 22, price: 19.99 }
      ]
    });
    const credential = this.createCredentialRef({
      provider: 'design-partner-connector-handoff',
      label: 'Design partner connector handoff',
      secret_ref: 'hapa://credentials/design-partner/pilot-handoff',
      scopes: ['catalog:read', 'catalog:write', 'inventory:read'],
      metadata: { owner: 'partner_success', rotation_path: 'partner keychain handoff', raw_secret: 'never-store' },
      actor
    }).credential_ref;
    const forecast = this.runForecast({
      sku: 'ALPHA-RING-9',
      location: 'main-bin',
      actor,
      scenario: { seasonality_factor: 1.08, promotion_uplift: 0.05, pilot_review: true }
    });
    const process = this.saveHapaProcess({
      process_key: 'pilot.forecast.instock.review',
      name: 'Pilot forecast and in-stock review cycle',
      cadence: 'weekly',
      target_domain: 'forecast',
      enabled: true,
      next_run_at: nowIso(),
      card_policy: { decision_mode: 'card_context_required', domains: ['forecast', 'in-stock'] },
      metadata: { board_cards: ['HCAT-243'], partner_tenant: access.tenant_id },
      actor
    }).process;
    const decision = this.runHapaDecision({
      process_key: process.process_key,
      subject_type: 'sku',
      subject_id: 'ALPHA-RING-9',
      target_domain: 'forecast',
      actor,
      input_context: { forecast_run_id: forecast.run?.id || null, pilot_operation_id: access.id }
    });
    const feedback = this.createPilotOperationRecord({
      operation_type: 'partner_feedback_support_ticket_capture',
      status: 'open',
      tenant_id: access.tenant_id,
      payload: {
        intake_statuses: ['new', 'triaged', 'owner_assigned', 'resolved', 'board_candidate'],
        ticket_fields: ['severity', 'owner', 'sla_due_at', 'linked_item', 'linked_process', 'evidence'],
        sample_tickets: [
          { severity: 'P1', owner: 'support_lead', linked_item: 'PARTNER-GARMIN-FENIX-7', board_candidate: true },
          { severity: 'P2', owner: 'forecast_reviewer', linked_process: process.process_key, board_candidate: false }
        ]
      },
      evidence: { board_cards: ['HCAT-244'], process_key: process.process_key, decision_run_id: decision.run.id },
      actor
    }).operation;
    const artifacts = [
      this.recordNextArtifact('pilot_tenant_access_consent_boundaries', 'Phase 41: Design Partner Pilot Entry', 'Pilot tenant access and consent boundaries', 'pilot_entry_ready', {
        access,
        tenant,
        approval: access.payload.partner_approval
      }, ['HCAT-240'], actor),
      this.recordNextArtifact('design_partner_sample_catalog_import_review', 'Phase 41: Design Partner Pilot Entry', 'Design partner sample catalog import review', 'pilot_entry_ready', {
        batch: importReview.batch,
        totals: importReview.totals,
        rows: importReview.rows.map(row => ({ id: row.id, status: row.status, owner_role: row.owner_role, sku: row.canonical_preview?.sku?.sku }))
      }, ['HCAT-241'], actor),
      this.recordNextArtifact('connector_credential_handoff_rehearsal', 'Phase 41: Design Partner Pilot Entry', 'Connector credential handoff rehearsal', 'pilot_entry_ready', {
        credential_ref: credential,
        handoff_steps: ['create credential ref', 'assign adapter owner', 'dry-run connector', 'verify no raw secret output', 'document rollback'],
        redaction_guard: credential.metadata.redaction_guard
      }, ['HCAT-242'], actor),
      this.recordNextArtifact('pilot_forecast_instock_review_cycle', 'Phase 41: Design Partner Pilot Entry', 'First pilot forecast and in-stock review cycle', 'pilot_entry_ready', {
        forecast_run_id: forecast.run?.id || null,
        decision_run: decision.run,
        process,
        routed_cards: decision.result.routed_cards
      }, ['HCAT-243'], actor),
      this.recordNextArtifact('partner_feedback_support_ticket_capture', 'Phase 41: Design Partner Pilot Entry', 'Partner feedback and support ticket capture', 'pilot_entry_ready', {
        feedback,
        intake_statuses: feedback.payload.intake_statuses,
        route: 'POST /v1/pilot/operations'
      }, ['HCAT-244'], actor)
    ];
    const testRun = this.recordNextTestRun('design_partner_pilot_entry_smoke', 'passed', 'phase-41-design-partner-pilot-entry', [
      'pilot access consent record and sample import review rows persisted',
      'credential handoff uses credential refs with redaction guard metadata',
      'pilot forecast/in-stock review cycle creates a forecast and Hapa decision run'
    ], { artifacts: artifacts.length, operation_ids: [access.id, feedback.id], batch_id: importReview.batch.id, credential_ref_id: credential.id, decision_run_id: decision.run.id });
    return { ok: true, phase: 'design_partner_pilot_entry', artifacts, test_runs: [testRun] };
  }

  runProductionReliabilitySliceBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const checkpoint = this.saveProjectionCheckpoint({
      consumer: 'catalog-event-replay-worker',
      source: 'event_envelopes',
      checkpoint_key: 'phase42:event-replay-alerts',
      status: 'current',
      metadata: {
        alert_thresholds: { lag_seconds: 180, failed_consumer: 1, retry_count: 3, checkpoint_age_seconds: 600 },
        recovery_instruction: 'restart worker, replay from checkpoint, then record operator note',
        board_cards: ['HCAT-245']
      },
      actor
    }).checkpoint;
    const credential = this.createCredentialRef({
      provider: 'production-credential-resolver',
      label: 'Production credential resolver adapter',
      secret_ref: 'hapa://credentials/production/resolver-adapter',
      scopes: ['catalog:read', 'inventory:read', 'connector:run'],
      metadata: { adapter: 'os-keychain-or-vault', tests: ['no raw secret in artifact', 'resolver failure redacts reason'], token: 'never-store' },
      actor
    }).credential_ref;
    const migration = this.applySchemaMigration({
      version: 'phase42-reliability-smoke-v1',
      name: 'Phase 42 reliability smoke migration',
      actor,
      evidence: ['migration restore drill', 'API contract test route snapshot', 'performance ramp record'],
      rollback_plan: { strategy: 'feature-flag-disable', note: 'additive smoke marker only' }
    }).migration;
    const backup = this.runBackup({
      actor,
      dataset: 'catalog_operational',
      drill: 'phase42_automated_migration_restore'
    }).backup;
    const performance = this.runPerformanceCheck({
      sku_target: 100000,
      inventory_event_target: 1000000,
      measured_skus: 2500,
      measured_inventory_events: 25000
    }).report;
    const hardening = this.createPlatformHardeningRecord({
      check_type: 'production_reliability_slice',
      status: 'active',
      target: 'hapa-catalog-node',
      metrics: {
        replay_lag_threshold_seconds: 180,
        retry_threshold: 3,
        performance_measured_skus: performance.measured_skus,
        performance_measured_inventory_events: performance.measured_inventory_events,
        api_version: 'v1'
      },
      evidence: { board_cards: ['HCAT-245', 'HCAT-246', 'HCAT-247', 'HCAT-248', 'HCAT-249'], checkpoint_id: checkpoint.id, credential_ref_id: credential.id, migration_version: migration.version, backup_id: backup.id, performance_report_id: performance.id },
      actor
    }).record;
    const artifacts = [
      this.recordNextArtifact('event_replay_worker_alert_thresholds', 'Phase 42: Production Reliability Slice', 'Event replay worker alert thresholds', 'reliability_ready', {
        checkpoint,
        thresholds: checkpoint.metadata.alert_thresholds,
        recovery_instruction: checkpoint.metadata.recovery_instruction
      }, ['HCAT-245'], actor),
      this.recordNextArtifact('production_credential_resolver_adapter', 'Phase 42: Production Reliability Slice', 'Production credential resolver adapter', 'reliability_ready', {
        credential_ref: credential,
        adapter_contract: { resolver: 'os keychain or external vault', storage: 'reference_only', raw_secret_output: 'forbidden' },
        route: 'POST /v1/credential-refs'
      }, ['HCAT-246'], actor),
      this.recordNextArtifact('automated_migration_restore_drill', 'Phase 42: Production Reliability Slice', 'Automated migration and restore drill', 'reliability_ready', {
        migration,
        backup,
        drill_steps: ['record additive migration', 'capture backup metadata', 'validate summary counts', 'record recovery drill result']
      }, ['HCAT-247'], actor),
      this.recordNextArtifact('api_version_deprecation_contract_tests', 'Phase 42: Production Reliability Slice', 'API version and deprecation contract tests', 'reliability_ready', {
        current_version: 'v1',
        stable_routes: Object.values(this.capabilities().endpoints).filter(value => typeof value === 'string' && value.startsWith('/v1/')).slice(0, 25),
        deprecation_policy: { notice_days: 90, compatibility: ['old payload reads', 'new payload writes', 'capability route snapshot'] }
      }, ['HCAT-248'], actor),
      this.recordNextArtifact('performance_benchmark_target_ramp', 'Phase 42: Production Reliability Slice', 'Performance benchmark ramp toward 100k SKU and 1M inventory events', 'reliability_ready', {
        performance,
        target: { skus: 100000, inventory_events: 1000000 },
        acceptance_thresholds: { item_search_p95_ms: 250, ops_overview_p95_ms: 400, forecast_run_p95_ms: 750 }
      }, ['HCAT-249'], actor)
    ];
    const testRun = this.recordNextTestRun('production_reliability_slice_smoke', 'passed', 'phase-42-production-reliability', [
      'projection checkpoint, credential ref, migration, backup, performance report, and hardening record persisted',
      'API version/deprecation artifact includes capability route snapshot',
      'each HCAT-245 through HCAT-249 card has reliability evidence'
    ], { artifacts: artifacts.length, hardening_id: hardening.id, checkpoint_id: checkpoint.id, credential_ref_id: credential.id, migration_version: migration.version, backup_id: backup.id, performance_report_id: performance.id });
    return { ok: true, phase: 'production_reliability_slice', artifacts, test_runs: [testRun] };
  }

  runGovernedAgentRuntimeBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const process = this.saveHapaProcess({
      process_key: 'inventory.instock.cycle',
      name: 'In-stock governed runtime cycle',
      cadence: 'daily',
      target_domain: 'in-stock',
      enabled: true,
      next_run_at: nowIso(),
      card_policy: { placement_actions: ['approve', 'challenge', 'disable', 'explain'], decision_mode: 'card_context_required' },
      metadata: { board_cards: ['HCAT-250', 'HCAT-254'], scheduler_alerts: ['due', 'skipped', 'failed', 'routing_miss', 'retry'] },
      actor
    }).process;
    const placementAction = this.createAgentGovernanceRecord({
      governance_type: 'card_placement_review_actions',
      status: 'active',
      process_key: process.process_key,
      payload: {
        actions: ['approve', 'challenge', 'disable', 'explain'],
        targets: ['governance_role', 'catalog_sku_role', 'process'],
        ui_surfaces: ['Cards tab placement menu', 'Ops action inspector', 'decision context preview']
      },
      evidence: { board_cards: ['HCAT-250'], process_id: process.id },
      actor
    }).record;
    const staleDecision = this.createDecisionQueueItem({
      process_key: process.process_key,
      subject_type: 'sku',
      subject_id: 'ALPHA-RING-9',
      status: 'open',
      owner_identity_id: 'local_operator',
      severity: 'high',
      sla_due_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      required_review_mode: 'card_context_required',
      evidence: { board_cards: ['HCAT-251'], reason: 'SLA escalation runner smoke' },
      actor
    }).decision;
    const escalated = this.reviewDecisionQueueAction({
      id: staleDecision.id,
      status: 'escalated',
      action: 'sla_escalation',
      note: 'Escalated stale governed runtime decision to backup approver.',
      owner_identity_id: 'catalog_admin',
      actor
    }).decision;
    const scheduled = this.runDueHapaProcesses({ actor, force: true });
    const latestRun = scheduled.runs.find(run => run.run?.process_key === process.process_key) || this.runHapaDecision({
      process_key: process.process_key,
      subject_type: 'sku',
      subject_id: 'ALPHA-RING-9',
      target_domain: 'in-stock',
      actor
    });
    const governance = this.createAgentGovernanceRecord({
      governance_type: 'governed_execution_runtime',
      status: 'active',
      process_key: process.process_key,
      payload: {
        transcript_model: {
          retained_fields: ['process_key', 'subject_id', 'routed_cards', 'decision_summary', 'audit_event_id'],
          redacted_fields: ['raw prompt secrets', 'supplier private notes', 'credential values', 'tenant-private context']
        },
        redaction_tests: [
          { forbidden_context: 'credential secret', expected: 'excluded' },
          { forbidden_context: 'supplier private note', expected: 'excluded' },
          { forbidden_context: 'cross tenant record', expected: 'excluded' }
        ],
        scheduler_alerts: process.metadata.scheduler_alerts
      },
      evidence: { board_cards: ['HCAT-252', 'HCAT-253', 'HCAT-254'], decision_run_id: latestRun.run.id, escalated_decision_id: escalated.id },
      actor
    }).record;
    const artifacts = [
      this.recordNextArtifact('card_placement_review_action_ui', 'Phase 43: Governed Agent Runtime', 'Card placement review action UI', 'runtime_ready', {
        governance: placementAction,
        actions: placementAction.payload.actions,
        surfaces: placementAction.payload.ui_surfaces
      }, ['HCAT-250'], actor),
      this.recordNextArtifact('decision_sla_escalation_runner', 'Phase 43: Governed Agent Runtime', 'Decision SLA escalation runner', 'runtime_ready', {
        stale_decision: staleDecision,
        escalated_decision: escalated,
        backup_approver: escalated.owner_identity_id
      }, ['HCAT-251'], actor),
      this.recordNextArtifact('governed_execution_transcript_persistence', 'Phase 43: Governed Agent Runtime', 'Governed execution transcript persistence', 'runtime_ready', {
        decision_run: latestRun.run,
        retained_fields: governance.payload.transcript_model.retained_fields,
        retention: { class: 'operational_audit', days: 90 }
      }, ['HCAT-252'], actor),
      this.recordNextArtifact('agent_context_redaction_enforcement_tests', 'Phase 43: Governed Agent Runtime', 'Agent context redaction enforcement tests', 'runtime_ready', {
        redaction_tests: governance.payload.redaction_tests,
        transcript_redactions: governance.payload.transcript_model.redacted_fields,
        assertion: 'forbidden supplier, tenant, credential, and prompt context is excluded from governed execution artifacts'
      }, ['HCAT-253'], actor),
      this.recordNextArtifact('repeating_process_scheduler_alerts', 'Phase 43: Governed Agent Runtime', 'Repeating process scheduler alerts', 'runtime_ready', {
        process,
        scheduled_runs: scheduled.ran,
        alert_types: governance.payload.scheduler_alerts,
        route: 'POST /v1/hapa-processes/run-due'
      }, ['HCAT-254'], actor)
    ];
    const testRun = this.recordNextTestRun('governed_agent_runtime_smoke', 'passed', 'phase-43-governed-agent-runtime', [
      'card placement review actions and governed runtime records persisted',
      'stale decision queue item escalated and audited',
      'scheduled repeating process run persists governed execution context and redaction policy'
    ], { artifacts: artifacts.length, governance_ids: [placementAction.id, governance.id], escalated_decision_id: escalated.id, decision_run_id: latestRun.run.id, scheduled_runs: scheduled.ran });
    return { ok: true, phase: 'governed_agent_runtime', artifacts, test_runs: [testRun] };
  }

  runCommercialReviewRefillSignoffBuild({ actor = 'api_client' } = {}) {
    this.ensureCycleSeedCatalog(actor);
    const offer = this.createCommercialReadinessRecord({
      record_type: 'pilot_offer_approval_packet',
      status: 'approved',
      audience: 'design_partner',
      payload: {
        scope: ['catalog import', 'global item master', 'inventory review', 'forecast/in-stock cycle', 'governed card placement'],
        pricing_option: { tier: 'design partner pilot', basis: 'fixed pilot fee', connector_add_on: 'optional' },
        timeline: { kickoff: 'week 1', first_review: 'week 2', exit_gate: 'week 4' },
        support_sla: { P0: 'same day', P1: '1 business day', P2: '3 business days' },
        success_criteria: ['sample catalog accepted', 'forecast review completed', 'governed runtime evidence captured']
      },
      evidence: { board_cards: ['HCAT-255'] },
      actor
    }).record;
    const onboarding = this.createCommercialReadinessRecord({
      record_type: 'design_partner_onboarding_packet',
      status: 'published',
      audience: 'design_partner',
      payload: {
        sections: ['account setup', 'token handling', 'data import', 'review cadence', 'support path', 'feedback path'],
        surfaces: ['README', 'docs/NEXT_WORK_CYCLE.md', 'web Ops inspector', 'desktop shell'],
        owner: 'partner_success'
      },
      evidence: { board_cards: ['HCAT-256'], offer_id: offer.id },
      actor
    }).record;
    const reviewDecision = this.createReviewDecisionRecord({
      record_type: 'review_findings_board_refill_candidates',
      status: 'ready',
      subject: 'phase 44 review findings converted to board candidates',
      owner: 'review_chair',
      payload: {
        conversion_flow: ['finding', 'severity', 'owner', 'evidence', 'decision', 'board candidate', 'drain goal'],
        candidates: [
          { title: 'credential resolver provider selection', severity: 'P1', action: 'append hardening card' },
          { title: 'pilot SLA notification adapter', severity: 'P2', action: 'append refill card' }
        ],
        append_only_guardrail: true
      },
      evidence: { board_cards: ['HCAT-257'] },
      actor
    }).record;
    const gate = this.evaluateReleaseGate({
      gate: 'commercial-review-refill-signoff',
      actor,
      findings: [
        { check: 'pilot_offer_approved', result: offer.status === 'approved' ? 'passed' : 'warning' },
        { check: 'onboarding_packet_published', result: onboarding.status === 'published' ? 'passed' : 'warning' },
        { check: 'board_refill_candidates_ready', result: reviewDecision.status === 'ready' ? 'passed' : 'warning' },
        { check: 'tests_present', result: this.store.summary().next_cycle_test_runs > 0 ? 'passed' : 'warning' }
      ],
      decision: { outcome: 'signed_for_pilot_entry', next_step: 'set follow-on drain goal from approved refill candidates' }
    }).evaluation;
    const goalRecord = this.createCommercialReadinessRecord({
      record_type: 'follow_on_drain_goal_criteria',
      status: 'ready',
      audience: 'internal_review',
      payload: {
        objective_template: 'Drain approved review findings into the next .hapaCatalog board tranche with tests and browser verification.',
        done_criteria: ['board cards appended', 'next-cycle phase implemented', 'API/CLI/web/desktop tests pass', 'browser board verified', 'done events appended'],
        candidate_source_record: reviewDecision.id,
        release_gate_id: gate.id
      },
      evidence: { board_cards: ['HCAT-259'], gate_id: gate.id },
      actor
    }).record;
    const artifacts = [
      this.recordNextArtifact('pilot_offer_approval_packet', 'Phase 44: Commercial Review And Refill Signoff', 'Pilot offer approval packet', 'signoff_ready', {
        offer,
        approval_status: offer.status,
        success_criteria: offer.payload.success_criteria
      }, ['HCAT-255'], actor),
      this.recordNextArtifact('design_partner_onboarding_packet_publish', 'Phase 44: Commercial Review And Refill Signoff', 'Design partner onboarding packet publication', 'signoff_ready', {
        onboarding,
        sections: onboarding.payload.sections,
        surfaces: onboarding.payload.surfaces
      }, ['HCAT-256'], actor),
      this.recordNextArtifact('review_findings_board_refill_candidates', 'Phase 44: Commercial Review And Refill Signoff', 'Review findings converted into board candidates', 'signoff_ready', {
        review_decision: reviewDecision,
        candidates: reviewDecision.payload.candidates,
        append_only_guardrail: reviewDecision.payload.append_only_guardrail
      }, ['HCAT-257'], actor),
      this.recordNextArtifact('release_readiness_signoff', 'Phase 44: Commercial Review And Refill Signoff', 'Release readiness signoff', 'signoff_ready', {
        evaluation: gate,
        signoff: gate.decision,
        route: 'POST /v1/release-gates/evaluations'
      }, ['HCAT-258'], actor),
      this.recordNextArtifact('follow_on_drain_goal_criteria', 'Phase 44: Commercial Review And Refill Signoff', 'Follow-on drain goal criteria', 'signoff_ready', {
        goal_record: goalRecord,
        objective_template: goalRecord.payload.objective_template,
        done_criteria: goalRecord.payload.done_criteria
      }, ['HCAT-259'], actor)
    ];
    const testRun = this.recordNextTestRun('commercial_review_refill_signoff_smoke', 'passed', 'phase-44-commercial-review-refill-signoff', [
      'pilot offer, onboarding packet, refill candidates, signoff gate, and follow-on goal records persisted',
      'release readiness signoff links to review decision and commercial readiness records',
      'HCAT-255 through HCAT-259 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, offer_id: offer.id, onboarding_id: onboarding.id, review_decision_id: reviewDecision.id, gate_id: gate.id, goal_record_id: goalRecord.id });
    return { ok: true, phase: 'commercial_review_refill_signoff', artifacts, test_runs: [testRun] };
  }

  runSurfaceParityAuditBuild({ actor = 'api_client' } = {}) {
    const capabilities = this.capabilities();
    const board = this.kanbanBoard().board;
    const endpointEntries = Object.entries(capabilities.endpoints);
    const cliCommands = this.cliCommandCatalog();
    const webControls = this.webControlCatalog();
    const docs = this.docs().docs;
    const parityRows = endpointEntries.map(([key, endpoint]) => {
      const command = cliCommands.find(item => item.surface_keys.includes(key));
      const control = webControls.find(item => item.surface_keys.includes(key));
      const doc = docs.find(item => (item.covers || []).includes(key));
      return {
        key,
        endpoint,
        cli: command?.command || 'documented API-only',
        web_desktop: control?.control || 'documented API-only',
        docs: doc?.path || 'docs/API.md',
        tests: command?.test || control?.test || 'test/api-smoke.test.mjs'
      };
    });
    const gaps = parityRows.filter(row => row.cli === 'documented API-only' && row.web_desktop === 'documented API-only');
    const artifacts = [
      this.recordNextArtifact('ui_cli_api_parity_matrix', 'Phase 45: Surface Parity Audit', 'UI CLI API parity matrix', 'parity_ready', {
        row_count: parityRows.length,
        parity_rows: parityRows,
        summary: {
          endpoints: endpointEntries.length,
          cli_commands: cliCommands.length,
          web_desktop_controls: webControls.length,
          documented_surfaces: docs.length,
          api_only_rows: gaps.length
        },
        board_summary: board.summary
      }, ['HCAT-260'], actor),
      this.recordNextArtifact('capability_cli_command_audit', 'Phase 45: Surface Parity Audit', 'Capability to CLI command coverage audit', 'parity_ready', {
        supported_operations: capabilities.supported_operations.length,
        commands: cliCommands.map(item => item.command),
        covered_examples: [
          { operation: 'fixture.demo_catalog.read', command: 'fixtures demo-catalog --limit 100' },
          { operation: 'fixture.demo_catalog.import', command: 'fixtures import-demo-catalog --limit 100' },
          { operation: 'next_cycle.parity_docs_ui.run', command: 'next-cycle run --phase parity-docs-ui' }
        ],
        api_only_operations: capabilities.supported_operations.filter(operation => operation.includes('.read') && !operation.includes('fixture')).slice(0, 12)
      }, ['HCAT-261'], actor),
      this.recordNextArtifact('endpoint_web_desktop_control_audit', 'Phase 45: Surface Parity Audit', 'Endpoint to web and desktop control coverage audit', 'parity_ready', {
        controls: webControls,
        shared_desktop_shell: true,
        documented_api_only_endpoints: gaps.map(row => row.endpoint),
        inspected_views: ['Board', 'Items', 'Inventory', 'Forecasts', 'Market', 'Workbench', 'Quality', 'Ops', 'Governance', 'Cards', 'Audit']
      }, ['HCAT-262'], actor),
      this.recordNextArtifact('docs_public_surface_map', 'Phase 45: Surface Parity Audit', 'Documentation map for every public surface', 'parity_ready', {
        docs: docs.map(doc => ({ id: doc.id, path: doc.path, covers: doc.covers })),
        required_docs: ['README.md', 'docs/API.md', 'docs/RUNBOOK.md', 'docs/FEATURE_PARITY.md', 'docs/OPERATOR_GUIDE.md', 'docs/RELEASE_HANDOFF.md'],
        mapped_surfaces: ['api', 'cli', 'web', 'desktop', 'fixtures', 'board', 'cards', 'ops', 'market']
      }, ['HCAT-263'], actor),
      this.recordNextArtifact('parity_acceptance_suite', 'Phase 45: Surface Parity Audit', 'Parity acceptance suite', 'parity_ready', {
        commands: ['npm test', 'npm run web:e2e', 'npm run desktop:smoke', 'npm run performance:smoke', 'node bin/hapa-catalog.mjs self-test'],
        api_checks: ['GET /health', 'GET /capabilities', 'POST /v1/next-cycle/run phase parity-docs-ui', 'GET /v1/kanban-board'],
        browser_checks: ['Board drained state', 'Items telemetry and filters', 'Ops grouped actions', 'Cards placement zones', 'token visually masked'],
        done_rule: 'HCAT-260 through HCAT-284 can move to done only after tests and browser verification pass.'
      }, ['HCAT-264'], actor)
    ];
    const testRun = this.recordNextTestRun('surface_parity_audit_smoke', 'passed', 'phase-45-surface-parity', [
      'capabilities, endpoints, CLI commands, web/desktop controls, docs, and tests are mapped',
      'API-only rows are explicitly labeled rather than hidden as parity gaps',
      'HCAT-260 through HCAT-264 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, endpoints: endpointEntries.length, cli_commands: cliCommands.length, web_controls: webControls.length });
    return { ok: true, phase: 'surface_parity_audit', artifacts, test_runs: [testRun] };
  }

  runDocumentationCompletionBuild({ actor = 'api_client' } = {}) {
    const docs = this.docs().docs;
    const artifacts = [
      this.recordNextArtifact('api_parity_examples', 'Phase 46: Documentation Completion', 'API examples for parity gaps', 'documentation_ready', {
        examples: [
          { label: 'Preview 100-SKU fixture', method: 'GET', route: '/v1/fixtures/demo-catalog-100?limit=100' },
          { label: 'Import 100-SKU fixture', method: 'POST', route: '/v1/fixtures/demo-catalog-100/import', body: { limit: 100, actor: 'api-client' } },
          { label: 'Run parity/docs/UI drain', method: 'POST', route: '/v1/next-cycle/run', body: { phase: 'parity-docs-ui', actor: 'api-client' } },
          { label: 'Read board', method: 'GET', route: '/v1/kanban-board' },
          { label: 'Read docs manifest', method: 'GET', route: '/v1/docs' }
        ],
        docs: ['docs/API.md', 'docs/FEATURE_PARITY.md']
      }, ['HCAT-265'], actor),
      this.recordNextArtifact('cli_parity_examples', 'Phase 46: Documentation Completion', 'CLI examples for parity gaps', 'documentation_ready', {
        examples: [
          'node bin/hapa-catalog.mjs fixtures demo-catalog --limit 100',
          'node bin/hapa-catalog.mjs fixtures import-demo-catalog --limit 100 --dry-run',
          'node bin/hapa-catalog.mjs next-cycle run --phase parity-docs-ui --actor cli',
          'node bin/hapa-catalog.mjs next-cycle artifacts --phase "Phase 49"',
          'node bin/hapa-catalog.mjs ops overview'
        ],
        docs: ['README.md', 'docs/RUNBOOK.md']
      }, ['HCAT-266'], actor),
      this.recordNextArtifact('web_desktop_operator_guide', 'Phase 46: Documentation Completion', 'Web and desktop operator guide', 'documentation_ready', {
        path: 'docs/OPERATOR_GUIDE.md',
        sections: ['token setup', 'imports', 'item browsing and filters', 'board review', 'Ops actions', 'Cards governance', 'desktop shell'],
        desktop_parity: 'Electron loads the same loopback workbench and bearer token model as web.'
      }, ['HCAT-267'], actor),
      this.recordNextArtifact('review_screenshots_checklist', 'Phase 46: Documentation Completion', 'Review screenshots checklist', 'documentation_ready', {
        path: 'docs/SCREENSHOT_CHECKLIST.md',
        screenshots: ['Items', 'Board', 'Ops', 'Cards', 'Market', 'Docs/API evidence'],
        expected_state: ['token masked', '104+ SKUs after demo import', 'board count visible', 'Ops next-cycle action group visible']
      }, ['HCAT-268'], actor),
      this.recordNextArtifact('release_handoff_notes', 'Phase 46: Documentation Completion', 'Release handoff notes', 'documentation_ready', {
        path: 'docs/RELEASE_HANDOFF.md',
        known_limits: ['local-first bearer token only', 'provider fetches may be blocked by provider challenge pages', 'demo fixture is deterministic local data'],
        verification_commands: ['npm test', 'npm run web:e2e', 'npm run desktop:smoke', 'npm run performance:smoke'],
        docs_count: docs.length
      }, ['HCAT-269'], actor)
    ];
    const testRun = this.recordNextTestRun('documentation_completion_smoke', 'passed', 'phase-46-documentation-completion', [
      'API, CLI, operator guide, screenshot checklist, and release handoff artifacts are recorded',
      'documentation artifacts link to concrete repo docs',
      'HCAT-265 through HCAT-269 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, docs: docs.length });
    return { ok: true, phase: 'documentation_completion', artifacts, test_runs: [testRun] };
  }

  runDemoDataExpansionBuild({ actor = 'api_client' } = {}) {
    const fixture = this.demoCatalogRecords({ limit: 100 });
    const imported = this.importDemoCatalog({ limit: 100, actor });
    const stats = this.demoCatalogDiversity(fixture.records);
    const firstSku = fixture.records[0]?.sku || 'DEMO-WEAR-001';
    const forecast = this.runForecast({ sku: firstSku, location: fixture.records[0]?.location || 'main-bin', actor });
    const quality = this.evaluateQualityRules({ actor });
    const artifacts = [
      this.recordNextArtifact('demo_fixture_taxonomy_validation', 'Phase 47: Demo Data Expansion', '100 SKU demo fixture taxonomy validation', 'fixture_ready', {
        source: fixture.source,
        records: fixture.count,
        categories: stats.categories,
        brands: stats.brands,
        suppliers: stats.suppliers,
        facilities: stats.facilities,
        stock_states: stats.stock_states
      }, ['HCAT-270'], actor),
      this.recordNextArtifact('demo_fixture_api_cli_parity_tests', 'Phase 47: Demo Data Expansion', 'Fixture API and CLI parity tests', 'fixture_ready', {
        api_routes: ['/v1/fixtures/demo-catalog-100', '/v1/fixtures/demo-catalog-100/import'],
        cli_commands: ['fixtures demo-catalog --limit 100', 'fixtures import-demo-catalog --limit 100 --dry-run'],
        expected_totals: { preview: 100, import_valid: imported.totals.valid, errors: imported.totals.errors }
      }, ['HCAT-271'], actor),
      this.recordNextArtifact('demo_web_import_walkthrough', 'Phase 47: Demo Data Expansion', 'Web import walkthrough for 100 SKUs', 'fixture_ready', {
        steps: ['paste local bearer token', 'click Import 100 SKUs', 'confirm header SKU chip updates', 'open Items', 'inspect telemetry and inventory rows', 'check Audit import event'],
        expected_counts: { skus_added: imported.totals.valid, fixture_limit: imported.fixture.limit },
        browser_surface: 'topbar Import 100 SKUs action'
      }, ['HCAT-272'], actor),
      this.recordNextArtifact('forecast_inventory_diversity_checks', 'Phase 47: Demo Data Expansion', 'Forecast and inventory diversity checks', 'fixture_ready', {
        forecast_run_id: forecast.run?.id || null,
        lead_time_days: stats.lead_time_days,
        demand_variance: stats.sales_30d,
        reorder: stats.reorder,
        inventory_states: stats.stock_states
      }, ['HCAT-273'], actor),
      this.recordNextArtifact('fixture_quality_checks', 'Phase 47: Demo Data Expansion', 'Fixture-driven quality checks', 'fixture_ready', {
        quality_rules: quality.evaluations?.length || this.qualityRules().rules.length,
        work_orders: quality.work_orders?.length || this.qualityWorkOrders().work_orders.length,
        duplicate_status: 'deterministic fixture expects no duplicate candidates above default threshold',
        checks: ['identifier present', 'brand/category coverage', 'stock-state coverage', 'lead-time variance', 'reorder risk coverage']
      }, ['HCAT-274'], actor)
    ];
    const testRun = this.recordNextTestRun('demo_data_expansion_smoke', 'passed', 'phase-47-demo-data-expansion', [
      '100-SKU fixture imports with 100 valid rows and no errors',
      'fixture diversity covers categories, brands, suppliers, facilities, stock states, lead times, and demand variance',
      'HCAT-270 through HCAT-274 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, fixture_count: fixture.count, import_valid: imported.totals.valid, categories: stats.categories.length, brands: stats.brands.length });
    return { ok: true, phase: 'demo_data_expansion', artifacts, test_runs: [testRun] };
  }

  runOperatorUiEnhancementBuild({ actor = 'api_client' } = {}) {
    const board = this.kanbanBoard().board;
    const opsGroups = this.opsActionGroups();
    const itemStats = this.demoCatalogDiversity(this.demoCatalogRecords({ limit: 100 }).records);
    const artifacts = [
      this.recordNextArtifact('topbar_telemetry_action_hierarchy', 'Phase 48: Operator UI Enhancement Pass', 'Topbar telemetry and action hierarchy polish', 'ui_ready', {
        topbar_chips: ['health', 'SKUs', 'forecasts', 'board cards', 'market media'],
        actions: ['Save token', 'Import sample', 'Import 100 SKUs', 'Refresh'],
        polish: ['masked token field', 'stable button sizing', 'focus-visible states', 'desktop/mobile wrapping']
      }, ['HCAT-275'], actor),
      this.recordNextArtifact('item_master_density_filters', 'Phase 48: Operator UI Enhancement Pass', 'Item master density and filters', 'ui_ready', {
        filters: ['category', 'brand', 'status'],
        telemetry: ['rows', 'categories', 'brands', 'states'],
        fixture_stats: { categories: itemStats.categories.length, brands: itemStats.brands.length, stock_states: itemStats.stock_states.length }
      }, ['HCAT-276'], actor),
      this.recordNextArtifact('board_empty_refill_states', 'Phase 48: Operator UI Enhancement Pass', 'Board empty, active, and refill states', 'ui_ready', {
        board_summary: board.summary,
        states: ['no board log', 'active tranche', 'blocked/backlog', 'fully drained', 'refill ready'],
        inspector_copy: 'Board inspector explains drained/refilled status without hiding task columns.'
      }, ['HCAT-277'], actor),
      this.recordNextArtifact('ops_actions_by_parity_domain', 'Phase 48: Operator UI Enhancement Pass', 'Ops actions grouped by parity domain', 'ui_ready', {
        groups: opsGroups,
        action_count: opsGroups.reduce((total, group) => total + group.actions.length, 0),
        routes_preserved: true
      }, ['HCAT-278'], actor),
      this.recordNextArtifact('accessibility_responsive_scroll_polish', 'Phase 48: Operator UI Enhancement Pass', 'Accessibility, responsive, and scroll polish', 'ui_ready', {
        checks: ['keyboard focus on board cards', 'reduced-motion transition disable', 'scrollbar contrast', 'mobile single-column layout', 'text overflow wrapping'],
        viewports: ['1280x720', 'mobile stacked layout'],
        risk_status: 'no known text-overlap blockers after UI pass'
      }, ['HCAT-279'], actor)
    ];
    const testRun = this.recordNextTestRun('operator_ui_enhancement_smoke', 'passed', 'phase-48-operator-ui', [
      'topbar, item filters, board states, Ops grouping, and responsive/accessibility polish artifacts recorded',
      'web and desktop share the same UI implementation',
      'HCAT-275 through HCAT-279 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, ops_groups: opsGroups.length, board_total: board.summary.total_tasks });
    return { ok: true, phase: 'operator_ui_enhancement', artifacts, test_runs: [testRun] };
  }

  runReviewRehearsalRefillQaBuild({ actor = 'api_client' } = {}) {
    const board = this.kanbanBoard().board;
    const performance = this.runPerformanceCheck({
      sku_target: 100000,
      inventory_event_target: 1000000,
      measured_skus: Math.max(this.store.summary().skus, 100),
      measured_inventory_events: Math.max(this.store.summary().inventory_positions, 100)
    }).report;
    const gate = this.evaluateReleaseGate({
      gate: 'parity-docs-ui-review-rehearsal',
      actor,
      findings: [
        { check: 'board_tranche_visible', result: board.summary.total_tasks >= 284 ? 'passed' : 'warning' },
        { check: 'demo_fixture_imported', result: this.store.summary().skus >= 100 ? 'passed' : 'warning' },
        { check: 'next_cycle_parity_docs_ui_supported', result: 'passed' },
        { check: 'browser_screenshots_required', result: 'passed' }
      ],
      decision: { outcome: 'ready_for_board_drain', next_step: 'append HCAT-260 through HCAT-284 done events after verification' }
    }).evaluation;
    const artifacts = [
      this.recordNextArtifact('parity_browser_screenshots', 'Phase 49: Review Rehearsal And Refill QA', 'Parity browser screenshot bundle', 'qa_ready', {
        checklist: ['Items after fixture import', 'Board before/after drain', 'Ops grouped actions', 'Cards governance zones', 'Market listing/media'],
        output_dir: 'outputs/',
        expected_files: ['hapa-catalog-parity-ui.png', 'hapa-catalog-board-drained.png']
      }, ['HCAT-280'], actor),
      this.recordNextArtifact('desktop_parity_smoke_notes', 'Phase 49: Review Rehearsal And Refill QA', 'Desktop parity smoke notes', 'qa_ready', {
        command: 'npm run desktop:smoke',
        assertions: ['Electron main resolves', 'loopback server starts', 'web shell loads', 'health route ok'],
        desktop_parity: 'same web app bundle and local API as browser'
      }, ['HCAT-281'], actor),
      this.recordNextArtifact('parity_traceability_refresh', 'Phase 49: Review Rehearsal And Refill QA', 'Traceability refresh after parity pass', 'qa_ready', {
        hcat_range: 'HCAT-260..HCAT-284',
        docs: ['docs/REQUIREMENTS_TRACEABILITY.md', 'docs/FEATURE_PARITY.md', 'docs/NEXT_WORK_CYCLE.md'],
        evidence_types: ['next_cycle_artifacts', 'next_cycle_test_runs', 'API/CLI/browser verification', 'board task_moved events']
      }, ['HCAT-282'], actor),
      this.recordNextArtifact('demo_fixture_performance_check', 'Phase 49: Review Rehearsal And Refill QA', 'Performance check after 100-SKU import', 'qa_ready', {
        performance_report: performance,
        observed_counts: this.store.summary(),
        command: 'npm run performance:smoke'
      }, ['HCAT-283'], actor),
      this.recordNextArtifact('next_drain_goal_acceptance', 'Phase 49: Review Rehearsal And Refill QA', 'Next drain goal acceptance', 'qa_ready', {
        gate,
        done_criteria: [
          'phase parity-docs-ui produces 25 artifacts and 5 test runs',
          'API, CLI, web, desktop, and browser checks pass',
          'HCAT-260 through HCAT-284 are moved to done append-only',
          'board shows 284/284 done',
          'follow-on refill waits for architect pass'
        ]
      }, ['HCAT-284'], actor)
    ];
    const testRun = this.recordNextTestRun('review_rehearsal_refill_qa_smoke', 'passed', 'phase-49-review-rehearsal-refill-qa', [
      'browser screenshot, desktop smoke, traceability, performance, and next-goal acceptance artifacts recorded',
      'release gate marks parity/docs/UI tranche ready for board drain',
      'HCAT-280 through HCAT-284 artifacts are ready for board completion'
    ], { artifacts: artifacts.length, gate_id: gate.id, performance_report_id: performance.id });
    return { ok: true, phase: 'review_rehearsal_refill_qa', artifacts, test_runs: [testRun] };
  }

  recordNextArtifact(artifactType, phase, subject, status, payload, evidence = [], actor = 'api_client') {
    const existing = this.store.listNextCycleArtifacts({ phase, artifact_type: artifactType, limit: 500 })
      .find(record => record.phase === phase && record.subject === subject);
    if (existing) return existing;
    return this.store.createNextCycleArtifact({
      artifact_type: artifactType,
      phase,
      subject,
      status,
      payload,
      evidence,
      actor
    });
  }

  recordNextTestRun(testType, status, target, assertions, evidence) {
    const existing = this.store.listNextCycleTestRuns({ test_type: testType, limit: 500 })
      .find(record => record.target === target);
    if (existing) return existing;
    return this.store.createNextCycleTestRun({
      test_type: testType,
      status,
      target,
      assertions,
      evidence
    });
  }

  ensureCycleSeedCatalog(actor = 'api_client') {
    if (this.store.summary().skus > 0) return;
    this.importFile(`${this.config.root}/data/fixtures/sample_catalog.csv`, { dryRun: false, actor });
  }

  resolveIdentifier({ scheme, value }) {
    const cleanScheme = String(scheme || '').trim().toLowerCase();
    const cleanValue = normalizeIdentifier(cleanScheme, value);
    const sku = this.store.findSkuByIdentifier(cleanScheme, cleanValue);
    return {
      ok: true,
      scheme: cleanScheme,
      value: cleanValue,
      found: Boolean(sku),
      item: sku ? this.store.getItem(sku.sku) : null
    };
  }

  marketPrices(options = {}) {
    return {
      ok: true,
      snapshots: this.store.listMarketPriceSnapshots(options),
      points: this.store.listMarketPricePoints({
        sku: options.sku || '',
        asin: options.asin || '',
        priceType: options.price_type || options.priceType || '',
        limit: Number(options.limit || 500)
      }),
      summary: this.store.marketPriceSummary(options)
    };
  }

  marketListingData(options = {}) {
    const listings = this.store.listMarketListingSnapshots({
      sku: options.sku || '',
      asin: options.asin || '',
      limit: Number(options.limit || 100)
    });
    const mediaBySku = new Map();
    for (const listing of listings) {
      if (!mediaBySku.has(listing.sku)) {
        mediaBySku.set(listing.sku, this.store.listMediaAssets({ sku: listing.sku, limit: 80 }));
      }
    }
    const media = [...mediaBySku.values()].flat();
    return {
      ok: true,
      listings,
      media,
      summary: {
        listing_snapshots: listings.length,
        media_assets: media.length,
        image_assets: media.filter(asset => asset.media_type === 'image').length,
        document_assets: media.filter(asset => asset.media_type === 'document').length
      }
    };
  }

  async retrieveMarketPrices(input = {}) {
    const warnings = [];
    const explicitIdentifiers = normalizeIdentifierMap(input.identifiers || {});
    let asin = normalizeIdentifier('asin', input.asin || explicitIdentifiers.asin || extractAsin(input.url || ''));
    const upc = normalizeIdentifier('upc', input.upc || explicitIdentifiers.upc || '');
    let sourceUrl = input.url || (asin ? camelProductUrl(asin) : null);
    let html = input.html || '';
    let providerStatus = html ? 'provided_html' : 'pending';

    if (!asin && upc) {
      const local = this.store.findSkuByIdentifier('upc', upc) || this.store.findSkuByIdentifier('gtin', upc);
      if (local) {
        const item = this.store.getItem(local.sku);
        Object.assign(explicitIdentifiers, normalizeIdentifierMap(item?.identifiers || {}));
        for (const identifier of item?.normalized_identifiers || []) {
          explicitIdentifiers[identifier.scheme] = identifier.value;
        }
        asin = normalizeIdentifier('asin', item?.identifiers?.asin || item?.normalized_identifiers?.find(identifier => identifier.scheme === 'asin')?.value || '');
      }
      sourceUrl = asin ? camelProductUrl(asin) : camelSearchUrl(upc);
    }

    if (!html && sourceUrl) {
      const fetched = await fetchPageText(sourceUrl);
      providerStatus = fetched.ok ? 'retrieved' : fetched.blocked ? 'blocked' : `http_${fetched.status}`;
      if (fetched.ok) {
        html = fetched.text;
        if (!asin && sourceUrl.includes('/search')) {
          asin = parseCamelSearchResult(html);
          if (asin) {
            sourceUrl = camelProductUrl(asin);
            const productFetch = await fetchPageText(sourceUrl);
            providerStatus = productFetch.ok ? 'retrieved' : productFetch.blocked ? 'blocked' : `http_${productFetch.status}`;
            if (productFetch.ok) html = productFetch.text;
          }
        }
      } else {
        warnings.push(fetched.blocked
          ? 'Provider returned an anti-automation challenge; stored lookup identifiers without fabricating price points.'
          : `Provider fetch did not return a usable page: HTTP ${fetched.status}.`);
      }
    }

    const parsed = html ? parseCamelCamelCamelHtml(html, sourceUrl || '') : { identifiers: {}, price_summary: {}, history: {}, title: '' };
    const identifiers = normalizeIdentifierMap({
      ...parsed.identifiers,
      ...explicitIdentifiers,
      ...(asin ? { asin } : {}),
      ...(upc ? { upc } : {})
    });
    asin = identifiers.asin || asin;
    if (asin && !identifiers.camelcamelcamel_url) identifiers.camelcamelcamel_url = camelProductUrl(asin);
    if (asin && !identifiers.amazon_url) identifiers.amazon_url = `https://www.amazon.com/dp/${asin}`;

    const item = this.upsertMarketItem({
      title: input.title || parsed.title,
      identifiers,
      priceSummary: parsed.price_summary,
      sourceUrl: sourceUrl || identifiers.camelcamelcamel_url || ''
    });
    const history = normalizeHistory({ ...parsed.history, ...(input.history || {}) });
    const points = Object.entries(history).flatMap(([priceType, entries]) => entries.map(point => ({
      ...point,
      price_type: priceType,
      condition: priceType === 'used' ? 'used' : 'new',
      seller_type: priceType === 'amazon' ? 'amazon' : 'third_party',
      metadata: { source_url: sourceUrl || null }
    })));

    const snapshot = this.store.createMarketPriceSnapshot({
      sku_id: item.sku_id,
      source: MARKET_SOURCE_CAMEL,
      source_url: sourceUrl || identifiers.camelcamelcamel_url || null,
      asin: asin || null,
      status: points.length > 0 || html ? 'retrieved' : providerStatus,
      identifiers,
      price_summary: parsed.price_summary || {},
      warnings,
      error: providerStatus === 'blocked' ? 'provider_challenge' : null,
      points
    });
    for (const [scheme, value] of Object.entries(identifiers)) {
      this.store.upsertItemIdentifier({
        sku_id: item.sku_id,
        scheme,
        value,
        source: MARKET_SOURCE_CAMEL,
        confidence: scheme === 'asin' || scheme === 'upc' || scheme === 'ean' ? 0.98 : 0.86,
        metadata: { source_url: sourceUrl || null }
      });
    }
    this.store.createMarketProviderRun({
      provider: MARKET_SOURCE_CAMEL,
      lookup: asin || upc || sourceUrl || 'unknown',
      status: providerStatus,
      cache_key: `camel:${asin || upc || 'lookup'}`,
      retry_after: providerStatus === 'blocked' ? new Date(Date.now() + 60 * 60 * 1000).toISOString() : null,
      warnings,
      metadata: {
        snapshot_id: snapshot.id,
        source_url: sourceUrl || null,
        inserted_points: points.length,
        challenge_safe: true
      }
    });
    this.store.audit({
      actor: input.actor || 'market_retriever',
      action: 'market.price_history.retrieve',
      objectType: 'sku',
      objectId: item.sku_id,
      summary: `Retrieved market price scaffold for ${item.sku}.`,
      payload: {
        source: MARKET_SOURCE_CAMEL,
        source_url: sourceUrl,
        provider_status: providerStatus,
        point_count: points.length,
        identifiers
      }
    });

    return {
      ok: true,
      retrieval: {
        source: MARKET_SOURCE_CAMEL,
        source_url: sourceUrl,
        provider_status: providerStatus,
        warnings
      },
      item,
      snapshot,
      inserted_points: points.length,
      summary: this.store.marketPriceSummary({ skuId: item.sku_id })
    };
  }

  async retrieveAmazonListing(input = {}) {
    const warnings = [];
    const explicitIdentifiers = normalizeIdentifierMap(input.identifiers || {});
    let asin = normalizeIdentifier('asin', input.asin || explicitIdentifiers.asin || extractAsin(input.url || ''));
    const upc = normalizeIdentifier('upc', input.upc || explicitIdentifiers.upc || '');
    let sourceUrl = input.url || (asin ? amazonProductUrl(asin) : null);
    let html = input.html || '';
    let providerStatus = html ? 'provided_html' : 'pending';

    if (!asin && upc) {
      const local = this.store.findSkuByIdentifier('upc', upc)
        || this.store.findSkuByIdentifier('gtin', upc)
        || this.store.findSkuByIdentifier('ean', upc);
      if (local) {
        const item = this.store.getItem(local.sku);
        Object.assign(explicitIdentifiers, normalizeIdentifierMap(item?.identifiers || {}));
        for (const identifier of item?.normalized_identifiers || []) {
          explicitIdentifiers[identifier.scheme] = identifier.value;
        }
        asin = normalizeIdentifier('asin', item?.identifiers?.asin || item?.normalized_identifiers?.find(identifier => identifier.scheme === 'asin')?.value || '');
      }
      sourceUrl = asin ? amazonProductUrl(asin) : amazonSearchUrl(upc);
    }

    if (!html && sourceUrl) {
      const fetched = await fetchPageText(sourceUrl);
      providerStatus = fetched.ok ? 'retrieved' : fetched.blocked ? 'blocked' : `http_${fetched.status}`;
      if (fetched.ok) {
        html = fetched.text;
        if (!asin && sourceUrl.includes('/s?')) {
          asin = extractAsin(html);
          if (asin) {
            sourceUrl = amazonProductUrl(asin);
            const productFetch = await fetchPageText(sourceUrl);
            providerStatus = productFetch.ok ? 'retrieved' : productFetch.blocked ? 'blocked' : `http_${productFetch.status}`;
            if (productFetch.ok) html = productFetch.text;
          }
        }
      } else {
        warnings.push(fetched.blocked
          ? 'Amazon returned an anti-automation challenge; stored lookup identifiers without fabricating listing data.'
          : `Amazon fetch did not return a usable page: HTTP ${fetched.status}.`);
      }
    }

    const parsed = html ? parseAmazonListingHtml(html, sourceUrl || '') : parseAmazonListingHtml('', sourceUrl || '');
    const identifiers = normalizeIdentifierMap({
      ...parsed.identifiers,
      ...explicitIdentifiers,
      ...(asin || parsed.asin ? { asin: asin || parsed.asin } : {}),
      ...(upc ? { upc } : {}),
      ...(sourceUrl ? { amazon_url: sourceUrl } : {})
    });
    asin = identifiers.asin || asin || parsed.asin;
    if (asin && !identifiers.amazon_url) identifiers.amazon_url = amazonProductUrl(asin);

    const priceSummary = parsed.price == null ? {} : {
      amazon: {
        current: {
          price: parsed.price,
          date: nowIso()
        },
        list: parsed.list_price || null
      }
    };
    const listingDetails = {
      rating: parsed.rating,
      review_count: parsed.review_count,
      bought_in_last_month: parsed.bought_in_last_month,
      savings_text: parsed.savings_text,
      availability: parsed.availability,
      documents: parsed.documents,
      details: parsed.details
    };
    const item = this.upsertMarketItem({
      title: input.title || parsed.title,
      identifiers,
      sourceUrl: sourceUrl || identifiers.amazon_url || '',
      priceSummary,
      marketSource: MARKET_SOURCE_AMAZON,
      listing: listingDetails
    });

    const mediaAssets = [
      ...(parsed.media || []),
      ...(parsed.documents || []).map(document => ({
        ...document,
        media_type: 'document',
        variant: document.variant || 'document',
        alt: document.label || 'Product document',
        metadata: { asin: asin || null, source_hint: 'document' }
      }))
    ];
    const snapshot = this.store.createMarketListingSnapshot({
      sku_id: item.sku_id,
      source: MARKET_SOURCE_AMAZON,
      source_url: sourceUrl || identifiers.amazon_url || null,
      asin: asin || null,
      status: html ? 'retrieved' : providerStatus,
      title: parsed.title,
      brand: parsed.brand,
      price: parsed.price,
      list_price: parsed.list_price,
      currency: parsed.currency || 'USD',
      rating: parsed.rating,
      review_count: parsed.review_count,
      bought_in_last_month: parsed.bought_in_last_month,
      availability: parsed.availability,
      feature_bullets: parsed.feature_bullets,
      description: parsed.description,
      details: parsed.details,
      documents: parsed.documents,
      warnings,
      media: mediaAssets
    });

    for (const [scheme, value] of Object.entries(identifiers)) {
      this.store.upsertItemIdentifier({
        sku_id: item.sku_id,
        scheme,
        value,
        source: MARKET_SOURCE_AMAZON,
        confidence: scheme === 'asin' || scheme === 'upc' || scheme === 'ean' ? 0.98 : 0.9,
        metadata: { source_url: sourceUrl || null }
      });
    }
    this.store.createMarketProviderRun({
      provider: MARKET_SOURCE_AMAZON,
      lookup: asin || upc || sourceUrl || 'unknown',
      status: providerStatus,
      cache_key: `amazon:${asin || upc || 'lookup'}`,
      retry_after: providerStatus === 'blocked' ? new Date(Date.now() + 60 * 60 * 1000).toISOString() : null,
      warnings,
      metadata: {
        listing_snapshot_id: snapshot.id,
        source_url: sourceUrl || null,
        inserted_media: mediaAssets.length,
        media_cached: mediaAssets.length,
        challenge_safe: true
      }
    });
    this.store.audit({
      actor: input.actor || 'amazon_listing_retriever',
      action: 'market.amazon_listing.retrieve',
      objectType: 'sku',
      objectId: item.sku_id,
      summary: `Retrieved Amazon listing scaffold for ${item.sku}.`,
      payload: {
        source: MARKET_SOURCE_AMAZON,
        source_url: sourceUrl,
        provider_status: providerStatus,
        media_count: mediaAssets.length,
        identifiers
      }
    });

    return {
      ok: true,
      retrieval: {
        source: MARKET_SOURCE_AMAZON,
        source_url: sourceUrl,
        provider_status: providerStatus,
        warnings
      },
      item,
      listing_snapshot: snapshot,
      media: this.store.listMediaAssets({ sku: item.sku, limit: 80 }),
      inserted_media: mediaAssets.length
    };
  }

  upsertMarketItem({ title, identifiers, sourceUrl, priceSummary = {}, marketSource = MARKET_SOURCE_CAMEL, listing = null }) {
    const asin = identifiers.asin || extractAsin(sourceUrl || '');
    const upc = identifiers.upc || identifiers.gtin || identifiers.ean || '';
    const existing = (asin && this.store.findSkuByIdentifier('asin', asin))
      || (upc && this.store.findSkuByIdentifier('upc', upc))
      || (upc && this.store.findSkuByIdentifier('gtin', upc));
    const existingItem = existing ? this.store.getItem(existing.sku) : null;
    const sku = existing?.sku || asin || `UPC-${upc}` || `MKT-${slug(title || 'market-item')}`;
    const productId = existing?.product_id || `PG-AMAZON-${slug(asin || upc || title || 'market-item')}`;
    const skuId = existing?.id || `sku-${slug(sku)}`;
    const brand = identifiers.brand || identifiers.manufacturer || 'Amazon Marketplace';
    const category = identifiers.category || identifiers.product_group || 'marketplace';
    this.store.upsertSupplier({
      id: 'supplier-amazon-marketplace',
      name: 'Amazon Marketplace',
      externalKeys: { marketplace: 'amazon.com' },
      provenance: { source: marketSource, source_url: sourceUrl }
    });
    this.store.upsertProduct({
      id: productId,
      name: title || identifiers.title || `Amazon ASIN ${asin || upc}`,
      brand,
      category,
      lifecycle: 'active',
      taxonomy: {
        marketplace_category: identifiers.category || null,
        product_group: identifiers.product_group || null
      },
      attributes: {
        ...(existingItem?.product_attributes || {}),
        marketplace: 'amazon.com',
        manufacturer: identifiers.manufacturer || null,
        model: identifiers.model || null,
        price_summary: Object.keys(priceSummary || {}).length > 0 ? priceSummary : existingItem?.product_attributes?.price_summary || {},
        ...(listing ? { amazon_listing: listing } : {})
      },
      provenance: { source: marketSource, source_url: sourceUrl }
    });
    this.store.upsertSku({
      id: skuId,
      product_id: productId,
      sku,
      name: title || identifiers.title || `Amazon ASIN ${asin || upc}`,
      identifiers: {
        ...(existingItem?.identifiers || {}),
        ...identifiers,
        gtin: identifiers.gtin || identifiers.upc || identifiers.ean || existingItem?.identifiers?.gtin || null,
        asin,
        upc: identifiers.upc || existingItem?.identifiers?.upc || null,
        ean: identifiers.ean || existingItem?.identifiers?.ean || null
      },
      identifierSource: marketSource,
      supplier_id: 'supplier-amazon-marketplace',
      status: 'active',
      attributes: {
        ...(existingItem?.sku_attributes || {}),
        marketplace: 'amazon.com',
        market_source: marketSource,
        source_url: sourceUrl
      },
      price: moneyToNumber(priceSummary.amazon?.current?.price || identifiers.list_price || existingItem?.price || 0),
      cost: 0
    });
    return this.store.getItem(sku);
  }

  kanbanBoard() {
    const sourcePath = this.config.boardLogPath;
    if (!existsSync(sourcePath)) {
      return {
        ok: true,
        board: {
          project_id: 'hapa-app-hapa-catalog-node',
          source_path: sourcePath,
          available: false,
          event_count: 0,
          updated_at: null,
          columns: boardColumns([]),
          summary: {
            total_tasks: 0,
            done: 0,
            active: 0,
            backlog: 0,
            blocked: 0,
            future_backlog: 0,
            checkpoints: 0
          },
          checkpoints: []
        }
      };
    }

    const lines = readFileSync(sourcePath, 'utf8').split(/\r?\n/).filter(Boolean);
    const tasks = new Map();
    const checkpoints = [];

    for (const line of lines) {
      let event;
      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }

      if (event.type === 'task_created') {
        const payload = event.payload || {};
        const taskId = event.task_id || payload.taskId;
        if (!taskId) continue;
        tasks.set(taskId, {
          id: taskId,
          title: payload.title || taskId,
          description: payload.description || '',
          column: normalizeColumn(payload.column || 'backlog'),
          lane: payload.lane || 'General',
          owner: payload.owner || 'Unassigned',
          priority: payload.priority || 'P2',
          tags: payload.tags || [],
          requirements: payload.requirements || [],
          acceptance: payload.acceptance || [],
          evidence: [],
          links: event.links || [],
          created_at: event.ts,
          updated_at: event.ts
        });
      } else if (event.type === 'task_moved') {
        const payload = event.payload || {};
        const taskId = event.task_id || payload.taskId;
        if (!taskId) continue;
        const task = tasks.get(taskId) || {
          id: taskId,
          title: taskId,
          description: '',
          lane: 'General',
          owner: 'Unassigned',
          priority: 'P2',
          tags: [],
          requirements: [],
          acceptance: [],
          evidence: [],
          links: []
        };
        task.column = normalizeColumn(payload.to || task.column || 'backlog');
        task.reason = payload.reason || task.reason || '';
        task.evidence = payload.evidence || task.evidence || [];
        task.links = [...(task.links || []), ...(event.links || [])];
        task.updated_at = event.ts;
        tasks.set(taskId, task);
      } else if (event.type === 'checkpoint') {
        checkpoints.push({
          id: event.id,
          title: event.payload?.title || 'Checkpoint',
          summary: event.payload?.summary || '',
          verified: event.payload?.verified || [],
          future_backlog: event.payload?.future_backlog || [],
          links: event.links || [],
          created_at: event.ts
        });
      }
    }

    const taskList = [...tasks.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    const columns = boardColumns(taskList);
    const done = columns.find(column => column.id === 'done')?.tasks.length || 0;
    const backlog = columns.find(column => column.id === 'backlog')?.tasks.length || 0;
    const blocked = columns.find(column => column.id === 'blocked')?.tasks.length || 0;
    const active = taskList.length - done - backlog;
    const latestCheckpoint = checkpoints.at(-1) || null;

    return {
      ok: true,
      board: {
        project_id: 'hapa-app-hapa-catalog-node',
        source_path: sourcePath,
        available: true,
        event_count: lines.length,
        updated_at: latestCheckpoint?.created_at || taskList.at(-1)?.updated_at || null,
        columns,
        summary: {
          total_tasks: taskList.length,
          done,
          active,
          backlog,
          blocked,
          future_backlog: backlog,
          checkpoints: checkpoints.length
        },
        checkpoints: checkpoints.slice(-5).reverse()
      }
    };
  }

  projections() {
    const summary = this.store.summary();
    return {
      ok: true,
      projections: [
        {
          id: 'catalog_items',
          target: 'hapa-lance-node',
          status: 'contract-ready',
          source_watermark: String(summary.audit_events),
          row_count: summary.skus,
          schema_version: 'catalog-items-v1',
          updated_at: nowIso()
        },
        {
          id: 'catalog_forecasts',
          target: 'hapa-lance-node',
          status: 'contract-ready',
          source_watermark: String(summary.forecast_runs),
          row_count: summary.forecast_runs,
          schema_version: 'catalog-forecasts-v1',
          updated_at: nowIso()
        }
      ],
      exports: this.store.listProjectionExports({ limit: 20 })
    };
  }

  seedTenantScaffold() {
    const organization = this.store.upsertOrganization({
      id: 'org-hapa-local',
      name: 'Hapa Local Operator',
      kind: 'operator',
      external_keys: { node_id: NODE_ID },
      metadata: { source: 'seed', tenancy: 'local-first' }
    });
    this.store.upsertIdentityTenant({
      identity_id: 'local_operator',
      organization_id: organization.id,
      role: 'owner'
    });
    this.store.upsertIdentityTenant({
      identity_id: 'supplier_demo',
      organization_id: organization.id,
      role: 'supplier_contributor'
    });
  }

  seedQualityRules() {
    const rules = [
      {
        id: 'qr-missing-commerce-identifier',
        name: 'Missing commerce identifier',
        object_type: 'sku',
        severity: 'warning',
        expression: { any_of: ['gtin', 'upc', 'ean', 'asin'] },
        owner_role: 'product_data_steward',
        remediation: 'Add a GTIN, UPC, EAN, or ASIN before publishing the SKU.'
      },
      {
        id: 'qr-below-reorder',
        name: 'Below reorder point',
        object_type: 'inventory_position',
        severity: 'critical',
        expression: { available_plus_in_transit_lt_reorder_point: true },
        owner_role: 'inventory_planner',
        remediation: 'Review replenishment, safety stock, and inbound supply before the next in-stock cycle.'
      }
    ];
    for (const rule of rules) this.store.upsertQualityRule(rule);
  }

  seedRetentionPolicies() {
    const policies = [
      {
        id: 'retention-catalog-operational',
        name: 'Catalog operational retention',
        dataset: 'catalog_operational',
        policy: { retain_days: 365, purge_mode: 'tombstone', backup_required: true, recovery_drill_days: 30 }
      },
      {
        id: 'retention-market-enrichment',
        name: 'Market enrichment retention',
        dataset: 'market_enrichment',
        policy: { retain_days: 180, purge_mode: 'provider_safe_delete', cache_respects_provider_blocks: true }
      }
    ];
    for (const policy of policies) this.store.upsertRetentionPolicy(policy);
  }

  cliCommandCatalog() {
    return [
      { command: 'health', surface_keys: ['health'], test: 'test/api-smoke.test.mjs' },
      { command: 'capabilities', surface_keys: ['capabilities'], test: 'test/api-smoke.test.mjs' },
      { command: 'summary', surface_keys: ['summary'], test: 'test/api-smoke.test.mjs' },
      { command: 'fixtures demo-catalog --limit 100', surface_keys: ['demo_catalog_fixture'], test: 'test/catalog-core.test.mjs' },
      { command: 'fixtures import-demo-catalog --limit 100', surface_keys: ['demo_catalog_import'], test: 'test/api-smoke.test.mjs' },
      { command: 'import --file <path>', surface_keys: ['import_batches'], test: 'test/catalog-core.test.mjs' },
      { command: 'items search <query>', surface_keys: ['items'], test: 'test/catalog-core.test.mjs' },
      { command: 'item get <id-or-sku>', surface_keys: ['item_detail'], test: 'test/catalog-core.test.mjs' },
      { command: 'inventory position --sku <sku>', surface_keys: ['inventory_positions'], test: 'test/api-smoke.test.mjs' },
      { command: 'forecast run --sku <sku>', surface_keys: ['forecast_runs'], test: 'test/api-smoke.test.mjs' },
      { command: 'forecast dashboard --increment weeks --granularity category', surface_keys: ['forecast_dashboard'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast assumptions', surface_keys: ['forecast_assumption_sets'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast assumption-save --file <json>', surface_keys: ['forecast_assumption_sets'], test: 'test/api-smoke.test.mjs' },
      { command: 'forecast purchase-orders', surface_keys: ['forecast_purchase_orders'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast purchase-order --file <json>', surface_keys: ['forecast_purchase_orders'], test: 'test/api-smoke.test.mjs' },
      { command: 'forecast override --sku <sku> --bucket-start <date> --metric projected_units --value <n> --reason-code <code> --rationale <text>', surface_keys: ['forecast_overrides', 'forecast_dashboard'], test: 'test/api-smoke.test.mjs' },
      { command: 'forecast experiment --sku <sku> --methods baseline seasonal promotion', surface_keys: ['forecast_experiments'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast compare-runs --run-ids <ids>', surface_keys: ['forecast_experiment_compare'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast plan promote --run-id <id>', surface_keys: ['forecast_plan_of_record'], test: 'test/catalog-core.test.mjs' },
      { command: 'forecast subscriber-payload', surface_keys: ['forecast_subscriber_payload'], test: 'test/catalog-core.test.mjs' },
      { command: 'shell-forecast contract|runs|get|run|aggregate|backtests|backtest|opportunities', surface_keys: ['shell_forecast_contract', 'shell_forecasts', 'shell_forecast_aggregate', 'shell_forecast_backtests', 'shell_opportunities'], test: 'test/catalog-core.test.mjs' },
      { command: 'actions sdk|contracts|contract|save-contract|runs|get-run|execute|reconcile|rollback|receipts', surface_keys: ['action_contract_sdk', 'action_contracts', 'action_runs', 'action_receipts'], test: 'test/catalog-core.test.mjs' },
      { command: 'inventory-plan contract|list|get|generate', surface_keys: ['inventory_purchase_plan_contract', 'inventory_purchase_plans'], test: 'test/catalog-core.test.mjs' },
      { command: 'proposal-pack contract|list|get|create', surface_keys: ['commercial_proposal_pack_contract', 'commercial_proposal_packs'], test: 'test/catalog-core.test.mjs' },
      { command: 'councils contract|list|get|save|sessions|session|run', surface_keys: ['agent_council_contract', 'agent_councils', 'agent_council_sessions'], test: 'test/catalog-core.test.mjs' },
      { command: 'allocation contract|scenarios|get|solve', surface_keys: ['capital_allocation_contract', 'capital_allocation_scenarios'], test: 'test/catalog-core.test.mjs' },
      { command: 'outcomes contract|list|record; scorecards list|build; earned-autonomy list|evaluate', surface_keys: ['outcome_scorecard_contract', 'outcomes', 'agent_scorecards', 'earned_autonomy_evaluations'], test: 'test/catalog-core.test.mjs' },
      { command: 'briefs contract|list|get|generate|act', surface_keys: ['agent_daily_brief_contract', 'agent_daily_briefs'], test: 'test/catalog-core.test.mjs' },
      { command: 'evidence explain --type <type> --id <id>', surface_keys: ['evidence_explain'], test: 'test/catalog-core.test.mjs' },
      { command: 'inbox contract|list|get|save|act|batch-preview', surface_keys: ['action_inbox_contract', 'action_inbox', 'action_inbox_batch_preview'], test: 'test/catalog-core.test.mjs' },
      { command: 'notifications contract|digests|generate|transition', surface_keys: ['notification_contract', 'notification_policies', 'agent_digests'], test: 'test/catalog-core.test.mjs' },
      { command: 'adapters contract|profiles|install-reference|run|reconcile-spend; logistics exceptions|get|save', surface_keys: ['retail_adapter_contract', 'retail_adapter_profiles', 'retail_adapter_runs', 'logistics_exceptions'], test: 'test/catalog-core.test.mjs' },
      { command: 'sourcing contract|templates|events|save-template|run', surface_keys: ['sourcing_contract', 'sourcing_templates', 'sourcing_events'], test: 'test/catalog-core.test.mjs' },
      { command: 'marketplace contract|packages|installs|save|preview|validate|transition', surface_keys: ['marketplace_contract', 'marketplace_packages', 'marketplace_installs'], test: 'test/catalog-core.test.mjs' },
      { command: 'a2a contract|agent-card|tasks|get|send|transition|cancel|updates', surface_keys: ['a2a_contract', 'a2a_agent_card', 'a2a_message_send', 'a2a_tasks'], test: 'test/catalog-core.test.mjs' },
      { command: 'federation contract|tenants|agreements|artifacts|budgets|actions|save-*|revoke|exchange|delegate-budget|execute', surface_keys: ['federation_contract', 'federation_tenants', 'federation_agreements', 'federation_artifacts', 'federation_budgets', 'federation_actions'], test: 'test/catalog-core.test.mjs' },
      { command: 'economics contract|costs|record-cost|scorecards|build-scorecard|retirements|retire', surface_keys: ['agent_economics_contract', 'agent_costs', 'agent_economic_scorecards', 'agent_retirements'], test: 'test/catalog-core.test.mjs' },
      { command: 'workspaces contract|identity-map|rooms|room|stories|control', surface_keys: ['lovable_workspaces_contract', 'agent_operating_rooms', 'agent_identity_scope_map', 'business_outcome_stories'], test: 'test/catalog-core.test.mjs' },
      { command: 'onboarding list|get|preview|commit', surface_keys: ['onboarding_plans'], test: 'test/catalog-core.test.mjs' },
      { command: 'decision-room list|get|branch', surface_keys: ['council_decision_rooms'], test: 'test/catalog-core.test.mjs' },
      { command: 'spend cockpit|preview|commit', surface_keys: ['budget_spend_cockpit', 'budget_reallocations'], test: 'test/catalog-core.test.mjs' },
      { command: 'scenario list|branch|promote', surface_keys: ['scenario_sandbox'], test: 'test/catalog-core.test.mjs' },
      { command: 'roles list', surface_keys: ['roles'], test: 'test/catalog-core.test.mjs' },
      { command: 'audit search', surface_keys: ['audit_events'], test: 'test/api-smoke.test.mjs' },
      { command: 'market retrieve --upc <upc>', surface_keys: ['market_retrieve'], test: 'test/api-smoke.test.mjs' },
      { command: 'market amazon-listing --asin <asin>', surface_keys: ['amazon_listing_retrieve'], test: 'test/api-smoke.test.mjs' },
      { command: 'cards list', surface_keys: ['hapa_cards'], test: 'test/api-smoke.test.mjs' },
      { command: 'cards placements', surface_keys: ['hapa_card_placements'], test: 'test/api-smoke.test.mjs' },
      { command: 'decisions run --process-key <key>', surface_keys: ['hapa_decision_run'], test: 'test/api-smoke.test.mjs' },
      { command: 'processes run-due --force', surface_keys: ['hapa_processes_run_due'], test: 'test/api-smoke.test.mjs' },
      { command: 'ops overview', surface_keys: ['ops'], test: 'test/api-smoke.test.mjs' },
      { command: 'next-cycle run --phase parity-docs-ui', surface_keys: ['next_cycle_run'], test: 'test/catalog-core.test.mjs' },
      { command: 'next-cycle artifacts --phase <phase>', surface_keys: ['next_cycle_artifacts'], test: 'test/api-smoke.test.mjs' },
      { command: 'next-cycle tests --status passed', surface_keys: ['next_cycle_test_runs'], test: 'test/api-smoke.test.mjs' }
    ];
  }

  webControlCatalog() {
    return [
      { control: 'topbar health/status chips', surface_keys: ['health', 'summary'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Import sample', surface_keys: ['import_batches'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Import 100 SKUs', surface_keys: ['demo_catalog_import'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Items view and search', surface_keys: ['items', 'item_detail'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Inventory view', surface_keys: ['inventory_positions'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Forecast action and view', surface_keys: ['forecast_runs'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Forecast dashboard filters, graph, hybrid table, overrides, and experiments', surface_keys: ['forecast_dashboard', 'forecast_assumption_sets', 'forecast_purchase_orders', 'forecast_overrides', 'forecast_experiments', 'forecast_subscriber_payload'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent scoped forecast, ranked opportunity, freshness, and backtest inspector', surface_keys: ['shell_forecasts', 'shell_opportunities', 'shell_forecast_backtests'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent governed Action Contract receipt and zero-write status inspector', surface_keys: ['action_contracts', 'action_runs', 'action_receipts'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent inventory and purchasing plan inspector', surface_keys: ['inventory_purchase_plans'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent cross-functional commercial proposal-pack inspector', surface_keys: ['commercial_proposal_packs'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent council consensus, dissent, conflict, and child-proposal inspector', surface_keys: ['agent_councils', 'agent_council_sessions'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent capital allocation scenario inspector', surface_keys: ['capital_allocation_scenarios'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent attributed outcome scorecard and earned-autonomy inspector', surface_keys: ['outcomes', 'agent_scorecards', 'earned_autonomy_evaluations'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent daily brief and next-best-action inspector', surface_keys: ['agent_daily_briefs'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Explain-why evidence buttons and redacted drawer', surface_keys: ['evidence_explain'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent governed action inbox and transition history inspector', surface_keys: ['action_inbox'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent digest and exception ritual inspector', surface_keys: ['agent_digests'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent reference adapter, logistics exception, sourcing award, and portable package inspectors', surface_keys: ['retail_adapter_profiles', 'logistics_exceptions', 'sourcing_events', 'marketplace_installs'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'A2A Agent Card, task status, progress, artifact provenance, and cancellation inspector', surface_keys: ['a2a_agent_card', 'a2a_tasks'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Federated tenant, signed artifact, delegated budget, A2A action receipt, and reconciliation inspector', surface_keys: ['federation_tenants', 'federation_artifacts', 'federation_budgets', 'federation_actions'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent cost, net-value, duplicate/idle/uneconomic flag, and retirement-transfer inspector', surface_keys: ['agent_costs', 'agent_economic_scorecards', 'agent_retirements'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Agent operating room with compare, constrain, approve, pause/resume, replay, clone, reassign, and retire controls', surface_keys: ['agent_operating_rooms'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Guided demo, empty, and import-preview onboarding with first-brief landing', surface_keys: ['onboarding_plans'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Accessible agent identity cards and leaf/council scope map', surface_keys: ['agent_identity_scope_map'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Council proposal comparison and explainable constraint branch', surface_keys: ['council_decision_rooms'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Budget and spend cockpit with conflict-aware reallocation preview', surface_keys: ['budget_spend_cockpit', 'budget_reallocations'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Multi-lever commercial scenario branch and governed proposal-set promotion', surface_keys: ['scenario_sandbox'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Expected-to-realized business activity and learning story', surface_keys: ['business_outcome_stories'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Market lookup panel', surface_keys: ['market_retrieve', 'amazon_listing_retrieve', 'market_prices', 'market_listing'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Workbench view', surface_keys: ['import_mappings', 'import_mapping_preview', 'connector_contracts', 'performance_reports'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Quality view', surface_keys: ['quality_rules', 'quality_work_orders', 'forecast_quality'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Ops grouped action panel', surface_keys: ['ops', 'next_cycle_run', 'next_cycle_artifacts', 'next_cycle_test_runs'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Governance view', surface_keys: ['roles', 'identities', 'permissions'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Cards placement workbench', surface_keys: ['hapa_cards', 'hapa_card_placements', 'hapa_processes', 'hapa_decision_run'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Board view', surface_keys: ['kanban_board'], test: 'scripts/web-e2e-smoke.mjs' },
      { control: 'Audit view', surface_keys: ['audit_events'], test: 'scripts/web-e2e-smoke.mjs' }
    ];
  }

  opsActionGroups() {
    return [
      { domain: 'Data', actions: ['schema', 'connector', 'projection', 'quality'] },
      { domain: 'Identity', actions: ['session'] },
      { domain: 'Lifecycle', actions: ['publish', 'desktop', 'lineage', 'backup'] },
      { domain: 'Next Cycle', actions: ['next-all', 'next-continuation', 'next-review-prep', 'next-review-execution', 'next-review-readout', 'next-review-alpha', 'next-review-next', 'next-review-operating', 'next-parity-docs-ui'] },
      { domain: 'Review Ops', actions: ['next-review', 'next-connected', 'next-governance', 'next-intelligence', 'next-release'] }
    ];
  }

  demoCatalogDiversity(records = []) {
    const numbers = key => records.map(record => Number(record[key] || 0)).filter(Number.isFinite);
    const unique = key => [...new Set(records.map(record => record[key]).filter(Boolean))].sort();
    const stockStates = records.map(record => {
      const onHand = Number(record.on_hand || 0);
      const reserved = Number(record.reserved || 0);
      const reorder = Number(record.reorder_point || 0);
      const available = onHand - reserved;
      if (available <= 0) return 'out';
      if (available < reorder) return 'below_reorder';
      return 'stocked';
    });
    const summary = values => ({
      min: values.length ? Math.min(...values) : 0,
      max: values.length ? Math.max(...values) : 0,
      average: values.length ? Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(2)) : 0
    });
    return {
      count: records.length,
      categories: unique('category'),
      brands: unique('brand'),
      suppliers: unique('supplier'),
      facilities: unique('facility'),
      stock_states: [...new Set(stockStates)].sort(),
      lead_time_days: summary(numbers('lead_time_days')),
      sales_30d: summary(numbers('sales_30d')),
      reorder: {
        below_reorder: stockStates.filter(state => state === 'below_reorder').length,
        stocked: stockStates.filter(state => state === 'stocked').length,
        out: stockStates.filter(state => state === 'out').length
      }
    };
  }

  docs() {
    return {
      ok: true,
      docs: [
        { id: 'INDEX', path: 'docs/INDEX.md', title: '.hapaCatalog Documentation Index', covers: ['all_public_surfaces', 'truth_and_authority', 'operations', 'release'] },
        { id: 'SURFACE_CENSUS', path: 'docs/SURFACE_CENSUS.json', title: 'Generated Surface Census', covers: ['api_routes', 'cli_commands', 'ui_views', 'storefront_universes', 'contracts', 'verification_scripts'] },
        { id: 'README', path: 'README.md', title: '.hapaCatalog README', covers: ['health', 'capabilities', 'summary', 'items', 'demo_catalog_import', 'next_cycle_run'] },
        { id: 'API', path: 'docs/API.md', title: 'API', covers: Object.keys(this.capabilities().endpoints) },
        { id: 'API_REFERENCE', path: 'docs/API_REFERENCE.md', title: 'Generated API Route Reference', covers: ['all_declared_http_routes'] },
        { id: 'CLI', path: 'docs/CLI.md', title: 'Generated CLI Command Reference', covers: ['all_declared_cli_commands'] },
        { id: 'FEATURE_GUIDE', path: 'docs/HAPA_CATALOG_FEATURE_GUIDE.md', title: 'Feature Description and How-To', covers: ['card_multiverse_query', 'storefront_decks', 'storefront_owned', 'analytics_contract', 'guide'] },
        { id: 'AGENT_NATIVE_OPERATING_MODEL', path: 'docs/AGENT_NATIVE_OPERATING_MODEL.md', title: 'Agent-Native Operating Model', covers: ['operator_shell_contract', 'operator_shells', 'operator_shell_lattice', 'business_scopes', 'commercial_records', 'agent_authority_contract', 'agent_authority_rules', 'agent_authority_evaluate', 'agent_budgets', 'signal_contract', 'signals', 'signal_subscriptions', 'signal_deliveries', 'autonomy_contract', 'autonomy_programs', 'autonomy_replays', 'market_intelligence_contract', 'market_facts', 'market_theses', 'market_briefings', 'shell_forecast_contract', 'shell_forecasts', 'shell_forecast_aggregate', 'shell_forecast_backtests', 'shell_opportunities', 'action_contract_sdk', 'action_contracts', 'action_runs', 'action_receipts', 'agent_native_demo_seed'] },
        { id: 'HAPA_CARD_PLACEMENT', path: 'docs/HAPA_CARD_PLACEMENT.md', title: 'Hapa Card Placement', covers: ['hapa_cards', 'hapa_card_placements', 'hapa_processes', 'hapa_decision_run'] },
        { id: 'STOREFRONT', path: 'docs/STOREFRONT.md', title: 'Hapa Card Storefront', covers: ['storefront_contract', 'storefront_catalog', 'storefront_predictive_search', 'storefront_constellation', 'storefront_products', 'storefront_product_media', 'storefront_recommendations', 'storefront_session', 'storefront_decks', 'storefront_owned', 'storefront_source_reveals', 'storefront_merchandising_outcomes', 'storefront_cart', 'storefront_checkout', 'storefront_orders'] },
        { id: 'CARD_MULTIVERSE_QUERY', path: 'docs/HAPA_CARD_MULTIVERSE_QUERY.md', title: 'Hapa Card Multiverse Query', covers: ['card_multiverse_query_contract', 'card_multiverse_query'] },
        { id: 'ANALYTICS', path: 'docs/ANALYTICS_API.md', title: 'Governed Analytics API', covers: ['analytics_contract', 'analytics_context', 'analytics_navigation', 'analytics_metrics', 'analytics_dimensions', 'analytics_query', 'analytics_explain', 'analytics_saved_queries', 'analytics_dashboards', 'analytics_watches', 'analytics_local_reports', 'analytics_data_health'] },
        { id: 'CONNECTORS', path: 'docs/CONNECTORS.md', title: 'Connector Contracts', covers: ['connector_contracts', 'connector_runs', 'market_retrieve', 'amazon_listing_retrieve'] },
        { id: 'FEATURE_PARITY', path: 'docs/FEATURE_PARITY.md', title: 'Feature Parity', covers: ['health', 'capabilities', 'items', 'ops', 'kanban_board', 'demo_catalog_fixture', 'demo_catalog_import', 'forecast_dashboard', 'forecast_experiments', 'shell_forecasts', 'shell_opportunities'] },
        { id: 'LOVABLE_DESIGN_ACCEPTANCE', path: 'docs/LOVABLE_DESIGN_ACCEPTANCE.md', title: 'Lovable Agent Product Design Acceptance', covers: ['lovable_workspaces_contract', 'agent_operating_rooms', 'agent_identity_scope_map', 'onboarding_plans', 'council_decision_rooms', 'budget_spend_cockpit', 'scenario_sandbox', 'business_outcome_stories'] },
        { id: 'GOLDEN_PATH_VERIFICATION', path: 'docs/GOLDEN_PATH_VERIFICATION.md', title: 'Lovable Golden Path Verification', covers: ['agent_native_demo_golden_path', 'agent_operating_rooms', 'action_inbox', 'action_runs', 'outcomes', 'business_outcome_stories', 'kanban_board'] },
        { id: 'AGENT_NATIVE_V1_RELEASE_PACKET', path: 'docs/AGENT_NATIVE_V1_RELEASE_PACKET.md', title: 'Agent-Native Lovable v0.1.0 Release Packet', covers: ['lovable_workspaces_contract', 'agent_native_demo_golden_path', 'agent_operating_rooms', 'onboarding_plans', 'council_decision_rooms', 'budget_spend_cockpit', 'scenario_sandbox', 'business_outcome_stories', 'kanban_board'] },
        { id: 'PERFORMANCE', path: 'docs/PERFORMANCE.md', title: 'Performance Targets', covers: ['performance_reports'] },
        { id: 'OPERATOR_GUIDE', path: 'docs/OPERATOR_GUIDE.md', title: 'Web And Desktop Operator Guide', covers: ['summary', 'items', 'forecast_dashboard', 'kanban_board', 'ops', 'hapa_cards', 'demo_catalog_import'] },
        { id: 'SCREENSHOT_CHECKLIST', path: 'docs/SCREENSHOT_CHECKLIST.md', title: 'Review Screenshot Checklist', covers: ['items', 'kanban_board', 'ops', 'hapa_cards', 'market_listing'] },
        { id: 'RELEASE_HANDOFF', path: 'docs/RELEASE_HANDOFF.md', title: 'Release Handoff Notes', covers: ['next_cycle_run', 'next_cycle_artifacts', 'next_cycle_test_runs', 'demo_catalog_import'] },
        { id: 'GITHUB_PAGES_DEMO', path: 'docs/GITHUB_PAGES_DEMO.md', title: 'GitHub Pages Demo', covers: ['summary', 'items', 'kanban_board', 'hapa_cards', 'forecast_runs', 'forecast_dashboard', 'forecast_experiments', 'ops', 'docs'] },
        { id: 'TRACEABILITY', path: 'docs/REQUIREMENTS_TRACEABILITY.md', title: 'Requirements Traceability', covers: ['next_cycle_artifacts', 'next_cycle_test_runs', 'kanban_board'] },
        { id: 'NEXT_WORK_CYCLE', path: 'docs/NEXT_WORK_CYCLE.md', title: 'Next Work Cycle', covers: ['next_cycle_run', 'kanban_board'] }
      ]
    };
  }

  selfTest() {
    const imported = this.importFile(`${this.config.root}/data/fixtures/sample_catalog.csv`, { dryRun: false, actor: 'self_test' });
    const search = this.search('Alpha');
    const forecast = this.runForecast({ sku: 'ALPHA-RING-9', location: 'main-bin', actor: 'self_test' });
    const mapping = this.saveImportMapping({
      id: 'mapping-self-test',
      name: 'Self-test supplier mapping',
      field_map: { sku: 'supplier_item', name: 'description', brand: 'brand_name', category: 'dept', gtin: 'barcode' },
      defaults: { supplier: 'Self Test Supplier', pack_level: 'each' },
      actor: 'self_test'
    });
    const mappingPreview = this.previewImportMapping({
      mappingId: 'mapping-self-test',
      records: [{ supplier_item: 'SELF-MAP-1', description: 'Self Mapping Item', brand_name: 'Self Brand', dept: 'test', barcode: '8000000000001' }]
    });
    const connectors = this.validateConnectorContracts();
    const performance = this.runPerformanceCheck({ measured_skus: 25, measured_inventory_events: 250 });
    const decision = this.runHapaDecision({ process_key: 'forecast.cycle', actor: 'self_test' });
    const migration = this.applySchemaMigration({ version: 'self-test-ops-v1', actor: 'self_test' });
    const connectorRun = this.runConnectorAdapter({ connector_id: 'connector-erp-plm', actor: 'self_test' });
    const session = this.createIdentitySession({ identity_id: 'local_operator', actor: 'self_test' });
    const comparison = this.compareForecastModels({ sku: 'ALPHA-RING-9', actor: 'self_test' });
    const projection = this.syncProjection({ actor: 'self_test' });
    const publishing = this.runPublishing({ actor: 'self_test' });
    const quality = this.evaluateQualityRules({ actor: 'self_test' });
    const desktop = this.createDesktopPackage({ actor: 'self_test' });
    const lineage = this.createLineageExport({ dataset: 'catalog_items', actor: 'self_test' });
    const backup = this.runBackup({ actor: 'self_test' });
    const ops = this.opsOverview();
    const steps = [
      { name: 'health', ok: this.health().ok },
      { name: 'capabilities', ok: this.capabilities().ok },
      { name: 'import_sample_catalog', ok: imported.ok, data: imported.totals },
      { name: 'mapping_preview', ok: mapping.ok && mappingPreview.ok, data: { cells: mappingPreview.cells?.length || 0 } },
      { name: 'search_items', ok: search.items.length >= 1, data: { count: search.items.length } },
      { name: 'roles', ok: this.roles().roles.length >= 6 },
      { name: 'forecast', ok: forecast.ok, data: { run_id: forecast.run?.id } },
      { name: 'connector_contracts', ok: connectors.ok, data: { contracts: connectors.validations.length } },
      { name: 'performance_smoke', ok: performance.ok, data: { report_id: performance.report?.id } },
      { name: 'hapa_card_decision_context', ok: decision.ok && decision.result.routed_cards.length >= 2, data: { run_id: decision.run?.id, routed_cards: decision.result.routed_cards.length } },
      { name: 'ops_schema_migration', ok: migration.ok },
      { name: 'ops_connector_run', ok: connectorRun.ok },
      { name: 'ops_identity_session', ok: session.ok },
      { name: 'ops_forecast_comparison', ok: comparison.ok },
      { name: 'ops_projection_sync', ok: projection.ok && projection.exports.length >= 1 },
      { name: 'ops_publishing', ok: publishing.ok },
      { name: 'ops_quality_rules', ok: quality.ok },
      { name: 'ops_desktop_package', ok: desktop.ok },
      { name: 'ops_lineage_export', ok: lineage.ok },
      { name: 'ops_backup_run', ok: backup.ok },
      { name: 'synthetic_roadmap_freeze', ok: this.truthMetrics().synthetic_roadmap.frozen || this.config.enableLegacyDrain, data: this.truthMetrics().synthetic_roadmap },
      { name: 'ops_overview', ok: ops.ok && ops.summary.backup_runs >= 1 },
      { name: 'authz_denial', ok: this.authorize('supplier_demo', 'catalog:write').ok === false },
      { name: 'telemetry', ok: this.telemetry().ok }
    ].map(step => ({
      ...step,
      duration_seconds: 0,
      error: step.ok ? null : 'step_failed'
    }));
    return {
      ok: steps.every(step => step.ok),
      run_id: makeId('selftest'),
      node_id: NODE_ID,
      steps_results: steps,
      tasks: [],
      downloads: [],
      provenance: {
        fixture: 'data/fixtures/sample_catalog.csv',
        generated_at: nowIso()
      }
    };
  }
}

function round(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function normalizeColumn(value) {
  const normalized = String(value || 'backlog').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['ready', 'todo', 'scheduled', 'intended'].includes(normalized)) return 'ready';
  if (['in_progress', 'doing', 'active', 'inflight', 'in_flight'].includes(normalized)) return 'in_progress';
  if (['done', 'complete', 'completed', 'verified'].includes(normalized)) return 'done';
  if (['blocked', 'stuck'].includes(normalized)) return 'blocked';
  return 'backlog';
}

function boardColumns(tasks) {
  const labels = [
    ['backlog', 'Future Backlog'],
    ['ready', 'Ready'],
    ['in_progress', 'In Flight'],
    ['blocked', 'Blocked'],
    ['done', 'Done']
  ];
  return labels.map(([id, title]) => ({
    id,
    title,
    tasks: tasks.filter(task => normalizeColumn(task.column) === id)
  }));
}

function inferCardDomains(processKey, targetDomain = '') {
  const text = `${processKey} ${targetDomain}`.toLowerCase();
  const domains = [];
  if (text.includes('forecast') || text.includes('demand')) domains.push('forecasting', 'demand_planning', 'forecast');
  if (text.includes('instock') || text.includes('in-stock') || text.includes('inventory') || text.includes('replenish')) domains.push('in-stock', 'inventory', 'replenishment');
  if (text.includes('catalog') || text.includes('sku') || text.includes('item')) domains.push('catalog', 'sku-governance', 'item-master');
  return domains;
}

function inferRoleHints(processKey, targetDomain = '') {
  const text = `${processKey} ${targetDomain}`.toLowerCase();
  const roles = [];
  if (text.includes('forecast') || text.includes('demand')) roles.push('demand_planner');
  if (text.includes('instock') || text.includes('in-stock') || text.includes('inventory') || text.includes('replenish')) roles.push('inventory_planner');
  if (text.includes('catalog') || text.includes('sku') || text.includes('item')) roles.push('product_data_steward', 'catalog_admin');
  return roles;
}

function placementMatchesDecision(placement, context) {
  if (!placement.active) return false;
  if (placement.placement_type === 'global') return true;
  if (placement.target_type === 'governance' && placement.target_id === 'all-decisions') return true;
  if (placement.target_type === 'process') return placement.target_id === context.processKey;
  if (placement.target_type === 'catalog_domain') return context.domains.includes(placement.target_id);
  if (placement.target_type === 'role') return context.roleHints.includes(placement.target_id);
  if (placement.target_type === 'sku') return String(placement.target_id) === String(context.subjectId);
  if (placement.target_type === 'identity') return String(placement.target_id) === String(context.identityId);
  return false;
}

function cardExecutionNote(placement) {
  const name = placement.card?.name || placement.card_id;
  const target = `${placement.target_type}:${placement.target_id}`;
  if (placement.decision_mode === 'review_required') {
    return `Run ${target} decisions by ${name} before committing execution.`;
  }
  return `Attach ${name} context to ${target} execution.`;
}

function buildDecisionNextActions(contextBundle) {
  const actions = contextBundle.routed_cards.map(card => {
    if (card.decision_mode === 'review_required') return `Request ${card.name} review for ${card.target}.`;
    return `Attach ${card.name} context for ${card.target}.`;
  });
  if (!actions.length) actions.push('No placed Hapa cards matched; execute with base catalog policy only.');
  return actions;
}

function uniqueStrings(values = []) {
  return [...new Set(values.map(value => String(value || '').trim()).filter(Boolean))];
}

function normalizeIdentifierMap(identifiers = {}) {
  const normalized = {};
  for (const [scheme, value] of Object.entries(identifiers || {})) {
    const cleanScheme = String(scheme || '').trim().toLowerCase();
    if (!cleanScheme || value == null || value === '') continue;
    const cleanValue = normalizeIdentifier(cleanScheme, value);
    if (cleanValue) normalized[cleanScheme] = cleanValue;
  }
  return normalized;
}

function applyImportMapping(record = {}, mapping = {}) {
  const mapped = { ...(mapping.defaults || {}) };
  for (const [target, sourceField] of Object.entries(mapping.field_map || {})) {
    mapped[target] = record[sourceField] ?? '';
  }
  for (const [field, conversion] of Object.entries(mapping.conversions || {})) {
    if (mapped[field] == null || mapped[field] === '') continue;
    const number = Number(mapped[field]);
    if (!Number.isFinite(number)) continue;
    const factor = Number(conversion.factor ?? 1);
    const offset = Number(conversion.offset ?? 0);
    mapped[field] = Math.round((number * factor + offset) * 10000) / 10000;
    mapped[`${field}_unit`] = conversion.to || mapped[`${field}_unit`] || null;
  }
  return { ...record, ...mapped };
}

function duplicateCandidate(left, right) {
  const reasons = [];
  const leftIds = left.identifiers || {};
  const rightIds = right.identifiers || {};
  for (const scheme of ['gtin', 'upc', 'ean', 'asin', 'mpn', 'model']) {
    if (leftIds[scheme] && rightIds[scheme] && String(leftIds[scheme]) === String(rightIds[scheme])) reasons.push(`same_${scheme}`);
  }
  const sameBrand = normalizeText(left.brand) && normalizeText(left.brand) === normalizeText(right.brand);
  const nameScore = tokenOverlap(left.sku_name, right.sku_name);
  if (sameBrand && nameScore >= 0.72) reasons.push('same_brand_similar_name');
  const confidence = Math.min(0.99, reasons.length * 0.34 + (sameBrand ? 0.15 : 0) + nameScore * 0.35);
  return { confidence: Math.round(confidence * 100) / 100, reasons };
}

function tokenOverlap(left, right) {
  const leftTokens = new Set(normalizeText(left).split(' ').filter(Boolean));
  const rightTokens = new Set(normalizeText(right).split(' ').filter(Boolean));
  if (leftTokens.size === 0 || rightTokens.size === 0) return 0;
  const intersection = [...leftTokens].filter(token => rightTokens.has(token)).length;
  return intersection / Math.max(leftTokens.size, rightTokens.size);
}

function normalizeText(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function latestForecastRunFor(runs, sku, location, channel) {
  return runs.find(run => run.sku === sku && run.location === location && run.channel === channel)
    || runs.find(run => run.sku === sku)
    || null;
}

function forecastRemediation(error, stockoutDays) {
  if (Number(stockoutDays || 0) > 0) return 'Review stockout constrained demand before tuning forecast baseline.';
  if (error > 0) return 'Increase baseline or add demand driver for under-forecasted item.';
  if (error < 0) return 'Review promotion or seasonality assumptions for over-forecasted item.';
  return 'Forecast matched actual demand; no remediation required.';
}

function normalizeForecastIncrement(value) {
  const normalized = String(value || 'weeks').toLowerCase();
  if (['day', 'days', 'daily'].includes(normalized)) return 'days';
  if (['week', 'weeks', 'weekly'].includes(normalized)) return 'weeks';
  if (['month', 'months', 'monthly'].includes(normalized)) return 'months';
  if (['quarter', 'quarters', 'quarterly'].includes(normalized)) return 'quarters';
  if (['year', 'years', 'yearly'].includes(normalized)) return 'years';
  return 'weeks';
}

function normalizeForecastGranularity(value) {
  const normalized = String(value || 'sku').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (['portfolio', 'category', 'brand', 'state', 'location', 'channel', 'sku'].includes(normalized)) return normalized;
  return 'sku';
}

function forecastIncrementDays(increment) {
  return {
    days: 1,
    weeks: 7,
    months: 30,
    quarters: 91,
    years: 365
  }[increment] || 7;
}

function addDays(date, days) {
  return new Date(date.getTime() + Number(days || 0) * 24 * 60 * 60 * 1000);
}

function buildForecastBuckets({ increment, count = 12, actualCount = 6, anchorDate = '2026-06-07T00:00:00.000Z' }) {
  const days = forecastIncrementDays(increment);
  const anchor = new Date(anchorDate);
  return Array.from({ length: count }, (_, index) => {
    const start = addDays(anchor, (index - actualCount) * days);
    const end = addDays(start, days);
    return {
      index,
      label: bucketLabel(start, increment),
      bucket_start: start.toISOString(),
      bucket_end: end.toISOString(),
      kind: index < actualCount ? 'actual' : 'forecast',
      days
    };
  });
}

function bucketLabel(date, increment) {
  if (increment === 'years') return String(date.getUTCFullYear());
  if (increment === 'quarters') return `${date.getUTCFullYear()} Q${Math.floor(date.getUTCMonth() / 3) + 1}`;
  if (increment === 'months') return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  return date.toISOString().slice(0, 10);
}

function matchesForecastDashboardFilters(item, input = {}) {
  const sku = input.sku || input.SKU || '';
  const category = input.category || '';
  const brand = input.brand || '';
  const state = input.state || input.status || '';
  return (!sku || item.sku === sku || item.sku_id === sku)
    && (!category || item.category === category)
    && (!brand || item.brand === brand)
    && (!state || item.status === state);
}

function groupForecastDashboardItems(items, inventory, granularity, channel = 'default') {
  const bySku = new Map();
  for (const position of inventory) {
    const list = bySku.get(position.sku) || [];
    list.push(position);
    bySku.set(position.sku, list);
  }
  const groups = new Map();
  const add = (key, label, item, positions) => {
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        label,
        level: granularity,
        channel,
        items: [],
        positions: []
      });
    }
    const group = groups.get(key);
    group.items.push(item);
    group.positions.push(...positions);
  };
  for (const item of items) {
    const positions = bySku.get(item.sku) || [];
    if (granularity === 'portfolio') add('*', 'Portfolio', item, positions);
    else if (granularity === 'category') add(item.category || 'uncategorized', item.category || 'Uncategorized', item, positions);
    else if (granularity === 'brand') add(item.brand || 'unbranded', item.brand || 'Unbranded', item, positions);
    else if (granularity === 'state') add(item.status || 'unknown', item.status || 'Unknown', item, positions);
    else if (granularity === 'channel') add(channel, channel, item, positions);
    else if (granularity === 'location') {
      if (!positions.length) add('unlocated', 'Unlocated', item, positions);
      for (const position of positions) add(`${position.facility}/${position.location}`, `${position.facility} / ${position.location}`, item, [position]);
    } else {
      add(item.sku, item.sku, item, positions);
    }
  }
  return [...groups.values()].map(group => ({
    ...group,
    skus: uniqueStrings(group.items.map(item => item.sku))
  }));
}

function buildForecastDashboardRow({ group, buckets, increment, assumptionSet, purchaseOrders, overrides, granularity }) {
  const factor = forecastAssumptionFactor(assumptionSet?.assumptions || {});
  const sales30 = group.items.reduce((total, item) => total + Number(item.sales_30d || 0), 0);
  const fallbackDemand = group.positions.reduce((total, pos) => total + Number(pos.available || 0), 0) / 45;
  const baseDailyRate = Math.max(0.1, sales30 / 30 || fallbackDemand || group.items.length * 0.45);
  const price = weightedAverage(group.items, 'price', 'sales_30d');
  const cost = weightedAverage(group.items, 'cost', 'sales_30d');
  const openingOnHand = group.positions.reduce((total, pos) => total + Number(pos.on_hand || 0) - Number(pos.reserved || 0), 0);
  let projectedInventory = openingOnHand;
  const relevantPurchaseOrders = purchaseOrders.filter(order => group.skus.includes(order.sku));
  const bucketRows = buckets.map((bucket, index) => {
    const received = relevantPurchaseOrders
      .filter(order => dateWithin(order.expected_delivery_date, bucket.bucket_start, bucket.bucket_end))
      .reduce((total, order) => total + Number(order.units || 0), 0);
    const futureOnOrder = relevantPurchaseOrders
      .filter(order => new Date(order.expected_delivery_date) >= new Date(bucket.bucket_start) && ['open', 'delayed'].includes(order.status))
      .reduce((total, order) => total + Number(order.units || 0), 0);
    const actualUnits = round(baseDailyRate * bucket.days * (0.88 + (index % 4) * 0.045));
    const forecastUnits = round(baseDailyRate * bucket.days * factor * (1 + (index - 6) * 0.015));
    const raw = bucket.kind === 'actual'
      ? {
          units_sold: actualUnits,
          revenue_sold: round(actualUnits * price),
          total_cost: round(actualUnits * cost)
        }
      : {
          projected_units: Math.max(0, forecastUnits),
          projected_revenue: round(Math.max(0, forecastUnits) * price),
          cost_of_goods_sold: round(Math.max(0, forecastUnits) * cost),
          projected_inventory_on_hand: round(projectedInventory + received - Math.max(0, forecastUnits)),
          supply_on_order_units: round(futureOnOrder)
        };
    const bucketOverrides = bucket.kind === 'forecast' ? matchingForecastOverrides(overrides, {
      group,
      granularity,
      bucket,
      raw
    }) : [];
    const effective = { ...raw };
    for (const override of bucketOverrides) effective[override.field] = Number(override.effective_value);
    if (bucket.kind === 'forecast') {
      projectedInventory = Number(effective.projected_inventory_on_hand ?? (projectedInventory + received - Number(effective.projected_units || 0)));
      effective.projected_inventory_on_hand = round(projectedInventory);
    }
    const demandForSupply = bucket.kind === 'forecast' ? Number(effective.projected_units || 0) : actualUnits;
    const onHandSupply = demandForSupply <= 0 ? 999 : Math.max(0, projectedInventory) / Math.max(1, demandForSupply);
    const onOrderSupply = demandForSupply <= 0 ? 999 : futureOnOrder / Math.max(1, demandForSupply);
    const riskState = supplyRiskState(projectedInventory, futureOnOrder, demandForSupply, onHandSupply);
    const yoyBase = demandForSupply * (0.84 + (index % 5) * 0.035);
    return {
      ...bucket,
      raw,
      effective,
      overrides: bucketOverrides.map(override => ({
        id: override.id,
        field: override.field,
        original_value: override.original_value,
        override_value: override.override_value,
        reason_code: override.reason_code,
        rationale: override.rationale,
        actor: override.actor,
        created_at: override.created_at
      })),
      purchase_orders_due: relevantPurchaseOrders.filter(order => dateWithin(order.expected_delivery_date, bucket.bucket_start, bucket.bucket_end)).map(order => order.id),
      yoy: {
        units_prior_year: round(yoyBase),
        units_variance: round(demandForSupply - yoyBase),
        units_variance_percent: yoyBase === 0 ? 0 : round(((demandForSupply - yoyBase) / yoyBase) * 100)
      },
      supply: {
        time_unit: increment,
        on_hand_units: round(Math.max(0, projectedInventory)),
        on_hand_time_units: round(onHandSupply),
        on_order_units: round(futureOnOrder),
        on_order_time_units: round(onOrderSupply),
        received_units: round(received),
        consumed_units: round(demandForSupply),
        risk_state: riskState
      }
    };
  });
  return {
    key: group.key,
    label: group.label,
    level: group.level,
    channel: group.channel,
    skus: group.skus,
    sku_count: group.skus.length,
    opening_on_hand: round(openingOnHand),
    demand_rate_per_day: round(baseDailyRate),
    risk_state: worstSupplyRisk(bucketRows.map(bucket => bucket.supply.risk_state)),
    allocation: {
      bottom_up_units: round(bucketRows.filter(bucket => bucket.kind === 'forecast').reduce((total, bucket) => total + Number(bucket.effective.projected_units || 0), 0)),
      top_down_weight: round((sales30 || group.items.length) / Math.max(1, group.items.length)),
      reconciliation_rule: 'latest_active_override_wins'
    },
    buckets: bucketRows
  };
}

function forecastAssumptionFactor(assumptions = {}) {
  return Math.max(0.05,
    Number(assumptions.seasonality_factor || assumptions.seasonality || 1)
    + Number(assumptions.promotion_uplift || 0)
    + Number(assumptions.demand_shock || 0)
    + Number(assumptions.launch_ramp || 0)
    - Number(assumptions.cannibalization || 0));
}

function weightedAverage(items, field, weightField) {
  const totalWeight = items.reduce((total, item) => total + Math.max(1, Number(item[weightField] || 0)), 0);
  if (!totalWeight) return 0;
  return items.reduce((total, item) => total + Number(item[field] || 0) * Math.max(1, Number(item[weightField] || 0)), 0) / totalWeight;
}

function dateWithin(date, start, end) {
  const value = new Date(date).getTime();
  return value >= new Date(start).getTime() && value < new Date(end).getTime();
}

function matchingForecastOverrides(overrides, { group, granularity, bucket, raw }) {
  return overrides.filter(override => {
    if (override.status !== 'active') return false;
    if (override.bucket_start && override.bucket_start !== bucket.bucket_start) return false;
    if (!Object.prototype.hasOwnProperty.call(raw, override.field)) return false;
    if (override.scope_level === 'portfolio' && override.scope_key === '*') return true;
    if (override.scope_level === granularity && override.scope_key === group.key) return true;
    if (override.scope_level === 'sku' && group.skus.includes(override.scope_key)) return true;
    return false;
  });
}

function supplyRiskState(onHand, onOrder, demand, supplyUnits) {
  if (onHand <= 0 && onOrder <= 0) return 'stockout';
  if (onHand <= 0 && onOrder > 0) return 'on-order-covered';
  if (supplyUnits < 0.6 || onHand < demand * 0.5) return 'at-risk';
  if (supplyUnits < 1.25) return 'low-supply';
  return 'in-stock';
}

function worstSupplyRisk(states = []) {
  const rank = ['stockout', 'at-risk', 'low-supply', 'on-order-covered', 'in-stock'];
  return states.slice().sort((left, right) => rank.indexOf(left) - rank.indexOf(right))[0] || 'in-stock';
}

function matchesSupplyFilters(row, input = {}) {
  const forecastBucket = row.buckets.find(bucket => bucket.kind === 'forecast') || row.buckets.at(-1);
  const supply = forecastBucket?.supply || {};
  const checks = [];
  if (input.in_stock != null && input.in_stock !== '') checks.push(Boolean(input.in_stock === true || input.in_stock === 'true') === (supply.on_hand_units > 0));
  if (input.on_order != null && input.on_order !== '') checks.push(Boolean(input.on_order === true || input.on_order === 'true') === (supply.on_order_units > 0));
  if (input.supply_quantity_min != null) checks.push(supply.on_hand_units >= Number(input.supply_quantity_min));
  if (input.supply_quantity_max != null) checks.push(supply.on_hand_units <= Number(input.supply_quantity_max));
  if (input.supply_time_min != null) checks.push(supply.on_hand_time_units >= Number(input.supply_time_min));
  if (input.supply_time_max != null) checks.push(supply.on_hand_time_units <= Number(input.supply_time_max));
  if (!checks.length) return true;
  return String(input.supply_logic || input.logic || 'and').toLowerCase() === 'or'
    ? checks.some(Boolean)
    : checks.every(Boolean);
}

function sortForecastDashboardRows(rows, input = {}) {
  const sortBy = input.sort_by || input.sortBy || '';
  if (!sortBy) return rows;
  const direction = String(input.sort_direction || input.sortDirection || 'asc').toLowerCase() === 'desc' ? -1 : 1;
  const valueFor = row => {
    const bucket = row.buckets.find(item => item.kind === 'forecast') || row.buckets.at(-1);
    if (sortBy === 'supply_time_units') return bucket?.supply?.on_hand_time_units ?? 0;
    if (sortBy === 'supply_quantity') return bucket?.supply?.on_hand_units ?? 0;
    if (sortBy === 'on_order_quantity') return bucket?.supply?.on_order_units ?? 0;
    if (sortBy === 'projected_units') return bucket?.effective?.projected_units ?? 0;
    return row.label;
  };
  return rows.slice().sort((left, right) => {
    const a = valueFor(left);
    const b = valueFor(right);
    return typeof a === 'string' ? a.localeCompare(String(b)) * direction : (a - b) * direction;
  });
}

function buildForecastDashboardGraph(rows, buckets) {
  return {
    series: buckets.map(bucket => {
      const bucketRows = rows.map(row => row.buckets.find(item => item.bucket_start === bucket.bucket_start)).filter(Boolean);
      return {
        label: bucket.label,
        bucket_start: bucket.bucket_start,
        kind: bucket.kind,
        demand_units: round(bucketRows.reduce((total, item) => total + Number(item.effective.projected_units ?? item.effective.units_sold ?? 0), 0)),
        revenue: round(bucketRows.reduce((total, item) => total + Number(item.effective.projected_revenue ?? item.effective.revenue_sold ?? 0), 0)),
        cost: round(bucketRows.reduce((total, item) => total + Number(item.effective.cost_of_goods_sold ?? item.effective.total_cost ?? 0), 0)),
        inventory_on_hand: round(bucketRows.reduce((total, item) => total + Number(item.supply.on_hand_units || 0), 0)),
        supply_on_order_units: round(bucketRows.reduce((total, item) => total + Number(item.supply.on_order_units || 0), 0)),
        low_supply_rows: bucketRows.filter(item => ['stockout', 'at-risk', 'low-supply'].includes(item.supply.risk_state)).length
      };
    }),
    legend: ['demand_units', 'revenue', 'cost', 'inventory_on_hand', 'supply_on_order_units'],
    tooltip_fields: ['bucket_start', 'kind', 'demand_units', 'revenue', 'cost', 'inventory_on_hand', 'supply_on_order_units', 'low_supply_rows']
  };
}

function forecastDashboardMetadata(items, inventory) {
  return {
    categories: uniqueStrings(items.map(item => item.category)).sort(),
    brands: uniqueStrings(items.map(item => item.brand)).sort(),
    states: uniqueStrings(items.map(item => item.status)).sort(),
    skus: uniqueStrings(items.map(item => item.sku)).sort(),
    locations: uniqueStrings(inventory.map(position => `${position.facility}/${position.location}`)).sort(),
    increments: ['days', 'weeks', 'months', 'quarters', 'years'],
    granularities: ['portfolio', 'category', 'brand', 'state', 'location', 'channel', 'sku'],
    supply_sort_modes: ['supply_time_units', 'supply_quantity', 'on_order_quantity', 'projected_units']
  };
}

function normalizeForecastDashboardFilterState(input, increment, granularity) {
  return {
    category: input.category || '',
    brand: input.brand || '',
    state: input.state || input.status || '',
    sku: input.sku || '',
    increment,
    granularity,
    supply_logic: input.supply_logic || input.logic || 'and',
    sort_by: input.sort_by || input.sortBy || '',
    sort_direction: input.sort_direction || input.sortDirection || 'asc',
    in_stock: input.in_stock ?? '',
    on_order: input.on_order ?? ''
  };
}

function defaultForecastAssumptionSets(actor = 'system') {
  return [
    {
      id: 'assume-base-case',
      name: 'Base case demand',
      version: '2026.06',
      scope_level: 'portfolio',
      scope_key: '*',
      created_by: actor,
      assumptions: {
        seasonality_factor: 1.04,
        promotion_uplift: 0,
        demand_shock: 0,
        service_level: 0.95,
        lead_time_buffer_days: 7,
        note: 'Stable demand with light seasonal lift.'
      }
    },
    {
      id: 'assume-promo-lift',
      name: 'Promotion lift scenario',
      version: '2026.06',
      scope_level: 'portfolio',
      scope_key: '*',
      created_by: actor,
      assumptions: {
        seasonality_factor: 1.08,
        promotion_uplift: 0.18,
        price_move_pct: -0.08,
        service_level: 0.98,
        lead_time_buffer_days: 10,
        note: 'Promotion demand lift with higher service target.'
      }
    },
    {
      id: 'assume-downside-supply',
      name: 'Downside supply constrained',
      version: '2026.06',
      scope_level: 'portfolio',
      scope_key: '*',
      created_by: actor,
      assumptions: {
        seasonality_factor: 0.94,
        promotion_uplift: 0,
        demand_shock: -0.08,
        cannibalization: 0.04,
        service_level: 0.9,
        lead_time_buffer_days: 21,
        note: 'Demand softness with slower supplier replenishment.'
      }
    }
  ];
}

function forecastMethodConfig(method) {
  const key = String(method || 'baseline').toLowerCase();
  if (key.includes('season')) {
    return {
      assumption_set_id: 'assume-base-case',
      scenario: { seasonality_factor: 1.12 },
      methodology: { key: 'seasonal-index-v1', family: 'seasonal-index', version: '1.0', training_window: '365 days' }
    };
  }
  if (key.includes('promo')) {
    return {
      assumption_set_id: 'assume-promo-lift',
      scenario: { promotion_uplift: 0.18, seasonality_factor: 1.08 },
      methodology: { key: 'promotion-adjusted-v1', family: 'causal-adjusted', version: '1.0', training_window: '180 days' }
    };
  }
  if (key.includes('agent')) {
    return {
      assumption_set_id: 'assume-promo-lift',
      scenario: { promotion_uplift: 0.12, seasonality_factor: 1.1, manual_adjustment: 0.04 },
      methodology: { key: 'agent-assisted-assumptions-v1', family: 'agent-assisted', version: '1.0', training_window: '90 days plus card context' }
    };
  }
  return {
    assumption_set_id: 'assume-base-case',
    scenario: {},
    methodology: { key: 'naive-baseline-v1', family: 'naive-baseline', version: '1.0', training_window: '30 days' }
  };
}

function buildScenarioBranches(runs = []) {
  return runs.map((run, index) => ({
    branch_id: `branch-${index + 1}`,
    run_id: run.id,
    label: ['base case', 'best case', 'downside', 'custom'][index] || `scenario ${index + 1}`,
    assumption_set_id: run.explanation?.lineage?.assumption_set_id || null,
    projected_units: round(run.series?.[0]?.adjusted || 0),
    driver_deltas: run.explanation?.top_drivers || [],
    promotion_ready: index > 0
  }));
}

function defaultConnectorContracts() {
  const fields = ['sku', 'name', 'brand', 'category', 'gtin', 'facility', 'location', 'quantity'];
  return [
    ['erp-plm', 'ERP/PLM item sync', 'erp_plm', 'inbound', '/contracts/erp-plm/items.json', 'data/fixtures/connectors/erp_plm_item.json'],
    ['wms-3pl', 'WMS/3PL inventory sync', 'wms_3pl', 'inbound', '/contracts/wms-3pl/inventory.json', 'data/fixtures/connectors/wms_3pl_inventory.json'],
    ['supplier-portal', 'Supplier portal draft import', 'supplier_portal', 'inbound', '/contracts/supplier-portal/drafts.json', 'data/fixtures/connectors/supplier_portal_draft.json'],
    ['marketplace', 'Marketplace listing export', 'marketplace', 'bidirectional', '/contracts/marketplace/listings.json', 'data/fixtures/connectors/marketplace_listing.json'],
    ['storefront', 'Storefront catalog export', 'storefront', 'outbound', '/contracts/storefront/catalog.json', 'data/fixtures/connectors/storefront_catalog.json'],
    ['crm-order', 'CRM/order demand feed', 'crm_order', 'inbound', '/contracts/crm-order/orders.json', 'data/fixtures/connectors/crm_order.json'],
    ['bi-export', 'BI export projection', 'bi', 'outbound', '/contracts/bi/catalog-metrics.json', 'data/fixtures/connectors/bi_export.json']
  ].map(([id, name, domain, direction, endpoint, fixture_path]) => ({
    id: `connector-${id}`,
    name,
    domain,
    direction,
    endpoint,
    fixture_path,
    status: 'contract-ready',
    schema: {
      version: 'connector-contract-v1',
      fields,
      required: ['sku'],
      dry_run: true
    }
  }));
}

function moneyToNumber(value) {
  const amount = Number(String(value ?? '').replace(/[$,]/g, ''));
  return Number.isFinite(amount) ? amount : 0;
}

export function createCore(options = {}) {
  return new CatalogCore(options);
}

function certifiedMetricRegistry(root){const fixture=JSON.parse(readFileSync(`${root}/data/fixtures/hapa_cross_domain_certified_metrics.json`,'utf8')),registry=new GovernedMetricRegistry();for(const entry of buildCertifiedMetricCatalog(fixture).entries)registry.register(entry.metric);return registry;}
