# Management Constellation Information Architecture

Board card: HCAT-424  
Parent: [`MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md`](MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md)

## Global operator frame

The app shell has seven persistent regions:

1. **Mission bar** — business identity, active mission, overall health, highest-priority attention, account menu.
2. **Context bar** — perspective, management sphere, selected agents, scenario, time horizon, truth class, freshness, sync state.
3. **Node launcher** — grouped retail capability nodes with health, attention count, recents, favorites, and command-palette entry.
4. **Work canvas** — the active node, flow, panorama, library, studio, or decision room.
5. **Resident dossier** — selected operational Card, its provenance, authority, state timeline, next actions, and receipts.
6. **Attention drawer** — prioritized cross-node exceptions answering why now, owner, consequence, and next action.
7. **Command palette** — universal object search, navigation, perspective/context changes, and governed commands.

Daily work occupies the first viewport. Authentication, imports, demo seeding, configuration, and recovery move into account, setup, node-specific, or status surfaces.

## Node groups

| Group | Nodes and surfaces | Intent |
| --- | --- | --- |
| Now | Daily brief, Action Inbox, Review/Evaluation, Exceptions, Board | Work requiring attention or coordination |
| Commercial | Catalog, Demand, Marketing, Ecommerce | Product, market, demand, merchandising, channel performance |
| Supply | Inventory, Purchasing, Logistics | Availability, replenishment, commitments, movement, receipts |
| Management | Agents, Sphere Assignment, Councils, Capital, Scenarios | Accountability, authority, coordination, investment |
| Evidence | Quality, Outcomes, Provenance, Audit, Node Health | Trust, learning, system and business verification |
| Setup | Sources, Mappings, Connectors, Identity, Policies | Infrequent configuration and contract boundaries |

The nine canonical retail nodes remain Catalog, Demand, Inventory, Purchasing, Logistics, Marketing, Ecommerce, Governance, and Evidence. “Now” and “Setup” are orchestration groupings, not new sources of business truth.

## Existing-surface migration

| Existing navigation | Destination | Treatment |
| --- | --- | --- |
| Agents | Management → Agents | Agent constellation and operating room |
| Board | Now → Board | Coordination node; preserves append-only truth |
| Items | Commercial → Catalog → Products/SKUs | Universal Library and dossier |
| Card Shop | Commercial → Catalog → Hapa Cards | Specialized product/offer/media Library |
| Inventory | Supply → Inventory | Exception cohorts and inventory dossier |
| Forecasts | Commercial → Demand | Performance cockpit and windowed planning table |
| Market | Commercial → Demand → Market intelligence | Evidence-backed market signal surface |
| Workbench | Setup → Sources and mappings | Import/mapping workbench |
| Quality | Evidence → Quality | Rules, work orders, duplicate and forecast quality |
| Ops | Evidence → Node Health | Runtime, connectors, backup, publishing, lineage |
| Governance | Management → Sphere Assignment / Identity | Roles, identities, authority, review policy |
| Cards | Management → Policies and capabilities | Governance placement and decision context |
| Audit | Evidence → Audit | Truth-class, event, actor, and lineage explorer |

New Purchasing, Logistics, Marketing, and Ecommerce workspaces compose existing action, plan, exception, spend, market, and adapter contracts. External provider consoles stay behind replaceable contract edges.

## Navigation behavior

- `⌘/Ctrl+K` opens the command palette; `/` focuses search within the active collection.
- Node selection updates the URL and preserves compatible global context.
- A node change does not silently clear the selected sphere, scenario, time window, or truth mode.
- Incompatible context is shown as an explicit constrained or unavailable state with a recovery action.
- Recents and favorites are presentation preferences, not business truth.
- Attention counts represent open governed objects; hover text and accessible names include the count and severity.
- Setup and account actions never masquerade as primary daily work.

## Responsive architecture

### Desktop

Compact node rail, independently scrolling work canvas, viewport-resident dossier, and optional attention drawer. The mission and context bars remain visible.

### Tablet

Collapsible node rail and a two-surface workspace. The dossier is a pinned side sheet or explicit comparison pane; selection always reveals it.

### Mobile

No thirteen-item navigation preamble. A small Now/Nodes/Search/Context bottom rail opens the full node launcher or command palette. The dossier appears as a labeled bottom sheet or routed detail screen and receives focus after selection. Context remains one compact, expandable strip.

## Search scopes

Universal search addresses stable objects across products, SKUs, agents, Humans, Councils, spheres, nodes, metrics, flows, decisions, actions, receipts, tasks, and evidence. Node-local search narrows the current collection. The active scope is always labeled; the same text field never silently changes meaning.

## Attention model

Attention is an ordered object, not a color:

- severity and reason;
- affected metric/object/sphere;
- accountable actor;
- deadline and consequence;
- current state and next safe action;
- truth class, freshness, and evidence link;
- escalation route.

Health, quality, stockout, logistics, forecast, spend, review, and agent exceptions use this shared anatomy.

## Selection and routing invariant

Every selectable object has a stable URL-addressable reference. On desktop the dossier is resident; on stacked layouts the dossier is revealed and its internal scroll resets to the new record. The source object remains visibly selected, and the dossier repeats its title, owner, state, and provenance so the result is unambiguous.

## Migration completeness

All thirteen existing views have destinations. Daily attention, setup, account, recovery, node health, management assignment, and universal evidence have named homes. No existing route is removed until a compatibility redirect and rendered parity check exist.
