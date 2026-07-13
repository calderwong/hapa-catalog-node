# .hapaCatalog Feature Guide — verification record

Date: 2026-07-12  
Authority effect: none  
External writes: 0

## Delivered

- Searchable in-app **Guide** node in the Control navigation group.
- Ten task-oriented chapters covering orientation, the Card model, Storefront, Deck/Equip, commerce/Owned, catalog operations, planning, analytics, agents/governance, and health/safety.
- Buyer, Operator, Analyst, and Reviewer quick-start paths that launch the relevant application node.
- Resident chapter dossier with concise operating facts and explicit authority boundary.
- Comprehensive Markdown reference and printable/offline HTML handbook.
- Responsive, reduced-motion, forced-colors, keyboard, and accessible-name treatment.

## Verification

- `node --check web/app.js` — pass.
- `node --test test/feature-guide-contract.test.mjs` — 1/1 pass.
- `npm run guide:web-smoke` — pass: 10 chapters, 4 quick starts, search, printable route, ARIA tree, 820 px and 390 px layouts, zero external writes.
- Printable guide HTTP route — 200.
- Console/page errors during the final smoke — 0.

## Evidence

- Screenshot: `docs/audits/assets/2026-07-12/hapa-catalog-feature-guide.png`
- Canonical reference: `docs/HAPA_CATALOG_FEATURE_GUIDE.md`
- Printable guide: `docs/hapa-catalog-feature-guide.html`
