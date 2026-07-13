# Management Constellation Contract Guide

This guide is the human-readable companion to the machine schemas under `docs/contracts/`. It keeps the Management Constellation addressable by agents without making visual composition a second source of truth.

## Universal operational Card

Contract: `hapa.operational-card.v1`

Every Human, AI, Council, Reviewer, product, SKU, metric, signal, forecast, decision, action, receipt, outcome, task, flow, evidence object, and retail node can project into one universal Card.

Required invariants:

- stable contract and object ID;
- object kind and canonical Hapa Card design type;
- canonical chip, mini, standard, detail, or hero granularity;
- state plus visible label and icon;
- P0–P3 priority;
- accountable owner and actor type;
- provenance, truth class, record owner, and timestamp;
- explicit authority mode and zero implicit writes;
- next action and governed action-contract reference when applicable;
- reference back to canonical data.

“Panorama” is a presentation context that composes multiple canonical Cards and readouts. It is not a sixth Card granularity and therefore does not fork the Design Guild component contract.

## Management perspectives

Contract: `hapa.management-perspective.v1`

The Executive, Operator, Agent, and Evidence examples in `docs/contracts/examples/hapa.management-perspectives.v1.example.json` define their jobs, visible fields, default metrics, actions, density, focus target, shortcut, and URL state. Each explicitly declares that it is presentation-only and cannot mutate truth or authority.

## Management spheres

Contract: `hapa.management-sphere-assignment.v1`

A sphere is a named intersection of geography, product line, product type, brand, portfolio, channel, customer, supplier, and operation selectors. Assignment actor type is independent from assignment role:

| Actor type | Meaning |
| --- | --- |
| Human | A person operating or accountable for the sphere |
| AI | A named agent identity with an Operator Shell |
| Council | A governed multi-actor decision body |
| Reviewer | A dedicated review or evaluation identity |

| Role | Meaning |
| --- | --- |
| Accountable | Owns the declared outcome and next action |
| Consulted | Supplies analysis, evidence, or recommendation |
| Reviewer | Applies a declared review policy |
| Evaluator | Measures quality and outcomes after action |

Every assignment includes effective dates, status, authority, optional capital envelope, review policy, and load. Coverage reports covered, gap, overlap, overloaded, handing-off, or degraded state with a separate severity, text label, icon, causes, and next steps. Escalation preserves prior ownership, evidence, and decision lineage.

## Perspective and sphere interaction

- Executive mode clusters sphere Cards around outcomes and attention.
- Operator mode presents actionable cohorts, owners, deadlines, and flow state.
- Agent mode centers identity, assigned spheres, authority, load, current work, and handoffs.
- Evidence mode exposes source, contract, assignment history, review policy, receipts, and outcomes.

The selected sphere and selected operational Card retain stable IDs through every perspective.

## Truth and authority boundary

Presentation can draft a context, assignment, scenario, or action. Only the governed feature spine can commit it. A perspective switch, node navigation, graph manipulation, Card drag, filter, saved workspace, or visual comparison never grants authority or writes external state.

## Work graph

Contract: `hapa.management-work-graph.v1`

The graph models signal, analysis, forecast, proposal, council, allocation, simulation, action, acknowledgement, outcome, and learning. Each stage requires its object, accountable assignment, redundant state, inputs, outputs, deadline, receipts, provenance, and next transitions. Advance, exception, dissent, rollback, supersession, handoff, retry, and skip are typed edges with authority and evidence references.

The example `docs/contracts/examples/hapa.management-work-graph.v1.example.json` proves the full stage sequence and exception paths. Stable IDs drive graph, timeline, table, and JSON presentations from the same payload.

## Modular node lattice

Contract: `hapa.management-node-lattice.v1`

Catalog, Demand, Inventory, Purchasing, Logistics, Marketing, Ecommerce, Governance, and Evidence nodes each expose:

- capability contracts;
- technical health, freshness, label, icon, and reason;
- separate business-performance status and metric references;
- active sphere assignments, current work, and attention objects;
- upstream/downstream nodes and evidence;
- typed dependency edges.

External systems appear only as adapter/credential/receipt edges with `embedded_console: false`. Technical health cannot masquerade as business performance. The nine-node example is `docs/contracts/examples/hapa.management-node-lattice.v1.example.json`.

## Persistent management context

Contract: `hapa.management-context.v1`

Perspective, scope, selected agents, management sphere, scenario, active nodes, time horizon, truth classes, selection, density, filters, and inspector state serialize into a stable URL and agent address. Context is presentation-only.

The selection behavior is a protocol invariant: resident desktop inspector, stacked-layout reveal, inspector scroll reset, visible source selection, keyboard reachability, and reduced-motion-safe movement are all required. The example is `docs/contracts/examples/hapa.management-context.v1.example.json`.

## Retail performance metric

Contract: `hapa.retail-performance-metric.v1`

Every metric declares name, domain, unit, grain, as-of window, formula/version, source references, accountable owner, target, typed values, freshness, and truth boundary. Actual, forecast, scenario, fixture, and production values remain distinct records with their own truth class and source.

The required drilldown is:

`business outcome → domain node → management sphere → cohort → object → owner → action → receipt → evidence`

The in-stock example in `docs/contracts/examples/hapa.retail-performance-metric.v1.example.json` demonstrates all five value kinds without collapsing them into a single claim.
