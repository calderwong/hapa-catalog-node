# Hapa Analytics Card grammar

Contract: `hapa.analytics-card.v1` · Truth boundary: deterministic representation of one semantic result · Writes: 0

The Hapa Analytics Card is a sealed representation cartridge. It does not calculate, query, or mutate. A semantic result enters once; Visual, Narrative, Table, JSON, and Explain are five faces of the same result fingerprint, metric versions, and stable cell IDs.

## Required anatomy

1. Question plate: ID, title, explicit business question, optional headline value, target, and comparison.
2. Result seal: one `sha256:` query fingerprint, result version, declared metric IDs, and stable result-cell IDs.
3. Chart grammar: allowlisted mark, explicit field encodings, series truth semantics, and patterned forecast/unknown series.
4. Interaction grammar: select, drill, focus, copy references, export, zoom, and brush are declared—not inferred.
5. Context footer: scope, as-of time, freshness, truth, timezone, grain, unit, quality, confidence, completeness, and the same fingerprint.
6. Operational state: loading, ready, empty, partial, stale, offline, error, mixed truth, or privacy suppressed—always with text detail and recovery/last-known-good slots.
7. Provenance seal: source references, transform references, metric versions, compilation time, and the same fingerprint.
8. Accessible twin: dynamic narrative, complete table, keyboard model, announcements, high-contrast, reduced-motion, and reduced-data support. Tooltip-only and color-only facts are forbidden.
9. Governed action ports: hook, authority (`read`, `configure`, `propose`, `execute`), confirmation level, enabled state, and reason. The card itself has `authority_effect: none`.
10. Resident selection: stable selected cell IDs and a dossier that stays visible on desktop or is revealed on narrow layouts.

## Invariants

- Every face carries the identical query fingerprint, metric IDs, cell IDs, and result version.
- Series and encoding references must be subsets of the card’s declared metric/cell sets.
- Unknown fields and unsupported marks/channels fail closed with typed errors.
- The compiler deeply freezes its output and creates a deterministic spec fingerprint.
- `calculation_layer` is always `none`; operational and external writes are always zero.
- Privacy-suppressed values must not enter the visual face, narrative, table, JSON, Explain, export, DOM, or accessibility tree.

Machine schema: `docs/contracts/hapa.analytics-card.v1.schema.json`  
Compiler and validator: `src/domains/analytics/chart-specs.mjs`  
Rendered proof: `docs/analytics-card-cartridge.html`
