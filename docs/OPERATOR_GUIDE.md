# Web And Desktop Operator Guide

Use the same workflow in the browser and Electron desktop shell.

For the complete feature description, task recipes, terminology, trust model, shortcuts, and troubleshooting, open **Guide** in the Control group or read the [feature guide](HAPA_CATALOG_FEATURE_GUIDE.md). The generated [surface census](SURFACE_CENSUS.md) is the current inventory.

Current navigation is grouped by intent:

- **Now:** Agents and Board.
- **Analytics:** Control Tower, Query Studio, Metric Library, Watches, Reports, and Data Health.
- **Business:** Items, Card Shop, Storefront, Inventory, Forecasts, and Market.
- **Control:** Workbench, Quality, Ops, Governance, Cards, Audit, and Guide.

Perspective and business-role selectors change framing, density, default questions, and merchandising emphasis. They never change authorization.

For the Management Constellation shell, perspectives, density/saved workspaces, named agents, assignment studio, authority inbox, flow/timeline, performance panorama, and responsive dossier behavior, use the [component showcase](MANAGEMENT_CONSTELLATION_SHOWCASE.md), [design architecture](MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md), and [golden walkthroughs](audits/2026-07-10-management-constellation-golden-walkthroughs.md).

1. Start the node with `npm start` or `npm run desktop`.
2. Wait for the top bar to show `Signed in` and the credential-bound identity; the loopback UI bootstraps an HttpOnly same-origin session automatically.
3. If the session expires or disappears, the shared recovery gateway reconnects and resumes the rejected feature request once. If recovery cannot complete, use `Reconnect`. Explicit `Sign out` survives reload and always requires explicit Reconnect. The UI never asks for or displays the bearer token.
4. Click `Import 100 SKUs` to seed the deterministic demo catalog.
5. Use Items search plus category, brand, and state filters to browse the item master. Inline identity thumbnails appear beside product names in the Item Master, command search, Market, singular-SKU Inventory and Forecast rows, Quality queues, and product-specific Ops rows. A lettermark means source art is unavailable; it is not generated product art.
6. Use Forecasts to filter category, brand, state, or SKU; switch day/week/month/quarter/year increments; compare trailing actuals against forward forecasts; inspect YoY rows; sort by in-stock or on-order supply; and review inventory, demand, revenue, cost, and COGS graph totals.
7. Enter forecast overrides from the Forecast table with a reason code and rationale. The effective table, graph, subscriber payload, and audit evidence update from the same override record.
8. Review Forecast experiments to compare assumptions, methodologies, hierarchy levels, and promoted plans of record before using the output in planning or in-stock processes.
9. Use Board to inspect HCAT cards, checkpoints, evidence, and drained/refill state.
10. Use Ops grouped actions for data, identity, lifecycle, next-cycle, and review operations.
11. Use Cards to place Avatar or Protocol Cards onto roles, catalog domains, SKUs, and repeating processes. Hapa Cards are specialized products: the library, placement controls, process routes, and inspector keep a compact source-art-or-glyph marker beside each Card name, while commerce remains a separate explicit projection.
12. Use Card Shop and Card Multiverse query to browse cross-source Avatar, Item, Scene, Tarot, Song, Hell Week, Protocol, Skill, Node, Quest, Set/Deck, pointer, derivative, and unknown forms. Grid, list, table, and resident dossier identities keep the source-backed thumbnail, source, name, and SKU together so duplicate and near-duplicate names remain distinguishable. Keep source family, schema kind, semantic type, media role, relationship, history, formation, and commerce state as separate facets.
13. Expand `Catalog generation + quality` to inspect source fingerprints, exact counts, artifact validation, quarantine remediation, and the latest import receipt. `Preview generation` writes nothing, `Import artifact` transactionally imports the existing artifact, and `Regenerate + import` atomically replaces the artifact before import.
14. Use **Storefront** to enter buyer mode. Explore featured source portals, deterministic shelves, collection rooms, living dossiers, lineage trails, and source-specific reveals; compare Cards schema-aware; build named Decks; equip compatible Items to Avatar hardpoints; inspect Owned entitlements; edit the revalidating cart; and complete deterministic test checkout. Use **Operator** in the Storefront header to return to Card Shop.
15. Use Analytics to move from Control Tower signals into Query Studio, certified Metric Library definitions, Watches, Reports, and Data Health. Every result retains context, grain, freshness, truth class, cell-level evidence, and reversible descent.

Card Shop price and offer terms are reference fixtures, not approved selling terms. Source repositories remain read-only. To add a different Brand, Manufacturer, Distributor, or Seller, create an entity and change only that offer's role assignment. To extend source libraries, taxonomy, pricing, or media types, follow the versioned contracts linked from `HAPA_CARD_COMMERCE_RELEASE.md` and regenerate before import.

Thumbnail previews are read-only identity aids. For commerce products, the UI requests only a page-bounded safe descriptor and lazy-loads the same-origin preview. Missing or failed media keeps a fixed-size generated identity marker, visible name, source, and SKU.

Governance Hapa Cards follow the same recognition principle through the additive `hapa.specialized-card-product-identity.v1` envelope. Specialized product status does not imply a commerce product, SKU, offer, stock position, entitlement, or media relationship. The current projection is explicitly `unlinked` / `not_projected` with `primary_media: null`, so Card-kind glyphs remain the truthful marker. `source_node` and `card_ref` are source pointers, not artwork joins; only an explicit exact product/media relationship may supply source art. Similar names never create an artwork, identity, lineage, or commerce join.

Desktop parity means the Electron wrapper loads the same web bundle and loopback API, so browser verification and desktop smoke should agree on visible controls and authenticated data.
