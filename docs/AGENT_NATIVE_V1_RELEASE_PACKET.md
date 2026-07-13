# .hapaCatalog Agent-Native Lovable v0.1.0 Release Packet

Release status: accepted by the generated `release-acceptance.json` suite on 2026-07-10. All 11 checks passed. Truth status is verified implementation plus deterministic fixture proof; production credit is false.

## Release outcome

`.hapaCatalog` now presents a coherent local-first retail and distribution operating environment organized around accountable agent identities. Geography, product, brand, portfolio, and cross-functional Shells run bottom-up market understanding, forecasts, opportunities, proposals, councils, capital allocation, governed actions, receipts, outcomes, economics, and learning.

The lovable product layer includes:

- Guided demo, empty, and import-preview onboarding without external credentials.
- Accessible agent identity cards and sparse scope/council maps.
- A coherent agent operating room with governed compare, constrain, approve, pause/resume, replay, clone, reassign, and retire controls.
- Council proposal comparison with durable consensus, dissent, alternatives, and explainable scenario diffs.
- A budget/spend cockpit with conflict-aware, explicit reallocation commit.
- A named multi-lever scenario sandbox that cannot bypass authority, Action Contract, or budget gates.
- A situation-to-postmortem business outcome story with expected/realized value and memory/scorecard/authority changes.
- Provider-neutral inventory, commerce, retail-media, logistics, sourcing, marketplace, A2A 1.0, federated-enterprise, and agent-economic boundaries.

## Acceptance checklist

- [x] Complete local signal → memory/thesis → forecast → opportunity → proposal → allocation → approval → receipt → outcome → learning loop.
- [x] Zero unauthorized or implicit external writes in the release fixture.
- [x] API, CLI, responsive web, actual Electron, and static Pages share the governed core.
- [x] Empty, loading, error, offline, keyboard, WCAG contrast, reduced-motion, responsive, and 100-SKU states verified.
- [x] Denial, conflict, stale data, insufficient budget, timeout, duplicate, partial receipt, rollback, and retirement freeze verified.
- [x] Additive migration and byte-for-byte SQLite backup copy restore pass integrity and count checks.
- [x] Performance smoke records 100k SKU / 1M inventory-event targets and executes the sampled check.
- [x] Dependency audit reports zero production vulnerabilities.
- [x] Four visual acceptance screenshots regenerated.
- [x] No human review gate is used as a project blocker.

The machine-readable command result is [`release-acceptance.json`](release-acceptance.json).

## Runbook

```bash
npm install
npm run release:acceptance
npm start
```

The default service is loopback-only at `http://127.0.0.1:8770`. Runtime databases, tokens, logs, and backups remain outside Git. Use `npm run migration:restore:smoke` before changing a persistent deployment and retain the emitted backup hash with the deployment record.

For a first product walkthrough:

```bash
node bin/hapa-catalog.mjs demo seed-agent-native
node bin/hapa-catalog.mjs workspaces identity-map
node bin/hapa-catalog.mjs workspaces room --id shell-demo-cascadia
node bin/hapa-catalog.mjs decision-room get --id council-session-demo-atlas-q3-v1
node bin/hapa-catalog.mjs spend cockpit
node bin/hapa-catalog.mjs scenario list
node bin/hapa-catalog.mjs workspaces stories
```

## Migration and recovery

The lovable release migration is additive: it creates onboarding plans, budget-reallocation scenarios, and commercial-sandbox scenarios while preserving all prior records. The restore smoke performs `PRAGMA integrity_check`, creates a SQLite `VACUUM INTO` backup, copies that artifact into an isolated restored database, opens it through the current domain migrations, repeats integrity checks, and matches counts for Shells, scopes, action runs, outcomes, stories, onboarding plans, sandbox scenarios, and retirements.

Rollback procedure:

1. Stop new connector and Action Contract execution.
2. Capture the current database and append the deployment decision record.
3. Restore the last verified SQLite artifact into an isolated data root.
4. Run `PRAGMA integrity_check`, `npm run golden:verify`, and the count comparison.
5. Point the loopback service at the restored database only after verification.
6. Preserve the failed database, audit events, receipts, and board events for diagnosis.

## Security review

No P0 or P1 release finding remains in the implemented local/reference boundary.

- Loopback bearer or HttpOnly same-origin sessions bind actor identity; request body actor/identity fields cannot elevate it.
- Static paths are confined to the canonical web root and traversal regression tests pass.
- Agent Registry projection excludes private memory, policies, commercial capital, and credential-shaped fields.
- Credential inputs are opaque references; raw secret-shaped fields are rejected or redacted.
- Tenant federation is default-deny by identity, field, artifact type, scope, permission, expiry, and revocation.
- Authority, budget, and adapter preconditions are independent; board status never grants execution authority.
- Reference adapters, sourcing, A2A, and federation perform zero external writes.
- Browser/Electron failure diagnostics redact bearer values and do not persist the HttpOnly session.
- `npm audit --omit=dev --audit-level=high` reports zero production vulnerabilities at acceptance time.

Known security/product limits: production SSO, managed vault integration, updater signing/notarization, live provider credentials, and hosted multi-tenant operations are outside this local reference release. They must be added as explicit adapters and deployment controls, not inferred from fixture proof.

## Performance evidence

The performance smoke records the target envelope of 100,000 SKUs and 1,000,000 inventory events while executing a sampled 1,000-SKU / 5,000-event check. This is an MVP smoke, not full-volume production certification. Full-volume and concurrency evidence remains a deployment/pilot responsibility.

## Release notes

- Added `hapa.lovable-agent-workspaces.v1` and its JSON Schema.
- Added onboarding, operating-room, identity map, council room, spend cockpit, scenario sandbox, and outcome-story domains and surfaces.
- Added UI approval and control paths, NeonBlade semantics, accessibility states, responsive layouts, and static parity.
- Added golden-path, screenshot, migration/restore, and aggregate release-acceptance runners.
- Upgraded Electron smoke from launch-only to a shared-state critical-path verification.
- Preserved the adapter boundary: no ERP, WMS, TMS, commerce, retail-media, supplier, or market platform is falsely represented as natively integrated.

## Maturity boundary

Northstar Outfitters, all fixture forecasts, reference receipts, synthetic outcomes, and scenario coefficients prove product behavior only. They do not establish forecast accuracy, economic lift, supplier engagement, external-system integration, or production reliability. Those claims require an approved real pilot, live acknowledgement evidence, retained outcomes, and the existing truth-weighted readiness rules.
