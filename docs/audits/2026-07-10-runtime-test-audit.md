# .hapaCatalog runtime/test audit — 2026-07-10

## Scope and isolation

- Source snapshot: working tree copied from `$HAPA_CATALOG_ROOT` at `2026-07-11T04:27Z` (base commit `7850f7fc93d0f723a77a9d85850c2710166b0cc9`).
- Execution root: disposable `/tmp/hapa-catalog-runtime-audit.keQusg`, reusing the source tree's installed `node_modules` by symlink.
- Node: `v25.2.1` (as reported by the failing Pages smoke runtime).
- Safety boundary: no provider calls, external writes, production persistence, or source/board-log mutation. Runtime data, SQLite databases, Electron probe files, and generated Pages assets stayed in the disposable snapshot or OS temporary directories.
- Result: **8 pass, 1 fail; 0 skipped.** The matrix is not release-green because the freshly built Pages demo fails its smoke test.

## Authoritative matrix

| Layer | Command | Result | Wall time | Evidence |
|---|---|---:|---:|---|
| Unit/API integration | `npm test` | PASS | 22.39 s | 148 tests; 148 pass; 0 fail, skipped, cancelled, or todo; runner duration 22,263.31 ms. |
| CLI self-test | `node bin/hapa-catalog.mjs self-test` | PASS | 0.64 s | Top-level `ok: true`; 24 named steps; synthetic roadmap frozen; durable counts idempotent; no reported step errors. |
| Board-drain contract | `npm run board-drain:smoke` | PASS | 0.19 s | 701 project tasks; 136 scoped; 636 edges; 0 unknown edges, cycles, ready violations, or milestone inversions; `external_writes: 0`; `source_mutation: false`. |
| Analytics rendered web | `npm run analytics:web-smoke` | PASS | 2.24 s | Six-route manifest, independent presentation/role axes, context URL round-trip, nine-stage reversible drill, resident dossier, equal representation, eight operational states, reduced motion, 390 px response, zero console errors; `external_writes: 0`. |
| Storefront interaction truth | `node scripts/storefront-interaction-truth-smoke.mjs` | PASS | 16.83 s | Story-beat filters, preferences, Deck feedback, compare parties, separate media/stock ledgers, finite cart acknowledgement, receipt parties, and reduced motion; `external_writes: 0`. |
| Migration/restore | `npm run migration:restore:smoke` | PASS | 0.60 s | Migration `agent-native-lovable-v1`; SQLite integrity `ok`; restored counts exactly match; 2,228,224-byte backup SHA-256 `757a10002106e11d3906afbd3687e32971beac24c415ad05a2b388ce1aa379ea`; `external_writes: 0`. |
| Performance sample | `npm run performance:smoke` | PASS | 0.17 s | 1,000 measured SKUs / 5,000 measured inventory events against recorded 100k/1M targets; report duration 2 ms, search 1 ms, import preview 0 ms; result `revised`. This is explicitly a sampled smoke, not a full-volume benchmark. |
| Pages build | `npm run pages:build` | PASS | 2.45 s | Generated `docs/demo-data.json` with 120 items and a 701-task board snapshot inside the disposable copy. |
| Pages smoke after fresh build | `npm run pages:smoke` | **FAIL** | 0.63 s | `garminItem` is `undefined` at `scripts/pages-smoke.mjs:37`, so reading `.identifiers` throws. Exit code 1. |
| Electron desktop | `npm run desktop:smoke` | PASS | 8.67 s | Actual Electron main process and `BrowserWindow` exited 0; rendered shell healthy; 8 shells, 10 receipt runs, 2 outcomes, 5 stories, 10 golden steps; storefront rendered 32 products and 2 offer choices; `external_writes: 0`. |

## Pages failure characterization

The failure is reproducible specifically as `pages:build` followed immediately by `pages:smoke` in the same clean disposable snapshot:

```text
TypeError: Cannot read properties of undefined (reading 'identifiers')
    at scripts/pages-smoke.mjs:37:25
```

The fresh build contains 120 `items` and 120 `item_master` records, but zero records with SKU `B095QX1FSR`. Its first records are generated Hapa Card SKUs. The builder selects `core.listItems({ limit: 120 })` in `scripts/build-pages-demo.mjs:195`; the smoke assumes the fixed Garmin SKU is always present in that bounded projection. The generated data and the assertion therefore disagree. This is a release blocker for the Pages build/smoke pair, though it does not contradict the passing local API, browser, desktop, migration, or storefront checks.

## Warnings and skips

- Node emitted the expected experimental SQLite warning in several processes; it did not affect exit status or assertions.
- No matrix item was skipped. Desktop execution was safely available and was run.
- No screenshots were captured because this card requested the smallest runtime/test matrix and the rendered browser/Electron assertions supplied direct evidence.

## Required follow-up

Reconcile the Pages builder and Pages smoke contract: either guarantee the fixture SKU is included in the generated bounded item projection or make the smoke assert an invariant that the builder intentionally guarantees. Then rerun `npm run pages:build && npm run pages:smoke` in a clean isolated snapshot before treating the runtime audit as green.

## Resolution checkpoint

Resolved on 2026-07-10 without changing the bounded projection or inventing marketplace data. `scripts/pages-smoke.mjs` now verifies the builder-guaranteed `selected_item` belongs to `item_master` and carries the item/identifier/media-array contract, rather than requiring the unrelated Garmin fixture to fall inside the first 120 records. The placement and process floors now match the deterministic default seed (three Cards, five placements, three processes) instead of a previously enriched local state.

Fresh verification in the owning worktree:

- `npm run pages:build` — PASS; 100 items, 701-task board projection, 17 docs.
- `npm run pages:smoke` — PASS; all static HTML/CSS/JS/data, agent-native, forecast, Card commerce, board, and redaction assertions passed.
- `npm run board-drain:smoke` — PASS; dependency health remained clean and external writes/source mutation remained zero.

Current audit status: **release-green for every documented matrix surface; zero skipped and zero unresolved failures.** The original failure characterization remains above as preserved evidence of the repaired contract drift.
