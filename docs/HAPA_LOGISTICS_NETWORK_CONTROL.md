# Hapa Logistics Network Control

HCAT-646 provides a stable-ID distribution network for transfers, allocations, backorders, shipments, carriers, facilities, deliveries, receipts, and exceptions. OTIF, perfect-order rate, order-cycle time, carrier delay, dock-to-stock, ETA variance, and receipt reconciliation compile from exact shipment facts. Quantities fail closed when allocation, backorder, or receipt states do not reconcile.

The Living Supply Network orders network/time context, OTIF/perfect-order/cycle readouts, synchronized map/Sankey and accessible edge list, allocation-to-receipt timeline, carrier/dock variance, exception deck, resident lane dossier, identity seal, five twins, and evidence seal. Network and list representations expose the same stable node, edge, shipment, and cell IDs; there are no map-only facts. Selecting a node or edge cross-highlights every representation and preserves promised-versus-actual and receipt truth.

Carrier/status/facility filters and ETA brushing do not change identity. Reroute and expedite are proposals without execution authority. Eight operational states, keyboard and screen-reader operation, forced colors, reduced motion, tablet, mobile, true 200% zoom, static parity, and no console errors are required. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-logistics-control.test.mjs` and `npm run logistics:web-smoke` for contract and rendered proof.
