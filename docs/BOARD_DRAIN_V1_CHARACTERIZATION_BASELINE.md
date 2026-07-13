# .hapaCatalog Board Drain v1 Characterization Baseline

**Captured:** 2026-07-10  
**Task:** HCAT-675  
**Truth class:** `verified_local_characterization`  
**Production credit:** No

## Purpose

This baseline freezes the observable API/core, persistence, CLI, browser, Electron, static, Storefront, Card-adapter, management-contract, and architecture surfaces before Board Drain v1 implementation changes. It is a characterization record, not a claim that the full drain is complete.

The executable check is:

```bash
npm run board-drain:characterize
```

It performs only read operations against the shared source tree. Test databases, artifacts, tokens, and board logs are created under temporary paths. The command compares the complete `git status --porcelain -uall` output before and after execution and fails if the shared worktree changes.

## Baseline result

- Targeted contract tests: 15 passed, 0 failed.
- Covered contracts: Storefront domain/API/CLI/static, Hapa Card source adapters, Management Constellation contracts and golden journeys.
- Isolated migration/restore: passed SQLite integrity, snapshot equality, migration retention, and zero external writes.
- Restored fixture snapshot: 8 shells, 12 scopes, 12 action runs, 2 outcomes, 5 stories, 1 onboarding plan, 1 sandbox scenario, and 1 retirement.
- Shared worktree: preserved exactly during the run.
- Pre-existing/concurrent worktree entries observed with untracked files expanded: 222.
- External writes: 0.
- Native Card source mutation: 0.
- Production evidence claimed: 0.

## Contract fingerprints

| Surface | Path | SHA-256 |
| --- | --- | --- |
| API/core | `src/catalog-core.mjs` | `2dffc6371732326b27840223682241d318d58ac553115b2b01bd99af7aebd54f` |
| API/server | `src/server.mjs` | `14285df45d6efedff2645794057b82edf044b7b84ebcc8dcddd865b672a9e1bb` |
| Persistence | `src/store.mjs` | `e30e49326502d98e31f9ffb9aea04c46ea8a17a97c429576dcfadec27ad52b49` |
| CLI | `bin/hapa-catalog.mjs` | `95d7d9ca50c51993cd4ac2557249e0035df670af4ab2ed3093c523bc7a056bd0` |
| Browser application | `web/app.js` | `375869b434b30f59f1d56f9d5ebfd24584aef46be22eeb3d9f5a234cf8fe3c17` |
| Browser shell | `web/index.html` | `bba6d4d991ac384d086070a0378b998fcb1fddd68e99ddb67167b1280638634d` |
| Browser styles | `web/styles.css` | `27a208bc3de3da06122962b4a0301dce7ebda12721e5dda522b9754f1933f490` |
| Electron | `electron/main.cjs` | `d4cfae9a4dfae984bcad87f9b42221021053cb1a9ec7cc08f166af1af21ebead` |
| Static builder | `scripts/build-pages-demo.mjs` | `17303e4f615bbb203eb9bfbea6a053e3fbf223a8ac94893d28c66039d556e126` |
| Browser smoke | `scripts/web-e2e-smoke.mjs` | `64dcc650098ee3dde3069b97ed46cd3a1db4a74124cb70a45593e442a3f09698` |
| Electron smoke | `scripts/desktop-smoke.mjs` | `3392775927e8f53bd56f8ac841a69d7eb27aadc9642207f17a2dbe90d0a91616` |
| Static smoke | `scripts/pages-smoke.mjs` | `587da1406d378af18176c350a72dd1776157b2c6dc3e6dd5be872ef343648cd6` |
| Storefront contracts | `test/storefront.test.mjs` | `4013f69ec3daf3155a6d04337db9ac5e12159b59b44c93d415d9c55e17fd390f` |
| Card adapter contracts | `test/hapa-card-source-adapters.test.mjs` | `47df91b32dbd4f1c782eb402f6647fc6c82ecead48b6ccd3bf947dd4c167d848` |
| Management contracts | `test/management-constellation-contracts.test.mjs` | `246ca8a1fff3659ee966ea5a00d75fc08a0f66b372d9b3c89bbad56c7c30c2fc` |
| Converged architecture | `docs/audits/2026-07-10-card-multiverse-analytic-constellation-architecture.md` | `b7531020e37a377966b29f0caae4fae3bd76731c3f3a6a2901d73fdcfc01e07a` |
| Architecture roadmap | `docs/audits/2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json` | `498cc7488840263c1091f37eaa0530b631aaa09bbeeaae54ff83062b3acaec5b` |

These hashes are a before-change reference. They are expected to change as scoped cards are implemented. A changed hash is not itself a failure; unexplained change, missing verification, or contract regression is.

## Known state and limits

- The repository already contains substantial user and concurrent agent work. This baseline does not attribute or normalize those changes.
- The targeted suite proves current contracts and local fixture behavior; it is not the final unit/API/browser/Electron/Pages/performance/security release gate.
- Fixture outcomes demonstrate behavior only. They do not count as live integration, human review, pilot outcome, or production evidence.
- The migration/restore proof uses temporary local SQLite files and the existing additive migration harness.
- Browser and Electron behavior are fingerprinted here and exercised by their dedicated later gates; this baseline does not substitute source hashes for rendered release evidence.

## Re-run policy

Re-run characterization before a high-risk migration, after recovery from a corrupt/partial change, and before the final integrated release gate. When fingerprints move, link the responsible cards and their verification evidence rather than overwriting this baseline.
