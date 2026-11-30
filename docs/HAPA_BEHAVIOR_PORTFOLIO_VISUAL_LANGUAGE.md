# Hapa behavior and portfolio visual language

Contract `hapa.analytics-behavior-visual.v1` defines funnel, cohort retention, calendar heatmap, RFM matrix, ABC/XYZ matrix, and assortment quadrant primitives.

Every cell/stage declares population reference, denominator, count/rate, truth, stable cell, privacy decision/policy, and authorized record references. Funnel counts cannot silently grow; cohort/calendar/RFM/ABC-XYZ/quadrant axes are typed. Minimum cohort is at least 2 and defaults to k=5 in the proof.

Suppression is structural. When count is below threshold or record authorization is absent, count, denominator, rate, original truth, and record references become null/absent before the sealed Analytics Card is created. Protected data therefore cannot enter Visual, Narrative, Table, JSON, Explain, DOM, accessibility, export, or screenshot.

Compiler: `src/domains/analytics/behavior-primitives.mjs` · tests: `test/analytics-behavior-primitives.test.mjs` · rendered proof: `web/behavior-lattice.html` · writes: 0.
