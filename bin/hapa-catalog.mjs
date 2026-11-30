#!/usr/bin/env node
import { createCore, readRecordsFromFile } from '../src/catalog-core.mjs';
import { startServer } from '../src/server.mjs';
import { ANALYTICS_CONTEXT_FIELDS, analyticsContextEnvelope } from '../src/domains/analytics/context.mjs';
import { CatalogOverwindSubscriber } from '../src/overwind-card-subscriber.mjs';

const args = process.argv.slice(2);
const command = ['--help', '-h'].includes(args[0]) ? 'help' : (args[0] || 'help');

function flag(name, fallback = null) {
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  return args[index + 1] ?? true;
}

function has(name) {
  return args.includes(name);
}

function print(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

async function readJsonFile(file) {
  const { readFileSync } = await import('node:fs');
  return JSON.parse(readFileSync(file, 'utf8'));
}

async function withCore(fn) {
  const core = createCore();
  try {
    const result = await fn(core);
    print(result);
    process.exitCode = result && result.ok === false ? 1 : 0;
  } finally {
    core.close();
  }
}

if (command === 'help') {
  print({
    ok: true,
    commands: [
      'health',
      'capabilities',
      'summary',
      'serve',
      'self-test',
      'shells contract',
      'shells list [--status <status>] [--archetype <type>]',
      'shells get --id <shell-id>',
      'shells upsert --file <path>',
      'shells clone --id <shell-id> [--new-id <shell-id>] [--name <name>]',
      'shells pause|resume|retire --id <shell-id> [--reason <text>]',
      'shells history --id <shell-id>',
      'shells validate-lattice [--at <iso>]',
      'shells resolve-scope --id <shell-id> [--at <iso>]',
      'registry contract',
      'registry projections [--agent-id <id>] [--capability <id>] [--query <text>]',
      'registry projection --agent-id <id>',
      'registry discover [--registry-url <url>] [--registry-token <token>] [--capability <id>] [--query <text>]',
      'a2a contract',
      'a2a agent-card --agent-id <id>',
      'a2a tasks [--context-id <id>] [--status <state>] [--target-agent-id <id>]',
      'a2a get --id <task-id>',
      'a2a send|transition --file <path> [--id <task-id>]',
      'a2a cancel --id <task-id> [--reason <text>]',
      'a2a updates --id <task-id> [--after-sequence <n>]',
      'scopes list [--dimension <dimension>] [--active]',
      'scopes upsert --file <path>',
      'demo seed-agent-native [--reset] [--catalog-limit <n>]',
      'demo golden-path',
      'commercial contract',
      'commercial records [--type <type>] [--shell-id <id>] [--status <status>]',
      'commercial get --id <record-id>',
      'commercial create --file <path>',
      'commercial transition --id <record-id> --status <status> [--reason <text>]',
      'authority contract',
      'authority rules [--shell-id <id>] [--action-type <type>]',
      'authority save --file <path>',
      'authority evaluate --shell-id <id> --action-type <type> --scope-key <key> [--amount <n>] [--units <n>] [--margin <0-1>] [--risk-score <n>]',
      'budgets accounts [--shell-id <id>] [--budget-type <type>]',
      'budgets get --id <account-id>',
      'budgets create --file <path>',
      'budgets transact --account-id <id> --entry-type <type> --amount <n> [--idempotency-key <key>]',
      'signals contract',
      'signals list [--provider <name>] [--type <type>] [--truth-class <class>]',
      'signals save --file <path>',
      'signals observe --file <path>',
      'signals subscriptions [--shell-id <id>] [--signal-id <id>]',
      'signals subscribe --file <path>',
      'signals deliveries [--shell-id <id>] [--at <iso>]',
      'autonomy contract',
      'autonomy programs [--shell-id <id>] [--stage <stage>]',
      'autonomy save --file <path>',
      'autonomy replay --file <path>',
      'autonomy stage --id <program-id> --stage <stage> [--reason <text>]',
      'autonomy events [--program-id <id>]',
      'intelligence contract',
      'intelligence facts [--shell-id <id>] [--geography <key>] [--type <type>]',
      'intelligence append-fact --file <path>',
      'intelligence theses [--shell-id <id>] [--geography <key>]',
      'intelligence create-thesis --file <path>',
      'intelligence briefings [--shell-id <id>] [--geography <key>]',
      'shell-forecast contract',
      'shell-forecast runs [--shell-id <id>] [--scope-key <key>] [--truth-class <class>]',
      'shell-forecast get --id <run-id>',
      'shell-forecast run --file <path>',
      'shell-forecast aggregate --file <path>',
      'shell-forecast backtests [--forecast-run-id <id>] [--truth-class <class>]',
      'shell-forecast backtest --file <path>',
      'shell-forecast opportunities [--shell-id <id>] [--forecast-run-id <id>]',
      'actions sdk',
      'actions contracts [--action-type <type>] [--provider-family <family>]',
      'actions contract --id <id> [--version <n>]',
      'actions save-contract --file <path>',
      'actions runs [--shell-id <id>] [--contract-id <id>] [--status <status>]',
      'actions get-run --id <id>',
      'actions execute --file <path>',
      'actions reconcile --id <run-id> --file <path>',
      'actions rollback --id <run-id> [--reason <text>]',
      'actions receipts [--run-id <id>]',
      'inventory-plan contract',
      'inventory-plan list [--shell-id <id>] [--forecast-run-id <id>]',
      'inventory-plan get --id <id>',
      'inventory-plan generate --file <path>',
      'proposal-pack contract',
      'proposal-pack list [--shell-id <id>] [--type <type>]',
      'proposal-pack get --id <id>',
      'proposal-pack create --file <path>',
      'councils contract',
      'councils list [--type <type>]',
      'councils get --id <id>',
      'councils save --file <path>',
      'councils sessions [--council-id <id>]',
      'councils session --id <id>',
      'councils run --file <path>',
      'allocation contract',
      'allocation scenarios [--council-session-id <id>]',
      'allocation get --id <id>',
      'allocation solve --file <path>',
      'outcomes contract',
      'outcomes list [--shell-id <id>]',
      'outcomes record --file <path>',
      'scorecards list [--shell-id <id>]',
      'scorecards build --file <path>',
      'earned-autonomy list [--program-id <id>]',
      'earned-autonomy evaluate --file <path>',
      'briefs contract',
      'briefs list [--shell-id <id>]',
      'briefs get --id <id>',
      'briefs generate --file <path>',
      'briefs act --id <brief-id> --file <path>',
      'evidence explain --type <entity-type> --id <id>',
      'inbox contract',
      'inbox list [filters]',
      'inbox get --id <id>',
      'inbox save --file <path>',
      'inbox act --id <id> --file <path>',
      'inbox batch-preview --file <path>',
      'notifications contract',
      'notifications digests [--shell-id <id>] [--status <status>]',
      'notifications generate --file <path>',
      'notifications transition --id <id> --status <state> [--reason <text>]',
      'adapters contract',
      'adapters profiles [--family inventory|commerce|media|logistics]',
      'adapters install-reference',
      'adapters run --file <path>',
      'adapters reconcile-spend --id <run-id> --file <path>',
      'logistics exceptions [--event-type <type>] [--urgency <level>]',
      'logistics get --id <id>',
      'logistics save --file <path>',
      'sourcing contract|templates|events',
      'sourcing save-template|run --file <path>',
      'marketplace contract|packages|installs',
      'marketplace save --file <path>',
      'marketplace preview|validate --id <package-id> [--version <version>]',
      'marketplace transition --file <path>',
      'federation contract|tenants|agreements|artifacts|budgets|actions',
      'federation save-tenant|save-agreement|exchange|delegate-budget|execute --file <path>',
      'federation revoke --id <agreement-id> [--reason <text>]',
      'economics contract',
      'economics costs [--shell-id <id>] [--cost-type <type>] [--provider <id>]',
      'economics scorecards [--shell-id <id>]',
      'economics retirements',
      'economics record-cost|build-scorecard|retire --file <path>',
      'workspaces contract|identity-map|rooms|stories',
      'workspaces room --id <shell-id>',
      'workspaces control --id <shell-id> --file <path>',
      'onboarding list|get|preview|commit [--id <plan-id>] [--file <path>]',
      'decision-room list|get|branch [--id <session-id>] [--file <path>]',
      'spend cockpit|preview|commit [--id <scenario-id>] [--file <path>]',
      'scenario list|branch|promote [--id <scenario-id>] [--file <path>]',
      'analytics context [--tenant <id>] [--role <role>] [--sphere <scope>] [--sku <sku>] [--date-start <date>] [--date-end <date>] [--currency <code>] [--scenario <id>] [--truth <class>]',
      'analytics plan --file <path>',
      'analytics corpus [--days <7-366>] [--seed <text>] [--include-records]',
      'analytics api-contract',
      'analytics metrics|dimensions [--limit <n>] [--cursor <cursor>]',
      'analytics explain --file <path>',
      'analytics saved-queries|dashboards|watches list [--limit <n>] [--cursor <cursor>]',
      'analytics saved-queries|dashboards|watches save --file <path>',
      'analytics saved-queries|dashboards|watches archive --id <id> --file <path>',
      'analytics list-metrics|describe|ask|query|explain|save|export|dashboard|watch [--id <id>] [--file <path>]',
      'import --file <path> [--dry-run] [--mapping-id <id>] [--mapping-file <path>]',
      'fixtures demo-catalog [--limit <n>]',
      'fixtures import-demo-catalog [--limit <n>] [--dry-run]',
      'mapping save --file <path>',
      'mapping preview --mapping-id <id>|--mapping-file <path> --records-file <path>',
      'items search <query>',
      'item get <id-or-sku>',
      'inventory position --sku <sku>',
      'forecast run --sku <sku> [--location <location>] [--dry-run]',
      'forecast dashboard [--sku <sku>] [--granularity sku|category|brand|portfolio] [--increment days|weeks|months|quarters|years]',
      'forecast explain <run_id>',
      'forecast actuals --file <path>',
      'forecast quality [--sku <sku>]',
      'forecast assumptions [--scope-level <level>]',
      'forecast assumption-save --file <path>',
      'forecast purchase-orders [--sku <sku>]',
      'forecast purchase-order --sku <sku> --units <n> --expected-delivery-date <date>',
      'forecast override --sku <sku> --bucket-start <iso> --field <field> --value <n> --reason-code <code> --rationale <text>',
      'forecast subscriber-payload [--sku <sku>]',
      'forecast experiment --sku <sku>',
      'forecast compare-runs --run-ids <id,id>',
      'forecast plan promote --run-id <id> --rationale <text>',
      'digital list [--sku <sku>]',
      'card-catalog contract|status',
      'overwind status [--card-id <global-card-id>] [--expected-revision <n>]',
      'overwind convergence-portal --card-id <global-card-id> [--expected-revision <n>]',
      'overwind sync',
      'card-catalog products [--query <text>] [--source-family <id>] [--category <id>] [--media-type <type>] [--stock-state <state>] [--group-id <id>]',
      'card-catalog query-v2 [--query <text>] [--source <id>] [--schema-kind <kind>] [--semantic-type <type>] [--canon <state>] [--formation <state>] [--run <id>] [--collection <id>] [--hardpoint <id>] [--relationship <type>] [--history <type>] [--media-role <role>] [--commerce-state <state>]',
      'card-catalog composition-contract|validate --file <rules-cards-inputs-proposal.json>',
      'card-catalog capabilities [--id <capability>] [--surface <surface>] [--cohort <cohort>] [--subject-id <id>]',
      'card-catalog capability-preview|capability-change|provider-kill|provider-outage|capability-rollback --file <governed-command.json>',
      'card-catalog provider-status [--provider-id <id>]',
      'card-catalog provider-certify|provider-observe|provider-quarantine|provider-release --file <command.json>',
      'card-catalog merchandising [--id <shelf-id>]',
      'card-catalog merchandising-command --file <command.json>',
      'card-catalog composition-state --id <composition-id> [--actor-id <actor>]',
      'card-catalog composition-command --file <command.json>',
      'card-catalog get --id <product-id-or-sku>',
      'card-catalog offers [--product-id <id>] [--offer-type <type>]',
      'card-catalog parties [--entity-id <id>] [--offer-id <id>] [--role <role>]',
      'card-catalog groups [--group-id <id>] [--group-type <type>] [--product-id <id>]',
      'card-catalog inventory [--product-id <id>|--sku <sku>]',
      'card-catalog quarantine [--status <status>] [--reason-code <code>]',
      'card-catalog generate [--commit] [--extension <id>]',
      'card-catalog import [--dry-run] [--extension <id>]',
      'storefront contract|catalog [--query <text>] [--category <id>] [--media-type <type>] [--stock-state <state>] [--sort <mode>]',
      'storefront get --id <product-id-or-sku> [--session-key <key>]',
      'storefront recommendations [--product-id <id>] [--session-key <key>]',
      'storefront predictive-search --query <text> [--limit <n>]',
      'storefront hydrate --file <json-with-ids>',
      'storefront constellation --id <product-id> [--session-key <key>]',
      'storefront media-readiness [--force]',
      'storefront product-media --id <product-id> [--media-type <type>] [--offset <n>] [--limit <n>]',
      'storefront session|orders [--session-key <key>]',
      'storefront decks [--session-key <key>]',
      'storefront deck-command --file <json>',
      'storefront deck-compare --file <json>',
      'storefront owned [--session-key <key>] [--equipped-proposal-ids <ids>] [--source-equipped-ids <ids>]',
      'storefront source-reveals',
      'storefront listing-proposals [--session-key <key>]',
      'storefront propose-listing --file <json>',
      'storefront withdraw-listing --id <proposal-id> [--session-key <key>]',
      'storefront order --id <order-id> [--session-key <key>]',
      'storefront cart|compare|wishlist|checkout|place-order --file <json>',
      'mdm detect [--threshold <0-1>]',
      'mdm duplicates',
      'mdm merge --winner-sku <sku> --merged-sku <sku>',
      'connectors contracts',
      'connectors validate',
      'connectors run --connector-id <id> [--commit]',
      'performance report [--measured-skus <n>] [--measured-events <n>]',
      'schema migrations',
      'schema apply [--version <version>] [--name <name>]',
      'import-review create --file <path> [--mapping-id <id>]',
      'import-review rows [--batch-id <id>]',
      'import-review commit --batch-id <id>',
      'sessions create --identity-id <id>',
      'sessions rotate --session-id <id>',
      'forecast compare --sku <sku> [--seasonality <n>] [--promotion-uplift <n>]',
      'pricing scenario --sku <sku> [--target-margin <n>]',
      'lifecycle transition --sku <sku> --to-state <state>',
      'publishing run [--channel <channel>]',
      'telemetry register [--endpoint <endpoint>]',
      'org create --name <name> [--identity-id <id>]',
      'inventory ledger --sku <sku> --quantity <n> [--facility <id>] [--location <id>]',
      'inventory reconcile [--facility <id>]',
      'quality rules',
      'quality evaluate',
      'quality work-orders',
      'desktop package [--platform <platform>]',
      'lineage export [--dataset <dataset>]',
      'retention policies',
      'backup run',
      'review evidence-bundle',
      'events append --event-type <type> --object-type <type> --object-id <id>',
      'projection checkpoint --consumer <id>',
      'credentials ref --provider <id> --label <label>',
      'decisions queue',
      'trust attest',
      'pilot runbook',
      'release-gate evaluate',
      'review decision-record [--record-type <type>] [--status <status>] [--subject <text>]',
      'pilot operation [--operation-type <type>] [--tenant-id <id>]',
      'platform hardening [--check-type <type>] [--target <id>]',
      'agent-governance record [--governance-type <type>] [--process-key <key>]',
      'commercial readiness [--record-type <type>] [--audience <name>]',
      'next-cycle run [--phase review|connected|governance|intelligence|release|continuation|review-prep|review-execution|review-readout|review-alpha|review-next|review-operating|parity-docs-ui|all]',
      'next-cycle artifacts [--phase <phase>] [--status <status>]',
      'next-cycle tests [--status <status>]',
      'ops overview',
      'roles list',
      'audit search',
      'identifier resolve --scheme <scheme> --value <value>',
      'market retrieve [--url <url>] [--asin <asin>] [--upc <upc>] [--html-file <path>]',
      'market prices [--sku <sku>] [--asin <asin>] [--price-type amazon|new|used]',
      'market amazon-listing [--url <url>] [--asin <asin>] [--upc <upc>] [--html-file <path>]',
      'market listing [--sku <sku>] [--asin <asin>]',
      'cards list [--kind avatar|protocol]',
      'cards create --file <path>',
      'cards placements [--target-type <type>] [--target-id <id>]',
      'cards place --card-id <id> --target-type <type> --target-id <id> [--placement-type <type>] [--role governor|advisor|protocol]',
      'decisions context --process-key <key> [--subject-id <id>]',
      'decisions run --process-key <key> [--subject-id <id>]',
      'decisions runs [--process-key <key>]',
      'processes list',
      'processes create --file <path>',
      'processes run-due [--force]',
      'telemetry'
    ]
  });
} else if (command === 'serve') {
  const { url } = await startServer();
  print({ ok: true, url });
} else if (command === 'health') {
  await withCore(core => core.health());
} else if (command === 'capabilities') {
  await withCore(core => core.capabilities());
} else if (command === 'telemetry' && !args[1]) {
  await withCore(core => core.telemetry());
} else if (command === 'summary') {
  await withCore(core => core.summary());
} else if (command === 'shells' && args[1] === 'contract') {
  await withCore(core => core.operatorShellContract());
} else if (command === 'shells' && args[1] === 'list') {
  await withCore(core => core.listOperatorShells({
    status: flag('--status', ''),
    archetype: flag('--archetype', ''),
    registry_agent_id: flag('--registry-agent-id', ''),
    limit: Number(flag('--limit', 200))
  }));
} else if (command === 'shells' && args[1] === 'get') {
  await withCore(core => core.getOperatorShell(flag('--id', '')));
} else if (command === 'shells' && args[1] === 'history') {
  await withCore(core => core.operatorShellHistory(flag('--id', ''), { limit: Number(flag('--limit', 100)) }));
} else if (command === 'shells' && args[1] === 'validate-lattice') {
  await withCore(core => core.validateOperatorShellLattice({ at: flag('--at', undefined) }));
} else if (command === 'shells' && args[1] === 'clone') {
  await withCore(core => core.cloneOperatorShell(flag('--id', ''), {
    id: flag('--new-id', ''),
    name: flag('--name', ''),
    registry_agent_id: flag('--registry-agent-id', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'shells' && ['pause', 'resume', 'retire'].includes(args[1])) {
  const status = args[1] === 'pause' ? 'paused' : args[1] === 'resume' ? 'active' : 'retired';
  await withCore(core => core.changeOperatorShellStatus(flag('--id', ''), status, {
    actor: flag('--actor', 'cli'),
    reason: flag('--reason', '')
  }));
} else if (command === 'shells' && args[1] === 'upsert') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveOperatorShell({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'shells' && args[1] === 'resolve-scope') {
  await withCore(core => core.resolveOperatorShellScope(flag('--id', ''), { at: flag('--at', undefined) }));
} else if (command === 'registry' && args[1] === 'contract') {
  await withCore(core => core.agentRegistryProjectionContract());
} else if (command === 'registry' && args[1] === 'projections') {
  await withCore(core => core.agentRegistryProjections({ agent_id: flag('--agent-id', ''), capability: flag('--capability', ''), q: flag('--query', '') }));
} else if (command === 'registry' && args[1] === 'projection') {
  await withCore(core => core.getAgentRegistryProjection(flag('--agent-id', '')));
} else if (command === 'registry' && args[1] === 'discover') {
  await withCore(core => core.discoverAgentRegistryCapabilities({
    registry_url: flag('--registry-url', ''), registry_token: flag('--registry-token', ''), capability: flag('--capability', ''), q: flag('--query', ''),
    permissions: String(flag('--permissions', '') || '').split(',').filter(Boolean)
  }));
} else if (command === 'a2a' && args[1] === 'contract') {
  await withCore(core=>core.a2aContract());
} else if (command === 'a2a' && args[1] === 'agent-card') {
  await withCore(core=>core.a2aAgentCard(flag('--agent-id','')));
} else if (command === 'a2a' && args[1] === 'tasks') {
  await withCore(core=>core.a2aTasks({contextId:flag('--context-id',''),status:flag('--status',''),targetAgentId:flag('--target-agent-id',''),pageSize:Number(flag('--page-size',100))}));
} else if (command === 'a2a' && args[1] === 'get') {
  await withCore(core=>core.getA2ATask(flag('--id','')));
} else if (command === 'a2a' && args[1] === 'send') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.sendA2AMessage({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'a2a' && args[1] === 'transition') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.transitionA2ATask(flag('--id',''),{...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'a2a' && args[1] === 'cancel') {
  await withCore(core=>core.cancelA2ATask(flag('--id',''),{reason:flag('--reason',''),actor:flag('--actor','cli')}));
} else if (command === 'a2a' && args[1] === 'updates') {
  await withCore(core=>core.a2aTaskUpdates(flag('--id',''),{afterSequence:Number(flag('--after-sequence',0))}));
} else if (command === 'scopes' && args[1] === 'list') {
  await withCore(core => core.businessScopes({
    dimension: flag('--dimension', ''),
    active: has('--active') ? true : null,
    at: flag('--at', undefined),
    limit: Number(flag('--limit', 500))
  }));
} else if (command === 'scopes' && args[1] === 'upsert') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveBusinessScope({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'demo' && args[1] === 'seed-agent-native') {
  await withCore(core => core.seedAgentNativeDemo({
    reset: has('--reset'),
    include_catalog: !has('--no-catalog'),
    catalog_limit: Number(flag('--catalog-limit', 36)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'demo' && args[1] === 'golden-path') {
  await withCore(core => core.agentNativeGoldenPath());
} else if (command === 'commercial' && args[1] === 'contract') {
  await withCore(core => core.commercialDecisionContract());
} else if (command === 'commercial' && args[1] === 'records') {
  await withCore(core => core.commercialRecords({
    record_type: flag('--type', ''),
    shell_id: flag('--shell-id', ''),
    status: flag('--status', ''),
    root_id: flag('--root-id', ''),
    limit: Number(flag('--limit', 500))
  }));
} else if (command === 'commercial' && args[1] === 'get') {
  await withCore(core => core.getCommercialRecord(flag('--id', '')));
} else if (command === 'commercial' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.createCommercialRecord({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'commercial' && args[1] === 'transition') {
  await withCore(core => core.transitionCommercialRecord(flag('--id', ''), {
    status: flag('--status', ''), reason: flag('--reason', ''), actor: flag('--actor', 'cli')
  }));
} else if (command === 'authority' && args[1] === 'contract') {
  await withCore(core => core.agentAuthorityContract());
} else if (command === 'authority' && args[1] === 'rules') {
  await withCore(core => core.agentAuthorityRules({
    shell_id: flag('--shell-id', ''),
    action_type: flag('--action-type', ''),
    status: flag('--status', ''),
    limit: Number(flag('--limit', 500))
  }));
} else if (command === 'authority' && args[1] === 'save') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveAgentAuthorityRule({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'authority' && args[1] === 'evaluate') {
  await withCore(core => core.evaluateAgentAuthority({
    shell_id: flag('--shell-id', ''), action_type: flag('--action-type', ''), scope_key: flag('--scope-key', ''),
    amount: Number(flag('--amount', 0)), units: Number(flag('--units', 0)),
    margin: flag('--margin') == null ? null : Number(flag('--margin')),
    risk_score: flag('--risk-score') == null ? null : Number(flag('--risk-score')),
    account_id: flag('--account-id', ''), create_review: !has('--no-review'), actor: flag('--actor', 'cli')
  }));
} else if (command === 'budgets' && args[1] === 'accounts') {
  await withCore(core => core.agentBudgetAccounts({
    shell_id: flag('--shell-id', ''), budget_type: flag('--budget-type', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500))
  }));
} else if (command === 'budgets' && args[1] === 'get') {
  await withCore(core => core.getAgentBudgetAccount(flag('--id', '')));
} else if (command === 'budgets' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveAgentBudgetAccount({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'budgets' && args[1] === 'transact') {
  await withCore(core => core.transactAgentBudget({
    account_id: flag('--account-id', ''), entry_type: flag('--entry-type', ''), amount: Number(flag('--amount', 0)),
    reference_type: flag('--reference-type', ''), reference_id: flag('--reference-id', ''),
    idempotency_key: flag('--idempotency-key', ''), actor: flag('--actor', 'cli')
  }));
} else if (command === 'signals' && args[1] === 'contract') {
  await withCore(core => core.signalContract());
} else if (command === 'signals' && args[1] === 'list') {
  await withCore(core => core.signals({
    provider: flag('--provider', ''), signal_type: flag('--type', ''), truth_class: flag('--truth-class', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500))
  }));
} else if (command === 'signals' && args[1] === 'save') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveSignal({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'signals' && args[1] === 'observe') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.appendSignalObservation({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'signals' && args[1] === 'subscriptions') {
  await withCore(core => core.signalSubscriptions({ shell_id: flag('--shell-id', ''), signal_id: flag('--signal-id', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'signals' && args[1] === 'subscribe') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveSignalSubscription({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'signals' && args[1] === 'deliveries') {
  await withCore(core => core.signalDeliveries({ shell_id: flag('--shell-id', ''), at: flag('--at', undefined), limit: Number(flag('--limit', 500)) }));
} else if (command === 'autonomy' && args[1] === 'contract') {
  await withCore(core => core.autonomyContract());
} else if (command === 'autonomy' && args[1] === 'programs') {
  await withCore(core => core.autonomyPrograms({ shell_id: flag('--shell-id', ''), action_type: flag('--action-type', ''), stage: flag('--stage', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'autonomy' && args[1] === 'save') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.saveAutonomyProgram({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'autonomy' && args[1] === 'replay') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.runAutonomyReplay({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'autonomy' && args[1] === 'stage') {
  await withCore(core => core.changeAutonomyStage(flag('--id', ''), { stage: flag('--stage', ''), reason: flag('--reason', ''), actor: flag('--actor', 'cli') }));
} else if (command === 'autonomy' && args[1] === 'events') {
  await withCore(core => core.autonomyStageEvents({ program_id: flag('--program-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'intelligence' && args[1] === 'contract') {
  await withCore(core => core.marketIntelligenceContract());
} else if (command === 'intelligence' && args[1] === 'facts') {
  await withCore(core => core.marketFacts({ shell_id: flag('--shell-id', ''), geography_scope_key: flag('--geography', ''), fact_type: flag('--type', ''), contradiction_status: flag('--contradiction-status', ''), limit: Number(flag('--limit', 1000)) }));
} else if (command === 'intelligence' && args[1] === 'append-fact') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.appendMarketFact({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'intelligence' && args[1] === 'theses') {
  await withCore(core => core.marketTheses({ shell_id: flag('--shell-id', ''), geography_scope_key: flag('--geography', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'intelligence' && args[1] === 'create-thesis') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.createMarketThesis({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'intelligence' && args[1] === 'briefings') {
  await withCore(core => core.marketBriefings({ shell_id: flag('--shell-id', ''), geography_scope_key: flag('--geography', '') }));
} else if (command === 'shell-forecast' && args[1] === 'contract') {
  await withCore(core => core.shellForecastContract());
} else if (command === 'shell-forecast' && args[1] === 'runs') {
  await withCore(core => core.shellForecastRuns({ shell_id: flag('--shell-id', ''), scope_key: flag('--scope-key', ''), truth_class: flag('--truth-class', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'shell-forecast' && args[1] === 'get') {
  await withCore(core => core.getShellForecastRun(flag('--id', '')));
} else if (command === 'shell-forecast' && args[1] === 'run') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.runShellForecast({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'shell-forecast' && args[1] === 'aggregate') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.aggregateShellForecasts({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'shell-forecast' && args[1] === 'backtests') {
  await withCore(core => core.shellForecastBacktests({ forecast_run_id: flag('--forecast-run-id', ''), truth_class: flag('--truth-class', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'shell-forecast' && args[1] === 'backtest') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(async core => core.backtestShellForecast({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
  }
} else if (command === 'shell-forecast' && args[1] === 'opportunities') {
  await withCore(core => core.shellOpportunities({ shell_id: flag('--shell-id', ''), forecast_run_id: flag('--forecast-run-id', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'actions' && args[1] === 'sdk') {
  await withCore(core => core.actionContractSdk());
} else if (command === 'actions' && args[1] === 'contracts') {
  await withCore(core => core.actionContractDefinitions({ action_type: flag('--action-type', ''), provider_family: flag('--provider-family', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'actions' && args[1] === 'contract') {
  await withCore(core => core.getActionContract(flag('--id', ''), Number(flag('--version', 0))));
} else if (command === 'actions' && args[1] === 'save-contract') {
  const file = flag('--file');
  if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; }
  else await withCore(async core => core.saveActionContract({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'actions' && args[1] === 'runs') {
  await withCore(core => core.actionRuns({ shell_id: flag('--shell-id', ''), contract_id: flag('--contract-id', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'actions' && args[1] === 'get-run') {
  await withCore(core => core.getActionRun(flag('--id', '')));
} else if (command === 'actions' && args[1] === 'execute') {
  const file = flag('--file');
  if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; }
  else await withCore(async core => core.executeActionContract({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'actions' && args[1] === 'reconcile') {
  const file = flag('--file');
  if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; }
  else await withCore(async core => core.reconcileActionRun(flag('--id', ''), { ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'actions' && args[1] === 'rollback') {
  await withCore(core => core.rollbackActionRun(flag('--id', ''), { reason: flag('--reason', ''), actor: flag('--actor', 'cli') }));
} else if (command === 'actions' && args[1] === 'receipts') {
  await withCore(core => core.actionReceipts({ run_id: flag('--run-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'inventory-plan' && args[1] === 'contract') {
  await withCore(core => core.inventoryPurchasePlanContract());
} else if (command === 'inventory-plan' && args[1] === 'list') {
  await withCore(core => core.inventoryPurchasePlans({ shell_id: flag('--shell-id', ''), forecast_run_id: flag('--forecast-run-id', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'inventory-plan' && args[1] === 'get') {
  await withCore(core => core.getInventoryPurchasePlan(flag('--id', '')));
} else if (command === 'inventory-plan' && args[1] === 'generate') {
  const file = flag('--file');
  if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; }
  else await withCore(async core => core.generateInventoryPurchasePlan({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'proposal-pack' && args[1] === 'contract') {
  await withCore(core => core.commercialProposalPackContract());
} else if (command === 'proposal-pack' && args[1] === 'list') {
  await withCore(core => core.commercialProposalPacks({ shell_id: flag('--shell-id', ''), proposal_type: flag('--type', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'proposal-pack' && args[1] === 'get') {
  await withCore(core => core.getCommercialProposalPack(flag('--id', '')));
} else if (command === 'proposal-pack' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; }
  else await withCore(async core => core.createCommercialProposalPack({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'councils' && args[1] === 'contract') {
  await withCore(core => core.agentCouncilContract());
} else if (command === 'councils' && args[1] === 'list') {
  await withCore(core => core.agentCouncils({ council_type: flag('--type', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'councils' && args[1] === 'get') {
  await withCore(core => core.getAgentCouncil(flag('--id', '')));
} else if (command === 'councils' && args[1] === 'save') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.saveAgentCouncil({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'councils' && args[1] === 'sessions') {
  await withCore(core => core.agentCouncilSessions({ council_id: flag('--council-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'councils' && args[1] === 'session') {
  await withCore(core => core.getAgentCouncilSession(flag('--id', '')));
} else if (command === 'councils' && args[1] === 'run') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.runAgentCouncilSession({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'allocation' && args[1] === 'contract') {
  await withCore(core => core.capitalAllocationContract());
} else if (command === 'allocation' && args[1] === 'scenarios') {
  await withCore(core => core.capitalAllocationScenarios({ council_session_id: flag('--council-session-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'allocation' && args[1] === 'get') {
  await withCore(core => core.getCapitalAllocationScenario(flag('--id', '')));
} else if (command === 'allocation' && args[1] === 'solve') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.solveCapitalAllocation({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'outcomes' && args[1] === 'contract') {
  await withCore(core => core.outcomeScorecardContract());
} else if (command === 'outcomes' && args[1] === 'list') {
  await withCore(core => core.outcomes({ shell_id: flag('--shell-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'outcomes' && args[1] === 'record') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.recordOutcomeAttribution({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'scorecards' && args[1] === 'list') {
  await withCore(core => core.agentScorecards({ shell_id: flag('--shell-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'scorecards' && args[1] === 'build') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.buildAgentScorecard({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'earned-autonomy' && args[1] === 'list') {
  await withCore(core => core.earnedAutonomyEvaluations({ program_id: flag('--program-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'earned-autonomy' && args[1] === 'evaluate') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.evaluateEarnedAutonomy({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'briefs' && args[1] === 'contract') {
  await withCore(core => core.agentDailyBriefContract());
} else if (command === 'briefs' && args[1] === 'list') {
  await withCore(core => core.agentDailyBriefs({ shell_id: flag('--shell-id', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'briefs' && args[1] === 'get') {
  await withCore(core => core.getAgentDailyBrief(flag('--id', '')));
} else if (command === 'briefs' && args[1] === 'generate') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.generateAgentDailyBrief({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'briefs' && args[1] === 'act') {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else await withCore(async core => core.actOnDailyBriefStatement(flag('--id', ''), { ...(await readJsonFile(file)), actor: flag('--actor', 'cli') }));
} else if (command === 'evidence' && args[1] === 'explain') {
  await withCore(core => core.explainEvidence({ entity_type: flag('--type', ''), id: flag('--id', '') }));
} else if (command === 'inbox' && args[1] === 'contract') {
  await withCore(core => core.actionInboxContract());
} else if (command === 'inbox' && args[1] === 'list') {
  await withCore(core => core.actionInboxItems({ urgency: flag('--urgency', ''), agent: flag('--agent', ''), scope: flag('--scope', ''), action_type: flag('--action-type', ''), review_mode: flag('--review-mode', ''), status: flag('--status', ''), min_value: flag('--min-value', undefined), max_risk: flag('--max-risk', undefined), budget_account_id: flag('--budget-account-id', ''), deadline_before: flag('--deadline-before', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'inbox' && args[1] === 'get') {
  await withCore(core => core.getActionInboxItem(flag('--id', '')));
} else if (command === 'inbox' && ['save','act','batch-preview'].includes(args[1])) {
  const file = flag('--file'); if (!file) { print({ ok: false, error_code: 'missing_file', message: '--file is required' }); process.exitCode = 1; } else if (args[1] === 'save') await withCore(async core => core.saveActionInboxItem({ ...(await readJsonFile(file)), actor: flag('--actor', 'cli') })); else if (args[1] === 'act') await withCore(async core => core.actOnActionInboxItem(flag('--id', ''), { ...(await readJsonFile(file)), actor: flag('--actor', 'cli') })); else await withCore(async core => core.previewActionInboxBatch(await readJsonFile(file)));
} else if (command === 'notifications' && args[1] === 'contract') {
  await withCore(core => core.notificationContract());
} else if (command === 'notifications' && args[1] === 'digests') {
  await withCore(core => core.agentDigests({ shell_id: flag('--shell-id', ''), status: flag('--status', ''), limit: Number(flag('--limit', 500)) }));
} else if (command === 'notifications' && args[1] === 'generate') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.generateAgentDigest({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'notifications' && args[1] === 'transition') {
  await withCore(core=>core.transitionAgentDigest(flag('--id',''),{status:flag('--status',''),reason:flag('--reason',''),until:flag('--until',null),actor:flag('--actor','cli')}));
} else if (command === 'adapters' && args[1] === 'contract') {
  await withCore(core=>core.retailAdapterContract());
} else if (command === 'adapters' && args[1] === 'profiles') {
  await withCore(core=>core.retailAdapterProfiles({family:flag('--family','')}));
} else if (command === 'adapters' && args[1] === 'install-reference') {
  await withCore(core=>core.installRetailAdapterContracts({actor:flag('--actor','cli')}));
} else if (command === 'adapters' && ['run','reconcile-spend'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else if(args[1]==='run')await withCore(async core=>core.executeRetailAdapter({...await readJsonFile(file),actor:flag('--actor','cli')}));else await withCore(async core=>core.reconcileRetailMediaSpend(flag('--id',''),{...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'logistics' && args[1] === 'exceptions') {
  await withCore(core=>core.logisticsExceptions({event_type:flag('--event-type',''),urgency:flag('--urgency','')}));
} else if (command === 'logistics' && args[1] === 'get') {
  await withCore(core=>core.getLogisticsException(flag('--id','')));
} else if (command === 'logistics' && args[1] === 'save') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.saveLogisticsException({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'sourcing' && args[1] === 'contract') {
  await withCore(core=>core.supplierSourcingContract());
} else if (command === 'sourcing' && args[1] === 'templates') {
  await withCore(core=>core.sourcingTemplates());
} else if (command === 'sourcing' && args[1] === 'events') {
  await withCore(core=>core.sourcingEvents({shell_id:flag('--shell-id','')}));
} else if (command === 'sourcing' && ['save-template','run'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else if(args[1]==='save-template')await withCore(async core=>core.saveSourcingTemplate({...await readJsonFile(file),actor:flag('--actor','cli')}));else await withCore(async core=>core.runSourcingSandbox({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'marketplace' && args[1] === 'contract') {
  await withCore(core=>core.shellMarketplaceContract());
} else if (command === 'marketplace' && args[1] === 'packages') {
  await withCore(core=>core.shellPackages());
} else if (command === 'marketplace' && args[1] === 'installs') {
  await withCore(core=>core.shellPackageInstalls({shell_id:flag('--shell-id','')}));
} else if (command === 'marketplace' && args[1] === 'preview') {
  await withCore(core=>core.previewShellPackage(flag('--id',''),flag('--version',''),{catalog_contract:flag('--catalog-contract','0.1.0')}));
} else if (command === 'marketplace' && args[1] === 'validate') {
  await withCore(core=>core.validateShellPackage(flag('--id',''),flag('--version',''),{catalog_contract:flag('--catalog-contract','0.1.0')}));
} else if (command === 'marketplace' && ['save','transition'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else if(args[1]==='save')await withCore(async core=>core.saveShellPackage({...await readJsonFile(file),actor:flag('--actor','cli')}));else await withCore(async core=>core.transitionShellPackage({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'federation' && args[1] === 'contract') {
  await withCore(core=>core.federationContract());
} else if (command === 'federation' && args[1] === 'tenants') {
  await withCore(core=>core.federationTenants());
} else if (command === 'federation' && args[1] === 'agreements') {
  await withCore(core=>core.federationAgreements());
} else if (command === 'federation' && args[1] === 'artifacts') {
  await withCore(core=>core.federationArtifacts({agreement_id:flag('--agreement-id',''),tenant_id:flag('--tenant-id','')}));
} else if (command === 'federation' && args[1] === 'budgets') {
  await withCore(core=>core.federationBudgets());
} else if (command === 'federation' && args[1] === 'actions') {
  await withCore(core=>core.federationActions());
} else if (command === 'federation' && args[1] === 'revoke') {
  await withCore(core=>core.revokeFederationAgreement(flag('--id',''),{reason:flag('--reason',''),actor:flag('--actor','cli')}));
} else if (command === 'federation' && ['save-tenant','save-agreement','exchange','delegate-budget','execute'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else {const payload=await readJsonFile(file);if(args[1]==='save-tenant')await withCore(core=>core.saveFederationTenant({...payload,actor:flag('--actor','cli')}));else if(args[1]==='save-agreement')await withCore(core=>core.saveFederationAgreement({...payload,actor:flag('--actor','cli')}));else if(args[1]==='exchange')await withCore(core=>core.exchangeFederationArtifact({...payload,actor:flag('--actor','cli')}));else if(args[1]==='delegate-budget')await withCore(core=>core.delegateFederationBudget({...payload,actor:flag('--actor','cli')}));else await withCore(core=>core.executeFederatedAction({...payload,actor:flag('--actor','cli')}));}
} else if (command === 'economics' && args[1] === 'contract') {
  await withCore(core=>core.agentEconomicsContract());
} else if (command === 'economics' && args[1] === 'costs') {
  await withCore(core=>core.agentCosts({shell_id:flag('--shell-id',''),cost_type:flag('--cost-type',''),provider:flag('--provider',''),period_start:flag('--period-start',''),period_end:flag('--period-end','')}));
} else if (command === 'economics' && args[1] === 'scorecards') {
  await withCore(core=>core.agentEconomicScorecards({shell_id:flag('--shell-id','')}));
} else if (command === 'economics' && args[1] === 'retirements') {
  await withCore(core=>core.agentRetirements());
} else if (command === 'economics' && ['record-cost','build-scorecard','retire'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else {const payload=await readJsonFile(file);if(args[1]==='record-cost')await withCore(core=>core.recordAgentCost({...payload,actor:flag('--actor','cli')}));else if(args[1]==='build-scorecard')await withCore(core=>core.buildAgentEconomicScorecard({...payload,actor:flag('--actor','cli')}));else await withCore(core=>core.retireAgentShell({...payload,actor:flag('--actor','cli')}));}
} else if (command === 'workspaces' && args[1] === 'contract') {
  await withCore(core=>core.lovableWorkspacesContract());
} else if (command === 'workspaces' && args[1] === 'identity-map') {
  await withCore(core=>core.agentIdentityScopeMap());
} else if (command === 'workspaces' && args[1] === 'rooms') {
  await withCore(core=>core.agentOperatingRooms());
} else if (command === 'workspaces' && args[1] === 'room') {
  await withCore(core=>core.getAgentOperatingRoom(flag('--id','')));
} else if (command === 'workspaces' && args[1] === 'stories') {
  await withCore(core=>core.businessOutcomeStories());
} else if (command === 'workspaces' && args[1] === 'control') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.controlAgentOperatingRoom(flag('--id',''),{...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'onboarding' && args[1] === 'list') {
  await withCore(core=>core.onboardingPlans());
} else if (command === 'onboarding' && args[1] === 'get') {
  await withCore(core=>core.getOnboardingPlan(flag('--id','')));
} else if (command === 'onboarding' && args[1] === 'preview') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.previewOnboarding({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'onboarding' && args[1] === 'commit') {
  const file=flag('--file','');await withCore(async core=>core.commitOnboarding(flag('--id',''),{...(file?await readJsonFile(file):{}),actor:flag('--actor','cli')}));
} else if (command === 'decision-room' && args[1] === 'list') {
  await withCore(core=>core.councilDecisionRooms());
} else if (command === 'decision-room' && args[1] === 'get') {
  await withCore(core=>core.getCouncilDecisionRoom(flag('--id','')));
} else if (command === 'decision-room' && args[1] === 'branch') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.branchCouncilDecisionScenario(flag('--id',''),{...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'spend' && args[1] === 'cockpit') {
  await withCore(core=>core.budgetSpendCockpit());
} else if (command === 'spend' && args[1] === 'preview') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.previewBudgetReallocation({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'spend' && args[1] === 'commit') {
  const file=flag('--file','');await withCore(async core=>{const payload=file?await readJsonFile(file):{};return core.commitBudgetReallocation(flag('--id',''),{...payload,approved:has('--approved')||payload.approved===true,actor:flag('--actor','cli')});});
} else if (command === 'scenario' && args[1] === 'list') {
  await withCore(core=>core.scenarioSandbox());
} else if (command === 'scenario' && args[1] === 'branch') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else await withCore(async core=>core.branchScenarioSandbox({...await readJsonFile(file),actor:flag('--actor','cli')}));
} else if (command === 'scenario' && args[1] === 'promote') {
  const file=flag('--file','');await withCore(async core=>core.promoteScenarioSandbox(flag('--id',''),{...(file?await readJsonFile(file):{}),actor:flag('--actor','cli')}));
} else if (command === 'analytics' && args[1] === 'context') {
  const input = Object.fromEntries(ANALYTICS_CONTEXT_FIELDS.flatMap(key => {
    const value = flag(`--${key.replaceAll('_','-')}`, null);
    return value == null ? [] : [[key, value]];
  }));
  print(analyticsContextEnvelope(input));
} else if (command === 'analytics' && args[1] === 'plan') {
  const input=await readJsonFile(flag('--file'));
  await withCore(core=>core.semanticQueryPlan(input));
} else if (command === 'analytics' && args[1] === 'corpus') {
  await withCore(core=>core.crossRoleAnalyticsCorpus({days:Number(flag('--days',30)),seed:flag('--seed','hcat-666-v1'),include_records:has('--include-records')}));
} else if (command === 'analytics' && args[1] === 'api-contract') {
  await withCore(core=>core.analyticsApiContract());
} else if (command === 'analytics' && ['list-metrics','describe','ask','query','save','export','dashboard','watch'].includes(args[1])) {
  const action=args[1],file=flag('--file',''),input=file?await readJsonFile(file):{};if(action==='list-metrics'){input.limit=Number(flag('--limit',25));input.cursor=flag('--cursor','');}if(action==='describe')input.id=flag('--id','');await withCore(core=>core.analyticsAgentExecute(action,input));
} else if (command === 'analytics' && ['metrics','dimensions'].includes(args[1])) {
  const authorization={actor_ref:'hapa://actor/local-operator',tenant_id:flag('--tenant-id','tenant:hapa'),allowed_tenants:[flag('--tenant-id','tenant:hapa')],permissions:['analytics:read'],policy_version:'analytics-api-v1'};await withCore(core=>core[args[1]==='metrics'?'analyticsMetrics':'analyticsDimensions']({limit:Number(flag('--limit',25)),cursor:flag('--cursor',''),authorization}));
} else if (command === 'analytics' && args[1] === 'explain') {
  const input=await readJsonFile(flag('--file'));await withCore(core=>core.analyticsAgentExecute('explain',input.plan?input:{plan:core.semanticQueryPlan(input),authorization:input.authorization}));
} else if (command === 'analytics' && ['saved-queries','dashboards','watches'].includes(args[1])) {
  const kind={'saved-queries':'saved_query',dashboards:'dashboard',watches:'watch'}[args[1]],action=args[2]||'list',tenant=flag('--tenant-id','tenant:hapa'),readAuth={actor_ref:'hapa://actor/local-operator',tenant_id:tenant,allowed_tenants:[tenant],permissions:['analytics:read'],policy_version:'analytics-api-v1'};if(action==='list')await withCore(core=>core.analyticsConfigList(kind,{limit:Number(flag('--limit',25)),cursor:flag('--cursor',''),authorization:readAuth}));else{const input=await readJsonFile(flag('--file'));const authorization=input.authorization||{...readAuth,permissions:['analytics:configure']};if(action==='save')await withCore(core=>core.analyticsConfigSave(kind,{...input,authorization}));else if(action==='archive')await withCore(core=>core.analyticsConfigRemove(kind,flag('--id'),{...input,authorization}));else print({ok:false,error_code:'unknown_analytics_action'});}
} else if (command === 'self-test') {
  await withCore(core => core.selfTest());
} else if (command === 'import') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const mappingFile = flag('--mapping-file', '');
    const { readFileSync } = mappingFile ? await import('node:fs') : { readFileSync: null };
    await withCore(core => core.importRecords(readRecordsFromFile(file), {
      source: file,
      dryRun: has('--dry-run'),
      actor: flag('--actor', 'cli'),
      mappingId: flag('--mapping-id', ''),
      mapping: mappingFile ? JSON.parse(readFileSync(mappingFile, 'utf8')) : null
    }));
  }
} else if (command === 'fixtures' && args[1] === 'demo-catalog') {
  await withCore(core => core.demoCatalogRecords({
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'fixtures' && args[1] === 'import-demo-catalog') {
  await withCore(core => core.importDemoCatalog({
    limit: Number(flag('--limit', 100)),
    dryRun: has('--dry-run'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'mapping' && args[1] === 'save') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const { readFileSync } = await import('node:fs');
    await withCore(core => core.saveImportMapping({
      ...JSON.parse(readFileSync(file, 'utf8')),
      actor: flag('--actor', 'cli')
    }));
  }
} else if (command === 'mapping' && args[1] === 'preview') {
  const recordsFile = flag('--records-file', flag('--file', ''));
  const mappingFile = flag('--mapping-file', '');
  if (!recordsFile || (!mappingFile && !flag('--mapping-id'))) {
    print({ ok: false, error_code: 'missing_mapping_preview_input', message: '--records-file plus --mapping-id or --mapping-file are required' });
    process.exitCode = 1;
  } else {
    const { readFileSync } = await import('node:fs');
    await withCore(core => core.previewImportMapping({
      records: readRecordsFromFile(recordsFile),
      mappingId: flag('--mapping-id', ''),
      mapping: mappingFile ? JSON.parse(readFileSync(mappingFile, 'utf8')) : null,
      source: recordsFile
    }));
  }
} else if (command === 'items' && args[1] === 'search') {
  await withCore(core => core.search(args.slice(2).join(' ')));
} else if (command === 'item' && args[1] === 'get') {
  await withCore(core => core.getItem(args[2]));
} else if (command === 'inventory' && args[1] === 'position') {
  await withCore(core => core.inventory({ sku: flag('--sku', '') }));
} else if (command === 'forecast' && args[1] === 'run') {
  await withCore(core => core.runForecast({
    sku: flag('--sku'),
    location: flag('--location', 'main-bin'),
    channel: flag('--channel', 'default'),
    horizon_days: Number(flag('--horizon-days', 30)),
    assumption_set_id: flag('--assumption-set-id', ''),
    generated_by: flag('--generated-by', 'cli'),
    process_key: flag('--process-key', 'forecast.cycle'),
    methodology: { key: flag('--methodology', 'hapa-deterministic-baseline-v2') },
    dryRun: has('--dry-run'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'dashboard') {
  await withCore(core => core.forecastDashboard({
    sku: flag('--sku', ''),
    category: flag('--category', ''),
    brand: flag('--brand', ''),
    state: flag('--state', ''),
    granularity: flag('--granularity', 'sku'),
    increment: flag('--increment', 'weeks'),
    sort_by: flag('--sort-by', ''),
    sort_direction: flag('--sort-direction', 'asc'),
    in_stock: flag('--in-stock', ''),
    on_order: flag('--on-order', ''),
    supply_logic: flag('--supply-logic', 'and'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'explain') {
  await withCore(core => {
    const run = core.store.getForecastRun(args[2]);
    return run ? { ok: true, run } : { ok: false, error_code: 'forecast_not_found', message: args[2] };
  });
} else if (command === 'forecast' && args[1] === 'actuals') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    await withCore(core => core.importForecastActuals({
      records: readRecordsFromFile(file),
      actor: flag('--actor', 'cli')
    }));
  }
} else if (command === 'forecast' && args[1] === 'quality') {
  await withCore(core => core.forecastQuality({
    sku: flag('--sku', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'forecast' && args[1] === 'assumptions') {
  await withCore(core => core.forecastAssumptionSets({
    scope_level: flag('--scope-level', ''),
    scope_key: flag('--scope-key', ''),
    limit: Number(flag('--limit', 100)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'assumption-save') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const body = await readJsonFile(file);
    await withCore(core => core.saveForecastAssumptionSet({ ...body, actor: flag('--actor', body.actor || 'cli') }));
  }
} else if (command === 'forecast' && args[1] === 'purchase-orders') {
  await withCore(core => core.forecastPurchaseOrders({
    sku: flag('--sku', ''),
    status: flag('--status', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'forecast' && args[1] === 'purchase-order') {
  await withCore(core => core.saveForecastPurchaseOrder({
    sku: flag('--sku', ''),
    units: Number(flag('--units', 0)),
    unit_cost: Number(flag('--unit-cost', 0)),
    status: flag('--status', 'open'),
    expected_delivery_date: flag('--expected-delivery-date', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'override') {
  await withCore(core => core.createForecastOverride({
    sku: flag('--sku', ''),
    scope_level: flag('--scope-level', 'sku'),
    scope_key: flag('--scope-key', flag('--sku', '')),
    bucket_start: flag('--bucket-start', ''),
    bucket_end: flag('--bucket-end', flag('--bucket-start', '')),
    field: flag('--field', 'projected_units'),
    value: Number(flag('--value', flag('--override-value', 0))),
    reason_code: flag('--reason-code', ''),
    rationale: flag('--rationale', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'subscriber-payload') {
  await withCore(core => core.forecastSubscriberPayload({
    sku: flag('--sku', ''),
    granularity: flag('--granularity', 'sku'),
    increment: flag('--increment', 'weeks'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'experiment') {
  await withCore(core => core.runForecastExperiment({
    sku: flag('--sku', ''),
    location: flag('--location', 'main-bin'),
    channel: flag('--channel', 'default'),
    granularity: flag('--granularity', 'sku'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'compare-runs') {
  await withCore(core => core.compareForecastRuns({
    run_ids: String(flag('--run-ids', '')).split(',').filter(Boolean),
    sku: flag('--sku', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'plan' && args[2] === 'promote') {
  await withCore(core => core.promoteForecastPlan({
    run_id: flag('--run-id', ''),
    scope_level: flag('--scope-level', 'sku'),
    scope_key: flag('--scope-key', ''),
    rationale: flag('--rationale', 'CLI plan-of-record promotion'),
    approver: flag('--approver', flag('--actor', 'cli')),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'digital' && args[1] === 'list') {
  await withCore(core => core.digitalProducts({
    sku: flag('--sku', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'overwind' && args[1] === 'status') {
  await withCore(core => {
    const subscriber = new CatalogOverwindSubscriber(core.store);
    const cardId = flag('--card-id', '');
    return cardId ? subscriber.statusForCard(cardId, Number(flag('--expected-revision', 0))) : subscriber.status();
  });
} else if (command === 'overwind' && args[1] === 'convergence-portal') {
  await withCore(async core => new CatalogOverwindSubscriber(core.store).convergencePortal(flag('--card-id', ''), Number(flag('--expected-revision', 0))));
} else if (command === 'overwind' && args[1] === 'sync') {
  await withCore(async core => new CatalogOverwindSubscriber(core.store).sync());
} else if (command === 'card-catalog' && args[1] === 'contract') {
  await withCore(core => core.hapaCardCatalogContract());
} else if (command === 'card-catalog' && args[1] === 'status') {
  await withCore(core => core.hapaCardCatalogStatus());
} else if (command === 'card-catalog' && args[1] === 'products') {
  await withCore(core => core.hapaCardProducts({query:flag('--query',''),source_family:flag('--source-family',''),category:flag('--category',''),topic:flag('--topic',''),team:flag('--team',''),media_type:flag('--media-type',''),stock_state:flag('--stock-state',''),offer_type:flag('--offer-type',''),entity_id:flag('--entity-id',''),group_id:flag('--group-id',''),min_price_minor:flag('--min-price-minor',null),max_price_minor:flag('--max-price-minor',null),offset:Number(flag('--offset',0)),limit:Number(flag('--limit',100))}));
} else if (command === 'card-catalog' && args[1] === 'query-v2') {
  await withCore(core => core.hapaCardMultiverseQuery({query:flag('--query',''),source:flag('--source',''),schema_kind:flag('--schema-kind',''),semantic_type:flag('--semantic-type',''),canon:flag('--canon',''),formation:flag('--formation',''),run:flag('--run',''),collection:flag('--collection',''),hardpoint:flag('--hardpoint',''),relationship:flag('--relationship',''),history:flag('--history',''),media_role:flag('--media-role',''),commerce_state:flag('--commerce-state',''),view:flag('--view','grid'),selected:flag('--selected','')}));
} else if (command === 'card-catalog' && args[1] === 'composition-contract') {
  await withCore(core => core.cardCompositionContract());
} else if (command === 'card-catalog' && args[1] === 'validate') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else{const body=await readJsonFile(file);await withCore(core=>core.validateCardComposition(body));}
} else if (command === 'card-catalog' && args[1] === 'capabilities') {
  await withCore(core=>core.cardCapabilityState(flag('--id',''),{surface:flag('--surface','cli'),cohort:flag('--cohort','default'),subject_id:flag('--subject-id','cli')}));
} else if (command === 'card-catalog' && ['capability-preview','capability-change','provider-kill','provider-outage','capability-rollback'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else{const body=await readJsonFile(file);await withCore(core=>args[1]==='capability-preview'?core.previewCardCapability(body):args[1]==='capability-change'?core.changeCardCapability(body):args[1]==='provider-kill'?core.killCardProvider(body):args[1]==='provider-outage'?core.markCardProviderOutage(body):core.rollbackCardCapability(body));}
} else if (command === 'card-catalog' && args[1] === 'provider-status') {
  await withCore(core=>core.cardProviderStatus(flag('--provider-id','')));
} else if (command === 'card-catalog' && ['provider-certify','provider-observe','provider-quarantine','provider-release'].includes(args[1])) {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else{const body=await readJsonFile(file);await withCore(core=>args[1]==='provider-certify'?core.certifyCardProvider(body):args[1]==='provider-observe'?core.observeCardProvider(body):args[1]==='provider-quarantine'?core.quarantineCardProviderRecord(body):core.releaseCardProviderRecord(body));}
} else if (command === 'card-catalog' && args[1] === 'merchandising') {
  await withCore(core=>core.cardMerchandisingState(flag('--id','')));
} else if (command === 'card-catalog' && args[1] === 'merchandising-command') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else{const body=await readJsonFile(file);await withCore(core=>core.cardMerchandisingCommand(body));}
} else if (command === 'card-catalog' && args[1] === 'composition-state') {
  await withCore(core=>core.compositionState(flag('--id',''),flag('--actor-id','')));
} else if (command === 'card-catalog' && args[1] === 'composition-command') {
  const file=flag('--file');if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}else{const body=await readJsonFile(file);await withCore(core=>core.compositionCommand(body));}
} else if (command === 'card-catalog' && args[1] === 'get') {
  await withCore(core => core.hapaCardProduct(flag('--id','')));
} else if (command === 'card-catalog' && args[1] === 'offers') {
  await withCore(core => core.hapaCardOffers({product_id:flag('--product-id',''),offer_type:flag('--offer-type',''),limit:Number(flag('--limit',500))}));
} else if (command === 'card-catalog' && args[1] === 'parties') {
  await withCore(core => core.hapaCardParties({entity_id:flag('--entity-id',''),offer_id:flag('--offer-id',''),role:flag('--role','')}));
} else if (command === 'card-catalog' && args[1] === 'groups') {
  await withCore(core => core.hapaCardGroups({group_id:flag('--group-id',''),group_type:flag('--group-type',''),product_id:flag('--product-id','')}));
} else if (command === 'card-catalog' && args[1] === 'inventory') {
  await withCore(core => core.hapaCardInventory({product_id:flag('--product-id',''),sku:flag('--sku','')}));
} else if (command === 'card-catalog' && args[1] === 'quarantine') {
  await withCore(core => core.hapaCardQuarantine({status:flag('--status',''),reason_code:flag('--reason-code','')}));
} else if (command === 'card-catalog' && args[1] === 'generate') {
  await withCore(core => core.generateHapaCardCatalog({commit:has('--commit'),actor:flag('--actor','cli'),extension:flag('--extension','')}));
} else if (command === 'card-catalog' && args[1] === 'import') {
  await withCore(core => core.importHapaCardCatalog({dry_run:has('--dry-run'),actor:flag('--actor','cli'),extension:flag('--extension','')}));
} else if (command === 'storefront' && args[1] === 'contract') {
  await withCore(core => core.storefrontContract());
} else if (command === 'storefront' && args[1] === 'catalog') {
  await withCore(core => core.storefrontCatalog({query:flag('--query',''),category:flag('--category',''),media_type:flag('--media-type',''),stock_state:flag('--stock-state',''),sort:flag('--sort','featured'),offset:Number(flag('--offset',0)),limit:Number(flag('--limit',48))}));
} else if (command === 'storefront' && args[1] === 'get') {
  await withCore(core => core.storefrontProduct(flag('--id',''),flag('--session-key','')));
} else if (command === 'storefront' && args[1] === 'recommendations') {
  await withCore(core => core.storefrontRecommendations({product_id:flag('--product-id',''),session_key:flag('--session-key',''),limit:Number(flag('--limit',8))}));
} else if (command === 'storefront' && args[1] === 'predictive-search') {
  await withCore(core => core.storefrontPredictiveSearch({query:flag('--query',''),limit:Number(flag('--limit',8)),session_key:flag('--session-key','')}));
} else if (command === 'storefront' && args[1] === 'hydrate') {
  const file=flag('--file');
  if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}
  else { const body=await readJsonFile(file); await withCore(core => core.storefrontHydrateProducts(body.ids||[])); }
} else if (command === 'storefront' && args[1] === 'constellation') {
  await withCore(core => core.storefrontConstellation(flag('--id',''),flag('--session-key','')));
} else if (command === 'storefront' && args[1] === 'media-readiness') {
  await withCore(core => core.storefrontMediaReadiness({force:has('--force')}));
} else if (command === 'storefront' && args[1] === 'product-media') {
  await withCore(core => core.storefrontProductMedia(flag('--id',''),{media_type:flag('--media-type',''),offset:Number(flag('--offset',0)),limit:Number(flag('--limit',72))}));
} else if (command === 'storefront' && args[1] === 'session') {
  await withCore(core => core.storefrontSession(flag('--session-key','local-buyer')));
} else if (command === 'storefront' && args[1] === 'decks') {
  await withCore(core => core.storefrontNamedDecks(flag('--session-key','local-buyer')));
} else if (command === 'storefront' && ['deck-command','deck-compare'].includes(args[1])) {
  const file=flag('--file');
  if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}
  else { const body=await readJsonFile(file);await withCore(core=>args[1]==='deck-command'?core.storefrontNamedDeckCommand(body.session_key||'local-buyer',body.command||body):core.storefrontNamedDeckCompare(body.session_key||'local-buyer',body)); }
} else if (command === 'storefront' && args[1] === 'orders') {
  await withCore(core => core.storefrontOrders(flag('--session-key','local-buyer')));
} else if (command === 'storefront' && args[1] === 'owned') {
  await withCore(core => core.storefrontOwnedVault(flag('--session-key','local-buyer'),{equipped_proposal_ids:flag('--equipped-proposal-ids',''),source_equipped_ids:flag('--source-equipped-ids','')}));
} else if (command === 'storefront' && args[1] === 'listing-proposals') {
  await withCore(core => core.storefrontListingProposals(flag('--session-key','local-buyer')));
} else if (command === 'storefront' && args[1] === 'propose-listing') {
  const file=flag('--file');
  if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}
  else { const body=await readJsonFile(file); await withCore(core => core.storefrontProposeListing(body.session_key||'local-buyer',body)); }
} else if (command === 'storefront' && args[1] === 'withdraw-listing') {
  await withCore(core => core.storefrontWithdrawListing(flag('--session-key','local-buyer'),flag('--id','')));
} else if (command === 'storefront' && args[1] === 'source-reveals') {
  await withCore(core => core.storefrontSourceReveals());
} else if (command === 'storefront' && args[1] === 'order') {
  await withCore(core => core.storefrontOrder(flag('--id',''),flag('--session-key','local-buyer')));
} else if (command === 'storefront' && ['cart','compare','wishlist','checkout','place-order'].includes(args[1])) {
  const file=flag('--file');
  if(!file){print({ok:false,error_code:'missing_file',message:'--file is required'});process.exitCode=1;}
  else { const body=await readJsonFile(file); await withCore(core => args[1]==='cart' ? core.storefrontCart(body.session_key||'local-buyer',body) : args[1]==='compare' ? core.storefrontCollection(body.session_key||'local-buyer','compare_items',body) : args[1]==='wishlist' ? core.storefrontCollection(body.session_key||'local-buyer','wishlist',body) : args[1]==='checkout' ? core.storefrontCheckout(body.session_key||'local-buyer',body.buyer||body) : core.storefrontPlaceOrder(body.session_key||'local-buyer',body)); }
} else if (command === 'mdm' && args[1] === 'detect') {
  await withCore(core => core.detectDuplicates({
    threshold: Number(flag('--threshold', 0.82)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'mdm' && args[1] === 'duplicates') {
  await withCore(core => core.duplicateQueue({
    status: flag('--status', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'mdm' && args[1] === 'merge') {
  await withCore(core => core.mergeDuplicate({
    candidate_id: flag('--candidate-id', ''),
    winner_sku: flag('--winner-sku', ''),
    merged_sku: flag('--merged-sku', ''),
    survivorship: {
      identifiers: flag('--identifiers', 'winner'),
      content: flag('--content', 'winner'),
      inventory: flag('--inventory', 'winner')
    },
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'connectors' && args[1] === 'contracts') {
  await withCore(core => core.connectorContracts());
} else if (command === 'connectors' && args[1] === 'validate') {
  await withCore(core => core.validateConnectorContracts());
} else if (command === 'performance' && args[1] === 'report') {
  await withCore(core => core.runPerformanceCheck({
    sku_target: Number(flag('--sku-target', 100000)),
    inventory_event_target: Number(flag('--inventory-event-target', 1000000)),
    measured_skus: Number(flag('--measured-skus', 1000)),
    measured_inventory_events: Number(flag('--measured-events', 5000))
  }));
} else if (command === 'schema' && args[1] === 'migrations') {
  await withCore(core => core.schemaMigrations({ limit: Number(flag('--limit', 50)) }));
} else if (command === 'schema' && args[1] === 'apply') {
  await withCore(core => core.applySchemaMigration({
    version: flag('--version', ''),
    name: flag('--name', 'Post-MVP operational scaffold'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'import-review' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const mappingFile = flag('--mapping-file', '');
    const body = mappingFile ? await readJsonFile(mappingFile) : null;
    await withCore(core => core.createBulkImportReview({
      records: readRecordsFromFile(file),
      mappingId: flag('--mapping-id', ''),
      mapping: body,
      source: file,
      actor: flag('--actor', 'cli')
    }));
  }
} else if (command === 'import-review' && args[1] === 'rows') {
  await withCore(core => core.importReviewRows({
    batch_id: flag('--batch-id', ''),
    status: flag('--status', ''),
    limit: Number(flag('--limit', 200))
  }));
} else if (command === 'import-review' && args[1] === 'commit') {
  await withCore(core => core.commitImportReview({
    batch_id: flag('--batch-id', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'connectors' && args[1] === 'run') {
  await withCore(core => core.runConnectorAdapter({
    connector_id: flag('--connector-id', flag('--id', 'connector-wms-3pl')),
    mode: has('--commit') ? 'commit' : flag('--mode', 'dry_run'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'sessions' && args[1] === 'create') {
  await withCore(core => core.createIdentitySession({
    identity_id: flag('--identity-id', 'local_operator'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'sessions' && args[1] === 'rotate') {
  await withCore(core => core.rotateIdentitySession({
    session_id: flag('--session-id', flag('--id', '')),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'forecast' && args[1] === 'compare') {
  await withCore(core => core.compareForecastModels({
    sku: flag('--sku', ''),
    location: flag('--location', 'main-bin'),
    channel: flag('--channel', 'default'),
    seasonality: Number(flag('--seasonality', 1.08)),
    promotion_uplift: Number(flag('--promotion-uplift', 0.12)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'pricing' && args[1] === 'scenario') {
  await withCore(core => core.createPricingScenario({
    sku: flag('--sku', ''),
    target_margin: Number(flag('--target-margin', 0.35)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'lifecycle' && args[1] === 'transition') {
  await withCore(core => core.transitionLifecycle({
    sku: flag('--sku', ''),
    to_state: flag('--to-state', 'active'),
    reason: flag('--reason', 'cli transition'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'publishing' && args[1] === 'run') {
  await withCore(core => core.runPublishing({
    channel: flag('--channel', 'storefront'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'telemetry' && args[1] === 'register') {
  await withCore(core => core.registerTelemetry({
    endpoint: flag('--endpoint', 'hapa-telemetry-node://local'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'org' && args[1] === 'create') {
  await withCore(core => core.createOrganization({
    id: flag('--id', ''),
    name: flag('--name', 'CLI Organization'),
    kind: flag('--kind', 'organization'),
    identity_id: flag('--identity-id', ''),
    role: flag('--role', 'member'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'inventory' && args[1] === 'ledger') {
  await withCore(core => core.appendInventoryLedger({
    sku: flag('--sku', ''),
    facility: flag('--facility', 'main'),
    location: flag('--location', 'default'),
    event_type: flag('--event-type', 'adjustment'),
    quantity: Number(flag('--quantity', 0)),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'inventory' && args[1] === 'reconcile') {
  await withCore(core => core.reconcileInventory({
    facility: flag('--facility', 'main'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'quality' && args[1] === 'rules') {
  await withCore(core => core.qualityRules({ limit: Number(flag('--limit', 100)) }));
} else if (command === 'quality' && args[1] === 'evaluate') {
  await withCore(core => core.evaluateQualityRules({ actor: flag('--actor', 'cli') }));
} else if (command === 'quality' && args[1] === 'work-orders') {
  await withCore(core => core.qualityWorkOrders({
    status: flag('--status', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'desktop' && args[1] === 'package') {
  await withCore(core => core.createDesktopPackage({
    platform: flag('--platform', process.platform),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'lineage' && args[1] === 'export') {
  await withCore(core => core.createLineageExport({
    dataset: flag('--dataset', 'catalog_items'),
    format: flag('--format', 'json'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'retention' && args[1] === 'policies') {
  await withCore(core => core.retentionPolicies({
    dataset: flag('--dataset', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'backup' && args[1] === 'run') {
  await withCore(core => core.runBackup({
    dataset: flag('--dataset', 'catalog_operational'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'review' && args[1] === 'evidence-bundle') {
  await withCore(core => core.createReviewEvidenceBundle({
    bundle_type: flag('--bundle-type', 'review-room'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'events' && args[1] === 'append') {
  await withCore(core => core.appendEventEnvelope({
    event_type: flag('--event-type', 'catalog.event'),
    object_type: flag('--object-type', 'catalog'),
    object_id: flag('--object-id', 'system'),
    idempotency_key: flag('--idempotency-key', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'projection' && args[1] === 'checkpoint') {
  await withCore(core => core.saveProjectionCheckpoint({
    consumer: flag('--consumer', 'catalog-items-projection'),
    source: flag('--source', 'event_envelopes'),
    checkpoint_key: flag('--checkpoint-key', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'credentials' && args[1] === 'ref') {
  await withCore(core => core.createCredentialRef({
    provider: flag('--provider', 'connector'),
    label: flag('--label', 'CLI credential'),
    secret_ref: flag('--secret-ref', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'decisions' && args[1] === 'queue') {
  await withCore(core => core.createDecisionQueueItem({
    process_key: flag('--process-key', 'forecast.cycle'),
    subject_id: flag('--subject-id', 'ALPHA-RING-9'),
    severity: flag('--severity', 'medium'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'trust' && args[1] === 'attest') {
  await withCore(core => core.createTrustAttestation({
    attestation_type: flag('--attestation-type', 'tenant_isolation'),
    subject: flag('--subject', 'hapa-catalog-node'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'pilot' && args[1] === 'runbook') {
  await withCore(core => core.createPilotRunbook({
    name: flag('--name', 'Design Partner Alpha Pilot'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'release-gate' && args[1] === 'evaluate') {
  await withCore(core => core.evaluateReleaseGate({
    gate: flag('--gate', 'review-alpha-release-gate'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'review' && args[1] === 'decision-record') {
  await withCore(core => core.createReviewDecisionRecord({
    record_type: flag('--record-type', 'cli_review_decision'),
    status: flag('--status', 'open'),
    subject: flag('--subject', 'CLI review decision'),
    owner: flag('--owner', 'local_operator'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'pilot' && args[1] === 'operation') {
  await withCore(core => core.createPilotOperationRecord({
    operation_type: flag('--operation-type', 'cli_pilot_operation'),
    status: flag('--status', 'planned'),
    tenant_id: flag('--tenant-id', 'pilot-tenant'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'platform' && args[1] === 'hardening') {
  await withCore(core => core.createPlatformHardeningRecord({
    check_type: flag('--check-type', 'cli_hardening_check'),
    status: flag('--status', 'planned'),
    target: flag('--target', 'hapa-catalog-node'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'agent-governance' && args[1] === 'record') {
  await withCore(core => core.createAgentGovernanceRecord({
    governance_type: flag('--governance-type', 'cli_agent_governance'),
    status: flag('--status', 'planned'),
    process_key: flag('--process-key', 'catalog.sku.review'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'commercial' && args[1] === 'readiness') {
  await withCore(core => core.createCommercialReadinessRecord({
    record_type: flag('--record-type', 'cli_commercial_readiness'),
    status: flag('--status', 'planned'),
    audience: flag('--audience', 'design_partner'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'next-cycle' && args[1] === 'run') {
  await withCore(core => core.runNextCycle({
    phase: flag('--phase', 'all'),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'next-cycle' && args[1] === 'artifacts') {
  await withCore(core => core.nextCycleArtifacts({
    phase: flag('--phase', ''),
    artifact_type: flag('--artifact-type', ''),
    status: flag('--status', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'next-cycle' && args[1] === 'tests') {
  await withCore(core => core.nextCycleTestRuns({
    test_type: flag('--test-type', ''),
    status: flag('--status', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'ops' && args[1] === 'overview') {
  await withCore(core => core.opsOverview());
} else if (command === 'cards' && args[1] === 'list') {
  await withCore(core => core.hapaCards({
    kind: flag('--kind', ''),
    status: flag('--status', ''),
    q: flag('--q', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'cards' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const body = await readJsonFile(file);
    await withCore(core => core.createHapaCard({ ...body, actor: flag('--actor', body.actor || 'cli') }));
  }
} else if (command === 'cards' && args[1] === 'placements') {
  await withCore(core => core.cardPlacements({
    card_id: flag('--card-id', ''),
    placement_type: flag('--placement-type', ''),
    target_type: flag('--target-type', ''),
    target_id: flag('--target-id', ''),
    limit: Number(flag('--limit', 200))
  }));
} else if (command === 'cards' && args[1] === 'place') {
  await withCore(core => core.placeHapaCard({
    card_id: flag('--card-id', ''),
    placement_type: flag('--placement-type', flag('--target-type', 'catalog_domain')),
    target_type: flag('--target-type', flag('--placement-type', 'catalog_domain')),
    target_id: flag('--target-id', ''),
    role: flag('--role', 'advisor'),
    decision_mode: flag('--decision-mode', 'context'),
    priority: Number(flag('--priority', 50)),
    cadence: flag('--cadence', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'decisions' && args[1] === 'context') {
  await withCore(core => core.decisionContext({
    process_key: flag('--process-key', 'catalog.sku.review'),
    subject_type: flag('--subject-type', ''),
    subject_id: flag('--subject-id', ''),
    role_id: flag('--role-id', ''),
    target_domain: flag('--target-domain', '')
  }));
} else if (command === 'decisions' && args[1] === 'run') {
  await withCore(core => core.runHapaDecision({
    process_key: flag('--process-key', 'catalog.sku.review'),
    subject_type: flag('--subject-type', ''),
    subject_id: flag('--subject-id', ''),
    target_domain: flag('--target-domain', ''),
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'decisions' && args[1] === 'runs') {
  await withCore(core => core.hapaDecisionRuns({
    process_key: flag('--process-key', ''),
    subject_id: flag('--subject-id', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'processes' && args[1] === 'list') {
  await withCore(core => core.hapaProcesses({
    enabled: has('--all') ? null : flag('--enabled', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'processes' && args[1] === 'create') {
  const file = flag('--file');
  if (!file) {
    print({ ok: false, error_code: 'missing_file', message: '--file is required' });
    process.exitCode = 1;
  } else {
    const body = await readJsonFile(file);
    await withCore(core => core.saveHapaProcess({ ...body, actor: flag('--actor', body.actor || 'cli') }));
  }
} else if (command === 'processes' && args[1] === 'run-due') {
  await withCore(core => core.runDueHapaProcesses({
    actor: flag('--actor', 'cli'),
    force: has('--force')
  }));
} else if (command === 'roles' && args[1] === 'list') {
  await withCore(core => core.roles());
} else if (command === 'audit' && args[1] === 'search') {
  await withCore(core => core.auditEvents({ limit: Number(flag('--limit', 100)) }));
} else if (command === 'identifier' && args[1] === 'resolve') {
  await withCore(core => core.resolveIdentifier({ scheme: flag('--scheme'), value: flag('--value') }));
} else if (command === 'market' && args[1] === 'prices') {
  await withCore(core => core.marketPrices({
    sku: flag('--sku', ''),
    asin: flag('--asin', ''),
    price_type: flag('--price-type', ''),
    limit: Number(flag('--limit', 500))
  }));
} else if (command === 'market' && (args[1] === 'listing' || args[1] === 'listings')) {
  await withCore(core => core.marketListingData({
    sku: flag('--sku', ''),
    asin: flag('--asin', ''),
    limit: Number(flag('--limit', 100))
  }));
} else if (command === 'market' && args[1] === 'retrieve') {
  const htmlFile = flag('--html-file', '');
  const historyFile = flag('--history-file', '');
  const identifiersFile = flag('--identifiers-file', '');
  const { readFileSync } = await import('node:fs');
  await withCore(async core => core.retrieveMarketPrices({
    url: flag('--url', ''),
    asin: flag('--asin', ''),
    upc: flag('--upc', ''),
    html: htmlFile ? readFileSync(htmlFile, 'utf8') : '',
    history: historyFile ? JSON.parse(readFileSync(historyFile, 'utf8')) : {},
    identifiers: identifiersFile ? JSON.parse(readFileSync(identifiersFile, 'utf8')) : {},
    actor: flag('--actor', 'cli')
  }));
} else if (command === 'market' && args[1] === 'amazon-listing') {
  const htmlFile = flag('--html-file', '');
  const identifiersFile = flag('--identifiers-file', '');
  const { readFileSync } = await import('node:fs');
  await withCore(async core => core.retrieveAmazonListing({
    url: flag('--url', ''),
    asin: flag('--asin', ''),
    upc: flag('--upc', ''),
    html: htmlFile ? readFileSync(htmlFile, 'utf8') : '',
    identifiers: identifiersFile ? JSON.parse(readFileSync(identifiersFile, 'utf8')) : {},
    actor: flag('--actor', 'cli')
  }));
} else {
  print({ ok: false, error_code: 'unknown_command', message: args.join(' ') });
  process.exitCode = 1;
}
