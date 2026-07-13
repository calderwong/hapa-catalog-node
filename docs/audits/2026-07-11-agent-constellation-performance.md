# Agent Constellation Performance — HCAT-657

## Outcome

`.hapaCatalog` now provides a semantic agent-performance projection and a rendered “constellation, not leaderboard” surface. Named agents remain anchored to their spheres, scopes, evidence truth, workload, calibration, proposal/decision/execution/rollback/outcome trail, cost, realized value, ROI, and cycle time.

## Truth and attribution boundary

- Fixture-only, mixed/missing, peerless, and evidence-incomparable agents refuse rank with a readable reason.
- Comparable cohorts require the same sphere and equivalent production-evidence class. The system creates no global leaderboard and persists no ranking.
- Outcome attribution remains descriptive and bounded. Recorded attribution methods and caveats travel with the outcome; the projection makes no causal claim.
- The analytic endpoint is read-only: no source record mutation, persisted ranking, business action, or external write.

## Product surface

- API: `GET /v1/analytics/agent-constellation-performance`
- UI: `/web/agent-constellation-performance.html`
- Filters: sphere and evidence class
- Resident consequence: selecting an agent reveals its dossier and full supported evidence path while out-of-cohort agents dim.
- Alternatives: exact visual, narrative, table, JSON, and explain representations.
- States: loading, empty, partial, stale, offline, error, mixed truth, and privacy.

## Verification

- Semantic tests cover eligible production peers, fixture refusal, workload, calibration, ROI, rollback, complete evidence path, bounded attribution, and zero writes.
- Rendered smoke covers desktop, tablet, 390 px, 200% zoom, keyboard focus, screen-reader structure, high contrast, reduced motion, five representations, eight operational states, resident selection, and zero console errors.
- Static evidence: `docs/audits/assets/2026-07-11/agent-constellation-performance/`.

## Acceptance disposition

HCAT-657 is satisfied locally with deterministic fixture evidence for the rendered proof and an explicit refusal to rank that fixture evidence. Production-equivalent cohort behavior is independently exercised by the semantic contract test.
