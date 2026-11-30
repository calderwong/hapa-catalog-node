import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CatalogCore } from "../src/catalog-core.mjs";

const cells = [
  {
    cell_id: "cell:west",
    label: "West revenue",
    value: 612000,
    formatted_value: "$612k",
    formula_ref: "metric:net-revenue@2.1.0",
    truth_class: "production",
    evidence_receipt: "fact:revenue:west",
    observed_at: "2026-07-10T08:00:00Z",
  },
  {
    cell_id: "cell:prior",
    label: "Prior revenue",
    value: 560000,
    formatted_value: "$560k",
    formula_ref: "metric:net-revenue@2.1.0",
    truth_class: "production",
    evidence_receipt: "fact:revenue:west:prior",
    observed_at: "2026-06-30T08:00:00Z",
  },
];
const open = () => {
  const d = mkdtempSync(join(tmpdir(), "shared-insights-"));
  return new CatalogCore({
    root: process.cwd(),
    dataDir: join(d, "data"),
    artifactDir: join(d, "artifacts"),
  });
};
test("human and agent participants share one cited insight and advisory lifecycle", () => {
  const core = open();
  try {
    const created = core.createSharedInsight({
      id: "insight:west",
      title: "West revenue momentum",
      participant: { type: "agent", id: "agent:violet", name: "Violet" },
      query_snapshot: {
        metric: "net-revenue",
        dimension: "region",
        period: "June",
        filters: { region: "West" },
      },
      selected_cells: cells,
      interpretation_class: "observation",
      interpretation: "West is above prior.",
      caveats: ["Campaign overlap is not controlled."],
      assignment: { assignee: null, status: "unassigned" },
    });
    assert.equal(created.insight.query_fingerprint.startsWith("sha256:"), true);
    assert.equal(created.insight.citations.length, 2);
    core.appendSharedInsight("insight:west", {
      event_type: "reply",
      participant: { type: "human", id: "human:cj", name: "CJ" },
      payload: { text: "Validate DTC campaign overlap." },
      citations: [
        { id: "cite:human", cell_id: "cell:west", label: "West current" },
      ],
    });
    core.appendSharedInsight("insight:west", {
      event_type: "assigned",
      participant: { type: "human", id: "human:cj", name: "CJ" },
      payload: {
        assignee: { type: "agent", id: "agent:violet", name: "Violet" },
      },
    });
    core.appendSharedInsight("insight:west", {
      event_type: "acknowledged",
      participant: { type: "agent", id: "agent:violet", name: "Violet" },
      payload: { note: "Review accepted." },
    });
    core.appendSharedInsight("insight:west", {
      event_type: "resolved",
      participant: { type: "human", id: "human:cj", name: "CJ" },
      payload: { resolution: "Advisory review complete." },
    });
    core.appendSharedInsight("insight:west", {
      event_type: "reopened",
      participant: { type: "agent", id: "agent:violet", name: "Violet" },
      payload: { reason: "Current cells changed." },
    });
    const found = core.sharedInsight("insight:west");
    assert.deepEqual(
      found.events.map((x) => x.actor.type),
      ["human", "human", "agent", "human", "agent"],
    );
    assert.equal(found.insight.status, "reopened");
    assert.equal(
      core.sharedInsightContract().safe_unrelated_work_blocked,
      false,
    );
    assert.equal(core.sharedInsightList().effects.external_writes, 0);
    const comparison = core.compareSharedInsight("insight:west", {
      current_cells: [
        { cell_id: "cell:west", value: 620000 },
        { cell_id: "cell:prior", value: 560000 },
      ],
    });
    assert.equal(comparison.changed, 1);
    assert.equal(comparison.effects.snapshot_mutated, false);
    assert.throws(
      () =>
        core.appendSharedInsight("insight:west", {
          event_type: "reply",
          participant: { type: "agent", id: "agent:bad", name: "Bad" },
          citations: [{ cell_id: "cell:other" }],
        }),
      /citation cell not selected/,
    );
  } finally {
    core.close();
  }
});
