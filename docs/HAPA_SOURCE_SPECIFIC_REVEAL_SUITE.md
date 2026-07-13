# Hapa Source-Specific Reveal Suite

The Storefront Reveal destination implements `hapa.source-specific-reveal-suite.v1` as five bounded experiences driven by read-only source authority:

- Hell Week Forge unfolds parent artifact, forge run, source set, Card, typed child/derivation evidence, and evolution state from the 1,941-record Hapa Dev Proto projection.
- Avatar Fitting Chamber presents a qualified Avatar identity, six canonical compatibility hardpoints, and its actual media inventory.
- Scene Portal uses the 224-Scene graph, explicit place/episode/volume context, cast edges, 4,956 source assets, and filled/open media slots.
- Tarot Correspondence Table uses the real Hapa Tarot source deck and set, declared member order, arcana/orientation, and typed Avatar/Item links.
- Deterministic Deck/Set Reveal fans declared members in source order and explicitly states that the source deck/set is browse-only.

Every reveal provides Play, Pause, Skip, Restart, Previous, Next, and direct keyboard traversal. Each evidence beat lasts 520ms inside the required 400–700ms bound. Sequences end after their final beat, cause no layout shift, and render their complete semantic result before motion. Reduced motion jumps directly between states; reduced data retains static identity and evidence.

The experience never shuffles, implies a paid pack, invents a bundle, infers rarity, or creates commerce. Missing source art receives a labeled static fallback. Source-only Scene, Tarot, and Deck/set identities keep commerce actions disabled, while a qualified Avatar or Hell Week commerce projection may open its dossier, comparison, Equip, or one exact cart line.

Cross-surface access:

- API: `GET /v1/storefront/source-reveals`
- CLI: `hapa-catalog storefront source-reveals`
- UI: Storefront → Reveal

Verification:

- `node --test test/source-specific-reveal-suite.test.mjs test/source-specific-reveal-parity.test.mjs`
- `node scripts/source-specific-reveal-suite-web-smoke.mjs`

Rendered evidence is under `docs/audits/assets/2026-07-11/source-specific-reveal-suite/` for Forge, Avatar, Scene, Tarot, tablet, 200% text, 390px, keyboard, finite playback, reduced data/motion, forced colors, source-art fallbacks, and zero console errors.
