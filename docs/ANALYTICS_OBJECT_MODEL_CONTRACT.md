# Analytics Object Model Contract

`hapa.analytics-object-model.v1` is the common wire envelope for metric definitions, dimensions, semantic queries, result cells, visualization specifications, insights, dashboard layouts, annotations, watch rules, and report snapshots.

Every object has a stable `hapa://analytics/` ID, positive version, explicit truth/completeness, freshness policy and timestamp, source/transform lineage, and an authorization context. Authorization context describes what the reader was allowed to observe; its `decision_effect` is always `none`. Analytics objects may inform, propose, assign, watch, annotate, or simulate, but never grant or execute authority.

The ten object types intentionally share one contract so browser, API, CLI, agents, static evidence, exports, and replay can exchange references without UI-only calculations or type-specific truth drift. Specific required fields remain conditional on `object_type` and are verified by `test/analytics-object-model.test.mjs`.
