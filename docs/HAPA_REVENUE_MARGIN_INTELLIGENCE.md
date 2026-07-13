# Hapa Revenue and Margin Intelligence

HCAT-631 derives gross revenue from units and list price, then reconciles discounts, returns, net revenue, fees, COGS, fulfillment, gross margin, contribution, and matched payout evidence for exact order lines. Current and prior order-line-period facts also decompose gross change into price, volume, and interaction mix.

The Value Cascade presents gross/net/contribution headlines, a signed waterfall, price/volume/mix bridge, comparable dimension rail, exact contributor ledger, payout reconciliation, resident source dossier, five representations, eight operational states, and evidence seals. Role, channel, geography, brand, category, offer, and SKU drills use one currency and period grain.

Tenant, finance role, row, currency, grain, dimensional identity, revenue, payout, citation, and selection checks fail closed. Mixed currency or incompatible grain never enter a comparable result. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-revenue-margin.test.mjs` and `npm run value-cascade:web-smoke` for contract and rendered proof.
