# .hapaCatalog surface runtime certification

Certification: `hapa.surface-runtime-certification.hapa-catalog-node.v1`  
Observed: `2026-07-12T04:19:18.181Z` (`2026-07-11` America/Los_Angeles)  
Truth: `verified_local_runtime`

## Result

API, CLI, and UI are runtime-certified against canonical node identity `hapa-catalog-node`, display name `.hapaCatalog`, API version `1.0.0`, and contract version `hapa-catalog-node/0.1.0`.

- API: public `/health` reachable; `/capabilities` reachable with bearer credential; missing credential returns HTTP 401 with `unauthorized`.
- CLI: help, health, and capabilities reachable; 277 declared commands; unknown command returns a typed `unknown_command` payload and nonzero exit.
- Parity: API and CLI return the identical ordered capability list and identity/version envelope.
- UI: same-origin session bootstrap succeeds; the Readiness Constellation launches; selecting Moon Tarot Card stops at the exact price-conflict records.
- External writes: 0.

## Reproduce

`npm run runtime:surface-certify`

Machine evidence: `docs/audits/evidence/2026-07-11-hapacatalog-surface-runtime-certification.json`  
UI evidence: `docs/audits/evidence/2026-07-11-hapacatalog-runtime-cert-ui.png`

The manifest, Hapa Worldbuilding Wiki node record (Second Brain corpus), Overwatch node runbook, Overwatch discovery/status registry, and append-only Catalog board all reference this certification.
