# HCAT-651 Payout Waterfall Console — rendered re-audit

Date: 2026-07-12  
Surface: `web/payout-waterfall-console.html`  
Contract: `hapa.analytics-reseller-channel-economics.v1`

## Outcome

The Payout Waterfall Console explains reseller channel economics beyond gross marketplace sales. Marketplace fees, fulfillment, ads, landed cost, returns, defects, contribution, payouts, payout timing, placement, buy-box share, truth class, missing facts, and exact order-line evidence remain visible and reconciled.

## Visual and usability findings

- Amazon and Walmart form the comparable mixed-truth scope: $18,000 gross collapses through $13,050 of labelled costs to $4,950 contribution and $14,800 matched payouts.
- TikTok remains a dashed, explicit missing-fact channel. Its contribution reads “unavailable,” never zero; gross sales, payout, placement, and buy-box evidence remain inspectable.
- The first visual pass exposed a truth-toggle mismatch: “observed only” changed the label while retaining Amazon's modelled ad cost and mixed-scope totals.
- Observed-only mode now contracts the entire console to Walmart: $8,000 gross, $2,550 contribution, $6,800 payout, 10-day timing, two excluded lines, and an observed-only signed waterfall. Amazon becomes visibly dashed/excluded until modelled costs are restored.
- Channel selection synchronizes cards, cost ledger, placement, payout timeline, comparability, exact truth labels, evidence cells, and resident dossier.
- The 390px view preserves the ordered signed waterfall, truth symbols, missing-fact boundary, payout chronology, and dossier. Tablet, true 200% zoom, forced colors, reduced motion, keyboard traversal, and visible focus pass without document overflow.

## Formula and comparability proof

- Contribution = gross − marketplace fees − fulfillment − ads − landed cost − returns − defect cost.
- Payout = gross − marketplace fees − returns and reconciles independently even when another contribution input is missing.
- Observed, modelled, and missing facts remain distinct; missing facts carry no numeric value.
- Tenant, role, row, currency, fact truth, payout basis/reconciliation, placement rate, citations, and selection fail closed.

Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-12/payout-waterfall-console/payout-waterfall-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-12/payout-waterfall-console/payout-waterfall-mobile.png`
- Domain tests: `test/analytics-reseller-channel-economics.test.mjs`
- Rendered smoke: `scripts/payout-waterfall-console-web-smoke.mjs`
