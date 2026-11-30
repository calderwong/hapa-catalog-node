# Cross-Domain Certified Metric Library

HCAT-609 supplies 20 formula-tested `hapa.governed-metric.v1` definitions spanning every required operating domain. The fixture is deterministic fixture proof, not production evidence. Each hydrated metric is immutable, certified by the Metric Council, and carries a unique evidence reference, complete semantic formula, operands, additivity, grains, null/zero policy, unit/format, compatibility reasons, owner, sensitivity, truth, freshness, definition lineage, usage lineage, and semantic version.

| Operating area | Certified metrics | Formula owner |
| --- | --- | --- |
| Revenue and margin | Net revenue; Gross margin | Commerce Steward / Margin Governor |
| Funnel, customer, and marketing | Session conversion; Repeat-customer rate; Marketing ROAS; Customer acquisition cost | Growth, Customer, Marketing |
| Inventory, purchasing, and logistics | Available units; Inventory turns; PO fill rate; On-time delivery | Inventory, Purchasing, Logistics |
| Manufacturing | Manufacturing yield; Production schedule attainment | Manufacturing Governor / Production Planner |
| Reseller economics | Reseller contribution margin; Reseller sell-through | Reseller Governor |
| Catalog quality | Catalog completeness; Media readiness | Catalog / Media Steward |
| Forecasts | Forecast accuracy (WAPE); Forecast bias | Forecast Friend |
| Agent performance | Agent action success; Agent realized ROI | Agent Operations Steward |

## Formula certification

Every entry includes a human-readable formula example and at least two executable test vectors. The catalog maps its declared formula key to a pure function, evaluates a detached input copy, and verifies that the caller's input did not change. Ratio metrics include a zero-denominator vector and return `null` according to their governed zero behavior. Currency and balance metrics test their legitimate zero or empty behavior. Forecast vectors test weighted absolute error and signed bias rather than averaging percentages.

Certification means the fixture vectors and semantic contract pass together. It does not turn fixture inputs into live business truth. Consumers register the hydrated metrics in the existing governed registry and retrieve them through the same ID, question, domain, owner, sensitivity, lifecycle, and certification search paths. Browser, agent, report, and export consumers must use governed result cells rather than copying these formulas into a presentation layer.

## Dimensions and authority

Every metric names at least one compatible dimension and keeps constrained or incompatible dimensions visible with exact reasons. Ratio and semi-additive definitions explicitly prohibit invalid summation across time or entity grain. Owners are stable agent identities and every certification cites `hapa://evidence/metric-certification/...`.

The catalog is read-only. Building or evaluating it reports `registry_writes: 0`, `business_writes: 0`, and `external_writes: 0`. Registration in the isolated in-memory registry produces only that registry's deterministic audit receipt; it does not alter operational facts, commerce, forecasts, agents, providers, or external systems.

Reference artifacts:

- Fixture: `data/fixtures/hapa_cross_domain_certified_metrics.json`
- Catalog: `src/domains/metric-library/certified-catalog.mjs`
- Tests: `test/cross-domain-certified-metrics.test.mjs`
