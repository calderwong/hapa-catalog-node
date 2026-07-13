# Dual-Channel Analysis Cockpit · HCAT-623 re-audit

Date: 2026-07-11

## Outcome

PASS. All chart families now have a reusable, typed interaction and bounded-render contract plus a rendered cross-channel proof.

## Interaction and equality

- One stable-cell focus synchronizes the mark, visible selection readout, complete table row, dynamic narrative, source, and truth.
- Keyboard traversal supports previous/next, Home/End, focus mode, Escape, and explicit focus return.
- Cross-highlight, brush, clear, table, narrative, JSON, Explain, high-contrast, reduced-motion, and reduced-data operation remain available without hover.
- No contract field or rendered fact is tooltip-only.

## Bounded rendering

- Large result sets use deterministic min/max bucket reduction with explicit input and rendered counts.
- Extrema and selected cells survive reduction. Mounted table rows are windowed while total count and selected-row position remain visible.
- Invalid budgets, duplicate/unknown cells, non-finite values, unsupported modes, and cancellation fail closed with typed zero-write errors.

## Rendered evidence

- Primitive and interaction contracts: 35/35 passing.
- Browser gate: 21 checks passing with zero console errors.
- Desktop, tablet, 390px, reduced-motion, forced-color, ARIA tree, brush, focus dialog/return, synchronized table, eight operational states, and static Pages parity pass.
- Desktop proof: `docs/audits/assets/2026-07-11/dual-channel-analysis/dual-channel-desktop.png`
- Mobile proof: `docs/audits/assets/2026-07-11/dual-channel-analysis/dual-channel-mobile.png`

Operational writes: 0. Configuration writes: 0. External writes: 0.
