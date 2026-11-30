# `.hapaCatalog` Overwind Card Origin

`.hapaCatalog` is a first-class Universal Hapa Card origin. Its 2,021 commerce products and 11 live governance Cards are qualified into collision-safe IDs under `hapa-catalog-node`, journaled as immutable `hapa.card.event.v1` events, and staged in a durable SQLite/WAL outbox before transport.

The commerce Card envelope preserves the source product, both offers, party assignments, rights, inventory-pool state, media-inventory digest/count, group relationships, and generated source-snapshot fingerprints. Governance Cards preserve their complete native row. Reconciliation appends `card.created`, `card.revised`, or `card.tombstoned`; it never rewrites earlier events, revision facets, relationship observations, or source snapshots.

## Truth and acknowledgement

The normal commerce import now uses append-preserving upserts rather than deleting and rebuilding the commerce projection. Before a non-dry-run import, it stages the authoritative corpus in the Overwind origin journal. Staged or exported does **not** mean replicated.

`health.replicated` becomes true only when every origin sequence has an Overwind response that includes all of:

- `durable: true`
- `outcome: accepted` or `idempotent_duplicate`
- a positive `overwind_watermark` or `ledger_position` cursor

Offline, partial, cursor-free, or rejected responses remain pending with their error and attempt count. A restart reopens the same WAL-backed outbox and resumes from the first pending sequence.

## Operations

Stage/reconcile without transport:

```bash
npm run cards:overwind:sync
```

Reconcile and drain to the loopback Overwind service:

```bash
HAPA_OVERWIND_TOKEN="..." npm run cards:overwind:sync -- --upload
```

Runtime state defaults to:

```text
~/Library/Application Support/HapaCatalog/data/overwind-card-origin.sqlite3
```

The source Catalog database and generated corpus remain authoritative for authoring. Overwind's immutable Postgres ledger is the acknowledged subscriber source of truth; Redis and Elasticsearch are efficient, rebuildable serving projections.

## Reconciliation contract

A healthy full run reports 2,032 heads: 2,021 `catalog_commerce_product` Cards and 11 `catalog_governance_*` Cards. Missing or malformed identities are quarantined explicitly. A commerce product and governance Card with the same native text ID cannot collide because their local identities are qualified as `commerce-product/<id>` and `governance-card/<id>` before reversible global-ID encoding.

Repeat runs with identical source digests append no events. Changed Cards append revisions. Cards absent from the new authoritative set append tombstones while all earlier facets, relationships, snapshots, event digests, and acknowledgements remain queryable.
