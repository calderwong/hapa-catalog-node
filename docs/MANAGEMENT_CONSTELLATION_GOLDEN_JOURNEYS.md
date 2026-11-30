# Management Constellation Golden Journeys

Board card: HCAT-433  
Contract guide: [`MANAGEMENT_CONSTELLATION_CONTRACTS.md`](MANAGEMENT_CONSTELLATION_CONTRACTS.md)

These seven journeys close the architecture pass. Each begins with a stable context, uses named Human/AI/Council/Reviewer assignments, exposes state and evidence, and ends in a governed object rather than a UI-only claim. Optional review work can enter an operational inbox, but no journey turns a human gate into a project blocker.

## GJ-01 — Assign a named AI to a management sphere

**Lens:** Human and agent abstractions; Human/AI assignment  
**Actor:** Human portfolio operator  
**Entry:** Governance node → Sphere Assignment Studio  
**Context:** Agent perspective, geography × product line intersection

1. Search for the Cascadia geography and Outdoor Tech product line.
2. Inspect current accountable, consulted, reviewer, and evaluator coverage.
3. Select the named AI “Beacon” from the agent constellation.
4. Draft Beacon as accountable with declared authority, capital envelope, effective date, review policy, and capacity.
5. Compare before/after coverage, overlap, load, escalation route, and affected metrics.
6. Create a reversible governed assignment action contract.
7. Preserve the prior owner and evidence; show the assignment as draft until committed by the feature spine.

**Artifacts:** `hapa.management-context.v1`, `hapa.management-sphere-assignment.v1`, `hapa.operational-card.v1`, action contract  
**Accessible twin:** coverage table and assignment diff  
**Success:** no implicit write; stable sphere and agent IDs remain selected across perspectives.

## GJ-02 — Trace a signal through the complete operating loop

**Lens:** Human understanding of flows, processes, and states  
**Actor:** Inventory operator or assigned AI  
**Entry:** Attention object → Flow constellation

1. Open a stockout-risk signal from the global attention bar.
2. Follow analysis, forecast, proposal, council, allocation, simulation, action, acknowledgement, outcome, and learning stages.
3. At each stage inspect owner, state label/icon, inputs, outputs, deadline, provenance, receipts, and available transitions.
4. Switch from graph to timeline, table, and Evidence perspective without changing node IDs or state.
5. Inspect exception, dissent, rollback, supersession, and handoff paths.
6. Return to the current node without losing context.

**Artifacts:** `hapa.management-work-graph.v1`, `hapa.management-context.v1`, operational Cards  
**Accessible twin:** ordered stage list and edge table  
**Success:** all eleven stages and non-happy paths are understandable from the same payload.

## GJ-03 — Respond to a cross-node logistics exception

**Lens:** Flow/state comprehension; management assignment; operations performance  
**Actor:** Logistics AI with Human evaluator  
**Entry:** Logistics node health attention

1. Open a late-carrier-receipt attention object.
2. Distinguish degraded connector health from the business on-time metric.
3. Inspect affected shipment, SKUs, inventory spheres, customer/service consequence, and current owner.
4. Draft a handoff or escalation to the accountable Logistics sphere.
5. Simulate ETA, inventory, and service effects before proposing action.
6. If execution is bounded, send the action through the adapter edge and wait in channeling state.
7. Record the external receipt or explicit error and expose a retry/rollback route.

**Artifacts:** node lattice, work graph, sphere assignment, performance metric, action receipt  
**Accessible twin:** exception dossier with dependency and handoff list  
**Success:** technical degradation, business impact, owner, next action, and receipt are never conflated.

## GJ-04 — Move from portfolio performance to a SKU stockout action

**Lens:** Performance across SKUs, sales, in-stock, purchasing, and logistics  
**Actor:** Executive moving to Operator perspective  
**Entry:** Performance command panorama

1. Identify an off-target in-stock rate with target, actual, forecast, freshness, and owner.
2. Drill through Inventory node, Cascadia × Outdoor Tech sphere, stockout cohort, and selected SKU.
3. Compare on-hand, available, reserved, in-transit, demand, sales, margin, lead time, and purchase-order truth in one time/scenario context.
4. Inspect the accountable Human/AI, open flow, and supporting evidence.
5. Draft a replenishment or transfer proposal from the SKU dossier.
6. Follow it to action contract and receipt without controls in every off-screen table cell.

**Artifacts:** retail performance metric, management context, operational Card, purchasing plan, work graph  
**Accessible twin:** windowed cohort table and SKU dossier  
**Success:** drilldown follows business outcome → node → sphere → cohort → SKU → owner → action → receipt → evidence.

## GJ-05 — Resolve council dissent and allocate spend

**Lens:** Human/AI coordination; flow/state; performance and capital  
**Actor:** Named Council containing Humans and AIs  
**Entry:** Council decision room

1. Compare inventory, assortment, promotion, media, and content proposals in the same context.
2. Show expected value, spend, risk, confidence, constraints, source, and accountable sphere for each.
3. Preserve dissent and every alternative rather than hiding the losing proposals.
4. Branch a tighter-budget scenario without changing authority or canonical commitments.
5. Allocate capital through available, reserved, committed, actual, released, and remaining states.
6. Commit only through a governed action contract.
7. Link receipts and realized outcomes back to the decision story.

**Artifacts:** agent council, allocation scenario, authority/capital, work graph, metric, receipts  
**Accessible twin:** comparison table and chronological decision record  
**Success:** selected proposal, dissent, capital state, authority, and outcome lineage stay visible.

## GJ-06 — Evaluate realized outcomes and agent learning

**Lens:** Humans and agents at different abstractions; assignment/evaluation; performance  
**Actor:** Reviewer or evaluator  
**Entry:** Evidence node → Outcome story

1. Start from an acknowledged external action receipt.
2. Compare expected and realized revenue, margin, service, cost, and risk over the declared window.
3. Inspect formula, source, truth class, freshness, and management-sphere owner for each metric.
4. Evaluate agent value, quality, reliability, cost, load, and governance separately.
5. Attribute learning to the correct forecast, proposal, decision, action, and sphere.
6. Draft earned-autonomy, constraint, reassignment, or retirement changes without applying them implicitly.

**Artifacts:** outcome scorecard, metric, sphere assignment, operational Card, work graph  
**Accessible twin:** expected-to-realized table and evidence timeline  
**Success:** no opaque composite score; every evaluation is explainable and time-bounded.

## GJ-07 — Operate across perspectives, keyboard, and narrow layout

**Lens:** All four, with accessibility as an operating constraint  
**Actor:** Keyboard or assistive-technology operator  
**Entry:** Mission Control at desktop, tablet, or mobile width

1. Open the command palette and navigate to an inventory exception without traversing a thirteen-item preamble.
2. Switch Executive → Operator → Agent → Evidence with the documented shortcuts and ARIA state.
3. Confirm the selected object, sphere, time window, scenario, truth classes, and node context persist.
4. Select a lower collection record and immediately receive the matching resident rail, side sheet, bottom sheet, or detail route.
5. Verify focus moves to the dossier, its scroll resets, and the source Card remains visibly selected.
6. Repeat with reduced motion; every loop is frozen while labels/icons preserve meaning.
7. Return to the prior URL-addressed context.

**Artifacts:** management context, perspective contract, operational Card, IA contract  
**Accessible twin:** the interaction itself is the required path  
**Success:** stable object truth and visible consequence survive perspective, device, and input mode.

## Requirement ownership matrix

| Requirement | Owned journeys | Contract evidence | Implementation tranche |
| --- | --- | --- | --- |
| UX-LENS-1: humans and agents at different abstractions | GJ-01, GJ-04, GJ-06, GJ-07 | perspectives, context, operational Card | HCAT-434, 436, 438, 453 |
| UX-LENS-2: flows, processes, and states | GJ-02, GJ-03, GJ-05, GJ-07 | work graph, node lattice, context | HCAT-441, 442, 449, 452 |
| UX-LENS-3: Human/AI assignment and evaluation | GJ-01, GJ-03, GJ-05, GJ-06 | sphere assignment, operational Card, work graph | HCAT-438, 439, 440, 445, 446 |
| UX-LENS-4: operational and retail performance | GJ-03, GJ-04, GJ-05, GJ-06 | retail metric, node lattice, context | HCAT-443, 444, 445, 448, 454 |
| NeonBlade identity | GJ-01–GJ-07 | adoption plan, operational Card | HCAT-434, 447–450 |
| Accessibility and visible consequence | GJ-02, GJ-04, GJ-07 | context selection behavior, accessible twins | HCAT-450, 451, 455, 456 |
| Truth, authority, and parity | GJ-01–GJ-07 | zero implicit writes, stable refs, truth classes | HCAT-437, 442, 452, 457, 459 |

Every requirement has a named journey, a source contract, and an implementation tranche. None is assigned only to a Human review gate.
