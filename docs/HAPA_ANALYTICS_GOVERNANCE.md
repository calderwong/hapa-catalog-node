# Hapa Analytics Governance

HCAT-664 applies one actor-bound policy contract to analytics queries, dashboards, and exports. Evaluation occurs before a plan, result, or export exists. The authority circuit checks tenant, role, management sphere, row, field, sensitive dimension, pseudonymous customer identity, minimum cohort size, metric lifecycle, and operation permission.

Allowed requests receive a policy-stamped plan and only rows, fields, and stable cells permitted for the actor. Exports are projections of that same authorized result. Denied requests return `plan: null`, `result: null`, and `export: null`, plus redacted reason codes, safe policy alternatives, and a deterministic audit event bound to actor, tenant, operation, metric, query fingerprint, policy version, and request ID. Raw customer identities are never echoed into reasons or audit envelopes.

The Governance Policy Observatory orders its human view as actor/policy context, governance status, ten-gate authority circuit, actor-bound decision recorder, policy matrix, resident decision dossier, metric lifecycle rail, five canonical twins, and immutable governance seal. Four denial journeys demonstrate field, minimum-cohort, raw-identity, and deprecated-metric refusal. Eight operational states, keyboard and screen-reader access, forced colors, reduced motion, tablet, mobile, and true 200% zoom are required. Evaluations are read-only: operational, configuration, filesystem, and external writes remain zero.

Run `node --test test/analytics-governance.test.mjs` and `npm run governance:web-smoke` for contract and rendered proof.
