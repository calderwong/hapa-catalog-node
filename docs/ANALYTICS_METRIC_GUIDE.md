# Analytics Metric Guide

Every governed metric has a stable id/version, formula, unit, grain, aggregation behavior, owner, compatible dimensions, lifecycle, sensitivity, truth requirements, examples, and certification status. Result cells cite the exact metric version; dashboards and reports do not reimplement formulas.

Use the Metric Codex to search and compare definitions. Lifecycle changes are separately authorized previews and never rewrite prior snapshots. Verify with `node --test test/governed-metric-registry.test.mjs test/certified-metric-library.test.mjs`.
