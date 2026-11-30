# Lovable Golden Path Verification

Truth status: verified implementation and deterministic fixture proof. Production credit remains false.

## Complete business loop

The executable `npm run golden:verify` resolves and validates this ten-step record graph:

`signal → thesis → forecast → opportunity → proposal → allocation → approval → reference action receipt → outcome → learning`

The Northstar graph includes eight accountable Shells, preserved council evidence, an explicit approval history event, Action Contract receipts, attributed outcomes, and a scorecard learning record. All reference runs report zero external writes and zero human-gate project blockers.

## Failure and recovery matrix

| Case | Evidence | Expected behavior |
| --- | --- | --- |
| Permission denial | Action Contract denial fixture and core/API tests | Denied receipt; no write |
| Council conflict | Five conflict classes in the Atlas session | Conflict remains visible; selected and rejected child records survive |
| Stale data | Signal delivery with `stale` warning | Warning flows into forecast/brief rather than silently appearing fresh |
| Insufficient budget | Authority evaluation above amount and remaining limits | `execute_allowed:false`; operational review is not a project blocker |
| Timeout | Timed-out reference run and receipt | Durable timeout status; safe retry path remains explicit |
| Duplicate | Repeated Action Contract idempotency key | Original run and receipts returned; no duplicate action |
| Partial receipt | Reference receipt with `status:partial` | Partial acknowledgement remains distinct from success |
| Rollback | Rollback receipt and rolled-back run | Reversal is appended; original history remains |
| Retirement | Attempted new forecast for retired Current Shell | New work rejects with successor ID; old evidence remains readable |

Repeated demo seeding preserves Shell, run, outcome, and story counts and does not increase truth-weighted production readiness.

## Surface proof

| Surface | Proof |
| --- | --- |
| Core | `test/catalog-core.test.mjs` and `scripts/golden-path-smoke.mjs` |
| API | `test/api-smoke.test.mjs` covers the lovable workspace reads and governed writes |
| CLI | `workspaces`, `onboarding`, `decision-room`, `spend`, and `scenario` commands use the same core |
| Chrome | `npm run web:e2e` clicks onboarding, identity cards, compare, approval, receipt/outcome inspector, council branch, spend, sandbox, story, board, responsive, reduced-motion, contrast, and 100-SKU paths |
| Electron | `npm run desktop:smoke` launches the real main process and `BrowserWindow`, seeds eight Shells, approves a pending action in the window session, verifies shared receipt/outcome/story/golden/board state, and exits cleanly |
| Static Pages | `npm run pages:build && npm run pages:smoke` verifies the read-only snapshot and truth labels |

Browser failures emit redacted screenshot, HTML, console/request diagnostics, and a Playwright trace. Electron failures emit redacted process output and the BrowserWindow probe. Neither artifact path includes the bearer credential.
