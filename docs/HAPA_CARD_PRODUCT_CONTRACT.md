# Hapa Card Product and SKU Contract

Contract: `hapa.card-catalog-product.v1`  
Schema: `docs/contracts/hapa.card-catalog-product.v1.schema.json`

Each canonical Hapa Card source record becomes one product and one sellable SKU projection. Offers, commercial parties, prices, media units, inventory buckets, and groups refer to this identity but remain separate records.

## Deterministic identity

The generator derives IDs only from the source family and the source Card's stable ID:

| Record | Hapa Dev Proto | Hapa Avatar Builder |
| --- | --- | --- |
| Product ID | `hapa-card:dev-proto:<card_id>` | `hapa-card:avatar-builder:<avatar_id>` |
| SKU ID | `hapa-card-sku:dev-proto:<card_id>` | `hapa-card-sku:avatar-builder:<avatar_id>` |
| SKU code | `HCARD-DEV-<NORMALIZED_CARD_ID>` | `HCARD-AVATAR-<NORMALIZED_AVATAR_ID>` |

SKU-code normalization uppercases the source ID, replaces every non-alphanumeric run with one hyphen, and trims leading or trailing hyphens. The source-family prefix prevents cross-library collisions. Product and SKU IDs never depend on a Card title, category, price, inventory, or filesystem position, so those values may change without changing identity.

## Shared required fields

The product owns:

- canonical and source identity;
- display name and description;
- source family and normalized product class;
- lifecycle;
- rights-owner entity reference;
- normalized taxonomy plus lossless raw classifications;
- source-specific attributes.

The SKU owns:

- deterministic SKU identity and code;
- its product reference;
- fulfillment type and sale status;
- source retrieval identifiers;
- SKU-specific attributes.

The provenance envelope owns:

- source contract, source ID, and canonical source path;
- source timestamps and optional content fingerprint;
- source-specific lineage such as Hypercore keys, run IDs, or Avatar merge provenance;
- `source_backed` truth status;
- an invariant that generation does not mutate the source.

## Source-specific mapping

Dev Proto Cards map Markdown `card_id` to source identity, `title` to product name, `card_type` to raw classification, `topics` to taxonomy topics, the Lore and Why sections to description/attributes, and retrieval/run/Hypercore fields to provenance.

The canonical folder currently includes one deliberate deprecated alias document whose source contract is `card-pointer` and which has no `card_id`. It remains its own searchable catalog item with a deterministic `pointer-<normalized-file-stem>` source ID, a `hapa_dev_proto_card_pointer` provenance contract, and zero media inventory. It does not reuse the historical Card ID because that would collide with the actual source Card the pointer references.

Avatar Builder Cards map `id` to source identity, `primaryName` to product name, `summary` to description, aliases/tags/teams to taxonomy and attributes, and merge/activity/completeness records to provenance or source-specific attributes. Direct Card assets are not embedded in this record; the media-inventory contract references the product and SKU IDs.

## Compatibility boundary

The shared contract intentionally allows source-specific data only inside `attributes`, `taxonomy.raw`, and `provenance.lineage`. A new Card library can therefore add an adapter without changing the identity, offer, party, or inventory contracts. Breaking changes require a new contract version; additive source attributes do not.

The generalized multiverse read envelope is documented in [`HAPA_CARD_CATALOG_V2_CONTRACT.md`](HAPA_CARD_CATALOG_V2_CONTRACT.md). Its v1 compatibility projection preserves every current product ID, SKU ID, and SKU code; this v1 contract remains the commerce authority until the separately reviewed v2 migration is complete.
