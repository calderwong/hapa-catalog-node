# Hapa Design Audit — Storefront Master Designer, Usability, and Aesthetic Pass (2026-07-10)

Auditor: Codex · Standard: HAPA_DESIGN_SYSTEM.md v1.3 · Scope: prospective-buyer Storefront appended to `.hapaCatalog`

## Outcome

The existing Card Shop is a capable internal commerce-data console, not a complete eCommerce storefront. It exposes source-backed products, multiple offers, inventory, ownership, taxonomy, and truth classes, but it leads with operator-only generation controls and has no consumer navigation, visual product storytelling, compare state, recommendations, cart, checkout, order, receipt, or entitlement journey.

The Storefront should be a distinct buyer mode sharing the canonical Hapa Card product, offer, party, media-inventory, and taxonomy contracts. It must never duplicate commerce truth or expose operator controls. Its visual thesis is **“a premium card atelier inside the NeonBlade universe”**: cinematic art and discovery in front, exact license/availability/provenance truth one layer beneath, and calm transactional clarity through checkout.

## Scorecard

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Buyer Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Existing Card Shop as buyer storefront | 2 | 1 | 1 | 0 | 1 | 5/10 | C |

## Pass 1 — Master Designer / Experience Architecture

- [P1] A Storefront mode and information architecture are absent. The sole commerce entry is `Card Shop`, embedded among management nodes (`web/index.html:138-145`), so a buyer lands inside an operator console rather than a coherent shop.
- [P1] Operator generation/import/regeneration controls lead the current hero (`web/app.js:812-815`). These must stay in Card Shop and never appear in Storefront.
- [P1] The grid is data-dense but artless. Product tiles render source, stock, text, media counts, category, and price with no product media (`web/app.js:866-875`), preventing emotional discovery and visual comparison.
- [P1] The resident Inspector is shaped for operational provenance, not a product-detail journey (`web/app.js:878-889`). Storefront needs shareable product detail, media gallery, offers, license fit, recommendations, and purchase actions.
- [P1] No cart, checkout, order, payment-adapter, receipt, or digital-entitlement contract exists in the current Storefront surface.

## Pass 2 — Usability / Decision Confidence

- [P0] A prospective buyer cannot add a product to cart, edit quantity/license, validate availability, or complete checkout.
- [P1] Filtering exists but is limited to source/category/media/availability/collection (`web/app.js:822-829`); consumer search needs intent-led collections, price/format/license facets, useful sorting, active filter chips, result counts, pagination, and empty-state recovery.
- [P1] Multiple offers are visible only after inspection and cannot be compared or selected (`web/app.js:885-886`). Offer differences must be legible before commitment.
- [P1] There is no compare tray or normalized comparison matrix for price, license, seats, media formats, collection, inventory, ownership, and provenance.
- [P1] There are no explainable recommendations, bundles, related Cards, recently viewed items, wishlist, or back-in-stock path.
- [P0] Checkout must preserve price, availability, seller, license, tax/fee, idempotency, and fulfillment truth at each step; errors must be persistent and recoverable without duplicate orders.

## Pass 3 — Aesthetic / Lovability and Wow

- [P1] Product tiles use attractive NeonBlade surfaces but are still compact operator records rather than 5:7 collectible Hapa Cards (`web/styles.css:2095-2109`). Storefront Cards need art windows, rarity/collection identity, availability state, live titles, price, and fast actions.
- [P2] Current commerce typography remains too small for a premium shopping experience: metadata frequently uses 8–9px and product descriptions 9px (`web/styles.css:2078-2109`).
- [P2] Interaction motion is limited to hover lift and a loading spinner (`web/styles.css:2098`, `web/styles.css:2111`). Storefront needs intentional entering, selected, channeling, triumphant add-to-cart, and reduced-motion equivalents.
- [P1] A cart drawer, compare tray, checkout stepper, order-success reveal, and product media lightbox need a coherent NeonBlade consumer grammar with quiet transactional hierarchy.
- [P1] Desktop, tablet, and mobile must each preserve selection-to-detail visibility and keep cart/checkout consequences immediately visible.

## Design Direction

1. **Two modes, one truth:** Card Shop remains the internal operator surface; Storefront is the buyer surface. Both read the same product/offer/inventory contracts.
2. **Discovery first:** editorial collections, art-led 5:7 Cards, useful search, transparent availability, explainable recommendations.
3. **Decision confidence:** compare products and offers; expose seller, license, seats, formats, inventory, provenance, and price truth in plain language.
4. **Calm checkout:** reduce visual intensity while the buyer enters information; keep totals, license, fulfillment, and retry state resident.
5. **Local-safe commerce:** use a deterministic test payment adapter by default. No external charge or message occurs without an explicitly configured provider.
6. **Agent-readable state:** search, recommendations, cart, checkout, order, and fulfillment remain addressable objects with API/CLI parity and auditable events.

## Verification Standard

- Rendered buyer journeys: discover → search/filter → product detail → compare → recommendation → cart → checkout → order → receipt/entitlement.
- Desktop 1440×1000, tablet 1024×900, and mobile 390×844 screenshots.
- Keyboard-only completion, screen-reader names/states, AA contrast, 200% zoom, complete reduced-motion fallback.
- Inventory/price revalidation, idempotent order commit, recoverable decline/stale-price/out-of-stock paths, and zero external writes under the test adapter.
- API, CLI, web, Electron, and static read-only truth boundaries documented and tested.
