# Hapa Versioned Analytics Object Contracts

Contract: `hapa.analytics-object.v1`  
Schema: `docs/contracts/hapa.analytics-object.v1.schema.json`

One closed envelope governs ten interoperable analytic objects: metric definition, dimension, semantic query, result cell, visualization specification, insight, dashboard layout, annotation, watch rule, and report snapshot. `kind` and `payload.payload_kind` bind the envelope to the matching payload schema.

Every object carries a stable `hapa://analytics/...` ID and semantic version plus explicit truth/evidence/assumptions, observed time/watermark/staleness, source and upstream-object lineage, strategy/version/digest, and authorization context. Authorization is a read decision with actor, business role, scopes, policy version, and privacy class; possession of a contract never grants action authority.

The cross-contract fixture proves a resolvable chain from dimension and certified metric through semantic query, result cell, visual/table/narrative twins, insight, dashboard, annotation, local-only watch rule, and zero-send report snapshot. It is labeled fixture reference and performs no external delivery or mutation.
