# Hapa Reseller Channel Economics

HCAT-651 converts reseller and marketplace gross sales into fee-adjusted contribution. Exact order lines preserve marketplace fees, fulfillment, advertising, landed cost, returns, defects, payouts, payout timing, sourced placement, buy-box share, currency, freshness, truth class, and result cells.

Observed, modelled, and missing facts remain distinct. Contribution computes only when all required cost facts exist. Missing facts stay explicit and exclude that line from comparable totals without hiding its gross sales or independently reconciled payout. Payout equals gross sales less marketplace fees and returns.

The Payout Waterfall Console provides channel/currency context, comparable readouts, channel cards, gross-to-contribution waterfall, truth-labelled cost ledger, payout timeline, placement/buy-box panel, resident dossier, five representations, eight operational states, and evidence seals.

Tenant, reseller role, row, currency, fact truth, payout basis/reconciliation, placement rates, citations, and selection fail closed. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-reseller-channel-economics.test.mjs` and `npm run payout-waterfall:web-smoke` for contract and rendered proof.
