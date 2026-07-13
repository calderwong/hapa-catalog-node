# .hapaCatalog Storefront — Card Multiverse Design Audit

**Date:** 2026-07-10  
**Auditor:** Codex, with parallel Storefront, Avatar Builder, and Hapa Dev Proto source passes  
**Standard:** Hapa Neoblade / NeonBlade Operator v1.3  
**Scope:** Storefront information architecture, Card identity, source diversity, navigation, merchandising, comparison, Deck Builder, Avatar Equip, lineage, forging history, media/asset relationships, responsive accessibility, and cross-surface truth.

**Entry points:** `web/index.html`, `web/app.js`, `web/styles.css`, `src/domains/storefront.mjs`, `src/domains/hapa-card-source-adapters.mjs`, `data/fixtures/hapa_card_taxonomy.json`, the canonical Hapa Avatar Builder stores, and the Hapa Dev Proto Card/lineage sources.

## Executive finding

Storefront 2.0 is visually accomplished and functionally real: the Atelier, Motion Wall, mixed-media dossier, Stock Lens, Constellation Theater, recommendations, compare, Deck Builder, cart, deterministic checkout, receipts, and entitlements form a coherent buyer journey.

The next limitation is not polish. It is **representation**.

The Storefront currently treats 1,947 Hapa Dev Proto records as one `protocol_card` class and 74 Hapa Avatar Builder records as one `avatar_card` class. The source adapter reads only the Dev Proto Markdown mirror and `avatar-store.json` (`src/domains/hapa-card-source-adapters.mjs:5-8,163-167,311-317`), while the vocabulary declares only those two source families and two product classes (`data/fixtures/hapa_card_taxonomy.json:5-12`).

That projection omits or flattens the structures that make Hapa Cards interesting:

- Item, object, ship, node, skill, protocol, system, garden, and scene Cards;
- Avatar inventories, decks, equipped states, and six source-defined hardpoint families;
- scenes, places, episodes, volumes, timelines, cast links, playlists, canon events, and production assets;
- Tarot Cards, decks, sets, avatar links, paired assets, orientation, meaning, and reversed meaning;
- Hell Week roots, children, source artifacts, runs, skills, lore, quality, evolution, set membership, and append-only history;
- cross-store projections that can refer to the same underlying identity and therefore must not be naively duplicated as products, offers, or inventory.

The next Storefront should become a **Card Multiverse**: a shop and collection atelier where every Card has a recognizable form, source, lineage, compatibility, history, and place in a build. The “WOW” comes from watching real structure unfold—an Avatar accepting compatible equipment, a Scene revealing its cast and assets, a Tarot Card showing deck and avatar correspondences, or a Hell Week Card opening its forge history—not from another generic glowing shelf.

## Formal expanded-scope scorecard

The prior 10/10 re-audit remains valid for the released two-source Storefront 2.0 scope. This score measures the newly requested all-source Card Multiverse scope.

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Card Multiverse Storefront | 2 | 1 | 1 | 1 | 1 | **6/10** | **C — strong product, major source-model expansion required** |

### Evidence

- **A · 2/2:** Canonical NeonBlade assets are imported by the app (`web/index.html:7-12`), local tokens map to the standard (`web/styles.css:1-14`), and the deep neutral/glass/neon buyer shell is coherent (`web/styles.css:2136-2184`).
- **B · 1/2:** Hapa Card grammar exists, but product rendering distinguishes only Avatar versus Protocol; every other form is absent or flattened (`web/app.js:987-1005`).
- **C · 1/2:** Hover, preview, theater, triumphant, and reduced-motion behavior are strong (`web/styles.css:2199-2204,2607-2619`). Deck/equip slot motion and lineage navigation semantics do not yet exist, and the Motion Wall tag state is not applied to its product list (`web/app.js:1038,1128`).
- **D · 1/2:** Search, PDP, Theater, compare, Atlas, deck, cart, checkout, and ownership work. The deck is a client-side 7+3 list (`web/app.js:1042`); Atlas edges are recommendations rather than source relationships (`src/domains/storefront.mjs:263-269`); Avatar Equip does not exist.
- **E · 1/2:** Product/media/price/test-payment truth is explicit and original media is entitlement-gated. The source contract is incomplete for the requested scope, Deck Builder has no API/CLI truth spine, and compare/receipt still contain hard-coded seller copy despite dynamic offer parties (`web/app.js:1044-1047,1079-1082`).

## Verified source diversity

These are source records and projections, not automatically additive sellable products. Overlap and `projection_of` relationships must be resolved before catalog expansion.

### Current Storefront projection

| Source | Current catalog records | Current product class |
| --- | ---: | --- |
| Hapa Dev Proto Markdown mirror | 1,947 | `protocol_card` for every record |
| Hapa Avatar Builder Avatar store | 74 | `avatar_card` for every record |
| Total | 2,021 | two classes |

The current projection already contains 320 `uncategorized` products and 34 declared Dev Proto semantic `card_type` labels, demonstrating that the controlled taxonomy is too coarse for the live corpus.

### Hapa Avatar Builder source family

| Store / contract | Verified records | Important structure currently hidden from Storefront |
| --- | ---: | --- |
| `hapa.avatar-store.v1` | 74 Avatars, 10 teams | names, aliases, mind, character sheet, completeness slots, assets, activity, merge provenance |
| `hapa.item-manager-store.v1` | 1,438 Cards | 31 `cardType` values, 9 observed kinds, canon state, quality, utility, 12,729 connections, 5,858 source refs, history, equipment compatibility |
| `hapa.inventory-store.v1` | 74 Avatar inventories | 4,490 Card-state placements: 2,258 deck and 2,232 equipped; six hardpoint families with capacities |
| `hapa.scene-graph.v1` | 74 places, 224 scenes, 119 episodes, 6 volumes, 2 timelines | hierarchy, canon time, cast/avatar roles, 4,956 scene assets, playlists, canon events, nodes, prompts |
| `hapa.tarot-library.v1` | 195 Tarot Cards, 1 deck, 1 set | 367 direct assets, 176 deck-linked Cards, 186 set-linked Cards, 314 avatar links, meaning/reversed meaning, status |
| `hapa.song-card.v1` | 79 Song Cards | song identity and cross-media/story links |

Across Avatar, Item, Tarot, Place, and Song stores there are 1,860 explicit card-bearing records but only 1,679 distinct IDs. The overlap is material: 176 Tarot IDs also occur in Item Manager, and five Place Card IDs are duplicated inside the Scene store. The current 74-Avatar projection therefore leaves 1,605 distinct Builder IDs unrepresented before broader cross-family identity resolution.

Avatar identity is also deeper than the current summary projection: all 74 Avatars have `hapa.avatar-mind.v1`, 61 have Character Sheets, 2,510 assets record a parent asset, 2,377 video branches preserve parent/start-frame links, and 1,455 assets are marked derived. These relationships should drive identity, gallery, and build experiences rather than becoming flat media counts.

Source evidence:

- Item kinds, inventory zones, and hardpoint capacities: `$HAPA_AVATAR_BUILDER_ROOT/src/domain/item.js:3-57`.
- Item connections, history, contained Cards, set membership, and equipment: `$HAPA_AVATAR_BUILDER_ROOT/src/domain/item.js:118-159`.
- Scene media forms and graph hierarchy: `$HAPA_AVATAR_BUILDER_ROOT/src/domain/scene.js:3-67,136-190`.
- Tarot deck/set/Card vocabulary: `$HAPA_AVATAR_BUILDER_ROOT/src/domain/tarot.js:3-14,45-92,134-164`.
- Cross-app source and lineage envelope: `$HAPA_AVATAR_BUILDER_ROOT/docs/contracts/hapa-card-envelope-v1.schema.json:6-57`.

### Hapa Dev Proto / Hell Week

The accepted Storefront snapshot is a 1,947-record wiki mirror: 1,941 full Hell Week Cards plus six pointer/alias pages. It preserves five parent artifacts, six run IDs, 14 topics, Lore, variable skill arrays of one to nine skills, source-blob preview, and lineage sections. It also contains 34 duplicate normalized-title groups holding 78 separately forged identities. Those are editions/forgings, not records to merge by title. The current adapter reads “Why this card matters” before Lore and discards most source-specific mechanics, quality, set, parent/child, and evolution structure.

The live Hapa Dev Proto SQLite projection is larger and not identical to the wiki mirror: a read-only census found 14,098 active rows, 6,093 images, 6,100 videos, 9,663 parent links, 207 set memberships, and four set rows. It is a rebuildable projection containing legacy, derivative, and imported rows, so it must be used for drift/reconciliation rather than silently promoted above wiki/Hypercore authority. That disagreement is a reason to build an explicit provider registry and source-authority gate—not a reason to add the counts together.

## What Storefront already does well

- Cinematic Atelier home, living motion rail, curated category portals, recent trail, explainable recommendations, and exhaustive catalog paging.
- Predictive Card/collection/query search with keyboard listbox behavior.
- Mixed-media PDP, Constellation Theater, Stock Lens, dynamic offer records, rights, and buyer-safe provenance.
- Save, compare-four, deck-ten, cart, expiring holds, deterministic checkout, idempotent orders, receipts, and complete entitlement manifests.
- Motion Wall and an Atlas with an accessible list alternative.
- Responsive layout, reduced motion, named controls, alt text, 200% zoom coverage, real browser E2E, and Electron smoke.

The next pass must preserve this complete spine. It should specialize and deepen it rather than restarting the Storefront.

## Priority findings

### P0 — source and truth architecture

1. **The Card provider registry is incomplete.** The catalog has hard-coded roots for two projections while Cards/Standards/Forging spans Avatar Builder, Dev Proto, Anvil, Avatar Node, Lore, OG, Consul, and proposed cross-cutting Card nodes.
2. **The product envelope is not polymorphic enough.** Two source-family and product-class values cannot represent Avatar, Item, Scene, Place, Episode, Volume, Tarot, Set, Deck, Skill, Node, Quest, Protocol, and Hell Week forms.
3. **Projection identity can duplicate source identity.** Item Manager Tarot/Scene records, Tarot Library records, Scene Graph entities, and Hell Week projections may refer to the same underlying Card.
4. **Relationships are not commerce-grade records.** Parent, child, derived asset, media branch, forged-from, set membership, equip, cast, canon-time, and projection relationships need typed edges with source, truth, time, confidence, and authority.
5. **Discovery is being confused with sellability.** New source records must default to discovery/equip-only state; fixture offers must not appear merely because an adapter found a Card.
6. **Nested provenance needs recursive sanitization.** New stores contain local paths, run files, notes, prompts, and source references that must never leak through buyer projections.

### P1 — identity, navigation, and merchandising

7. **Card anatomy is visually flat.** Avatar and Protocol hue is the only meaningful form distinction. Item, Scene, Tarot, Hell Week, Set, and fallback Cards need source-truth anatomy—not arbitrary one-off skins.
8. **Browse is category-led instead of Card-form-led.** The top level should expose Card universes and then let buyers cross-cut by source, canon, role, mechanics, lineage, team, deck/set, compatibility, and media.
9. **Merchandising is not authored as durable truth.** Home rails need versioned membership, curator/agent, explanation, schedule, fallback, and balance rules.
10. **The dossier underrepresents identity.** Parent/root, children, editions, forge run, source schema, canon state, assets, deck/set membership, equip compatibility, and chronology are missing.
11. **Atlas is not a lineage atlas.** It arranges recommendation results by array position and labels same-category similarity; it does not reveal actual relationships.
12. **Compare is generic.** It needs common fields plus form-specific sections, exact differences, compatibility, lineage, canon/quality, and dynamic party truth.
13. **Deck Builder is a saved list, not a composition system.** It lacks roles, ordering, named persistence, revisions, coverage, compatibility, recipes, API/CLI parity, and an Avatar anchor.
14. **Avatar Equip is already latent in source data.** Six hardpoint families and 2,232 equipped Card states exist, but the Storefront cannot explain or stage a loadout.

### P2 — experience refinement and proof

15. Motion Wall filters must affect the list or be removed; blank-art Cards need a deterministic source/type sigil; Card controls need stronger selected/saved/deck state feedback.
16. Mobile needs readable density modes, a filter sheet, bottom utility dock, and sticky offer/equip controls.
17. Drag, graph, deck, and equip interactions need keyboard alternatives, announcements, visible conflict text, and reduced-motion states.
18. The expanded corpus needs virtualized browse, graph, compare, media, and builder budgets with cross-source fixtures and screenshots.

## Target information architecture

### Global navigation

1. **Atelier** — editorial home and universal search.
2. **Card Universes** — Avatars, Items, Scenes & Worlds, Tarot, Hell Week, Protocols, Skills, Nodes, Quests, Sets & Decks.
3. **Explore** — Lineage Atlas, Forge History, Asset Families, Recently Forged, Deep Cuts.
4. **Build** — Deck Builder, Avatar Equip, Scene Cast, Tarot Composer, Hell Week Set Composer.
5. **Compare** — Cards, builds, editions, and compositions.
6. **Own** — saved Cards, owned Cards, entitlements, staged/equipped proposals, and history.

### Source-native presentation

| Form | Buyer-facing anatomy | High-value actions |
| --- | --- | --- |
| Avatar | portrait, identity/team, mind/character-sheet cues, completeness, media richness | inspect identity, anchor build, equip, compare |
| Item / Object | object art, kind, canon/quality, utility/mechanics, compatible hardpoints | equip, compare, add to loadout, trace source |
| Scene / Place / Episode / Volume | cinematic wide frame, hierarchy, canon time, cast, assets, playlist | enter portal, build cast, traverse episode/volume |
| Tarot | front/back/loop, arcana/suit/orientation, meaning, deck/set, avatar links | inspect meaning, add to deck/spread, draw preview |
| Hell Week / Dev Proto | source artifact, run, Lore, encoded skills, quality/rarity, children, set | open forge history, compare editions, explore run/set |
| Set / Deck / Binder | cover, membership, source mix, bonuses/coverage, nested sets | open, clone, compare, compose, quote members |
| Unknown / emerging | deterministic source/type sigil and raw contract label | inspect source, report mapping gap; never fabricate art |

## High-impact experience designs

### Compare v3

- Common spine: identity, source, truth, canon, price/offer, party, availability, media, rights.
- Adaptive sections: Avatar identity/completeness; Item utility/equipment; Scene hierarchy/cast/assets; Tarot meaning/deck/set; Hell Week run/skills/lineage.
- `Show differences only`, compatibility explanation, lineage depth, quality/evolution, and source evidence.
- Mixed-form comparison must say `not applicable` rather than forcing false equivalence.

### Capability Deck Builder v3

- Named, versioned Decks with `Library`, `Active Deck`, and `Sideboard` zones.
- Choose a goal or recipe: Avatar Loadout, Scene Cast, Protocol Stack, Tarot Reading, Hell Week Run, or free composition.
- Visible roles, capacity, coverage, conflicts, compatibility, source mix, canon mix, and exact commerce lines.
- Pointer and keyboard movement alongside drag-and-drop; edits do not imply cart changes.

### Avatar Equip Chamber

- Select an Avatar as the build anchor.
- Render the source-defined Node/Ship, Protocols, Skills, Items, Location, and Equipment hardpoints with their actual capacities.
- Filter compatible Cards, explain rejected Cards, compare substitutions, and show loadout/source/canon coverage.
- Save a local, read-only proposal or attach-pack preview. Never mutate Avatar Builder without a separately authorized write.

### Lineage and forging identity

- Family tree: parent, children, siblings, derived media, variations, projections.
- Forge timeline: source artifact → run → root Card → child/media → revisions → canon/quality changes.
- Set/deck membership and nested collection history.
- Scene hierarchy and Tarot/avatar correspondences as typed edges, not search similarity.
- Breadcrumb/trail navigation with accessible tree/table alternative and time controls.

## Featured merchandising modules

- **Card Universes** — one visually distinct portal per form, with source counts and mapping health.
- **Build Your First Avatar** — choose an Avatar, goal, and starter loadout.
- **Featured Forge Lineage** — one Hell Week family unfolded from artifact to descendants.
- **Scenes Seeking a Cast** — incomplete scenes with compatible Avatar and Item suggestions.
- **Tarot Correspondences** — Cards grouped by deck, set, avatar, or narrative link.
- **Starter Constellations** — transparent recipes with roles, substitutes, and exact lines.
- **Recently Forged / New Editions** — source-time-based, never invented recency.
- **Deep Cuts** — low-visibility but richly connected Cards, with the reason they were surfaced.
- **Source Art Unavailable** — a truth-safe discovery shelf that uses sigils instead of fabricated images.
- **Owned → Equip → Continue** — post-purchase paths that make an entitlement useful.

## Roadmap and execution policy

The implementation-ready backlog is defined in `docs/audits/2026-07-10-storefront-card-multiverse-roadmap.json` as **HCAT-561 through HCAT-599**.

- HCAT-561..573 establish source registry, identity, relationship, history, eligibility, privacy, party truth, and parity.
- HCAT-574..591 build multiverse browse, adaptive identity, authored merchandising, dossier, lineage, Atlas, compare, persistent Decks, Equip, and owned payoff.
- HCAT-592..599 close interaction truth, blank-art identity, mobile, accessibility, performance, telemetry, regression proof, and final review.
- Every task is `inferred_roadmap` derived from verified local source. Implementation must re-check source drift before claiming completion.
- Real payment, upstream Avatar Builder mutation, external messaging, public publishing, and P2P transfer remain separate authority boundaries.
- No task may turn a discovered Card into a sellable offer without an explicit versioned eligibility policy.

## Expected re-audit bar

The next pass is complete only when:

- all approved Card providers are registered with an authority, fingerprint, adapter version, overlap policy, and drift report;
- every major Card form has source-native browse, detail, compare, relation, and fallback behavior;
- typed identity/lineage/equip/set/asset relationships drive Atlas and recommendation behavior;
- named Decks and Avatar Equip have API/CLI/web/Electron parity and accessible non-drag controls;
- source-only, discoverable, equip-only, offer-eligible, and owned states remain distinct;
- buyer projections contain no private paths, notes, prompts, secrets, or unsupported canon/commerce claims;
- desktop and mobile golden journeys cover Avatar, Item, Scene, Tarot, Hell Week, mixed compare, lineage, Deck, Equip, cart, and ownership;
- the expanded-scope Hapa Neoblade audit reaches 10/10 without weakening Storefront 2.0 commerce integrity.
