# Provider Conformance, Health, and Drift

Every authority, mirror, projection, archive, and evidence adapter is certified against breaking schema, private-field leak, identity conflict, tombstone, duplicate, replay, revoked evidence, outage, and last-known-good recovery fixtures. Certification retains owner, role, adapter/entity versions, manifest fingerprint, case evidence, and explicit pass/fail state.

Operational status adds watermark, replay lag, fingerprint drift, health, freshness, quarantine, and last-known-good recovery. Outage serves stale-labeled last-known-good state. Quarantine rejects raw/private payload shapes; release requires actor and reason.

Provider operations publish privacy-safe aggregate signals into Analytics Data Health. Signals contain governed dimensions and metrics only—never raw payloads, prompts, notes, credentials, local paths, or provider bodies. API, CLI, web, and Electron consume this same status and signal stream rather than creating a second health stack.
