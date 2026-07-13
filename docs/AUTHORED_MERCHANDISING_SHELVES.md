# Authored merchandising shelves

HCAT-577 replaces implicit page rails with durable publication manifests. Every shelf carries a stable ID and version, explicit membership or a closed deterministic query, portfolio scope, source-balance policy, named human/agent curator evidence, explanation, truth class, schedule and expiry, and an explicit fallback.

Query shelves evaluate the full qualified portfolio and ignore the current page. Results use stable ordering followed by deterministic source-family round-robin. The computation records how many portfolio rows were examined, source counts, missing/over-limit sources, member reasons, and the manifest/computation checksums. Explicit shelves preserve authored membership order.

Query and order fields are closed. Media count, fixture price, popularity, rarity, scarcity, value, recency, and timestamps cannot become implicit sort fields. A guarded editorial claim may exist only with named evidence, and `media_count` or `fixture_price` can never be its basis. Media and fixture-price fields present on portfolio records are deliberately unread by the evaluator.

Inputs are defensively cloned, replay is deterministic, and all results report `source_mutated: false` and `external_writes: 0`.
