# Hapa comparison and composition visual language

Contract: `hapa.analytics-comparison-visual.v1` · Surface: Balance Forge · Calculation layer: none · Writes: 0

Balance Forge defines eight comparison primitives: ordered bar, stacked bar, bullet, waterfall, histogram, Pareto, contribution bar, and compact variance glyph. Each declares an operator question and must receive an `allow` compatibility decision before marks render.

## Compatibility gate

- Metric declares ID, label, unit, aggregation, additivity, and full grain.
- Dimension declares ID, label, grain, and cardinality; its grain must exist in the metric grain.
- Stacked, waterfall, contribution, and Pareto reject non-additive metrics unless a certified recomputation exists upstream.
- Baseline/target units must equal the metric unit. Percent mode requires a nonzero denominator.
- Waterfall requires exactly one start, one end, and deltas whose sum reconciles the bridge. Start equals baseline.
- Histogram bins have finite ordered bounds, nonnegative integer counts, and no overlap.
- Contribution ledgers sum exactly to their parent mark.
- Top-N truncation requires a source-backed exact Other bucket whose cell IDs name every hidden entry.
- Unknown fields, missing cells, incompatible grains/units, bridge residuals, and unsupported values fail closed with typed alternatives.

## Representation contract

Every mark carries stable cell ID, truth, unit, role, series, and exact contributors. The sealed Analytics Card binds Visual, Narrative, Table, JSON, and Explain to one fingerprint/cell set. The resident contributor dossier stays visible after selection. The card declares no calculation or authority effect and performs zero operational/external writes.

Compiler: `src/domains/analytics/comparison-primitives.mjs`  
Tests: `test/analytics-comparison-primitives.test.mjs`  
Live proof: `web/comparison-balance-forge.html`  
Static proof: `docs/comparison-balance-forge.html`
