# HCAT-665 · Trust Observatory rendered acceptance

Verified 2026-07-12 against the local `.hapaCatalog` runtime.

- Ingestion freshness, fact coverage, redacted rejects, dimension joins, metric tests, cache/materialization age, query latency/errors, stale dashboards, and source-to-consumer lineage are visible.
- Technical availability/latency/errors and business-data coverage/joins/tests/truth/freshness remain separate planes; neither silently substitutes for the other.
- Selecting a stale dashboard illuminates its full source → ingestion → fact → join → metric → cache → query → dashboard path and independently labels technical versus business-data impact.
- Rejected events expose reason codes and safe summaries only. Recovery opens as a preconditioned, proposal-only record with zero source, dashboard, reprocess, or external mutation.
- Rendered proof covers desktop, tablet, 390px mobile, 200% zoom, keyboard, screen-reader landmarks, forced colors, reduced motion, operational states, five representations, static twin, same-origin traffic, and zero console errors.

Proof: `docs/audits/assets/2026-07-12/trust-observatory/`
