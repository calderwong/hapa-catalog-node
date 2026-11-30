# Card Operational Read Models

Contract: `hapa.card-operational-read-model.v1`  
Implementation: `src/domains/card-operational-read-models.mjs`

The Card event stream materializes eight distinct local operational read models: browse, dossier, typed lineage, recommendation similarity, compatibility, composition, merchandising, and owned. Each model exposes its IDs, count, provider/index/strategy versions, watermark, provider cursor, event lag, freshness state, last-known-good checksum, and recovery error. Similarity recommendations never enter typed lineage.

Rebuild is deterministic under shuffled and duplicated input. Every result compares the model's actual IDs/count against the IDs/count implied by the source state and reports missing, unexpected, and total variance. Domain events append versioned cache invalidations for only their dependent projections. Rebuild history records the checkpoint range, event count, variance, truth class, and zero external writes.

A failed rebuild marks models degraded while continuing to serve the last-known-good records. The next successful replay clears the error and freshness state. The companion Projection Observatory renders the same event-head → model → reconciliation → dependency → replay → inspector path with explicit typed-lineage and recommendation lanes.
