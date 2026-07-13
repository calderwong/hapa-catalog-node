# Allowlisted semantic query planner

`hapa.semantic-query-plan.v1` compiles governed analytic questions into bounded, read-only SQLite fact scans. It accepts only registered certified metric IDs, declared dimensions, typed filters, supported grain/period/comparison/sort/limit fields, explicit scenario and truth scopes, and a tenant/sphere permission envelope.

The planner never accepts SQL. Generated statements reference only the closed `analytics_fact_*` view vocabulary, place every caller value in a parameter array, impose a row limit, and return a stable query fingerprint, five visible stages, permission stamp, and estimated cardinality/memory/latency bounds. Aggregation stays attached to the certified metric definition and occurs in the governed result assembler; the fact scan does not execute an untrusted metric expression.

Typed errors identify the exact field and safe alternatives. Tenant, sphere, scenario, certification, dimension compatibility, cardinality, and cancellation failures stop before execution. Planning has no business-write, permission-change, or external-write surface.
