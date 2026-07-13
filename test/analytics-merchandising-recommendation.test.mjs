import assert from "node:assert/strict";
import test from "node:test";
import { buildMerchandisingRecommendationIntelligence } from "../src/domains/analytics/merchandising-recommendation.mjs";
const row = (id, event_type, over = {}) => ({
  id,
  event_type,
  object_type: "placement:hero",
  object_id: "candidate:blade",
  created_at: `2026-07-11T12:${String(id).padStart(2, "0")}:00Z`,
  payload: {
    placement_id: "placement:hero",
    collection_id: "collection:featured",
    source_product_id: "source:avatar",
    candidate_product_id: "candidate:blade",
    experiment_id: "experiment:hero",
    variant: "A",
    strategy_id: "recommendation:affinity",
    strategy_version: "2.1.0",
    reason_id: "reason:shared-source",
    reason: "Shares Avatar source family and compatible equip role.",
    eligibility_state: "eligible",
    eligibility_truth: "production_evidence",
    stock_available: 8,
    truth_class: "production_evidence",
    source_family: "hapa_avatar_builder",
    quantity: 1,
    ...over,
  },
});
test("merchandising intelligence reconciles placement, collection, variant, pair, bundle, stock, reason, and experiment outcomes", () => {
  const events = [
      row(1, "recommendation_impression"),
      row(2, "recommendation_clicked"),
      row(3, "media_completed"),
      row(4, "cart_add"),
      row(5, "order_completed", {
        revenue_minor: 2500,
        attributable_value: 2500,
        incremental_value: 600,
        incrementality_method: "randomized_holdout",
        holdout_id: "holdout:hero",
        bundle_id: "bundle:starter",
      }),
      row(6, "recommendation_impression", {
        candidate_product_id: "candidate:tarot",
        reason_id: "reason:cross-form",
        reason: "Complements the selected Avatar with a Tarot narrative card.",
        eligibility_state: "blocked",
        stock_available: 0,
        variant: "B",
      }),
    ],
    result = buildMerchandisingRecommendationIntelligence({ events });
  assert.equal(result.ok, true);
  assert.deepEqual(result.portfolio, {
    impressions: 2,
    clicks: 1,
    media_engagement: 1,
    add_to_cart: 1,
    conversions: 1,
    click_through_rate: 0.5,
    media_engagement_rate: 0.5,
    add_to_cart_rate: 0.5,
    conversion_rate: 0.5,
    attach_rate: 1,
    attributable_value_minor: 2500,
    incremental_outcome: {
      supported: true,
      value_minor: 600,
      evidence_event_ids: ["5"],
      boundary: "explicit experiment + holdout evidence",
    },
  });
  assert.equal(result.placements.length, 1);
  assert.equal(result.collections.length, 1);
  assert.equal(result.variants.length, 2);
  assert.equal(result.pairs.length, 2);
  assert.equal(
    result.pairs.every((pair) => pair.reason.deterministic),
    true,
  );
  assert.equal(result.stock_constraints.count, 1);
  assert.deepEqual(result.stock_constraints.blocked_candidates, [
    "candidate:tarot",
  ]);
  assert.equal(result.attribution_boundary.causality_inferred, false);
  assert.equal(result.effects.external_writes, 0);
});
test("unproven incremental claims fail closed without hiding attributable outcomes", () => {
  const result = buildMerchandisingRecommendationIntelligence({
    events: [
      row(1, "order_completed", {
        revenue_minor: 1200,
        attributable_value: 1200,
        incremental_value: 500,
        holdout_id: null,
        incrementality_method: null,
      }),
    ],
  });
  assert.equal(result.ok, false);
  assert.equal(result.portfolio.attributable_value_minor, 1200);
  assert.equal(result.portfolio.incremental_outcome.supported, false);
  assert.equal(result.portfolio.incremental_outcome.value_minor, null);
  assert.equal(result.exceptions[0].code, "incremental_claim_unproven");
});
