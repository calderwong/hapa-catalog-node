# HCAT-598 — Cross-source Contract and Visual Regression Proof

Status: verified local implementation  
Contract: `hapa.storefront-cross-source-regression.v1`  
Authority: provider sources read-only; Catalog projection local; buyer composition proposal-only; checkout deterministic local test; external network forbidden

## Outcome

The Storefront now has one machine-checkable release matrix connecting source forms, difficult identity cases, buyer journeys, rendered artifacts, safety tests, and authority boundaries. The matrix is stored in `docs/contracts/hapa.storefront-cross-source-regression.v1.json` and enforced by `test/storefront-cross-source-regression-contract.test.mjs`.

## Source and identity coverage

- Avatar, Item, Scene, Place, Episode, Volume, Tarot Card, Song, Set, media derivative, pointer, and unknown fixture cases are present in the v2 envelope fixture.
- The live read-only Hell Week projection explicitly includes Rule, Concept, Entity, and Quest types, four Set rows, 1,765 Wiki media records, six pointers, two Wiki orphans, 71 unresolved parents, and 34 distinct edition groups.
- Exact Item/Tarot overlap remains 176 projection relationships; 19 Tarot identities remain independent.
- Five duplicate Place claim groups remain unresolved conflicts rather than merged products.
- Same-title Hell Week editions remain distinct; title similarity has no identity authority.
- Projection overlap cannot duplicate cart lines, stock pools, offers, or entitlements.

## Golden journey matrix

The consolidated contract requires and resolves evidence for all 16 journey classes:

1. browse;
2. semantic search;
3. polymorphic dossier;
4. full asset-family media;
5. typed lineage;
6. mixed schema-aware compare;
7. capability Deck;
8. guided recipe;
9. Avatar Equip;
10. build/cart diff;
11. checkout and immutable receipt;
12. owned-to-equip staging;
13. mobile utility;
14. reduced motion/data;
15. static read-only boundary;
16. Electron BrowserWindow parity.

Every journey points to an executable gate and a substantive rendered/static artifact. Desktop, tablet, 390px, 200% zoom, forced colors, reduced motion/data, keyboard, screen-reader structure, and static parity are covered across the matrix.

## Safety and truth boundary

- Source census: 36/36 count checks and 11/11 fingerprint checks match; drift 0.
- Buyer projections expose no raw records, local paths, prompts, notes, minds, lore, keys, or credentials.
- Unknown forms stay visible and browse-only; orphans and unresolved relationships remain labeled.
- Lineage and recommendation lanes remain separate.
- Rarity, canon, formation, availability, ownership, Deck membership, source sets, and offers remain independent facts.
- Test checkout produces a local immutable receipt/entitlement only. Source mutation 0; unauthorized external writes 0.

## Verification

- Consolidated contract: 3/3 pass.
- Selected source/identity/privacy suite: 52/52 pass.
- Full repository regression: 600/600 pass.
- Board regression: 9/9 pass before closure.
- Browser gates passed: Card Multiverse, Living Card Dossier, Asset Family Theater, Guided Starter Recipes, Capability Deck, Avatar Equip, True Lineage Atlas, Schema-aware Compare, Build Comparator/Cart Diff, Owned Capability Vault, checkout/receipt interaction truth, and shared accessibility.
- Electron smoke passed with a real BrowserWindow, 2,021 products, 4,042 offers, 7,915 inventory/media rows, 32 rendered product Cards, visible buyer/media truth, and external writes 0.

## Rendered review

The full Storefront Multiverse desktop proof was visually inspected after rerun. It preserves the source-visible universe rail, authored exploration modules, observatory pathways, motion wall, learning routes, source-diverse collection, and explicit fixture/source boundaries without clipping or blank structural modules. Additional journey captures are linked by the machine-readable contract.

No provider source, upstream Card, Avatar Builder record, external service, or production payment/fulfillment system was changed.
