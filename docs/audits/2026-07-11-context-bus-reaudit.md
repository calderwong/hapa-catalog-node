# Context Bus · HCAT-625 Neoblade re-audit

Date: 2026-07-11

## Outcome

PASS. The universal analytics context is now a visible, URL-addressable runtime binding surface with no silent card-local coercion.

## Contract

- Twenty-three context fields round-trip through the address and remain permission/truth/authority neutral.
- Cards declare consumed keys, fixed locks, supported values, selection behavior, and render permission.
- Inherited, locked, updated, unchanged, constrained, and incompatible states are deterministic. Constrained and incompatible cards do not render a silently rewritten context.
- Apply, reset, copy-safe envelope, history restore, and clear-selection preserve zero business, configuration, and external writes.

## Rendered proof

- Pinned context, address, breadcrumb trail, expanded editor, update wave/tally, card statuses, constrained tray, selected-object control, and five evidence twins are present.
- Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states are inspectable.
- Contract suite passes 7/7. Browser gate passes 20 checks with URL identity, 12-card tally, constraint and incompatibility proof, editor/apply, selection clearing, history-safe faces, screen-reader tree, forced colors, reduced motion, 200% zoom, tablet, 390px, static parity, and zero console errors.
- Desktop: `docs/audits/assets/2026-07-11/context-bus/context-bus-desktop.png`
- Mobile: `docs/audits/assets/2026-07-11/context-bus/context-bus-mobile.png`

Operational writes: 0. Configuration writes: 0. External writes: 0.
