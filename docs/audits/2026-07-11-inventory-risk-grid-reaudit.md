# HCAT-642 Inventory Risk Grid Re-audit

Date: 2026-07-11

## Outcome

The Inventory Control Tower now preserves six exact stock states and a linked facility/SKU/location risk model. Available reconciles from on hand, reserved, held, and committed; in-transit supply remains separate. Days supply, service, stockout probability, lost-sales exposure, reorder quantity, inbound shipments, trends, facility rollups, heat cells, quadrant positions, freshness, owner, and stable evidence all resolve to the same exact record.

## Visual review refinements

The 1440px review confirmed immediate critical/watch/healthy differentiation, readable inbound topology, exact heat cells, ranked exposure, and a dense but navigable resident dossier. The review found and corrected selection drift: after Protocol W-02 was selected, the reconciliation strip and trend sentence still described the initial Avatar W-01 record. Both are now selection-reactive, as is the upstream/downstream trace label. The browser proof also corrected 200% zoom overflow by moving KPIs to two columns and containing the heatmap as an independent scroll lane at tablet width.

## Evidence

- Contract: `node --test test/analytics-inventory-control.test.mjs` — 4/4 passing.
- Rendered proof: `npm run inventory-risk:web-smoke` — 31 checks passing.
- Desktop: `docs/audits/assets/2026-07-11/inventory-risk-grid/inventory-risk-desktop.png`.
- Mobile: `docs/audits/assets/2026-07-11/inventory-risk-grid/inventory-risk-mobile.png`.
- Linked behavior: facility, heat cell, quadrant, risk queue, stock-state toggle, time brush, rank, refresh, inbound trace, exact dossier, trend, and reconciliation strip share selection.
- Resilience: stale West evidence, eight states, five twins, keyboard traversal, focus restoration, ARIA snapshot, forced colors, reduced motion, tablet, 390px, true 200% zoom, static parity, no overflow, and no console errors pass.
- Boundary: transfer and reorder remain proposals with execution authority none; operational/configuration/external writes 0.
