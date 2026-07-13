# Hapa Card Provider Registry

Contract: `hapa.card-provider.v1`  
Schema: `docs/contracts/hapa.card-provider.v1.schema.json`  
Reference implementation: `src/domains/hapa-card-provider-registry.mjs`

The registry replaces source-family branching with versioned provider manifests. It says how `.hapaCatalog` may observe a provider; it does not reinterpret native Card meaning, grant commerce eligibility, or authorize upstream writes.

## Provider roles

- `authority`: system of record for the declared native datum scopes.
- `mirror`: retained synchronized copy whose authority stays elsewhere.
- `projection`: derived read model.
- `archive`: historical record that may be stale by design.
- `evidence`: attestation or evaluation source, not identity or content authority.

Every manifest declares supported native entity/schema versions, adapter compatibility and lifecycle, snapshot/event capabilities, cursor and watermark semantics, fingerprints, freshness, tombstones, replay, relationship support, privacy classes, prohibited buyer fields, conformance, and kill-switch behavior.

## Safety boundary

Mutation mode is limited to read-only observation, inert proposals, or the separately governed Action Contract. Direct-write is not a valid manifest value. Credential material is forbidden; only opaque credential references may appear.

`commerce_eligibility` is only `none` or `candidate_only`. A provider can never make a Card sellable; the Catalog commerce eligibility policy remains authoritative. Changes to provider role and commerce candidacy require distinct approval references and produce lifecycle audit receipts. Unsupported schema majors, missing actors, embedded secrets, and invalid capabilities fail closed without replacing the last accepted manifest.

The in-memory reference registry demonstrates negotiation and safety behavior. Durable registry persistence, concrete provider adapters, ingestion checkpoints, and operational APIs are intentionally owned by dependent Board Drain cards.
