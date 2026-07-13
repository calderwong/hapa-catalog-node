# HCAT-650 Loss Prism — rendered re-audit

Date: 2026-07-12  
Surface: `web/loss-prism.html`  
Contract: `hapa.analytics-manufacturing-quality.v1`

## Outcome

The Loss Prism turns manufacturing quality into one formula-backed and provenance-linked operating view. Availability, Performance, Quality, OEE, first-pass yield, scrap, rework, defect reasons, downtime, acceptance, lots/batches, corrective actions, warranty, returns, and customer feedback retain exact run and evidence identities.

## Visual and usability findings

- The OEE prism separates the aggregate 76.9% result into 90.6% Availability, 87.9% Performance, and 96.5% Quality with visible formula inputs and an accessible narrative.
- The first visual pass exposed cross-selection drift: selecting Run 2 updated the dossier while the loss provenance beam retained Run 1's foil defect, lot, correction, and customer signals.
- Run selection now moves the highlighted Pareto loss, lot/batch, acceptance, corrective state, customer feedback, evidence cells, matrix selection, and dossier together. Browser proof locks Run 2 to Edge Nick, LOT-2, 435/440 acceptance, the closed die-edge action, and zero observed customer signals.
- The desktop hierarchy supports glance → analysis → evidence: quality readouts, OEE prism, yield/Pareto, provenance beam, lot matrix, and resident dossier. The 390px view reflows those layers into a complete audit narrative.
- Tablet, true 200% zoom, forced colors, reduced motion, keyboard traversal, visible focus, and five representation twins retain all labels and actions without document overflow.

## Formula, lineage, and authority proof

- Availability = run minutes ÷ planned minutes.
- Performance = ideal cycle minutes × total units ÷ run minutes.
- Quality = good units ÷ total units. OEE = Availability × Performance × Quality.
- Run time/downtime, good/scrap, first-pass/rework, acceptance, and lot acceptance totals reconcile before rendering.
- Cross-tenant rows, invalid formulas, dangling lots/actions/signals, and unknown selection fail closed with typed errors.
- Corrective action remains proposal-only. Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-12/loss-prism/loss-prism-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-12/loss-prism/loss-prism-mobile.png`
- Domain tests: `test/analytics-manufacturing-quality.test.mjs`
- Rendered smoke: `scripts/loss-prism-web-smoke.mjs`
