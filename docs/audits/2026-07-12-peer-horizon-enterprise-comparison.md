# HCAT-634 — Peer Horizon Enterprise Comparison Panorama

Status: verified local implementation  
Contract: `hapa.analytics.peer-horizon.v1`  
Authority: read-only analytics fixture; operational/configuration/external writes 0

## Outcome

Peer Horizon compares geography, brand, product line, channel, facility, supplier, customer segment, and named agent peers without merging units, grains, definitions, evidence classes, privacy states, or freshness.

Three modes are available:

- Absolute preserves the certified metric unit.
- Indexed expresses each comparable peer against the eligible median baseline.
- Normalized divides by the declared peer opportunity denominator.

Only rows with the same metric ID, unit, grain, production evidence, available value, and required denominator can rank. Incompatible, missing, or privacy-suppressed peers remain in a persistent unranked evidence lane with explicit reasons and no display value or rank.

## Experience

The rendered Peer Horizon follows the accepted composition:

1. peer-axis and metric controls;
2. normalization strip with metric, unit, grain, baseline, and mode;
3. small-multiple panorama with a selected focus line;
4. comparability legend;
5. ranked evidence-equivalent table;
6. unranked evidence lane;
7. resident peer dossier with raw value, denominator, definition, truth, freshness, and evidence.

Users can switch all eight axes, choose all three normalization modes, reverse eligible sort, select by pointer or arrow keys, pin comparisons, inspect the metric definition/denominator, and switch among Visual, Narrative, Table, JSON, and Explain twins. Reordering never moves an excluded peer into rank.

## Verification

- Domain + existing agent comparison tests: 6/6 pass.
- Full repository regression: 608/608 pass.
- Rendered gate: 19/19 checks pass.
- Board regression: 9/9 pass before closure.
- Rendered checks cover 1440px, 820px tablet, 390px, true 200% zoom, keyboard focus-line navigation, ARIA snapshot, forced colors, reduced motion/data, five representations, eight states, zero document overflow, zero console errors, and zero external requests.
- Static read-only twin: `docs/peer-horizon.html`.

## Evidence

- Domain: `src/domains/analytics/peer-horizon.mjs`
- API: `GET /v1/analytics/peer-horizon`
- Unit tests: `test/analytics-peer-horizon.test.mjs`
- Live view: `web/peer-horizon.html`
- Browser gate: `scripts/peer-horizon-web-smoke.mjs`
- Rendered proof: `docs/audits/assets/2026-07-12/peer-horizon/`

The desktop proof was visually inspected: the panorama, normalization truth, three eligible peers, stale evidence encoding, suppressed resident peer, ranked table, unranked lane, pin state, and Explain twin are simultaneously visible with no collision or clipping.
