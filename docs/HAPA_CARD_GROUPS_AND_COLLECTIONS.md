# Hapa Card Groups and Collections

Contract: `hapa.card-product-group.v1`  
Schema: `docs/contracts/hapa.card-product-group.v1.schema.json`

Groups are many-to-many merchandising and discovery projections. A product keeps one stable identity while participating in any number of source families, categories, topics, Avatar teams, decks, bundles, or curated collections.

## Derived groups

The generator creates groups from source-backed taxonomy:

- one source-family group for Hapa Dev Proto and one for Hapa Avatar Builder;
- one group per normalized primary category;
- one group per normalized Dev Proto topic;
- one group per Avatar team.

Every membership includes its derivation reason and provenance. Raw source labels remain in product taxonomy, so rebuilding a vocabulary does not erase where membership came from.

## Seed collections

The first catalog also creates useful cross-source collections:

| Collection | Membership rule |
| --- | --- |
| Zero Media Inventory | Product pool has zero accepted media units. |
| Media Rich Cards | Product pool has at least ten accepted media units. |
| Motion Ready Cards | Product pool has at least one accepted video. |
| 3D Model Ready Cards | Product pool has at least one accepted 3D model. |

Collection membership is derived from the accepted media snapshot. It does not modify inventory or offer availability.

## Integrity rules

- A group has one stable ID and unique product memberships.
- A product may belong to many groups.
- Membership carries a reason and provenance.
- Source-derived groups regenerate deterministically from taxonomy and inventory.
- Curated decks and bundles use the same contract but carry `curated` provenance.
- Removing a group does not delete or re-key its products, SKUs, offers, media, or historical receipts.
- Group labels are display data; `group_id` is the reference key.
