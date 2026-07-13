# Hapa Card Media Inventory Contract

Contract: `hapa.card-media-inventory.v1`  
Schema: `docs/contracts/hapa.card-media-inventory.v1.schema.json`

The Hapa Card catalog uses Media as its inventory unit. One assignable source Media record contributes one unit to the inventory pool of its owning Card product. Inventory is typed so an operator can distinguish images, videos, 3D models, audio, documents, and other future media.

## Product pools and offer availability

Each product owns exactly one deterministic media pool:

```text
media-pool:<product_id>
```

The pool stores six nonnegative buckets and a `total_units` value. Runtime validation requires:

```text
total_units = image + video + model + audio + document + other
```

Every offer references this same pool. Offers may cache the last observed count for display, but they never own or copy inventory. Adding offers therefore cannot increase inventory.

## Source authority

For Hapa Dev Proto, the Wiki Media Markdown projection is authoritative. A record is assignable only when `parent_card_id` resolves to a canonical Dev Proto Card `card_id`.

For Hapa Avatar Builder, each Avatar Card's direct `assets` array is authoritative. `data/media-library.json` is an enrichment index and is non-additive because it may describe the same direct assets. A matching library record can add dimensions, duration, thumbnail, source-fingerprint, and relationship evidence to a media unit through `enrichment_refs`.

## Typed mapping

Source values map to the controlled types `image`, `video`, `model`, `audio`, `document`, and `other`. MIME type is supporting evidence, not identity. An unknown source type is preserved in attributes and quarantined or mapped to `other` according to the source adapter's explicit rule; it is never dropped.

## Identity and deduplication

A media unit ID is source-family-qualified. Its `assignment_key` is product-specific and prefers, in order:

1. stable source asset/media ID;
2. canonical content fingerprint;
3. canonical URI;
4. normalized source path.

Within one product, two records with the same proven assignment key are one unit plus a duplicate quarantine record. Across different products, the same underlying file may be assigned once to each product because inventory describes the product-media assignment, not global file ownership.

## Quarantine

Invalid or unresolved media remains observable in a quarantine record containing source ID, source path, media type, reason code, explanation, remediation, and status. The accepted inventory pool excludes open quarantined records.

The verified initial source snapshot expects:

| Type | Accepted units |
| --- | ---: |
| Image | 4,506 |
| Video | 3,408 |
| Model | 1 |
| Audio | 0 |
| Document | 0 |
| Other | 0 |
| Total | **7,915** |

Two Dev Proto records remain open quarantine evidence: one image whose missing parent is `smoke-queue-card-1`, and one video whose missing parent is `1`.

## Reconciliation invariants

- Every accepted media unit resolves one product and one product pool.
- Every pool resolves one product and one SKU.
- Pool bucket counts equal counts of accepted units by media type.
- Pool total equals the sum of buckets.
- Portfolio total equals the sum of all product-pool totals.
- Offer count has no effect on any inventory total.
- A zero-unit pool is valid and drives `out_of_stock` offer availability.
- Source drift produces a new report and never silently adjusts the accepted snapshot.
