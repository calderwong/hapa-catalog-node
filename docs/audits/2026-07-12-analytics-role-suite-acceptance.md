# HCAT-695 · Analytics foundation and complete role-suite acceptance

The acceptance matrix reconciles thirteen suites—Executive, Ecommerce, Distributor, Manufacturer, Reseller, Catalog, Planning, Agent, Watch, Report, Export, Privacy, and Data Health—to the shared certified metric, result-cell truth, temporal, semantic-query, authorization, and snapshot foundations.

Every row passes:

- certified fact and metric reconciliation;
- chart, table, narrative, and JSON parity;
- drill to stable evidence cells and cross-filter synchronization;
- keyboard/screen-reader/high-contrast/zoom/reduced-motion accessibility;
- tenant, role, field, privacy, and action permission boundaries;
- stale, offline, partial, and error recovery behavior;
- reproducible snapshot or immutable version evidence;
- zero business or external writes from analysis.

Rendered rechecks cover the cross-role lens, local report/snapshot flow, deterministic Watch surface, and Data Health lineage. The shared HCAT-670 gate supplies current privacy, query-injection, accessibility, resilience, large-data, and performance evidence.

Machine evidence: `docs/audits/2026-07-12-analytics-role-suite-acceptance.json`.
