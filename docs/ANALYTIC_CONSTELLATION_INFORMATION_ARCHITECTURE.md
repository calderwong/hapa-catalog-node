# Analytic Constellation Information Architecture

Contract: `hapa.analytics-navigation.v1`  
Owning source: `src/domains/analytics-navigation.mjs`  
Truth class: accepted implementation contract; rendered integration remains separately verifiable.

## One constellation, three independent axes

The management shell keeps one stable route constellation. Presentation changes how a result is explained; Business Role changes which operating questions and cards are prioritized; Operating Context changes the explicit scope and time being queried. None of those choices silently changes permissions, source truth, or action authority.

| Axis | Values | May change | Must not change |
| --- | --- | --- | --- |
| Presentation | Executive, Operator, Agent, Evidence | Density, emphasis, explanation, evidence exposure | Metric definition, source truth, permission, authority |
| Business Role | Blended enterprise, Ecommerce, Distributor, Manufacturer, Reseller | Question priority, dashboard composition, terminology | Route identity, calculation semantics, permission, authority |
| Operating Context | Tenant, sphere, geography, product, party, channel, facility, period, scenario, truth | Explicit query scope | Identity or authorization implicitly |

## Route map

The cyan analytic core is inserted between Now and the existing detailed Business/Control nodes:

1. Now — Agents, Board.
2. Analytics — Control Tower, Query Studio, Metric Library, Watches, Reports, Data Health.
3. Business — Items, Card Shop, Storefront, Inventory, Forecasts, Market.
4. Control — Workbench, Quality, Ops, Governance, Cards, Audit.

Every legacy management node keeps its stable `view` ID. The analytic core composes and drills into these nodes; it does not replace them.

## Switchboard composition

The rendered shell follows this order: operator header and readouts; independent Presentation × Business Role controls; preserved route rail; analytic launch deck; resident route-preview dossier; accessible route manifest and recent destinations. Desktop, mobile launcher, command palette, and sitemap consume the same manifest.

Selecting a route updates the preview/dossier immediately. At full motion, one 150–220 ms beam connects the analytic route to relevant detailed nodes without moving layout. Reduced motion uses static emphasis and moves focus directly to the selected route consequence.

## Stable addressing

`?view=control-tower&perspective=operator&role=distributor`

The three keys round-trip independently through reload and history. Unknown values fail validation rather than silently changing truth. Future context dimensions extend this address through the universal analytics context contract.

## Acceptance boundary

This document and the versioned module prove the canonical route inventory, stable IDs, independent axes, addressing contract, sitemap contract, and interaction intent. Browser/Electron/static rendering, responsive evidence, focus behavior, operational states, and visual/narrative/table/JSON/explain parity remain required before HCAT-602 can be closed.
