# HCAT-631 Value Cascade — rendered re-audit

Date: 2026-07-12  
Surface: `web/value-cascade.html`  
Contract: `hapa.analytics-revenue-margin.v1`

## Outcome

The Value Cascade explains revenue and margin from exact order-line facts rather than presenting a single total. Gross revenue, discounts, returns, net revenue, fees, COGS, fulfillment, gross margin, contribution, payout, price, volume, mix, dimensions, and source cells remain reconciled and selectable.

## Visual and usability findings

- The desktop hierarchy leads from six finance readouts into the signed waterfall, price/volume/mix decomposition, comparable dimension rail, exact contributor ledger, and resident payout/source dossier.
- Activating the net reverse highlights net and contribution anchors while retaining every intervening signed component; the status now explicitly names the reverse-to-contributors state.
- Selecting an order line updates its gross-to-contribution arithmetic, role/channel/geography/brand/category/offer/SKU dimensions, payout match, source cells, and dossier together.
- The first responsive gate exposed nested grid min-content leaks in the waterfall and P/V/M panels at true 200% zoom. Grid tracks now use explicit `minmax(0, 1fr)` containment through the layout, work, waterfall, and comparison layers.
- The 390px view turns the waterfall into an ordered signed ledger and retains a horizontally contained dimension rail, full contributor ledger, dossier, recovery actions, and representation twins.
- Forced colors, reduced motion, keyboard traversal, visible focus, tablet, 390px, and true 200% zoom are verified without document overflow.

## Formula and comparability proof

- Gross revenue = units × unit list price.
- Net revenue = gross − discounts − returns.
- Gross margin = net − COGS. Contribution = gross margin − fees − fulfillment.
- Price + volume + interaction mix equals observed gross change exactly.
- Payout equals net revenue − fees for each exact order line; observed payout variance is zero.
- Mixed tenant, currency, period grain, dimensions, revenue, payout, citations, and selection fail closed with typed errors.

Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-12/value-cascade/value-cascade-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-12/value-cascade/value-cascade-mobile.png`
- Domain tests: `test/analytics-revenue-margin.test.mjs`
- Rendered smoke: `scripts/value-cascade-web-smoke.mjs`
