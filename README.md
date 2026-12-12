# .hapaCatalog

<!-- HAPA_ECOSYSTEM_CONTEXT_START -->
## Hapa ecosystem context

Unless this repository explicitly declares a narrower, evidence-backed maturity for a particular capability, treat its Hapa-facing work as **First Pass / Prototype Stage**. Interfaces and workflows may change. There is no general promise of stability, compatibility, uptime, production support, or fitness for a particular use. A label such as **Core** describes current ecosystem importance, not production readiness; a declared release, verified state, MVP, scaffold, or archive status applies only to the named surface and supporting evidence.

Use Hapa as an artist kit. Apps and nodes are work surfaces or specialized paints; Cards and Decks are reusable swatches, recipes, constraints, and remembered techniques; agents are paintbrushes that apply and combine them; Hapa protocols keep the canvas attributable, bounded, and reversible. Start from the closest existing app, Card, agent pattern, or protocol as a **jump-off point**, adapt that pre-existing wisdom to the new problem, verify the result, and preserve source ownership, custody, licenses, attribution, and lineage.

Calder welcomes **for-profit and nonprofit teams and organizations** to suggest a clearly attributed ecosystem presence, service integration, public-interest pilot, connector, Card/Deck, agent route, or future decentralized-commerce experiment. This is an open invitation to explore, not a promise of partnership, acceptance, compatibility, decentralization, funding, commerce capability, or commercial outcome. Canonical guidance: `$HAPA_FRONT_DOOR_ROOT/docs/ECOSYSTEM_STAGE_AND_PARTICIPATION.md` ([public copy](https://github.com/calderwong/hapa/blob/main/docs/ECOSYSTEM_STAGE_AND_PARTICIPATION.md)).
<!-- HAPA_ECOSYSTEM_CONTEXT_END -->

`.hapaCatalog` is the local-first Hapa Card Multiverse, Storefront, commerce, merchandising, composition, entitlement, and governed analytics node. It projects diverse Avatar, Item, Scene, Tarot, Song, Hell Week, Protocol, Skill, Node, Quest, Set/Deck, pointer, media-derivative, and unknown Card forms without flattening their source schemas or implying sellability.

Universal Hapa Card Plane v1 is released. Card identity, revision, search, history, comments, and lineage are consumed from Overwind; Catalog-specific products, offers, rights, media pools, buyer Decks, Avatar Equip state, merchandising, entitlements, analytics, Operator Shell policy, and source snapshots remain local projections. See [Overwind Card subscriber](docs/OVERWIND_CARD_SUBSCRIBER.md) and [origin contract](docs/OVERWIND_CARD_ORIGIN.md).

`.hapaCatalog` is an agent-native retail and distribution operating environment. Accountable Hapa agent-identities receive modular Operator Shells for a geography, product line/type, brand, portfolio, or their intersections, then use catalog, inventory, forecast, purchasing, logistics, marketing, ecommerce, and evidence capabilities to understand and operate the business from the bottom up.

Path tokens: `$HAPA_CATALOG_ROOT` is this checkout, `$HAPA_CATALOG_STATE_ROOT` is external mutable state, and `$HAPA_OVERWATCH_KANBAN_ROOT` owns the append-only board. Concrete workstation paths belong in local environment configuration, not committed documentation.

## Catalog source editions

[GitHub main](https://github.com/calderwong/hapa-catalog-node) contains the reviewed application source. The [project page](https://calderwong.github.io/hapa-catalog-node/) links to setup and documentation. The hosted demo was a one-time snapshot.

Catalog is a local-first prototype. The owner's checkout also holds the generated Card catalog, source snapshots and local evidence needed to reproduce past pilot results. A fresh clone can use the included 100-SKU fixture. Private inputs stay with their owners. See [repository readiness](docs/REPOSITORY_READINESS.md) for the publication boundary.

Management Constellation UI governance: [design architecture](docs/MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md), [design-system adoption and extension rules](docs/MANAGEMENT_CONSTELLATION_DESIGN_SYSTEM_ADOPTION.md), and [component showcase](docs/MANAGEMENT_CONSTELLATION_SHOWCASE.md). The owning checkout retains the historical golden walkthroughs under `docs/audits/`.

## Documentation map

- [Canonical documentation index](docs/INDEX.md)
- [Feature description and how-to](docs/HAPA_CATALOG_FEATURE_GUIDE.md)
- [Generated surface census](docs/SURFACE_CENSUS.md), [API reference](docs/API_REFERENCE.md), and [CLI reference](docs/CLI.md)
- [Contract/protocol index](docs/CONTRACT_INDEX.md), [feature parity](docs/FEATURE_PARITY.md), and [security](SECURITY.md)
- [Runbook](docs/RUNBOOK.md), [release handoff](docs/RELEASE_HANDOFF.md), and [repository readiness](docs/REPOSITORY_READINESS.md)

## Hapa Invariants

- Local-first and loopback by default.
- One feature spine feeds API, CLI, web, desktop, and tests.
- Product truth is a typed item graph; search and forecast views are projections.
- Every mutation records provenance and an audit event.
- Runtime DBs, tokens, logs, imports, forecasts, and projections stay out of Git.

## Quick Start

```bash
npm ci
npm run docs:surfaces
npm run docs:check
npm run repo:check
node bin/hapa-catalog.mjs self-test
npm start
```

Open `http://127.0.0.1:8770` and select **Help · Feature Guide** for the in-app documentation viewer. Use **Import 100 SKUs** to try the included local fixture. [AGENTS.md](AGENTS.md) covers safe edits and verification.

## Agent-Native Operator Shells

The Hapa Agent Registry owns stable agent identity, runtime presence, and capability discovery. `.hapaCatalog` attaches the retail operating assignment: mission, effective business scope, capabilities, policies, capital envelope, memory references, autonomy mode, decisions, actions, and outcomes.

```bash
node bin/hapa-catalog.mjs shells contract
node bin/hapa-catalog.mjs scopes list --active
node bin/hapa-catalog.mjs shells list
node bin/hapa-catalog.mjs shells resolve-scope --id <shell-id>
node bin/hapa-catalog.mjs registry projections --capability forecast.run
node bin/hapa-catalog.mjs registry discover --registry-url http://127.0.0.1:8737
```

The contract and the complete bottom-up operating loop are documented in [`docs/AGENT_NATIVE_OPERATING_MODEL.md`](docs/AGENT_NATIVE_OPERATING_MODEL.md). The machine-readable schema is [`docs/contracts/hapa.operator-shell.v1.schema.json`](docs/contracts/hapa.operator-shell.v1.schema.json).

The lovable workspace layer composes that same governed state into the agent operating room, guided onboarding, accessible identity/scope map, council decision room, spend cockpit, multi-lever sandbox, and expected-to-realized outcome story. It adds no implicit authority and no external writes. Its schema is [`docs/contracts/hapa.lovable-agent-workspaces.v1.schema.json`](docs/contracts/hapa.lovable-agent-workspaces.v1.schema.json).

Release acceptance, migration/restore, security, performance, screenshots, known limits, and the operator walkthrough are collected in [`docs/AGENT_NATIVE_V1_RELEASE_PACKET.md`](docs/AGENT_NATIVE_V1_RELEASE_PACKET.md).

```bash
node bin/hapa-catalog.mjs demo seed-agent-native
node bin/hapa-catalog.mjs workspaces identity-map
node bin/hapa-catalog.mjs workspaces room --id shell-demo-cascadia
node bin/hapa-catalog.mjs decision-room get --id council-session-demo-atlas-q3-v1
node bin/hapa-catalog.mjs spend cockpit
node bin/hapa-catalog.mjs scenario list
node bin/hapa-catalog.mjs workspaces stories
```

`hapa.registry-business-capability.v1` projects each canonical `registry_agent_id` into versioned capabilities, discoverable endpoints, action/artifact types, and Shell references. When the Registry is offline, discovery truthfully returns the local catalog projection in degraded mode; private Shell memory, policies, capital, decision rights, and credentials never enter this boundary.

Default service URL:

```text
http://127.0.0.1:8770
```

The server creates the local token under the external state root unless `HAPA_CATALOG_TOKEN` is set. Override the state root with `HAPA_CATALOG_STATE_ROOT`; granular data, artifact, runtime, token, and database path environment variables remain available for controlled deployments.

## CLI

```bash
node bin/hapa-catalog.mjs health
node bin/hapa-catalog.mjs capabilities
node bin/hapa-catalog.mjs import --file data/fixtures/sample_catalog.csv --dry-run
node bin/hapa-catalog.mjs import --file data/fixtures/sample_catalog.csv
node bin/hapa-catalog.mjs fixtures demo-catalog --limit 100
node bin/hapa-catalog.mjs fixtures import-demo-catalog --limit 100
node bin/hapa-catalog.mjs mapping save --file data/fixtures/supplier_mapping.json
node bin/hapa-catalog.mjs mapping preview --mapping-file data/fixtures/supplier_mapping.json --records-file data/fixtures/supplier_source.json
node bin/hapa-catalog.mjs items search alpha
node bin/hapa-catalog.mjs forecast run --sku ALPHA-RING-9 --location main-bin
node bin/hapa-catalog.mjs forecast dashboard --increment weeks --granularity category
node bin/hapa-catalog.mjs forecast override --sku ALPHA-RING-9 --bucket-start 2026-07-19 --field projected_units --value 42 --reason-code pilot_adjustment --rationale "Design partner expects promo lift"
node bin/hapa-catalog.mjs forecast experiment --sku ALPHA-RING-9 --methods baseline seasonal promotion --assumption-set-id assumption-seasonal-promo
node bin/hapa-catalog.mjs forecast subscriber-payload --granularity sku
node bin/hapa-catalog.mjs forecast actuals --file actuals.json
node bin/hapa-catalog.mjs forecast quality --sku ALPHA-RING-9
node bin/hapa-catalog.mjs market retrieve --upc 075375927016
node bin/hapa-catalog.mjs market prices --asin B095QX1FSR
node bin/hapa-catalog.mjs market amazon-listing --upc 075375927016
node bin/hapa-catalog.mjs market listing --sku B095QX1FSR
node bin/hapa-catalog.mjs cards list
node bin/hapa-catalog.mjs cards place --card-id card-avatar-forecast-friend --target-type process --target-id forecast.cycle --role governor --decision-mode review_required
node bin/hapa-catalog.mjs decisions context --process-key forecast.cycle
node bin/hapa-catalog.mjs decisions run --process-key forecast.cycle
node bin/hapa-catalog.mjs processes run-due --force
node bin/hapa-catalog.mjs mdm detect --threshold 0.5
node bin/hapa-catalog.mjs mdm duplicates
node bin/hapa-catalog.mjs digital list
node bin/hapa-catalog.mjs connectors validate
node bin/hapa-catalog.mjs connectors run --connector-id connector-erp-plm
node bin/hapa-catalog.mjs performance report --measured-skus 1000 --measured-events 5000
node bin/hapa-catalog.mjs schema apply --version catalog-post-mvp-v1
node bin/hapa-catalog.mjs import-review create --file data/fixtures/sample_catalog.csv
node bin/hapa-catalog.mjs sessions create --identity-id local_operator
node bin/hapa-catalog.mjs forecast compare --sku ALPHA-RING-9
node bin/hapa-catalog.mjs pricing scenario --sku ALPHA-RING-9
node bin/hapa-catalog.mjs publishing run --channel storefront
node bin/hapa-catalog.mjs quality evaluate
node bin/hapa-catalog.mjs desktop package
node bin/hapa-catalog.mjs lineage export --dataset catalog_items
node bin/hapa-catalog.mjs backup run
node bin/hapa-catalog.mjs next-cycle run --phase all
node bin/hapa-catalog.mjs next-cycle run --phase continuation
node bin/hapa-catalog.mjs next-cycle run --phase review-prep
node bin/hapa-catalog.mjs next-cycle run --phase review-execution
node bin/hapa-catalog.mjs next-cycle run --phase review-readout
node bin/hapa-catalog.mjs next-cycle run --phase review-alpha
node bin/hapa-catalog.mjs next-cycle run --phase review-next
node bin/hapa-catalog.mjs next-cycle run --phase review-operating
node bin/hapa-catalog.mjs next-cycle artifacts --phase "Phase 6"
node bin/hapa-catalog.mjs next-cycle tests
node bin/hapa-catalog.mjs ops overview
node bin/hapa-catalog.mjs self-test
```

## Market Enrichment

The node can append marketplace price history to item master records. `POST /v1/market/retrieve` and CLI `market retrieve` accept a CamelCamelCamel URL, ASIN, UPC, supplied page HTML, or explicit history payload keyed by `amazon`, `new`, and `used`.

Provider fetches are recorded even when the remote site returns a challenge page; in that case the node stores identifiers and a retrieval snapshot without inventing price points.

Amazon listing enrichment is available through `POST /v1/market/amazon-listing/retrieve` and CLI `market amazon-listing`. It accepts an Amazon product URL, ASIN, UPC, or supplied page HTML. UPC retrieval resolves through the local item identifier graph first, then falls back to Amazon search if an ASIN is not known. Listing snapshots store title, brand, price, list price, rating, review count, bought-in-last-month signal, bullets, description, documents, and normalized media assets.

## Workbench, Quality, And Connectors

The MVP includes source-to-canonical import mappings with preview cells and numeric unit conversions, duplicate candidate detection and merge survivorship events, digital product objects, forecast actuals with quality remediation, connector contract fixtures, a 100-SKU demo catalog fixture, and repeatable performance reports for the 100k SKU / 1M inventory-event target.

The web and desktop UI expose these in the Workbench and Quality tabs, plus `Import 100 SKUs` in the top operator bar. API callers can use `/v1/fixtures/demo-catalog-100`, `/v1/fixtures/demo-catalog-100/import`, `/v1/import-mappings`, `/v1/import-mappings/preview`, `/v1/mdm/*`, `/v1/forecasts/actuals`, `/v1/forecasts/quality`, `/v1/connectors/*`, and `/v1/performance/reports`.

## Operations Scaffold

The post-MVP board phases are represented by tested local-first operations surfaces: schema migrations with rollback metadata, bulk import review rows, connector dry-run/commit runs, identity sessions and rotation, forecast model comparison, provider cache/run records, Hapa Lance projection exports, pricing scenarios, lifecycle transitions, publishing runs, telemetry registration, organization tenancy, inventory ledger/reconciliation, configurable quality rules and work orders, desktop package plans, lineage exports, retention policies, backup/recovery drill records, review evidence bundles, event envelopes, projection checkpoints, credential references, decision review queues, trust attestations, pilot runbooks, release gate evaluations, review decision records, pilot operation records, platform hardening records, agent governance records, and commercial readiness records.

Use the web/desktop `Ops` tab, API `/v1/ops`, or CLI `ops overview` to inspect all operations rows.

## Forecast Dashboard And Experimentation

The Forecasts surface now includes a filterable planning dashboard for category, brand, state, and SKU review. Operators can switch day, week, month, quarter, or year increments; view trailing actual units, revenue, and cost beside projected units, revenue, and COGS; compare YoY rows; inspect inventory, demand, revenue, cost, and supply graph series; and sort/filter by in-stock supply or simulated supply on order.

Forecast overrides require a reason code and rationale, preserve original/effective values, and flow into the table, graph, subscriber payloads, and audit evidence. Assumption sets, purchase orders, methodology comparisons, scenario branches, hierarchy/granularity contracts, and plan-of-record promotion are available through the local API, CLI, web and desktop interfaces.

## Truth-Weighted Readiness And Roadmap Freeze

The legacy next-cycle generator is frozen by default. `POST /v1/next-cycle/run` and CLI `next-cycle run` return `synthetic_roadmap_frozen`, and the old generation buttons are absent from Ops. Historical HCAT-062 through HCAT-344 artifacts remain readable through `/v1/next-cycle/artifacts` and `next-cycle artifacts`, but they are labeled `scaffold` and excluded from readiness. An explicit `HAPA_CATALOG_ENABLE_LEGACY_DRAIN=1` override exists only for historical contract testing and controlled migration work.

`/v1/summary`, `/v1/ops`, health, capabilities, and the Ops inspector separate five evidence classes: `fixture_proof`, `scaffold`, `live_integration`, `human_review`, and `production_evidence`. Primary metrics are real items from explicitly marked real pilot sources, active sources, open quality exceptions, human-reviewed decisions, acknowledged projections, and accepted pilot outcomes. Fixture imports and generated artifacts remain visible without masquerading as production proof.

Artifact/test-run creation is idempotent by phase/type/subject or test target. The CLI self-test no longer invokes roadmap generators, so repeated verification does not grow durable readiness evidence. Automated coverage includes `npm test`, `node bin/hapa-catalog.mjs self-test`, `npm run web:e2e`, and `npm run desktop:smoke`.

## Hapa Cards And Governance Placement

The node includes a Hapa card registry for Avatar and Protocol cards, placement slots for governance roles, catalog/SKU domains, SKUs, identities, global protocol guardrails, and repeating process cycles.

The seeded examples place an Inventory Governor Avatar over `in-stock`, a Forecasting Friend Avatar over `forecast.cycle`, and a Source Truth Protocol over all decisions. `GET /v1/hapa-decision-context` resolves the active card context for a process, and `POST /v1/hapa-decisions/run` records an auditable decision run with routed cards and required reviews.

The web and desktop UI expose this in the Cards tab with draggable cards and role/domain/process drop zones. Details live in `docs/HAPA_CARD_PLACEMENT.md`.

## Source-Backed Hapa Card Commerce

In the recorded owner pilot, the Card Shop turned 1,947 canonical Hapa Dev Proto Cards and 74 Hapa Avatar Builder Cards into 2,021 products/SKUs, 4,042 deterministic reference offers, and 7,915 typed media inventory units. The Hapa Protocol is the default rights owner and the independently replaceable Brand, Manufacturer, Distributor, and Seller on every offer. Product/media data is source-backed; prices and offer terms are explicitly `fixture_reference`.

The owner workflow publishes the 2,021-product commerce corpus and 11 governance Cards through a durable, append-only Overwind origin journal. Qualified IDs prevent commerce/governance collisions; revisions retain offers, pools, source snapshots, group relationships, and tombstones. A staged export is never called replicated until Overwind returns both a durable acknowledgement and ledger cursor. See [the Overwind Card origin contract](docs/OVERWIND_CARD_ORIGIN.md).

```bash
npm run cards:source-census
npm run cards:media-audit
npm run cards:generate
node bin/hapa-catalog.mjs card-catalog import
node bin/hapa-catalog.mjs card-catalog products --source-family hapa_avatar_builder
node bin/hapa-catalog.mjs card-catalog get --id HCARD-AVATAR-RED-REAPER
```

Use the live `Card Shop` tab for filters, detail, offers, parties, collections, inventory, fingerprints, quarantine, and generation/import receipts. The Electron shell uses the same API. The retired demo showed 120 products with fixture pricing. Start with [`docs/HAPA_CARD_COMMERCE_RELEASE.md`](docs/HAPA_CARD_COMMERCE_RELEASE.md).

## Web And Desktop

- Web UI: `npm start`, then open `http://127.0.0.1:8770`.
- Desktop UI: `npm run desktop`.
- Browser E2E: `npm run web:e2e` launches local Chrome through Playwright and clicks the rendered operator workflows.
- Desktop launch E2E: `npm run desktop:smoke` starts the Electron executable, main process, and a real `BrowserWindow`, verifies the rendered shell and healthy service, then exits cleanly.

The first-party browser and Electron UI establish a 30-minute, HttpOnly same-origin loopback session automatically; no token copy/paste is required. Every protected UI request shares the [`hapa.catalog-ui-session-recovery.v1`](docs/HAPA_UI_SESSION_RECOVERY_PROTOCOL.md) gateway: a typed pre-dispatch authentication rejection triggers one coalesced bootstrap and one request replay, while ambiguous network/server failures never replay. Feature views preserve context and show connection state instead of false empty data. Explicit Sign Out survives reload and can only be reversed with explicit Reconnect. API and CLI clients continue to use bearer credentials. Bootstrap is disabled when the server binds beyond loopback.

## GitHub Pages and local operation

The [project page](https://calderwong.github.io/hapa-catalog-node/) directs visitors to the source. For the working Storefront, analytics, API and local persistence, use the loopback service above. The [historical demo notes](docs/GITHUB_PAGES_DEMO.md) describe what the one-time snapshot included.

## Hapa Board

Board project id: `hapa-app-hapa-catalog-node`

Canonical event store: `$HAPA_OVERWATCH_KANBAN_ROOT/data/hapa-app-hapa-catalog-node/events.ndjson`.

The owner retains a local board summary in `board/BOARD.md`. The canonical board record is the append-only Overwatch Kanban event log.

Board Drain v1 operating rules and its pre-change characterization evidence are documented in [`docs/BOARD_DRAIN_V1_OPERATING_CONTRACT.md`](docs/BOARD_DRAIN_V1_OPERATING_CONTRACT.md) and [`docs/BOARD_DRAIN_V1_CHARACTERIZATION_BASELINE.md`](docs/BOARD_DRAIN_V1_CHARACTERIZATION_BASELINE.md). Run `npm run board-drain:smoke` to verify the frozen dependency graph and `npm run board-drain:characterize` to re-run the isolated contract/restore baseline.

## Hapa Card Storefront

Open **Storefront** in the local web/Electron app for the buyer-facing Hapa Card atelier: art-led discovery, consumer facets, product media and license offers, explainable recommendations, comparison, saved Cards, a revalidating cart, deterministic test checkout, idempotent orders, receipts, and entitlements. Card Shop remains the internal operator console; both surfaces use one commerce truth.

See [docs/STOREFRONT.md](docs/STOREFRONT.md). The historical showcase was built from selected local data.

## Verification

Run `npm test` on Node 25 or newer. In the [published edition](SOURCE_PACKAGE.md), the test runner creates one temporary synthetic collection for all workers. It exercises the source adapters, import, SQLite, authenticated HTTP, checkout and path redaction without reading private stores. The two historical audit checks still require the owner's screenshots and census.

The owner checkout uses its original source fingerprints and private inputs. `HAPA_CATALOG_REQUIRE_OWNER=1 npm test` requests that strict mode explicitly and requires all historical evidence. Missing source inputs and changed fingerprints are distinct failures. Keep owner data out of Git.

```bash
npm test
npm run web:e2e
npm run desktop:smoke
npm run performance:smoke
node bin/hapa-catalog.mjs self-test
```

The self-test exercises Hapa health/capabilities, import, item master, inventory, roles, forecast, connector/performance scaffolds, Hapa card decision context, the synthetic-roadmap freeze, telemetry, and audit evidence. It does not generate next-cycle artifacts. The full test suite covers historical generator contracts only with an explicit test override and verifies idempotence.

`npm test` is the unit/API integration layer. `npm run web:e2e` is rendered browser automation, `npm run desktop:smoke` is actual Electron launch evidence, and `npm run pages:smoke` checks a locally generated historical snapshot only. Browser and Desktop failures report a redacted temporary artifact directory; tokens are not included in logs or captured HTML.
