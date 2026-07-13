# Shared Human/AI Insight Objects — HCAT-658

## Outcome

`.hapaCatalog` now has one durable cited insight contract for humans and agents. An insight freezes the actor, semantic query snapshot and fingerprint, selected result cells, interpretation class and text, caveats, assignment, lifecycle status, citations, and source context. Both actor types append events through the same discussion and follow-through schema.

## Contract and lifecycle

- Contract: `hapa.analytics.shared-insight.v1`
- Actor types: `human`, `agent`
- Events: annotation, reply, assigned, acknowledged, resolved, reopened
- Status changes are advisory and append-only in the discussion ledger.
- Review/evaluation grants no business authority, executes no action, and does not block unrelated safe work.
- Snapshot-to-current comparison reports changed, unchanged, and missing cells without mutating either side.
- Citations must resolve to a frozen selected cell and retain its formula reference, truth class, evidence receipt, value, and observation time.

## Product surface

- API: `/v1/analytics/shared-insights`, item, event, compare, and contract routes.
- UI: `/web/shared-insight-dossier.html`
- Citation focus illuminates the exact frozen cell and updates a resident evidence dossier.
- Human and agent speaker hues remain stable in the conversation braid.
- Assignment rail supports assign, acknowledge, resolve, and reopen.
- Visual, narrative, table, JSON, and explain faces share the same object.

## Verification

- Persistence test proves shared Human/AI schema, cited replies, full lifecycle, deterministic event order, advisory non-blocking policy, snapshot comparison, and rejection of citations outside the selected-cell set.
- Rendered smoke proves desktop, tablet, 390 px, 200% zoom, keyboard, screen-reader structure, high contrast, reduced motion, five representations, eight operational states, citation focus, lifecycle controls, comparison, zero console errors, and zero external writes.
- Static evidence: `docs/audits/assets/2026-07-11/shared-insight-dossier/`.
