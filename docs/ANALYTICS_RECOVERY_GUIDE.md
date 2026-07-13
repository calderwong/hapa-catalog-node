# Analytics Recovery Guide

Stale, offline, partial, failed, mixed-truth, and privacy-suppressed states preserve query context, selection, fingerprint, last-known-good evidence, failure boundary, and a safe recovery explanation. Technical availability never substitutes for business-data completeness or truth.

Recovery follows the lineage spine: source → ingestion → fact → join → metric test → cache/materialization → query → dashboard. Inspect the first failing node, verify prerequisites, and create a proposal-only replay/rebuild record. No dashboard control directly mutates a source, canonical fact, operational action, or external service.

Use the Trust Observatory for exact upstream/downstream impact. Verify with `npm run analytics:trust-observatory-smoke`, `npm run analytics:cross-cutting-gates`, and the backup/restore release gate.
