# .hapaCatalog CLI Reference

Canonical help: `node bin/hapa-catalog.mjs help`  
Machine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  
Regenerate: `npm run docs:surfaces`

The CLI emits JSON. It uses the same core feature spine as API, web, Electron, tests, and the static read-only projections. Run from the repository root or through the installed `hapa-catalog` binary.

## Safety

- Read and preview commands do not grant authority.
- Treat every command as potentially stateful unless its name and owning protocol explicitly identify it as a read or preview; use dry-run/preview where available.
- Fixture/demo/self-test commands produce local test truth and no production credit.
- Source repositories, payment, fulfillment, supplier, provider, and publishing systems are not written unless a separately configured and authorized Action Contract says otherwise.
- Output must not contain bearer values, raw credentials, or private source payloads.

## Environment

- `HAPA_CATALOG_STATE_ROOT` — external runtime root.
- `HAPA_CATALOG_TOKEN` — explicit API/CLI credential override.
- `HAPA_CATALOG_PORT` / `HAPA_CATALOG_HOST` — service bind; loopback remains the safe default.
- Granular data, artifact, database, token, board, provider, and Overwind variables are documented in [RUNBOOK.md](RUNBOOK.md) and the source-safe manifests.

## Operation vocabulary

- Read/introspection verbs commonly include `contract`, `list`, `get`, `status`, `search`, `query`, `describe`, `explain`, `history`, `metrics`, `dimensions`, and `dashboard`. Confirm the owning family before automation.
- Preview/test verbs include `preview`, `validate`, `--dry-run`, and `self-test`. Fixture/demo commands produce test truth; commands containing `seed` or `import` can still change local state.
- Local mutation/governed-command verbs include `save`, `create`, `upsert`, `append`, `import`, `commit`, `execute`, `run`, `transition`, `apply`, `generate`, `promote`, `rebuild`, `sync`, `rotate`, `reconcile`, `rollback`, `retire`, `revoke`, `place`, and `merge`.
- No verb alone authorizes an external write. Provider and source effects require the independent Action Contract, authority, credential reference, precondition, idempotency, receipt, and reconciliation path.

## Commands (289)

### `a2a` (7)

- `a2a contract` — consult owning protocol
- `a2a agent-card --agent-id <id>` — consult owning protocol
- `a2a tasks [--context-id <id>] [--status <state>] [--target-agent-id <id>]` — consult owning protocol
- `a2a get --id <task-id>` — consult owning protocol
- `a2a send|transition --file <path> [--id <task-id>]` — consult owning protocol
- `a2a cancel --id <task-id> [--reason <text>]` — consult owning protocol
- `a2a updates --id <task-id> [--after-sequence <n>]` — consult owning protocol

### `actions` (10)

- `actions sdk` — consult owning protocol
- `actions contracts [--action-type <type>] [--provider-family <family>]` — consult owning protocol
- `actions contract --id <id> [--version <n>]` — consult owning protocol
- `actions save-contract --file <path>` — consult owning protocol
- `actions runs [--shell-id <id>] [--contract-id <id>] [--status <status>]` — consult owning protocol
- `actions get-run --id <id>` — consult owning protocol
- `actions execute --file <path>` — consult owning protocol
- `actions reconcile --id <run-id> --file <path>` — consult owning protocol
- `actions rollback --id <run-id> [--reason <text>]` — consult owning protocol
- `actions receipts [--run-id <id>]` — consult owning protocol

### `adapters` (5)

- `adapters contract` — consult owning protocol
- `adapters profiles [--family inventory|commerce|media|logistics]` — consult owning protocol
- `adapters install-reference` — consult owning protocol
- `adapters run --file <path>` — consult owning protocol
- `adapters reconcile-spend --id <run-id> --file <path>` — consult owning protocol

### `agent-governance` (1)

- `agent-governance record [--governance-type <type>] [--process-key <key>]` — consult owning protocol

### `allocation` (4)

- `allocation contract` — consult owning protocol
- `allocation scenarios [--council-session-id <id>]` — consult owning protocol
- `allocation get --id <id>` — consult owning protocol
- `allocation solve --file <path>` — consult owning protocol

### `analytics` (10)

- `analytics context [--tenant <id>] [--role <role>] [--sphere <scope>] [--sku <sku>] [--date-start <date>] [--date-end <date>] [--currency <code>] [--scenario <id>] [--truth <class>]` — consult owning protocol
- `analytics plan --file <path>` — consult owning protocol
- `analytics corpus [--days <7-366>] [--seed <text>] [--include-records]` — consult owning protocol
- `analytics api-contract` — consult owning protocol
- `analytics metrics|dimensions [--limit <n>] [--cursor <cursor>]` — consult owning protocol
- `analytics explain --file <path>` — consult owning protocol
- `analytics saved-queries|dashboards|watches list [--limit <n>] [--cursor <cursor>]` — consult owning protocol
- `analytics saved-queries|dashboards|watches save --file <path>` — consult owning protocol
- `analytics saved-queries|dashboards|watches archive --id <id> --file <path>` — consult owning protocol
- `analytics list-metrics|describe|ask|query|explain|save|export|dashboard|watch [--id <id>] [--file <path>]` — consult owning protocol

### `audit` (1)

- `audit search` — consult owning protocol

### `authority` (4)

- `authority contract` — consult owning protocol
- `authority rules [--shell-id <id>] [--action-type <type>]` — consult owning protocol
- `authority save --file <path>` — consult owning protocol
- `authority evaluate --shell-id <id> --action-type <type> --scope-key <key> [--amount <n>] [--units <n>] [--margin <0-1>] [--risk-score <n>]` — consult owning protocol

### `autonomy` (6)

- `autonomy contract` — consult owning protocol
- `autonomy programs [--shell-id <id>] [--stage <stage>]` — consult owning protocol
- `autonomy save --file <path>` — consult owning protocol
- `autonomy replay --file <path>` — consult owning protocol
- `autonomy stage --id <program-id> --stage <stage> [--reason <text>]` — consult owning protocol
- `autonomy events [--program-id <id>]` — consult owning protocol

### `backup` (1)

- `backup run` — consult owning protocol

### `briefs` (5)

- `briefs contract` — consult owning protocol
- `briefs list [--shell-id <id>]` — consult owning protocol
- `briefs get --id <id>` — consult owning protocol
- `briefs generate --file <path>` — consult owning protocol
- `briefs act --id <brief-id> --file <path>` — consult owning protocol

### `budgets` (4)

- `budgets accounts [--shell-id <id>] [--budget-type <type>]` — consult owning protocol
- `budgets get --id <account-id>` — consult owning protocol
- `budgets create --file <path>` — consult owning protocol
- `budgets transact --account-id <id> --entry-type <type> --amount <n> [--idempotency-key <key>]` — consult owning protocol

### `capabilities` (1)

- `capabilities` — consult owning protocol

### `card-catalog` (20)

- `card-catalog contract|status` — consult owning protocol
- `card-catalog products [--query <text>] [--source-family <id>] [--category <id>] [--media-type <type>] [--stock-state <state>] [--group-id <id>]` — consult owning protocol
- `card-catalog query-v2 [--query <text>] [--source <id>] [--schema-kind <kind>] [--semantic-type <type>] [--canon <state>] [--formation <state>] [--run <id>] [--collection <id>] [--hardpoint <id>] [--relationship <type>] [--history <type>] [--media-role <role>] [--commerce-state <state>]` — consult owning protocol
- `card-catalog composition-contract|validate --file <rules-cards-inputs-proposal.json>` — consult owning protocol
- `card-catalog capabilities [--id <capability>] [--surface <surface>] [--cohort <cohort>] [--subject-id <id>]` — consult owning protocol
- `card-catalog capability-preview|capability-change|provider-kill|provider-outage|capability-rollback --file <governed-command.json>` — consult owning protocol
- `card-catalog provider-status [--provider-id <id>]` — consult owning protocol
- `card-catalog provider-certify|provider-observe|provider-quarantine|provider-release --file <command.json>` — consult owning protocol
- `card-catalog merchandising [--id <shelf-id>]` — consult owning protocol
- `card-catalog merchandising-command --file <command.json>` — consult owning protocol
- `card-catalog composition-state --id <composition-id> [--actor-id <actor>]` — consult owning protocol
- `card-catalog composition-command --file <command.json>` — consult owning protocol
- `card-catalog get --id <product-id-or-sku>` — consult owning protocol
- `card-catalog offers [--product-id <id>] [--offer-type <type>]` — consult owning protocol
- `card-catalog parties [--entity-id <id>] [--offer-id <id>] [--role <role>]` — consult owning protocol
- `card-catalog groups [--group-id <id>] [--group-type <type>] [--product-id <id>]` — consult owning protocol
- `card-catalog inventory [--product-id <id>|--sku <sku>]` — consult owning protocol
- `card-catalog quarantine [--status <status>] [--reason-code <code>]` — consult owning protocol
- `card-catalog generate [--commit] [--extension <id>]` — consult owning protocol
- `card-catalog import [--dry-run] [--extension <id>]` — consult owning protocol

### `cards` (4)

- `cards list [--kind avatar|protocol]` — consult owning protocol
- `cards create --file <path>` — consult owning protocol
- `cards placements [--target-type <type>] [--target-id <id>]` — consult owning protocol
- `cards place --card-id <id> --target-type <type> --target-id <id> [--placement-type <type>] [--role governor|advisor|protocol]` — consult owning protocol

### `commercial` (6)

- `commercial contract` — consult owning protocol
- `commercial records [--type <type>] [--shell-id <id>] [--status <status>]` — consult owning protocol
- `commercial get --id <record-id>` — consult owning protocol
- `commercial create --file <path>` — consult owning protocol
- `commercial transition --id <record-id> --status <status> [--reason <text>]` — consult owning protocol
- `commercial readiness [--record-type <type>] [--audience <name>]` — consult owning protocol

### `connectors` (3)

- `connectors contracts` — consult owning protocol
- `connectors validate` — consult owning protocol
- `connectors run --connector-id <id> [--commit]` — consult owning protocol

### `councils` (7)

- `councils contract` — consult owning protocol
- `councils list [--type <type>]` — consult owning protocol
- `councils get --id <id>` — consult owning protocol
- `councils save --file <path>` — consult owning protocol
- `councils sessions [--council-id <id>]` — consult owning protocol
- `councils session --id <id>` — consult owning protocol
- `councils run --file <path>` — consult owning protocol

### `credentials` (1)

- `credentials ref --provider <id> --label <label>` — consult owning protocol

### `decision-room` (1)

- `decision-room list|get|branch [--id <session-id>] [--file <path>]` — consult owning protocol

### `decisions` (4)

- `decisions queue` — consult owning protocol
- `decisions context --process-key <key> [--subject-id <id>]` — consult owning protocol
- `decisions run --process-key <key> [--subject-id <id>]` — consult owning protocol
- `decisions runs [--process-key <key>]` — consult owning protocol

### `demo` (2)

- `demo seed-agent-native [--reset] [--catalog-limit <n>]` — consult owning protocol
- `demo golden-path` — consult owning protocol

### `desktop` (1)

- `desktop package [--platform <platform>]` — consult owning protocol

### `digital` (1)

- `digital list [--sku <sku>]` — consult owning protocol

### `earned-autonomy` (2)

- `earned-autonomy list [--program-id <id>]` — consult owning protocol
- `earned-autonomy evaluate --file <path>` — consult owning protocol

### `economics` (5)

- `economics contract` — consult owning protocol
- `economics costs [--shell-id <id>] [--cost-type <type>] [--provider <id>]` — consult owning protocol
- `economics scorecards [--shell-id <id>]` — consult owning protocol
- `economics retirements` — consult owning protocol
- `economics record-cost|build-scorecard|retire --file <path>` — consult owning protocol

### `events` (1)

- `events append --event-type <type> --object-type <type> --object-id <id>` — consult owning protocol

### `evidence` (1)

- `evidence explain --type <entity-type> --id <id>` — consult owning protocol

### `federation` (3)

- `federation contract|tenants|agreements|artifacts|budgets|actions` — consult owning protocol
- `federation save-tenant|save-agreement|exchange|delegate-budget|execute --file <path>` — consult owning protocol
- `federation revoke --id <agreement-id> [--reason <text>]` — consult owning protocol

### `fixtures` (2)

- `fixtures demo-catalog [--limit <n>]` — consult owning protocol
- `fixtures import-demo-catalog [--limit <n>] [--dry-run]` — consult owning protocol

### `forecast` (15)

- `forecast run --sku <sku> [--location <location>] [--dry-run]` — consult owning protocol
- `forecast dashboard [--sku <sku>] [--granularity sku|category|brand|portfolio] [--increment days|weeks|months|quarters|years]` — consult owning protocol
- `forecast explain <run_id>` — consult owning protocol
- `forecast actuals --file <path>` — consult owning protocol
- `forecast quality [--sku <sku>]` — consult owning protocol
- `forecast assumptions [--scope-level <level>]` — consult owning protocol
- `forecast assumption-save --file <path>` — consult owning protocol
- `forecast purchase-orders [--sku <sku>]` — consult owning protocol
- `forecast purchase-order --sku <sku> --units <n> --expected-delivery-date <date>` — consult owning protocol
- `forecast override --sku <sku> --bucket-start <iso> --field <field> --value <n> --reason-code <code> --rationale <text>` — consult owning protocol
- `forecast subscriber-payload [--sku <sku>]` — consult owning protocol
- `forecast experiment --sku <sku>` — consult owning protocol
- `forecast compare-runs --run-ids <id,id>` — consult owning protocol
- `forecast plan promote --run-id <id> --rationale <text>` — consult owning protocol
- `forecast compare --sku <sku> [--seasonality <n>] [--promotion-uplift <n>]` — consult owning protocol

### `health` (1)

- `health` — consult owning protocol

### `identifier` (1)

- `identifier resolve --scheme <scheme> --value <value>` — consult owning protocol

### `import` (1)

- `import --file <path> [--dry-run] [--mapping-id <id>] [--mapping-file <path>]` — consult owning protocol

### `import-review` (3)

- `import-review create --file <path> [--mapping-id <id>]` — consult owning protocol
- `import-review rows [--batch-id <id>]` — consult owning protocol
- `import-review commit --batch-id <id>` — consult owning protocol

### `inbox` (6)

- `inbox contract` — consult owning protocol
- `inbox list [filters]` — consult owning protocol
- `inbox get --id <id>` — consult owning protocol
- `inbox save --file <path>` — consult owning protocol
- `inbox act --id <id> --file <path>` — consult owning protocol
- `inbox batch-preview --file <path>` — consult owning protocol

### `intelligence` (6)

- `intelligence contract` — consult owning protocol
- `intelligence facts [--shell-id <id>] [--geography <key>] [--type <type>]` — consult owning protocol
- `intelligence append-fact --file <path>` — consult owning protocol
- `intelligence theses [--shell-id <id>] [--geography <key>]` — consult owning protocol
- `intelligence create-thesis --file <path>` — consult owning protocol
- `intelligence briefings [--shell-id <id>] [--geography <key>]` — consult owning protocol

### `inventory` (3)

- `inventory position --sku <sku>` — consult owning protocol
- `inventory ledger --sku <sku> --quantity <n> [--facility <id>] [--location <id>]` — consult owning protocol
- `inventory reconcile [--facility <id>]` — consult owning protocol

### `inventory-plan` (4)

- `inventory-plan contract` — consult owning protocol
- `inventory-plan list [--shell-id <id>] [--forecast-run-id <id>]` — consult owning protocol
- `inventory-plan get --id <id>` — consult owning protocol
- `inventory-plan generate --file <path>` — consult owning protocol

### `item` (1)

- `item get <id-or-sku>` — consult owning protocol

### `items` (1)

- `items search <query>` — consult owning protocol

### `lifecycle` (1)

- `lifecycle transition --sku <sku> --to-state <state>` — consult owning protocol

### `lineage` (1)

- `lineage export [--dataset <dataset>]` — consult owning protocol

### `logistics` (3)

- `logistics exceptions [--event-type <type>] [--urgency <level>]` — consult owning protocol
- `logistics get --id <id>` — consult owning protocol
- `logistics save --file <path>` — consult owning protocol

### `mapping` (2)

- `mapping save --file <path>` — consult owning protocol
- `mapping preview --mapping-id <id>|--mapping-file <path> --records-file <path>` — consult owning protocol

### `market` (4)

- `market retrieve [--url <url>] [--asin <asin>] [--upc <upc>] [--html-file <path>]` — consult owning protocol
- `market prices [--sku <sku>] [--asin <asin>] [--price-type amazon|new|used]` — consult owning protocol
- `market amazon-listing [--url <url>] [--asin <asin>] [--upc <upc>] [--html-file <path>]` — consult owning protocol
- `market listing [--sku <sku>] [--asin <asin>]` — consult owning protocol

### `marketplace` (4)

- `marketplace contract|packages|installs` — consult owning protocol
- `marketplace save --file <path>` — consult owning protocol
- `marketplace preview|validate --id <package-id> [--version <version>]` — consult owning protocol
- `marketplace transition --file <path>` — consult owning protocol

### `mdm` (3)

- `mdm detect [--threshold <0-1>]` — consult owning protocol
- `mdm duplicates` — consult owning protocol
- `mdm merge --winner-sku <sku> --merged-sku <sku>` — consult owning protocol

### `next-cycle` (3)

- `next-cycle run [--phase review|connected|governance|intelligence|release|continuation|review-prep|review-execution|review-readout|review-alpha|review-next|review-operating|parity-docs-ui|all]` — consult owning protocol
- `next-cycle artifacts [--phase <phase>] [--status <status>]` — consult owning protocol
- `next-cycle tests [--status <status>]` — consult owning protocol

### `notifications` (4)

- `notifications contract` — consult owning protocol
- `notifications digests [--shell-id <id>] [--status <status>]` — consult owning protocol
- `notifications generate --file <path>` — consult owning protocol
- `notifications transition --id <id> --status <state> [--reason <text>]` — consult owning protocol

### `onboarding` (1)

- `onboarding list|get|preview|commit [--id <plan-id>] [--file <path>]` — consult owning protocol

### `ops` (1)

- `ops overview` — consult owning protocol

### `org` (1)

- `org create --name <name> [--identity-id <id>]` — consult owning protocol

### `outcomes` (3)

- `outcomes contract` — consult owning protocol
- `outcomes list [--shell-id <id>]` — consult owning protocol
- `outcomes record --file <path>` — consult owning protocol

### `overwind` (3)

- `overwind status [--card-id <global-card-id>] [--expected-revision <n>]` — consult owning protocol
- `overwind convergence-portal --card-id <global-card-id> [--expected-revision <n>]` — consult owning protocol
- `overwind sync` — consult owning protocol

### `performance` (1)

- `performance report [--measured-skus <n>] [--measured-events <n>]` — consult owning protocol

### `pilot` (2)

- `pilot runbook` — consult owning protocol
- `pilot operation [--operation-type <type>] [--tenant-id <id>]` — consult owning protocol

### `platform` (1)

- `platform hardening [--check-type <type>] [--target <id>]` — consult owning protocol

### `pricing` (1)

- `pricing scenario --sku <sku> [--target-margin <n>]` — consult owning protocol

### `processes` (3)

- `processes list` — consult owning protocol
- `processes create --file <path>` — consult owning protocol
- `processes run-due [--force]` — consult owning protocol

### `projection` (1)

- `projection checkpoint --consumer <id>` — consult owning protocol

### `proposal-pack` (4)

- `proposal-pack contract` — consult owning protocol
- `proposal-pack list [--shell-id <id>] [--type <type>]` — consult owning protocol
- `proposal-pack get --id <id>` — consult owning protocol
- `proposal-pack create --file <path>` — consult owning protocol

### `publishing` (1)

- `publishing run [--channel <channel>]` — consult owning protocol

### `quality` (3)

- `quality rules` — consult owning protocol
- `quality evaluate` — consult owning protocol
- `quality work-orders` — consult owning protocol

### `registry` (4)

- `registry contract` — consult owning protocol
- `registry projections [--agent-id <id>] [--capability <id>] [--query <text>]` — consult owning protocol
- `registry projection --agent-id <id>` — consult owning protocol
- `registry discover [--registry-url <url>] [--registry-token <token>] [--capability <id>] [--query <text>]` — consult owning protocol

### `release-gate` (1)

- `release-gate evaluate` — consult owning protocol

### `retention` (1)

- `retention policies` — consult owning protocol

### `review` (2)

- `review evidence-bundle` — consult owning protocol
- `review decision-record [--record-type <type>] [--status <status>] [--subject <text>]` — consult owning protocol

### `roles` (1)

- `roles list` — consult owning protocol

### `scenario` (1)

- `scenario list|branch|promote [--id <scenario-id>] [--file <path>]` — consult owning protocol

### `schema` (2)

- `schema migrations` — consult owning protocol
- `schema apply [--version <version>] [--name <name>]` — consult owning protocol

### `scopes` (2)

- `scopes list [--dimension <dimension>] [--active]` — consult owning protocol
- `scopes upsert --file <path>` — consult owning protocol

### `scorecards` (2)

- `scorecards list [--shell-id <id>]` — consult owning protocol
- `scorecards build --file <path>` — consult owning protocol

### `self-test` (1)

- `self-test` — consult owning protocol

### `serve` (1)

- `serve` — consult owning protocol

### `sessions` (2)

- `sessions create --identity-id <id>` — consult owning protocol
- `sessions rotate --session-id <id>` — consult owning protocol

### `shell-forecast` (8)

- `shell-forecast contract` — consult owning protocol
- `shell-forecast runs [--shell-id <id>] [--scope-key <key>] [--truth-class <class>]` — consult owning protocol
- `shell-forecast get --id <run-id>` — consult owning protocol
- `shell-forecast run --file <path>` — consult owning protocol
- `shell-forecast aggregate --file <path>` — consult owning protocol
- `shell-forecast backtests [--forecast-run-id <id>] [--truth-class <class>]` — consult owning protocol
- `shell-forecast backtest --file <path>` — consult owning protocol
- `shell-forecast opportunities [--shell-id <id>] [--forecast-run-id <id>]` — consult owning protocol

### `shells` (9)

- `shells contract` — consult owning protocol
- `shells list [--status <status>] [--archetype <type>]` — consult owning protocol
- `shells get --id <shell-id>` — consult owning protocol
- `shells upsert --file <path>` — consult owning protocol
- `shells clone --id <shell-id> [--new-id <shell-id>] [--name <name>]` — consult owning protocol
- `shells pause|resume|retire --id <shell-id> [--reason <text>]` — consult owning protocol
- `shells history --id <shell-id>` — consult owning protocol
- `shells validate-lattice [--at <iso>]` — consult owning protocol
- `shells resolve-scope --id <shell-id> [--at <iso>]` — consult owning protocol

### `signals` (7)

- `signals contract` — consult owning protocol
- `signals list [--provider <name>] [--type <type>] [--truth-class <class>]` — consult owning protocol
- `signals save --file <path>` — consult owning protocol
- `signals observe --file <path>` — consult owning protocol
- `signals subscriptions [--shell-id <id>] [--signal-id <id>]` — consult owning protocol
- `signals subscribe --file <path>` — consult owning protocol
- `signals deliveries [--shell-id <id>] [--at <iso>]` — consult owning protocol

### `sourcing` (2)

- `sourcing contract|templates|events` — consult owning protocol
- `sourcing save-template|run --file <path>` — consult owning protocol

### `spend` (1)

- `spend cockpit|preview|commit [--id <scenario-id>] [--file <path>]` — consult owning protocol

### `storefront` (19)

- `storefront contract|catalog [--query <text>] [--category <id>] [--media-type <type>] [--stock-state <state>] [--sort <mode>]` — consult owning protocol
- `storefront get --id <product-id-or-sku> [--session-key <key>]` — consult owning protocol
- `storefront recommendations [--product-id <id>] [--session-key <key>]` — consult owning protocol
- `storefront predictive-search --query <text> [--limit <n>]` — consult owning protocol
- `storefront hydrate --file <json-with-ids>` — consult owning protocol
- `storefront constellation --id <product-id> [--session-key <key>]` — consult owning protocol
- `storefront media-readiness [--force]` — consult owning protocol
- `storefront product-media --id <product-id> [--media-type <type>] [--offset <n>] [--limit <n>]` — consult owning protocol
- `storefront session|orders [--session-key <key>]` — consult owning protocol
- `storefront decks [--session-key <key>]` — consult owning protocol
- `storefront deck-command --file <json>` — consult owning protocol
- `storefront deck-compare --file <json>` — consult owning protocol
- `storefront owned [--session-key <key>] [--equipped-proposal-ids <ids>] [--source-equipped-ids <ids>]` — consult owning protocol
- `storefront source-reveals` — consult owning protocol
- `storefront listing-proposals [--session-key <key>]` — consult owning protocol
- `storefront propose-listing --file <json>` — consult owning protocol
- `storefront withdraw-listing --id <proposal-id> [--session-key <key>]` — consult owning protocol
- `storefront order --id <order-id> [--session-key <key>]` — consult owning protocol
- `storefront cart|compare|wishlist|checkout|place-order --file <json>` — consult owning protocol

### `summary` (1)

- `summary` — consult owning protocol

### `telemetry` (2)

- `telemetry register [--endpoint <endpoint>]` — consult owning protocol
- `telemetry` — consult owning protocol

### `trust` (1)

- `trust attest` — consult owning protocol

### `workspaces` (3)

- `workspaces contract|identity-map|rooms|stories` — consult owning protocol
- `workspaces room --id <shell-id>` — consult owning protocol
- `workspaces control --id <shell-id> --file <path>` — consult owning protocol
