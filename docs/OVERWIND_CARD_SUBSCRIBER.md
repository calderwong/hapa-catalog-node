# Overwind Card subscriber

`.hapaCatalog` treats Overwind as the subscriber source of truth for Hapa Card identity, current revision, search order, comments, history, and lineage. Catalog SQLite remains the record owner for commerce projections such as products, SKUs, offers, media pools, rights, parties, and source snapshots.

## Normal read flow

`GET /v1/card-products` sends Card text search, stable sorting, pagination, source, type, and active-state selection to Overwind. Overwind serves current search candidates from Elasticsearch at a fixed ledger watermark. `.hapaCatalog` then hydrates only the selected product IDs from its commerce tables. A normal 25-result page therefore joins 25 local commerce projections rather than loading all 2,021 products into application memory.

`GET /v1/card-products/{product_id}` resolves the canonical Card through the subscriber projection, reads its complete envelope and revision from Overwind's Redis/Postgres point-read plane, and attaches the local commerce projection.

Catalog-only filters such as offer type, stock state, media type, rights party, price, or authored group remain local because they are commerce facts rather than canonical Card-index fields. Responses name this candidate backend explicitly.

## Projection and history safety

The additive `overwind_card_projection_heads`, `overwind_card_projection_revisions`, `overwind_card_projection_events`, and `overwind_card_projection_state` tables are subscriber materializations. Snapshot rebuilds upsert heads and preserve every exact observed revision with `INSERT OR IGNORE`; they never delete revision/event history, source snapshots, product revisions, offers, media pools, tombstones, orders, receipts, or entitlements. Delta events are inserted with `INSERT OR IGNORE`, and tombstones change projection state without deleting commerce history.

The same subscriber also consumes acknowledged `stargate_context` Cards originating from `hapa-avatar-builder`; it never reads Avatar Builder storage or manually imports another Card head. Stargate projection is fail-closed and source-only. It requires `hapa.stargate-context-card.v1` plus `requires-fresh-gate-pass`, and quarantines secret-bearing keys, a full private Gate address, or local paths. Commerce stays independent: no offer or sellability is inferred.

An `expected_revision` lookup resolves that exact archived projection. If the source head advances, the response keeps the requested pin stable and separately reports `source_head_revision` plus `newer_revision_available`. The Convergence Portal's Builder handoff contains only the global Card ID, positive pinned revision, source node, and an allowlisted disconnected-restore or Pass-request intent; it never carries a Pass or Join authority.

If Overwind is unavailable, the API returns an explicit `local-stale` / `bounded_stale_local_fallback` response from the last acknowledged projection. The fallback is bounded, reversible, and never presented as current Overwind truth.

## Surfaces

- `GET /v1/overwind/cards` — canonical Card search/sort with watermarks.
- `GET /v1/overwind/cards/{card_id}` — current complete Card envelope.
- `GET /v1/overwind/cards/{card_id}/history` — append-only revision history.
- `GET|POST /v1/overwind/cards/{card_id}/comments` — temporal comments and append feedback.
- `GET /v1/overwind/cards/{card_id}/lineage` — parent, child, ancestor, and relationship view.
- `GET /v1/overwind/cards/{card_id}/projection-status?expected_revision=N` — exact indexed revision, event/digest, ledger position, cursor, freshness, quarantine, and one-head boundary.
- `GET /v1/overwind/cards/{card_id}/convergence-portal?expected_revision=N` — finite source-only Stargate living dossier with ordered Formation, Scene/commitment fingerprints, append-only provider states, safe actions, and a non-canonical local Result Card.
- `GET /v1/overwind/subscriber/status` — cursor, counts, digest, and preserved commerce counts.
- `POST /v1/overwind/subscriber/rebuild` and `/sync` — authenticated operator controls.

The subscriber authenticates with the shared Overwind node token, registers as `hapa-catalog-node`, and acknowledges snapshot/delta checkpoints only after local projection commits.

CLI parity is `hapa-catalog overwind status --card-id <global-id> --expected-revision <n>`, `hapa-catalog overwind convergence-portal --card-id <global-id> --expected-revision <n>`, and `hapa-catalog overwind sync`.
