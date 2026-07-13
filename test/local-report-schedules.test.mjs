import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CatalogCore } from "../src/catalog-core.mjs";

const open = () => {
  const d = mkdtempSync(join(tmpdir(), "local-reports-"));
  return new CatalogCore({
    root: process.cwd(),
    dataDir: join(d, "data"),
    artifactDir: join(d, "artifacts"),
  });
};
test("local report schedules generate deterministic snapshots, history, recovery, and gated delivery", () => {
  const core = open();
  try {
    const saved = core.saveLocalReportSchedule({
      id: "schedule:daily",
      name: "Daily operator briefing",
      source_kind: "dashboard",
      source_ref: "dashboard:operator",
      source: { dashboard_version: 3, query_refs: ["query:revenue"] },
      recurrence: { frequency: "daily", every: 1 },
      timezone: "America/Los_Angeles",
      next_run_at: "2026-07-12T15:00:00Z",
      configuration: {
        cards: [{ id: "card:revenue", truth_class: "production" }],
      },
      created_at: "2026-07-11T15:00:00Z",
      updated_at: "2026-07-11T15:00:00Z",
    });
    assert.equal(saved.schedule.delivery_gate.external_sends, 0);
    assert.equal(
      core.dueLocalReports({ as_of: "2026-07-12T16:00:00Z" }).schedules.length,
      1,
    );
    const first = core.runLocalReport("schedule:daily", {
        id: "run:daily:1",
        scheduled_for: "2026-07-12T15:00:00Z",
        source_snapshot: { dashboard_version: 3, cells: ["cell:revenue"] },
        cards: [{ id: "card:revenue", truth_class: "production" }],
        created_at: "2026-07-12T15:00:01Z",
      }),
      replay = core.runLocalReport("schedule:daily", {
        scheduled_for: "2026-07-12T15:00:00Z",
        source_snapshot: { mutated: true },
      });
    assert.equal(replay.replayed, true);
    assert.equal(
      replay.run.snapshot_fingerprint,
      first.run.snapshot_fingerprint,
    );
    assert.equal(first.run.external_sends, 0);
    assert.equal(first.schedule.next_run_at, "2026-07-13T15:00:00.000Z");
    const missed = core.markLocalReportMissed("schedule:daily", {
      id: "run:missed",
      scheduled_for: "2026-07-13T15:00:00Z",
      created_at: "2026-07-13T16:00:00Z",
    });
    assert.equal(missed.run.status, "missed");
    const recovered = core.recoverLocalReportRun("run:missed", {
      id: "run:recovered",
      source_snapshot: { dashboard_version: 3, cells: ["cell:revenue"] },
      cards: [{ id: "card:revenue", truth_class: "production" }],
      created_at: "2026-07-13T16:05:00Z",
    });
    assert.equal(recovered.run.status, "recovered");
    assert.equal(recovered.run.history[0].recovery_of, "run:missed");
    assert.equal(recovered.run.external_sends, 0);
    const clone = core.cloneLocalReportSchedule("schedule:daily", {
      id: "schedule:weekly",
      name: "Weekly copy",
      recurrence: { frequency: "weekly", every: 1 },
    });
    assert.equal(clone.schedule.status, "paused");
    assert.equal(clone.schedule.source.cloned_from, "schedule:daily");
    const resumed = core.resumeLocalReportSchedule("schedule:weekly", {
      as_of: "2026-07-14T00:00:00Z",
    });
    assert.equal(resumed.schedule.status, "active");
    const paused = core.pauseLocalReportSchedule("schedule:weekly");
    assert.equal(paused.schedule.status, "paused");
    const auth = core.authorizeLocalReportAdapter("schedule:daily", {
      adapter_id: "adapter:local-file-export",
      approval_ref: "approval:human:1",
      authorized_by: "human:cj",
      created_at: "2026-07-13T17:00:00Z",
    });
    assert.equal(auth.schedule.delivery_gate.adapter_authorized, true);
    assert.equal(auth.effects.delivery_attempted, false);
    assert.equal(auth.effects.external_sends, 0);
    assert.equal(
      core.localReportRuns({ schedule_id: "schedule:daily" }).external_sends,
      0,
    );
    assert.equal(core.localReportContract().implicit_external_delivery, false);
  } finally {
    core.close();
  }
});
