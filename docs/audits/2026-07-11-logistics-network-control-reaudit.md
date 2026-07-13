# HCAT-646 Logistics Network Control Re-audit

Date: 2026-07-11

## Outcome

The Living Supply Network exposes transfers, allocations, backorders, OTIF, perfect-order rate, order-cycle time, carrier delay, dock-to-stock, ETA variance, exceptions, and receipt reconciliation from exact shipment facts. Map/Sankey and the accessible edge list use identical node, edge, shipment, and stable-cell IDs. Lane quantities fail closed when allocations, backorders, or receipts do not reconcile.

## Visual review refinements

The full desktop proof confirms an immediately readable supplier-to-facility-to-store route, redundant delayed/delivered encoding, an exact edge list, promised-versus-actual route trace, receipt truth, and a resident dossier. The final pass extended the exception deck to the dossier evidence depth, removing an unframed bay. Browser verification also found and fixed two issues: the map label needed an explicit group role to enter the accessibility tree, and the horizontal route stepper required a vertical tablet mode at true 200% zoom.

## Evidence

- Contract: `node --test test/analytics-logistics-control.test.mjs` — 4/4 passing.
- Rendered proof: `npm run logistics:web-smoke` — 31 checks passing.
- Desktop: `docs/audits/assets/2026-07-11/logistics-network-control/logistics-network-desktop.png`.
- Mobile: `docs/audits/assets/2026-07-11/logistics-network-control/logistics-network-mobile.png`.
- Identity: 3 stable nodes, 2 stable edges, 3 shipments, and complete accessible-list parity; network-only facts 0 and accessible omissions 0.
- Interaction: map/list/variance/exception selection, node selection, carrier/status/facility filters, ETA brushing, receipt trace, and proposal actions pass.
- Resilience: eight states, five twins, keyboard/focus, ARIA group and table, forced colors, reduced motion, tablet, 390px, true 200% zoom, static parity, zero overflow, and no console errors pass.
- Boundary: reroute and expedite execution authority none; operational/configuration/external writes 0.
