# Analytics API v1

`hapa.analytics-api.v1` exposes one versioned surface for the analytics contract, certified metric and dimension metadata, semantic query planning, plan explanation, cancellation receipts, saved queries, dashboards, and watches.

Metadata, query, explain, cancellation, and configuration reads are tenant-scoped and return opaque cursor envelopes, provenance, authorization stamps, typed errors, zero operational writes, zero configuration writes, and zero external writes. A cancellation receipt is cooperative and non-persistent because the current planner finishes before fact execution begins.

Saved-query, dashboard, and watch POST/PUT/DELETE operations require `analytics:configure`, a reason, an idempotency key, and an expected ETag for updates. They write only `analytics_config_resources`, immutable history, and idempotency receipts in the local catalog database. They cannot mutate catalog, inventory, orders, forecasts, agent actions, source repositories, or external systems. Delete is an append-only archived version, not destructive removal.

## Authentication and context

All routes are under the authenticated `/v1/*` boundary. The API accepts the same credential-bound bearer or first-party same-origin HttpOnly session as the rest of `.hapaCatalog`. Perspective, business role, sphere, cohort, currency, scenario, truth, and freshness are query/presentation context; they never expand permission.

Core context and discovery:

- `GET /v1/analytics/contract`
- `GET /v1/analytics/context`
- `GET /v1/analytics/navigation`
- `GET /v1/analytics/metadata/metrics`
- `GET /v1/analytics/metadata/dimensions`
- `GET /v1/analytics/metrics` and `/metrics/lifecycle-preview`

## Query, question, and explanation

- `POST /v1/analytics/query` compiles bounded semantic intent against certified metrics/dimensions.
- `POST /v1/analytics/query-plan` exposes the cross-role deterministic planner projection.
- `POST /v1/analytics/questions/compile` refuses unsupported or ambiguous business concepts with alternatives.
- `POST /v1/analytics/questions/answer` requires stable result-cell evidence before producing an answer.
- `POST /v1/analytics/explain` returns normalized intent, authorization, grain, joins, parameters, bounds, lineage, and cost/limit explanation.
- `POST /v1/analytics/cancellations` emits a typed cooperative receipt; it does not invent a cancelled external query.

Arbitrary SQL, unbounded scans, implicit joins, silent grain changes, and unlabeled currency/time/truth blending are not accepted.

## Saved work and local configuration

Collections and item routes exist for `saved-queries`, `dashboards`, and `watches`:

- `GET|POST /v1/analytics/{kind}`
- `GET|PUT|DELETE /v1/analytics/{kind}/:id`

Configuration versions preserve tenant, actor, reason, idempotency, ETag, history, and archive state. A UI save is never an external delivery or operational action.

Local report families cover contract, schedules, runs, due work, execution, and schedule control. Shared insights preserve immutable events and comparison evidence. Snapshot packs, role workspaces, cross-role corpus, and card-analytics projection receipts remain typed local artifacts.

## Business and operational read models

The API includes governed projections for demand, agents, orders, inventory, merchandising, search/discovery, marketing, catalog/digital shelf, seasonality, scenarios, replenishment, working capital, suppliers, action/outcome learning, missions, watches, attention, executive decisions, and Data Health. The exact current method/route inventory is generated in [API_REFERENCE.md](API_REFERENCE.md); do not maintain a second hand-written count here.

## Result truth

Analytic result cells retain metric/version, value/unit, grain, dimensions, period/as-of, truth class, freshness, quality, confidence, completeness, lineage, authorization context, and stable cell id. Missing is not zero. Suppressed values and references are structurally omitted. Fixture, scenario, forecast, production, stale, mixed, and privacy-suppressed states remain distinct.

## CLI and UI parity

The `analytics` CLI family exposes the same contract, metadata, query, explanation, configuration, role-workspace, and verification spine as the browser. The UI organizes it as Control Tower, Query Studio, Metric Library, Watches, Reports, Data Health, and role-specific workspaces. See [CLI.md](CLI.md), [feature guide](HAPA_CATALOG_FEATURE_GUIDE.md), and [feature parity](FEATURE_PARITY.md).
