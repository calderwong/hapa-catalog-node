import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CARD_EXPERIENCE_ANALYTICS_CONTRACT_ID,
  CARD_ANALYTICS_IDENTITY_KEYS,
  validateCardAnalyticsRecord
} from '../src/domains/card-analytics/contracts.mjs';
import { ANALYTICS_CONTEXT_FIELDS } from '../src/domains/analytics/context.mjs';

const schema = JSON.parse(readFileSync(new URL('../docs/contracts/hapa.card-experience-analytics.v1.schema.json', import.meta.url)));
const fixture = JSON.parse(readFileSync(new URL('../docs/contracts/examples/hapa.card-experience-analytics.v1.example.json', import.meta.url)));
const documentation = readFileSync(new URL('../docs/HAPA_CARD_EXPERIENCE_ANALYTICS_CONTRACT.md', import.meta.url), 'utf8');

test('HCAT-691 is a closed draft 2020-12 contract with event and fact variants', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.card-experience-analytics.v1.schema.json');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.properties.record_kind.enum, ['experience_event', 'analytics_fact']);
  assert.equal(schema.allOf.length, 2);
});

test('event and fact examples carry the complete governed envelope', () => {
  assert.equal(fixture.contract_id, CARD_EXPERIENCE_ANALYTICS_CONTRACT_ID);
  assert.deepEqual(fixture.records.map(record => record.record_kind), ['experience_event', 'analytics_fact']);
  for (const record of fixture.records) {
    assert.deepEqual(validateCardAnalyticsRecord(record), { ok: true, errors: [] });
    assert.deepEqual(Object.keys(record.analytics_context.context), ANALYTICS_CONTEXT_FIELDS);
    assert.equal(record.analytics_context.contract_id, 'hapa.analytics-context.v1');
    assert.equal(record.analytics_object.contract_id, 'hapa.analytics-object-model.v1');
    assert.deepEqual(Object.keys(record.identity), CARD_ANALYTICS_IDENTITY_KEYS);
    assert.equal(record.idempotency.replay_safe, true);
    assert.equal(record.idempotency.collision_policy, 'quarantine_conflict_never_sum');
    assert.equal(record.privacy.unauthorized_values_materialized, false);
    assert.equal(record.lineage.strategy_id, record.strategy.id);
    assert.equal(record.lineage.strategy_version, record.strategy.version);
  }
});

test('stable IDs, retry, dedupe, grain, and upstream lineage prevent double counting', () => {
  const [event, fact] = fixture.records;
  assert.equal(event.record_id, event.payload.event_id);
  assert.equal(event.idempotency.idempotency_key, event.payload.event_id);
  assert.deepEqual(event.grain.uniqueness_dimensions, ['event_id']);
  assert.ok(fact.lineage.upstream_event_ids.includes(event.payload.event_id));
  assert.ok(fact.grain.uniqueness_dimensions.includes('metric_ref'));
  assert.ok(fact.grain.uniqueness_dimensions.includes('window_start'));
  assert.equal(fact.payload.query_ref, fact.analytics_object.object_id);
  for (const record of fixture.records) {
    assert.ok(Number.isInteger(record.delivery.attempt_count));
    assert.ok(record.delivery.max_attempts >= 1);
    assert.match(record.idempotency.dedupe_key, /^sha256:/);
  }
});

test('Card, source, form, lineage, shelf, query, compare, Deck, Equip, commerce, and ownership keys are never implicit', () => {
  const identity = fixture.records[0].identity;
  for (const key of ['card_id','source_id','source_family','form_id','form_type','lineage_id','shelf_id','query_id','compare_id','deck_id','equip_id','commerce','ownership']) assert.ok(Object.hasOwn(identity, key), key);
  for (const key of ['product_id','sku','offer_id','cart_id','order_id','line_item_id','entitlement_id']) assert.ok(Object.hasOwn(identity.commerce, key), key);
  for (const key of ['owner_actor_id','rights_owner_party_id','brand_party_id','manufacturer_party_id','distributor_party_id','seller_party_id','customer_id']) assert.ok(Object.hasOwn(identity.ownership, key), key);
});

test('privacy suppression, strategy drift, parallel context, and unstable event identity fail validation', () => {
  const suppressed = structuredClone(fixture.records[1]);
  suppressed.privacy.suppressed = true;
  suppressed.privacy.suppression_reason = 'minimum cohort';
  assert.match(validateCardAnalyticsRecord(suppressed).errors.join(' '), /suppressed truth completeness|suppressed value_kind/);

  const drift = structuredClone(fixture.records[1]);
  drift.lineage.strategy_version = '2.0.0';
  assert.match(validateCardAnalyticsRecord(drift).errors.join(' '), /lineage strategy must match/);

  const parallel = structuredClone(fixture.records[0]);
  parallel.analytics_context.contract_id = 'ui.storefront-context.v1';
  assert.match(validateCardAnalyticsRecord(parallel).errors.join(' '), /must reuse hapa.analytics-context.v1/);

  const unstable = structuredClone(fixture.records[0]);
  unstable.record_id = 'event-42';
  assert.match(validateCardAnalyticsRecord(unstable).errors.join(' '), /record_id must use/);
});

test('the contract explicitly forbids UI-only calculations and parallel analytics infrastructure', () => {
  assert.match(documentation, /UI-only calculations are forbidden/);
  assert.match(documentation, /parallel metric, query, cache, or governance system is forbidden/);
  assert.match(documentation, /hapa\.analytics-context\.v1/);
  assert.match(documentation, /hapa\.analytics-object-model\.v1/);
});
