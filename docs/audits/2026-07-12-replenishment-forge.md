# HCAT-644 · Replenishment Forge

Status: verified local evidence · 2026-07-12

Replenishment Forge connects demand, safety stock, reorder quantity, supplier timing, need-by risk, service targets, open-to-buy, and capital envelopes while retaining the complete purchase-order state vocabulary: proposed, approved, committed, confirmed, received, and cancelled.

Canonical, upside, and downside scenarios recalculate reorder units and capital together against one locked actual digest. Purchase-order facts remain identical across scenarios. Confirmed-late timing is distinct from a watch condition. Proposal handoff creates only a review receipt with authority `none`; it cannot create a PO, transition a PO, commit capital, contact a supplier, mutate inventory, or write externally.

The alternative-scenario editor is versioned rather than in-place. It accepts explicit demand and safety-stock assumptions, emits a parent-linked `scenario:*:v2`, and redraws reorder units, service, and open-to-buy while retaining the byte-identical actual digest and purchase-order ledger. Canonical assumptions fail closed. The editor endpoint requires `purchasing:write`, but its receipt still has no operational or external authority.

Verification:

- Domain and failure-boundary tests: `test/analytics-replenishment-purchasing-planning.test.mjs`.
- Rendered proof: 28 checks for scenario comparison, capital/service summary, planning timeline, proposal deck, six-state non-draggable PO rail, need-by board, exact dossier, zero-write handoff, five representations, operational states, desktop, tablet, mobile, 200% zoom, keyboard/screen-reader structure, forced colors, and reduced motion.
- Scenario-editor proof: 9 browser checks for an upside-to-v2 assumption revision, recalculated capital, unchanged actual digest, unchanged PO states, explicit selected version, zero PO mutations, and zero external writes (`scripts/replenishment-scenario-editor-smoke.mjs`).
- Static evidence: `docs/replenishment-forge.html`.
- Rendered assets: `docs/audits/assets/2026-07-12/replenishment-forge/`.
- Effects: zero PO-state mutations, inventory mutations, capital commitments, supplier contacts, and external writes.
