# Question Forge · HCAT-616 Neoblade re-audit

Date: 2026-07-11

## Outcome

PASS. The grounded compiler and Question Forge satisfy the Hapa Neoblade conversation archetype without weakening analytics truth boundaries.

## Contract and behavior

- Certified metrics and compatible dimensions are allowlisted from the governed registry.
- Filters, period, comparison, source scope, and answer class are visible before execution.
- Ambiguity produces certified clarification choices; unsupported concepts produce a refusal and alternatives. Neither path creates a plan.
- Retrieval, calculation, forecast, anomaly, and causal-hypothesis boundaries are explicit. Causal wording cannot become a causal claim.
- A grounded answer requires stable result-cell citations and retains the plan fingerprint.
- Core, HTTP, CLI, and agent surfaces share the same compiler and plan. Compilation is read-only with zero business, configuration, or external writes.

## Visual and interaction audit

- PASS: violet human question resolves into sentence-ordered cyan, violet, gold, blue, and green semantic tokens.
- PASS: history rail, composer, alignment, clarification/refusal lane, result card, resident plan/evidence sidecar, and sealed result twins form a coherent Glance → Work → Evidence hierarchy.
- PASS: aligned phrases are keyboard focusable and expose their governed meaning without relying on hover.
- PASS: Visual, Narrative, Table, JSON, and Explain faces retain one stable seal and cited cells.
- PASS: loading, empty, partial, stale, offline, error, mixed-truth, and privacy contracts are inspectable in the state drawer.
- PASS: desktop, tablet, 390px, high contrast, and reduced-motion browser checks have no horizontal overflow or console errors.

## Evidence

- Compiler: `src/domains/analytics/natural-language-query.mjs`
- Contract tests: `test/analytics-grounded-question.test.mjs`
- Surface parity: `test/analytics-question-parity.test.mjs`
- Live view: `web/question-forge.html`
- Static view: `docs/question-forge.html`
- Browser gate: `scripts/question-forge-web-smoke.mjs` — 18 checks
- Desktop proof: `docs/audits/assets/2026-07-11/question-forge/question-forge-desktop.png`
- Mobile proof: `docs/audits/assets/2026-07-11/question-forge/question-forge-mobile.png`

Operational writes: 0. External writes: 0.
