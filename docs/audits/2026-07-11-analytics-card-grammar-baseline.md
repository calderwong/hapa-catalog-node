# Hapa Design Audit — Analytics Card grammar baseline (2026-07-11)

Auditor: Codex · Standard: HAPA_DESIGN_SYSTEM.md v1.3 · Scope: `src/domains/analytics/chart-specs.mjs` and the missing reusable Analytics Card surface.

## Scorecard

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Operator Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Existing chart-spec primitive | 0 | 1 | 0 | 1 | 1 | 3/10 | D |

## Findings

- [P0] The primitive names five twins but does not seal their fingerprint, metric IDs, or cell IDs, so representation parity is asserted but not machine-enforced — evidence: `src/domains/analytics/chart-specs.mjs` before HCAT-618, lines 3–14.
- [P0] No accessible narrative/table contract, keyboard mark traversal, operational-state grammar, privacy-suppression boundary, or governed action authority is declared — evidence: same file, lines 3–14.
- [P1] No rendered Hapa Card anatomy, context/provenance footer, resident selected-mark dossier, Neoblade state language, or responsive face switching exists — evidence: no Analytics Card entry point under `web/` or `docs/`.
- [P2] The primitive is shallow-frozen only and accepts unconstrained marks/encodings; it has no typed validation, deterministic spec fingerprint, or explicit no-calculation/no-write boundary — evidence: same file, lines 3–16.

## Facelift recommendations

Build a versioned sealed-cartridge compiler and JSON Schema, then render one result through Visual, Narrative, Table, JSON, and Explain faces without refetching. Keep selection and cell identity resident, represent forecast with both pattern and text, expose the context/provenance seal, and prove keyboard, high-contrast, reduced-motion/data, 200% zoom, tablet, and 390px behavior.
