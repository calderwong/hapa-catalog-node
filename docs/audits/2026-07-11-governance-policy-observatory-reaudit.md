# HCAT-664 Governance Policy Observatory Re-audit

Date: 2026-07-11

## Outcome

The Analytics Governance contract and Policy Observatory now apply one actor-bound decision to queries, dashboards, and exports. Ten gates cover tenant, role, sphere, row, field, sensitive dimension, pseudonymous identity, minimum cohort, metric lifecycle, and operation permission. Allowed exports are exact projections of authorized rows, fields, and cells. Denials return no plan, result, or export and instead carry redacted reasons, safe alternatives, and a deterministic actor-bound audit event.

## Visual review refinements

The 1440px review confirmed that the authority circuit, allow/deny redundancy, flight recorder, policy matrix, lifecycle rail, and resident dossier can be read without specialist interpretation. The final pass extended the recorder and matrix panels to the resident evidence depth, removing an unframed dead bay. The browser gate also discovered and corrected true-200%-zoom overflow by changing the ten-gate circuit to two columns and containing the policy matrix as an independent scroll region at the tablet breakpoint.

## Evidence

- Domain/API/privacy proof: `node --test test/analytics-governance.test.mjs test/analytics-customer-cohort.test.mjs test/analytics-api-surface.test.mjs` — 14/14 passing.
- Rendered proof: `npm run governance:web-smoke` — 34 checks passing.
- Desktop: `docs/audits/assets/2026-07-11/governance-policy-observatory/governance-observatory-desktop.png`.
- Mobile: `docs/audits/assets/2026-07-11/governance-policy-observatory/governance-observatory-mobile.png`.
- Denial journeys: restricted field, minimum cohort, raw identity, and deprecated metric each prove one failed gate, no plan/result/export, redacted receipt, alternatives, and actor-bound audit evidence.
- Accessibility/resilience: gate and event operation, five twins, eight states, dialog focus return, screen-reader snapshot, forced colors, reduced motion, tablet, 390px, true 200% zoom, static parity, no protected identity strings, and no console errors pass.
- Effects: operational writes 0; configuration writes 0; filesystem writes 0; external writes 0.
