# Hapa Dev Proto Hell Week v2 Adapter

Projection: `hapa.hell-week-catalog-projection.v2`  
Implementation: `src/domains/hapa-hell-week-v2-adapter.mjs`

The adapter reads the accepted Worldbuilding Wiki mirror and the live SQLite Card Library projection without mutating either source. The Wiki remains the accepted Card-history surface; live SQLite is rebuildable reconciliation evidence, never silent authority.

It preserves 1,941 full Cards, six deprecated pointers, 34 semantic types, 14 topics, six runs, five parent artifacts, Lore, Why-it-matters, and every one-to-nine-skill array. Existing v1 product, SKU, and SKU-code identities remain unchanged. Hypercore retrieval/core/discovery values are retained only as digests in operator evidence.

Relationships remain typed and inspectable: Wiki media, image parents, video loops, extraction records, source-set memberships, duplicate-title edition candidates, unresolved parents, and tombstones. Edition candidates never carry merge authority. The 14,098-row SQLite snapshot reconciles all 1,941 Wiki IDs and reports its checkpoint, fingerprints, parent resolution, set membership, and zero current tombstones.

Buyer records include sanitized Lore and skills but omit source-blob previews, raw Hypercore keys, and local filesystem paths. This adapter opens no Dev Proto write boundary and assigns browse-only commerce mode.
