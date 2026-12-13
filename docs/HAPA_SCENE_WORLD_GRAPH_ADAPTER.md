# Hapa Scene and World Graph Adapter

**Task:** HCAT-564  
**Contract:** `hapa.scene-world-graph-projection.v1`  
**Authority:** Hapa Avatar Builder `hapa.scene-graph.v1`

## Boundary

`src/domains/hapa-scene-world-graph-adapter.mjs` reads the Avatar Builder Scene store without mutation and creates a deterministic, sanitized browse graph. It is an identity/lineage projection, not a commerce importer. It does not write to Avatar Builder, create Catalog products, emit offers, or make nodes sellable.

The adapter projects five distinct node types: Place, Scene, Episode, Volume, and Timeline. Every node carries source authority and record-fingerprint evidence and defaults to `browse_only`. Promotion requires a separate, explicit, versioned commerce policy.

## Verified reconciliation

The baseline gate in `data/fixtures/hapa_scene_world_graph_contract.json` requires:

| Record | Count |
| --- | ---: |
| Places | 75 |
| Scenes | 249 |
| Episodes | 119 |
| Volumes | 6 |
| Timelines | 3 |
| Assets | 5,179 |
| Media slots | 8,665 |

All hierarchy, canon-time, cast, playlist, asset, and production-slot relationships are emitted as typed, source-backed edges. Media slots stay present whether filled or open. Filled slots name their exact source asset projection; unresolved assignments are explicit instead of being dropped.

## Duplicate Place Card IDs

Place identity comes from each Place record ID. A separate Place Card claim is emitted for every Place, then grouped by exact Card ID into one projection per distinct ID. The five IDs observed twice each produce five `duplicate_place_card_id` conflict records referencing ten Place claims. No product is created, no Place is discarded, and no merge is performed.

This distinction is intentional:

- 75 Place browse nodes remain visible.
- 75 source claims reconcile to 70 exact-ID projections.
- Five conflicts preserve the ten ambiguous claims for a later governed identity decision.
- Titles are never used as identity authority.

## Privacy and safety

The projection uses an allowlist. Raw lore and narrative bodies, prompts, production prompts, notes, local paths and URIs, processing state, credentials, contacts, issue IDs, screenplay material, and raw source records are excluded. Assets retain only source ID, media type, public name/tags, production requirement ID, and a non-reversible fingerprint. Playlist and cast relationships exclude notes and source paths.

The source fingerprint and per-record fingerprints prove what was observed without publishing the source file or private fields. The adapter performs no source writes.

## Focused verification

```bash
NODE_NO_WARNINGS=1 node --test test/hapa-scene-world-graph-adapter.test.mjs
```

The focused suite checks exact reconciliation, relationship provenance, media-slot completeness, duplicate-ID conflict behavior, browse-only commerce defaults, deterministic output, private-field exclusion, and source immutability.

### Pin an operator-supplied snapshot

To validate a later local snapshot without changing the published contract, pass
`sourceBaseline` to `readSceneWorldGraph`. Set its schema to
`hapa.scene-world-source-baseline.v1`, give it a versioned `id`, specify the
SHA-256 of the input file bytes in `sha256`, and provide every count key from
the contract in `expected_counts`. Keep the source and any owner-specific
baseline outside Git. A mismatch in either the hash or counts rejects the
projection. This is read-only and does not change the browse-only commerce
policy. A caller that supplies a baseline cannot disable its enforcement.
