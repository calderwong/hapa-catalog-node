# Composition Persistence, Concurrency, and Proposal Boundary

Buyer-owned Decks and Equip loadouts persist as revisioned local aggregates with strong ETags and idempotent command receipts. Saves require the expected ETag. A stale edit returns base, local, and remote snapshots, preserves the local work, and produces deterministic three-way merge output plus path-level conflicts. Local recovery drafts are isolated per actor.

Reverse flow is inert by default. An upstream equipment proposal records target/version and local composition ETag with zero authority effect and zero external writes. Authorization requires a separately supplied Action Contract ID/version, actor match, unexpired timestamp, source version precondition, receipt ID, reconciliation ID, and rollback ID. Even when complete, the local implementation records `authorized_not_dispatched`; it does not mutate the provider.

Proposal withdrawal/rollback remains local and append-only. Receipts, reconciliation, rollback readiness, audit history, composition revisions, and caller drafts remain inspectable. No Deck/Equip edit implies purchase, entitlement, canon, eligibility, or upstream equipment state.
