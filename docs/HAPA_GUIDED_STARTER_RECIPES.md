# Hapa Guided Starter Recipes

The Storefront Recipes destination implements `hapa.guided-starter-build.v1` as an explainable, deterministic first-build experience.

The gallery contains Foundation Nine, Avatar Loadout, Protocol Stack, Scene Cast, Tarot-linked Reading, Hell Week Run, and Free Build. Every recipe declares a goal, story brief, ordered roles, curator, version, source-membership rule, validation gaps, and zero automatic cart or source effects.

Suggestions are ordered by source family, Card name, then stable identity. Every selected Card says why it fits. Valid substitutes match the same role and show an explicit before/after diff; price, stock, popularity, and input array order never rank the composition.

The ordered experience is Recipe gallery → goal/story brief → slot path → suggested Card hand → resident reason/substitute inspector → preview build → create buyer-local composition. Avatar Loadout seeds the Equip Chamber; other recipes create a named buyer Deck with a recipe relation. Both paths keep the cart unchanged.

The domain contract lives in `src/domains/guided-starter-recipes.mjs`. It exposes complete/gap validation, substitutes, editability, and explicit effects: cart mutation false, source mutation false, Avatar Builder writes 0, canon assertion false, entitlement creation false, and external writes 0.

Verification:

- `node --test test/guided-starter-recipes.test.mjs`
- `node scripts/guided-starter-recipes-web-smoke.mjs`

Rendered evidence is under `docs/audits/assets/2026-07-11/guided-starter-recipes/` for desktop, resident inspector, 390px, forced colors, reduced motion, keyboard operation, five representations, and zero console errors.
