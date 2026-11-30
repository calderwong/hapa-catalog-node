# Hapa Card Offer and Pricing Contract

Contract: `hapa.card-commerce-offer.v1`  
Schema: `docs/contracts/hapa.card-commerce-offer.v1.schema.json`

A product and SKU describe what the Card is. An offer describes one way a seller makes that SKU available: channel, price, license, territory, effective time, parties, and inventory reference. Products can have any number of offers without duplicating their identity or media inventory.

## Seed offer profiles

The generated catalog creates at least two offers for every product:

| Profile | Offer type | License | Seats | Channel |
| --- | --- | --- | ---: | --- |
| Individual | `individual_license` | `individual` | 1 | Hapa direct |
| Team | `team_license` | `team` | 5 | Hapa direct |

Offer IDs append a stable profile slug to the product identity. Offer codes normalize the source family, Card ID, and profile slug. Adding a later offer never changes the product ID, SKU, or existing offer IDs.

## Money and price truth

Money is stored as ISO 4217 currency plus integer minor units. For example, USD 12.99 is `{ "currency": "USD", "amount_minor": 1299 }`. Floating-point prices are not canonical.

Generated prices carry `truth_status: fixture_reference` and the deterministic pricing-rule ID. The UI, API, CLI, and exports must preserve that label. A live price is a separately sourced offer observation with `live_verified` truth; importing one does not relabel or overwrite historical fixture evidence.

## Shared inventory

Every offer references the product's `media-pool:hapa-card:...` inventory pool and uses `allocation_mode: shared_product_media_pool`. The offer may cache an observed available-unit count for display, but the media pool is authoritative. Therefore:

- two offers on a product with three media units still represent three units, not six;
- adding or retiring an offer does not alter product inventory;
- zero-media products remain valid products whose offers report `out_of_stock`;
- inventory reconciliation occurs at the product media pool, then flows to offer availability.

## Commercial roles

`party_assignment_ids` must resolve exactly one active assignment for Brand, Manufacturer, Distributor, and Seller at the offer's evaluation time. Assignments are references from the party contract, so each role can change independently per offer, territory, or channel.

## Extensibility

The contract supports direct, distributor, marketplace, storefront, and private channels; individual, team, studio, bundle, and custom offers; one-time, subscription, and quote pricing; and bounded license terms. New offers and parties are additive. A breaking change to money, identity, or inventory allocation requires a new contract version.
