# Metric unit, property, and reconciliation test gate

HCAT-667 proves semantic behavior rather than endpoint shape. The gate covers grain-safe joins, weighted-ratio recomputation, zero denominators, null rejection, explicit currency conversion, fiscal/timezone boundaries, as-of inventory, event versus item scope, period comparison, formula identities, and scenario isolation.

A published dashboard passes only when every cell reference exists, every tile pins the certified metric version and expression, one scenario remains isolated, and cell totals reconcile exactly to ledger/fact totals. Reconciliation is read-only and records zero dashboard, ledger, metric, or external writes.
