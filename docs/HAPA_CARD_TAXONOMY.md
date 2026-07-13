# Hapa Card Catalog Taxonomy

Contract: `hapa.card-taxonomy.v1`  
Vocabulary: `data/fixtures/hapa_card_taxonomy.json`

The taxonomy creates one shared discovery language while preserving every source classification. Normalization is deterministic and additive: a Card receives a source family, product class, primary category, category path, topics, tags, and facets; its original source values remain in `raw`.

## Hierarchy

The first two levels are invariant:

```text
Hapa Card
├── Hapa Dev Proto
│   └── Protocol Card
└── Hapa Avatar Builder
    └── Avatar Card
```

The next level uses the controlled categories in the vocabulary: rules, concepts, entities, protocols, systems, processes, tools and mechanisms, artifacts and world elements, quests and missions, nodes, avatars, and uncategorized.

## Dev Proto mapping

Dev Proto `card_type` values are matched exactly against the ordered rule table. For example, `Rule/Mechanic` maps to `rules`, `Architecture` maps to `systems`, and `Relic` maps to `artifacts_and_world`. The source value is also retained in `raw.card_type`.

Topics remain first-class, many-to-many taxonomy values. The generator normalizes each display value to a stable slug for filtering while retaining the display label. A Card may therefore be a `rule` and simultaneously appear under topics such as Governance / Axioms, Hapa Protocol, and Cymatica / Media Generation.

Unrecognized values use `uncategorized`, set `mapping.fallback_used` to true, and retain the unknown source value. The fallback is a visible data-quality condition, never a dropped field.

## Avatar Builder mapping

Every Avatar Builder Card maps to the `avatars` primary category. Avatar teams become topics/grouping candidates, Card tags remain tags, aliases remain identity search terms, and media/slot signals become facets. These values enrich discovery without changing the Avatar Card's product identity.

## Normalization rules

- Slugs are lowercase kebab case.
- Arrays are deduplicated after normalization and sorted by Unicode code-point order.
- Empty normalized values are removed only after the raw source value is retained.
- A raw value may map to one controlled primary category and many topics/tags/facets.
- Vocabulary changes use a new `vocabulary_id`; historical generated snapshots retain the mapping ID and rule ID that produced them.
- Taxonomy never asserts ownership, price, availability, or live commercial truth.

## Discovery facets

The catalog may facet on source family, product class, primary category, topics, tags, Avatar team, Dev Proto raw card type, media type, media richness, stock state, offer type, price range, party, and collection. Offer, price, party, and inventory facets are joined projections rather than fields forced into the product taxonomy.
