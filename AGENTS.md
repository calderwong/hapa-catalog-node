# .hapaCatalog Agent Notes

<!-- HAPA_ECOSYSTEM_AGENT_CONTEXT_START -->
## Ecosystem stage and claim discipline

- Treat this repository's Hapa-facing work as **First Pass / Prototype Stage** unless the owning docs explicitly declare a narrower, evidence-backed maturity for the capability in scope. Never imply a general stability, compatibility, availability, support, or production-readiness guarantee.
- `Core` means important to current ecosystem operation, not production-ready. Preserve explicit local states such as released, verified, MVP, scaffold, deprecated, or archive/reference, and keep each claim bounded to its evidence.
- Use Hapa as an artist kit: apps/nodes are work surfaces or specialized paints, Cards/Decks are reusable swatches and recipes, agents are paintbrushes, and protocols keep the canvas attributable and reversible. Begin from the nearest existing app, Card, agent pattern, or protocol as a jump-off point; inspect it, adapt it, verify it, and write useful evidence back.
- Preserve origin ownership, custody, authority, privacy, licenses, upstream attribution, and lineage. Hapa presence or integration never transfers upstream ownership.
- The open invite to for-profit and nonprofit teams is exploratory. Do not imply partnership, endorsement, acceptance, compatibility, decentralization, funding, nonprofit status, commerce capability, or commercial terms without separate evidence and explicit human approval.
- Canonical guidance: `$HAPA_FRONT_DOOR_ROOT/docs/ECOSYSTEM_STAGE_AND_PARTICIPATION.md` ([public copy](https://github.com/calderwong/hapa/blob/main/docs/ECOSYSTEM_STAGE_AND_PARTICIPATION.md)).
<!-- HAPA_ECOSYSTEM_AGENT_CONTEXT_END -->

Universal Hapa Card Plane v1 is released. `.hapaCatalog` owns commerce/governance authoring and Operator Shell policy; Overwind Postgres owns acknowledged Card history/lineage, Redis/Elasticsearch serves reads, and offline state must be bounded `local-stale`.

This repo is the owning source for the `hapa-catalog-node` Hapa Protocol node.

## Safe Edit Rules

- Preserve API, CLI, web, desktop, test, and Kanban parity.
- Keep runtime data out of Git: `.node_token`, SQLite DBs, import payloads, logs, generated projections, and self-test reports.
- Use append-only board events for coordination. Do not rewrite existing `events.ndjson`.
- Label inferred roadmap ideas separately from verified runtime facts.
- Do not expose the service beyond loopback without a new security review.
- Treat `docs/` as public: it is served on loopback and published by GitHub Pages. Never place runtime databases, raw browser artifacts, temp paths, credentials, or private source payloads there.
- Update implementation/manifests first, run `npm run docs:surfaces`, then update narrative docs and ecosystem mirrors. `docs/INDEX.md` is the human entry point; generated API/CLI/census files are not hand-edited.
- Use `$HAPA_CATALOG_ROOT`, `$HAPA_CATALOG_STATE_ROOT`, `$HAPA_OVERWATCH_KANBAN_ROOT`, and other documented path tokens in source-facing prose.

## Board Writeback

Canonical board:

```text
$HAPA_OVERWATCH_KANBAN_ROOT/data/hapa-app-hapa-catalog-node/events.ndjson
```

Append implementation progress, blockers, handoffs, and verification evidence as `task_comment`, `task_moved`, or `checkpoint` events.

## Completion Commit Protocol

- A source or documentation task is not complete until its scoped changes have passed the required verification and are recorded in a focused commit.
- Before committing, inspect `git status` and the staged diff. Stage only intended source, documentation, tests, and approved fixtures; never sweep unrelated or pre-existing work into the commit.
- Never commit credentials, runtime state, local databases or logs, generated media or build outputs, private source payloads, or workstation-specific paths.
- Use a commit message that names the completed capability and verification. Preserve the repository's configured identity and never rewrite global Git identity.
- Push what you commit, at once. Code and documentation always sync to this repository's home on GitHub, public or private, and nobody asks Calder about it. Data that a running copy made follows `.hapa/sync.json`; without a rule it stays. Keys never go. Never force. The rule: [Code, documentation and data](https://github.com/calderwong/hapa/blob/main/docs/CODE_DOCS_AND_DATA.md).
- If verification fails or a safe focused commit cannot be created, the task is not done: leave the affected work uncommitted and report the blocker explicitly.

## Verification

Run the smallest meaningful checks:

```bash
npm test
node bin/hapa-catalog.mjs self-test
npm run docs:check
npm run repo:check
```

Before claiming runtime status, launch or health-check the service.


## New Application Build Gate

Whenever an agent picks up, resumes, or receives a handoff for a new application build task, it MUST complete this gate before implementation:

1. Re-read `$HAPA_FRONT_DOOR_ROOT/docs/HAPA_PROTOCOL_STANDARDS.md` on every pickup, resume, or handoff; a prior task review does not carry forward.
2. Confirm the intended app root and repository boundary. Every new standalone app MUST be initialized as its own Git repository before implementation files are created. If the app intentionally belongs in a monorepo, verify that the app path is tracked by that repository before implementation; do not create an accidental nested repository.
3. Inspect `git status --short --branch`, then establish or update the app README and `AGENTS.md` so Hapa standards remain visible inside the repository.
4. Record the standards review and verified repository root in the task, handoff, session note, or append-only board evidence.
