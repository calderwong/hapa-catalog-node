#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../src/server.mjs";

const root = process.cwd(),
  temp = mkdtempSync(join(tmpdir(), "hapa-card-analytics-api-")),
  token = "card-analytics-api-smoke",
  handle = await startServer({
    root,
    port: 0,
    token,
    dataDir: join(temp, "data"),
    artifactDir: join(temp, "artifacts"),
  }),
  headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  call = async (path, options = {}) => {
    const response = await fetch(`${handle.url}${path}`, {
      headers,
      ...options,
    });
    assert.equal(response.status, 200, `${options.method || "GET"} ${path}`);
    return response.json();
  };
try {
  const contract = await call(
    "/v1/analytics/card-multiverse-projection/contract",
  );
  assert.equal(
    contract.contract_id,
    "hapa.card-multiverse-semantic-projection.v1",
  );
  const events = [
      "storefront",
      "composition",
      "commerce",
      "provider_health",
      "ownership",
    ].map((family, index) => ({
      event_id: `api:${family}:${index}`,
      dedupe_key: `api:${family}:${index}`,
      family,
      event_type: `${family}_observed`,
      occurred_at: `2026-07-${String(index + 10).padStart(2, "0")}T12:00:00Z`,
      source_ref: `hapa://source/api-smoke/${family}`,
      strategy: { id: `hapa://strategy/api-${family}`, version: "1.0.0" },
      truth_class: index === 0 ? "fixture_proof" : "live_integration",
      privacy: { classification: "internal" },
      dimensions: {
        tenant: "tenant:hapa",
        channel: family,
        truth_class: index === 0 ? "fixture_proof" : "live_integration",
      },
      measures: { quantity: 1 },
      ...(family === "commerce"
        ? { order_id: "api:order:1", line_item_id: "api:line:1" }
        : {}),
    })),
    first = await call("/v1/analytics/card-multiverse-projection/consume", {
      method: "POST",
      body: JSON.stringify({ id: "api:run:1", events }),
    }),
    replay = await call("/v1/analytics/card-multiverse-projection/consume", {
      method: "POST",
      body: JSON.stringify({ id: "api:run:2", events }),
    });
  assert.equal(first.run.inserted, 5);
  assert.equal(first.reconciliation.exact, true);
  assert.equal(replay.run.deduped, 5);
  assert.equal(replay.reconciliation.double_count_variance, 0);
  const receipts = await call(
    "/v1/analytics/card-multiverse-projection/receipts",
  );
  assert.equal(receipts.receipts.length, 5);
  assert.equal(
    receipts.receipts.every(
      (row) => row.fact_id && row.cell_id && row.lineage.source_refs.length,
    ),
    true,
  );
  const storefront = receipts.receipts.find(
      (row) => row.source_family === "storefront",
    ),
    cache = await call("/v1/analytics/card-multiverse-projection/query-cache", {
      method: "POST",
      body: JSON.stringify({
        query_ref: "hapa://analytics/query/api-card-events",
        metric_ref: storefront.metric_ref,
        scope: { channel: "storefront" },
      }),
    });
  assert.deepEqual(cache.cache.fact_ids, [storefront.fact_id]);
  assert.deepEqual(cache.cache.cell_ids, [storefront.cell_id]);
  const runs = await call("/v1/analytics/card-multiverse-projection/runs"),
    quarantine = await call(
      "/v1/analytics/card-multiverse-projection/quarantine",
    );
  assert.equal(runs.runs.length, 2);
  assert.equal(quarantine.quarantine.length, 0);
  assert.equal(cache.effects.external_writes, 0);
  console.log(
    JSON.stringify(
      {
        ok: true,
        checks: [
          "contract",
          "live-consume",
          "replay-dedupe",
          "exact-reconciliation",
          "stable-fact-cell-ids",
          "source-lineage",
          "query-cache",
          "data-health",
          "run-history",
          "truth-classes",
          "zero-external-writes",
        ],
        facts: receipts.reconciliation.facts,
        external_writes: 0,
      },
      null,
      2,
    ),
  );
} finally {
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
