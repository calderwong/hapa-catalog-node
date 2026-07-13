# Analytics Query Observability

The query observatory keys cache entries by query fingerprint plus exact source and metric versions. Any version change invalidates the entry. LRU eviction bounds entry count and bytes.

Every trace exposes hit/miss reason, latency, rows scanned, memory, materialization reference, source versions, metric versions, and freshness. The read console performs zero cache or operational writes. A rollup may be created only through an explicit configuration action after repeated profiled need crosses the run and p95 thresholds.
