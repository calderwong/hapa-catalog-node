# Hapa Material Requirements

HCAT-649 connects finished-good demand to multilevel BOM components, exact pegged orders, component inventory, allocations, safety stock, scheduled receipts, lead time, planned supply, substitutions, constraint dates, recovery dates, and finished-good consequences. Gross requirements explode by quantity-per. Net requirement adds safety stock and subtracts available inventory and scheduled receipts; shortage then subtracts planned supply.

The Constraint Reactor presents demand/date context, shortage readouts, expandable BOM tree, gross-to-shortage waterfall, pegged-demand calendar, finished-good consequence beam, substitution and planned-order benches, resident component dossier, five representation twins, eight operational states, and evidence seals. Tree, waterfall, calendar, table, and dossier share exact component and result-cell identity.

Tenant and material-planning role checks fail closed. Dangling BOM references, cycles, invalid quantities, states, and selections produce typed errors. Planned orders and substitution reviews remain non-mutating proposals with execution authority `none`. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-material-requirements.test.mjs` and `npm run constraint-reactor:web-smoke` for contract and rendered proof.
