# .hapaCatalog Feature Guide and How-To Sheet

Version: Board Drain v1 internal pilot · July 2026  
Audience: buyers, catalog operators, planners, analysts, reviewers, and Hapa agents  
Authority: local-first operator guide; it does not grant commerce, source, or external-action authority

## 1. What `.hapaCatalog` is

`.hapaCatalog` is the local Card plane for discovering, understanding, composing, merchandising, governing, and test-purchasing Hapa Cards. A “Card” can represent an Avatar, Item, Scene, World, Tarot identity, Hell Week record, Protocol, Skill, Node, Quest, Song, source Set/Deck, or another evolving source-native form.

Hapa Cards are products in the broader Hapa sense: stable, reusable identities with source, lineage, presentation, and behavior. Some are specialized operating/governance products. Product identity alone never implies a commerce SKU, offer, stock position, entitlement, or media pool; those relationships remain explicit and separately evidenced.

The application deliberately keeps several ideas separate:

- **Identity** says what the Card is and which source owns that claim.
- **Lineage** says where it came from, which parent/version/run produced it, and which evidence supports the relationship.
- **Forging** records declared inputs, recipes, transformations, outputs, and history without erasing any parent identity.
- **Media** says what artwork, video, document, model, or other asset is available.
- **Commerce** says whether a distinct offer is eligible, who sells it, what it costs, and how much stock is available.
- **Composition** says how a buyer arranges Cards in a named Deck or Avatar Equip proposal.
- **Ownership** requires a receipt and entitlement; discovery, wishlisting, Deck membership, or Equip intent is not ownership.
- **Analytics** describes observed or modeled facts with explicit truth, freshness, grain, formula, and evidence.

Nothing becomes canon, rare, purchasable, equipped, owned, or production-proven merely because the UI presents it attractively.

## 2. Reading the application shell

The top of the application carries four persistent controls:

1. **Perspective** changes how information is framed: Executive, Operator, Agent, or Evidence. It does not change underlying truth or permission.
2. **Business role** changes default questions and instruments: Blended, Ecommerce, Distributor, Manufacturer, or Reseller.
3. **Management context** preserves active node, sphere, scenario, truth, density, and sync time.
4. **Attention bar** keeps the current highest-priority exception visible while you move between nodes.

Use `⌘K` or `Ctrl+K` to open Universal Command. Search for a node, SKU, agent, scope, flow, evidence object, saved workspace, or command.

## 3. Feature map

### Now

- **Agents** — inspect Operator Shell identities, business scopes, assignments, authority, capital envelopes, councils, actions, receipts, outcomes, and learning.
- **Board** — view the append-only project board, dependency readiness, owners, priorities, evidence, and completion state.

### Analytics

- **Control Tower** — answer the first six operating questions and descend from outcome to metric, cell, fact, source, and immutable evidence.
- **Query Studio** — compile natural language or structured intent into a bounded, parameterized, permission-checked semantic plan.
- **Metric Library** — search certified metric definitions, formulas, units, grains, dimensions, owners, versions, lifecycle, and sensitivity.
- **Watches** — inspect deterministic rules, baselines, thresholds, boundary crossings, current cells, consequence, owner, triggers, and false-positive learning.
- **Reports** — build local snapshots and scheduled briefs; external delivery remains separately authorized.
- **Data Health** — separate technical availability from business-data completeness and trace stale dashboards upstream.

### Business

- **Items** — product/SKU master, identifiers, packaging, supplier, inventory, media, market history, and forecast evidence.
- **Card Shop** — operator-facing Card catalog with source/form/canon/formation/history/media/commerce facets, source-backed inline identity thumbnails, explicit missing-art markers, and offer inspection.
- **Storefront** — buyer-facing multi-universe discovery, search, merchandising, dossier, lineage, comparison, Deck, Equip, cart, checkout, receipt, and Owned journey.
- **Inventory** — stock state, availability, risk, inbound supply, service, portfolio, and evidence-backed proposals.
- **Forecasts** — actual/forecast/plan/target, assumptions, scenarios, overrides, experiments, hierarchy, supply, and plan versions.
- **Market** — local market-price and listing snapshots with source and timestamp evidence.

### Control

- **Workbench** — preview and import source mappings, connector contracts, and catalog transformations.
- **Quality** — see validation failures, remediation work, acceptance state, and readiness constraints.
- **Ops** — runtime health, replay, provider, migration, backup, release, and operational evidence.
- **Governance** — identity arbitration, roles, permissions, provider contracts, rights, and explicit decisions.
- **Cards** — specialized Hapa Card products used as relationship-aware operating artifacts, with placement, routing, and truthful source-art-or-glyph identity aids.
- **Audit** — immutable actions, receipts, decisions, evidence bundles, and release checkpoints.
- **Guide** — this searchable handbook and its role-based quick starts.

## 4. Storefront: discover, compare, build, buy, own

### Browse Card universes

1. Open **Storefront**.
2. Choose a source portal such as Avatars, Items/Relics, Scenes/Worlds, Tarot, Hell Week, Protocols, Skills, Nodes, Quests, Songs, or Sets/Decks.
3. Read the universe’s truth boundary. Some sources are commerce projections; others are browse-only.
4. Filter by source, form, semantic type, canon, formation, run, collection, hardpoint, relationship, history, media role, or commerce state.
5. Copy the route to preserve every active facet and selection.

### Search and inspect a Living Card dossier

1. Press `/` in Storefront to focus search.
2. Search by title, identity, form, relationship, source set, or semantic signal.
3. Open a result. The dossier adapts to the source-native form rather than forcing every Card into one schema.
4. Inspect identity, source contract/version, parents, derived versions, asset roles, history, memberships, hardpoints, canon, formation, and commerce separately.
5. Use Visual, Narrative, Table, JSON, and Explain views when available; they reference the same identity and evidence.

### Compare Cards

1. Stage two to four Cards from search, dossier, or recommendations.
2. Open Compare.
3. Shared fields align; form-native fields remain separate.
4. `Missing` means the field should exist but is absent. `Not applicable` means the schema does not use that field. `Unknown` and `unresolved` stay explicit.
5. Compare never merges identities or changes an offer.

### Build a named Deck

1. Open **Deck Builder** from Storefront or a recipe.
2. Create or import a named Deck.
3. Arrange Cards in Library, Active, and Sideboard roles.
4. Inspect source set/deck membership separately from the buyer-authored Deck.
5. Rename, clone, reorder, version, compare revisions, or restore a prior version.
6. Deck edits are local append-only composition state; they do not imply purchase, ownership, canon, or upstream mutation.

### Equip an Avatar

1. Open **Equip Chamber** from an Avatar dossier, recipe, Deck, or Owned Card.
2. Select the target Avatar and source version.
3. Stage Items against declared hardpoints or equipment slots.
4. Inspect `valid`, `incompatible`, `unknown`, and `missing evidence` states.
5. Use suggested substitutes only when their compatibility evidence is explicit.
6. Save the local proposal. Attaching or applying it upstream requires a separate governed action contract.

### Use a guided starter recipe

Choose Avatar Loadout, Protocol Stack, Scene Cast, Tarot Reading, Hell Week Run, or Free Build. Each recipe shows curator/version, required roles, why each Card fits, valid substitutes, gaps/conflicts, and a preview before seeding a Deck or Equip proposal.

### Cart, checkout, receipt, and Owned

1. Select a specific eligible offer—not just a Card identity.
2. Verify Seller, manufacturer/distributor/rights roles, availability, price truth, stock, rights, and evidence timestamp.
3. Review the build-to-cart diff so only intended purchasable lines enter the cart.
4. Checkout uses the deterministic local test provider in the internal pilot. It performs no external financial write.
5. A successful local test order creates an immutable receipt and entitlement snapshot.
6. Open **Owned** to see license, edition, source identity, complete entitled media manifest, receipt, and safe next actions.

## 5. Operator workflows

### Distinguish similar product identities

1. Scan the thumbnail, product name, source, and SKU as one identity unit in Card Shop, Item Master, command search, Market, singular-SKU Inventory/Forecast rows, Quality, and product-specific Ops queues.
2. Treat the thumbnail as a recognition aid only. Text identity, source, stable SKU/product ID, and evidence remain authoritative.
3. A lettermark with a dashed edge means no qualified source preview is available. It is explicitly generated interface chrome, not source art.
4. Image failures keep the row geometry stable. Only a typed expired-session rejection may refresh the connection and retry the same protected preview once; 404, network, and server failures remain fallback state.
5. Governance Hapa Cards are specialized products. Without an explicit, exact commerce-product/media relationship, they retain their own Card-kind glyph. Never match artwork by a similar name.

### Recognize and route specialized Hapa Cards

1. Open **Cards** and read the Card name, kind, source pointer, role, and compact identity marker together.
2. Treat `product_identity` as a specialized-product classification, not as proof of a commerce SKU, offer, stock position, entitlement, or media record.
3. Current governance Cards report `commerce.link_state=unlinked`, `commerce.projection_state=not_projected`, and `primary_media=null`. The deterministic Avatar, Protocol, or other Card-kind glyph is therefore the truthful visual identity.
4. `source_node` plus `card_ref` locate the source claim but do not authorize or infer source art. Artwork may appear only after an explicit exact product/media relationship supplies a safe descriptor; names are never join keys.
5. Place the Card on a role, domain, SKU, identity, governance scope, or repeating process. Confirm whether it attaches context or requires review before running the process.

### Import or map catalog data

1. Open **Workbench**.
2. Select or create a mapping contract.
3. Preview the source record and normalized product/SKU/inventory result.
4. Resolve required-field, identifier, unit, privacy, and duplicate findings.
5. Run a dry-run first. Commit only after the preview and quality evidence match intent.

### Review inventory and replenishment

1. Open **Inventory** and select a facility/SKU cell.
2. Inspect on-hand, reserved, held, committed, available, and in-transit quantities independently.
3. Review days supply, service risk, inbound timing, demand evidence, and freshness.
4. Stage transfer, reorder, expedite, markdown, or liquidation proposals. These controls do not execute operations.
5. Use Replenishment Forge and Capital Reservoir analytics for scenario, safety stock, open-to-buy, and service/margin consequences.

### Forecast and plan

1. Open **Forecasts** and select grain, time increment, scope, and scenario.
2. Keep Actual, Forecast, Plan, and Target tracks distinct.
3. Inspect assumptions, methodology, confidence/intervals, seasonality, events, and external signals.
4. Compare model runs or scenario branches.
5. Overrides and target changes require actor, reason, version, and evidence. Actuals are never overwritten.

### Govern identity and providers

1. Open **Governance** for candidate identity conflicts, same-as/no-merge/edition decisions, and downstream impact previews.
2. Use the Provider Certification Hangar for versions, fingerprints, watermarks, replay lag, drift, conformance fixtures, quarantine, and recovery.
3. A failed or private payload is quarantined before projection. Last-known-good remains visibly stale when appropriate.

## 6. Analytics workflows

### Start in Control Tower

1. Set business role, sphere, geography, product/category/SKU, date range, currency, scenario, truth, and freshness.
2. Apply context. The application records what updated, stayed unchanged, was constrained, or was incompatible.
3. Select a health, variance, opportunity, risk, owner, or evidence answer.
4. Descend through KPI → metric → result cell → fact → source → evidence.
5. Copy the stable path or move Back/Forward without losing context.

### Ask a natural-language question

1. Open **Query Studio**.
2. Ask a business question using a certified concept.
3. Resolve ambiguity by choosing among governed metrics or dimensions.
4. Inspect authorization, normalized intent, grain, filters, parameterized plan, bounds, lineage, and cancellation.
5. Unsupported concepts are refused with alternatives; arbitrary SQL is never generated.

### Read a result correctly

Every analytic result cell carries metric/version, value/unit, grain, dimensions, period/as-of, truth class, freshness, quality, confidence, completeness, lineage, authorization context, and a stable cell id. Missing is never silently zero. Forecast, scenario, fixture, production, stale, mixed, and suppressed truth never merge without labels.

### Configure and triage a Watch

1. Open **Watches**.
2. Choose a supported deterministic rule type: threshold, target variance, rate of change, robust MAD, seasonal anomaly, forecast drift, stockout, margin erosion, conversion drop, supplier delay, agent cost, or freshness.
3. Preview the formula against history before saving or enabling.
4. Scrub a trigger to see the exact boundary crossing and contributing cells.
5. Assign, snooze, acknowledge, resolve, or mark false positive. Learning persists; the original trigger is not erased.

### Reports and exports

Reports and snapshot packs preserve filters, metrics, cells, lineage, actor, scope, truth, time, reproduction instructions, version chain, and artifact digest. Local schedules generate snapshots; any external delivery adapter requires separate authorization. CSV/JSON/SVG are generated from the same fingerprint. PNG/PDF stay explicitly not applicable when no renderer artifact exists.

### Data Health and recovery

Use **Data Health** to keep technical uptime/latency/errors separate from business coverage/joins/tests/truth/freshness. Select a stale dashboard to trace source → ingestion → fact → join → metric test → cache → query → dashboard. Rejected records expose redacted reason summaries only. Recovery is a bounded proposal with declared preconditions.

Connectivity follows [`hapa.catalog-ui-session-recovery.v1`](HAPA_UI_SESSION_RECOVERY_PROTOCOL.md). When the local session expires or disappears, all protected features share one same-origin reconnect and resume a typed pre-dispatch rejection at most once. Authentication uncertainty is rendered as connection state, never zero products, empty analytics, or missing board Cards. Ambiguous network/server failures stop for review. Explicit Sign Out remains signed out across reload until Reconnect is chosen.

## 7. Agents, authority, and evidence

Operator Shells have named identity, business scope, allowed actions, thresholds, capital envelopes, and escalation routes. Agent recommendations and proposed actions are interpretations until governed action contracts, acknowledgements, receipts, and measured outcomes exist.

The canonical decision lineage is signal → thesis/forecast → opportunity → proposal → allocation → approval → action → acknowledgement/receipt → outcome → counterfactual → learning. An evidence beam stops when support stops; it never resumes downstream by inference.

## 8. Truth, privacy, and safety rules

- Sources remain read-only unless a separate, explicit action contract authorizes a mutation.
- External commerce, payment, fulfillment, provider, publishing, supplier-contact, and messaging writes are disabled in the internal pilot.
- Raw customer identity, private prompts/notes, credentials, tokens, filesystem paths, and rejected payload bodies never enter analytic or buyer projections.
- Minimum-cohort suppression removes values and references structurally; it is not a blur or hidden DOM node.
- Source sets, scenes, collections, and source-only identities may be discoverable without being purchasable.
- Future source drift requires re-census and deterministic replay.
- Known unresolved identities and missing art stay visible rather than being guessed.

## 9. Keyboard and accessibility

- `⌘K` / `Ctrl+K` — Universal Command.
- `/` in Storefront — focus search.
- `Tab` / `Shift+Tab` — move through controls.
- Arrow keys — traverse supported charts, grids, menus, and suggestions.
- `Enter` / `Space` — select or activate.
- `Escape` — close dialogs, sheets, theaters, or suggestions and restore focus.
- Back/Forward — restore URL-addressable context and Storefront routes.

Every major visualization has a persistent narrative and complete table/list alternative. The application supports forced colors, visible focus, text/icon redundancy, reduced motion/data, 200% zoom, tablet, and 390px mobile layouts.

## 10. Troubleshooting

- **Nothing appears:** clear filters; confirm the source contains records; distinguish empty, no eligible results, insufficient history, and privacy suppression.
- **Data is stale/offline:** inspect the timestamp and last-known-good badge; open Data Health before rebuilding.
- **Protected connection needs attention:** use Reconnect. A dropped session normally repairs itself once; persistent connection state means automatic recovery stopped safely rather than fabricating an empty feature.
- **A Card has no Buy button:** it may be source-only, out of stock, rights-blocked, or missing an eligible offer.
- **A governance Card shows a glyph instead of art:** this is the expected truthful fallback when its specialized product identity has no explicit commerce/media relationship.
- **Equip is incompatible:** inspect the hardpoint, target Avatar version, evidence, and suggested valid substitutes.
- **Query is refused:** use a certified metric/dimension or resolve the presented ambiguity.
- **A value is absent:** check whether it is missing, not applicable, unsupported, unauthorized, or privacy-suppressed.
- **An action does not execute:** most analytic controls intentionally create proposals only; inspect required authority and action-contract preconditions.

## 11. Verification and support

Use **Ops**, **Audit**, and **Data Health** for current local evidence. The direct append-only Overwatch board is:

`http://127.0.0.1:5181/?project=hapa-app-hapa-catalog-node`

The Board Drain v1 closure receipt is `docs/audits/2026-07-12-board-drain-v1-closure-receipt.json`. Cards appended after its recorded sequence are future work and do not alter the closed release scope.
