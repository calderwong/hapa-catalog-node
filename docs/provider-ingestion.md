# Multi-provider ingestion

HCAT-678 introduces an isolated, local-first ingestion domain for products, graph edges, offers, inventory, compositions, and entitlements. It performs no network or source-system writes (`external_writes` is always `0`).

## Batch contract

Every batch records a stable provider identity and fingerprint, adapter version, monotonic cursor, provider-scoped idempotency key, freshness observation, snapshot completeness, and explicit create/change/disappearance/tombstone outcomes. The machine-readable contract is `docs/contracts/hapa.provider-ingestion-batch.v1.schema.json`.

Removal outcomes are logical provider observations, never physical deletes. A disappearance or tombstone is accepted only from an online, fresh, complete snapshot. Each entity retains its per-provider states. If one provider disappears an object while another provider still reports it active, the canonical projection remains active and selects the freshest active provider deterministically.

## Ordering and replay rules

- An identical `provider.id + idempotency_key` replay returns the original receipt without mutation.
- Reusing that key for different content fails with `idempotency_conflict`.
- A cursor at or below the provider checkpoint, or an observation timestamp at or before its checkpoint, is recorded as an ignored no-op.
- Offline batches are recorded as ignored no-ops and do not advance the provider checkpoint.
- A provider fingerprint cannot silently change under an existing provider ID.
- Disappearance and tombstone operations require `complete_snapshot=true`.

## Atomicity and rollback

`DeterministicIngestionStore.transaction()` snapshots entities, provider checkpoints, receipts, and batch history before work. Any contract conflict or runtime failure restores all four collections. A committed receipt and all object outcomes therefore appear together, or none do. The deterministic in-memory adapter is deliberately isolated so these semantics can be verified without external state.
