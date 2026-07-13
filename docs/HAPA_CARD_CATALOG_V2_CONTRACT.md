# Hapa Card Multiverse Catalog Envelope v2

Contract: `hapa.card-catalog-product.v2`  
Schema: `docs/contracts/hapa.card-catalog-product.v2.schema.json`  
Reference implementation: `src/domains/hapa-card-envelope-v2.mjs`

## Purpose and boundary

The v2 envelope gives the Storefront one vocabulary for the diverse Card records found across Hapa Avatar Builder, Hapa Dev Proto, the Worldbuilding Wiki, catalog projections, and future providers. It is a normalized read model, not a new source of truth and not a replacement for the v1 commerce product/SKU contract.

HCAT-562 defines the envelope only. Provider registration, provider adapters, persistence migrations, lineage resolution, composition, offers, and storefront presentation remain separate dependent work.

Provider authority and adapter negotiation are defined separately by [`HAPA_CARD_PROVIDER_REGISTRY.md`](HAPA_CARD_PROVIDER_REGISTRY.md); the envelope's `source` fields are projections of an accepted provider manifest, never a replacement for it.

## Orthogonal axes

| Axis | Answers | Must not imply |
| --- | --- | --- |
| Source | Which provider and native schema asserted this record? | Semantic type, canon, quality, or sellability |
| Schema kind | What structural record form is this? | What it means in lore or play |
| Semantic type | What does the source say this Card means? | Its file shape or media type |
| Media subtype | What derivative medium is represented? | Product form or commerce mode |
| Canon | What is its asserted narrative status? | Formation quality or rarity |
| Formation | What evidence-derived completeness grade is observed? | Declared rarity |
| Declared rarity | What label did an identified source declare? | Evidence-derived quality or price |
| Evolution/forge | Where is the identity in its revision and forge lifecycle? | Parentage or offer availability |
| Relationships | What parents, children, assets, and derivations are referenced? | Source-set or buyer-Deck membership |
| Collections | Which source sets and user-owned buyer Decks contain it? | The two collection namespaces being interchangeable |
| Commerce | Is it browse-only, equip-only, bundled, or separately offerable? | Ownership, canon, or formation |

## Supported forms

The closed structural vocabulary is Avatar, Item, Object, Scene, Place, Episode, Volume, Tarot Card, Song, Set, Deck, Skill, Node, Quest, Protocol, media derivative, pointer, and unknown. `semantic_type` remains open so an unfamiliar provider value stays visible even when its structural form falls back to `unknown`.

## v1 compatibility

`projectV1ProductToCardEnvelopeV2` copies the existing `product_id`, `sku_id`, and SKU code into `identity.legacy_v1`; it never generates replacements. All 2,021 accepted v1 generated products are exercised by the compatibility test. Existing offer, inventory, party, rights, and group records can therefore continue to reference their current product and SKU identities while v2 capabilities are added.

## Commerce modes

- `browse_only`: discoverable identity with no equip or separate-offer claim.
- `equip_only`: eligible for an Avatar equipment workflow, without a separate offer claim.
- `bundled_asset`: delivered or explored as part of a parent Card or package.
- `separately_offerable`: may be referenced by an independent offer; the offer contract remains authoritative for price and availability.

The derived `separately_offerable` boolean must agree with the selected mode. `equip_eligible` remains explicit so an independently offered product can later become equip-compatible without changing its identity or form.

## Truth and safety

The envelope records whether each value is source-backed, fixture reference, derived, or unknown. Unknown structural forms degrade to visible browse-only records rather than being dropped or guessed. Source mutation is forbidden. The cross-source fixture is explicitly labeled `fixture_reference` and proves vocabulary coverage; it is not evidence that provider adapters already exist.
