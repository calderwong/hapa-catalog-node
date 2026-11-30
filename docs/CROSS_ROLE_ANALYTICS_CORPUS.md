# Deterministic cross-role analytics corpus

`hapa.cross-role-analytics-corpus.v1` is the reconciled local proof corpus for ecommerce, distributor, manufacturer, and reseller analytics. A stable seed produces separately grained facts for commerce journeys and order lines, inventory snapshots and movements, forecasts, product/offer/media quality, marketing, purchase orders and shipments, production/BOM, agent actions, and realized outcomes. Customer behavior is cohort-only.

Every fact carries tenant, sphere, business role, scenario, truth, time, product, party, geography, channel, location, supplier, and agent references plus freshness and lineage. Fixture and scenario partitions are explicit. Production is explicitly absent (`not_included_no_production_claim`); no record is promoted into a production claim.

The default 30-day corpus contains 1,560 immutable facts and 52 SCD Type 2 dimension versions. It replays idempotently through the isolated in-memory analytics store. Different seeds produce different checksums without reading or mutating source repositories. Business writes, source mutations, and external writes are zero.
