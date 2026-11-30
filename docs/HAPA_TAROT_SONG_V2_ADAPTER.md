# Hapa Tarot, Source Collection, and Song v2 Adapter

Projection: `hapa.tarot-song-catalog-projection.v2`  
Implementation: `src/domains/hapa-tarot-song-v2-adapter.mjs`

This immutable-snapshot adapter projects the Avatar Builder Tarot Library and Hapa Songs store into generalized v2 Card envelopes.

- 195 Tarot Cards retain arcana, suit, number, orientation, meanings, status, enrichment state, paired assets, Avatar links, and deck/set membership.
- The one native Tarot deck and one native Tarot set remain browse-only source collections. They are not buyer Decks and do not create products or offers through membership alone.
- 79 Song Cards retain status, lore status, album membership, authorship/rights labels, audio availability, stem identities, Avatar/Card/Scene links, registry lineage IDs, performance perspective, and cross-media counts.
- The 176 exact Item/Tarot shared IDs produce explicit `same_source_id_projection` edges between distinct source-family product identities. The remaining 19 Tarot identities stay Tarot-only; no title matching or silent merging is used.

Lyrics, prompts, notes, contact data, and filesystem paths are excluded from buyer projections and represented only by digests, availability flags, counts, or typed quarantine evidence. All source stores are read-only, and source deck/set membership never implies commerce eligibility.
