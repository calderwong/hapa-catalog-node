# Hapa Card Party and Ownership Contract

Contract: `hapa.card-commerce-parties.v1`  
Schema: `docs/contracts/hapa.card-commerce-parties.v1.schema.json`

The commerce model separates three concepts that are easy to collapse incorrectly:

1. An entity is a reusable identity such as The Hapa Protocol, another organization, a person, or a collective.
2. A product right states an entity's relationship to the underlying Card product, such as rights owner, licensor, creator attribution, or source custodian.
3. An offer party assignment states who performs a commercial role for one offer during an effective period, territory, and channel.

## Default seed entity

The seed catalog uses one entity:

```json
{
  "entity_id": "entity:the-hapa-protocol",
  "display_name": "The Hapa Protocol",
  "legal_name": null,
  "entity_kind": "protocol",
  "status": "active",
  "identifiers": { "slug": "the-hapa-protocol" },
  "contact_refs": [],
  "attributes": {},
  "provenance": {
    "truth_status": "operator_asserted",
    "source": "user-request-2026-07-10"
  }
}
```

Each generated Card product receives an active `rights_owner` record referring to this entity. Each generated offer receives exactly one active assignment for each required commercial role:

- `brand`
- `manufacturer`
- `distributor`
- `seller`

All four assignments initially refer to `entity:the-hapa-protocol`, but they are four records—not one copied owner field.

## Independent-role example

A later offer may use different entities without changing the product, SKU, rights owner, or other offers:

```json
[
  { "offer_id": "offer:example", "role": "brand", "entity_id": "entity:the-hapa-protocol" },
  { "offer_id": "offer:example", "role": "manufacturer", "entity_id": "entity:card-forge" },
  { "offer_id": "offer:example", "role": "distributor", "entity_id": "entity:regional-distributor" },
  { "offer_id": "offer:example", "role": "seller", "entity_id": "entity:local-card-shop" }
]
```

The abbreviated example illustrates replaceability; persisted assignments also include IDs, status, effective dates, and provenance required by the schema.

## Integrity rules

- Entity IDs are references. Display names are not identity keys.
- Every active offer must resolve exactly one active Brand, Manufacturer, Distributor, and Seller at the evaluation time.
- The same entity may fill multiple roles, but the assignments remain independently addressable.
- Product rights do not imply that the rights owner is the seller of every offer.
- Source authorship and custody are provenance; they do not become commercial ownership unless an explicit product-right record says so.
- Effective dates, territories, and channels belong to assignments so role changes do not rewrite historical receipts.
- Unknown or disputed ownership is represented explicitly and never replaced by an inferred party.
- Changes append audit events and supersede assignments; they do not silently mutate historical offer decisions.
