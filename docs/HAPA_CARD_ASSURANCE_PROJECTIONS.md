# Hapa Card assurance projections

Contract: `hapa.card-assurance-projection.v1`  
Owner: HCAT-689  
Projection role: external evidence only

`.hapaCatalog` may observe an Anvil evaluation report or Consul proof receipt, but it does not issue, revoke, repair, supersede, or edit either provider's record. The projection is an immutable local reading of a supplied source snapshot.

## Source boundary

Hapa Anvil Node owns standards and evaluation/forge outputs. Consul Node Proto owns its evidence hashes, proof receipts, and governance artifacts. The strings `hapa.anvil.evaluation` and `hapa.consul.attestation` in the fixture are explicit source-contract identifiers supplied by those example records; the projection never guesses a contract or upgrades a major version.

Every accepted projection retains:

- source provider, record ID, contract, semantic version, and canonical snapshot digest;
- subject stable reference, source contract/version, and SHA-256 fingerprint;
- issuer identity, kind, and non-secret verification reference;
- provider-specific result without reinterpreting it as a Catalog decision;
- issue time, expiry, revocation time/reason/evidence;
- evidence references, SHA-256 digests, and media types;
- adapter, source-contract, and subject-contract compatibility;
- source truth, freshness, and replay lineage.

## State precedence

State is evaluated at an explicit `as_of` instant:

1. `revoked` — the issuer supplied revocation evidence;
2. `incompatible` — source contract, adapter, subject contract, or major version is unsupported;
3. `stale` — the record expired or its provider freshness is stale/offline;
4. `current` — compatible, unrevoked, and fresh.

Revoked and incompatible records remain visible as evidence. They never fall back to “current,” disappear, or overwrite the last source snapshot.

## Non-effect invariant

An evaluation or attestation is evidence about a fingerprinted subject. It is not the subject and it is not commerce acceptance. Every projection therefore carries this closed effect boundary:

```json
{
  "identity": false,
  "canon": false,
  "rarity": false,
  "quality": false,
  "eligibility": false,
  "price": false,
  "ownership": false
}
```

Even an Anvil `pass` does not automatically set Catalog quality. Even a Consul `verified` receipt does not establish canon, ownership, eligibility, or price. Any such change requires a separate decision by its owning bounded context with its own evidence and authority checks.

## Determinism and safety

Projection IDs and lineage use a canonical SHA-256 digest of the complete supplied record. Replaying the same logical JSON with different object-key order produces the same projection. Input objects are cloned and never mutated; outputs are deeply frozen.

The module imports only Node's local hashing primitive. It has no HTTP, filesystem, database, credential, provider, command, or mutation path. Collection and record results report:

- `authority_effect: evidence_only`;
- `commerce_acceptance: separate_decision_required`;
- `upstream_mutations: 0`; and
- `external_writes: 0`.

## Files

- `src/domains/hapa-card-assurance-projections.mjs`
- `docs/contracts/hapa.card-assurance-projection.v1.schema.json`
- `data/fixtures/hapa_card_assurance_projection_cases.json`
- `test/hapa-card-assurance-projections.test.mjs`
