# HCAT-639 Cohort Constellation Re-audit

Date: 2026-07-11

## Outcome

The Cohort Constellation delivers privacy-gated retention, RFM, category migration, customer frequency and AOV, lifetime contribution, refunds, and returns from one explicit eligible population. Policy evaluation precedes metric and UI construction: undersized and sensitive cohorts retain only a label, population, threshold, and suppression reason while protected values, stable cells, and identities are absent from domain results, DOM, accessibility output, tables, JSON, screenshots, and placeholders.

## Visual review refinements

The 1440px review confirmed readable cohort-age scanning, unmistakable locked/denied states, linked migration and contribution evidence, and a stable resident dossier. The final polish separated the retention title from its eligibility label and the policy-detail label from pseudonymous IDs. A 200% zoom defect discovered by the browser gate was corrected with a wrapped metric header and independently scrollable heatmap, retaining every focus target without document overflow.

## Evidence

- Contract tests: `node --test test/analytics-customer-cohort.test.mjs` — 4/4 passing.
- Rendered proof: `npm run cohort:web-smoke` — 32 checks passing.
- Desktop: `docs/audits/assets/2026-07-11/cohort-constellation/cohort-constellation-desktop.png`.
- Mobile: `docs/audits/assets/2026-07-11/cohort-constellation/cohort-constellation-mobile.png`.
- Interaction: cohort keyboard traversal, retention/value/refund switching, RFM selection, basis and age changes, period compare, eligible-detail inspection, and proposal boundary pass.
- Resilience: eight states, five twins, ARIA snapshot, dialog focus restoration, forced colors, reduced motion, tablet, 390px, true 200% zoom, static parity, and no console errors pass.
- Privacy: protected fixture strings are explicitly asserted absent from visible text, JSON/table twins, and accessibility tree.
- Effects: operational writes 0; configuration writes 0; external writes 0; execution authority none.
