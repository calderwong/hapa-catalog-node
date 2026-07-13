# Analytics CLI and agent-tool parity

Contract: `hapa.analytics-parity-tools.v1`

The API, UI, CLI, and named-agent surfaces call the same analytics core. `list-metrics`, `describe`, `query`, `explain`, `save`, `export`, `dashboard`, and `watch` preserve stable IDs, cells, filters, semantic plans, truth, lineage, permission stamps, and typed errors.

Read and export operations create no operational, filesystem, or external writes. Save, dashboard, and watch are explicit local, versioned, idempotent configuration writes with receipts; they never become operational authority.
