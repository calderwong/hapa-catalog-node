# API

Canonical route-level inventory: [generated API reference](API_REFERENCE.md) and [machine surface census](SURFACE_CENSUS.json). This narrative document owns behavior, safety, and examples; the generated reference owns route completeness.

## Current capability groups

- `/v2/card-query*` — source/schema/semantic/media/relationship/history-aware Card Multiverse query.
- `/v2/card-compositions*` — composition validation plus local Deck/Equip state and commands.
- `/v2/card-capabilities*`, `/v2/card-providers*`, and `/v2/card-merchandising*` — governed local capability, provider, and shelf lifecycle projections.
- `/v1/storefront/*` — predictive search, hydration, constellation, media, recommendations, sessions, Decks, Owned, source reveals, cart, test checkout, orders, entitlements, events, and merchandising outcomes.
- `/v1/analytics/*` — governed contract/metadata/query/explain, questions, saved queries, dashboards, watches, reports, role workspaces, and Data Health.

All `/v1/*` and `/v2/*` application routes share the authenticated loopback boundary. A route’s presence does not grant permission or external-write authority.

## Grounded business questions

- `POST /v1/analytics/questions/compile` interprets a `question` as a certified metric, compatible dimensions, bounded filters, period, comparison, and source scope, then returns a read-only preview plan. Ambiguity and unsupported concepts return typed no-plan responses.
- `POST /v1/analytics/questions/answer` accepts a successful `compilation`, `narrative`, and one or more stable `cell_ids`. Missing citations are refused.

The equivalent command-line and agent action is `analytics ask --file <path>`. Compilation has zero business, configuration, and external writes.

## Storefront and Card Multiverse additions

- `GET /v1/storefront/media-readiness` — qualified registered/accessibility/preview/licenseability totals.
- `GET /v1/storefront/predictive-search?query=` — typo-tolerant Cards, collections, and query suggestions.
- `POST /v1/storefront/products/hydrate` — stable-ID hydration for saved, recent, compare, owned, and deck surfaces.
- `GET /v1/storefront/constellation/:product_id` — accessible product relationship graph and list model.
- `GET /v1/storefront/products/:product_id/media` — paged typed media inventory.
- `POST /v1/storefront/events` — allowlisted, locally attributed merchandising outcomes.
- `GET|HEAD /v1/storefront/media/:media_id?variant=preview|poster|original` — validator/range-capable media. `original` requires the owning Storefront session.

Cart responses include expiring holds and an inventory snapshot. Order creation revalidates and allocates in one local transaction; fixture payment performs zero external writes.

Default base URL:

```text
http://127.0.0.1:8770
```

Public:

- `GET /`
- `GET /health`
- `GET /web/*`
- `GET /docs/*`
- `POST /auth/bootstrap` only for the tightly gated first-party loopback UI handshake

Authenticated:

- `GET /capabilities`
- `GET /v1/capabilities`
- `GET /v1/telemetry`
- `POST /v1/telemetry/ping`
- `GET /v1/summary`

Agent-native operating layer:

- `GET /v1/operator-shells/contract`
- `GET|POST /v1/business-scopes`
- `GET|POST /v1/operator-shells`
- `GET /v1/operator-shells/:id`
- `GET /v1/operator-shells/:id/scope`
- `GET /v1/operator-shells/:id/history`
- `POST /v1/operator-shells/:id/clone`
- `POST /v1/operator-shells/:id/lifecycle`
- `GET /v1/operator-shells/lattice`
- `GET /v1/agent-registry-projections/contract`
- `GET /v1/agent-registry-projections`
- `GET /v1/agent-registry-projections/:agent_id`
- `GET /v1/agent-registry-discovery`
- `GET /v1/commercial-records/contract`
- `GET|POST /v1/commercial-records`
- `GET /v1/commercial-records/:id`
- `POST /v1/commercial-records/:id/transition`
- `POST /v1/demo/agent-native/seed`
- `GET /v1/agent-authority/contract`
- `GET|POST /v1/agent-authority/rules`
- `POST /v1/agent-authority/evaluate`
- `GET|POST /v1/agent-budgets`
- `GET /v1/agent-budgets/:id`
- `POST /v1/agent-budgets/transactions`
- `GET /v1/signals/contract`
- `GET|POST /v1/signals`
- `GET|POST /v1/signal-observations`
- `GET|POST /v1/signal-subscriptions`
- `GET /v1/signal-deliveries`
- `GET /v1/autonomy/contract`
- `GET|POST /v1/autonomy/programs`
- `GET|POST /v1/autonomy/replays`
- `POST /v1/autonomy/programs/:id/stage`
- `GET /v1/autonomy/stage-events`
- `GET /v1/market-intelligence/contract`
- `GET|POST /v1/market-facts`
- `GET|POST /v1/market-theses`
- `GET /v1/market-briefings`
- `GET /v1/retail-adapters/contract`
- `GET /v1/retail-adapters/profiles`
- `POST /v1/retail-adapters/install-reference`
- `POST /v1/retail-adapters/runs`
- `POST /v1/retail-adapters/runs/:id/reconcile-spend`
- `GET|POST /v1/logistics-exceptions`
- `GET /v1/logistics-exceptions/:id`
- `GET /v1/sourcing/contract`
- `GET|POST /v1/sourcing/templates`
- `GET|POST /v1/sourcing/events`
- `GET /v1/sourcing/events/:id`
- `GET /v1/shell-marketplace/contract`
- `GET|POST /v1/shell-marketplace/packages`
- `GET /v1/shell-marketplace/installs`
- `POST /v1/shell-marketplace/transitions`
- `GET /v1/shell-marketplace/packages/:id/preview`
- `GET /v1/shell-marketplace/packages/:id/validate`
- `GET /v1/a2a/contract`
- `GET /v1/a2a/agents/:agent_id/agent-card`
- `POST /v1/a2a/message:send`
- `GET /v1/a2a/tasks`
- `GET /v1/a2a/tasks/:id`
- `POST /v1/a2a/tasks/:id:cancel`
- `GET /v1/a2a/tasks/:id/updates`
- `POST /v1/a2a/tasks/:id/transition` (local conformance harness)
- `GET /v1/federation/contract`
- `GET|POST /v1/federation/tenants`
- `GET|POST /v1/federation/agreements`
- `POST /v1/federation/agreements/:id/revoke`
- `GET|POST /v1/federation/artifacts`
- `GET|POST /v1/federation/budgets`
- `GET|POST /v1/federation/actions`
- `GET /v1/agent-economics/contract`
- `GET|POST /v1/agent-economics/costs`
- `GET|POST /v1/agent-economics/scorecards`
- `GET /v1/agent-economics/scorecards/:id`
- `GET|POST /v1/agent-economics/retirements`

Commercial records form a durable lineage from situation through opportunity, proposal, approval, action, acknowledgement, outcome, attribution, and learning. Writes are idempotency-keyed, actor/Shell/scope-bound, auditable, and preserve alternatives. Northstar demo rows use `fixture_proof` and receive no production evidence credit.

Registry discovery joins on the canonical `operator_shell.registry_agent_id`. With `registry_url` set, `/v1/agent-registry-discovery` queries the Agent Registry and reports `registry_and_catalog`, `registry_only`, or `catalog_only`; without a reachable registry it reports `registry_status: offline` and returns the non-sensitive catalog projection. The bearer token is accepted only as a request input and is never included in results.

The retail-adapter endpoints install and exercise provider-neutral Action Contracts for purchasing/inventory, commerce/digital shelf, retail media, and logistics. The reference adapters report zero external writes while retaining authority, permission, idempotency, precondition, receipt, reconciliation, rollback/supersession, and budget-ledger evidence. Sourcing events are sandbox RFQ/bid/award playbooks with zero supplier contact. Marketplace packages remain separate from authority: even signed and enabled packages report `action_authority: none` until an independent authority rule exists.

The A2A surface follows the official 1.0 HTTP+JSON data model and `application/a2a+json` response type. Task/message/artifact fields use the current camelCase names and `TASK_STATE_*` values; callers must send `A2A-Version: 1.0`. Agent Cards project only public Shell skills and scope references. Delegation intersects advertised, requested, and authorized scopes, requires `a2a:delegate`, enforces cost and timeout caps, persists non-secret auth metadata, and exposes durable polling updates because the local reference agent truthfully declares `streaming: false`. See the [official A2A 1.0 specification](https://a2a-protocol.org/latest/specification/).

Federation endpoints add default-deny agreements between retailer, distributor, supplier, and brand tenants. Agreements explicitly allow artifact types, scopes, fields, permissions, and seven resource boundaries. Portable artifacts are minimal projections with source/target tenant and agent identity, digest, reference signature, provenance, source refs, and truth class. Revocation prevents new exchange while retaining existing artifacts and agreement history. Delegated budgets reserve a parent ledger and constrain agent, tenant, action, scope, and amount; reference actions retain parent authority, A2A task, commitment/actual entries, signed receipt, and zero-variance reconciliation with zero external writes.

Agent economics records compute, model, data, tool, adapter, and human-review cost against agent, Shell, scope, provider, period, and optional run/decision/proposal/action identifiers. Economic scorecards calculate realized value minus operating cost and flag potentially duplicative, idle, or uneconomic Shells with evidence. Retirement is an executed lifecycle: new forecast/proposal/action/adapter/sourcing/inbox/A2A work is rejected, the source Shell and history remain readable, assignments and opaque memory references move to a successor version, budget accounts close with reserved/uncommitted release evidence, and credential references are marked released without exposing values.
- `GET /v1/items`
- `GET /v1/items/:id`
- `GET /v1/search?q=...`
- `POST /v1/import-batches`
- `GET /v1/import-batches`
- `GET /v1/fixtures/demo-catalog-100`
- `POST /v1/fixtures/demo-catalog-100/import`
- `GET /v1/import-mappings`
- `POST /v1/import-mappings`
- `POST /v1/import-mappings/preview`
- `GET /v1/digital-products`
- `GET /v1/inventory/positions`
- `GET /v1/forecasts/runs`
- `POST /v1/forecasts/runs`
- `POST /v1/forecasts/scenarios`
- `POST /v1/forecasts/actuals`
- `GET /v1/forecasts/quality`
- `GET /v1/forecasts/dashboard`
- `GET /v1/forecasts/assumption-sets`
- `POST /v1/forecasts/assumption-sets`
- `GET /v1/forecasts/purchase-orders`
- `POST /v1/forecasts/purchase-orders`
- `POST /v1/forecasts/overrides`
- `POST /v1/forecasts/overrides/revert`
- `GET /v1/forecasts/subscriber-payload`
- `GET /v1/forecasts/experiments`
- `POST /v1/forecasts/experiments/run`
- `POST /v1/forecasts/experiments/compare`
- `POST /v1/forecasts/plan-of-record`
- `GET /v1/mdm/duplicates`
- `POST /v1/mdm/detect-duplicates`
- `POST /v1/mdm/merge`
- `GET /v1/roles`
- `GET /v1/identities`
- `GET /v1/permissions`
- `GET /v1/audit-events`
- `GET /v1/kanban-board`
- `GET /v1/identifiers/resolve?scheme=upc&value=...`
- `GET /v1/market/prices`
- `POST /v1/market/retrieve`
- `GET /v1/market/listing`
- `POST /v1/market/amazon-listing/retrieve`
- `GET /v1/hapa-cards`
- `POST /v1/hapa-cards`
- `GET /v1/hapa-card-placements`
- `POST /v1/hapa-card-placements`
- `GET /v1/hapa-processes`
- `POST /v1/hapa-processes`
- `POST /v1/hapa-processes/run-due`
- `GET /v1/hapa-decision-context`
- `POST /v1/hapa-decisions/run`
- `GET /v1/hapa-decisions/runs`
- `GET /v1/connectors/contracts`
- `POST /v1/connectors/validate`
- `GET /v1/connectors/runs`
- `POST /v1/connectors/run`
- `GET /v1/performance/reports`
- `POST /v1/performance/reports`
- `GET /v1/schema/migrations`
- `POST /v1/schema/migrations`
- `POST /v1/import-review`
- `GET /v1/import-review/rows`
- `POST /v1/import-review/commit`
- `GET /v1/identity-sessions`
- `POST /v1/identity-sessions`
- `POST /v1/identity-sessions/rotate`
- `GET /v1/forecasts/model-comparisons`
- `POST /v1/forecasts/model-comparisons`
- `GET /v1/market/provider-runs`
- `GET /v1/projections`
- `POST /v1/projections/sync`
- `GET /v1/pricing/scenarios`
- `POST /v1/pricing/scenarios`
- `GET /v1/lifecycle/events`
- `POST /v1/lifecycle/events`
- `GET /v1/publishing/runs`
- `POST /v1/publishing/runs`
- `GET /v1/telemetry/registrations`
- `POST /v1/telemetry/registrations`
- `GET /v1/organizations`
- `POST /v1/organizations`
- `GET /v1/inventory/ledger`
- `POST /v1/inventory/ledger`
- `GET /v1/inventory/reconciliations`
- `POST /v1/inventory/reconciliations`
- `GET /v1/quality/rules`
- `POST /v1/quality/rules`
- `POST /v1/quality/evaluate`
- `GET /v1/quality/work-orders`
- `GET /v1/desktop/packages`
- `POST /v1/desktop/packages`
- `GET /v1/lineage/exports`
- `POST /v1/lineage/exports`
- `GET /v1/retention/policies`
- `POST /v1/retention/policies`
- `GET /v1/backups`
- `POST /v1/backups`
- `GET /v1/review/evidence-bundles`
- `POST /v1/review/evidence-bundles`
- `GET /v1/events`
- `POST /v1/events`
- `GET /v1/projection-checkpoints`
- `POST /v1/projection-checkpoints`
- `GET /v1/credential-refs`
- `POST /v1/credential-refs`
- `GET /v1/decision-review-queue`
- `POST /v1/decision-review-queue`
- `POST /v1/decision-review-queue/actions`
- `GET /v1/trust/attestations`
- `POST /v1/trust/attestations`
- `GET /v1/pilot/runbooks`
- `POST /v1/pilot/runbooks`
- `GET /v1/release-gates/evaluations`
- `POST /v1/release-gates/evaluations`
- `GET /v1/review/decision-records`
- `POST /v1/review/decision-records`
- `GET /v1/pilot/operations`
- `POST /v1/pilot/operations`
- `GET /v1/platform/hardening`
- `POST /v1/platform/hardening`
- `GET /v1/agent-governance/records`
- `POST /v1/agent-governance/records`
- `GET /v1/commercial/readiness`
- `POST /v1/commercial/readiness`
- `GET /v1/next-cycle/artifacts`
- `GET /v1/next-cycle/test-runs`
- `POST /v1/next-cycle/run`
- `GET /v1/ops`
- `GET /v1/docs`

Auth:

```bash
curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" http://127.0.0.1:8770/v1/summary
```

Board:

```bash
curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" http://127.0.0.1:8770/v1/kanban-board
```

The board endpoint reconstructs visible Kanban columns from the append-only Overwatch event log configured by `HAPA_CATALOG_BOARD_LOG_PATH`.

Demo catalog fixture:

```bash
curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" http://127.0.0.1:8770/v1/fixtures/demo-catalog-100

curl -X POST \
  -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"limit":100,"actor":"api-client"}' \
  http://127.0.0.1:8770/v1/fixtures/demo-catalog-100/import
```

The fixture endpoint returns the local `data/fixtures/demo_catalog_100.csv` records for API review. The import route uses the same catalog import pipeline, audit trail, item master, inventory, and identifier writes as `POST /v1/import-batches`.

Market price history:

```bash
curl -X POST \
  -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"upc":"075375927016"}' \
  http://127.0.0.1:8770/v1/market/retrieve
```

`POST /v1/market/retrieve` accepts `url`, `asin`, `upc`, optional `html`, optional `identifiers`, and optional `history` keyed by `amazon`, `new`, and `used`. It appends point-level history into `market_price_points` and records every retrieval attempt in `market_price_snapshots`.

Amazon listing and media:

```bash
curl -X POST \
  -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.amazon.com/dp/B095QX1FSR?language=en_US"}' \
  http://127.0.0.1:8770/v1/market/amazon-listing/retrieve
```

`POST /v1/market/amazon-listing/retrieve` accepts `url`, `asin`, `upc`, optional `html`, and optional `identifiers`. UPC requests resolve through local item identifiers first. Successful responses include `listing_snapshot`, `media`, and `inserted_media`. Listing reads are available through `GET /v1/market/listing?sku=...&asin=...`.

Scoped write authorization:

Write-style routes enforce role scopes against the identity bound to the presented bearer credential or first-party same-origin session. `X-Hapa-Identity`, body `identity`, and body `actor` are untrusted assertions and cannot select or elevate the authenticated identity. `local_operator` has `*`, `supplier_demo` can use supplier dry-runs and mapping previews, and `read_only_viewer` is denied writes. Denials write `auth.denied` audit events.

The loopback browser/Electron UI obtains an opaque, renewable 30-minute HttpOnly session through `POST /auth/bootstrap`; that endpoint requires exact same-origin loopback browser context and is disabled for non-loopback binds. `GET /auth/session` returns the bound identity, while `DELETE /auth/session` revokes the session. These endpoints never return the bearer credential or opaque cookie value in JSON.

The first-party renderer implements [`hapa.catalog-ui-session-recovery.v1`](HAPA_UI_SESSION_RECOVERY_PROTOCOL.md) beneath all protected JSON and media requests. A typed `401 unauthorized` at `stage: auth` precedes dispatch and body parsing, so the UI performs one coalesced bootstrap and replays the rejected request at most once. It never automatically retries ambiguous transport errors, `403`, `5xx`, a second `401`, or failures from another stage. Explicit Sign Out suppresses recovery until explicit Reconnect.

Workbench and quality:

- Mapping save/preview: `/v1/import-mappings`, `/v1/import-mappings/preview`.
- Bulk import review: `/v1/import-review`, `/v1/import-review/rows`, `/v1/import-review/commit`.
- MDM queue: `/v1/mdm/detect-duplicates`, `/v1/mdm/duplicates`, `/v1/mdm/merge`.
- Digital products: `/v1/digital-products`.
- Forecast actuals and quality: `/v1/forecasts/actuals`, `/v1/forecasts/quality`.
- Connector and performance scaffolds: `/v1/connectors/contracts`, `/v1/connectors/validate`, `/v1/connectors/run`, `/v1/connectors/runs`, `/v1/performance/reports`.

Forecast dashboard and experimentation:

```bash
curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  "http://127.0.0.1:8770/v1/forecasts/dashboard?increment=weeks&granularity=category&sort_by=supply_time_units"

curl -X POST -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" -H "Content-Type: application/json" \
  -d '{"scope_type":"sku","scope_id":"ALPHA-RING-9","bucket_start":"2026-07-19","metric":"projected_units","override_value":42,"reason_code":"pilot_adjustment","rationale":"Design partner expects promo lift."}' \
  http://127.0.0.1:8770/v1/forecasts/overrides

curl -X POST -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" -H "Content-Type: application/json" \
  -d '{"sku":"ALPHA-RING-9","methods":["baseline","seasonal","promotion"],"assumption_set_id":"assumption-seasonal-promo"}' \
  http://127.0.0.1:8770/v1/forecasts/experiments/run
```

`GET /v1/forecasts/dashboard` returns filter metadata, a graph series, and a hybrid table whose first half is trailing actuals and second half is forecast. Forecast buckets include projected units, revenue, COGS, projected inventory, on-order units, time-unit supply, YoY comparison, applied override evidence, and lineage references. The same query accepts `category`, `brand`, `state`, `sku`, `increment`, `granularity`, `assumption_set_id`, `sort_by`, `sort_direction`, `supply_in_stock`, `supply_on_order`, and `supply_filter_logic`.

`POST /v1/forecasts/overrides` requires `reason_code` and `rationale`. Overrides update dashboard table values, graph totals, and `/v1/forecasts/subscriber-payload`. `POST /v1/forecasts/overrides/revert` marks an override reverted without deleting history.

Assumption sets and purchase orders are managed with `/v1/forecasts/assumption-sets` and `/v1/forecasts/purchase-orders`. Experiment routes run assumption-driven methodologies, compare multiple forecast runs, promote a plan of record, and expose the effective subscriber payload for downstream in-stock and planning processes.

Agent-owned Shell forecasts:

```bash
curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  "http://127.0.0.1:8770/v1/shell-forecasts?shell_id=shell-demo-cascadia"

curl -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  "http://127.0.0.1:8770/v1/shell-opportunities?shell_id=shell-demo-cascadia"
```

`POST /v1/shell-forecasts` creates a scope-owned p10/p50/p90 run with methodology, assumptions, drivers, freshness, inventory/cash exposure, share gaps, and ranked opportunities. `POST /v1/shell-forecasts/aggregate` requires at least two child run IDs and preserves their forecasts, uncertainty ranges, allocation weights, and dissent flags. `POST /v1/shell-forecast-backtests` compares actuals with the retained series and records bias, MAE, MAPE, interval coverage, limitations, and truth class. A fixture backtest always returns `production_accuracy_credit: false`.

Governed actions use `/v1/action-contracts`, `/v1/action-runs`, and `/v1/action-receipts`. Contracts are provider-neutral and versioned; they declare schemas, permissions, risk, idempotency, timeout, preconditions, dry-run behavior, and rollback. Runs require an idempotency key and accept only credential references. Duplicate keys return the original run and receipts. `/v1/action-runs/:id/reconcile` records provider acknowledgement, while `/v1/action-runs/:id/rollback` follows the contract's reversible semantics. The built-in `reference_execute` mode is a zero-write sandbox and does not imply a live provider connection.

`POST /v1/inventory-purchase-plans` converts a Shell forecast into ranked buy, transfer, hold, and cancel paths. Its constraints include service target, margin, carrying cost, lead time, MOQ, case pack, shelf life, supplier risk, on-order and transferable supply, cancellation cost, and available OTB. `reserve_budget: true` may create an idempotent local budget reservation for the winning buy, but never writes an external system.

`/v1/commercial-proposal-packs` wraps inventory, assortment, media, promotion, and content work in one governed proposal shape. Each pack references a `proposal` commercial record, calculates net expected value, evaluates per-action authority, previews or reserves budget, retains alternatives/evidence, and reserves stable links for later action receipts and outcomes. Domain-specific factors remain explicit rather than flattened.

`/v1/agent-councils` manages geography, product, brand, and portfolio groups. `POST /v1/agent-council-sessions` consumes at least two structured proposal packs and returns preserved child snapshots, detected demand/inventory/policy/supplier/budget conflicts, consensus, named dissent, unresolved tradeoffs, selected actions, and rejected alternatives.

`POST /v1/capital-allocation/scenarios` solves a governed deterministic allocation from a council session, hard constraints, soft goals, scenario weights, and reserved commitments. Results include selected/rejected proposals, binding constraints, approximate shadow prices, expected contribution, weighted risk, and unused budget. A manual adjustment must provide `parent_scenario_id` and is saved as a new scenario.

`/v1/outcomes` records baseline, comparison, executed action, costs, realized sales/margin/value, inventory effects, attribution method, caveats, and evidence. `/v1/agent-scorecards` aggregates action acceptance/reversal/denial, forecast, evidence, value, latency, compute, and data-cost metrics. `/v1/earned-autonomy/evaluations` applies explicit per-action policies; only a passing, audited evaluation with `apply: true` may call the staged-autonomy transition.

`/v1/agent-daily-briefs` produces source-backed as-of narratives with warnings, forecasts, uncertainty, opportunities, proposed spend/actions, and deadlines. `POST /v1/agent-daily-briefs/:id/statements` dismisses a statement with a reason or links it to a proposal pack. Portfolio briefs preserve child snapshots/dissent and deduplicate value by opportunity ID.

`GET /v1/evidence/explain?entity_type=...&id=...` returns a redacted explanation with sources, assumptions, calculations, agent/scope, freshness, uncertainty, prior decisions, truth class, and one semantic claim class: `verified_fact`, `model_output`, `agent_inference`, `operator_override`, `external_receipt`, or `measured_outcome`.

`/v1/action-inbox` filters governed proposed actions. `/v1/action-inbox/:id/actions` accepts simulate, approve, revise, reject, execute, cancel, reconcile, undo, or supersede; execution and undo delegate to the versioned Action Contract. `/v1/action-inbox/batch-preview` returns combined spend, item risk/value, and conflicts before mutation.

`/v1/agent-digests` generates and reads idempotent policy-filtered notifications; `/v1/agent-digests/:id/status` records delivered, read, snoozed, resolved, or suppressed state. Every item contains direct agent and evidence/proposal/action links.

Lovable agent workspaces:

- `GET /v1/lovable-workspaces/contract` describes the shared `hapa.lovable-agent-workspaces.v1` capability layer and its no-implicit-authority safety rules.
- `GET /v1/agent-identity-scope-map` returns accessible agent cards plus the Shell/council hierarchy, overlaps, uncovered scopes, authority conflicts, and retirement handoffs. Hue identifies the agent, motion communicates activity, and intensity communicates priority; text labels carry the same meaning.
- `GET /v1/agent-operating-rooms/:shell_id` composes identity, scope, briefing, forecast, budgets, opportunities, proposals, inbox actions, receipts, outcomes, scorecards, economics, and six evidence lanes. `POST .../control` accepts `compare`, `constrain`, `approve`, `pause`, `resume`, `replay`, `clone`, `reassign`, or `retire`; each delegates to the existing governed domain rather than mutating a UI-only projection.
- `POST /v1/onboarding/plans` previews `demo`, `empty`, or `import_preview` setup without credentials. Plans preserve an editable organization blueprint and warn about Cartesian explosion, overlapping ownership, uncovered dimensions, unsafe initial authority, and missing data. `POST /v1/onboarding/plans/:id/commit` materializes recommend-only Shells and returns the first daily brief.
- `GET /v1/council-decision-rooms/:session_id` compares value, spend, risk, inventory claims, scope, conflicts, confidence, selected work, dissent, and rejected alternatives. `POST .../scenarios` creates a parent-linked allocation branch and returns an explainable diff.
- `GET /v1/budget-spend-cockpit` rolls allocated, reserved, committed, actual, released, remaining, expected return, and risk across accounts. Reallocation `POST`s first create a conflict-aware preview; `POST .../:id/commit` requires `approved:true`, transfers only currently remaining allocation, records before/after evidence, and never changes authority.
- `POST /v1/scenario-sandbox` branches from a named as-of baseline across demand, price, promotion, media, assortment, inventory, lead-time, and budget. `POST /v1/scenario-sandbox/:id/promote` creates a draft proposal set whose authority, Action Contract, and budget gates remain required and whose external-write permission remains false.
- `GET /v1/business-outcome-stories` groups situation, proposal, approval, action, receipt, outcome, and postmortem into an expected-versus-realized story with memory, scorecard, and authority changes. Fixture stories explicitly return `synthetic_demo:true`.

CLI parity is available through `workspaces`, `onboarding`, `decision-room`, `spend`, and `scenario` commands. The browser and Electron render the same projections and mutation paths; the Pages snapshot is a read-only fixture projection.

Operations:

`GET /v1/ops` returns a single rollup for schema migrations, import reviews, connector runs, identity sessions, forecast comparisons, market provider runs, projection exports, pricing scenarios, lifecycle events, publishing runs, telemetry registrations, organizations and tenants, inventory ledger/reconciliation rows, quality rules/work orders, desktop package plans, lineage exports, retention policies, backup runs, review evidence bundles, event envelopes, projection checkpoints, credential references, decision review queues, trust attestations, pilot runbooks, release gate evaluations, review decision records, pilot operation records, platform hardening records, agent governance records, and commercial readiness records.

Common operation writes:

```bash
curl -X POST -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" -H "Content-Type: application/json" \
  -d '{"connector_id":"connector-erp-plm","mode":"dry_run"}' \
  http://127.0.0.1:8770/v1/connectors/run

curl -X POST -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" -H "Content-Type: application/json" \
  -d '{"target":"hapa-lance-node"}' \
  http://127.0.0.1:8770/v1/projections/sync
```

Next cycle drain:

```bash
curl -X POST -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" -H "Content-Type: application/json" \
  -d '{"phase":"all"}' \
  http://127.0.0.1:8770/v1/next-cycle/run
```

`POST /v1/next-cycle/run` accepts `phase` as `review`, `connected`, `governance`, `intelligence`, `release`, `continuation`, `review-prep`, `review-execution`, `review-readout`, `review-alpha`, `review-next`, `review-operating`, `parity-docs-ui`, or `all`. `all` drains the review-to-release set for HCAT-062 through HCAT-089. `continuation` drains HCAT-090 through HCAT-109 for pilot operations, agent decision ops, compliance/admin readiness, test scale, and pilot learning. `review-prep` drains HCAT-110 through HCAT-134 for review-room readiness, design partner pilot, agent operating model, integration/data hardening, and productization prep. `review-execution` drains HCAT-135 through HCAT-159 for the review execution room, pilot commitments, production architecture decisions, admin/governance UX, and next work-cycle planning. `review-readout` drains HCAT-160 through HCAT-184 for review closure, pilot kickoff readiness, build-cycle alpha planning, enterprise trust/compliance prep, and review automation/board hygiene. `review-alpha` drains HCAT-185 through HCAT-209 for evidence bundles, event envelopes, projection checkpoints, credential references, decision queues, trust attestations, pilot runbooks, release gate evaluations, and refill decisions. `review-next` drains HCAT-210 through HCAT-234 for review-room decision readiness, pilot operations activation, production hardening, agent governance operations, commercial readiness, release scorecards, and post-review refill goal triggers. `review-operating` drains HCAT-235 through HCAT-259 for live review operating sessions, design partner pilot entry, production reliability slices, governed agent runtime enforcement, commercial/refill signoff, release gates, and follow-on drain goal criteria. `parity-docs-ui` drains HCAT-260 through HCAT-284 for parity matrices, documentation completion, 100-SKU fixture validation, UI enhancement evidence, browser/desktop/performance QA, traceability refresh, and next-drain acceptance. Read rows with `GET /v1/next-cycle/artifacts?phase=Phase%2049` and `GET /v1/next-cycle/test-runs`.

Hapa card placement:

```bash
curl -X POST \
  -H "Authorization: Bearer $HAPA_CATALOG_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"card_id":"card-avatar-forecast-friend","placement_type":"process","target_type":"process","target_id":"forecast.cycle","role":"governor","decision_mode":"review_required"}' \
  http://127.0.0.1:8770/v1/hapa-card-placements
```

`GET /v1/hapa-decision-context?process_key=forecast.cycle` returns the cards, placements, required reviews, and execution notes for a process. `POST /v1/hapa-decisions/run` records the routed decision, and `POST /v1/hapa-processes/run-due` runs enabled repeating processes through the same resolver.

Every Card returned by `GET /v1/hapa-cards` carries an additive specialized-product envelope. `POST /v1/hapa-cards` returns the same projection on `card`; placement responses project it on `placement.card`; decision-context and decision-run responses preserve it on embedded Card identities.

```json
{
  "contract_id": "hapa.specialized-card-product-identity.v1",
  "identity_class": "specialized_hapa_card_product",
  "name": "<card-name>",
  "card_id": "<card-id>",
  "card_kind": "<card-kind>",
  "source_node": "<source-node-or-null>",
  "card_ref": "<source-card-ref-or-null>",
  "governance_identity": {
    "local_id": "governance-card/<card-id>",
    "distinct_from_commerce_product": true
  },
  "commerce": {
    "link_state": "unlinked",
    "projection_state": "not_projected",
    "product_id": null,
    "sku": null
  },
  "primary_media": null
}
```

Hapa Cards are specialized products, but the classification does not create a commerce product, SKU, offer, stock position, entitlement, or media relationship. `source_node` and `card_ref` are source pointers, not commerce joins. The current projection is deliberately unlinked and media-null; clients must render a deterministic Card-kind marker. A future source-art projection requires an explicit exact relationship and a safe media descriptor. Similar names and aliases must never attach artwork.

## Hapa Card Commerce

- `GET /v1/card-catalog/contract` — six versioned product, taxonomy, offer, party, inventory, and group schemas.
- `GET /v1/card-catalog/status` — artifact, manifest, validation, persisted counts, source snapshots/fingerprints, and last import receipt.
- `POST /v1/card-catalog/generate` — `{ "commit": false }` previews; `{ "commit": true }` atomically regenerates and imports.
- `POST /v1/card-catalog/import` — `{ "dry_run": true }` validates without writes; false transactionally replaces Card commerce projections.
- Both accept `"extension": "avatar-builder-tarot-song"` to act on that extension catalog instead of the base catalog. An extension import only adds and updates its own products; an unknown id returns `unknown_card_catalog_extension`. See [Extension catalogs](HAPA_CARD_COMMERCE_RELEASE.md#extension-catalogs).
- `GET /v1/card-products` — text plus source/category/topic/team/media/stock/offer/entity/group/price filters, facets, offer summaries, and typed inventory. Set `include_thumbnail=true` to add one page-bounded, image-first `primary_media` preview descriptor per result; the descriptor contains only media identity/type, same-origin preview URLs, readiness, timestamp, and allowlisted geometry.
- `GET /v1/card-products/:id-or-sku` — one product with offers, parties, groups, inventory, provenance, and the same safe `primary_media` identity preview when available.
- `GET /v1/card-offers`, `/v1/card-parties`, `/v1/card-groups`, `/v1/card-inventory`, `/v1/card-quarantine` — normalized commerce projections.

All `/v1` routes require bearer or same-origin session authentication. Money is integer minor units. Generated prices carry `fixture_reference`; offers share one product media pool and do not multiply inventory. Preview descriptors never expose resolved files, source paths, arbitrary media attributes, or originals. A missing preview is `null`; clients must show an explicit fallback rather than join artwork by a similar name.

## Hapa Card Storefront

- `GET /v1/storefront/contract` — buyer contract, limits, test payment mode, and truth boundary.
- `GET /v1/storefront/catalog` — sanitized products with query/category/media/stock/offer/group/price filters, sorting, paging, media preview, offers, and availability net of Storefront reservations.
- `GET /v1/storefront/products/:id` — buyer product detail, accessible media URLs, offers, license terms, parties, provenance, and explainable recommendations.
- `GET /v1/storefront/recommendations` — deterministic content/collection/availability ranking with visible reasons.
- `GET /v1/storefront/session` and `/quote` — cart, compare, wishlist, recents, checkout progress, line validation, totals, and blocking issues.
- `POST /v1/storefront/cart`, `/compare`, `/wishlist` — local buyer-session mutations.
- `POST /v1/storefront/checkout` — validates minimal purchaser and test-mode consent data.
- `GET|POST /v1/storefront/orders`, `GET /v1/storefront/orders/:id` — idempotent order commit, receipts, and entitlements.
- `GET|POST /v1/storefront/listing-proposals`, `POST /v1/storefront/listing-proposals/:id/withdraw` — an owner's proposal to list an owned Card at an asking price. Nothing is sold, moved or published; see [STOREFRONT.md](STOREFRONT.md#listing-proposals).
- `GET /v1/storefront/media/:id` — streams only accepted media records resolved from the Card inventory registry.
- `GET /v1/storefront/events` — local privacy-safe funnel and outcome events.

The Storefront provider is deterministic test mode. It accepts no card number or payment secret and records `external_writes: 0`. Price/tax are fixture references. Order commit atomically records the order, reservations, entitlements, event, and cleared cart; failure rolls back the transaction.
# Overwind Card plane

Normal Card product search and point reads are served through Overwind and retain Catalog commerce hydration. `GET /v1/overwind/cards/:id/convergence-portal?expected_revision=N` resolves the exact retained revision and projects an acknowledged Avatar Builder Stargate Context Card into a finite source-only living dossier. It reports a newer source head separately, restores no peer connection, transports no Gate Pass, and creates no commerce. See [OVERWIND_CARD_SUBSCRIBER.md](OVERWIND_CARD_SUBSCRIBER.md) for truth boundaries, rollback behavior, and the `/v1/overwind/*` search, history, comment, lineage, Convergence, status, rebuild, and sync surfaces.
