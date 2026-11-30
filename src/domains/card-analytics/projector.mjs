import { createHash, randomUUID } from "node:crypto";
import { IsolatedAnalyticsFactStore } from "../analytics-fact-store/store.mjs";

const enc = (v) => JSON.stringify(v ?? null),
  dec = (v, f) => {
    try {
      return v == null ? f : JSON.parse(v);
    } catch {
      return f;
    }
  },
  stable = (v) =>
    Array.isArray(v)
      ? v.map(stable)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, stable(v[k])]),
          )
        : v,
  digest = (v) =>
    `sha256:${createHash("sha256")
      .update(JSON.stringify(stable(v)))
      .digest("hex")}`,
  slug = (v) => String(v || "unknown").replace(/[^a-zA-Z0-9._~-]+/g, "-"),
  now = () => new Date().toISOString();
const privateKey =
    /(password|token|secret|private[_-]?key|prompt|email|raw[_-]?(body|payload)|download_url|file_ref)/i,
  privateValue =
    /Bearer\s+\S+|\/Users\/|file:\/\/|https?:\/\/[^\s]+\?.*(token|key|secret)=/i;
function findings(value, path = "") {
  const out = [];
  if (Array.isArray(value))
    value.forEach((v, i) => out.push(...findings(v, `${path}/${i}`)));
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      if (privateKey.test(k))
        out.push({ code: "private_field", path: `${path}/${k}` });
      else out.push(...findings(v, `${path}/${k}`));
    }
  else if (typeof value === "string" && privateValue.test(value))
    out.push({ code: "private_value", path });
  return out;
}
function receiptRow(row) {
  return row
    ? {
        ...row,
        source_identity: dec(row.source_identity, {}),
        lineage: dec(row.lineage, {}),
        privacy: dec(row.privacy, {}),
        dimension_refs: dec(row.dimension_refs, {}),
        measures: dec(row.measures, {}),
      }
    : null;
}
function quarantineRow(row) {
  return row
    ? {
        ...row,
        findings: dec(row.findings, []),
        safe_summary: dec(row.safe_summary, {}),
      }
    : null;
}
const metricFor = (e) =>
  ({
    storefront: "hapa://analytics/metric/card-experience-events",
    composition: "hapa://analytics/metric/card-composition-events",
    commerce: "hapa://analytics/metric/card-commerce-events",
    provider_health: "hapa://analytics/metric/card-provider-health-events",
    ownership: "hapa://analytics/metric/card-ownership-events",
  })[e.family] || "hapa://analytics/metric/card-multiverse-events";
export class CardAnalyticsProjector {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.facts = new IsolatedAnalyticsFactStore(this.db);
    this.migrate();
  }
  migrate() {
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS card_analytic_projection_receipts(event_id TEXT PRIMARY KEY,dedupe_key TEXT NOT NULL UNIQUE,payload_digest TEXT NOT NULL,source_family TEXT NOT NULL,event_type TEXT NOT NULL,source_identity TEXT NOT NULL,fact_id TEXT NOT NULL UNIQUE,cell_id TEXT NOT NULL UNIQUE,metric_ref TEXT NOT NULL,truth_class TEXT NOT NULL,lineage TEXT NOT NULL,privacy TEXT NOT NULL,dimension_refs TEXT NOT NULL,measures TEXT NOT NULL,occurred_at TEXT NOT NULL,projected_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS idx_card_analytic_receipts_family ON card_analytic_projection_receipts(source_family,event_type,occurred_at);CREATE TABLE IF NOT EXISTS card_analytic_projection_quarantine(id TEXT PRIMARY KEY,event_id TEXT,dedupe_key TEXT,reason_code TEXT NOT NULL,findings TEXT NOT NULL,safe_summary TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL);CREATE TABLE IF NOT EXISTS card_analytic_backfill_runs(id TEXT PRIMARY KEY,mode TEXT NOT NULL,source_count INTEGER NOT NULL,inserted INTEGER NOT NULL,deduped INTEGER NOT NULL,quarantined INTEGER NOT NULL,failed INTEGER NOT NULL,checkpoint_key TEXT NOT NULL,watermark TEXT,last_event_id TEXT,source_digest TEXT NOT NULL,reconciliation TEXT NOT NULL,external_writes INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);CREATE TABLE IF NOT EXISTS card_analytic_query_cache(cache_key TEXT PRIMARY KEY,query_ref TEXT NOT NULL,metric_ref TEXT NOT NULL,scope_digest TEXT NOT NULL,fact_ids TEXT NOT NULL,cell_ids TEXT NOT NULL,result_fingerprint TEXT NOT NULL,data_health TEXT NOT NULL,source_lineage TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);`,
    );
  }
  contract() {
    return {
      ok: true,
      contract_id: "hapa.card-multiverse-semantic-projection.v1",
      families: [
        "storefront",
        "composition",
        "commerce",
        "provider_health",
        "ownership",
      ],
      fact_store_contract: "hapa.analytics-fact-dimension-store.v1",
      fact_types: ["commerce_event", "commerce_order_line"],
      dedupe: "stable cross-source dedupe key + payload collision quarantine",
      privacy: "reject before fact/cache materialization",
      checkpoint: "projection_checkpoints/card-multiverse-semantic-facts",
      effects: {
        source_mutated: false,
        commerce_mutated: false,
        external_writes: 0,
      },
    };
  }
  consume(events = [], options = {}) {
    const mode = options.mode || "live",
      stats = {
        source_count: events.length,
        inserted: 0,
        deduped: 0,
        quarantined: 0,
        failed: 0,
      },
      results = [];
    for (const raw of events) {
      try {
        const result = this.project(raw, { mode, actor: options.actor });
        stats[result.disposition]++;
        results.push(result);
      } catch (error) {
        stats.failed++;
        results.push({
          ok: false,
          disposition: "failed",
          event_id: raw?.event_id || null,
          error_code: error.message,
        });
      }
    }
    const ordered = [...events].sort(
        (a, b) =>
          String(a.occurred_at).localeCompare(String(b.occurred_at)) ||
          String(a.event_id).localeCompare(String(b.event_id)),
      ),
      last = ordered.at(-1),
      sourceDigest = digest(
        events.map((e) => ({
          event_id: e.event_id,
          dedupe_key: e.dedupe_key || e.idempotency_key,
          occurred_at: e.occurred_at,
        })),
      ),
      checkpointKey = "card-multiverse-semantic-facts",
      checkpoint = this.store.upsertProjectionCheckpoint({
        consumer: "card-multiverse-semantic-projector",
        source: "card-multiverse-event-spine",
        checkpoint_key: checkpointKey,
        watermark: last?.occurred_at || options.as_of || now(),
        status: stats.failed || stats.quarantined ? "attention" : "current",
        row_count: this.receipts().length,
        last_event_id: last?.event_id || null,
        metadata: { mode, source_digest: sourceDigest, ...stats },
      }),
      reconciliation = this.reconcile();
    const run = {
      id: options.id || `card_analytic_backfill_${randomUUID()}`,
      mode,
      source_count: stats.source_count,
      inserted: stats.inserted,
      deduped: stats.deduped,
      quarantined: stats.quarantined,
      failed: stats.failed,
      checkpoint_key: checkpointKey,
      watermark: checkpoint.watermark,
      last_event_id: checkpoint.last_event_id,
      source_digest: sourceDigest,
      reconciliation,
      external_writes: 0,
      created_at: options.created_at || now(),
    };
    this.db
      .prepare(
        "INSERT INTO card_analytic_backfill_runs(id,mode,source_count,inserted,deduped,quarantined,failed,checkpoint_key,watermark,last_event_id,source_digest,reconciliation,external_writes,created_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        run.id,
        run.mode,
        run.source_count,
        run.inserted,
        run.deduped,
        run.quarantined,
        run.failed,
        run.checkpoint_key,
        run.watermark,
        run.last_event_id,
        run.source_digest,
        enc(run.reconciliation),
        0,
        run.created_at,
      );
    return {
      ok: stats.failed === 0,
      contract_id: this.contract().contract_id,
      run,
      results,
      checkpoint,
      reconciliation,
      effects: {
        source_mutated: false,
        commerce_mutated: false,
        external_writes: 0,
      },
    };
  }
  project(input = {}, meta = {}) {
    const event = this.normalize(input),
      payloadDigest = digest(event),
      leaks = findings(event);
    if (leaks.length) return this.quarantine(event, "privacy_violation", leaks);
    const byKey = receiptRow(
      this.db
        .prepare(
          "SELECT * FROM card_analytic_projection_receipts WHERE dedupe_key=? OR event_id=?",
        )
        .get(event.dedupe_key, event.event_id),
    );
    if (byKey) {
      if (byKey.payload_digest !== payloadDigest)
        return this.quarantine(event, "idempotency_collision", [
          { code: "payload_digest_mismatch", path: "/" },
        ]);
      return {
        ok: true,
        disposition: "deduped",
        event_id: event.event_id,
        fact_id: byKey.fact_id,
        cell_id: byKey.cell_id,
      };
    }
    const token = digest({
        dedupe_key: event.dedupe_key,
        family: event.family,
        event_type: event.event_type,
      }).slice(7, 39),
      factId = `hapa://analytics/fact/card-multiverse/${token}`,
      cellId = `hapa://analytics/result-cell/card-multiverse/${token}`,
      metricRef = metricFor(event),
      factType =
        event.family === "commerce" && event.line_item_id
          ? "commerce_order_line"
          : "commerce_event",
      grain =
        factType === "commerce_order_line"
          ? { order_id: event.order_id, line_item_id: event.line_item_id }
          : { event_id: event.event_id },
      lineage = {
        source_refs: [event.source_ref],
        upstream_refs: [event.event_id],
        transform_ref: "hapa://transform/card-multiverse-semantic-projector-v1",
        strategy_id: event.strategy.id,
        strategy_version: event.strategy.version,
        transformation_digest: digest({
          family: event.family,
          event_type: event.event_type,
          version: "1.0.0",
        }),
        cell_id: cellId,
        metric_ref: metricRef,
      },
      privacy = {
        classification: event.privacy.classification,
        suppressed: false,
        suppressed_fields: [],
        unauthorized_values_materialized: false,
      },
      measures = {
        ...event.measures,
        event_type: event.event_type,
        event_family: event.family,
        quantity: Number(event.measures.quantity ?? 1),
        metric_ref: metricRef,
        result_cell_id: cellId,
        strategy_id: event.strategy.id,
        strategy_version: event.strategy.version,
      };
    const fact = {
      fact_id: factId,
      fact_type: factType,
      grain,
      event_time: event.occurred_at,
      as_of: event.occurred_at,
      recorded_at: meta.projected_at || event.occurred_at,
      truth: {
        class: event.truth_class,
        observed_at: event.occurred_at,
        completeness: "complete",
        confidence: Number(event.confidence ?? 1),
      },
      freshness: {
        status: event.freshness_status || "fresh",
        as_of: event.occurred_at,
        policy_seconds: Number(event.freshness_policy_seconds || 86400),
      },
      lineage,
      dimension_refs: event.dimensions,
      measures,
      source_event_id: event.event_id,
      idempotency_key: event.dedupe_key,
    };
    let stored;
    try {
      stored = this.facts.putFact(fact);
    } catch (error) {
      return this.quarantine(event, "fact_collision", [
        { code: error.message, path: "/fact" },
      ]);
    }
    this.db
      .prepare(
        "INSERT INTO card_analytic_projection_receipts(event_id,dedupe_key,payload_digest,source_family,event_type,source_identity,fact_id,cell_id,metric_ref,truth_class,lineage,privacy,dimension_refs,measures,occurred_at,projected_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        event.event_id,
        event.dedupe_key,
        payloadDigest,
        event.family,
        event.event_type,
        enc(event.source_identity),
        factId,
        cellId,
        metricRef,
        event.truth_class,
        enc(lineage),
        enc(privacy),
        enc(event.dimensions),
        enc(measures),
        event.occurred_at,
        fact.recorded_at,
      );
    return {
      ok: true,
      disposition: stored.inserted ? "inserted" : "deduped",
      event_id: event.event_id,
      fact_id: factId,
      cell_id: cellId,
      metric_ref: metricRef,
    };
  }
  normalize(input) {
    const family = String(input.family || ""),
      eventId = String(input.event_id || input.id || ""),
      eventType = String(input.event_type || ""),
      occurredAt = String(input.occurred_at || input.created_at || "");
    if (!this.contract().families.includes(family))
      throw new Error("unsupported_card_event_family");
    if (!eventId || !eventType || !Number.isFinite(Date.parse(occurredAt)))
      throw new Error("event_id_event_type_occurred_at_required");
    const strategy = input.strategy || {
      id: `hapa://strategy/card-${family}-projection`,
      version: "1.0.0",
    };
    if (
      !String(strategy.id || "").startsWith("hapa://strategy/") ||
      !strategy.version
    )
      throw new Error("stable_strategy_and_version_required");
    const truthClass = String(input.truth_class || "fixture_proof");
    if (
      ![
        "fixture_proof",
        "scaffold",
        "live_integration",
        "human_review",
        "production_evidence",
        "source_backed",
        "derived",
        "forecast",
        "scenario",
        "missing",
        "unsupported",
      ].includes(truthClass)
    )
      throw new Error("explicit_truth_class_required");
    return {
      event_id: eventId,
      dedupe_key: String(input.dedupe_key || input.idempotency_key || eventId),
      family,
      event_type: eventType,
      occurred_at: new Date(occurredAt).toISOString(),
      source_ref: String(input.source_ref || `hapa://source/${family}`),
      source_identity: stable(input.source_identity || {}),
      strategy: { id: String(strategy.id), version: String(strategy.version) },
      truth_class: truthClass,
      confidence: Number(input.confidence ?? 1),
      freshness_status: String(input.freshness_status || "fresh"),
      freshness_policy_seconds: Number(input.freshness_policy_seconds || 86400),
      privacy: {
        classification: String(input.privacy?.classification || "internal"),
      },
      dimensions: stable(input.dimensions || {}),
      measures: stable(input.measures || { quantity: 1 }),
      order_id: input.order_id || null,
      line_item_id: input.line_item_id || null,
      sanitization_class: String(input.sanitization_class || "analytics_safe"),
    };
  }
  quarantine(event, reason, leaks) {
    const existing = quarantineRow(
      this.db
        .prepare(
          "SELECT * FROM card_analytic_projection_quarantine WHERE dedupe_key=? AND reason_code=?",
        )
        .get(event.dedupe_key, reason),
    );
    if (existing)
      return { ok: false, disposition: "quarantined", quarantine: existing };
    const row = {
      id: `card_analytic_quarantine_${randomUUID()}`,
      event_id: event.event_id,
      dedupe_key: event.dedupe_key,
      reason_code: reason,
      findings: leaks.map((x) => ({ code: x.code, path: x.path })),
      safe_summary: {
        family: event.family,
        event_type: event.event_type,
        truth_class: event.truth_class,
      },
      status: "quarantined",
      created_at: now(),
    };
    this.db
      .prepare(
        "INSERT INTO card_analytic_projection_quarantine(id,event_id,dedupe_key,reason_code,findings,safe_summary,status,created_at)VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        row.id,
        row.event_id,
        row.dedupe_key,
        row.reason_code,
        enc(row.findings),
        enc(row.safe_summary),
        row.status,
        row.created_at,
      );
    return { ok: false, disposition: "quarantined", quarantine: row };
  }
  backfill(options = {}) {
    return this.consume(this.sourceEvents(options), {
      ...options,
      mode: "backfill",
    });
  }
  sourceEvents() {
    const events = [],
      rows = (sql) => {
        try {
          return this.db.prepare(sql).all();
        } catch {
          return [];
        }
      },
      parse = (v, f = {}) => dec(v, f);
    for (const r of rows(
      "SELECT * FROM storefront_events ORDER BY created_at,id",
    ))
      events.push({
        event_id: `storefront:${r.id}`,
        dedupe_key:
          parse(r.payload, {}).idempotency_key || `storefront:${r.id}`,
        family: "storefront",
        event_type: r.event_type,
        occurred_at: r.created_at,
        source_ref: "hapa://source/storefront-events",
        source_identity: {
          session_id: r.session_id,
          object_type: r.object_type,
          object_id: r.object_id,
        },
        truth_class: parse(r.payload, {}).truth_class || "production_evidence",
        strategy: {
          id: `hapa://strategy/${slug(parse(r.payload, {}).strategy_id || "storefront-event")}`,
          version: String(parse(r.payload, {}).strategy_version || "1.0.0"),
        },
        dimensions: {
          channel: "storefront",
          product: r.object_type === "product" ? r.object_id : null,
          truth_class:
            parse(r.payload, {}).truth_class || "production_evidence",
        },
        measures: { quantity: 1 },
      });
    for (const r of rows("SELECT * FROM composition_audit ORDER BY sequence"))
      events.push({
        event_id: r.event_id,
        dedupe_key: r.event_id,
        family: "composition",
        event_type: r.action,
        occurred_at: r.created_at,
        source_ref: "hapa://source/composition-audit",
        source_identity: {
          composition_id: r.composition_id,
          sequence: r.sequence,
        },
        truth_class: "production_evidence",
        dimensions: {
          channel: "composition",
          product: null,
          truth_class: "production_evidence",
        },
        measures: {
          quantity: 1,
          external_writes: Number(r.external_writes || 0),
        },
      });
    for (const r of rows(
      "SELECT * FROM storefront_orders ORDER BY created_at,id",
    )) {
      const order = parse(r.lines, []);
      for (const [i, line] of order.entries())
        events.push({
          event_id: `order:${r.id}:line:${i + 1}`,
          dedupe_key: `order:${r.id}:product:${line.product_id}:offer:${line.offer_id}`,
          family: "commerce",
          event_type: "order_line_completed",
          occurred_at: r.created_at,
          source_ref: "hapa://source/storefront-orders",
          source_identity: { order_id: r.id, order_number: r.order_number },
          truth_class: parse(r.truth, {}).class || "production_evidence",
          strategy: {
            id: "hapa://strategy/storefront-order-projection",
            version: "1.0.0",
          },
          dimensions: {
            channel: "storefront",
            product: line.product_id,
            offer: line.offer_id,
            truth_class: parse(r.truth, {}).class || "production_evidence",
          },
          measures: {
            quantity: Number(line.quantity || 1),
            revenue_minor:
              Number(
                line.current_unit_price_minor || line.unit_price_minor || 0,
              ) * Number(line.quantity || 1),
          },
          order_id: r.id,
          line_item_id: `${r.id}::${line.product_id}::${line.offer_id}`,
        });
    }
    for (const r of rows(
      "SELECT * FROM storefront_entitlements ORDER BY created_at,id",
    ))
      events.push({
        event_id: `entitlement:${r.id}`,
        dedupe_key: `entitlement:${r.id}`,
        family: "ownership",
        event_type: "entitlement_activated",
        occurred_at: r.created_at,
        source_ref: "hapa://source/storefront-entitlements",
        source_identity: { entitlement_id: r.id, order_id: r.order_id },
        truth_class: "production_evidence",
        dimensions: {
          channel: "owned",
          product: r.product_id,
          offer: r.offer_id,
          truth_class: "production_evidence",
        },
        measures: { quantity: 1 },
      });
    for (const r of rows(
      "SELECT * FROM card_data_health_signals ORDER BY created_at,id",
    ))
      events.push({
        event_id: r.id,
        dedupe_key: r.id,
        family: "provider_health",
        event_type: r.signal_type,
        occurred_at: r.created_at,
        source_ref: "hapa://source/card-provider-health",
        source_identity: { provider_id: r.provider_id },
        truth_class: "production_evidence",
        dimensions: {
          supplier: r.provider_id,
          truth_class: "production_evidence",
        },
        measures: {
          quantity: 1,
          severity: r.severity,
          ...parse(r.metrics, {}),
        },
      });
    for (const r of rows(
      "SELECT * FROM event_envelopes ORDER BY occurred_at,id",
    )) {
      const p = parse(r.payload, {});
      if (!p.card_analytics_family) continue;
      events.push({
        event_id: p.event_id || `envelope:${r.id}`,
        dedupe_key: r.idempotency_key,
        family: p.card_analytics_family,
        event_type: r.event_type,
        occurred_at: r.occurred_at,
        source_ref: `hapa://source/event-envelope/${r.producer}`,
        source_identity: {
          envelope_id: r.id,
          object_type: r.object_type,
          object_id: r.object_id,
        },
        truth_class: p.truth_class || "live_integration",
        strategy: p.strategy,
        dimensions: p.dimensions,
        measures: p.measures,
        sanitization_class: p.sanitization_class,
      });
    }
    return events;
  }
  buildQueryCache(input = {}) {
    const metricRef = String(input.metric_ref || ""),
      queryRef = String(input.query_ref || ""),
      scope = stable(input.scope || {});
    if (!metricRef || !queryRef)
      throw new Error("metric_ref_and_query_ref_required");
    const matching = this.receipts().filter(
        (r) =>
          r.metric_ref === metricRef &&
          Object.entries(scope).every(([k, v]) => r.dimension_refs[k] === v),
      ),
      factIds = matching.map((r) => r.fact_id).sort(),
      cellIds = matching.map((r) => r.cell_id).sort(),
      key = digest({ queryRef, metricRef, scope }),
      health = {
        facts: factIds.length,
        quarantined: this.quarantineRows().length,
        status: this.quarantineRows().length ? "attention" : "healthy",
      },
      lineage = {
        source_event_ids: matching.map((r) => r.event_id),
        source_refs: [
          ...new Set(matching.flatMap((r) => r.lineage.source_refs || [])),
        ],
        checkpoint_key: "card-multiverse-semantic-facts",
      },
      fingerprint = digest({ factIds, cellIds, health }),
      stamp = input.created_at || now();
    this.db
      .prepare(
        `INSERT INTO card_analytic_query_cache(cache_key,query_ref,metric_ref,scope_digest,fact_ids,cell_ids,result_fingerprint,data_health,source_lineage,created_at,updated_at)VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(cache_key) DO UPDATE SET fact_ids=excluded.fact_ids,cell_ids=excluded.cell_ids,result_fingerprint=excluded.result_fingerprint,data_health=excluded.data_health,source_lineage=excluded.source_lineage,updated_at=excluded.updated_at`,
      )
      .run(
        key,
        queryRef,
        metricRef,
        digest(scope),
        enc(factIds),
        enc(cellIds),
        fingerprint,
        enc(health),
        enc(lineage),
        stamp,
        stamp,
      );
    return this.cache(key);
  }
  cache(key) {
    const r = this.db
      .prepare("SELECT * FROM card_analytic_query_cache WHERE cache_key=?")
      .get(key);
    return r
      ? {
          ...r,
          fact_ids: dec(r.fact_ids, []),
          cell_ids: dec(r.cell_ids, []),
          data_health: dec(r.data_health, {}),
          source_lineage: dec(r.source_lineage, {}),
        }
      : null;
  }
  receipts() {
    return this.db
      .prepare(
        "SELECT * FROM card_analytic_projection_receipts ORDER BY occurred_at,event_id",
      )
      .all()
      .map(receiptRow);
  }
  quarantineRows() {
    return this.db
      .prepare(
        "SELECT * FROM card_analytic_projection_quarantine ORDER BY created_at,id",
      )
      .all()
      .map(quarantineRow);
  }
  runs() {
    return this.db
      .prepare(
        "SELECT * FROM card_analytic_backfill_runs ORDER BY created_at,id",
      )
      .all()
      .map((r) => ({
        ...r,
        reconciliation: dec(r.reconciliation, {}),
        external_writes: Number(r.external_writes),
      }));
  }
  reconcile() {
    const receipts = this.receipts(),
      facts = this.facts
        .facts()
        .filter((f) => String(f.fact_id).includes("/card-multiverse/")),
      factIds = new Set(facts.map((f) => f.fact_id)),
      missing = receipts.filter((r) => !factIds.has(r.fact_id));
    return {
      exact: receipts.length === facts.length && missing.length === 0,
      receipts: receipts.length,
      facts: facts.length,
      missing_fact_ids: missing.map((r) => r.fact_id),
      unique_event_ids: new Set(receipts.map((r) => r.event_id)).size,
      unique_dedupe_keys: new Set(receipts.map((r) => r.dedupe_key)).size,
      stable_cell_ids: new Set(receipts.map((r) => r.cell_id)).size,
      double_count_variance: receipts.length - facts.length,
    };
  }
}
export const createCardAnalyticsProjector = (store) =>
  new CardAnalyticsProjector(store);
