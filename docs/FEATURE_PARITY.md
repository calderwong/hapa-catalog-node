# Feature Parity

Generated current inventory: [surface census](SURFACE_CENSUS.md), [API reference](API_REFERENCE.md), and [CLI reference](CLI.md). Parity means the surfaces share one domain spine and preserve the same truth/authority boundary; it does not mean the static read-only demo can perform authenticated mutations.

## Verification by capability

The matrix covers the local application source. The detailed tables below also describe historical snapshots. A static example does not establish current service availability. Protected HTTP routes use a bearer credential or a first-party loopback session.

| Capability | API | CLI | UI | Data source | Auth | Verification | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Service discovery | `GET /health` and `GET /capabilities` | `health`, `capabilities` | Operator status | Local process and configuration | Public health, protected capabilities | `node bin/hapa-catalog.mjs self-test` | Local self-test |
| Catalog and governance | `/v1/hapa-cards` and `/v1/hapa-decisions/run` | `cards list`, `decisions run` | Cards tab | Local SQLite and governance placements | Protected | `test/catalog-core.test.mjs` | Partial, fixture evidence |
| Card Multiverse | `GET /v2/card-query` | `card-catalog query-v2` | Multiverse search and dossiers | Owner source projections | Protected | `test/hapa-card-query-parity.test.mjs` | Owner inputs required |
| Storefront | `GET /v1/storefront/catalog` | `storefront` commands | Buyer catalog and checkout | Imported products, media and offers | Protected, entitlements for originals | `test/storefront.test.mjs` | Owner inputs required |
| Governed analytics | `GET /v1/analytics/saved-queries` | `analytics saved-queries list` | Query Studio | Local analytics store | Protected | `test/analytics-api-http-cli.test.mjs` | Partial, API and CLI tested |
| Documentation | `GET /docs/*` and `GET /v1/docs` | `help` | Help · Feature Guide | Checked-in Markdown and generated references | Static files public, inventory protected | `test/feature-guide-contract.test.mjs` and `npm run docs:check` | Source contract |
| Hosted demo | None | Historical local build scripts | Project page links to setup | Source package | Public | [Publication notes](GITHUB_PAGES_DEMO.md) | Retired |

## Current experience parity

| Family | API | CLI | Web/Electron | Static/docs | Contract/tests |
| --- | --- | --- | --- | --- | --- |
| Card Multiverse | `/v2/card-query*`, compositions, capabilities, providers, merchandising | `card-catalog ...` | Multiverse search, dossiers, provider/source/form/history views | Read-only projections and Guide | v2 schemas, adapters, query/composition/provider parity tests |
| Specialized Hapa Cards | `/v1/hapa-cards`, `/v1/hapa-card-placements`, `/v1/hapa-decision-context`, `/v1/hapa-processes*`, `/v1/hapa-decisions*` | `cards list`, `create`, `placements`, `place` | Card library, placement, process routes, and resident inspector with inline source-art-or-glyph identity | Read-only Cards workbench with typed glyphs beside library, inspector, and process-route names | `hapa.specialized-card-product-identity.v1`, core/API identity tests, static smoke |
| Storefront | expanded `/v1/storefront/*` | `storefront ...` | Discovery, compare, named Decks, Avatar Equip, Owned, lineage, source reveals, cart/test checkout | Equivalent read-only showcase | Storefront, cross-source, accessibility, performance, order tests |
| Analytics | governed `/v1/analytics/*` | `analytics ...` | Control Tower, Query Studio, Metric Library, Watches, Reports, Data Health and role workspaces | Read-only analytic modules | semantics, objects, result cells, metrics, queries, privacy and recovery tests |
| Guide | `/docs/*`, `/v1/docs` | generated `help` plus docs commands | In-app Guide with feature/how-to/trust/shortcut sections | `hapa-catalog-feature-guide.html` | Guide contract and publication smoke |

Hapa Cards are specialized products, but this classification is not a commerce join. The current projection keeps `governance-card/<card-id>` distinct from commerce-product identity and reports commerce as unlinked/not projected with `primary_media: null`. Source art may replace the deterministic Card-kind glyph only through an explicit exact product/media relationship; title similarity never creates parity.

The [generated census](SURFACE_CENSUS.md) records UI views and Storefront universes. Counts are evidence snapshots, not stable product promises; regenerate them instead of copying values into external indexes.

## Storefront 2.0 parity

Media readiness, predictive search, stable-ID hydration, constellations, paged product media, buyer events, cart holds, test checkout, orders, and entitlement-gated originals are exposed through the local API and browser. Readiness, predictive search, hydration, constellations, and product media also have CLI commands. Electron hosts the same browser/API surface, while the static showcase remains intentionally read-only.

Status: foundation parity plus active agent-native retail and distribution evolution.

| Surface | Status | Notes |
| --- | --- | --- |
| API | Active | Loopback HTTP server with `/health`, `/capabilities`, `/v1/*`, JSON errors, bearer auth, 100-SKU demo fixture preview/import endpoints, forecast dashboard, overrides, assumption sets, purchase orders, experiments, comparisons, plan-of-record, and subscriber payloads. |
| CLI | Active | JSON commands for health, capabilities, import, 100-SKU fixture preview/import, mappings, search, forecast run/dashboard/assumptions/overrides/purchase-orders/experiments/subscriber payloads, MDM, connectors, operations, performance, market retrieval, telemetry, and self-test. |
| Web | Active | Dense operator UI served from `/`, including item filters, forecast dashboard filters/graph/table/overrides/experiments, board, workbench, quality, grouped Ops actions, market lookup, listing media, cards, 100-SKU import, and inspector views. |
| Desktop | Active | Electron main process opens a real `BrowserWindow` on the same local server surface; the launch test verifies the rendered shell and healthy loopback service before a clean exit. |
| Data | Active | SQLite local store, compact sample fixture, 100-SKU demo fixture, forecast actual/forecast/supply/override/assumption/purchase-order rows, plus append-only audit and board event evidence. |
| Tests | Active | Node tests cover core logic and API integration; Playwright drives rendered browser workflows in Chrome; the Electron launch test starts the actual main process and `BrowserWindow`; Pages smoke checks the static demo. |
| Kanban | Active | Board is registered under Overwatch Kanban with requirement-mapped cards. |

## Agent-Native Operating Parity

| Capability | API | CLI | Web/Desktop | Tests |
| --- | --- | --- | --- | --- |
| Operator Shell v1 contract | `/v1/operator-shells/contract` | `shells contract` | Agents workspace uses the same contract | Core/API contract tests |
| Effective-dated business scopes | `GET/POST /v1/business-scopes` | `scopes list`, `scopes upsert` | Agents scope inspector | Parent/effective/intersection tests |
| Registry-linked Operator Shells | `GET/POST /v1/operator-shells`, `GET /v1/operator-shells/:id` | `shells list`, `shells get`, `shells upsert` | Agents identity cards | Core/API persistence tests |
| Agent Registry capability projection and discovery | `/v1/agent-registry-projections*`, `/v1/agent-registry-discovery` | `registry contract`, `projections`, `projection`, `discover` | Shared API projection is available to web/desktop inspectors | Registry integration test plus catalog canonical-ID, online join, offline fallback, and private-field exclusion tests |
| Resolved scope intersection | `GET /v1/operator-shells/:id/scope` | `shells resolve-scope` | Agents scope map | Ancestor and multi-dimension tests |
| Commercial decision lineage | `/v1/commercial-records*` | `commercial contract`, `records`, `get`, `create`, `transition` | Agent commercial-work inspector | Idempotency, alternatives, lineage, transition, and API tests |
| Per-action authority | `/v1/agent-authority/*` | `authority contract`, `rules`, `save`, `evaluate` | Agent authority-by-action inspector | Scope, amount, unit, margin, risk, time, and default-deny tests |
| Capital ledgers | `/v1/agent-budgets*` | `budgets accounts`, `get`, `create`, `transact` | Agent spend-ledger inspector | Allocation, reservation, commitment, actual, release, idempotency, and overspend tests |
| Governed signal registry | `/v1/signals*`, `/v1/signal-observations`, `/v1/signal-subscriptions`, `/v1/signal-deliveries` | `signals contract`, `list`, `save`, `observe`, `subscribe`, `subscriptions`, `deliveries` | Agent signal-subscription inspector | Entitlement, grain, freshness, quality, cost, scope filtering, lineage, idempotency, and truth-class tests |
| Staged autonomy and replay | `/v1/autonomy/*` | `autonomy contract`, `programs`, `save`, `replay`, `stage`, `events` | Agent stage/replay inspector | Immutable snapshot hash, zero-write replay, evidence gates, adjacent promotion, truth limits, rollback, and audit tests |
| Geographic market intelligence | `/v1/market-intelligence/contract`, `/v1/market-facts`, `/v1/market-theses`, `/v1/market-briefings` | `intelligence contract`, `facts`, `append-fact`, `theses`, `create-thesis`, `briefings` | Agent local-market thesis inspector | Provider-neutral fact types, provenance, time, coverage, confidence, entitlement, contradiction, thesis versioning, and briefing tests |
| Shell forecasts and opportunities | `/v1/shell-forecasts*`, `/v1/shell-forecast-backtests`, `/v1/shell-opportunities` | `shell-forecast contract`, `runs`, `get`, `run`, `aggregate`, `backtests`, `backtest`, `opportunities` | Agent p10/p50/p90, ranked spend, freshness, and truth inspector | Agent/scope ownership, uncertainty, drivers, exposure, share gap, opportunity completeness, child preservation, dissent, backtests, truth labels, and API tests |
| Governed Action Contract SDK | `/v1/action-contracts*`, `/v1/action-runs*`, `/v1/action-receipts` | `actions sdk`, `contracts`, `contract`, `save-contract`, `runs`, `get-run`, `execute`, `reconcile`, `rollback`, `receipts` | Agent governed-receipt inspector | Version, schemas, permission denial, credential references, preconditions, retry, duplicate, partial, timeout, reconciliation, rollback, receipts, and zero-write sandbox tests |
| Inventory and purchasing plans | `/v1/inventory-purchase-plans*` | `inventory-plan contract`, `list`, `get`, `generate` | Agent ranked buy/transfer/hold/cancel plan inspector | Service, margin, carrying cost, lead time, MOQ, case pack, shelf life, supplier risk, supply, budget, reservation, explanations, lineage, and zero-write tests |
| Cross-functional proposal packs | `/v1/commercial-proposal-packs*` | `proposal-pack contract`, `list`, `get`, `create` | Agent unified proposal-pack inspector | Common lifecycle/authority/budget/value/outcome fields plus inventory, assortment, media, promotion, content constraints and fixture truth tests |
| Agent councils | `/v1/agent-councils*`, `/v1/agent-council-sessions*` | `councils contract`, `list`, `get`, `save`, `sessions`, `session`, `run` | Agent council consensus/dissent inspector | Geography/product/brand/portfolio membership, child preservation, five conflict types, consensus, dissent, unresolved tradeoffs, selected/rejected outputs, and API tests |
| Capital allocation scenarios | `/v1/capital-allocation/contract`, `/v1/capital-allocation/scenarios*` | `allocation contract`, `scenarios`, `get`, `solve` | Agent allocation scenario inspector | Hard/soft constraints, weights, commitments, selected/rejected proposals, bindings, shadow prices, contribution, risk, unused budget, immutable manual branches, and API tests |
| Outcome scorecards and earned autonomy | `/v1/outcomes*`, `/v1/agent-scorecards*`, `/v1/earned-autonomy/evaluations` | `outcomes contract/list/record`, `scorecards list/build`, `earned-autonomy list/evaluate` | Agent outcome/value/policy inspector | Baseline/comparison/action/cost/realized/caveat links; nine scorecard metric groups; explicit per-action pass/hold/apply policy and audit tests |
| Agent daily brief | `/v1/agent-daily-briefs*` | `briefs contract`, `list`, `get`, `generate`, `act` | Agent daily-brief and next-best-action inspector | Facts, warnings, forecast, opportunities, spend/actions, uncertainty, deadlines, statement evidence/actions, portfolio child preservation, deduplication, and dissent tests |
| Explain-why evidence | `/v1/evidence/explain` | `evidence explain` | Evidence buttons and six-class redacted drawer/static legend | Source, assumption, calculation, agent/scope, freshness, uncertainty, prior decision, truth-class, classification, and secret-redaction tests |
| Governed action inbox | `/v1/action-inbox*` | `inbox contract/list/get/save/act/batch-preview` | Agent inbox status/history inspector | All filters; simulate/approve/revise/reject/execute/cancel/reconcile/undo/supersede state machine; combined spend/conflict preview; Action Contract receipt/rollback tests |
| Notifications and digests | `/v1/notifications/contract`, `/v1/notification-policies`, `/v1/agent-digests*` | `notifications contract/digests/generate/transition` | Agent digest/exception inspector | Seven policy inputs, deep links, idempotency, delivered/read/snoozed/resolved/suppressed lifecycle, and API tests |
| Retail action adapters | `/v1/retail-adapters*`, `/v1/logistics-exceptions*` | `adapters contract/profiles/install-reference/run/reconcile-spend`, `logistics exceptions/get/save` | Agent adapter and exception inspectors | 23 provider-neutral contracts, authority/precondition denial, acknowledgement, spend reconciliation, five exception fixtures, zero-write and API tests |
| Supplier sourcing agents | `/v1/sourcing*` | `sourcing contract/templates/events/save-template/run` | Agent sourcing award inspector | Category intake, shortlist, bid rounds, six-factor constrained award, negotiation bounds, lineage, audit, and zero-contact sandbox tests |
| Portable Shell marketplace | `/v1/shell-marketplace*` | `marketplace contract/packages/installs/save/preview/validate/transition` | Agent package lifecycle inspector | Signed/incompatible validation, install/enable/disable/upgrade/uninstall history, opaque secret refs, and zero implicit authority tests |
| A2A 1.0 discovery and delegation | `/v1/a2a/agents/:id/agent-card`, `/v1/a2a/message:send`, `/v1/a2a/tasks*` | `a2a contract/agent-card/tasks/get/send/transition/cancel/updates` | Agent A2A task/progress/artifact inspector | Official Agent Card, Task/Status/Message/Part/Artifact shapes; version negotiation; success/failure/cancellation/working updates; provenance; scope/auth/cost/timeout/privacy tests |
| Federated enterprise agents | `/v1/federation*` | `federation contract/tenants/agreements/artifacts/budgets/actions/save-*/revoke/exchange/delegate-budget/execute` | Agent signed-partner-proof and delegated-budget inspector | Seven default-deny tenant boundaries, minimal signed artifacts, identity/field/scope denial, revocation/history preservation, parent-ledger reservation/actual, parent authority, A2A receipt, reconciliation, and four-party fixture tests |
| Agent economic governance and retirement | `/v1/agent-economics*` | `economics contract/costs/scorecards/retirements/record-cost/build-scorecard/retire` | Agent net-value, flag, and retirement-transfer inspector | Six cost classes allocated across eight dimensions; net-value/duplicate/idle/uneconomic tests; enforced new-work freeze; assignment/memory-ref transfer; budget/credential release; lineage/idempotency tests |
| Agent operating room | `/v1/agent-operating-rooms*` | `workspaces rooms/room/control` | Coherent agent inspector with compare/constrain/approve/pause/replay/clone/reassign/retire controls and six claim lanes | Shared-domain projection/control, lifecycle, lineage, truth-label, API, Chrome, Electron, and Pages tests |
| Guided onboarding | `/v1/onboarding/plans*` | `onboarding list/get/preview/commit` | Demo/empty/import-preview launcher, warning and organization preview, first-brief landing | No-credential paths, five warning classes, editable blueprint, idempotent commit, first-brief and API/browser tests |
| Identity cards and scope map | `/v1/agent-identity-scope-map` | `workspaces identity-map` | Accessible hue/animation/intensity cards, leaf/council hierarchy, overlaps/gaps/handoffs | Deterministic identity, textual accessibility, keyboard, reduced-motion, responsive, hierarchy and retirement-handoff tests |
| Council decision room | `/v1/council-decision-rooms*` | `decision-room list/get/branch` | Side-by-side value/spend/risk/inventory/scope/conflict/confidence and scenario diff | Durable consensus/dissent/selected/rejected export plus immutable parent-linked branch tests |
| Budget and spend cockpit | `/v1/budget-spend-cockpit*` | `spend cockpit/preview/commit` | Portfolio/account flows, expected return/risk, actionable alerts | All six ledger balances, preview conflicts, explicit commit, atomic transfer, idempotency, and unchanged-authority tests |
| Multi-lever scenario sandbox | `/v1/scenario-sandbox*` | `scenario list/branch/promote` | Named demand/price/promo/media/assortment/inventory/lead-time/budget branch and comparison | Baseline/input/assumption preservation, eight comparative outputs, affected agents, proposal draft, required gates, zero-write tests |
| Business outcome story | `/v1/business-outcome-stories` | `workspaces stories` | Situation-to-postmortem timeline with expected/realized/learning view | Timeline grouping, receipt/outcome lineage, memory/scorecard/authority changes, synthetic-demo truth labels and browser tests |

Known MVP limits:

- Forecasting includes deterministic model comparison plus agent-owned driver-quantile Shell forecasts, bottom-up council aggregation, ranked opportunities, and truth-labeled backtests; it is not a production ML model and fixture accuracy receives no production credit.
- Telemetry has live node/type registration; Lance projections remain contract/export surfaces until a downstream acknowledgement is recorded.
- Browser E2E uses `playwright-core` with local Google Chrome by default; override with `HAPA_CATALOG_CHROME_PATH`.
- Desktop launch evidence requires Electron dependencies installed.
- Performance validation is an MVP smoke that records target scale and sampled timings; full-volume validation can be run with larger `--measured-skus` and `--measured-events` values.
- The 100-SKU fixture is intentionally deterministic local demo data for parity testing, not a supplier contract or production taxonomy.
- CamelCamelCamel live retrieval can be blocked by remote anti-automation challenges; supplied HTML/history payloads use the same schema and append path.
- Amazon listing retrieval stores product facts and media assets from product pages; UPC lookup depends on local identifier resolution or Amazon search fallback when no ASIN is known.
- Post-MVP enterprise features are local-first scaffolds with auditable rows and dry-run payloads; external SSO, updater signing, and live marketplace/storefront publishing are intentionally not wired to credentials yet.

## Forecast Dashboard And Experimentation Parity

| Capability | API | CLI | Web/Desktop | Static Demo | Tests |
| --- | --- | --- | --- | --- | --- |
| Filterable forecast dashboard | `/v1/forecasts/dashboard` | `forecast dashboard` | Forecast filters for category, brand, state, SKU, increment, granularity, and supply sorting | `docs/demo-data.json.forecast_dashboard` rendered by `docs/demo-site.js` | `test/catalog-core.test.mjs`, `test/api-smoke.test.mjs`, `scripts/pages-smoke.mjs`, `scripts/web-e2e-smoke.mjs` |
| Hybrid actuals/forecast table and YoY row | `/v1/forecasts/dashboard` | `forecast dashboard` | Forecast table first half actuals, second half forecasts, YoY row below each group | Static Forecast panel table | Same as above |
| Forecast overrides with reason and revert history | `/v1/forecasts/overrides`, `/v1/forecasts/overrides/revert` | `forecast override` | Inline forecast table override controls and effective values | Static demo shows effective values from generated snapshot | Core/API tests |
| Time-unit supply and supply on order | `/v1/forecasts/dashboard`, `/v1/forecasts/purchase-orders` | `forecast purchase-orders` | Supply chips, in-stock/on-order filters, supply-aware sorting | Static graph/table includes supply metrics | Core/API/Pages smoke |
| Assumption-driven runs and methodology comparisons | `/v1/forecasts/assumption-sets`, `/v1/forecasts/experiments/run`, `/v1/forecasts/experiments/compare`, `/v1/forecasts/plan-of-record` | `forecast assumptions`, `forecast experiment`, `forecast compare-runs`, `forecast plan promote` | Forecast inspector experiment panel | Static experiment snapshot | Core/API/Web smoke |
| Subscriber payload for planning processes | `/v1/forecasts/subscriber-payload` | `forecast subscriber-payload` | Forecast dashboard uses the same effective table and lineage data | Static payload generated during Pages build | Core/API tests |

## Verification Layers

| Command | Layer | Evidence |
| --- | --- | --- |
| `npm test` | Unit + API integration | Exercises catalog/store logic, authorization, HTTP routes, and traversal regressions without relying on a rendered browser. |
| `npm run web:e2e` | Browser E2E | Launches Chrome through Playwright and clicks rendered auth recovery, import dry-run/commit, item browse, forecast, forecast dashboard, and governance controls. |
| `npm run desktop:smoke` | Desktop launch E2E | Spawns the Electron executable, opens the actual main process and `BrowserWindow`, verifies the rendered shell plus healthy service, and requires exit code 0. |
| `npm run pages:smoke` | Static-site integration | Checks a locally generated snapshot and assets for the historical demo. |

Browser and Electron failures emit a redacted artifact directory containing trace, screenshot/HTML, process output, probe, or error evidence as applicable. Bearer values are never written to those reports.

## Storefront Parity

| Capability | API | CLI | Web/Desktop | Static Showcase | Tests |
| --- | --- | --- | --- | --- | --- |
| Buyer-safe catalog, search, facets, paging, PDP, media | `/v1/storefront/catalog`, `/products/:id`, `/media/:id` | `storefront catalog`, `storefront get` | Art-led home/grid, filters, deep-linked PDP and typed gallery | 12 featured fixture Cards | `test/storefront.test.mjs`, browser and Electron smoke |
| Explainable recommendations and comparison | `/recommendations`, `/compare` | `storefront recommendations`, `storefront compare --file` | Why-this-Card modules and four-Card matrix | Three-Card read-only matrix | Core/API/browser tests |
| Cart and quote revalidation | `/cart`, `/session`, `/quote` | `storefront cart --file`, `storefront session` | Resident cart with price/license/inventory issues and recovery | No writes; boundary disclosed | Core/API/browser tests |
| Test checkout and failure recovery | `/checkout`, `POST /orders` | `storefront checkout --file`, `storefront place-order --file` | Identity, review, decline/timeout/success, persistent error | Explicitly unavailable | Core/API/browser tests |
| Idempotent orders, receipts, entitlements | `/orders`, `/orders/:id` | `storefront orders`, `storefront order` | Receipt vault and entitlement library | Explicitly unavailable | Core/API/browser tests |

Products/media remain source backed; price and tax remain fixture references; deterministic test payment writes to no external provider.

## Evidence Truth Policy

| Label | Meaning | Counts toward readiness |
| --- | --- | --- |
| `fixture_proof` | Deterministic sample/demo data proves a code path. | No production credit |
| `scaffold` | Generated plans, schemas, placeholders, and synthetic test records. | No |
| `live_integration` | A live registry, source, or downstream system acknowledges the exchange. | Integration credit only |
| `human_review` | A credential-bound human outcome is recorded with evidence. | Review credit |
| `production_evidence` | An approved real pilot outcome meets retention, rollback, and success criteria. | Yes |

The historical parity/docs/UI artifacts remain queryable but are `scaffold`. The generator endpoint is frozen by default and generation controls are removed from Ops. Repeated legacy runs under the explicit test override reuse existing artifact/test identities, while self-test never invokes the generator.
