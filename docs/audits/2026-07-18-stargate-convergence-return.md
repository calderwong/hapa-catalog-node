# Stargate Convergence Portal and pinned Builder return audit

Verified: 2026-07-18  
Task: `HCAT-713`, companion to Build Week `CAT-GATE-002`

`.hapaCatalog` extends its existing Scene Portal reveal into a Stargate Convergence Portal. The source-only Living Card dossier presents the exact acknowledged Card identity and media, ordered Formation recipe, source-scene fingerprints, privacy policy, safe commitments, append-only provider states, watermarks, revision freshness, and independent capability/commerce truth.

The subscriber now retains immutable exact observed revisions in addition to the current head. When revision 2 is pinned and revision 3 later becomes the source head, the portal continues rendering revision 2 and displays revision 3 as an explicit available choice. It never silently upgrades the Formation namespace.

`Open in Avatar Builder` and `Request Gate Pass` reuse one source-resolver handoff contract. The generated URL contains only the stable global Card ID, exact positive revision, `hapa-avatar-builder` source, and an allowlisted intent. It carries no Pass, Join authority, secret, full topic/address, credential, key, or local path. The request action opens the source node at the exact pin; it does not transport or mint a Pass.

Preview, Deck, Shared Hand, lineage, revision comparison, and source-head choice reuse existing Catalog/Overcard grammar. `discoverable`, `deckable`, `owned`, `joinable`, `entitled`, and `commerce_eligible` remain independent. The Build Week fixture is source-only, non-sellable, has zero offers, and produces a non-canonical `hapa.catalog-convergence-portal-result.v1` evidence Card without creating another Return Card head.

## Evidence

- Focused domain/subscriber tests: 5 passed, 0 failed.
- Browser proof: 24 checks passed with pinned revision 2, source head 3, safe Builder handoff, locked Join, `p2p_joined: false`, and `external_writes: 0`.
- Visual evidence: `docs/audits/assets/2026-07-18/stargate-convergence-portal/stargate-convergence-arrival.png`.
- Avatar Builder counterpart: `docs/audits/2026-07-18-stargate-catalog-return.md`.

The unrelated full Catalog suite still contains a historical hard-coded Avatar Builder item-census expectation that now differs from the live source count. That pre-existing source-drift failure is not represented as a Convergence Portal regression.
