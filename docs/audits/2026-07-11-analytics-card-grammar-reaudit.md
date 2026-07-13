# Hapa Design Re-audit — Analytics Card grammar (2026-07-11)

Auditor: Codex · Standard: HAPA_DESIGN_SYSTEM.md v1.3 · Scope: sealed Analytics Card compiler, schema, live/static cartridge, responsive and accessible rendered proof.

## Scorecard

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Operator Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sealed Analytics Cartridge | 2 | 2 | 2 | 2 | 2 | 10/10 | A |

## Findings resolved

- The versioned compiler deeply freezes one deterministic spec and seals Visual, Narrative, Table, JSON, and Explain to identical query fingerprint, metric IDs, stable cell IDs, and result version — evidence: `src/domains/analytics/chart-specs.mjs`, `test/analytics-card-spec.test.mjs`.
- The rendered cartridge follows the Neoblade question plate → value/comparison → chart/twins → resident selection → context/provenance seal → governed action ports composition — evidence: `web/analytics-card-cartridge.html`, desktop screenshot `docs/audits/assets/2026-07-11/analytics-card-cartridge/analytics-card-desktop.png`.
- Forecast uses pattern, edge style, truth text, and accessible table/narrative redundancy; state and selection never rely on color alone — evidence: `web/analytics-card-cartridge.css`, `web/analytics-card-cartridge.js`.
- Face switching performs no refetch. Marks, tabs, and state-contract controls are keyboard reachable; the selected mark updates a resident live dossier. Tables scroll inside the cartridge without document overflow at tablet, 390px, or 200% equivalence — evidence: `scripts/analytics-card-cartridge-web-smoke.mjs`.
- Reduced motion freezes the chart entrance; forced colors retain selection and forecast edge distinctions. The nine operational states have explicit descriptions and privacy suppression is a grammar example, not a false mutation of the active mixed-truth cartridge — evidence: mobile screenshot `docs/audits/assets/2026-07-11/analytics-card-cartridge/analytics-card-mobile.png`.
- Context footer, metric version, source/transform lineage, result fingerprint, authority declaration, calculation-layer boundary, and zero-write boundary are visible and machine-readable — evidence: `docs/contracts/hapa.analytics-card.v1.schema.json`, `docs/HAPA_ANALYTICS_CARD_GRAMMAR.md`.

## Verification

- Focused compiler/read-spine: 9/9 pass.
- Rendered browser gate: 15/15 named checks pass with zero console errors.
- Operational writes: 0. External writes: 0. Source mutation: false.
