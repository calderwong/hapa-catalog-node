# HCAT-670 · Analytics cross-cutting acceptance gates

The deterministic gate runner verifies the shared analytics surface rather than adding another isolated interface.

- Accessibility: equivalent storefront operations, keyboard operation, screen-reader alternatives, forced colors, color-plus-text redundancy, 200% zoom, and reduced motion are exercised in rendered Chromium.
- Resilience: stale, offline, partial, error, last-known-good, and recovery paths remain explicit in the Trust Observatory acceptance proof.
- Privacy and security: tenant isolation, configure/read authorization, minimum-cohort suppression, raw identity refusal, semantic-query field/operator allowlists, and query-injection refusal run as fail-closed tests.
- Large data: several-thousand identity pagination, last-record visibility, focusable/DOM/media/graph bounds, and every timing/static-size budget run through the existing performance contract.
- Performance: deterministic local watch, attention, and data-health queries must remain below 250ms p95; a bounded 600-node lineage trace must remain below 1s p95.

Machine evidence: `docs/audits/2026-07-12-analytics-cross-cutting-gates.json`.
