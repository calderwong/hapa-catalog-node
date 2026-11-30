# .hapaCatalog Surface Census

Canonical machine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  
Regenerate: `npm run docs:surfaces`

This census is derived from live source rather than manually maintained feature counts. It describes discoverable interfaces; it does not grant authority or claim production evidence.

## Current surface

| Surface | Count | Owning source |
| --- | ---: | --- |
| HTTP route declarations | 493 | `src/server.mjs` |
| HTTP route families | 127 | generated grouping |
| CLI commands | 289 | `hapa-catalog help` |
| CLI command families | 86 | generated grouping |
| Management UI views | 22 | `VIEW_NODE_LABELS` |
| Storefront universes | 11 | `STOREFRONT_UNIVERSES` |
| Manifest contract declarations | 25 | source-safe manifests |
| Contract/schema artifacts | 88 | `docs/contracts/` |
| Verification scripts | 125 | `package.json` |

## UI nodes

- **Analytics · Control Tower** — `?view=control-tower`
- **Analytics · Hapa Productivity** — `?view=hapa-productivity`
- **Analytics · Query Studio** — `?view=query-studio`
- **Analytics · Metric Library** — `?view=metric-library`
- **Analytics · Watches** — `?view=watches`
- **Analytics · Reports** — `?view=reports`
- **Analytics · Data Health** — `?view=data-health`
- **Governance · Agents** — `?view=agents`
- **Now · Board** — `?view=board`
- **Catalog · Products** — `?view=items`
- **Catalog · Hapa Cards** — `?view=cardshop`
- **Storefront · Hapa Cards** — `?view=storefront`
- **Inventory** — `?view=inventory`
- **Demand · Forecasts** — `?view=forecasts`
- **Demand · Market** — `?view=market`
- **Setup · Sources** — `?view=workbench`
- **Evidence · Quality** — `?view=quality`
- **Evidence · Node Health** — `?view=ops`
- **Governance · Identity** — `?view=governance`
- **Governance · Capabilities** — `?view=cards`
- **Evidence · Audit** — `?view=audit`
- **Help · Feature Guide** — `?view=guide`

## Storefront universes

| Universe | Source | Projection mode |
| --- | --- | --- |
| Avatars | Avatar Builder | commerce projection |
| Items / Relics | Dev Proto + Item | mixed projection |
| Scenes / Worlds | Scene / World | source-only |
| Tarot | Avatar Builder Tarot | source-only |
| Hell Week | Dev Proto Wiki + SQLite | mixed projection |
| Protocols | Dev Proto | commerce projection |
| Skills | Dev Proto | source-aware search |
| Nodes | Dev Proto | commerce projection |
| Quests | Dev Proto | commerce projection |
| Songs | Avatar Builder Song | source-only |
| Sets / Decks | Source sets + buyer Decks | composition links |

## API families

- `auth`: 3 declared routes
- `capabilities`: 1 declared routes
- `docs`: 1 declared routes
- `health`: 1 declared routes
- `root`: 1 declared routes
- `v1/a2a`: 8 declared routes
- `v1/action-contracts`: 4 declared routes
- `v1/action-inbox`: 6 declared routes
- `v1/action-receipts`: 1 declared routes
- `v1/action-runs`: 5 declared routes
- `v1/agent-authority`: 4 declared routes
- `v1/agent-budgets`: 4 declared routes
- `v1/agent-council-sessions`: 3 declared routes
- `v1/agent-councils`: 4 declared routes
- `v1/agent-daily-briefs`: 5 declared routes
- `v1/agent-digests`: 4 declared routes
- `v1/agent-economics`: 8 declared routes
- `v1/agent-governance`: 2 declared routes
- `v1/agent-identity-scope-map`: 1 declared routes
- `v1/agent-operating-rooms`: 3 declared routes
- `v1/agent-registry-discovery`: 1 declared routes
- `v1/agent-registry-projections`: 3 declared routes
- `v1/agent-scorecards`: 3 declared routes
- `v1/analytics`: 92 declared routes
- `v1/audit-events`: 1 declared routes
- `v1/autonomy`: 7 declared routes
- `v1/backups`: 2 declared routes
- `v1/budget-spend-cockpit`: 3 declared routes
- `v1/business-outcome-stories`: 1 declared routes
- `v1/business-scopes`: 2 declared routes
- `v1/capabilities`: 1 declared routes
- `v1/capital-allocation`: 4 declared routes
- `v1/card-catalog`: 4 declared routes
- `v1/card-groups`: 1 declared routes
- `v1/card-inventory`: 1 declared routes
- `v1/card-offers`: 1 declared routes
- `v1/card-parties`: 1 declared routes
- `v1/card-products`: 2 declared routes
- `v1/card-quarantine`: 1 declared routes
- `v1/commercial`: 2 declared routes
- `v1/commercial-proposal-packs`: 4 declared routes
- `v1/commercial-records`: 5 declared routes
- `v1/connectors`: 4 declared routes
- `v1/council-decision-rooms`: 3 declared routes
- `v1/credential-refs`: 2 declared routes
- `v1/decision-review-queue`: 3 declared routes
- `v1/demo`: 2 declared routes
- `v1/desktop`: 2 declared routes
- `v1/digital-products`: 1 declared routes
- `v1/docs`: 1 declared routes
- `v1/earned-autonomy`: 2 declared routes
- `v1/events`: 2 declared routes
- `v1/evidence`: 1 declared routes
- `v1/federation`: 12 declared routes
- `v1/fixtures`: 2 declared routes
- `v1/forecasts`: 19 declared routes
- `v1/hapa-card-placements`: 2 declared routes
- `v1/hapa-cards`: 2 declared routes
- `v1/hapa-decision-context`: 1 declared routes
- `v1/hapa-decisions`: 2 declared routes
- `v1/hapa-processes`: 3 declared routes
- `v1/identifiers`: 1 declared routes
- `v1/identities`: 1 declared routes
- `v1/identity-sessions`: 3 declared routes
- `v1/import-batches`: 2 declared routes
- `v1/import-mappings`: 3 declared routes
- `v1/import-review`: 3 declared routes
- `v1/inventory`: 5 declared routes
- `v1/inventory-purchase-plans`: 4 declared routes
- `v1/items`: 2 declared routes
- `v1/kanban-board`: 1 declared routes
- `v1/lifecycle`: 2 declared routes
- `v1/lineage`: 2 declared routes
- `v1/logistics-exceptions`: 3 declared routes
- `v1/lovable-workspaces`: 1 declared routes
- `v1/market`: 6 declared routes
- `v1/market-briefings`: 1 declared routes
- `v1/market-facts`: 2 declared routes
- `v1/market-intelligence`: 1 declared routes
- `v1/market-theses`: 2 declared routes
- `v1/mdm`: 3 declared routes
- `v1/next-cycle`: 3 declared routes
- `v1/notification-policies`: 1 declared routes
- `v1/notifications`: 1 declared routes
- `v1/onboarding`: 4 declared routes
- `v1/operator-shells`: 9 declared routes
- `v1/ops`: 1 declared routes
- `v1/organizations`: 2 declared routes
- `v1/outcomes`: 4 declared routes
- `v1/overwind`: 11 declared routes
- `v1/performance`: 2 declared routes
- `v1/permissions`: 1 declared routes
- `v1/pilot`: 4 declared routes
- `v1/platform`: 2 declared routes
- `v1/pricing`: 2 declared routes
- `v1/projection-checkpoints`: 2 declared routes
- `v1/projections`: 2 declared routes
- `v1/publishing`: 2 declared routes
- `v1/quality`: 4 declared routes
- `v1/release-gates`: 2 declared routes
- `v1/retail-adapters`: 5 declared routes
- `v1/retention`: 2 declared routes
- `v1/review`: 4 declared routes
- `v1/roles`: 1 declared routes
- `v1/scenario-sandbox`: 3 declared routes
- `v1/schema`: 2 declared routes
- `v1/search`: 1 declared routes
- `v1/shell-forecast-backtests`: 2 declared routes
- `v1/shell-forecasts`: 5 declared routes
- `v1/shell-marketplace`: 7 declared routes
- `v1/shell-opportunities`: 1 declared routes
- `v1/signal-deliveries`: 1 declared routes
- `v1/signal-observations`: 2 declared routes
- `v1/signal-subscriptions`: 2 declared routes
- `v1/signals`: 3 declared routes
- `v1/sourcing`: 6 declared routes
- `v1/storefront`: 33 declared routes
- `v1/summary`: 1 declared routes
- `v1/telemetry`: 4 declared routes
- `v1/trust`: 2 declared routes
- `v2/card-capabilities`: 7 declared routes
- `v2/card-capabilities-audit`: 1 declared routes
- `v2/card-compositions`: 4 declared routes
- `v2/card-merchandising`: 2 declared routes
- `v2/card-providers`: 5 declared routes
- `v2/card-query`: 2 declared routes
- `web`: 1 declared routes

Full route-level inventory: [API reference](API_REFERENCE.md).

## CLI families

- `a2a`: 7 commands
- `actions`: 10 commands
- `adapters`: 5 commands
- `agent-governance`: 1 commands
- `allocation`: 4 commands
- `analytics`: 10 commands
- `audit`: 1 commands
- `authority`: 4 commands
- `autonomy`: 6 commands
- `backup`: 1 commands
- `briefs`: 5 commands
- `budgets`: 4 commands
- `capabilities`: 1 commands
- `card-catalog`: 20 commands
- `cards`: 4 commands
- `commercial`: 6 commands
- `connectors`: 3 commands
- `councils`: 7 commands
- `credentials`: 1 commands
- `decision-room`: 1 commands
- `decisions`: 4 commands
- `demo`: 2 commands
- `desktop`: 1 commands
- `digital`: 1 commands
- `earned-autonomy`: 2 commands
- `economics`: 5 commands
- `events`: 1 commands
- `evidence`: 1 commands
- `federation`: 3 commands
- `fixtures`: 2 commands
- `forecast`: 15 commands
- `health`: 1 commands
- `identifier`: 1 commands
- `import`: 1 commands
- `import-review`: 3 commands
- `inbox`: 6 commands
- `intelligence`: 6 commands
- `inventory`: 3 commands
- `inventory-plan`: 4 commands
- `item`: 1 commands
- `items`: 1 commands
- `lifecycle`: 1 commands
- `lineage`: 1 commands
- `logistics`: 3 commands
- `mapping`: 2 commands
- `market`: 4 commands
- `marketplace`: 4 commands
- `mdm`: 3 commands
- `next-cycle`: 3 commands
- `notifications`: 4 commands
- `onboarding`: 1 commands
- `ops`: 1 commands
- `org`: 1 commands
- `outcomes`: 3 commands
- `overwind`: 3 commands
- `performance`: 1 commands
- `pilot`: 2 commands
- `platform`: 1 commands
- `pricing`: 1 commands
- `processes`: 3 commands
- `projection`: 1 commands
- `proposal-pack`: 4 commands
- `publishing`: 1 commands
- `quality`: 3 commands
- `registry`: 4 commands
- `release-gate`: 1 commands
- `retention`: 1 commands
- `review`: 2 commands
- `roles`: 1 commands
- `scenario`: 1 commands
- `schema`: 2 commands
- `scopes`: 2 commands
- `scorecards`: 2 commands
- `self-test`: 1 commands
- `serve`: 1 commands
- `sessions`: 2 commands
- `shell-forecast`: 8 commands
- `shells`: 9 commands
- `signals`: 7 commands
- `sourcing`: 2 commands
- `spend`: 1 commands
- `storefront`: 19 commands
- `summary`: 1 commands
- `telemetry`: 2 commands
- `trust`: 1 commands
- `workspaces`: 3 commands

Full command inventory: [CLI reference](CLI.md).

## Truth and authority boundary

- The service binds to loopback by default.
- API clients use bearer credentials; first-party web/Electron uses a short-lived same-origin HttpOnly session.
- Executive, Operator, Agent, Evidence, and business-role selections change presentation and default questions, never permission.
- Source Card identity/history and Catalog commerce, composition, ownership, and analytics projections remain separate.
- Fixture, scenario, proposal-only, local-test, live-integration, human-review, and production evidence remain labeled.
- External provider, payment, fulfillment, supplier, publishing, and source writes remain disabled unless a separate governed action contract and operator authority explicitly enable them.
- Runtime databases, tokens, logs, imports, caches, and generated projections remain outside Git.

## Source fingerprints

- `server_sha256`: `d05e892b15ddb283a6e482a670b9eeeab7bc88a7721469a02dcfac128fb2abb0`
- `cli_sha256`: `2df82335a55abe5b5ef8ae863a9eecade5298665f948d8539f5c8bef3a290c7f`
- `web_app_sha256`: `c4f37e34f23a10c825fe72efe3772c32f531140d31ce70196ec8876785ffe25c`
- `web_index_sha256`: `b80744fe7c31b06114d3126a1fcda301d2e64fd809efe93474610fb6275ef384`
- `hapa_node_sha256`: `01ae59f470de34c2b9e5d859d2a4930012be377e510cbe4647413d4854cb1321`
- `manifest_sha256`: `7f769ef3c5ae4ed48c2801473ccc3e94e749439e53947712c27515f8ed3c142d`
