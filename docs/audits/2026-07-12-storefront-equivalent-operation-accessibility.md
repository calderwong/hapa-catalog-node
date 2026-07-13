# HCAT-595 — Storefront Equivalent Operation Accessibility

Status: verified local implementation  
Authority: buyer-local UI only; source Cards, Avatar Builder, commerce, and external systems remain unchanged  
Contract: `hapa.frontend-view-contract.v1`

## Outcome

Deck Builder, Avatar Equip, True Lineage Atlas, schema-aware Compare, and Storefront media now share one equivalent-operation contract:

1. command or primary control;
2. visible focus and explicit button operation;
3. alternate tree, table, list, or static-media twin;
4. resident selected detail;
5. live text status and safe Escape recovery.

The shared layer adds 38×38px minimum control targets, polite atomic live resident panels, scoped table headers, a focusable Compare resident column, Atlas Arrow/Home/End traversal, Escape return-focus behavior, reduced-motion/data handling, and forced-color focus treatment.

## Acceptance evidence

| Requirement | Evidence |
| --- | --- |
| Non-drag Deck and Equip operation | Deck and Equip buttons work by keyboard; moves, capacity, staging, validation, conflicts, recipe outcome, and success remain visible in text and `#sfStatus`. |
| Atlas equivalent operation | Graph retains an accessible tree and complete table twin. Tree items support Arrow keys plus Home/End; selecting a node opens the resident dossier; Escape returns to the selected node. |
| Compare navigation | Column and row headers carry `scope`; mixed-source difference rows distinguish missing from not applicable; the selected resident column is programmatically focusable; Escape returns to its pressed resident control. |
| Media equivalence | The buyer-controlled reduced-data switch pauses videos and retains static poster/identity evidence. Reduced-motion rendering removes nonessential choreography. |
| Focus and targets | Combined rendered inspection reports no visible Deck, Equip, Atlas, or Compare button below 38×38px. Focus-visible and forced-color outlines remain explicit. |
| Responsive and assistive proof | Combined gate passes desktop, 820px tablet, 390px, true 200% zoom, ARIA snapshots, forced colors, reduced motion, reduced data, Escape, no trap, no document overflow, and zero console/external/order effects. |
| States and representations | The four specialist gates retain their existing operational states and Visual/Narrative/Table/JSON/Explain or graph/tree/table equivalents. |

## Verification

- `npm run storefront:accessibility-smoke` — pass, 19 combined checks.
- `node scripts/capability-deck-v3-web-smoke.mjs` — pass, including keyboard zone movement, capacity/conflict text, high contrast, reduced motion, and zero orders.
- `node scripts/avatar-equip-chamber-web-smoke.mjs` — pass, including keyboard staging, rejected/unknown validation, five representations, high contrast, reduced motion, and zero source writes.
- `node scripts/true-lineage-atlas-web-smoke.mjs` — pass with 106 typed edges and 12 separate recommendation edges.
- `node scripts/schema-aware-compare-web-smoke.mjs` — pass with 18 decision rows and 9 differences.
- JavaScript syntax checks — pass.
- Full repository run reached 593 passing tests; one unrelated, concurrently added untracked test (`test/analytics-reseller-channel-economics.test.mjs`) has a parse error. HCAT-595 specialist and combined gates are unaffected.

## Rendered proof

Combined captures live in `docs/audits/assets/2026-07-12/equivalent-operation-layer/`:

- `deck-keyboard-live-region.png`
- `equip-keyboard-live-region.png`
- `atlas-tree-table-semantic-twins.png`
- `compare-resident-semantic-table.png`
- `compare-tablet.png`
- `compare-mobile.png`
- `compare-200-percent-zoom.png`
- `compare-high-contrast-reduced-motion.png`

The proof server used a temporary local database. Source writes: 0. Avatar Builder writes: 0. Orders: 0. External requests/writes: 0.
