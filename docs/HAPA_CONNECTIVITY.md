# Hapa Connectivity

## Identity

- Node id: `hapa-catalog-node`
- Display name: `.hapaCatalog`
- System group: `card-multiverse/commerce/analytics/operations/trust`
- Board id: `hapa-app-hapa-catalog-node`
- Canonical source: `$HAPA_CATALOG_ROOT`
- Runtime state: `$HAPA_CATALOG_STATE_ROOT`
- Loopback endpoint: `http://127.0.0.1:8770`
- LaunchAgent: `ai.hapa.catalog`

## Reads From

- Product catalog files and API payloads.
- Supplier, ERP/PLM, marketplace, WMS/3PL, CRM/order, and manual sources.
- Hapa Agent Registry identities when configured.
- Hapa Telemetry discovery when configured.
- Overwind canonical Card heads, history, comments, lineage, acknowledgements, and projection watermarks.
- Read-only Avatar Builder and Hapa Dev Proto/Hell Week source projections through explicit adapters.

## Writes To

- Local SQLite item master and inventory store.
- Audit events and self-test artifacts.
- Overwatch Kanban board events.
- Optional Lance-compatible projection records.
- Optional Overwatch/open-task remediation cards.
- Overwind origin journal and acknowledged Card events through the governed origin contract; local commerce hydration never becomes an alternate Card head.
- Local buyer Deck/Equip/Owned, merchandising, analytics, and evidence projections. No source repository, payment, fulfillment, or provider write is implied.

## Related Nodes

- Hapa Telemetry Node: discovery, health, and graph status.
- Hapa Lance Node: item, quality, and forecast projections.
- Hapa Agent Registry Node: agent identities and role-aware suggestions.
- Hapa front door: ecosystem route and operator launch context.
- Hapa Quest Keeper / Overwatch Kanban: board state and work evidence.
- Overwind: canonical acknowledged Card identity/history and serving projections.
- Hapa Worldbuilding Wiki and Hapa Second Brain: source-linked retrieval projections refreshed after canonical docs/manifests.

## Registry Surfaces

- Hapa front door: `docs/NODE_MAP.md`, Node Space, and local service health.
- Hapa Telemetry: node-type registry plus the live discovery record for `hapa-catalog-node`.
- Hapa Quest Keeper: project `hapa-app-hapa-catalog-node` and its append-only Overwatch event log.
- Hapa Overwatch: ecosystem status board, source index, and Mac node runbook.
- Hapa Worldbuilding Wiki: technical node index and fact page.

Registry entries point to the canonical source and external runtime state above. They do not copy bearer tokens or SQLite runtime data into Git-tracked files. The canonical interface inventory is [SURFACE_CENSUS.json](SURFACE_CENSUS.json); external registries should link or ingest it rather than maintain independent route counts.
