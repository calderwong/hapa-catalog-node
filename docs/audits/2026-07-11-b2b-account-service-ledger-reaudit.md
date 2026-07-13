# HCAT-647 B2B Account Service Ledger — rendered re-audit

Date: 2026-07-11  
Surface: `web/b2b-account-service-ledger.html`  
Contract: `hapa.analytics-b2b-account-service.v1`

## Outcome

The Account Service Command Deck now presents authorized wholesale account service, delivery promises, fill and allocation, contribution, terms, credit exposure, exceptions, and evidence as one coordinated operating view. The rendered page passed contract, privacy, interaction, keyboard, accessibility-tree, static-parity, responsive, forced-colors, reduced-motion, true 200% zoom, and console-error checks with zero operational or external writes.

## Visual and usability findings

- The first visual pass exposed selection drift: choosing South updated the dossier and labels while the service-promise ribbon and profitability/credit waterfall retained North values and risk styling.
- Selection now updates ordered, allocated, backorder, requested, confirmed, receipt, revenue, contribution, credit-used, exposure, margin note, late-delivery connector, and risk treatments atomically.
- A rendered regression asserts South's complete cross-view state (`100`, `100%`, `0`, on-time delivery, `$18k`, `$5.4k`, `$20k`, `$0`) and the absence of North risk markers.
- The 720px true-zoom layout now reflows the promise steps vertically without horizontal document overflow. The 390px mobile view remains readable and preserves the operational hierarchy.
- The desktop hierarchy makes service state scannable without removing exact text: policy context and KPIs lead, the account matrix controls the active dossier, the promise path and economics explain the service outcome, and the policy/evidence seals close the view.

## Privacy and authority proof

- Two accounts are visible; one minimum-cohort account and one other-tenant row are suppressed before metrics.
- Protected values, cells, and exceptions are absent from the DOM, accessibility tree, and all five twin faces.
- Allocation and credit review controls create proposals only; execution authority is `none`.
- Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-11/b2b-account-service-ledger/b2b-account-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-11/b2b-account-service-ledger/b2b-account-mobile.png`
- Domain tests: `test/analytics-b2b-account-service.test.mjs`
- Rendered smoke: `scripts/b2b-account-service-ledger-web-smoke.mjs`
