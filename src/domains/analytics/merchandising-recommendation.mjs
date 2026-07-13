const n = (v) => Number(v || 0),
  round = (v) => Number(n(v).toFixed(4)),
  decode = (v) => {
    if (v && typeof v === "object") return v;
    try {
      return JSON.parse(v || "{}");
    } catch {
      return {};
    }
  },
  unique = (v) => [...new Set(v.filter(Boolean))];
const bucket = (type) =>
  /impression|viewed|exposed/.test(type)
    ? "impression"
    : /clicked|shelf_action|relation_traversed/.test(type)
      ? "click"
      : /media_preview|media_completed|media_engagement/.test(type)
        ? "media_engagement"
        : /cart_add|cart_handoff/.test(type)
          ? "add_to_cart"
          : /order_completed|owned_payoff|converted|purchase/.test(type)
            ? "conversion"
            : "other";
export function buildMerchandisingRecommendationIntelligence(input = {}) {
  const events = (input.events || [])
    .map((row) => {
      const p = decode(row.payload);
      return {
        id: String(row.id),
        event_type: String(row.event_type),
        stage: bucket(String(row.event_type)),
        occurred_at: String(row.created_at || row.occurred_at || ""),
        placement_id: String(
          p.placement_id ||
            p.shelf_id ||
            p.module_id ||
            row.object_type ||
            "unplaced",
        ),
        collection_id: String(p.collection_id || p.shelf_id || "uncollected"),
        source_product_id: p.source_product_id || p.source_card_id || null,
        candidate_product_id:
          p.candidate_product_id || p.product_id || row.object_id || null,
        bundle_id: p.bundle_id || null,
        experiment_id: p.experiment_id || null,
        variant: p.variant || "unassigned",
        strategy_id: String(p.strategy_id || "unknown-strategy"),
        strategy_version: String(p.strategy_version || "unknown"),
        reason_id: p.reason_id || null,
        reason: p.reason || p.why || null,
        eligibility_state: String(p.eligibility_state || "unknown"),
        eligibility_truth: String(
          p.eligibility_truth || p.truth_class || "unknown",
        ),
        stock_available:
          p.stock_available == null ? null : n(p.stock_available),
        quantity: Math.max(1, n(p.quantity || 1)),
        revenue_minor: n(p.revenue_minor),
        attributable_value: n(p.attributable_value ?? p.revenue_minor),
        incremental_value:
          p.incremental_value == null ? null : n(p.incremental_value),
        incrementality_method: p.incrementality_method || null,
        holdout_id: p.holdout_id || null,
        truth_class: String(p.truth_class || "local_observation"),
        source_family: String(p.source_family || "unknown"),
      };
    })
    .filter((row) => row.id && row.occurred_at);
  const summarize = (rows) => {
    const count = (stage) =>
        rows
          .filter((r) => r.stage === stage)
          .reduce((s, r) => s + r.quantity, 0),
      impressions = count("impression"),
      clicks = count("click"),
      media = count("media_engagement"),
      adds = count("add_to_cart"),
      conversions = count("conversion"),
      bundleConversions = rows
        .filter((r) => r.stage === "conversion" && r.bundle_id)
        .reduce((s, r) => s + r.quantity, 0),
      incremental = rows.filter(
        (r) =>
          r.incremental_value != null &&
          r.experiment_id &&
          r.holdout_id &&
          r.incrementality_method,
      );
    return {
      impressions,
      clicks,
      media_engagement: media,
      add_to_cart: adds,
      conversions,
      click_through_rate: impressions ? round(clicks / impressions) : null,
      media_engagement_rate: impressions ? round(media / impressions) : null,
      add_to_cart_rate: impressions ? round(adds / impressions) : null,
      conversion_rate: impressions ? round(conversions / impressions) : null,
      attach_rate: conversions ? round(bundleConversions / conversions) : null,
      attributable_value_minor: round(
        rows
          .filter((r) => r.stage === "conversion")
          .reduce((s, r) => s + r.attributable_value, 0),
      ),
      incremental_outcome: {
        supported: incremental.length > 0,
        value_minor: incremental.length
          ? round(incremental.reduce((s, r) => s + n(r.incremental_value), 0))
          : null,
        evidence_event_ids: incremental.map((r) => r.id),
        boundary: incremental.length
          ? "explicit experiment + holdout evidence"
          : "unsupported; attributable outcomes are not incremental",
      },
    };
  };
  const groups = (field) =>
    unique(events.map((r) => r[field])).map((id) => {
      const rows = events.filter((r) => r[field] === id);
      return {
        id,
        metrics: summarize(rows),
        event_ids: rows.map((r) => r.id),
        truth_classes: unique(rows.map((r) => r.truth_class)),
        strategy_versions: unique(
          rows.map((r) => `${r.strategy_id}@${r.strategy_version}`),
        ),
      };
    });
  const pairKeys = unique(
      events
        .filter((r) => r.source_product_id && r.candidate_product_id)
        .map((r) => `${r.source_product_id}|${r.candidate_product_id}`),
    ),
    pairs = pairKeys.map((key) => {
      const [source_product_id, candidate_product_id] = key.split("|"),
        rows = events.filter(
          (r) =>
            r.source_product_id === source_product_id &&
            r.candidate_product_id === candidate_product_id,
        ),
        latest = [...rows].sort((a, b) =>
          b.occurred_at.localeCompare(a.occurred_at),
        )[0],
        blocked = rows.some(
          (r) => r.eligibility_state === "blocked" || r.stock_available === 0,
        );
      return {
        id: `pair:${key}`,
        source_product_id,
        candidate_product_id,
        metrics: summarize(rows),
        reason: {
          reason_id: latest.reason_id,
          statement: latest.reason,
          strategy_id: latest.strategy_id,
          strategy_version: latest.strategy_version,
          deterministic: Boolean(
            latest.reason_id &&
            latest.reason &&
            latest.strategy_id !== "unknown-strategy" &&
            latest.strategy_version !== "unknown",
          ),
        },
        eligibility: {
          state: blocked ? "blocked" : latest.eligibility_state,
          truth_class: latest.eligibility_truth,
          stock_available: latest.stock_available,
          gate: blocked
            ? latest.stock_available === 0
              ? "stock_unavailable"
              : "eligibility_blocked"
            : null,
        },
        event_ids: rows.map((r) => r.id),
      };
    });
  const variants = groups("variant")
      .filter((row) => row.id !== "unassigned")
      .map((row) => ({
        ...row,
        experiment_ids: unique(
          events
            .filter((e) => e.variant === row.id)
            .map((e) => e.experiment_id),
        ),
      })),
    blocked = pairs.filter((row) => row.eligibility.state === "blocked");
  const exceptions = [];
  for (const pair of pairs) {
    if (!pair.reason.deterministic)
      exceptions.push({
        code: "recommendation_reason_incomplete",
        pair_id: pair.id,
        severity: "warning",
      });
    if (pair.eligibility.state === "unknown")
      exceptions.push({
        code: "eligibility_truth_missing",
        pair_id: pair.id,
        severity: "warning",
      });
  }
  for (const row of events)
    if (
      row.incremental_value != null &&
      (!row.experiment_id || !row.holdout_id || !row.incrementality_method)
    )
      exceptions.push({
        code: "incremental_claim_unproven",
        event_id: row.id,
        severity: "blocking",
      });
  return Object.freeze({
    ok: exceptions.every((e) => e.severity !== "blocking"),
    contract_id: "hapa.analytics.merchandising-recommendation-intelligence.v1",
    context: {
      events: events.length,
      placements: unique(events.map((r) => r.placement_id)).length,
      collections: unique(events.map((r) => r.collection_id)).length,
      experiments: unique(events.map((r) => r.experiment_id)).length,
      truth_classes: unique(events.map((r) => r.truth_class)),
    },
    portfolio: summarize(events),
    placements: groups("placement_id"),
    collections: groups("collection_id"),
    variants,
    pairs,
    bundles: groups("bundle_id").filter((row) => row.id),
    stock_constraints: {
      blocked_pairs: blocked.map((r) => r.id),
      blocked_candidates: unique(blocked.map((r) => r.candidate_product_id)),
      count: blocked.length,
    },
    events,
    exceptions,
    attribution_boundary: {
      attributable_visible: true,
      incremental_requires: [
        "experiment_id",
        "variant",
        "holdout_id",
        "incrementality_method",
      ],
      causality_inferred: false,
    },
    representations: ["visual", "narrative", "table", "json", "explain"],
    states: [
      "loading",
      "empty",
      "partial",
      "stale",
      "offline",
      "error",
      "mixed_truth",
      "privacy",
    ],
    effects: {
      merchandising_mutated: false,
      experiments_mutated: false,
      stock_mutated: false,
      external_writes: 0,
    },
  });
}
