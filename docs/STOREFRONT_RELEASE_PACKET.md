# Hapa Card Storefront — Lovable v1 Release Packet

## Release Scope

Board tranche: `HCAT-460..HCAT-495` · 36 tasks · target: complete prospective-buyer Hapa Card eCommerce journey.

## Completion Matrix

| Board range | Delivered evidence |
| --- | --- |
| HCAT-460–465 · Architecture/contracts | Baseline audit, two-mode/one-truth architecture, sanitized projection, availability/pricing, session/cart state, checkout/order/receipt/entitlement schemas in `src/domains/storefront.mjs` and SQLite migration. |
| HCAT-466–473 · Visual discovery/PDP | Premium NeonBlade buyer shell, editorial home, category paths, URL filters/sort/paging, art-led Cards, accessible media gallery, and offer/license selection in `web/app.js` and `web/styles.css`. |
| HCAT-474–477 · Decision support | Four-Card matrix, deterministic recommendation reasons, three-line no-fake-discount bundle, wishlist, and recently viewed state. |
| HCAT-478–485 · Cart/checkout/orders | Revalidating cart, price/license/inventory issues, minimal identity form, fixture totals, deterministic payment scenarios, idempotent transaction, receipt, entitlement library, persistent failure recovery. |
| HCAT-486–493 · Trust/quality/intelligence | Availability states/local reminder, four-party/provenance truth, keyboard/alt/focus/zoom/reduced-motion coverage, desktop/tablet/mobile layouts, lazy media, bounded 48-card pages, local funnel events, deep links, and read-only static showcase. |
| HCAT-494–495 · Verification/release | API/CLI parity, security/privacy checks, core/API/static tests, rendered browser journey, Electron BrowserWindow probe, five screenshots, documentation, Grade A re-audit, and append-only board evidence. |

## Verification Commands

```bash
npm test
npm run web:e2e
npm run desktop:smoke
npm run performance:smoke
npm run screenshots:storefront
npm run pages:storefront
npm run pages:smoke
```

## Acceptance Truth

- Catalog: 2,021 Hapa Card products, 4,042 offers, 7,915 typed media units in the accepted fixture corpus.
- Buyer UI: source-backed art where accessible, intentional fallback where unavailable, explainable recommendations, and exact offer/license state.
- Payment: deterministic local test adapter only; no payment secret; zero external financial writes.
- Orders: transactional, idempotent, locally auditable, and linked to exact reservations and entitlements.
- Static: read-only browse/compare showcase; no cart, checkout, order, or entitlement mutation.
- Human gate: none blocks implementation; no production/external claim is inferred from fixture proof.
