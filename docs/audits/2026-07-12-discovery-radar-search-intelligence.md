# HCAT-638 — Discovery Radar Search Intelligence

Status: verified local implementation  
Contract: `hapa.analytics.search-discovery.v1`  
Authority: read-only analytics plus attributed draft proposals; catalog/taxonomy/merchandising/external mutations 0

## Outcome

Discovery Radar reconciles submitted queries, zero results, reformulations, suggestion impressions/clicks, result clicks, conversions, filter use, session paths, affected products, taxonomy gaps, and unmet demand. Deterministic lexical clusters make dark zones visible without inventing semantic relationships.

The reference proof reconciles five searches, five unique phrases, two zero results (40%), two reformulations, 50% suggestion CTR, 40% result CTR, 20% conversion, one filter use, and four unmet-demand phrases across three sessions.

## Experience

The rendered view includes search KPI coverage, a demand skyline, persistent red dark-zone clusters, a left-to-right query → zero-result → reformulation → query → suggestion trail, an unmet-demand matrix, and a resident query/taxonomy dossier. Selecting `scene cast healer` exposes the `healer item` reformulation and `scene_role:healer` gap together. Drafting a repair creates an attributed local proposal with `execution_authority: none`; no catalog or taxonomy change is executed.

Visual, Narrative, Table, JSON, and Explain twins share the same query/path identities. Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states are explicit. Private query text fails before entering analytics.

## Verification

- Domain tests: 4/4 pass.
- Rendered gate: 17/17 checks pass.
- Full repository regression: 612/612 pass.
- Rendered proof covers 1440px, tablet, 390px, true 200% zoom, keyboard query movement, ARIA snapshot, forced colors, reduced motion/data, zero overflow, zero console errors, and zero external requests.
- Desktop proof visually inspected with the selected dark-zone trail, taxonomy dossier, and safely staged proposal visible together.
- Static read-only twin: `docs/discovery-radar.html`.

Evidence: `src/domains/analytics/search-discovery.mjs`, `test/analytics-search-discovery.test.mjs`, `web/discovery-radar.html`, `scripts/discovery-radar-web-smoke.mjs`, and `docs/audits/assets/2026-07-12/discovery-radar/`.
