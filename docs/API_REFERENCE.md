# .hapaCatalog API Reference

Narrative contracts and examples: [API.md](API.md)  
Canonical machine inventory: [SURFACE_CENSUS.json](SURFACE_CENSUS.json)  
Regenerate: `npm run docs:surfaces`

Default base URL: `http://127.0.0.1:8770`. Public loopback resources are `GET /`, `GET /health`, `GET /web/*`, and `GET /docs/*`; `POST /auth/bootstrap` is restricted to the first-party loopback UI. Application data routes under `/capabilities`, `/v1/*`, and `/v2/*` require a bearer credential or the first-party same-origin session. The static documentation and web trees must contain only source-safe public-review material. Route presence does not imply write authority.

## Response and safety contract

- JSON success uses `ok: true`; typed failures use `ok: false`, `error_code`, `message`, `stage`, and optional `correlation_id`.
- Mutations enforce declared scopes and preserve actor, provenance, idempotency, audit, and truth metadata where the owning domain requires them.
- Analytics plans are bounded and parameterized; arbitrary SQL is not accepted.
- Pagination, watermarks, freshness, truth class, privacy suppression, and degraded/local-stale state remain explicit on supporting families.
- External writes are disabled unless a separately governed provider/action contract is configured and authorized.

## Declared routes (493)

### `auth` (3)

- `POST /auth/bootstrap` — mutation or command
- `DELETE /auth/session` — mutation or command
- `GET /auth/session` — read

### `capabilities` (1)

- `GET /capabilities` — read

### `docs` (1)

- `GET /docs/*` — read; prefix route

### `health` (1)

- `GET /health` — read

### `root` (1)

- `GET /` — read

### `v1/a2a` (8)

- `GET /v1/a2a/agents/:id/agent-card` — read; pattern route
- `GET /v1/a2a/contract` — read
- `POST /v1/a2a/message:send` — mutation or command
- `GET /v1/a2a/tasks` — read
- `GET /v1/a2a/tasks/:id` — read; pattern route
- `POST /v1/a2a/tasks/:id:cancel` — mutation or command; pattern route
- `POST /v1/a2a/tasks/:id/transition` — mutation or command; pattern route
- `GET /v1/a2a/tasks/:id/updates` — read; pattern route

### `v1/action-contracts` (4)

- `GET /v1/action-contracts` — read
- `POST /v1/action-contracts` — mutation or command
- `GET /v1/action-contracts/:id` — read; pattern route
- `GET /v1/action-contracts/sdk` — read

### `v1/action-inbox` (6)

- `GET /v1/action-inbox` — read
- `POST /v1/action-inbox` — mutation or command
- `GET /v1/action-inbox/:id` — read; pattern route
- `POST /v1/action-inbox/:id/actions` — mutation or command; pattern route
- `POST /v1/action-inbox/batch-preview` — mutation or command
- `GET /v1/action-inbox/contract` — read

### `v1/action-receipts` (1)

- `GET /v1/action-receipts` — read

### `v1/action-runs` (5)

- `GET /v1/action-runs` — read
- `POST /v1/action-runs` — mutation or command
- `GET /v1/action-runs/:id` — read; pattern route
- `POST /v1/action-runs/:id/reconcile` — mutation or command; pattern route
- `POST /v1/action-runs/:id/rollback` — mutation or command; pattern route

### `v1/agent-authority` (4)

- `GET /v1/agent-authority/contract` — read
- `POST /v1/agent-authority/evaluate` — mutation or command
- `GET /v1/agent-authority/rules` — read
- `POST /v1/agent-authority/rules` — mutation or command

### `v1/agent-budgets` (4)

- `GET /v1/agent-budgets` — read
- `POST /v1/agent-budgets` — mutation or command
- `GET /v1/agent-budgets/:id` — read; pattern route
- `POST /v1/agent-budgets/transactions` — mutation or command

### `v1/agent-council-sessions` (3)

- `GET /v1/agent-council-sessions` — read
- `POST /v1/agent-council-sessions` — mutation or command
- `GET /v1/agent-council-sessions/:id` — read; pattern route

### `v1/agent-councils` (4)

- `GET /v1/agent-councils` — read
- `POST /v1/agent-councils` — mutation or command
- `GET /v1/agent-councils/:id` — read; pattern route
- `GET /v1/agent-councils/contract` — read

### `v1/agent-daily-briefs` (5)

- `GET /v1/agent-daily-briefs` — read
- `POST /v1/agent-daily-briefs` — mutation or command
- `GET /v1/agent-daily-briefs/:id` — read; pattern route
- `POST /v1/agent-daily-briefs/:id/statements` — mutation or command; pattern route
- `GET /v1/agent-daily-briefs/contract` — read

### `v1/agent-digests` (4)

- `GET /v1/agent-digests` — read
- `POST /v1/agent-digests` — mutation or command
- `GET /v1/agent-digests/:id` — read; pattern route
- `POST /v1/agent-digests/:id/status` — mutation or command; pattern route

### `v1/agent-economics` (8)

- `GET /v1/agent-economics/contract` — read
- `GET /v1/agent-economics/costs` — read
- `POST /v1/agent-economics/costs` — mutation or command
- `GET /v1/agent-economics/retirements` — read
- `POST /v1/agent-economics/retirements` — mutation or command
- `GET /v1/agent-economics/scorecards` — read
- `POST /v1/agent-economics/scorecards` — mutation or command
- `GET /v1/agent-economics/scorecards/:id` — read; pattern route

### `v1/agent-governance` (2)

- `GET /v1/agent-governance/records` — read
- `POST /v1/agent-governance/records` — mutation or command

### `v1/agent-identity-scope-map` (1)

- `GET /v1/agent-identity-scope-map` — read

### `v1/agent-operating-rooms` (3)

- `GET /v1/agent-operating-rooms` — read
- `GET /v1/agent-operating-rooms/:id` — read; pattern route
- `POST /v1/agent-operating-rooms/:id/control` — mutation or command; pattern route

### `v1/agent-registry-discovery` (1)

- `GET /v1/agent-registry-discovery` — read

### `v1/agent-registry-projections` (3)

- `GET /v1/agent-registry-projections` — read
- `GET /v1/agent-registry-projections/:id` — read; pattern route
- `GET /v1/agent-registry-projections/contract` — read

### `v1/agent-scorecards` (3)

- `GET /v1/agent-scorecards` — read
- `POST /v1/agent-scorecards` — mutation or command
- `GET /v1/agent-scorecards/:id` — read; pattern route

### `v1/analytics` (92)

- `GET /v1/analytics/action-outcome-learning` — read
- `GET /v1/analytics/agent-constellation-performance` — read
- `GET /v1/analytics/attention-center` — read
- `POST /v1/analytics/attention-center/staged-actions` — mutation or command
- `POST /v1/analytics/attention-center/transitions` — mutation or command
- `POST /v1/analytics/cancellations` — mutation or command
- `POST /v1/analytics/card-multiverse-projection/backfill` — mutation or command
- `POST /v1/analytics/card-multiverse-projection/consume` — mutation or command
- `GET /v1/analytics/card-multiverse-projection/contract` — read
- `GET /v1/analytics/card-multiverse-projection/quarantine` — read
- `POST /v1/analytics/card-multiverse-projection/query-cache` — mutation or command
- `GET /v1/analytics/card-multiverse-projection/receipts` — read
- `GET /v1/analytics/card-multiverse-projection/runs` — read
- `GET /v1/analytics/catalog-digital-shelf` — read
- `POST /v1/analytics/catalog-digital-shelf/repair-proposals` — mutation or command
- `GET /v1/analytics/context` — read
- `GET /v1/analytics/contract` — read
- `GET /v1/analytics/corpus` — read
- `GET /v1/analytics/dashboards` — read; pattern route
- `POST /v1/analytics/dashboards` — mutation or command; pattern route
- `DELETE /v1/analytics/dashboards/:id` — mutation or command; pattern route
- `GET /v1/analytics/dashboards/:id` — read; pattern route
- `PUT /v1/analytics/dashboards/:id` — mutation or command; pattern route
- `GET /v1/analytics/data-health-observatory` — read
- `POST /v1/analytics/data-health-observatory/recovery-proposals` — mutation or command
- `GET /v1/analytics/demand-command-center` — read
- `GET /v1/analytics/executive-decision-brief` — read
- `POST /v1/analytics/executive-decision-brief/proposals` — mutation or command
- `POST /v1/analytics/executive-decision-brief/triage` — mutation or command
- `POST /v1/analytics/explain` — mutation or command
- `GET /v1/analytics/hapa-productivity` — read
- `GET /v1/analytics/local-reports/contract` — read
- `GET /v1/analytics/local-reports/due` — read
- `GET /v1/analytics/local-reports/runs` — read
- `POST /v1/analytics/local-reports/runs/:id/recover` — mutation or command; pattern route
- `GET /v1/analytics/local-reports/schedules` — read
- `POST /v1/analytics/local-reports/schedules` — mutation or command
- `GET /v1/analytics/local-reports/schedules/:id` — read; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/authorize-adapter` — mutation or command; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/clone` — mutation or command; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/missed` — mutation or command; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/pause` — mutation or command; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/resume` — mutation or command; pattern route
- `POST /v1/analytics/local-reports/schedules/:id/run` — mutation or command; pattern route
- `GET /v1/analytics/marketing-creative-performance` — read
- `GET /v1/analytics/merchandising-recommendation-intelligence` — read
- `GET /v1/analytics/metadata/dimensions` — read
- `GET /v1/analytics/metadata/metrics` — read
- `GET /v1/analytics/metrics` — read
- `GET /v1/analytics/metrics/lifecycle-preview` — read
- `GET /v1/analytics/mission-trajectory` — read
- `POST /v1/analytics/mission-trajectory/target-versions` — mutation or command
- `GET /v1/analytics/navigation` — read
- `GET /v1/analytics/order-mission-control` — read
- `GET /v1/analytics/peer-horizon` — read
- `GET /v1/analytics/performance-drill` — read
- `POST /v1/analytics/query` — mutation or command
- `POST /v1/analytics/query-plan` — mutation or command
- `POST /v1/analytics/questions/answer` — mutation or command
- `POST /v1/analytics/questions/compile` — mutation or command
- `GET /v1/analytics/replenishment-planning` — read
- `POST /v1/analytics/replenishment-planning/handoffs` — mutation or command
- `POST /v1/analytics/replenishment-planning/scenario-revisions` — mutation or command
- `GET /v1/analytics/saved-queries` — read; pattern route
- `POST /v1/analytics/saved-queries` — mutation or command; pattern route
- `DELETE /v1/analytics/saved-queries/:id` — mutation or command; pattern route
- `GET /v1/analytics/saved-queries/:id` — read; pattern route
- `PUT /v1/analytics/saved-queries/:id` — mutation or command; pattern route
- `GET /v1/analytics/scenario-planning-studio` — read
- `POST /v1/analytics/scenario-planning-studio/promotions` — mutation or command
- `POST /v1/analytics/scenario-planning-studio/revisions` — mutation or command
- `POST /v1/analytics/scenario-planning-studio/rollbacks` — mutation or command
- `GET /v1/analytics/search-discovery` — read
- `POST /v1/analytics/search-discovery/proposals` — mutation or command
- `GET /v1/analytics/seasonal-product-lifecycle` — read
- `GET /v1/analytics/shared-insights` — read
- `POST /v1/analytics/shared-insights` — mutation or command
- `GET /v1/analytics/shared-insights/:id` — read; pattern route
- `POST /v1/analytics/shared-insights/:id/compare` — mutation or command; pattern route
- `POST /v1/analytics/shared-insights/:id/events` — mutation or command; pattern route
- `GET /v1/analytics/shared-insights/contract` — read
- `GET /v1/analytics/supplier-performance` — read
- `GET /v1/analytics/watch-oscilloscope` — read
- `POST /v1/analytics/watch-oscilloscope/false-positives` — mutation or command
- `POST /v1/analytics/watch-oscilloscope/previews` — mutation or command
- `POST /v1/analytics/watch-oscilloscope/toggles` — mutation or command
- `GET /v1/analytics/watches` — read; pattern route
- `POST /v1/analytics/watches` — mutation or command; pattern route
- `DELETE /v1/analytics/watches/:id` — mutation or command; pattern route
- `GET /v1/analytics/watches/:id` — read; pattern route
- `PUT /v1/analytics/watches/:id` — mutation or command; pattern route
- `GET /v1/analytics/working-capital` — read

### `v1/audit-events` (1)

- `GET /v1/audit-events` — read

### `v1/autonomy` (7)

- `GET /v1/autonomy/contract` — read
- `GET /v1/autonomy/programs` — read
- `POST /v1/autonomy/programs` — mutation or command
- `POST /v1/autonomy/programs/:id/stage` — mutation or command; pattern route
- `GET /v1/autonomy/replays` — read
- `POST /v1/autonomy/replays` — mutation or command
- `GET /v1/autonomy/stage-events` — read

### `v1/backups` (2)

- `GET /v1/backups` — read
- `POST /v1/backups` — mutation or command

### `v1/budget-spend-cockpit` (3)

- `GET /v1/budget-spend-cockpit` — read
- `POST /v1/budget-spend-cockpit/reallocations` — mutation or command
- `POST /v1/budget-spend-cockpit/reallocations/:id/commit` — mutation or command; pattern route

### `v1/business-outcome-stories` (1)

- `GET /v1/business-outcome-stories` — read

### `v1/business-scopes` (2)

- `GET /v1/business-scopes` — read
- `POST /v1/business-scopes` — mutation or command

### `v1/capabilities` (1)

- `GET /v1/capabilities` — read

### `v1/capital-allocation` (4)

- `GET /v1/capital-allocation/contract` — read
- `GET /v1/capital-allocation/scenarios` — read
- `POST /v1/capital-allocation/scenarios` — mutation or command
- `GET /v1/capital-allocation/scenarios/:id` — read; pattern route

### `v1/card-catalog` (4)

- `GET /v1/card-catalog/contract` — read
- `POST /v1/card-catalog/generate` — mutation or command
- `POST /v1/card-catalog/import` — mutation or command
- `GET /v1/card-catalog/status` — read

### `v1/card-groups` (1)

- `GET /v1/card-groups` — read

### `v1/card-inventory` (1)

- `GET /v1/card-inventory` — read

### `v1/card-offers` (1)

- `GET /v1/card-offers` — read

### `v1/card-parties` (1)

- `GET /v1/card-parties` — read

### `v1/card-products` (2)

- `GET /v1/card-products` — read
- `GET /v1/card-products/:id` — read; pattern route

### `v1/card-quarantine` (1)

- `GET /v1/card-quarantine` — read

### `v1/commercial` (2)

- `GET /v1/commercial/readiness` — read
- `POST /v1/commercial/readiness` — mutation or command

### `v1/commercial-proposal-packs` (4)

- `GET /v1/commercial-proposal-packs` — read
- `POST /v1/commercial-proposal-packs` — mutation or command
- `GET /v1/commercial-proposal-packs/:id` — read; pattern route
- `GET /v1/commercial-proposal-packs/contract` — read

### `v1/commercial-records` (5)

- `GET /v1/commercial-records` — read
- `POST /v1/commercial-records` — mutation or command
- `GET /v1/commercial-records/:id` — read; pattern route
- `POST /v1/commercial-records/:id/transition` — mutation or command; pattern route
- `GET /v1/commercial-records/contract` — read

### `v1/connectors` (4)

- `GET /v1/connectors/contracts` — read
- `POST /v1/connectors/run` — mutation or command
- `GET /v1/connectors/runs` — read
- `POST /v1/connectors/validate` — mutation or command

### `v1/council-decision-rooms` (3)

- `GET /v1/council-decision-rooms` — read
- `GET /v1/council-decision-rooms/:id` — read; pattern route
- `POST /v1/council-decision-rooms/:id/scenarios` — mutation or command; pattern route

### `v1/credential-refs` (2)

- `GET /v1/credential-refs` — read
- `POST /v1/credential-refs` — mutation or command

### `v1/decision-review-queue` (3)

- `GET /v1/decision-review-queue` — read
- `POST /v1/decision-review-queue` — mutation or command
- `POST /v1/decision-review-queue/actions` — mutation or command

### `v1/demo` (2)

- `GET /v1/demo/agent-native/golden-path` — read
- `POST /v1/demo/agent-native/seed` — mutation or command

### `v1/desktop` (2)

- `GET /v1/desktop/packages` — read
- `POST /v1/desktop/packages` — mutation or command

### `v1/digital-products` (1)

- `GET /v1/digital-products` — read

### `v1/docs` (1)

- `GET /v1/docs` — read

### `v1/earned-autonomy` (2)

- `GET /v1/earned-autonomy/evaluations` — read
- `POST /v1/earned-autonomy/evaluations` — mutation or command

### `v1/events` (2)

- `GET /v1/events` — read
- `POST /v1/events` — mutation or command

### `v1/evidence` (1)

- `GET /v1/evidence/explain` — read

### `v1/federation` (12)

- `GET /v1/federation/actions` — read
- `POST /v1/federation/actions` — mutation or command
- `GET /v1/federation/agreements` — read
- `POST /v1/federation/agreements` — mutation or command
- `POST /v1/federation/agreements/:id/revoke` — mutation or command; pattern route
- `GET /v1/federation/artifacts` — read
- `POST /v1/federation/artifacts` — mutation or command
- `GET /v1/federation/budgets` — read
- `POST /v1/federation/budgets` — mutation or command
- `GET /v1/federation/contract` — read
- `GET /v1/federation/tenants` — read
- `POST /v1/federation/tenants` — mutation or command

### `v1/fixtures` (2)

- `GET /v1/fixtures/demo-catalog-100` — read
- `POST /v1/fixtures/demo-catalog-100/import` — mutation or command

### `v1/forecasts` (19)

- `POST /v1/forecasts/actuals` — mutation or command
- `GET /v1/forecasts/assumption-sets` — read
- `POST /v1/forecasts/assumption-sets` — mutation or command
- `GET /v1/forecasts/dashboard` — read
- `GET /v1/forecasts/experiments` — read
- `POST /v1/forecasts/experiments/compare` — mutation or command
- `POST /v1/forecasts/experiments/run` — mutation or command
- `GET /v1/forecasts/model-comparisons` — read
- `POST /v1/forecasts/model-comparisons` — mutation or command
- `POST /v1/forecasts/overrides` — mutation or command
- `POST /v1/forecasts/overrides/revert` — mutation or command
- `POST /v1/forecasts/plan-of-record` — mutation or command
- `GET /v1/forecasts/purchase-orders` — read
- `POST /v1/forecasts/purchase-orders` — mutation or command
- `GET /v1/forecasts/quality` — read
- `GET /v1/forecasts/runs` — read
- `POST /v1/forecasts/runs` — mutation or command
- `POST /v1/forecasts/scenarios` — mutation or command
- `GET /v1/forecasts/subscriber-payload` — read

### `v1/hapa-card-placements` (2)

- `GET /v1/hapa-card-placements` — read
- `POST /v1/hapa-card-placements` — mutation or command

### `v1/hapa-cards` (2)

- `GET /v1/hapa-cards` — read
- `POST /v1/hapa-cards` — mutation or command

### `v1/hapa-decision-context` (1)

- `GET /v1/hapa-decision-context` — read

### `v1/hapa-decisions` (2)

- `POST /v1/hapa-decisions/run` — mutation or command
- `GET /v1/hapa-decisions/runs` — read

### `v1/hapa-processes` (3)

- `GET /v1/hapa-processes` — read
- `POST /v1/hapa-processes` — mutation or command
- `POST /v1/hapa-processes/run-due` — mutation or command

### `v1/identifiers` (1)

- `GET /v1/identifiers/resolve` — read

### `v1/identities` (1)

- `GET /v1/identities` — read

### `v1/identity-sessions` (3)

- `GET /v1/identity-sessions` — read
- `POST /v1/identity-sessions` — mutation or command
- `POST /v1/identity-sessions/rotate` — mutation or command

### `v1/import-batches` (2)

- `GET /v1/import-batches` — read
- `POST /v1/import-batches` — mutation or command

### `v1/import-mappings` (3)

- `GET /v1/import-mappings` — read
- `POST /v1/import-mappings` — mutation or command
- `POST /v1/import-mappings/preview` — mutation or command

### `v1/import-review` (3)

- `POST /v1/import-review` — mutation or command
- `POST /v1/import-review/commit` — mutation or command
- `GET /v1/import-review/rows` — read

### `v1/inventory` (5)

- `GET /v1/inventory/ledger` — read
- `POST /v1/inventory/ledger` — mutation or command
- `GET /v1/inventory/positions` — read
- `GET /v1/inventory/reconciliations` — read
- `POST /v1/inventory/reconciliations` — mutation or command

### `v1/inventory-purchase-plans` (4)

- `GET /v1/inventory-purchase-plans` — read
- `POST /v1/inventory-purchase-plans` — mutation or command
- `GET /v1/inventory-purchase-plans/:id` — read; pattern route
- `GET /v1/inventory-purchase-plans/contract` — read

### `v1/items` (2)

- `GET /v1/items` — read
- `GET /v1/items/*` — read; prefix route

### `v1/kanban-board` (1)

- `GET /v1/kanban-board` — read

### `v1/lifecycle` (2)

- `GET /v1/lifecycle/events` — read
- `POST /v1/lifecycle/events` — mutation or command

### `v1/lineage` (2)

- `GET /v1/lineage/exports` — read
- `POST /v1/lineage/exports` — mutation or command

### `v1/logistics-exceptions` (3)

- `GET /v1/logistics-exceptions` — read
- `POST /v1/logistics-exceptions` — mutation or command
- `GET /v1/logistics-exceptions/:id` — read; pattern route

### `v1/lovable-workspaces` (1)

- `GET /v1/lovable-workspaces/contract` — read

### `v1/market` (6)

- `POST /v1/market/amazon-listing/retrieve` — mutation or command
- `GET /v1/market/listing` — read
- `GET /v1/market/listings` — read
- `GET /v1/market/prices` — read
- `GET /v1/market/provider-runs` — read
- `POST /v1/market/retrieve` — mutation or command

### `v1/market-briefings` (1)

- `GET /v1/market-briefings` — read

### `v1/market-facts` (2)

- `GET /v1/market-facts` — read
- `POST /v1/market-facts` — mutation or command

### `v1/market-intelligence` (1)

- `GET /v1/market-intelligence/contract` — read

### `v1/market-theses` (2)

- `GET /v1/market-theses` — read
- `POST /v1/market-theses` — mutation or command

### `v1/mdm` (3)

- `POST /v1/mdm/detect-duplicates` — mutation or command
- `GET /v1/mdm/duplicates` — read
- `POST /v1/mdm/merge` — mutation or command

### `v1/next-cycle` (3)

- `GET /v1/next-cycle/artifacts` — read
- `POST /v1/next-cycle/run` — mutation or command
- `GET /v1/next-cycle/test-runs` — read

### `v1/notification-policies` (1)

- `POST /v1/notification-policies` — mutation or command

### `v1/notifications` (1)

- `GET /v1/notifications/contract` — read

### `v1/onboarding` (4)

- `GET /v1/onboarding/plans` — read
- `POST /v1/onboarding/plans` — mutation or command
- `GET /v1/onboarding/plans/:id` — read; pattern route
- `POST /v1/onboarding/plans/:id/commit` — mutation or command; pattern route

### `v1/operator-shells` (9)

- `GET /v1/operator-shells` — read
- `POST /v1/operator-shells` — mutation or command
- `GET /v1/operator-shells/:id` — read; pattern route
- `POST /v1/operator-shells/:id/clone` — mutation or command; pattern route
- `GET /v1/operator-shells/:id/history` — read; pattern route
- `POST /v1/operator-shells/:id/lifecycle` — mutation or command; pattern route
- `GET /v1/operator-shells/:id/scope` — read; pattern route
- `GET /v1/operator-shells/contract` — read
- `GET /v1/operator-shells/lattice` — read

### `v1/ops` (1)

- `GET /v1/ops` — read

### `v1/organizations` (2)

- `GET /v1/organizations` — read
- `POST /v1/organizations` — mutation or command

### `v1/outcomes` (4)

- `GET /v1/outcomes` — read
- `POST /v1/outcomes` — mutation or command
- `GET /v1/outcomes/:id` — read; pattern route
- `GET /v1/outcomes/contract` — read

### `v1/overwind` (11)

- `GET /v1/overwind/cards` — read
- `GET /v1/overwind/cards/:id` — read; pattern route
- `GET /v1/overwind/cards/:id/comments` — read; pattern route
- `POST /v1/overwind/cards/:id/comments` — mutation or command; pattern route
- `GET /v1/overwind/cards/:id/convergence-portal` — read; pattern route
- `GET /v1/overwind/cards/:id/history` — read; pattern route
- `GET /v1/overwind/cards/:id/lineage` — read; pattern route
- `GET /v1/overwind/cards/:id/projection-status` — read; pattern route
- `POST /v1/overwind/subscriber/rebuild` — mutation or command
- `GET /v1/overwind/subscriber/status` — read
- `POST /v1/overwind/subscriber/sync` — mutation or command

### `v1/performance` (2)

- `GET /v1/performance/reports` — read
- `POST /v1/performance/reports` — mutation or command

### `v1/permissions` (1)

- `GET /v1/permissions` — read

### `v1/pilot` (4)

- `GET /v1/pilot/operations` — read
- `POST /v1/pilot/operations` — mutation or command
- `GET /v1/pilot/runbooks` — read
- `POST /v1/pilot/runbooks` — mutation or command

### `v1/platform` (2)

- `GET /v1/platform/hardening` — read
- `POST /v1/platform/hardening` — mutation or command

### `v1/pricing` (2)

- `GET /v1/pricing/scenarios` — read
- `POST /v1/pricing/scenarios` — mutation or command

### `v1/projection-checkpoints` (2)

- `GET /v1/projection-checkpoints` — read
- `POST /v1/projection-checkpoints` — mutation or command

### `v1/projections` (2)

- `GET /v1/projections` — read
- `POST /v1/projections/sync` — mutation or command

### `v1/publishing` (2)

- `GET /v1/publishing/runs` — read
- `POST /v1/publishing/runs` — mutation or command

### `v1/quality` (4)

- `POST /v1/quality/evaluate` — mutation or command
- `GET /v1/quality/rules` — read
- `POST /v1/quality/rules` — mutation or command
- `GET /v1/quality/work-orders` — read

### `v1/release-gates` (2)

- `GET /v1/release-gates/evaluations` — read
- `POST /v1/release-gates/evaluations` — mutation or command

### `v1/retail-adapters` (5)

- `GET /v1/retail-adapters/contract` — read
- `POST /v1/retail-adapters/install-reference` — mutation or command
- `GET /v1/retail-adapters/profiles` — read
- `POST /v1/retail-adapters/runs` — mutation or command
- `POST /v1/retail-adapters/runs/:id/reconcile-spend` — mutation or command; pattern route

### `v1/retention` (2)

- `GET /v1/retention/policies` — read
- `POST /v1/retention/policies` — mutation or command

### `v1/review` (4)

- `GET /v1/review/decision-records` — read
- `POST /v1/review/decision-records` — mutation or command
- `GET /v1/review/evidence-bundles` — read
- `POST /v1/review/evidence-bundles` — mutation or command

### `v1/roles` (1)

- `GET /v1/roles` — read

### `v1/scenario-sandbox` (3)

- `GET /v1/scenario-sandbox` — read
- `POST /v1/scenario-sandbox` — mutation or command
- `POST /v1/scenario-sandbox/:id/promote` — mutation or command; pattern route

### `v1/schema` (2)

- `GET /v1/schema/migrations` — read
- `POST /v1/schema/migrations` — mutation or command

### `v1/search` (1)

- `GET /v1/search` — read

### `v1/shell-forecast-backtests` (2)

- `GET /v1/shell-forecast-backtests` — read
- `POST /v1/shell-forecast-backtests` — mutation or command

### `v1/shell-forecasts` (5)

- `GET /v1/shell-forecasts` — read
- `POST /v1/shell-forecasts` — mutation or command
- `GET /v1/shell-forecasts/:id` — read; pattern route
- `POST /v1/shell-forecasts/aggregate` — mutation or command
- `GET /v1/shell-forecasts/contract` — read

### `v1/shell-marketplace` (7)

- `GET /v1/shell-marketplace/contract` — read
- `GET /v1/shell-marketplace/installs` — read
- `GET /v1/shell-marketplace/packages` — read
- `POST /v1/shell-marketplace/packages` — mutation or command
- `GET /v1/shell-marketplace/packages/:id/preview` — read; pattern route
- `GET /v1/shell-marketplace/packages/:id/validate` — read; pattern route
- `POST /v1/shell-marketplace/transitions` — mutation or command

### `v1/shell-opportunities` (1)

- `GET /v1/shell-opportunities` — read

### `v1/signal-deliveries` (1)

- `GET /v1/signal-deliveries` — read

### `v1/signal-observations` (2)

- `GET /v1/signal-observations` — read
- `POST /v1/signal-observations` — mutation or command

### `v1/signal-subscriptions` (2)

- `GET /v1/signal-subscriptions` — read
- `POST /v1/signal-subscriptions` — mutation or command

### `v1/signals` (3)

- `GET /v1/signals` — read
- `POST /v1/signals` — mutation or command
- `GET /v1/signals/contract` — read

### `v1/sourcing` (6)

- `GET /v1/sourcing/contract` — read
- `GET /v1/sourcing/events` — read
- `POST /v1/sourcing/events` — mutation or command
- `GET /v1/sourcing/events/:id` — read; pattern route
- `GET /v1/sourcing/templates` — read
- `POST /v1/sourcing/templates` — mutation or command

### `v1/storefront` (33)

- `POST /v1/storefront/cart` — mutation or command
- `GET /v1/storefront/catalog` — read
- `POST /v1/storefront/checkout` — mutation or command
- `POST /v1/storefront/compare` — mutation or command; pattern route
- `GET /v1/storefront/constellation/:id` — read; pattern route
- `GET /v1/storefront/contract` — read
- `GET /v1/storefront/decks` — read
- `POST /v1/storefront/decks/commands` — mutation or command
- `POST /v1/storefront/decks/compare` — mutation or command
- `GET /v1/storefront/events` — read
- `POST /v1/storefront/events` — mutation or command
- `GET /v1/storefront/listing-proposals` — read
- `POST /v1/storefront/listing-proposals` — mutation or command
- `POST /v1/storefront/listing-proposals/:id/withdraw` — mutation or command; pattern route
- `GET /v1/storefront/media-readiness` — read
- `GET /v1/storefront/media/:id` — read; pattern route
- `HEAD /v1/storefront/media/:id` — read; pattern route
- `GET /v1/storefront/merchandising-outcomes` — read
- `POST /v1/storefront/merchandising-outcomes/retention` — mutation or command
- `POST /v1/storefront/order-lifecycle-facts` — mutation or command
- `GET /v1/storefront/orders` — read
- `POST /v1/storefront/orders` — mutation or command
- `GET /v1/storefront/orders/:id` — read; pattern route
- `GET /v1/storefront/owned` — read
- `GET /v1/storefront/predictive-search` — read
- `GET /v1/storefront/products/:id` — read; pattern route
- `GET /v1/storefront/products/:id/media` — read; pattern route
- `POST /v1/storefront/products/hydrate` — mutation or command
- `GET /v1/storefront/quote` — read
- `GET /v1/storefront/recommendations` — read
- `GET /v1/storefront/session` — read
- `GET /v1/storefront/source-reveals` — read
- `POST /v1/storefront/wishlist` — mutation or command; pattern route

### `v1/summary` (1)

- `GET /v1/summary` — read

### `v1/telemetry` (4)

- `GET /v1/telemetry` — read
- `POST /v1/telemetry/ping` — mutation or command
- `GET /v1/telemetry/registrations` — read
- `POST /v1/telemetry/registrations` — mutation or command

### `v1/trust` (2)

- `GET /v1/trust/attestations` — read
- `POST /v1/trust/attestations` — mutation or command

### `v2/card-capabilities` (7)

- `GET /v2/card-capabilities` — read
- `GET /v2/card-capabilities/:id` — read; pattern route
- `POST /v2/card-capabilities/change` — mutation or command
- `POST /v2/card-capabilities/preview` — mutation or command
- `POST /v2/card-capabilities/provider-kill` — mutation or command
- `POST /v2/card-capabilities/provider-outage` — mutation or command
- `POST /v2/card-capabilities/rollback` — mutation or command

### `v2/card-capabilities-audit` (1)

- `GET /v2/card-capabilities-audit` — read

### `v2/card-compositions` (4)

- `POST /v2/card-compositions/command` — mutation or command
- `GET /v2/card-compositions/contract` — read
- `GET /v2/card-compositions/state` — read
- `POST /v2/card-compositions/validate` — mutation or command

### `v2/card-merchandising` (2)

- `GET /v2/card-merchandising` — read
- `POST /v2/card-merchandising/command` — mutation or command

### `v2/card-providers` (5)

- `POST /v2/card-providers/certify` — mutation or command
- `POST /v2/card-providers/observe` — mutation or command
- `POST /v2/card-providers/quarantine` — mutation or command
- `POST /v2/card-providers/release` — mutation or command
- `GET /v2/card-providers/status` — read

### `v2/card-query` (2)

- `GET /v2/card-query` — read
- `GET /v2/card-query/contract` — read

### `web` (1)

- `GET /web/*` — read; prefix route
