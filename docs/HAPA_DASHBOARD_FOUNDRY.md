# Hapa Dashboard Foundry

`hapa.analytics-dashboard-composer.v2` is the local-first layout engine for governed Analytics Cards. A tile must reference a saved semantic query or sealed chart specification. Layout JSON cannot contain formulas, expressions, raw SQL, calculations, or metric definitions.

The 12-column engine supports add, resize, move, reorder, group, duplicate, recoverable remove/restore, undo, redo, reset, and deterministic static rendering. Version-one layouts migrate losslessly into schema version two. Invalid geometry, unbound components, duplicate IDs, unsupported migrations, and UI-only metrics fail closed.

Dashboard saves use the existing tenant-scoped analytics configuration API. They are authorized, idempotent, ETag-protected, locally versioned writes with history. Each receipt records one configuration write and zero operational, metric, or external writes.
