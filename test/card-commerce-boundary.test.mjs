import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  COMMERCE_SNAPSHOT_STAGES,
  applyCommerceBoundaryCommand,
  createEmptyCommerceBoundaryState,
  stableCommerceBytes
} from '../src/domains/card-commerce-boundary.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/card-commerce-boundary-cases.json', 'utf8'));

function commercialize(state = createEmptyCommerceBoundaryState(), overrides = {}) {
  const base = fixture.eligible_commercialization;
  const command = {
    ...structuredClone(base),
    ...overrides,
    native_card: { ...base.native_card, ...(overrides.native_card || {}) },
    catalog_projection: { ...base.catalog_projection, ...(overrides.catalog_projection || {}) },
    truth_axes: overrides.truth_axes || structuredClone(base.truth_axes),
    eligibility_policy: overrides.eligibility_policy || structuredClone(base.eligibility_policy)
  };
  return { command, ...applyCommerceBoundaryCommand(state, command) };
}

test('policy-gated mapping keeps native identity, projection, product, SKU, offer, and stock distinct', () => {
  const { result } = commercialize();
  assert.equal(result.native_card_record.record_kind, 'native_card_identity');
  assert.equal(result.catalog_projection_record.record_kind, 'catalog_projection');
  assert.equal(result.product_record.record_kind, 'commerce_product');
  assert.equal(result.sku_record.record_kind, 'commerce_sku');
  assert.equal(result.offer_record.record_kind, 'commerce_offer');
  assert.equal(result.stock_record.record_kind, 'commerce_stock');
  const ids = [result.native_card_record.native_identity_id, result.catalog_projection_record.projection_id, result.product_record.product_id, result.sku_record.sku_id, result.offer_record.offer_id, result.stock_record.stock_id];
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(result.eligibility_policy.policy_version, '2.4.1');
  assert.equal(result.eligibility_policy.decision, 'eligible');
  assert.equal(result.external_writes, 0);
});

test('discovery, compatibility, and ownership cannot create commerce when sellability is ineligible', () => {
  const base = fixture.eligible_commercialization;
  const command = {
    ...structuredClone(base),
    idempotency_key: 'commercialize:rejected:ineligible',
    truth_axes: structuredClone(fixture.discoverable_but_ineligible.truth_axes),
    eligibility_policy: structuredClone(fixture.discoverable_but_ineligible.eligibility_policy)
  };
  const state = createEmptyCommerceBoundaryState();
  assert.equal(command.truth_axes.discovery.state, 'discoverable');
  assert.equal(command.truth_axes.compatibility.state, 'compatible');
  assert.equal(command.truth_axes.ownership.state, 'owned');
  assert.throws(() => applyCommerceBoundaryCommand(state, command), /commerce_creation_rejected_by_eligibility_policy/);
  assert.deepEqual(state, createEmptyCommerceBoundaryState());
});

test('missing, unknown, or unversioned policy decisions fail before commerce creation', () => {
  const base = fixture.eligible_commercialization;
  const noPolicy = { ...structuredClone(base), idempotency_key: 'reject:no-policy', eligibility_policy: undefined };
  assert.throws(() => applyCommerceBoundaryCommand(createEmptyCommerceBoundaryState(), noPolicy), /eligibility_policy\.decision/);
  const unknown = structuredClone(base);
  unknown.idempotency_key = 'reject:unknown';
  unknown.truth_axes.sellability.state = 'unknown';
  unknown.eligibility_policy.decision = 'unknown';
  assert.throws(() => applyCommerceBoundaryCommand(createEmptyCommerceBoundaryState(), unknown), /commerce_creation_rejected_by_eligibility_policy/);
  const unversioned = structuredClone(base);
  unversioned.idempotency_key = 'reject:unversioned';
  unversioned.eligibility_policy.policy_version = '';
  assert.throws(() => applyCommerceBoundaryCommand(createEmptyCommerceBoundaryState(), unversioned), /policy_version must be a non-empty string/);
});

test('identical command replay is deterministic and cannot duplicate commerce records', () => {
  const first = commercialize();
  const before = stableCommerceBytes(first.state);
  const replay = applyCommerceBoundaryCommand(first.state, first.command);
  assert.equal(replay.replayed, true);
  assert.deepEqual(replay.result, first.result);
  assert.equal(stableCommerceBytes(replay.state), before);
  assert.equal(replay.state.mappings.length, 1);
  const conflict = { ...first.command, available: 99 };
  assert.throws(() => applyCommerceBoundaryCommand(first.state, conflict), /idempotency_key_conflict/);
});

test('cart, order, receipt, and entitlement are distinct immutable snapshots', () => {
  let { state, result: mapping } = commercialize();
  const snapshots = [];
  for (const [index, stage] of COMMERCE_SNAPSHOT_STAGES.entries()) {
    const applied = applyCommerceBoundaryCommand(state, {
      type: 'capture_snapshot', idempotency_key: `capture:${stage}:signal-lantern:v1`, stage,
      mapping_id: mapping.mapping_id, snapshot_key: `buyer-7:${stage}:44`, quantity: 2,
      captured_at: `2026-07-10T18:0${index}:00.000Z`
    });
    state = applied.state;
    snapshots.push(applied.result);
  }
  assert.equal(new Set(snapshots.map(item => item.snapshot_id)).size, 4);
  assert.deepEqual(snapshots.map(item => item.record_kind), ['cart_snapshot', 'order_snapshot', 'receipt_snapshot', 'entitlement_snapshot']);
  assert.ok(snapshots.every(item => item.immutable && item.payload_checksum.length === 64));
  assert.equal(snapshots.at(-1).entitlement_record.record_kind, 'commerce_entitlement');
  assert.equal(snapshots.at(-1).entitlement_record.policy_decision_id, mapping.eligibility_policy.decision_id);
  assert.notEqual(snapshots.at(-1).entitlement_record.entitlement_id, mapping.product_record.product_id);
  const semanticReplay = applyCommerceBoundaryCommand(state, {
    type: 'capture_snapshot', idempotency_key: 'capture:entitlement:alternate-command-key', stage: 'entitlement',
    mapping_id: mapping.mapping_id, snapshot_key: 'buyer-7:entitlement:44', quantity: 2,
    captured_at: '2026-07-10T18:03:00.000Z'
  });
  assert.deepEqual(semanticReplay.result, snapshots.at(-1));
  assert.equal(semanticReplay.state.snapshots.length, 4);
  assert.throws(() => applyCommerceBoundaryCommand(state, {
    type: 'capture_snapshot', idempotency_key: 'capture:entitlement:conflict', stage: 'entitlement',
    mapping_id: mapping.mapping_id, snapshot_key: 'buyer-7:entitlement:44', quantity: 3,
    captured_at: '2026-07-10T18:03:00.000Z'
  }), /historical_snapshot_key_conflict/);
});

test('historical bytes survive source, identity, edition, and live offer mutations', () => {
  const first = commercialize();
  const capture = applyCommerceBoundaryCommand(first.state, {
    type: 'capture_snapshot', idempotency_key: 'capture:receipt:immutability:v1', stage: 'receipt',
    mapping_id: first.result.mapping_id, snapshot_key: 'receipt:buyer-7:44', quantity: 1,
    captured_at: '2026-07-10T18:00:00.000Z'
  });
  const originalBytes = stableCommerceBytes(capture.result);

  first.command.native_card.source_version = 'mutated-source@999';
  first.command.catalog_projection.identity_id = 'mutated-identity';
  first.command.catalog_projection.edition_id = 'mutated-edition';
  assert.equal(stableCommerceBytes(capture.state.snapshots[0]), originalBytes);

  const revised = applyCommerceBoundaryCommand(capture.state, {
    type: 'revise_offer', idempotency_key: 'revise:offer:signal-lantern:v2', mapping_id: first.result.mapping_id,
    revision_id: 'offer-revision:2', revised_at: '2026-07-10T19:00:00.000Z',
    price: { amount: 140, currency: 'USD' }, status: 'paused'
  });
  assert.equal(revised.result.offer_version, 2);
  assert.equal(revised.result.price.amount, 140);
  assert.equal(stableCommerceBytes(revised.state.snapshots[0]), originalBytes);
});

test('a later offer preserves product, SKU, and existing offer IDs', () => {
  const first = commercialize();
  const oldIds = {
    product_id: first.result.product_record.product_id,
    sku_id: first.result.sku_record.sku_id,
    offer_id: first.result.offer_record.offer_id
  };
  const second = commercialize(first.state, {
    idempotency_key: 'commercialize:signal-lantern:standard:east:v1',
    offer_key: 'seller-east-card-shop-usd',
    stock_key: 'east-media-entitlement-pool'
  });
  assert.equal(second.result.product_record.product_id, oldIds.product_id);
  assert.equal(second.result.sku_record.sku_id, oldIds.sku_id);
  assert.notEqual(second.result.offer_record.offer_id, oldIds.offer_id);
  assert.deepEqual(second.state.mappings.find(item => item.offer_record.offer_id === oldIds.offer_id).offer_record.offer_id, oldIds.offer_id);
});

test('provider command inputs stay read-only and all transitions report zero external writes', () => {
  const input = structuredClone(fixture.eligible_commercialization);
  const before = structuredClone(input);
  const applied = applyCommerceBoundaryCommand(createEmptyCommerceBoundaryState(), input);
  applied.result.native_card_record.source_id = 'attempted-mutation';
  assert.deepEqual(input, before);
  assert.equal(applied.state.external_writes, 0);
  assert.equal(applied.external_writes, 0);
  assert.equal(applied.state.mappings[0].native_card_record.source_id, 'signal-lantern');
});

test('contract schema and fixture are valid isolated artifacts', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.card-commerce-boundary.v1.schema.json', 'utf8'));
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.native_card_record.$ref, '#/$defs/nativeCard');
  assert.equal(schema.$defs.policy.properties.decision.const, 'eligible');
  assert.ok(fixture.eligible_commercialization.eligibility_policy.policy_version);
});
