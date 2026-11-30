import assert from "node:assert/strict";
import test from "node:test";
import { buildAgentConstellationPerformance } from "../src/domains/agent-constellation-performance.mjs";
const shell = (id, name) => ({
    id,
    registry_agent_id: `agent:${id}`,
    name,
    archetype: "brand",
    status: "active",
    scope_selectors: { scope_ids: ["scope:brand"] },
    capabilities: ["plan"],
    source: { truth_class: "production_evidence" },
  }),
  action = (id, shell_id, status = "acknowledged") => ({
    id,
    shell_id,
    status,
    truth_class: "production_evidence",
    created_at: "2026-07-10T00:00:00Z",
  });
test("constellation exposes complete named metrics and only compares evidence-equivalent peers", () => {
  const result = buildAgentConstellationPerformance({
    as_of: "2026-07-11T00:00:00Z",
    shells: [shell("a", "Aster"), shell("b", "Boreal")],
    scopes: [{ id: "scope:brand", dimension: "brand", name: "Brand" }],
    forecasts: [
      {
        id: "f:a",
        shell_id: "a",
        truth_class: "production_evidence",
        created_at: "2026-07-10T00:00:00Z",
      },
      {
        id: "f:b",
        shell_id: "b",
        truth_class: "production_evidence",
        created_at: "2026-07-10T00:00:00Z",
      },
    ],
    backtests: [
      {
        forecast_run_id: "f:a",
        metrics: { mape: 0.1, within_p10_p90_rate: 0.8 },
        truth_class: "production_evidence",
        created_at: "2026-07-10T00:00:00Z",
      },
      {
        forecast_run_id: "f:b",
        metrics: { mape: 0.2, within_p10_p90_rate: 0.7 },
        truth_class: "production_evidence",
        created_at: "2026-07-10T00:00:00Z",
      },
    ],
    proposals: [
      {
        id: "p:a",
        shell_id: "a",
        status: "proposed",
        truth_class: "production_evidence",
        created_at: "2026-07-10T00:00:00Z",
      },
    ],
    decisions: [
      {
        id: "d:a",
        shell_id: "a",
        status: "approved",
        source: { truth_class: "production_evidence" },
        created_at: "2026-07-10T01:00:00Z",
      },
    ],
    actions: [action("x:a", "a", "rolled_back")],
    outcomes: [
      {
        id: "o:a",
        shell_id: "a",
        realized: { value: 300 },
        costs: { total: 100 },
        truth_class: "production_evidence",
        observed_at: "2026-07-10T04:00:00Z",
        caveats: ["No randomized holdout."],
      },
    ],
    costs: [
      {
        shell_id: "a",
        amount: 100,
        currency: "USD",
        truth_class: "production_evidence",
        occurred_at: "2026-07-10T02:00:00Z",
      },
    ],
  });
  assert.equal(
    result.contract_id,
    "hapa.analytics.agent-constellation-performance.v1",
  );
  assert.equal(result.agents[0].comparability.eligible, true);
  assert.deepEqual(result.agents[0].comparability.peer_ids, ["b"]);
  assert.equal(result.agents[0].workload.rollbacks, 1);
  assert.equal(result.agents[0].quality.calibration, 0.8);
  assert.equal(result.agents[0].economics.roi, 2);
  assert.deepEqual(
    result.agents[0].path.map((x) => x.kind),
    ["proposal", "decision", "execution", "rollback", "outcome"],
  );
  assert.equal(result.attribution_policy.causal_claims, false);
  assert.equal(result.effects.external_writes, 0);
});
test("fixture-only and non-comparable agents explicitly refuse rank", () => {
  const result = buildAgentConstellationPerformance({
    as_of: "2026-07-11T00:00:00Z",
    shells: [shell("a", "Aster")],
    scopes: [{ id: "scope:brand", dimension: "brand", name: "Brand" }],
    actions: [{ ...action("x", "a"), truth_class: "fixture_proof" }],
  });
  assert.equal(result.agents[0].comparability.eligible, false);
  assert.match(result.agents[0].comparability.unranked_reason, /Fixture-only/);
  assert.equal(result.context.rankable, 0);
});
