# HCAT-649 Constraint Reactor — rendered re-audit

Date: 2026-07-11  
Surface: `web/constraint-reactor.html`  
Contract: `hapa.analytics-material-requirements.v1`

## Outcome

The Constraint Reactor gives humans and agents one reconciled view of finished-good demand, multilevel BOM requirements, component inventory, allocation, safety stock, receipts, planned supply, shortages, pegged orders, substitutions, constraint dates, recovery dates, and finished-good impact. Its tree, waterfall, calendar, benches, table twin, and resident dossier share exact component and result-cell identity.

## Visual and usability findings

- The desktop hierarchy establishes a fast path from the six shortage readouts into the BOM and gross-to-shortage waterfall, then completes the explanation through the illuminated consequence beam, calendar, alternatives, and evidence dossier.
- Selecting a component synchronizes requirement arithmetic, waterfall values, constraint/recovery narrative, evidence cells, and dossier. Covered components retain explicit zero-shortage states rather than disappearing.
- The selected Neon Foil shortage visually beams into PO-1, the NeonBlade finished good, and the qualified Jul 14 Holo Film recovery branch. Planned foil remains visibly late for the Jul 13 constraint.
- The 390px view converts the BOM, arithmetic waterfall, consequence beam, calendar, alternatives, and dossier into a coherent single-column audit narrative. Tablet and true 200% zoom retain all truth labels and actions without horizontal document overflow.
- Risk, eligible recovery, and ordinary supply use text/icon redundancy with color. Forced colors, reduced motion, keyboard traversal, visible focus, and five accessible representation twins are verified.

## Reconciliation and authority proof

- Multilevel quantity-per explosion produces the same three component requirements in the BOM, waterfall, calendar, table, JSON, and dossier.
- Net requirement adds safety and subtracts available inventory and scheduled receipts; shortage subtracts planned supply.
- BOM cycles, dangling references, invalid quantities/states, tenant/role denial, and unknown selection fail closed with typed errors.
- Planned-order staging and substitution review remain local proposals. Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-11/constraint-reactor/constraint-reactor-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-11/constraint-reactor/constraint-reactor-mobile.png`
- Domain tests: `test/analytics-material-requirements.test.mjs`
- Rendered smoke: `scripts/constraint-reactor-web-smoke.mjs`
