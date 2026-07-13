# Hapa Typed Card Relationship Graph

Contract: `hapa.card-relationship.v1`  
Implementation: `src/domains/hapa-card-relationship-graph.mjs`

The graph accepts only the governed relationship vocabulary: parent/child, derivation, variation, forging, asset/media branch, membership/containment, equip/compatibility, appearance and Avatar/Scene/Song links, source, and projection. Every edge carries provider record/version, truth status, observed time, confidence, authority, resolution state, and an invariant that it is neither recommendation-only nor a source mutation.

Provider adapters normalize into one deterministic graph. Missing sources and targets, acyclic-lineage cycles, incompatible edges, and quarantined/unresolved states remain in the anomaly report. Recommendation similarity and title-based edition candidates live in a separate collection with `lineage_effect: none`; they cannot fabricate parentage or identity.

The current source-backed projection includes all 176 Item/Tarot projection edges, Hell Week Wiki/live media and 207 set memberships, the Scene/World graph, Avatar/Item assets, explicit unresolved parents, and 34 recommendation-only edition candidates. Rebuilding identical inputs produces an identical graph digest and performs no upstream writes.
