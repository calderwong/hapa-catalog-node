# Hapa Grounded Question Forge

The Question Forge translates a business sentence into an inspectable semantic query. It never accepts arbitrary SQL and never runs during compilation.

Its contract is `hapa.analytics-grounded-question.v1`. A successful preview names the certified metric, compatible dimensions, scalar filters, bounded period, comparison, source scope, answer class, phrase alignments, immutable planner fingerprint, and zero-write effects. Ambiguous metric phrases return governed choices. Unsupported concepts return certified alternatives without producing a plan.

Answer classes are retrieval, calculation, forecast, anomaly, and causal hypothesis. A causal question remains explicitly hypothetical. A grounded answer cannot be created without one or more stable result-cell IDs, and its citations retain the compilation fingerprint.

The same compiler is exposed through catalog core, `POST /v1/analytics/questions/compile`, `analytics ask --file`, and the agent `ask` tool. `POST /v1/analytics/questions/answer` enforces cell citations.

The rendered Question Forge uses the Neoblade conversation archetype: history rail, composer, sentence-to-spec alignment, clarification/refusal lane, result preview, resident plan/evidence sidecar, and Visual/Narrative/Table/JSON/Explain twins. Loading, empty, partial, stale, offline, error, mixed-truth, and privacy behavior is inspectable from the state drawer.
