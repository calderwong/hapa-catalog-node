# QuestKeeper roadmap extraction and stack parity audit — 2026-07-10

## Decision

The two QuestKeeper cards are fully covered by current source, manifests, board, and runtime evidence. **No new follow-up cards are needed.** Every genuine documented open requirement already has an owner-sized HCAT card; the remaining scanner hits are verified policies, implemented invariants, table labels, or intentionally retained quarantine evidence.

This was a read-only audit of app source truth and the append-only board. No app source, runtime data, or board events were changed.

## Evidence boundary

- App: `.hapaCatalog` / `hapa-catalog-node`
- Board: `hapa-app-hapa-catalog-node`
- Board snapshot inspected: 1,991 parseable events, 701 tasks.
- Completed historical foundation: HCAT-001..560 are 560/560 Done.
- Active frozen roadmap:
  - Storefront Card Multiverse: HCAT-561..599, 39 owner-sized cards.
  - Admin Analytic Constellation: HCAT-600..671, 72 owner-sized cards.
  - Converged architecture, rollout, and acceptance: HCAT-672..697, 26 owner-sized cards.
- Authoritative roadmap artifacts:
  - `docs/audits/2026-07-10-storefront-card-multiverse-roadmap.json`
  - `docs/audits/2026-07-10-admin-analytic-constellation-roadmap.json`
  - `docs/audits/2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json`
- Runtime evidence: `docs/audits/2026-07-10-runtime-test-audit.md` reports 148/148 Node tests passing plus passing CLI, board, analytics browser, storefront interaction, migration/restore, performance sample, Pages build/smoke, and actual Electron checks. The preserved Pages failure characterization now includes its verified resolution.

## 1. Source-roadmap extraction

QuestKeeper scanned 18 documents/manifests and tagged 11 lines because they contain words such as `roadmap`, `future`, `missing`, `backlog`, `scaffold`, `open`, or `later`. The table below reconciles every hit instead of treating keyword matches as product requirements.

Truth labels:

- **Verified open**: a requirement still has executable work on the board.
- **Verified covered**: a real requirement or invariant is already implemented or explicitly owned.
- **Scanner inference**: the keyword match is not an open roadmap idea.

| # | Documented signal | Truth label | Priority and app context | Existing owner-sized HCAT coverage |
|---:|---|---|---|---|
| 1 | README heading “Truth-Weighted Readiness And Roadmap Freeze” | Verified covered | P0, core governance/readiness | HCAT-354 Done freezes synthetic roadmap expansion; HCAT-672 Done freezes Board Drain v1; HCAT-674 Done publishes its evidence contract; HCAT-697 P0/Overwatch owns the terminal receipt. |
| 2 | AGENTS rule to distinguish inferred roadmap ideas from verified runtime facts | Verified covered | P0, all app surfaces | HCAT-674 Done defines evidence classes; HCAT-610 P0/Blue owns truth/freshness/quality/confidence/lineage at result-cell level; HCAT-697 P0/Overwatch owns closure truth. |
| 3 | Board Drain contract does not authorize external writes, upstream mutation, payment, supplier contact, messaging, publishing, or legacy generation | Verified covered | P0, integrated safety boundary | HCAT-674 Done owns the rule; HCAT-682 P0/Red owns the Card-to-commerce boundary; HCAT-693 and HCAT-696 P0 acceptance gates prove it; HCAT-697 records zero unauthorized writes. |
| 4 | Future cards are outside v1 unless explicitly checkpointed | Verified covered | P0, board scope | HCAT-672 and HCAT-674 are Done; HCAT-697 P0/Overwatch is the sole v1 closure gate. This is a scope rule, not a missing feature. |
| 5 | Ready-card claim requires an append-only move and planned-files/safety/verification comment | Verified covered | P0, worker coordination | HCAT-674 Done owns the protocol. Current QuestKeeper cards already carry the required claim events/comments. No product card is warranted. |
| 6 | Backlog work must not bypass architecture, privacy, migration, or source-authority dependencies | Verified covered | P0, dependency governance | HCAT-672/674 Done define the frozen dependency spine; HCAT-675 Done characterizes it; HCAT-697 P0/Overwatch requires the dependency gate. |
| 7 | Evidence table defines `scaffold` as planned structure, not operational readiness | Scanner inference: policy row | P0, readiness semantics | HCAT-354 Done restores truth-weighted readiness; HCAT-674 Done defines evidence classes; HCAT-610 and HCAT-697 own result/closure truth. |
| 8 | Unknown future media types are retained as `other` until mapped | Verified covered, extensibility invariant | P0, Card catalog/media | HCAT-400 Done defines typed media inventory; HCAT-562 Done defines the generalized v2 envelope; HCAT-571 P0/Red owns recursive buyer sanitization; HCAT-690 P0/Orange owns provider conformance and drift. |
| 9 | Census table header “Missing parent Card ID” | Scanner inference: table heading | P0, Card source quarantine | HCAT-403 Done implements dedupe/quarantine; HCAT-561 Done freezes the census; HCAT-568 P0/Blue owns typed relationships where resolvable. |
| 10 | Two Dev Proto records remain open quarantine evidence because parents do not resolve | Verified covered, intentionally unresolved evidence | P0, source authority/quarantine | HCAT-403 and HCAT-561 are Done. HCAT-568 P0/Blue and HCAT-690 P0/Orange own relationship/provider operations. The contract explicitly forbids inventing products or silently assigning stock, so “fixing” the records without source truth would be wrong. |
| 11 | Adding a later offer never changes product/SKU/existing offer IDs | Scanner inference: additive identity invariant | P0, Card commerce | HCAT-398, HCAT-405, and HCAT-410 are Done for offer identity, fixtures, and idempotent upsert; HCAT-569 P0/Blue owns editions/history; HCAT-682 P0/Red owns the commerce anti-corruption boundary. |

### Broader documented roadmap coverage

The current design and audit documents do not contain an unowned fourth roadmap. Their open ideas are exhaustively represented by three registered ranges:

| Documented idea family | Card range | Current app context | Status interpretation |
|---|---|---|---|
| Cross-source Card identity, providers, relations, history, privacy, commerce eligibility, Multiverse browsing, Deck/Equip, accessibility, performance, and final Storefront review | HCAT-561..599 | Storefront and Card domains | 39 cards; open work remains, but every item has an owner, priority, dependencies, and acceptance contract. |
| Analytics facts/metrics/query, chart grammar, context, dashboards for ecommerce/distribution/manufacturing/reselling, forecasts, agents, watches, reports, governance, health, testing, and static parity | HCAT-600..671 | Backend/admin Analytic Constellation | 72 cards; the requested human/agent analytics stack is already decomposed without a roadmap gap. |
| Bounded-context authority, provider lifecycle, migration/replay, identity governance, operational projections, compatibility/composition, integrations, analytics projection, acceptance, cutover, and release closure | HCAT-672..697 | Cross-app architecture/release | 26 cards; this range owns integration and proof, not duplicate feature design. |

`docs/NEXT_WORK_CYCLE.md` describes older HCAT phases through HCAT-344. Current board truth proves all HCAT-001..560 Done, so those narrative phases are historical context rather than open backlog.

## 2. Stack and surface parity

### Manifest-derived stack

The actual stack is:

- Node.js 25+ ESM application.
- Built-in experimental `node:sqlite` local data store.
- Loopback HTTP/JSON API.
- JSON CLI through `bin/hapa-catalog.mjs`.
- Browser UI served from `web/`.
- Electron desktop wrapper sharing the loopback web/API surface.
- Node test runner plus Playwright/Chrome and actual Electron smoke layers.
- Generated read-only GitHub Pages/static Storefront projections.
- Append-only Overwatch Kanban coordination evidence.

`manifest.json` declares `api`, `cli`, `web`, `desktop`, and `tests`. `hapa-node.json` declares those surfaces plus Kanban parity and the Node/SQLite runtime. `package.json` supplies the executable commands and Electron/Playwright dependencies.

### Required surfaces and gaps

| Surface | Current evidence | Parity result | Missing or incomplete work | Existing owner |
|---|---|---|---|---|
| API | `src/server.mjs`, `docs/API.md`, loopback auth, live Storefront routes, and initial `/v1/analytics/context`, `/navigation`, `/performance-drill` routes | Present, verified foundation | `hapa-node.json.endpoints` does not yet enumerate current Storefront/Analytics route families; governed analytics metadata/query/explain/saved-query API remains open | HCAT-573 P0/Blue; HCAT-614 P0/Blue; HCAT-671 P0/Overwatch |
| CLI | `bin/hapa-catalog.mjs`; health, capabilities, catalog, forecast, agent, Storefront, ops, and self-test commands | Present, verified foundation | Full analytics and agent-tool query parity remains open | HCAT-573 P0/Blue; HCAT-615 P0/Blue; HCAT-668 P0/Blue |
| Web | `web/index.html`, `web/app.js`, `web/styles.css`; current operator, Storefront, and initial Analytic Constellation views | Present, verified foundation | Full role dashboards, chart grammar, query studio, watches/reports, and complete Multiverse UX remain roadmap work | HCAT-574..599 and HCAT-618..665 |
| Electron desktop | `electron/main.cjs`, `npm run desktop`, actual `BrowserWindow` smoke | Present and runtime-verified | Complete role-by-role golden journeys and final integrated parity remain open | HCAT-669 P0/Green; HCAT-696 P0/Red |
| Data | SQLite store/migrations, Card v2 persistence, fixtures/generated catalog, append-only audit/board evidence | Present, verified foundation | Unified analytic fact/dimension store is in progress; governed metrics, rollups, event projections, and read-model freshness remain open | HCAT-607 P0/Blue; HCAT-608..617; HCAT-679/681/692 |
| Tests | 148/148 Node tests pass; CLI, board, analytics browser, Storefront interaction, migration/restore, performance sample, and Electron smokes pass | Present, broad local evidence | Cross-role fixtures, property/reconciliation, API/CLI/UI/agent parity, full role journeys, and integrated gates remain open | HCAT-666..670 and HCAT-693..696 |
| Static / Pages | `docs/index.html`, `docs/storefront.html`, generated JSON/JS/CSS, Pages builders | Present, intentionally read-only; fresh build/smoke pass | Admin analytics/static parity and immutable final re-audit remain open | HCAT-671 P0/Overwatch and HCAT-696 P0/Red; current gate recorded in `docs/audits/2026-07-10-runtime-test-audit.md` |
| Kanban | Registered manifest board, 701 tasks, append-only events, dependency smoke | Present | Final closure waits on all scoped work and integrated gates | HCAT-697 P0/Overwatch |

### Manifest drift, not missing product concepts

Two documentation/manifest gaps are real but already owned:

1. `manifest.json.surfaces` does not explicitly list the generated static or data surfaces even though `docs/FEATURE_PARITY.md` names both and the repo implements them.
2. `hapa-node.json.endpoints` predates current Storefront and initial Analytics endpoint families.

These belong inside HCAT-573/614/668/671 parity and documentation acceptance. They do not justify new cards.

### Unity applicability

**Unity is non-applicable.** There is no Unity project manifest, `ProjectSettings`, `.unity` scene, Unity package, Unity launch command, Unity dependency, or Unity surface in either app manifest. The shipped desktop is Electron.

QuestKeeper inferred Unity using the unbounded regular expression `/unity|ProjectSettings|\.unity/i` over concatenated documentation. `.hapaCatalog` repeatedly contains words such as `opportunity` and `opportunities`; the substring `unity` inside those words produces the false stack signal. The correct stack is Node/web/Electron/SQLite/static, and no Unity parity card should be created.

## Follow-up-card decision

**New cards required: 0.**

- Source-roadmap extraction found no unowned requirement.
- Stack parity found no missing top-level runtime surface.
- Known incomplete parity is already assigned to HCAT-573, HCAT-607..671, HCAT-679..696, and the terminal HCAT-697 receipt.
- The Pages regression found during this audit was repaired and re-verified; HCAT-671 and HCAT-696 retain final static/integrated acceptance without requiring another defect card.

The correct next action is to continue the existing dependency-ordered board, attach this audit to the two QuestKeeper cards, and close them without appending roadmap work.
