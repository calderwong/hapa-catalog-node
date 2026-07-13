# .hapaCatalog Board

Canonical board id: `hapa-app-hapa-catalog-node`

Canonical append-only log:

```text
$HAPA_OVERWATCH_KANBAN_ROOT/data/hapa-app-hapa-catalog-node/events.ndjson
```

This local note mirrors the board purpose only. Do not treat it as the task source of truth.

## Drain Rule

A card is done only when the implementation surface and verification evidence named in the card are present. Completion is appended as a `task_moved` or `checkpoint` event.

## Snapshot policy

Do not copy volatile board counts into this mirror. Read current state from the canonical event log or the Board UI. Board Drain v1 is the immutable HCAT-001..697 release receipt; HCAT-698..707 is the later documentation/repository-readiness tranche. Future cards are out of scope for both receipts until explicitly included by a new checkpoint.
