# Hapa Card Multiverse Source Census

**Status:** verified read-only source census  
**Publication observed:** 2026-07-13  
**Task:** HCAT-561  
**Contract:** `hapa.card-multiverse-census.v1`

## Current owner snapshot · December 11, 2026

The owner checkout reads a pinned December snapshot by default. This updates the
read-only source adapters. The 2,021-product pilot projection, its prices, offers,
stock and rights stay at the original release revision. No new products have been
published. The July publication evidence below remains available for replay.

| Owner observations | July 13 | December 11 |
| --- | ---: | ---: |
| Avatar Cards | 74 | 78 |
| Item Cards | 1,690 | 2,477 |
| Inventories | 74 | 75 |
| Tarot Cards | 195 | 213 |
| Tarot sets | 1 | 2 |
| Tarot-only identities | 19 | 37 |
| Song Cards | 79 | 209 |
| Media enrichment index entries | 2,724 | 693 |
| Card-bearing records | 2,113 | 3,068 |
| Distinct exact IDs | 1,932 | 2,887 |

The read-only census found changes in 14 of 36 counts and 7 of 11 source
fingerprints. The media index is an enrichment input. Its lower count alone
does not establish deletion of any underlying media. Each snapshot still has
176 exact Item/Tarot matches and five duplicate Place Card groups. See the
[Scene and World adapter](HAPA_SCENE_WORLD_GRAPH_ADAPTER.md) for the updated
scene counts and the 36 open references to missing timeline IDs.

To check the current owner sources, run the census and the adapter tests.
The tests recompute projection digests and compare them against the fixed
snapshot. Missing files, source drift and unsupported versions fail explicitly.

```bash
npm run cards:source-census
node --test --test-concurrency=1 test/hapa-avatar-item-v2-adapter.test.mjs test/hapa-tarot-song-v2-adapter.test.mjs test/hapa-scene-world-graph-adapter.test.mjs
```

Use the following command with the original owner inputs for a July replay.
Against the December inputs it must report drift and exit nonzero. The same
variable selects the historical checks in the adapter tests.

```bash
HAPA_CATALOG_BASELINE=2026-07-13 npm run cards:source-census
```

A snapshot stores counts and digests only. Never derive pass criteria from the
inputs under test. When a source changes, review the deltas, rerun the read-only
census, check privacy and identity invariants, and replay the projections before
pinning a separate version. Keep private sources and their projections local.

## July 13 publication record

The expanded census passes all 36 count and relationship checks against the 2026-07-13 Paramation publication baseline. No source drift was detected in the approved baseline counts. Every provider was fingerprinted and read without mutation.

The existing 2,021-product commerce snapshot remains a two-source Storefront projection. This census is broader discovery and architecture truth; it does not automatically create products, offers, inventory, prices, canon, or sellability for newly observed records.

Run the machine gate with:

```bash
NODE_NO_WARNINGS=1 npm run cards:source-census
```

Durable machine result: [`audits/2026-07-10-card-multiverse-source-census.json`](audits/2026-07-10-card-multiverse-source-census.json).

## Provider registry input

| Provider | Role | Schema | Records / bytes | SHA-256 |
| --- | --- | --- | ---: | --- |
| Avatar Builder Avatar | authority | `hapa.avatar-store.v1` | 74 Cards / 313,646,907 | `7e57391f0742077293610400e6481b99de6f858ad04f857ab8b8e1de706d60d7` |
| Avatar Builder Item | authority | `hapa.item-manager-store.v1` | 1,690 Cards / 77,406,345 | `e95f41f87dbeed67f0b74df5f8943a04fa8d9634574435dffb751b721a40895d` |
| Avatar Builder Inventory | authority | `hapa.inventory-store.v1` | 74 inventories / 2,570,097 | `9127dc966a192d314776dda82a273fdf5af07a2b649422ad63bec683c4e1b7ab` |
| Avatar Builder Scene | authority | `hapa.scene-graph.v1` | 249 Scenes / 107,432,527 | `cc508232373538fc066655b3551da419b0009041888fd7848aa9c72904610f41` |
| Avatar Builder Tarot | authority | `hapa.tarot-library.v1` | 195 Cards / 5,986,705 | `24d55da7ef772a7ccf7f5ff4899386de81f84fc9e75ca2bdb0115b0602985864` |
| Avatar Builder Song | authority | `hapa.songs.store.v1` | 79 Cards / 12,202,030 | `071e099cefae8355c4343684d6f6c52f82b96a53f1091b5277d5a99da57b1e25` |
| Avatar Builder Media Library | enrichment index | `hapa.system-media-library.v1` | 2,724 records / 133,741,991 | `ae28921db2b79277d73b222e2e5cd9f206da49ed368d47f020405f984e05c0c9` |
| Dev Proto Wiki Cards | accepted mirror | Markdown Card contract | 1,947 records / 12,659,055 | `9c5d778158dabfdb3e987df8b787a11f619d168989942e3d2ced81cea1268678` |
| Dev Proto Wiki Media | accepted mirror | Markdown media contract | 1,765 records / 3,855,166 | `ba9c4d3c50a32865e07da21994b841c69e1206c90015889969013f2274338709` |
| Dev Proto Wiki Runs | accepted mirror | Markdown run contract | 6 records / 52,453 | `83d95ebeea966d3c697d476b904ba11e8dca8964528fc4a083cb1be39829be15` |
| Dev Proto live SQLite | rebuildable projection | projection v2 | 14,098 active / 70,627,328 | `ebd50db4c32d1173d4150db982873b203cc3981314f29357d666a231a86b7ff2` |

The wiki is the accepted Storefront mirror of Dev Proto/Hypercore history. The live SQLite database is reconciliation evidence and a rebuildable projection, not silent authority over the mirror. Avatar Builder's media library enriches native records but is not additive commerce inventory.

## Avatar Builder diversity

| Family | Verified scope | Important structure |
| --- | --- | --- |
| Avatar | 74 Cards, 10 teams | 74 minds, 61 character sheets, 6,152 assets, 2,510 parent links, 1,455 derived assets, 2,377 video branch links |
| Item | 1,690 Cards | 8 kinds, 33 Card types, 2,530 media assets, 9,344 history events, 6,269 source references, 25,110 explicit connection references |
| Inventory | 74 inventories | 6 hardpoint families, 3,900 library entries, 2,271 Deck entries, 4,490 state events, 2,232 equipped states, 1,399 referenced Item identities |
| Scene/World | 75 Places, 249 Scenes, 119 Episodes, 6 Volumes, 3 Timelines | 5,179 assets and 8,665 media slots |
| Tarot | 195 Cards, 1 Deck, 1 Set | 367 assets, 176 Deck-linked Cards, 186 Set-linked Cards, 314 Avatar links |
| Song | 79 Cards | stable Song/Card identity with lore and media relationships |
| Media Library | 2,724 records | 2,254 relationship records; enrichment only |

Sixty-four Avatar inventories currently differ from the global hardpoint template in capacity and/or accepted forms. This is recorded drift, not normalized away. The later compatibility contract must preserve whether a rule is global, Avatar-specific, observed, superseded, or unknown.

## Identity and overlap

- Avatar, Item, Tarot, Place Card, and Song stores contain 2,113 explicit Card-bearing records but 1,932 distinct exact IDs.
- Exactly 176 Tarot IDs also occur in Item Manager. Their identity-set digest is `e1e6d6e5251c0ba30cf13c3e614a48d1c1b7423ab168f2d5813554b7ce249203`.
- Five Place Card IDs are duplicated across ten Place records. Their group digest is `e4c37d0929784ec5f579c478623fc4e017d218350424790fd0429edb032b13b4`.
- No Avatar Builder distinct Card ID currently overlaps the Dev Proto SQLite projection.
- All 1,941 full wiki Card IDs occur in the live SQLite projection.

Identity checks use exact IDs and explicit projections only. Digests prove the observed sets without publishing raw record content. Titles are never an identity authority.

## Dev Proto and Hell Week

- Wiki: 1,941 full Cards plus 6 deprecated alias pointers.
- Semantics: 34 Card types, 14 topics, 6 runs, 5 parent artifacts.
- States: 1,563 sorted, 306 blob, 72 committed.
- Edition diagnostics: 34 duplicate normalized-title groups containing 78 independently forged identities. The group digest is `78ce3ce1e2112c3d5d4c69c920719590d5a9379ec2391f783bb11a13eb3abe3f`.
- Media: 1,764 image records and 1 video record; 2 records have unresolved parents and remain quarantine evidence.
- Live projection: 14,098 active rows, 6,093 images, 6,100 videos, 9,663 parent links, 9,592 resolved parents, 71 unresolved parents, 207 set memberships, and 4 Set rows.

Duplicate-title groups are edition/forging diagnostics only. They are never silently merged. The six pointers remain aliases and are not promoted to full forged Cards.

## Privacy and mutation proof

The census emits schemas, counts, fingerprints, stable set digests, authority roles, and aggregate drift only. It does not emit raw records, local filesystem paths, minds, prompts, notes, lore bodies, contacts, credentials, or issue-ID lists. It writes nothing to Avatar Builder, Dev Proto, the wiki, Hypercore, or the live SQLite projection.

- Source mutations: 0.
- External writes: 0.
- Count checks: 36 matched, 0 drifted.
- Fingerprint checks: 11 matched, 0 drifted.
- Live SQLite consistent-read check: passed.

## Next dependency

This census unblocks the bounded-context authority ADR (HCAT-673). It does not bypass HCAT-562 Card Catalog v2, provider registration, migrations, source adapters, identity governance, sanitization, commerce eligibility, or final acceptance.
