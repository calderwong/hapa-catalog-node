import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  DeterministicIngestionStore,
  IngestionContractError,
  ProviderIngestionEngine
} from '../src/domains/provider-ingestion/index.mjs';

const fixture = JSON.parse(await readFile(new URL('../data/fixtures/provider-ingestion/provider-alpha-seed.json', import.meta.url)));

function batch(overrides = {}) {
  return {
    ...structuredClone(fixture),
    ...overrides,
    provider: { ...fixture.provider, ...(overrides.provider || {}) },
    cursor: { ...fixture.cursor, ...(overrides.cursor || {}) },
    freshness: { ...fixture.freshness, ...(overrides.freshness || {}) },
    operations: overrides.operations === undefined ? structuredClone(fixture.operations) : overrides.operations
  };
}

test('commits all six entity families with complete provenance and atomic outcomes', () => {
  const engine = new ProviderIngestionEngine();
  const receipt = engine.ingest(batch());
  assert.equal(receipt.status, 'committed');
  assert.equal(receipt.provider.fingerprint, fixture.provider.fingerprint);
  assert.equal(receipt.provider.adapter_version, fixture.provider.adapter_version);
  assert.deepEqual(receipt.cursor, fixture.cursor);
  assert.equal(receipt.idempotency_key, fixture.idempotency_key);
  assert.deepEqual(receipt.freshness, fixture.freshness);
  assert.equal(receipt.outcomes.create.length, 6);
  assert.deepEqual(receipt.outcomes.change, []);
  assert.deepEqual(receipt.outcomes.disappearance, []);
  assert.deepEqual(receipt.outcomes.tombstone, []);
  assert.equal(receipt.external_writes, 0);
  assert.equal(engine.store.snapshot().entities.length, 6);
});

test('identical replay returns the original receipt and never duplicates any entity family', () => {
  const engine = new ProviderIngestionEngine();
  const original = engine.ingest(batch());
  const before = engine.store.snapshot();
  const replay = engine.ingest(batch());
  assert.equal(replay.receipt_id, original.receipt_id);
  assert.equal(replay.replayed, true);
  assert.deepEqual(engine.store.snapshot(), before);
  assert.equal(before.entities.length, 6);
});

test('idempotency key collision with different content is rejected without mutation', () => {
  const engine = new ProviderIngestionEngine();
  engine.ingest(batch());
  const before = engine.store.snapshot();
  const collision = batch({ operations: fixture.operations.map((item, index) => index ? item : { ...item, payload: { name: 'Different' } }) });
  assert.throws(() => engine.ingest(collision), error => error instanceof IngestionContractError && error.code === 'idempotency_conflict');
  assert.deepEqual(engine.store.snapshot(), before);
});

test('stale and out-of-order inputs are durable no-ops across every entity family', () => {
  const engine = new ProviderIngestionEngine();
  engine.ingest(batch());
  const entityTruth = engine.store.snapshot().entities;
  const destructive = fixture.operations.map(item => ({ action: 'tombstone', kind: item.kind, id: item.id }));
  const stale = engine.ingest(batch({
    cursor: { sequence: 9, value: 'alpha:page:9' },
    idempotency_key: 'alpha-stale-v1',
    freshness: { observed_at: '2026-07-10T19:00:00.000Z', status: 'online', complete_snapshot: true },
    operations: destructive
  }));
  assert.equal(stale.status, 'ignored');
  assert.equal(stale.reason, 'stale_or_out_of_order_cursor');
  assert.deepEqual(engine.store.snapshot().entities, entityTruth);

  const oldObservation = engine.ingest(batch({
    cursor: { sequence: 11, value: 'alpha:page:11' },
    idempotency_key: 'alpha-old-observation-v1',
    freshness: { observed_at: '2026-07-10T17:00:00.000Z', status: 'online', complete_snapshot: true },
    operations: destructive
  }));
  assert.equal(oldObservation.reason, 'stale_observation');
  assert.deepEqual(engine.store.snapshot().entities, entityTruth);
});

test('offline inputs cannot change objects or advance the provider cursor', () => {
  const engine = new ProviderIngestionEngine();
  engine.ingest(batch());
  const before = engine.store.snapshot();
  const offline = engine.ingest(batch({
    cursor: { sequence: 99, value: 'alpha:offline:99' },
    idempotency_key: 'alpha-offline-v1',
    freshness: { observed_at: '2026-07-11T00:00:00.000Z', status: 'offline', complete_snapshot: true },
    operations: fixture.operations.map(item => ({ action: 'tombstone', kind: item.kind, id: item.id }))
  }));
  assert.equal(offline.reason, 'offline');
  const after = engine.store.snapshot();
  assert.deepEqual(after.entities, before.entities);
  assert.deepEqual(after.providers, before.providers);
});

test('one provider disappearance cannot remove another provider active object', () => {
  const engine = new ProviderIngestionEngine();
  engine.ingest(batch());
  engine.ingest(batch({
    provider: { id: 'provider-beta', fingerprint: 'sha256:provider-beta-fixture', adapter_version: 'beta-adapter@3.0.0' },
    cursor: { sequence: 1, value: 'beta:page:1' },
    idempotency_key: 'beta-seed-v1',
    freshness: { observed_at: '2026-07-10T18:30:00.000Z', status: 'online', complete_snapshot: true },
    operations: [{ action: 'create', kind: 'product', id: 'CARD-001', payload: { name: 'Beta Card Truth' } }]
  }));
  engine.ingest(batch({
    cursor: { sequence: 11, value: 'alpha:page:11' },
    idempotency_key: 'alpha-disappearance-v1',
    freshness: { observed_at: '2026-07-10T19:00:00.000Z', status: 'online', complete_snapshot: true },
    operations: [{ action: 'disappearance', kind: 'product', id: 'CARD-001' }]
  }));
  const product = engine.store.entities.get('product:CARD-001');
  assert.equal(product.presence, 'active');
  assert.equal(product.selected_provider_id, 'provider-beta');
  assert.equal(product.provider_states['provider-alpha'].status, 'missing');
  assert.equal(product.provider_states['provider-beta'].status, 'active');
});

test('fresh complete batches record change, disappearance, and tombstone as logical atomic outcomes', () => {
  const engine = new ProviderIngestionEngine();
  engine.ingest(batch());
  const receipt = engine.ingest(batch({
    cursor: { sequence: 11, value: 'alpha:page:11' },
    idempotency_key: 'alpha-delta-v1',
    freshness: { observed_at: '2026-07-10T19:00:00.000Z', status: 'online', complete_snapshot: true },
    operations: [
      { action: 'change', kind: 'product', id: 'CARD-001', payload: { name: 'Neonblade Agent Card v2' } },
      { action: 'disappearance', kind: 'edge', id: 'CARD-001:COLLECTION-A' },
      { action: 'tombstone', kind: 'offer', id: 'OFFER-001' },
      { action: 'change', kind: 'inventory', id: 'OFFER-001:WEST', payload: { available: 6 } }
    ]
  }));
  assert.deepEqual(receipt.outcomes.change, ['product:CARD-001', 'inventory:OFFER-001:WEST']);
  assert.deepEqual(receipt.outcomes.disappearance, ['edge:CARD-001:COLLECTION-A']);
  assert.deepEqual(receipt.outcomes.tombstone, ['offer:OFFER-001']);
  assert.equal(engine.store.entities.size, 6);
  assert.equal(engine.store.entities.get('edge:CARD-001:COLLECTION-A').presence, 'missing');
  assert.equal(engine.store.entities.get('offer:OFFER-001').presence, 'tombstoned');
  assert.equal(engine.store.entities.get('offer:OFFER-001').payload.price, 120);
});

test('injected failure rolls back entities, provider cursor, receipt, and batch log', () => {
  const store = new DeterministicIngestionStore();
  const engine = new ProviderIngestionEngine({ store });
  const before = store.snapshot();
  assert.throws(() => engine.ingest(batch(), { fault_after_operations: 3 }), /Injected ingestion fault/);
  assert.deepEqual(store.snapshot(), before);
});

test('unsafe removal and provider fingerprint changes fail closed', () => {
  const engine = new ProviderIngestionEngine();
  assert.throws(() => engine.ingest(batch({
    freshness: { complete_snapshot: false },
    operations: [{ action: 'tombstone', kind: 'product', id: 'CARD-001' }]
  })), error => error instanceof IngestionContractError && error.code === 'unsafe_removal');

  engine.ingest(batch());
  const before = engine.store.snapshot();
  assert.throws(() => engine.ingest(batch({
    provider: { fingerprint: 'sha256:impersonator' },
    cursor: { sequence: 11, value: 'alpha:page:11' },
    idempotency_key: 'alpha-impersonator-v1',
    freshness: { observed_at: '2026-07-10T19:00:00.000Z' },
    operations: []
  })), error => error instanceof IngestionContractError && error.code === 'provider_fingerprint_mismatch');
  assert.deepEqual(engine.store.snapshot(), before);
});
