# .hapaCatalog Board Drain v1 Operating Contract

**Status:** Active  
**Scope checkpoint:** HCAT-672  
**Scoped implementation:** HCAT-561..599 and HCAT-601..697  
**Terminal receipt:** HCAT-697

## Purpose

Board Drain v1 turns the Storefront Card Multiverse, Admin Analytic Constellation, and converged architecture into one dependency-ordered release. The board remains the coordination ledger; source, runtime, test, and rendered evidence remain the proof of implementation.

This contract does not authorize external writes, upstream Card mutations, payment activity, supplier contact, messaging, or publishing. It does not enable the frozen legacy synthetic roadmap generator.

## Scope rule

- The frozen scope contains 136 tasks: HCAT-561..599 and HCAT-601..697.
- HCAT-600 and HCAT-672 were Done at the scope checkpoint.
- Future cards are outside v1 unless an append-only checkpoint explicitly adopts them.
- HCAT-697 may move to Done only after every other scoped task is Done and all closure evidence passes.

## Work-in-progress and ownership

1. Keep no more than three implementation cards actively editing the same bounded context.
2. A worker claims a Ready card with an append-only `task_moved` event and a comment naming the planned files, safety boundary, and verification path.
3. A hot file has one active editor. Work that needs the same file is sequenced or handed off explicitly.
4. Preserve every pre-existing or concurrent worktree change. Never reset, stash, checkout, rewrite, or delete another worker's work.
5. Integrate at contract boundaries first: schema and domain contracts, then persistence/projections, then API/CLI, then rendered surfaces and static parity.
6. If live board counts move, treat it as concurrent activity. Re-read state before every move, dependency repair, or closure claim.

## Dependency promotion

- Only cards whose declared dependencies are Done may enter Ready, unless the board carries a specific reviewed readiness waiver.
- A completed card may promote newly eligible dependents only after its evidence is appended and the board dependency smoke passes.
- Backlog cards are never pulled around an incomplete architecture, privacy, migration, or source-authority dependency merely to keep UI work busy.
- HCAT-697 is the only Board Drain v1 closure gate. Earlier release cards are workstream gates, not permission to redefine the drain as complete.

## Definition of Done

Every task requires:

1. The requested behavior or artifact exists in the owning source or runtime.
2. Acceptance criteria are checked individually against authoritative evidence.
3. Applicable API, CLI, web, Electron, static, data, documentation, and test surfaces remain in parity.
4. Tests proportional to risk pass; failures and unsupported surfaces are explicit.
5. Source and runtime truth are labeled with one of the evidence classes below.
6. Security, privacy, authorization, idempotency, migration, rollback, accessibility, and performance implications are addressed when applicable.
7. A board comment links evidence, followed by a `task_moved` event to Done.
8. Board smoke and dependency integrity still pass after the move.

Passing tests alone do not prove a broad task. A card is not Done when only a fixture, screenshot, endpoint shape, or planning document exists but its acceptance requires integrated behavior.

## Evidence classes

| Class | What it proves | What it cannot prove |
| --- | --- | --- |
| `fixture_proof` | Deterministic product shape, rules, UI states, and local contracts | Live integration, pilot outcomes, or production readiness |
| `scaffold` | Planned structure or inactive compatibility surface | Implemented behavior or operational readiness |
| `live_integration` | A real acknowledged local/provider integration with freshness and lineage | Human acceptance or production outcome by itself |
| `human_review` | A recorded human decision against linked evidence | Unobserved production behavior |
| `production_evidence` | Retained real outcome satisfying the declared production gate | Unrelated capabilities outside its measured scope |

Inferred roadmaps and design recommendations remain labeled as such until implementation evidence replaces them.

## Verification ladder

Run the smallest meaningful checks during implementation, then the full applicable gate before release:

```bash
npm run board-drain:smoke
npm run board-drain:characterize
npm test
node bin/hapa-catalog.mjs self-test
npm run web:e2e
npm run desktop:smoke
npm run pages:build
npm run pages:smoke
npm run performance:smoke
npm run migration:restore:smoke
```

Card-source work additionally runs source census, media audit, generator/import, sanitization, drift, replay, and contract tests. Storefront work additionally runs its current release acceptance and rendered screenshot gates. Analytics work additionally proves metric reconciliation, query/cell parity, chart/table/narrative equivalence, privacy, and role golden journeys.

## Failure and recovery

- Stop the affected lane on a corrupt migration, private-field leak, authority violation, duplicate commerce record, unreconciled replay, or destructive source behavior.
- Preserve the failing evidence and append a blocker only when work genuinely cannot continue through a safe alternate lane.
- Restore from a verified backup or disable the affected server-governed feature/provider flag; do not delete forward-compatible data merely to make tests green.
- Provider outage becomes explicit stale/degraded last-known-good state, never implicit deletion.
- Re-run characterization and dependency smoke after recovery before resuming the lane.

## Append-only board writeback

- `task_moved`: claim work, enter review when required, or record verified completion.
- `task_comment`: files, commands, outcomes, known limits, truth class, and evidence links.
- `checkpoint`: cross-card integration, release, restore, or goal-state evidence.
- `task_blocked` / `task_unblocked`: genuine blockers and their resolution.

Do not rewrite `events.ndjson`, manufacture review approval, or move a card to Done based only on board intent.

## Closure

HCAT-697 records the final board sequence, source/runtime fingerprints, verification results, truth classes, known limits, and zero unauthorized external writes. Completion requires all 697 scoped project tasks Done, every non-Done column at zero, healthy runtime and board endpoints, and passing dependency, migration/restore, privacy/security, accessibility, performance, source-drift, replay, rendered, and parity gates.
