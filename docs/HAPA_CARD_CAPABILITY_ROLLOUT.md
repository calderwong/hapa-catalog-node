# Card Multiverse Capability Rollout

The server-governed control plane covers v2 reads, Avatar Builder/Dev Proto/Scene World providers, graph and history, Deck/Equip, WOW modules, and analytics emission. Effective state combines configured state, compatible surface, cohort allowlist, deterministic percentage bucket, provider availability, freshness, and last-known-good recovery.

Rollouts can be previewed against exact surface/cohort/subject cells without applying changes. Activation and provider kill switches require an actor, reason, expected version, and append-only audit event. Provider outage or kill enters a stale-labeled fallback and preserves last-known-good state. No operation drops, rewrites, or rolls back a schema.

Rollback is compensating: it appends a new capability version using a prior recorded target. API, CLI, web, Electron, and static are explicit compatibility-matrix surfaces; static always identifies its read-only fallback. Every event records zero schema changes and zero external writes.
