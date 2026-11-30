# Card Multiverse Query v2

The source-aware query spine filters source, native schema kind, semantic type, canon, formation, forge run, source set or buyer Deck, hardpoint, typed relationship, history event, media role, and commerce state. Facet counts include the exact represented Card IDs and assert reconciliation against the result set.

Absence is part of the contract. `missing`, `not_applicable`, `unresolved`, `unauthorized`, and `unsupported` are distinct filter values and safe error kinds. They are never collapsed into an empty string or a generic unknown state.

Query order is canonical, so a complex combination of facets, grid/list route, and resident Card selection serializes to one stable deep link and restores exactly. Static output is read-only and labels dynamic-available behavior as preview-only, source-only Cards as evidence browse, and equip-only Cards as local proposals. No query path writes to a source or external system.

Parity entry points are `CatalogCore.hapaCardMultiverseQuery`, `GET /v2/card-query`, `card-catalog query-v2`, the shared web/Electron server route, and the static `multiverse-command.html` showcase. They use the same v2 contract and canonical query vocabulary.
