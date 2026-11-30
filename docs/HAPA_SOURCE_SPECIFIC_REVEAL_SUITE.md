# Hapa Source-Specific Reveal Suite

The Storefront Reveal destination implements `hapa.source-specific-reveal-suite.v1` as five bounded experiences driven by read-only source authority:

- Hell Week Forge unfolds parent artifact, forge run, source set, Card, typed child/derivation evidence, and evolution state from the 1,941-record Hapa Dev Proto projection.
- Avatar Fitting Chamber presents a qualified Avatar identity, six canonical compatibility hardpoints, and its actual media inventory.
- Scene Portal uses the 224-Scene graph, explicit place/episode/volume context, cast edges, 4,956 source assets, and filled/open media slots.
- A projected `stargate_context` Return Card can extend Scene Portal into the `hapa.catalog.stargate-convergence-portal.v1` living dossier. Its finite eight-beat reveal places the source Card at the center of its ordered Formation, then exposes source Scene identity, safe commitments, purpose/privacy, append-only activity, exact revision, Catalog cursor, and freshness without restoring a connection.
- Tarot Correspondence Table uses the real Hapa Tarot source deck and set, declared member order, arcana/orientation, and typed Avatar/Item links.
- Deterministic Deck/Set Reveal fans declared members in source order and explicitly states that the source deck/set is browse-only.

Every reveal provides Play, Pause, Skip, Restart, Previous, Next, and direct keyboard traversal. Each evidence beat lasts 520ms inside the required 400–700ms bound. Sequences end after their final beat, cause no layout shift, and render their complete semantic result before motion. Reduced motion jumps directly between states; reduced data retains static identity and evidence.

The experience never shuffles, implies a paid pack, invents a bundle, infers rarity, or creates commerce. Missing source art receives a labeled static fallback. Source-only Scene, Tarot, and Deck/set identities keep commerce actions disabled, while a qualified Avatar or Hell Week commerce projection may open its dossier, comparison, Equip, or one exact cart line.

The Convergence Portal keeps `discoverable`, `deckable`, `owned`, `joinable`, `entitled`, and `commerce_eligible` independent. A Return Card is discoverable and buyer-locally deckable but is not owned, sellable, entitled, or joinable. Preview composes the sealed scene as `restore_disconnected`; Request Gate Pass and Join Stargate remain separate disabled controls until a later resolver supplies a fresh verified Pass and the local human consents. The portal presses a non-canonical, source-only `hapa.catalog-convergence-portal-result.v1` evidence Card and never creates a second Return Card head.

Cross-surface access:

- API: `GET /v1/storefront/source-reveals`
- API: `GET /v1/overwind/cards/{card_id}/convergence-portal?expected_revision=N`
- CLI: `hapa-catalog storefront source-reveals`
- CLI: `hapa-catalog overwind convergence-portal --card-id <global-id> --expected-revision <n>`
- UI: Storefront → Reveal
- UI: `?view=storefront&storefront=convergence&stargate=<global-id>&revision=<n>`

Verification:

- `node --test test/source-specific-reveal-suite.test.mjs test/source-specific-reveal-parity.test.mjs`
- `node scripts/source-specific-reveal-suite-web-smoke.mjs`
- `node --test test/stargate-convergence-portal.test.mjs`
- `node scripts/stargate-convergence-portal-web-smoke.mjs`

Rendered evidence is under `docs/audits/assets/2026-07-11/source-specific-reveal-suite/` for Forge, Avatar, Scene, Tarot, tablet, 200% text, 390px, keyboard, finite playback, reduced data/motion, forced colors, source-art fallbacks, and zero console errors.

Isolated Convergence fixture evidence is written to `docs/audits/assets/2026-07-18/stargate-convergence-portal/`. It proves the visual and interaction contract with `p2p_joined: false` and `external_writes: 0`; it is not live-network evidence.
