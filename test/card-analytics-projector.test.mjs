import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CatalogCore } from "../src/catalog-core.mjs";

const openAt = (d) =>
  new CatalogCore({
    root: process.cwd(),
    dataDir: join(d, "data"),
    artifactDir: join(d, "artifacts"),
  });
const open = () =>
  openAt(mkdtempSync(join(tmpdir(), "card-analytics-projector-")));
const event = (family, index, over = {}) => ({
  event_id: `event:${family}:${index}`,
  dedupe_key: `dedupe:${family}:${index}`,
  family,
  event_type: `${family}_observed`,
  occurred_at: `2026-07-1${index}T12:00:00Z`,
  source_ref: `hapa://source/${family}`,
  source_identity: { aggregate_id: `aggregate:${family}` },
  strategy: { id: `hapa://strategy/card-${family}`, version: "1.0.0" },
  truth_class: index === 1 ? "fixture_proof" : "production_evidence",
  privacy: { classification: "internal" },
  dimensions: {
    tenant: "tenant:hapa",
    sphere: "sphere:storefront",
    channel: family,
    product: `product:${index}`,
    truth_class: index === 1 ? "fixture_proof" : "production_evidence",
  },
  measures: { quantity: 1 },
  ...(family === "commerce"
    ? { order_id: "order:1", line_item_id: "line:1" }
    : {}),
  ...over,
});
test("live projection and replay/backfill share exact idempotent facts, cells, lineage, cache, and privacy boundary", () => {
  const core = open();
  try {
    const events = [
        "storefront",
        "composition",
        "commerce",
        "provider_health",
        "ownership",
      ].map((family, index) => event(family, index + 1)),
      live = core.consumeCardAnalyticsEvents({
        id: "run:live",
        events,
        created_at: "2026-07-20T00:00:00Z",
      });
    assert.equal(live.run.inserted, 5);
    assert.equal(live.reconciliation.exact, true);
    assert.equal(live.reconciliation.double_count_variance, 0);
    const first = core.cardAnalyticsProjectionReceipts();
    assert.equal(first.receipts.length, 5);
    assert.equal(
      first.receipts.every((r) =>
        r.fact_id.startsWith("hapa://analytics/fact/card-multiverse/"),
      ),
      true,
    );
    assert.equal(
      first.receipts.every((r) =>
        r.cell_id.startsWith("hapa://analytics/result-cell/card-multiverse/"),
      ),
      true,
    );
    assert.equal(
      first.receipts.every(
        (r) =>
          r.lineage.source_refs.length === 1 && r.lineage.cell_id === r.cell_id,
      ),
      true,
    );
    const replay = core.consumeCardAnalyticsEvents({
      id: "run:replay",
      events,
      created_at: "2026-07-20T00:01:00Z",
    });
    assert.equal(replay.run.inserted, 0);
    assert.equal(replay.run.deduped, 5);
    assert.equal(replay.reconciliation.facts, 5);
    assert.equal(replay.reconciliation.receipts, 5);
    const collision = core.consumeCardAnalyticsEvents({
      id: "run:collision",
      events: [
        event("storefront", 1, {
          event_id: "event:storefront:retry",
          measures: { quantity: 99 },
        }),
      ],
    });
    assert.equal(collision.run.quarantined, 1);
    assert.equal(core.cardAnalyticsProjectionReceipts().receipts.length, 5);
    const privacy = core.consumeCardAnalyticsEvents({
      id: "run:privacy",
      events: [
        event("storefront", 9, {
          source_identity: { email: "private@example.test" },
          measures: { raw_payload: "Bearer secret" },
        }),
      ],
    });
    assert.equal(privacy.run.quarantined, 1);
    const quarantine = core.cardAnalyticsProjectionQuarantine().quarantine;
    assert.equal(quarantine.length, 2);
    assert.equal(
      JSON.stringify(quarantine).includes("private@example.test"),
      false,
    );
    assert.equal(JSON.stringify(quarantine).includes("Bearer secret"), false);
    const metric = first.receipts.find(
        (r) => r.source_family === "storefront",
      ).metric_ref,
      cache = core.buildCardAnalyticsQueryCache({
        query_ref: "hapa://analytics/query/card-storefront-events",
        metric_ref: metric,
        scope: { channel: "storefront" },
        created_at: "2026-07-20T01:00:00Z",
      }).cache;
    assert.equal(cache.fact_ids.length, 1);
    assert.equal(
      cache.cell_ids[0],
      first.receipts.find((r) => r.source_family === "storefront").cell_id,
    );
    assert.equal(cache.data_health.status, "attention");
    assert.equal(
      cache.source_lineage.checkpoint_key,
      "card-multiverse-semantic-facts",
    );
    assert.equal(
      core.cardAnalyticsProjectionContract().effects.external_writes,
      0,
    );
  } finally {
    core.close();
  }
});
test("source-table backfill reconciles Storefront, composition, commerce, ownership, provider health, and event-envelope retries", () => {
  const core = open();
  try {
    const db = core.store.db,
      at = "2026-07-20T12:00:00Z";
    db.prepare(
      "INSERT INTO storefront_events(id,session_id,event_type,object_type,object_id,payload,created_at)VALUES(?,?,?,?,?,?,?)",
    ).run(
      "sf:1",
      null,
      "product_viewed",
      "product",
      "product:1",
      JSON.stringify({
        truth_class: "production_evidence",
        strategy_id: "storefront-detail",
        strategy_version: "2.0.0",
      }),
      at,
    );
    db.prepare(
      "INSERT INTO composition_audit(event_id,composition_id,action,actor_id,details,external_writes,created_at)VALUES(?,?,?,?,?,?,?)",
    ).run(
      "composition:event:1",
      "deck:1",
      "composition_saved",
      "human:cj",
      "{}",
      0,
      at,
    );
    db.prepare(
      "INSERT INTO card_data_health_signals(id,provider_id,signal_type,severity,dimensions,metrics,privacy_class,created_at)VALUES(?,?,?,?,?,?,?,?)",
    ).run(
      "health:1",
      "provider:avatar",
      "provider_health",
      "info",
      "{}",
      JSON.stringify({ replay_lag: 0 }),
      "analytics_safe_aggregate",
      at,
    );
    core.appendEventEnvelope({
      event_type: "product_viewed",
      object_type: "product",
      object_id: "product:2",
      idempotency_key: "envelope-key:1",
      occurred_at: at,
      payload: {
        card_analytics_family: "storefront",
        event_id: "envelope:event:1",
        truth_class: "live_integration",
        strategy: {
          id: "hapa://strategy/envelope-card-event",
          version: "1.0.0",
        },
        dimensions: {
          channel: "storefront",
          product: "product:2",
          truth_class: "live_integration",
        },
        measures: { quantity: 1 },
        sanitization_class: "analytics_safe",
      },
    });
    core.appendEventEnvelope({
      event_type: "order_line_completed",
      object_type: "order",
      object_id: "order:1",
      idempotency_key: "envelope-key:commerce",
      occurred_at: at,
      payload: {
        card_analytics_family: "commerce",
        event_id: "envelope:event:commerce",
        truth_class: "fixture_proof",
        strategy: {
          id: "hapa://strategy/envelope-commerce-event",
          version: "1.0.0",
        },
        dimensions: {
          channel: "storefront",
          product: "product:1",
          truth_class: "fixture_proof",
        },
        measures: { quantity: 1, revenue_minor: 500 },
        sanitization_class: "analytics_safe",
      },
    });
    core.appendEventEnvelope({
      event_type: "entitlement_activated",
      object_type: "entitlement",
      object_id: "entitlement:1",
      idempotency_key: "envelope-key:ownership",
      occurred_at: at,
      payload: {
        card_analytics_family: "ownership",
        event_id: "envelope:event:ownership",
        truth_class: "production_evidence",
        strategy: {
          id: "hapa://strategy/envelope-ownership-event",
          version: "1.0.0",
        },
        dimensions: {
          channel: "owned",
          product: "product:1",
          truth_class: "production_evidence",
        },
        measures: { quantity: 1 },
        sanitization_class: "analytics_safe",
      },
    });
    const first = core.backfillCardAnalytics({
        id: "backfill:1",
        created_at: "2026-07-20T12:01:00Z",
      }),
      second = core.backfillCardAnalytics({
        id: "backfill:2",
        created_at: "2026-07-20T12:02:00Z",
      });
    assert.equal(first.run.inserted, 6);
    assert.equal(first.reconciliation.exact, true);
    assert.equal(second.run.inserted, 0);
    assert.equal(second.run.deduped, 6);
    assert.equal(second.reconciliation.receipts, 6);
    assert.equal(second.reconciliation.facts, 6);
    assert.equal(second.checkpoint.last_event_id, "storefront:sf:1");
    assert.equal(core.cardAnalyticsProjectionRuns().runs.length, 2);
    assert.equal(
      core
        .cardAnalyticsProjectionRuns()
        .runs.every((r) => r.external_writes === 0),
      true,
    );
  } finally {
    core.close();
  }
});

test("projection receipts and governed facts restore across restart and remain replay-safe", () => {
  const dir = mkdtempSync(join(tmpdir(), "card-analytics-restore-"));
  const input = event("storefront", 4);
  const first = openAt(dir);
  first.consumeCardAnalyticsEvents({
    id: "restore:before",
    events: [input],
    created_at: "2026-07-20T02:00:00Z",
  });
  const before = first.cardAnalyticsProjectionReceipts();
  assert.equal(before.reconciliation.exact, true);
  first.close();
  const restored = openAt(dir);
  try {
    const after = restored.cardAnalyticsProjectionReceipts();
    const replay = restored.consumeCardAnalyticsEvents({
      id: "restore:after",
      events: [input],
      created_at: "2026-07-20T02:01:00Z",
    });
    assert.equal(after.receipts[0].fact_id, before.receipts[0].fact_id);
    assert.equal(after.receipts[0].cell_id, before.receipts[0].cell_id);
    assert.equal(replay.run.deduped, 1);
    assert.equal(replay.reconciliation.receipts, 1);
    assert.equal(replay.reconciliation.facts, 1);
    assert.equal(replay.reconciliation.double_count_variance, 0);
  } finally {
    restored.close();
  }
});
