# Hapa Build Comparator and Exact Cart Diff

The Storefront Build Diff destination implements `hapa.build-comparator-cart-diff.v1` for Deck-to-Deck, loadout-to-loadout, and recipe-to-build comparisons.

Two compositions align through explicit slot keys or stable role occurrence. Signed rows distinguish added, removed, changed, substituted, and unchanged members while preserving input order when price or stock refreshes. Validation differences remain separate from offerability.

The ordered surface is sticky build headers → role/member diff → resident consequence inspector → coverage/compatibility and source/canon/media/rights/price-truth matrix → offerability/ownership ledger → exact cart line preview.

Every aligned member receives exactly one ledger state:

- `offerable`: a qualified exact offer exists; only after-build members are cart eligible;
- `owned`: supplied ownership evidence prevents a duplicate proposal;
- `source_only`: source identity remains visible without a qualified commerce projection;
- `equip_only`: a local equip placement has no commerce handoff;
- `unavailable`: no currently qualified exact offer exists;
- `substituted`: a changed role remains under explicit replacement review.

The cart preview contains independently selectable product and offer IDs, quantity one, exact fixture-reference price truth, and no bundle offer or discount. Adding selected lines invokes the existing local test cart one line at a time. It does not create a purchase, mutate a source, assert canon, create an entitlement, or write externally.

Verification:

- `node --test test/build-comparator.test.mjs`
- `node scripts/build-comparator-cart-diff-web-smoke.mjs`

Rendered evidence is under `docs/audits/assets/2026-07-11/build-comparator-cart-diff/` for desktop, exact cart preview, tablet, 200% text, 390px, keyboard, semantic landmarks, reduced data/motion, forced colors, and zero console errors.
