# Hapa Card Catalog Source Census

Status: verified local-source census  
Observed: 2026-07-10  
Contract target: `hapa.card-catalog-source-census.v1`

This document freezes the source and truth boundary for the first source-backed Hapa Card commerce catalog in `.hapaCatalog`. The catalog uses real Hapa Dev Proto and Hapa Avatar Builder Card records as products and SKUs. Commercial prices and offers are deterministic fixtures until a separately authorized commercial source replaces them.

The later all-source census is documented in [Hapa Card Multiverse Source Census](HAPA_CARD_MULTIVERSE_SOURCE_CENSUS.md). It covers Avatar, Item, Inventory, Scene/World, Tarot, Song, media enrichment, Dev Proto wiki/run/media mirrors, and the live SQLite drift projection without automatically expanding commerce eligibility.

## Canonical sources

| Source family | Canonical source | Product/SKU records | Media authority |
| --- | --- | ---: | --- |
| Hapa Dev Proto | `$HAPA_WIKI_ROOT/Cards/Hapa Dev Proto Cards/Cards` | 1,947 Markdown Card records | `$HAPA_WIKI_ROOT/Cards/Hapa Dev Proto Cards/Media` |
| Hapa Avatar Builder | `$HAPA_AVATAR_BUILDER_ROOT/data/avatar-store.json` | 74 Avatar Cards | Each Avatar Card's direct `assets` array |

The Avatar Builder `data/media-library.json` is a secondary enrichment and relationship index. Its records may point to assets already embedded in Avatar Cards, so they do not add inventory units. They may enrich an existing unit with dimensions, duration, thumbnails, relationship evidence, and source fingerprints.

## Source fingerprints

The directory fingerprints hash the sorted per-file SHA-256 manifest. File fingerprints are direct SHA-256 values.

| Source | SHA-256 | Observed bytes |
| --- | --- | ---: |
| Dev Proto Cards tree | `9755201854eeb7bcdf1e1736224743ced82a52917f366c67d5de93580f2e57a0` | n/a |
| Dev Proto Media tree | `8b20185833c9e2ab2677bcb7b59923a48a15b0c7378e7425d3e206b5c15681ea` | n/a |
| Avatar Builder `avatar-store.json` | `7e57391f0742077293610400e6481b99de6f858ad04f857ab8b8e1de706d60d7` | 313,646,907 |
| Avatar Builder `media-library.json` | `6f81db2f70a900f46e50531dd2fd033879d50972f04b11b2de748b0f5dd53ebe` | 131,985,357 |

A fingerprint change is not automatically an error. It is a source-drift signal that requires the generator to emit a new census diff before accepting a replacement catalog snapshot.

## Product and SKU census

| Source family | Products | SKUs | Stable source identifier |
| --- | ---: | ---: | --- |
| Hapa Dev Proto | 1,947 | 1,947 | Markdown `card_id` |
| Hapa Avatar Builder | 74 | 74 | Avatar Card `id` |
| Total | **2,021** | **2,021** | Source-family-qualified ID |

Every source Card becomes one canonical product and one SKU. Product and SKU identifiers must be deterministic and source-family-qualified so the same short source ID in two libraries cannot collide.

## Media-derived inventory census

One assignable Media record equals one inventory unit for its owning product. Inventory is descriptive catalog availability, not a claim that a physical good or exclusive commercial license is in stock.

| Source family | Image | Video | Model | Accepted total |
| --- | ---: | ---: | ---: | ---: |
| Hapa Dev Proto | 1,763 | 0 | 0 | 1,763 |
| Hapa Avatar Builder direct assets | 2,743 | 3,408 | 1 | 6,152 |
| Total | **4,506** | **3,408** | **1** | **7,915** |

Reconciliation rules:

- A product's total inventory equals the sum of its typed media buckets.
- Offers reference a product inventory pool. Adding offers never multiplies inventory.
- Avatar Builder direct Card assets are authoritative. Media-library records enrich matching assets but are not additive.
- A repeated media assignment on different products remains one unit on each product because the assignment itself is product-specific.
- A repeated media record within one product is flagged for review and counted once only when its stable asset ID or canonical URI proves identity.
- Unknown future media types are retained as `other` until mapped; they are never discarded.

The accepted snapshot has 1,832 products with at least one inventory unit and 189 zero-stock products: 188 Dev Proto Cards and one Avatar Builder Card.

## Quarantined source media

Two Dev Proto media projections have no matching canonical Card and are excluded from product inventory while retained in the quarantine report.

| Media source ID | Type | Missing parent Card ID | Policy |
| --- | --- | --- | --- |
| `img-1779212961092-6xe8yvkuu` | image | `smoke-queue-card-1` | Retain as orphan evidence; do not invent a product or assign stock. |
| `loop-video-1779331847759` | video | `1` | Retain as orphan evidence; do not infer the similarly titled Card without a matching source ID. |

This explains why the Dev Proto media source contains 1,765 projections but only 1,763 accepted inventory units.

## Ownership and commercial-party truth

The seed entity is `The Hapa Protocol`. Generated products use it as the default rights owner. Generated offers independently assign the following four roles to entity IDs:

- Brand
- Manufacturer
- Distributor
- Seller

All four default to The Hapa Protocol in the seed catalog. The model must not encode those roles as one inseparable field: any offer may later assign a different entity to any role while leaving the other three unchanged. Product ownership, offer party assignment, and source authorship/provenance remain distinct concepts.

## Offer and price truth boundary

Every product receives at least two generated reference offers so multi-offer behavior is real in the shipped dataset. Prices are deterministic fixtures based on documented source-family and taxonomy rules. They must include currency and integer minor units and carry a `fixture_reference` truth label.

These prices are not live quotes, approved sale terms, valuations, appraisals, or evidence of a currently authorized marketplace. A future live seller feed must create a separately sourced offer or explicitly supersede a fixture offer; it must never silently relabel fixture data as commercial truth.

## Acceptance targets

- 2,021 source-backed products and 2,021 deterministic SKUs.
- At least 4,042 offers, or two offers per product.
- 7,915 accepted media-derived inventory units, reconciled by product and media type.
- Four independently replaceable party assignments per offer, defaulted to The Hapa Protocol.
- Two preserved orphan records in quarantine.
- Zero source-repository mutations during generation.
- Zero human-gate project blockers.
