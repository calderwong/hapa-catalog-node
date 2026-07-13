# Hapa Card Commerce Release

Release scope: HCAT-395 through HCAT-420  
Truth boundary: source-backed products/media with deterministic `fixture_reference` offers  
Default entity: `entity:the-hapa-protocol`

## Shipped catalog

| Record | Count |
| --- | ---: |
| Hapa Dev Proto products/SKUs | 1,947 |
| Hapa Avatar Builder products/SKUs | 74 |
| Total products/SKUs | **2,021** |
| Offers | **4,042** |
| Product rights | 2,021 |
| Offer party assignments | 16,168 |
| Product groups | 52 |
| Image inventory | 4,506 |
| Video inventory | 3,408 |
| 3D model inventory | 1 |
| Total media inventory | **7,915** |
| Quarantined source media | 2 |

Each product has one deterministic SKU, one shared typed media pool, one rights-owner record, and individual/team reference offers. Each offer resolves separate Brand, Manufacturer, Distributor, and Seller assignments. All seed roles point to The Hapa Protocol but can be replaced independently.

## Contracts and extension points

- Product/SKU: [`hapa.card-catalog-product.v1.schema.json`](contracts/hapa.card-catalog-product.v1.schema.json) and [`HAPA_CARD_PRODUCT_CONTRACT.md`](HAPA_CARD_PRODUCT_CONTRACT.md).
- Taxonomy: [`hapa.card-taxonomy.v1.schema.json`](contracts/hapa.card-taxonomy.v1.schema.json), [`hapa_card_taxonomy.json`](../data/fixtures/hapa_card_taxonomy.json), and [`HAPA_CARD_TAXONOMY.md`](HAPA_CARD_TAXONOMY.md). Add raw-to-normalized mappings under a new vocabulary ID.
- Offers/prices/licenses: [`hapa.card-commerce-offer.v1.schema.json`](contracts/hapa.card-commerce-offer.v1.schema.json) and [`HAPA_CARD_OFFER_AND_PRICING_CONTRACT.md`](HAPA_CARD_OFFER_AND_PRICING_CONTRACT.md). Add offers without changing product identity; use integer minor units and a truthful price status.
- Entities/ownership: [`hapa.card-commerce-parties.v1.schema.json`](contracts/hapa.card-commerce-parties.v1.schema.json) and [`HAPA_CARD_PARTY_AND_OWNERSHIP_CONTRACT.md`](HAPA_CARD_PARTY_AND_OWNERSHIP_CONTRACT.md). Add the entity once, then replace only the desired offer role assignment.
- Media/inventory: [`hapa.card-media-inventory.v1.schema.json`](contracts/hapa.card-media-inventory.v1.schema.json) and [`HAPA_CARD_MEDIA_INVENTORY_CONTRACT.md`](HAPA_CARD_MEDIA_INVENTORY_CONTRACT.md). Add a controlled media type or map unknowns to `other`; never drop a source record silently.
- Groups/collections: [`hapa.card-product-group.v1.schema.json`](contracts/hapa.card-product-group.v1.schema.json) and [`HAPA_CARD_GROUPS_AND_COLLECTIONS.md`](HAPA_CARD_GROUPS_AND_COLLECTIONS.md).
- New Card library: add a read-only adapter in `src/domains/hapa-card-source-adapters.mjs`, preserve source ID/path/fingerprint/lineage, add adapter fixtures, update the exact census, then regenerate.

## Operator workflow

```bash
npm run cards:source-census
npm run cards:media-audit
npm run cards:generate
node bin/hapa-catalog.mjs card-catalog import --dry-run
node bin/hapa-catalog.mjs card-catalog import
node bin/hapa-catalog.mjs card-catalog status
npm run cards:web-smoke
npm run desktop:smoke
npm run pages:build
npm run pages:smoke
```

Generation reads canonical sources and atomically replaces `data/generated/hapa-card-catalog`. Import is a SQLite transaction: failures restore the accepted projection. Repeating an unchanged import creates no duplicate products, offers, media units, roles, or memberships.

## Surfaces

- API and CLI expose contract, status, generate/import, product detail/search, offers, parties, groups, typed inventory, and quarantine. Card product reads can request one page-bounded safe `primary_media` identity preview without exposing source paths or originals.
- Live web and Electron share the same persisted API and Card Shop UI. Card grid/list/table/dossier identities keep thumbnail, source, name, and SKU together; unavailable previews use a truthful generated marker.
- The static Pages snapshot samples 120 products while retaining full portfolio totals. It explicitly reports `production_credit=false`, `fixture_reference` pricing, and unsupported writes.
- Screenshot evidence: [`assets/hapa-card-commerce-catalog.png`](assets/hapa-card-commerce-catalog.png).

## Known truth limits

- Prices and offer/license terms are deterministic product-shape fixtures, not live quotes or approved selling terms.
- The Hapa Protocol role assignments are operator-requested seed modeling, not a legal ownership determination.
- Media inventory counts product-media assignments; they do not assert physical stock or exclusive licenses.
- The two unresolved Dev Proto media parents remain quarantined with source paths and remediation. No product is invented from their titles.

## Acceptance

Release acceptance requires exact source census, media reconciliation, deterministic artifacts, repeat import, rollback recovery, contract/unit/integration tests, authenticated API/CLI parity, rendered Chrome, real Electron, static Pages smoke, full regression tests, and a board summary with all 420 cards Done and zero blockers.
