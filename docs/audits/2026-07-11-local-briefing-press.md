# Local Briefing Press — HCAT-662

## Outcome

`.hapaCatalog` now supports durable dashboard/query report schedules and deterministic local briefing snapshots. Operators can create, clone, edit, pause, resume, run, preview, inspect history, mark missed runs, and recover them without implicit delivery.

## Contract and safety boundary

- Schedule contract: `hapa.analytics.local-report-schedule.v1`
- Snapshot contract: `hapa.analytics.local-report-snapshot.v1`
- Sources: saved dashboard or semantic query references with frozen source/configuration input.
- Recurrence: hourly, daily, or weekly with explicit interval, timezone, and next-run time.
- Run identity is idempotent by schedule and scheduled time; the deterministic fingerprint covers the schedule version, frozen source input, briefing cards, truth classes, and generation boundary.
- Missed runs remain in history and produce a separately linked recovered snapshot.
- Default delivery mode is local-only. Adapter authorization requires an adapter, human approval reference, and authorizing identity, but does not attempt delivery. Every schedule, run, preview, history row, and authorization retains `external_sends: 0`.

## Product surface

- API: `/v1/analytics/local-reports/contract`, schedule library/item/actions, due queue, run history, and recovery routes.
- UI: `/web/local-briefing-press.html`
- Persistent zero-send shield, schedule library, recurrence timeline, configuration, generation queue, local snapshot history/preview, missed-run recovery, and separately guarded adapter authorization.
- Visual, narrative, table, JSON, and explain representations share the same schedule/run records.

## Verification

- Persistence test proves schedule create/edit/clone/pause/resume, due detection, deterministic replay, exact next-run advancement, missed-run recovery lineage, adapter authorization without delivery, and zero sends.
- Rendered smoke proves the full interaction set, sealed snapshot preview, persistent zero-send shield, desktop, tablet, 390 px, 200% zoom, keyboard, screen-reader structure, high contrast, reduced motion, five representations, eight operational states, zero console errors, zero external writes, and zero external sends.
- Static evidence: `docs/audits/assets/2026-07-11/local-briefing-press/`.
