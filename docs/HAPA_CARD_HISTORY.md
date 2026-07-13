# Hapa Card Editions, Evolution, and History

Contract: `hapa.card-history-event.v1`  
Implementation: `src/domains/card-history.mjs`

Each Card has immutable snapshots and an append-only hash-chained event stream. Events cover source revisions, forge runs, quality and canon transitions, media and set changes, and edition links. Every event points to before/after snapshots and retains complete provider provenance, raw source facts, a normalized change, and a separate buyer-safe summary.

History labels never guess: unknown, root/no-parent, scaffold, soft canon, hard canon, disputed, and unresolved are explicit states. Optimistic head preconditions reject stale appends. SQLite triggers reject event/snapshot updates or deletes, and verification recomputes snapshot checksums and the event hash chain.

Any two snapshots can be compared and replay reaches the same recorded checkpoint. Edition groups require distinct Card identities, curator authority, and non-title evidence; membership adds an edition relationship without identity collapse. Buyer chronology excludes raw private facts while the operator ledger retains them for evidence.
