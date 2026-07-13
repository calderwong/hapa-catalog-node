# Card Multiverse Semantic Projection — HCAT-692

## Outcome

`.hapaCatalog` now projects Storefront, composition, commerce, provider-health, and ownership events through one persistent, replayable semantic bridge into `hapa.analytics-fact-dimension-store.v1`. Live consumption and source-table backfill call the same normalization, sanitization, dedupe, fact, lineage, and checkpoint path.

## Projection contract

- Contract: `hapa.card-multiverse-semantic-projection.v1`
- Sources: Storefront events and order lines, composition audit, entitlements, provider data-health signals, and governed event envelopes.
- Every accepted event retains explicit family, type, stable event/dedupe key, strategy ID/version, source reference and safe identity, truth class, freshness, dimensions, and measures.
- Stable SHA-256-derived fact and result-cell IDs are persisted together with the certified metric reference and source-event lineage.
- Event-like records use the governed `commerce_event` grain; exact order lines use `commerce_order_line`.
- The shared query-cache record contains the exact fact IDs, cell IDs, result fingerprint, source lineage, checkpoint, and data-health state. It creates no parallel metric, query, privacy, or governance system.

## Replay and safety

- Exact retries, repeated impressions with the same dedupe key, idempotent order lines, entitlement replays, and repeated source projections return the existing fact/cell receipt and do not increment facts.
- A reused key with a different payload is quarantined under `idempotency_collision`; it is never summed.
- Private field names, private values, bearer material, local paths, and tokenized URLs are rejected before fact or cache materialization. Quarantine stores only safe finding codes/paths and a bounded summary.
- Checkpoints record source digest, watermark, last event, inserted/deduped/quarantined/failed counts, and exact receipt-to-fact reconciliation.
- Projected facts and receipts persist across restart; restored replay keeps the same fact and cell IDs with zero double-count variance.
- Source, commerce, provider, composition, ownership, and external systems remain unmodified. External writes are zero.

## Verification

- Semantic tests cover all five event families, live/replay equality, payload collisions, privacy quarantine, governed fact validation, stable IDs, source lineage, query cache, data health, source-table backfill, event-envelope retries, restart/restore, and exact reconciliation.
- API smoke verifies the public contract, authenticated live consumption, replay, receipts, run history, query cache, truth classes, data health, and zero external writes.
- Existing isolated fact-store tests remain green after enabling the same store implementation to run against the persistent Catalog database.
- A 5,000-event five-family scale run inserted 5,000 exact facts in 2,375.3 ms and replay-deduped all 5,000 in 304.7 ms, with 5,000 stable receipts, zero reconciliation variance, and zero external writes.

## Evidence

- `src/domains/card-analytics/projector.mjs`
- `src/domains/analytics-fact-store/store.mjs`
- `test/card-analytics-projector.test.mjs`
- `scripts/card-analytics-projection-api-smoke.mjs`
