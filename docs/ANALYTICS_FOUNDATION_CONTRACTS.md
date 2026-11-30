# Analytic Constellation Foundation Contracts

The foundation gives humans and agents one question language and one evidence descent. It is descriptive and read-only: neither contract grants authority or performs an external write.

## Four-role operating-question matrix

`hapa.operating-question-matrix.v1` defines the operating questions for Ecommerce, Distributor, Manufacturer, and Reseller roles at daily, weekly, and monthly cadences. Every question names its metrics, dimensions, canonical drill path, decision, possible governed actions, and required evidence.

Shared concepts are deliberately small: profitable demand, service and availability, plan versus actual, and evidence freshness. They create a common conversation without pretending the roles are identical. Role-specific concepts preserve the distinct mechanics of buyer journeys and merchandising, network flow and supplier service, manufacturing flow and quality, and channel economics and the digital shelf.

The example is a complete baseline, not a dashboard layout. Role dashboards may select and order questions for a context, but they must not change question meaning or calculate a second UI-only definition.

## Canonical performance drill graph

`hapa.performance-drill-graph.v1` is the shared, reversible descent:

`outcome → node → sphere → cohort → SKU/operation → actor → action → receipt → evidence`

Every adjacent pair has a forward and reverse edge. Nodes, edges, the complete path, dossiers, and context fingerprint have stable references. Back and Forward preserve branch state; clearing to a level removes descendants only. A copied path contains stable node references and the context fingerprint so a human, agent, API, CLI, static proof, or later session can reopen the same analytic claim.

The selected dossier remains resident on desktop, becomes adjacent or tabbed on tablet, and automatically reveals on mobile without losing the selected source. Comparison is exactly two independent branch cursors under one shared context with a semantic difference table.

The visual composition is Outcome anchor → pinned breadcrumb spine → branch canvas → selected dock → resident dossier → receipt/evidence stack. Forward draws and Back rewinds the semantic segment. Reduced-motion mode changes state immediately and moves focus. Provenance X-ray illuminates the entire selected path without adding or hiding facts.

Visual, Narrative, Table, JSON, and Explain are equal renderings of the same result. Loading, empty, partial, stale, offline, error, mixed-truth, and privacy-suppressed behavior preserves context and provides a safe recovery. The accessible ordered-tree twin, keyboard path, announcements, contrast, 200% zoom, reduced-data behavior, and 38px controls are part of the contract rather than downstream decoration.

Opening a governed action reveals its details only. Execution remains an authority-evaluated action-contract operation, unauthorized values never enter the DOM or accessibility tree, and evidence references are immutable.

## Files

- `docs/contracts/hapa.operating-question-matrix.v1.schema.json`
- `docs/contracts/examples/hapa.operating-question-matrix.v1.example.json`
- `docs/contracts/hapa.performance-drill-graph.v1.schema.json`
- `docs/contracts/examples/hapa.performance-drill-graph.v1.example.json`
- `test/analytics-foundation-contracts.test.mjs`

The interoperable versioned object family built on this foundation is documented in [`HAPA_ANALYTICS_OBJECT_CONTRACTS.md`](HAPA_ANALYTICS_OBJECT_CONTRACTS.md). It reuses the role/context/evidence boundaries here and does not introduce a UI-only calculation or action-authority path.
