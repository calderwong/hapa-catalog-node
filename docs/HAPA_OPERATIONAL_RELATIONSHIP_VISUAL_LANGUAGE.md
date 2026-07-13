# Hapa operational relationship visual language

Contract `hapa.analytics-operational-relationship.v1` defines Gantt/timeline, supply-flow Sankey, node graph, facility map, scatter/bubble, treemap, and capacity/constraint primitives.

Every node and edge carries stable ID, stable cell, type, state, value, unit, capacity/utilization where applicable, truth, and evidence references. Edges must resolve to existing distinct nodes. Timeline bounds, geographic bounds, scatter coordinates, treemap parents, flow/capacity units, and explicit unplaced records fail closed.

Blocked nodes produce a deterministic bidirectional constraint ripple: reverse traversal names every upstream cause; forward traversal names every downstream consequence. Capacity above 100% must be explicitly warning or blocked. The accessible ordered twin contains every node, edge, and unplaced record; keyboard traversal and upstream/downstream commands never depend on the canvas.

Compiler: `src/domains/analytics/operational-relationship-primitives.mjs` · tests: `test/analytics-operational-relationship-primitives.test.mjs` · live proof: `web/operations-transit-board.html` · static proof: `docs/operations-transit-board.html` · authority/writes: none/0.
