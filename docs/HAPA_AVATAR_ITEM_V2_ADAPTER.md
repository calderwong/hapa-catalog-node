# Hapa Avatar and Item v2 Adapter

Projection: `hapa.avatar-item-catalog-projection.v2`  
Implementation: `src/domains/hapa-avatar-item-v2-adapter.mjs`

The adapter reads the Avatar Builder Avatar and Item Manager stores as immutable snapshots. It emits generalized v2 Card envelopes plus a buyer-safe detail projection and operator-safe evidence metadata.

## Fidelity

- All 74 Avatar identities retain native schema version, names, aliases, summary/background, tags, team membership, slot requirements/completeness, activity, assets, parent assets, derived assets, video branches, and per-record/source fingerprints.
- All 1,690 Item identities retain eight observed structural kinds, 33 semantic Card types, canon status, source-declared rank, evidence-derived quality, mechanics, utility, equipment profiles, connection IDs, contained Card IDs, source-set membership, safe history labels/timestamps, media relationships, tags, and source evidence digests.
- The generalized envelope keeps source, form, semantic type, canon, formation, rarity, forge state, collections, equip mode, and commerce mode independent.

## Privacy and quarantine

Buyer projections are allowlisted. Avatar minds and character sheets remain presence-only operator evidence. Journals, notes, prompts, contact fields, source references, and filesystem paths never enter buyer records. Unsafe fields and incomplete identities produce typed quarantine rows keyed by a record digest rather than leaking the record ID or value. Raw schemas are retained as schema/version and field inventories; raw records are not copied.

The adapter performs no source writes or external calls. Provider adapters, persistence, and buyer endpoints may consume this projection in later cards, but this card does not create offers or change Avatar equipped state.
