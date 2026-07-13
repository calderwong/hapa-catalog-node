# Governed Metric Registry

HCAT-608 defines one immutable, versioned registry for business metric meaning. A metric is registered once under a stable `hapa://analytics/metric/...` identity and consumed by semantic queries, result cells, dashboards, reports, agents, and exports. Browser panels may format governed cells; they may not redefine or recompute a metric independently.

Every metric version declares its expression and aggregation; numerator and denominator even for identity-denominator measures; additivity across dimensions and time; entity and time grain; null, empty-set, zero, and zero-denominator behavior; unit and formatting; dimension compatibility; owner; sensitivity; certification evidence; lifecycle; truth, freshness, definition lineage, usage lineage, and semantic version.

## Immutable versions and audit

`GovernedMetricRegistry.register` validates and fingerprints the complete definition. Replaying identical bytes is idempotent. Reusing the same metric/version key with different content fails closed. Registration emits one deterministic audit event containing the metric/version, lifecycle, certification, actor, time, and payload digest. Draft, certified, deprecated, and superseded definitions remain queryable as immutable history; a superseded definition must name its successor.

## Metric Codex read model

The isolated domain exposes the backend read operations required by the Metric Codex:

- `search` searches IDs, names, descriptions, formulas, and question aliases, then filters domain, owner/team, lifecycle, sensitivity, and certification;
- `summary` supplies certification, lifecycle, ownership, and sensitivity readouts;
- `listVersions` and `compareVersions` provide ordered history and field-level changes;
- `compatibility` returns every requested dimension as compatible, incompatible, or filter-required, including an exact semantic reason and the governing entity/time grain;
- `auditLog` provides registration evidence and usage lineage remains attached to each version.

Compatibility never hides rejected dimensions. Unknown dimensions are returned as incompatible with a grain-specific reason, allowing a visual lattice to light only valid dimensions while keeping rejected choices explainable.

## Lifecycle authority boundary

`previewLifecycleTransition` is deliberately not an execution API. It requires an actor-bound `analytics.metric.lifecycle.preview` authorization decision, checks allowed transitions, certification evidence, and successor requirements, then returns a read-only proposal with `decision_effect: none`, `implicit_actions: 0`, `registry_mutations: 0`, and `external_writes: 0`. The registry has no lifecycle mutation method. Any future certification, deprecation, or supersession must cross the existing separately authorized action-contract boundary and register a new auditable version.

## Remaining rendered integration

The backend/domain contract intentionally does not edit the web application. Metric Codex rendering still needs an adapter from these read methods into the established analytics route, followed by the search/filter rail, certification/ownership readouts, card/table library, resident dossier, compatibility lattice, and version timeline. It must preserve Visual/Narrative/Table/JSON/Explain parity, privacy suppression, all operational states, keyboard and screen-reader behavior, responsive/zoom layouts, reduced motion/data, and the specified finite selection/diff/lifecycle-preview motion. Lifecycle controls must invoke only the preview contract until a separate authorized action path exists.

Reference artifacts:

- `docs/contracts/hapa.governed-metric.v1.schema.json`
- `docs/contracts/examples/hapa.governed-metric-registry.v1.example.json`
- `src/domains/metric-registry/schema.mjs`
- `src/domains/metric-registry/registry.mjs`
- `test/governed-metric-registry.test.mjs`
