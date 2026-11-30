# .hapaCatalog Management Constellation

Status: north-star architecture · 2026-07-10  
Owner: `.hapaCatalog` + Hapa Design Guild  
Source audit: [`docs/audits/2026-07-10-hapa-catalog-management-constellation-ui-ux-audit.md`](audits/2026-07-10-hapa-catalog-management-constellation-ui-ux-audit.md)

## North star

`.hapaCatalog` is one human–agent management environment for a retail or distribution business. Named agent identities own explicit management spheres; modular business nodes expose shared truth and work; humans and agents move through the same signals, decisions, actions, receipts, and outcomes at different levels of abstraction.

The product should feel like a futuristic cyber card game played on a mission-control console, but every visual effect must serve operating comprehension. A user should be able to answer five questions from any surface:

1. What part of the business am I looking at?
2. What is happening, and how important is it?
3. Which named Human, AI, Council, or Reviewer is accountable?
4. What state is the work in, and what happens next?
5. Which facts, actions, receipts, and outcomes support what I see?

## One system, four perspectives

The perspectives change presentation, not truth or authority.

| Perspective | Primary question | Default granularity | Primary output |
| --- | --- | --- | --- |
| Executive | Is the business on plan, and where does attention belong? | Portfolio and domain panorama | Priorities, variance, capital, outcomes |
| Operator | What work needs to move now? | Queue, cohort, flow, and dossier | Decisions, assignments, actions, receipts |
| Agent | What is this named capability sensing, deciding, and doing? | Identity, sphere, memory, authority, current work | Briefs, proposals, handoffs, performance |
| Evidence | Why should this state or recommendation be trusted? | Source, claim, event, lineage, and contract | Facts, assumptions, provenance, audit trail |

Each selected object keeps the same stable ID while it moves between a chip, mini Card, standard Card, detail dossier, or panorama readout. A perspective switch may alter density, vocabulary, and emphasis; it may not mutate data, permissions, or operational state.

## Modular business node lattice

The interface groups disciplines as composable management nodes instead of a flat page list.

| Node | Core responsibility | Example management signals |
| --- | --- | --- |
| Catalog | Product, SKU, taxonomy, offer, media, ownership, quality | Missing data, assortment gaps, offer conflicts |
| Demand | Forecasts, scenarios, price, promotion, market intelligence | Demand variance, forecast error, opportunity |
| Inventory | On-hand, available, reserved, in-transit, reorder | Stockout, excess, service risk |
| Purchasing | Plans, supplier proposals, purchase orders, capital | Reorder proposal, lead-time risk, commitment |
| Logistics | Movement, ETA, exception, location, receipt | Delay, short shipment, transfer need |
| Marketing | Campaign, merchandising, audience, content, spend | Underperformance, creative need, local opportunity |
| Ecommerce | Channel, listing, price, availability, conversion | Listing health, buy-box or conversion risk |
| Governance | Identity, authority, assignment, council, review, capital | Coverage gap, dissent, authority boundary |
| Evidence | Provenance, contracts, events, audit, learning | Staleness, unsupported claim, missing receipt |

Every node publishes the same operator envelope: identity, capability contract, health, freshness, active scope, accountable agents, attention count, current work, upstream dependencies, downstream consumers, and evidence link. External systems remain replaceable contract edges; `.hapaCatalog` does not reproduce their native integration consoles.

## The Management Constellation

```mermaid
flowchart LR
  C["Mission Control context"] --> P["Executive · Operator · Agent · Evidence"]
  P --> N["Modular retail node lattice"]
  N --> S["Named management spheres"]
  S --> W["Signal-to-outcome work graph"]
  W --> R["Receipts and measured outcomes"]
  R --> C

  H["Humans"] --> S
  A["AI agents"] --> S
  G["Councils"] --> S
  V["Reviewers / evaluators"] --> S
```

The constellation has three simultaneous visual readings:

- Hue communicates object identity or type.
- Motion communicates current activity or state.
- Intensity communicates urgency or priority.

Text, icon, geometry, and accessible names repeat the meaning. Light is never the only signal.

## Named management spheres

A management sphere is the accountable intersection of one or more dimensions:

- geography;
- product line or product type;
- brand;
- portfolio;
- channel;
- customer;
- supplier;
- business operation.

Each sphere may assign a Human, AI, Council, or Reviewer as accountable, consulted, reviewer, or evaluator. It must also expose:

- effective dates and current status;
- authority and autonomy mode;
- capital envelope and resource limits;
- active workload and deadlines;
- evidence and memory references;
- coverage, overlap, gap, and load state;
- escalation and handoff path;
- performance and outcome history.

Assignments are drafts until a governed action contract records their effect. A missing human review can create an operational review item, but it does not become a project-management blocker when safe work can continue.

## Shared work graph

Every cross-discipline process uses one legible sequence:

`signal → analysis → forecast → proposal → council → allocation → simulation → action → acknowledgement → outcome → learning`

Every stage declares the selected object, accountable owner, input evidence, state, deadline, output, authority boundary, receipt, and legal next transitions. Exceptions, dissent, rollback, supersession, and handoff are first-class paths rather than hidden notes.

The graph may render spatially, as a timeline, as a table, or as agent-readable JSON. All renderings share stable node and transition IDs.

## Performance model

Performance drilldown always follows:

`business outcome → domain node → management sphere → cohort → SKU or operation → accountable actor → action → receipt → evidence`

The performance panorama includes:

- revenue, margin, cash, service, and plan variance;
- SKU sales, conversion, price, demand, and forecast quality;
- in-stock, availability, sell-through, excess, reorder, and purchase orders;
- lead time, logistics exceptions, arrivals, and receipts;
- marketing/merchandising spend and incremental outcome;
- agent/team value, cost, quality, reliability, load, and governance;
- action cycle time, exception rate, receipts, realized outcome, and learning.

Every metric declares formula, unit, grain, time window, source, freshness, owner, target, and truth class. Actual, forecast, scenario, fixture, and production values are never visually collapsed into one number.

## Experience principles

1. **One truth, multiple abstractions.** Humans zoom; agents address stable objects.
2. **Selection is a command.** Its consequence must be visible immediately.
3. **Accountability is spatially legible.** Spheres show who owns, reviews, evaluates, and escalates.
4. **Flows reveal work.** State, owner, handoff, receipt, and next action stay visible.
5. **Attention explains itself.** Every alert answers why now, who owns it, and what happens next.
6. **Cards are universal operational objects.** Type, state, priority, provenance, and authority travel with the record.
7. **Nodes are contracts, not decoration.** Health and dependency edges represent real modular capabilities.
8. **Production value improves comprehension.** NeonBlade light, motion, and geometry encode semantics.
9. **Accessibility is an operating constraint.** No tiny text, color-only state, keyboard trap, hidden consequence, or unbounded focus surface.
10. **Scale changes interaction, not truth.** Large collections use cohorts, pagination, and virtualization before per-record controls appear.
11. **Local-first stays visible.** Offline, stale, partial, fixture, and acknowledged-write states remain honest.
12. **No implicit authority.** Simulation, proposal, commitment, acknowledgement, and measured outcome remain distinct.

## Non-goals

- Rebuilding ERP, marketplace, carrier, ad-platform, or commerce integration consoles inside `.hapaCatalog`.
- Turning the node lattice into a decorative graph that cannot be operated by keyboard or agents.
- Assigning one opaque score to a Human or AI without explainable dimensions and evidence.
- Shrinking typography or controls to fit more data instead of using progressive disclosure.
- Creating UI-only state, metrics, authority, assignments, or claims that do not exist in the governed feature spine.
- Making optional human evaluation a blocker for unrelated safe execution.
- Using animation, glow, audio, spatial position, or color as the only signal.

## North-star acceptance

A lovable `.hapaCatalog` lets an operator start from any business signal, understand its state and consequence, see which named Human or AI owns each management sphere, compare proposed actions and capital, trace every commitment to a receipt and outcome, and move between Executive, Operator, Agent, and Evidence perspectives without losing context.

The same operational objects remain addressable to agents; the same governed truth remains available through API, CLI, web, Electron, and static projections; desktop and narrow layouts reveal the consequence of every selection; and real-world data scale does not collapse accessibility, performance, or trust.
