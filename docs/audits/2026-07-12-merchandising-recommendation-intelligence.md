# Merchandising and Recommendation Intelligence — HCAT-637

## Outcome

`.hapaCatalog` now reconciles merchandising and recommendation events into governed placement, collection, affinity-pair, bundle, and experiment-variant intelligence. Impressions, clicks, media engagement, add-to-cart, conversion, attach rate, attributable value, proven incremental outcome, deterministic recommendation reason, eligibility truth, and stock constraints share exact event identities.

## Analytic boundary

- Contract: `hapa.analytics.merchandising-recommendation-intelligence.v1`
- Placement and collection scorecards retain event IDs, strategy/version, and truth classes.
- Source–candidate pairs retain reason ID/text, deterministic strategy/version, eligibility state/truth, stock availability, and the exact gate that blocks a recommendation.
- Variant comparisons preserve experiment identity and do not merge unassigned traffic.
- Attributable outcome remains descriptive. Incremental value is exposed only when the event includes experiment, variant, holdout, and methodology evidence. An unproven incremental claim fails closed while attributable value remains visible.
- The surface performs no merchandising, experiment, stock, commerce, recommendation, or external mutation.

## Product surface

- API: `GET /v1/analytics/merchandising-recommendation-intelligence`
- UI: `/web/merchandising-flight-deck.html`
- Selecting a product pair lights its recommendation beam and pins the exact reason, strategy/version, eligibility truth, stock, funnel, attributable value, and incremental boundary.
- A blocked candidate remains visible but its beam stops at a labeled stock or eligibility gate.
- Operators can compare placements and variants, toggle attributable versus incremental reading, and show/hide the stock overlay without changing facts.

## Verification

- Contract tests cover all funnel stages, conversion and attach rate, placement/collection/variant aggregation, affinity pairs, bundles, deterministic reasons, eligibility truth, explicit stock blocking, proven incrementality, and fail-closed unproven claims.
- Rendered smoke passes source–candidate selection, stopped stock gate, attribution toggle, five equivalent representations, eight operational states, desktop, tablet, 390 px, 200% zoom, keyboard, screen-reader structure, high contrast, reduced motion, zero overflow, zero console errors, and zero external writes.
- Static evidence: `docs/audits/assets/2026-07-12/merchandising-flight-deck/`.
