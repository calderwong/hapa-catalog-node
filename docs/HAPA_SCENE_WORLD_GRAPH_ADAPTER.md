# Hapa Scene and World Graph Adapter

**Task:** HCAT-564  
**Contract:** `hapa.scene-world-graph-projection.v1`  
**Authority:** Hapa Avatar Builder `hapa.scene-graph.v1`

## Boundary

`src/domains/hapa-scene-world-graph-adapter.mjs` reads the Avatar Builder Scene store without mutation and creates a deterministic, sanitized browse graph. It is an identity/lineage projection, not a commerce importer. It does not write to Avatar Builder, create Catalog products, emit offers, or make nodes sellable.

The adapter projects five distinct node types: Place, Scene, Episode, Volume, and Timeline. Every node carries source authority and record-fingerprint evidence and defaults to `browse_only`. Promotion requires a separate, explicit, versioned commerce policy.

## Verified owner snapshot · December 11, 2026

The default owner adapter verifies the selected snapshot's source fingerprint
before reconciling its counts. The December graph contains 91 Places, 445 Scenes,
135 Episodes, seven Volumes and four Timelines. Its 5,643 assets fill 5,643 of
11,824 slots. Another 6,181 slots are open, with no broken asset assignments.
The 91 Place Card claims correspond to 86 exact IDs and preserve five duplicate
groups.

Thirty-six Scenes reference three timeline IDs absent from the source timeline
table. Catalog keeps those claims open in `unresolved_edges` and omits them from
navigable links. No record is reassigned or merged. The Avatar Builder owner
must reconcile those source IDs before a later snapshot can resolve them.
Every emitted timeline link must point to a known timeline node.

Select `HAPA_CATALOG_BASELINE=2026-07-13` with the original source for the
historical checks. The [census guide](HAPA_CARD_MULTIVERSE_SOURCE_CENSUS.md)
explains how to verify either snapshot without regenerating commerce data.

## July 13 publication record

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

All resolved hierarchy, canon-time, cast, playlist, asset, and production-slot relationships are emitted as typed, source-backed edges. Media slots stay present whether filled or open. Filled slots name their exact source asset projection; unresolved assignments are explicit instead of being dropped.

### Duplicate Place Card IDs in July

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
