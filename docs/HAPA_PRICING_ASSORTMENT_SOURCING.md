# Hapa Pricing, Assortment, and Sourcing Intelligence

The HCAT-652 contract joins price history and parity, market signals, MAP, commerce rights, source availability, landed margin, lifecycle, assortment gaps, and cannibalization into one read-only decision surface.

## Decision contract

- SKU and source facts retain exact identities, timestamps, units, currency, market, and evidence cells.
- A source is eligible only when stock, rights, geography, channel, and lifecycle gates all pass.
- Landed margin is unavailable rather than guessed when no eligible source exists.
- Scenarios are reversible projections. They disclose assumptions, evidence freshness, authority, and every failed gate.
- Recommendations can be staged locally but never execute purchasing, pricing, catalog, or operational writes.

## Assortment Forge

The rendered flow is deliberately ordered: market context → risks and opportunities → assortment quadrant → price history and ladder → source/MAP/rights gates → reversible ghost SKU → recommendation dossier. Visual, narrative, table, JSON, and explain faces preserve the same governance seal.

The proof surface is available at `web/assortment-forge.html` and in the static demo at `docs/assortment-forge.html` after `npm run pages:build`.

## Verification

Run `node --test test/analytics-pricing-assortment-sourcing.test.mjs` and `npm run assortment-forge:web-smoke`. The browser proof covers source/SKU/scenario synchronization, blocked staging, keyboard traversal, five faces, eight operating states, responsive and 200% zoom behavior, high contrast, reduced motion, static parity, and zero writes.
