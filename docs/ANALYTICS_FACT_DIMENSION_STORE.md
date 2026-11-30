# Unified Analytic Fact and Dimension Store

HCAT-607 introduces an isolated in-memory SQLite reference store for the shared analytics spine. It does not alter the operational database and cannot write to a filesystem or external service. The migration, type/grain registry, fixture, and tests provide the foundation that runtime projections can adopt without coupling analytics reads to operational mutations.

## Separately grained facts

The immutable `analytics_facts` ledger enforces a declared natural grain for every fact family. Read-only SQL views expose each family separately:

- commerce event at event ID; commerce order line at order + line item;
- inventory snapshot at SKU + location + observation and movement at movement ID;
- forecast snapshot at forecast + SKU + location + horizon + model version;
- catalog product, offer, and media snapshots at entity + observation;
- marketing at campaign + event, logistics at shipment + event, and production at production order + event;
- agent action at action ID and outcome at outcome + originating action.

Facts carry stable Hapa IDs, event time, analytic as-of time, recorded time, dimension references, typed measures, truth, freshness, transformation lineage, source event ID, and an idempotency key. Facts are append-only. Replaying identical bytes returns the original row. Reusing a fact ID, natural grain, or idempotency key with different content fails closed instead of updating or double counting.

## SCD Type 2 dimensions

Time, product, offer, party, geography, channel, location, customer cohort, supplier, agent, sphere, scenario, and truth class use Type 2 history. A version has an immutable stable version ID and `valid_from`; the store derives non-overlapping `valid_to` boundaries and one current row. Backdated versions are inserted into the interval without erasing later knowledge. `dimensionAsOf(type, key, instant)` returns the version valid at that instant, while `dimensionHistory` exposes the complete ordered history.

## Truth and operating boundaries

Facts and dimension versions use the shared truth, freshness, and lineage vocabulary: truth class/observation/completeness/confidence, freshness status/as-of/policy, and source/upstream/transform/strategy/digest lineage. Fixture proof remains labeled fixture proof. No record grants authority, changes business data, or performs an external write.

The model contract is `docs/contracts/hapa.analytics-fact-dimension-store.v1.schema.json`; the actual SQLite migration is `src/domains/analytics-fact-store/migrations/001-initial.mjs`; the deterministic store is `src/domains/analytics-fact-store/store.mjs`; and the complete coverage fixture is `docs/contracts/examples/hapa.analytics-fact-dimension-store.v1.example.json`.
