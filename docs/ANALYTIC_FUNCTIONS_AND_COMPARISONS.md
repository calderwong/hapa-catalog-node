# Analytic functions and comparisons

`hapa.analytic-function-result.v1` supplies the governed change-explanation layer: prior period and prior year, target variance, contribution, rank, Pareto, cumulative and rolling windows, conversion windows, cohort retention, top/bottom selection, and confidence intervals.

Functions operate on an already governed semantic series. They cannot replace its metric ID, query fingerprint, grain, unit, formula, truth, freshness, quality, confidence, completeness, lineage, or authorization context. Each result adds a stable function fingerprint and transformation lineage while reporting zero metric/grain/truth/unit/formula changes, no authority effect, and zero external writes.

Nulls remain null; zero denominators return null; invalid samples, operands, window sizes, directions, or functions fail with typed errors. Inputs are normalized deterministically, never mutated, and outputs are deeply immutable.
