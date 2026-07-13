# Hapa Design Audit — .hapaCatalog Management Constellation (2026-07-10)

Auditor: Codex · Standard: `HAPA_DESIGN_SYSTEM.md` v1.3 · Skills: Hapa Neoblade / NeonBlade Operator, Hapa Design System, Hapa Board Keeper

## Outcome

`.hapaCatalog` has the right operating-model ingredients: named agent identities, scoped Operator Shells, explicit authority, councils, capital, scenarios, catalog/inventory/forecast truth, receipts, outcomes, and a source-backed Hapa Card catalog. Its strongest surfaces already behave like a real operator console.

The interface does not yet compose those ingredients into one management system. It is still a flat list of disciplines inside a generic three-column shell. Humans can inspect each domain, but they cannot yet see the business as a connected lattice of accountable agents, management spheres, flows, states, and outcomes. Agents can consume the API truth, but the UI does not expose a shared visual grammar for the abstractions both humans and agents need.

The recommended next evolution is the **Management Constellation**: a modular node-based operating environment with named agents as visible management capabilities, four perspective levels, a persistent work graph, explicit sphere coverage, and a performance panorama that drills from business outcomes to SKU, operation, agent, action, and evidence.

## Scope and evidence

| Surface | Entry points | Live evidence |
| --- | --- | --- |
| Global shell / Items | `web/index.html`, `web/styles.css`, `web/app.js` | `docs/audits/assets/2026-07-10/items-desktop.png` |
| Agent Network | `renderAgents`, `renderLovableWorkspaceDeck`, `renderAgentInspector` | `docs/audits/assets/2026-07-10/agents-desktop.png`, `docs/assets/lovable-agent-operating-room.png`, `docs/assets/lovable-council-decision-room.png` |
| Hapa Card Catalog | `renderCardShop`, `renderCardProductInspector` | `docs/audits/assets/2026-07-10/card-shop-desktop.png`, `docs/audits/assets/2026-07-10/card-shop-mobile.png` |
| Forecast Dashboard | `renderForecasts`, `renderForecastTable` | `docs/audits/assets/2026-07-10/forecasts-desktop.png` |
| Operations | `renderOps`, `renderOpsInspector` | `docs/audits/assets/2026-07-10/ops-desktop.png` |
| Kanban Board | `renderBoard`, `renderTaskInspector` | `docs/audits/assets/2026-07-10/board-desktop.png` |

Live runtime at audit time: 2,035 products, 2,126 SKUs, 4,042 offers, 7,915 Card media units, 60 forecast purchase orders, 54 performance reports, 608 operations rows, and 420 completed Kanban cards. The service was healthy on loopback port 8876.

## Scorecard

Scoring: A Tokens & Identity, B Cards & Components, C Motion, D Operator Functionality, E Protocol Gates. Each section is 0–2.

| Surface | A | B | C | D | E | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Global shell / Items | 1 | 0 | 0 | 1 | 1 | 3 | D |
| Agent Network | 1 | 1 | 1 | 1 | 2 | 6 | C |
| Hapa Card Catalog | 1 | 1 | 0 | 1 | 2 | 5 | C |
| Forecast Dashboard | 1 | 0 | 0 | 0 | 2 | 3 | D |
| Operations | 1 | 0 | 0 | 1 | 2 | 4 | C |
| Kanban Board | 1 | 1 | 0 | 1 | 2 | 5 | C |
| **Application mean** | **1.0** | **0.5** | **0.2** | **0.8** | **1.8** | **4.3** | **C** |

The application is a **Grade C facelift candidate**. Its protocol truth is materially stronger than its visual and interaction system.

## What already works

- The first screen is an operator tool, not a marketing landing page (`web/index.html:37-101`).
- The deep neutral shell, luminous hairlines, status lights, glass panels, and cyan/magenta/gold palette are directionally NeonBlade (`web/styles.css:20-46`, `web/styles.css:101-129`).
- Agent identity already uses hue, activity motion, and priority intensity as separate visual channels (`web/app.js:630-641`, `web/styles.css:1080-1109`).
- The Agent Network explicitly labels implicit writes, claim classes, autonomy, scope intersection, budgets, councils, scenarios, and expected-to-realized outcomes (`web/app.js:701-750`, `web/app.js:824+`).
- The Card Shop makes source, fixture pricing, ownership roles, typed media inventory, quarantine, and offer truth visible (`web/app.js:437-500`).
- Operations distinguishes fixture proof, scaffold, live integration, review, and production evidence instead of inflating readiness.
- Loading, offline, and recovery treatments exist on the best-developed surfaces, and reduced motion is partially honored (`web/app.js:441-450`, `web/styles.css:1235-1241`).
- Desktop master/detail keeps the inspector visible while the collection scrolls independently (`web/styles.css:259-285`).

## Findings by the four intended use cases

### 1. Humans and agents working at different abstractions

**Strength:** the same governed core feeds API, CLI, web, Electron, and static projections, and the Agent Network can already show Shell identity, scope, authority, evidence class, capital, actions, and outcomes.

**Gap:** abstraction is determined by which sidebar page is open, not by the operator's intent. There is no Executive, Operator, Agent, or Evidence perspective that re-expresses the same objects at different granularity. The global shell does not persist selected business scope, time horizon, agent, truth class, or scenario across domains. Evidence: the state model stores a single `view`, discipline filters, and one `selected` object (`web/app.js:1-33`); navigation only changes `state.view` and re-renders (`web/app.js:94-100`).

**Design consequence:** the same universal operational object must render as chip, mini, standard, dossier, and panorama without changing truth. Humans should be able to zoom; agents should be able to address the same object and state through stable IDs.

### 2. Human understanding of flows, processes, and states

**Strength:** the underlying domain model contains a complete sense → remember → forecast → propose → council → allocate → simulate → act → acknowledge → measure → learn loop, and the council and outcome-story panels expose pieces of it.

**Gap:** that loop appears as text, tabs, and separate screens, not as a persistent work graph. State is distributed across badges, rows, inspector prose, and domain-specific controls. There is no shared state-machine visualization, event timeline, handoff path, or metric-to-action chain. The workspace tabs are visually styled buttons without tab roles, `aria-selected`, or keyboard tab behavior (`web/app.js:707-714`, `web/app.js:760-765`).

**Design consequence:** every important flow should expose current stage, owner, input, decision, next action, deadline, receipt, outcome, and provenance as a single navigable graph/timeline.

### 3. Human or AI assignment to management and review spheres

**Strength:** named agents, scope dimensions, scope intersections, councils, handoffs, overlaps, gaps, authority modes, reassignment, retirement, and review classes already exist.

**Gap:** assignment is inspectable but not operable as a management surface. The scope map is a list of council blocks and buttons presented as `role="img"` (`web/app.js:723-728`), not a coverage matrix or spatial assignment studio. It does not let an operator compare Human, AI, Council, and Reviewer coverage across geography × product × brand × operation; detect accountable-owner gaps; see overlap cost; or understand escalation paths at a glance.

**Design consequence:** sphere assignment needs its own visual language: identity sigil, actor type, accountable/consulted/reviewer role, authority envelope, coverage shape, health, current load, overlap, gap, and escalation route.

### 4. Performance tracking across operations, SKUs, sales, inventory, and logistics

**Strength:** substantial metrics exist in summary, forecast, inventory, operations, spend, scorecard, and outcome APIs. The forecast table shows actuals, projections, YoY, revenue, cost, supply, overrides, assumptions, and purchase orders.

**Gap:** dashboards are parallel readouts, not a performance system. There is no panorama that ties business KPIs to management spheres, agents, SKUs, constraints, actions, and outcome receipts. The forecast screen renders all 2,126 SKU rows and an override input/button for every forecast cell (`web/app.js:1041-1071`, `web/app.js:1123-1176`). Live DOM inspection measured **25,544 focusable controls**, **25,512 controls below 38px**, and thousands of unlabeled numeric inputs on that surface. This is both a performance and accessibility failure.

**Design consequence:** performance must be progressive: portfolio pulse → domain node → management sphere → exception cohort → SKU/action dossier. Large tables require server-backed windowing or client virtualization, explicit page/row counts, and action-on-demand rather than controls in every cell.

## Cross-cutting aesthetic, presentation, and accessibility findings

- **[P1] Canonical token and component drift.** The app declares its own palette instead of importing/mapping canonical Hapa tokens (`web/styles.css:1-14`; `web/index.html:7`). Most records are generic `.row`, `.badge`, and custom tiles rather than canonical Hapa Cards/panels/readouts.
- **[P1] Flat information architecture.** Thirteen ungrouped queue buttons mix people, work, domains, controls, governance, and audit (`web/index.html:54-69`). This becomes a long preamble before content on narrow screens.
- **[P1] Weak global hierarchy.** Authentication, data seeding, imports, refresh, identity, and recovery share one crowded top strip (`web/index.html:26-35`). Destructive/rare setup actions visually compete with daily work.
- **[P0] Minimum legibility violations.** Operational Card Shop content is 7–9px (`web/styles.css:1130-1179`); agent controls and metadata are frequently 8–10px (`web/styles.css:966-1113`). These values are too small for durable operator use and fail the intent of WCAG reflow/zoom support even where contrast is adequate.
- **[P0] Undersized controls.** Agent tabs, onboarding actions, assignment buttons, alerts, and inspector controls override the 38px base minimum with 29–32px heights (`web/styles.css:966-999`, `web/styles.css:1032`, `web/styles.css:1065`, `web/styles.css:1111-1114`).
- **[P0] Forecast interaction explosion.** The entire 2,126-row matrix is rendered at once with per-cell override controls. The audit measured 25,544 focusables. This makes keyboard navigation and assistive technology effectively unusable and creates avoidable rendering cost.
- **[P0] Selection-to-detail failure on stacked layouts.** Item and Card Shop selection update the inspector but never reveal it (`web/app.js:404-410`, `web/app.js:482-486`). At widths below 980px the inspector stacks below a fixed-height collection (`web/styles.css:1200-1232`), so the result of the selection is off-screen.
- **[P0] Incomplete control semantics.** Global search and market lookup rely on placeholder text rather than visible or programmatic labels (`web/index.html:39-42`, `web/index.html:70-73`). Workspace tabs do not implement tab semantics. The scope map nests interactive controls inside a role intended as one static image.
- **[P2] Motion is decorative and incomplete.** Generic hover lift and an agent-orbit pulse are present, but the standard idle/active/selected/channeling/blocked/triumphant vocabulary is not applied across objects. The Card Shop spinner continues under reduced motion because only transitions and agent pulses are disabled (`web/styles.css:1163`, `web/styles.css:1235-1241`).
- **[P1] No stable cross-domain context.** Search and category/brand/status filters are globally visible but mean different things—or nothing—on many surfaces. Selected agent, management sphere, scenario, time horizon, and evidence mode do not persist across node changes.
- **[P1] No unified attention model.** Health, readiness, review, quality, stockout, spend, logistics, forecast risk, and agent exceptions are scattered. There is no prioritization grammar for “why this matters now, who owns it, and what happens next.”
- **[P2] Visual density is one-size-fits-all.** The interface has no density preset, saved workspace, focus mode, comparison mode, or abstraction zoom. Small text is used to fit more information instead of progressive disclosure.

## Three-pass requirement refinement

### Pass 1 — Define the operating architecture

Pass 1 began with feature breadth and reduced it to contracts that every later surface can share. It defines the Management Constellation north star, canonical visual foundation, domain-node information architecture, four perspective modes, universal operational Cards, human/AI sphere assignments, coverage rules, one work graph, node health, persistent context, and a retail performance ontology.

Refinement applied:

- Replace page-by-page redesign cards with shared contracts first.
- Keep external-platform integration out of scope; represent integrations as node health and contract surfaces only.
- Make Human, AI, Council, and Reviewer first-class assignee types without introducing a human approval project blocker.
- Require stable IDs, provenance, authority, state, and receipts at every abstraction.
- Treat accessibility and performance as architecture constraints, not a finishing gate.

### Pass 2 — Compose the “wow” experience

Pass 2 turns the contracts into a coherent spatial/operator experience:

1. **Mission Control shell** — persistent mission, context, truth, sync, attention, and temporal status.
2. **Node launcher** — grouped Catalog, Demand, Inventory, Purchasing, Logistics, Marketing, Ecommerce, Governance, and Evidence nodes plus command palette.
3. **Perspective switcher** — Executive, Operator, Agent, and Evidence modes transform density and granularity without changing the underlying objects.
4. **Agent constellation** — named agents appear as recognizable management capabilities with identity, scope shape, state, load, authority, confidence, and current action.
5. **Sphere Assignment Studio** — geography × product × brand × operation coverage for Humans, AIs, Councils, and Reviewers, with overlap/gap/escalation overlays.
6. **Flow constellation** — signal → analysis → forecast → decision → allocation → action → receipt → outcome, with owner and state visible at every node.
7. **Performance panorama** — one pulse deck for business, SKU/sales, in-stock/logistics, operations, agent/team, capital, and learning performance.
8. **Council and spend room** — compare proposals, dissent, authority, budget, constraint, scenario, commitment, and measured outcome as one decision story.

Refinement applied:

- Every “wow” visualization must have a text/table twin and direct keyboard path.
- Light remains language: hue = identity/type, motion = activity, intensity = urgency; labels/icons remain redundant.
- Visual nodes are modules with health/contracts, not decorative bubbles.
- Drill-down always follows metric → cohort → object → owner → action → evidence.

### Pass 3 — Make it lovable under real load

Pass 3 converts the concept into release-quality requirements: canonical component migration, accessible graphs, semantic motion, WCAG AA typography/controls/focus, responsive selection reveal, truthful recovery states, progressive disclosure and density presets, table/board virtualization, golden-path walkthroughs, automated visual/accessibility regression, surface parity, governance docs, and a final immutable re-audit.

Refinement applied:

- The forecast DOM explosion is a P0 and blocks calling the new UI lovable.
- Mobile is a management mode, not the desktop shell stacked vertically.
- No action over one second may remain visually silent.
- No color, chart, animation, or spatial relationship may be the only carrier of meaning.
- Final acceptance is automated evidence plus a protocol audit; no human review gate blocks execution.

## Final roadmap and coverage

The three passes produce 39 dependency-ordered cards, `HCAT-421` through `HCAT-459`. The machine-readable manifest is `docs/audits/2026-07-10-hapa-catalog-management-constellation-roadmap.json`.

| Pass | Cards | Purpose |
| --- | --- | --- |
| 1. Define | HCAT-421–HCAT-433 | Architecture, shared contracts, management spheres, work graph, performance ontology |
| 2. Compose | HCAT-434–HCAT-446 | Mission Control, node launcher, perspectives, agent constellation, assignment, flows, dashboards, council |
| 3. Refine | HCAT-447–HCAT-459 | Component migration, visualization, motion, accessibility, responsive design, scale, tests, parity, release |

Coverage check:

| Intended lens | Primary cards |
| --- | --- |
| Humans and agents at different abstractions | HCAT-425, 426, 431, 436, 438, 453, 457 |
| Human understanding of flows/process/state | HCAT-429, 430, 441, 442, 448, 449, 452 |
| Human/AI management and evaluation assignment | HCAT-427, 428, 438, 439, 440, 445, 446 |
| Performance across operations/SKUs/sales/stock/logistics | HCAT-432, 443, 444, 445, 448, 454 |
| NeonBlade identity and “wow” factor | HCAT-423, 426, 434, 438, 441, 447, 448, 449 |
| Accessibility, responsiveness, and truth | HCAT-431, 450, 451, 452, 455, 456, 457, 459 |

## North-star acceptance statement

A lovable `.hapaCatalog` lets an operator start from any business signal, understand its state and consequence, see which named Human or AI owns each management sphere, compare proposed actions and capital, trace every commitment to a receipt and outcome, and move between executive, operating, agent, and evidence abstractions without losing context. The same visual objects remain addressable to agents, the same truth remains available through API/CLI/web/Electron/static projections, and real-world scale does not collapse accessibility or performance.
