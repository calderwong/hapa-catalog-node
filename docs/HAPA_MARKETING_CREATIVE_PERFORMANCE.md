# Hapa Marketing and Creative Performance

HCAT-640 connects spend, impressions, clicks, conversions, acquired customers, attributed revenue, total revenue, creative frequency, geography, connector health, and stock exposure without treating attribution as causality.

## Metric and evidence contract

- CTR, CPC, CPM, CAC, ROAS, and MER derive from explicit campaign facts and retain minor-currency precision.
- Incremental revenue is eligible only with an experiment, holdout, and named method. Otherwise the causal beam stops with a null incremental value and an explicit reason.
- Missing and stale connectors remain visible. They do not silently inherit healthy status.
- Fatigue and stock constraints are product/campaign-specific and remain joined to geography and audience.
- Image and video creatives are identified by media type; video previews remain muted and never autoplay audio.
- No campaign, spend, catalog, or external write authority is exposed.

## Campaign Signal Deck

The view orders connector context, portfolio KPIs, campaign/creative cards, spend-to-outcome evidence beam, fatigue multiples, geography/stock overlay, formulas, resident evidence dossier, governance seal, and five equivalent representations. Selecting a campaign synchronizes every layer. Attribution/incrementality switching changes truth presentation without changing source facts.

Run `node --test test/analytics-marketing-creative-performance.test.mjs`, `npm run pages:build`, and `npm run analytics:campaign-signal-smoke` for semantic, rendered, responsive, accessibility, static, and zero-write proof.
