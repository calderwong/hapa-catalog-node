# .hapaCatalog Admin — Analytic Constellation Audit

**Date:** 2026-07-10  
**Auditor:** Codex / Master Designer, usability, analytics architecture pass  
**Standard:** Hapa Neoblade / NeonBlade Operator v1.3  
**Scope:** Backend management shell, Items, Card Shop, Inventory, Forecasts, Market, Agents, Workbench, Quality, Operations, Governance, Cards, Audit, shared context, API/CLI parity, and the missing cross-domain analytic/query layer.  
**Entry points:** `web/index.html`, `web/app.js`, `web/styles.css`, `src/catalog-core.mjs`, `src/store.mjs`, `src/server.mjs`, `bin/hapa-catalog.mjs`, `docs/MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md`, and the 2026-07-10 rendered admin evidence set.

## Executive finding

The backend is operationally deep but visually narrow. It already contains a large amount of useful business and agent truth: item telemetry, inventory/reorder state, forecast buckets and purchase orders, logistics exceptions, market/listing evidence, source mappings, quality queues, governance, agent scopes, councils, authority, spend, scenarios, actions, receipts, outcomes, and scorecards. The management shell is coherent and the text/evidence layer is a strength that must remain.

The missing layer is a governed analytic system between raw records and human understanding. Most panels currently resolve to count strips, long tables, key/value dossiers, or prose. The forecast bucket chart is the clearest richer visualization. There is no shared metric registry, semantic query contract, chart specification, cross-filter context, role dashboard, customer journey model, manufacturing analytic model, saved report/watch system, or natural-language question layer that humans and agents can inspect together.

The proposed north star is the **Analytic Constellation**: one local-first semantic metric and query layer rendered into role-specific dashboards. It does not create four disconnected BI products. It keeps three independent axes:

1. **Presentation:** Executive / Operator / Agent / Evidence.
2. **Business role:** Ecommerce / Distributor / Manufacturer / Reseller / Blended enterprise.
3. **Operating scope:** enterprise, geography, product line, brand, category, SKU, offer, channel, location, customer, supplier, agent sphere, period, and scenario.

Every visual remains paired with the detailed table, generated plain-language interpretation, machine-readable JSON, formula, grain, truth class, freshness, lineage, and governed action path.

## Formal Neoblade scorecard

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Operator Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Backend management constellation | 2 | 2 | 1 | 1 | 2 | **8/10** | **B — strong operator shell, analytic comprehension drift** |

- **A · 2/2:** Deep neutral canvas, semantic neon accents, tracked mono telemetry, glass panels, notches, and truth hues are consistently applied.
- **B · 2/2:** Management records use shared cards, panels, readouts, tables, badges, master/detail, provenance, and resident inspectors.
- **C · 1/2:** Loading, state, hover, selection, scan, and reduced-motion patterns exist, but charts do not yet use a semantic interaction vocabulary and most quantitative change is static text.
- **D · 1/2:** The first screen is useful and drill-to-dossier behavior is present. Human quick-glance comprehension, cross-filtering, role presets, visual comparison, reports, and broad query workflows are incomplete.
- **E · 2/2:** Fixture/scenario/production truth labels, explicit authority, evidence, local-first operation, API/CLI parity discipline, and zero implicit writes are strong.

### Analytics maturity lens

| Capability | Current | Target | Finding |
| --- | ---: | ---: | --- |
| Governed semantic metric layer | 2/10 | 10/10 | Metrics are assembled inside domain/core/UI logic rather than registered once with formula, grain, unit, owner, dimensions, and version. |
| Cross-domain query/explain | 2/10 | 10/10 | Search finds objects, but no semantic query planner returns chart + narrative + table + JSON. |
| Overall business dashboard | 4/10 | 10/10 | Mission readouts and Agent Panorama exist, but there is no unified revenue/margin/service/working-capital/exception Control Tower. |
| Ecommerce/customer/merchandising | 3/10 | 10/10 | Storefront buyer events exist; funnel, cohort, search, recommendation, media, and merchandising dashboards do not. |
| Inventory/distribution/logistics | 5/10 | 10/10 | Shared inventory/forecast/logistics cockpit is a solid base; network, days supply, turns, ABC/XYZ, OTIF, supplier, allocation, and account service views are missing. |
| Manufacturing | 1/10 | 9/10 | No production order, BOM/MRP, WIP, OEE, yield, scrap, downtime, or capacity analytic facts yet. |
| Reseller/channel economics | 2/10 | 9/10 | Market/listing signals exist; fee-adjusted channel margin, returns, payout, placement, and assortment economics are absent. |
| Forecast/seasonality/scenario | 6/10 | 10/10 | Granular forecast tables, overrides, assumptions, experiments, and PO projections exist; intervals, WAPE/bias, decomposition, reconciliation, and multi-scenario comparison need visual depth. |
| Agent performance/outcome learning | 6/10 | 10/10 | Scope, authority, actions, costs, outcomes, and scorecards exist; calibration, ROI, cycle-time, load, comparison, and action-to-outcome visualization need a governed analytic layer. |
| Reporting/accessibility/exports | 3/10 | 10/10 | Text remains accessible; chart twins, saved reports, schedules, snapshots, exports, and analytics-specific performance gates are missing. |

## Current surface inventory and evidence

| Surface | Existing truth | Current presentation | Key gap |
| --- | --- | --- | --- |
| Global shell | Health, SKUs, forecasts, board, media; context/perspective; priority channel | Readouts, chips, text | No cross-domain Business Pulse, role mode, global period comparison, target, or enterprise exception visualization. |
| Items | SKU, brand, category, lifecycle, inventory, provenance, forecasts | Four count cards + long row list (`web/app.js:2244-2256`) | No completeness, lifecycle, assortment, margin, sales, or category/brand distribution views. |
| Inventory | Positions, actual sales, projected demand, on-hand, available, transit, reorder, logistics | Five KPI cards + exception buttons + table (`web/app.js:2259-2336`) | No trend, network, aging, ABC/XYZ, turns, service, stockout probability, OTB, or supplier view. |
| Forecasts | SKU-to-portfolio buckets, increments, assumptions, overrides, experiments, purchase orders | Filters + horizontal gradient bars + dense matrix (`web/app.js:2339-2555`, `web/styles.css:1030-1085`) | No actual/forecast line, confidence bands, accuracy/bias, seasonality decomposition, reconciliation, driver, or scenario comparison. |
| Agents | Shells, scopes, councils, authority, spend, flows, actions, receipts, outcomes, costs, scorecards | Rich tabs, cards, tables, prose, flow/constellation (`web/app.js:1490-1990`) | No stable metric/query contract behind Panorama; limited trends, calibration, value, cycle-time, workload, and cross-agent comparison. |
| Market | Price/listing/media snapshots and identifiers | Rows, media grid, key/value point history | No price history line, competitor/offer comparison, volatility, channel economics, or assortment gap dashboard. |
| Quality | Duplicates, merges, digital products, forecast actuals/events | Mixed queue + key/value inspector | No quality trend, Pareto/root cause, SLA aging, completeness heatmap, or impact ranking. |
| Operations | Connectors, work orders, migrations, publishing, backups, evidence, gates | Action buttons + hundreds of text rows (`web/app.js:2680-2725`) | No throughput, latency, error, freshness, dependency, queue aging, reliability, or incident visualization. |
| Governance/Audit | Roles, identities, scopes, immutable audit events | Lists and key/value evidence | No access coverage matrix, policy-change timeline, decision volume, sensitive-query audit, or exception trend. |
| Card Shop/Catalog | Products, offers, entities, taxonomy, media, quarantine | Metrics, filters, card grid, dossiers | No digital-shelf command, catalog health trend, offer/party coverage, channel publishability, content engagement, or price conflict dashboard. |

Rendered evidence: `docs/audits/assets/2026-07-10/agents-desktop.png`, `forecasts-desktop.png`, `ops-desktop.png`, `items-desktop.png`, `selected-dossier-desktop.png`, and `evidence-tablet.png`.

## Non-negotiable analytics contract

Every metric or visualization must expose:

- a stable metric ID, question/title, value, target, comparison, unit, format, entity/time grain, period, scenario, owner, truth class, freshness, completeness, confidence where applicable, and source lineage;
- one machine-readable chart specification and one semantic result shared by browser, API, CLI, static showcase, and agent tools;
- an accessible `Show data` table, concise dynamic narrative, keyboard traversal, color-independent state, high-contrast mode, reduced motion, and no tooltip-only fact;
- deep-linkable context plus a visible drill trail from summary → decomposition → records → dossier → evidence → governed action;
- explicit loading, partial, stale, missing, fixture, production, forecast, scenario, unsupported, and error states;
- a formula/explain view, query fingerprint, selected cell IDs, and reproducible snapshot metadata;
- no UI-only business calculation and no implicit action. Insights may propose, assign, simulate, annotate, or watch; execution remains an authority-evaluated action contract.

Natural-language answers must be labeled as **retrieval**, **calculation**, **forecast**, **anomaly**, or **causal hypothesis**. A causal hypothesis is never promoted to ledger truth merely because it is fluent.

## Target dashboard architecture

### Shared surfaces

1. **Analytics Control Tower:** Business Pulse, plan variance, material opportunity, material risk, accountable owner, evidence freshness, and immediate drill/action.
2. **Metric Library:** Certified definitions, formulas, compatible dimensions, grain, versions, owners, targets, sensitivity, quality, and usage.
3. **Query & Explain Studio:** Structured builder plus grounded natural language; chart + narrative + table + JSON + interpreted query.
4. **Dashboard Composer:** Versioned local layouts, role templates, add/resize/reorder/group/duplicate/remove, reset/undo.
5. **Attention Center:** Watches, anomalies, opportunities, ownership, consequence, due time, resolution, and false-positive learning.
6. **Reports & Snapshots:** Saved queries, schedules, immutable local report packs, export, reproducibility, delivery history, and adapter-gated outbound delivery.
7. **Analytics Data Health:** Ingestion freshness, fact coverage, rejected events, joins, metric tests, cache/materialization, latency, errors, stale consumers, and lineage.

### Role/dashboard suite

- **Executive / blended:** Business Pulse; Revenue & Margin; Working Capital/OTB; Plan & Outcome; Enterprise Comparison; Decision Brief.
- **Ecommerce:** Journey Funnel; Search & Discovery; Merchandising/Recommendations; Customer/Cohorts; Marketing/Creative; Orders/Fulfillment/Returns.
- **Distributor:** Inventory Control Tower; Portfolio Optimization; Replenishment/OTB; Supplier Performance; Distribution/Logistics; Wholesale Account Service.
- **Manufacturer:** Production Operations; BOM/MRP; Material Availability; Manufacturing Quality/Yield/OEE; Capacity/WIP; finished-goods consequence.
- **Reseller:** Channel Economics; Pricing/Assortment/Sourcing; Catalog/Digital Shelf; marketplace funnel/search share where sourced; fee/return/payout profitability.
- **Planning:** Demand Command; Seasonality/Lifecycle; Multi-scenario Studio; forecast value-add and reconciliation.
- **Agent operations:** Constellation Performance; Human/AI shared insights; Action-to-Outcome Learning; authority, cost, calibration, realized value, and ROI.

## Visualization grammar

Use the canonical Hapa graph layer as a base, then extend it with operator-question-driven primitives:

- KPI/bullet cards, sparklines, target/variance glyphs;
- line/area/stepped inventory, actual-versus-forecast, confidence bands, annotations, small multiples;
- bars/stacked bars, waterfall, histogram, Pareto, contribution and mix-shift views;
- funnel, journey/path, cohort/retention heatmap, RFM and ABC/XYZ matrices;
- geographic/facility flow map, supply Sankey, node graph, Gantt/timeline, capacity/constraint view;
- scatter/bubble, treemap, margin-volume and inventory-service quadrants;
- OEE loss tree, downtime Pareto, WIP/capacity flow, supplier lead-time distribution.

Every chart is an Analytics Card with Hapa hue/motion/intensity semantics, but color and motion never carry unique facts. Selecting a mark must visibly update a resident dossier and breadcrumb context. The table and text layers are not secondary fallbacks; they are equal representations of the same analytic truth.

## Research benchmark

The roadmap adopts proven current patterns from official sources:

- Shopify: configurable metric cards, targets/comparisons, report drill-through, inventory sell-through/days remaining/ABC, customer cohorts and RFM.
- GA4: item-scoped commerce telemetry, funnels, path exploration, cohorts, segments, and predictive measures.
- NetSuite: scorecards + alerts + allocations + automation status + drilldown over a consistent workbook data source.
- Microsoft Business Central and Dynamics Demand Planning: persona-specific KPI/trend/detail layers; inventory availability/valuation; actual/forecast overlays, intervals, accuracy, seasonality, outliers, and model comparison.
- SAP Digital Manufacturing: OEE decomposition, loss Pareto/root cause, and governed editable dashboards.
- Power BI/SAP Just Ask: cross-filter, drill-through, anomaly/contributor analysis, smart narratives, and query interpretation over a semantic model.
- Amazon Brand Analytics: search-query impressions, clicks, cart adds, conversion/share, and discoverability for reseller/marketplace decisions.

Primary references are recorded alongside the roadmap in `docs/audits/2026-07-10-admin-analytic-constellation-roadmap.json`.

## Roadmap and priority

The implementation roadmap is **HCAT-600 through HCAT-671**, organized into twelve epics. The range was rebased to preserve a concurrently appended Storefront 3.0 roadmap at HCAT-561..599. Foundation work is Ready; domain dashboards remain Backlog until the semantic/query/chart contracts are stable. The dependency spine is:

`audit + IA → analytic facts/metrics → query/API/CLI/agent layer → chart system → Control Tower shell → parallel role dashboards → watches/reports/governance → fixtures/tests/release`

Human review may add advisory evaluation records, but is not a project blocker. No task authorizes external commerce, payment, marketing, supplier, fulfillment, or notification writes.
