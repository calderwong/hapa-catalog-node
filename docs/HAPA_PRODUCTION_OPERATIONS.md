# Hapa Production Operations

HCAT-648 adds the typed manufacturing analytic spine for products, facilities, lines, shifts, production orders, operations, materials, receipts, and stable result cells. The contract reconciles planned, completed, good, scrap, and WIP quantities; available, run, downtime, changeover, and operation minutes; throughput, yield, schedule attainment, utilization, total cost, unit cost, completion risk, freshness, and evidence.

The Factory Pulse Spine renders context and production readouts, a capacity Gantt, risk-ranked order/operation queue, capacity-loss composition, exact product → facility → line → order → operation → material/evidence trace, pinned dossier, five representation twins, eight operational states, and evidence seals. Selecting an order updates the schedule, trace, materials, costs, risk, cells, and dossier as one identity-bound consequence.

Tenant and manufacturing-role policy fail closed. Invalid hierarchy, quantities, capacity, operation time, missing citations, and unknown selections produce typed errors. Reschedule and material review remain proposals with no execution authority. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-production-operations.test.mjs` and `npm run factory-pulse:web-smoke` for contract and rendered proof.
