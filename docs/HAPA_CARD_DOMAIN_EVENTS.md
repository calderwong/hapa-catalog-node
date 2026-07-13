# Hapa Card Domain Events, Outbox, and Checkpoints

Contract: `hapa.card-domain-event.v1`  
Implementation: `src/domains/card-domain-events.mjs`

The existing local append/replay spine now has one governed envelope for source, identity, relationship, eligibility, composition, merchandising, ownership, and experience aggregates. Aggregate state, the append-only event, and a local pending outbox record commit in one SQLite transaction.

Each event carries global and aggregate sequence, correlation and causation, provider cursor and fingerprint, truth status, sanitization class, payload digest, opaque redaction references, and zero external deliveries. Recursive sanitization removes private field families and local filesystem references before either aggregate state or event payload is stored. Redaction references are one-way hashes so their metadata cannot disclose private field names. Injected outbox failure rolls back all three records.

Consumers record idempotent receipts and projection checkpoints. Pure replay sorts by global/aggregate sequence, ignores duplicate event IDs, and produces identical checksums from shuffled input. Independent persisted consumers rebuild the same operational state, resume from checkpoints, and never materialize private provider payloads. Events are protected by append-only update/delete triggers; no external broker is contacted.
