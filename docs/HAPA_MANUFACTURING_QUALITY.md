# Hapa Manufacturing Quality

HCAT-650 derives Availability, Performance, Quality, and OEE from exact production-run inputs. It also preserves first-pass yield, scrap, rework, defect reasons, downtime loss, acceptance, lot/batch provenance, corrective actions, warranty, returns, customer feedback, freshness, and stable result cells.

The Loss Prism separates the OEE ring into A/P/Q, then connects the selected loss to yield trend, Pareto, defect/lot matrix, acceptance, corrective action, customer feedback, and a resident run dossier. OEE components and loss attribution remain formula-tested and drillable. Visual, narrative, table, JSON, and explanation views share the same run and evidence identity.

Tenant and quality-role checks fail closed. Run/downtime time, good/scrap, first-pass/rework, performance, acceptance, lot, action, customer-signal, enum, and selection errors are typed. Corrective actions are proposals without execution authority. Operational, configuration, and external writes remain zero.

Run `node --test test/analytics-manufacturing-quality.test.mjs` and `npm run loss-prism:web-smoke` for contract and rendered proof.
