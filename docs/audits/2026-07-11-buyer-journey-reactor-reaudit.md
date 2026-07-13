# HCAT-636 Buyer Journey Reactor Re-audit

Date: 2026-07-11

## Outcome

The Buyer Journey Reactor now provides a governed ecommerce path from impression to entitlement at both event and item grain. Ten canonical stages reconcile entered, advanced, abandoned, and excluded populations while preserving revenue, lost-revenue exposure, truth, freshness, owner, stable result cells, and canonical drill paths. Seven allowlisted dimensions support analysis without changing the underlying stage contract.

## Visual review

The 1440px pass confirmed a legible left-to-right survival route, redundant fallout labels, explicit stale checkout and mixed entitlement signals, and a resident dossier that tracks exact selected cells. The final polish pass converted the dead bay below the friction radar into a restrained, decorative exposure waveform so the analysis canvas remains balanced without adding ungoverned facts.

## Evidence

- Domain contract: `node --test test/analytics-buyer-journey.test.mjs` — 4/4 passing.
- Rendered verification: `npm run buyer-journey:web-smoke` — 29 checks passing.
- Static build: `npm run pages:build` — live assets copied to `docs/`.
- Desktop: `docs/audits/assets/2026-07-11/buyer-journey-reactor/buyer-journey-desktop.png`.
- Mobile: `docs/audits/assets/2026-07-11/buyer-journey-reactor/buyer-journey-mobile.png`.
- Accessibility and resilience: keyboard stage traversal, dialog focus restoration, semantic snapshot, forced colors, reduced motion, tablet, 390px, true 200% zoom, and overflow checks pass.
- Privacy: the small New West cohort discloses suppression and threshold only; protected conversion, revenue, and cells never enter the compiled result.
- Effects: operational writes 0; configuration writes 0; external writes 0; proposal execution authority none.
