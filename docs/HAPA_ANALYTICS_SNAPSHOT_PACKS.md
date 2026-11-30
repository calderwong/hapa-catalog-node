# Immutable analytic snapshot packs

An Evidence Vault pack fans CSV, JSON, SVG, PNG, and PDF facets from one semantic query fingerprint. CSV/JSON/SVG are generated directly from governed cells and their accessible twins. PNG/PDF seal renderer-produced bytes when applicable; absence remains `not_applicable` rather than a fabricated file.

Every immutable manifest retains query and filters, metric versions, stable cells, lineage, actor, generated time, scope, truth, accessible narrative/table, individual artifact digests, a pack digest, and reproduction instructions. Verification recomputes every digest. Creating again appends a version chained to the previous digest; overwrite is forbidden.
