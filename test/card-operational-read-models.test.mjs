import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { createCardOperationalReadModels } from '../src/domains/card-operational-read-models.mjs';

const events = [
  { global_sequence: 1, event_id: 'event:1', domain: 'source', aggregate_id: 'card:red', provider_cursor: 'cursor:1', provider_fingerprint: 'avatar:v2', truth_status: 'source_backed', occurred_at: '2026-07-10T00:00:00.000Z', payload: { state_after: { id: 'card:red', title: 'Red Reaper', card_type: 'avatar', universe: 'Avatar Builder' } } },
  { global_sequence: 2, event_id: 'event:2', domain: 'relationship', aggregate_id: 'card:red', provider_cursor: 'cursor:2', provider_fingerprint: 'graph:v1', truth_status: 'source_backed', occurred_at: '2026-07-10T00:01:00.000Z', payload: { state_after: { id: 'card:red', relationships: [{ id: 'edge:parent', type: 'forged_from', target_id: 'card:root', truth_class: 'source_backed' }, { id: 'edge:similar', type: 'similarity', target_id: 'card:blue', truth_class: 'recommendation_only' }] } } },
  { global_sequence: 3, event_id: 'event:3', domain: 'composition', aggregate_id: 'card:red', provider_cursor: 'cursor:3', provider_fingerprint: 'composition:v1', truth_status: 'derived', occurred_at: '2026-07-10T00:02:00.000Z', payload: { state_after: { id: 'card:red', compatibility: [{ slot_id: 'avatar:lead', state: 'accepted' }], deck: { id: 'deck:red', slots: ['card:red'] } } } },
  { global_sequence: 4, event_id: 'event:4', domain: 'merchandising', aggregate_id: 'card:red', provider_cursor: 'cursor:4', provider_fingerprint: 'merch:v1', truth_status: 'source_backed', occurred_at: '2026-07-10T00:03:00.000Z', payload: { state_after: { id: 'card:red', featured: true, offers: [{ id: 'offer:red', amount: 12 }] } } },
  { global_sequence: 5, event_id: 'event:5', domain: 'ownership', aggregate_id: 'card:red', provider_cursor: 'cursor:5', provider_fingerprint: 'ownership:v1', truth_status: 'source_backed', occurred_at: '2026-07-10T00:04:00.000Z', payload: { state_after: { id: 'card:red', owned: true, entitlements: [{ id: 'ent:red' }] } } }
];
const setup = () => { const store = new CatalogStore(join(mkdtempSync(join(tmpdir(), 'hcat-read-models-')), 'catalog.sqlite')); return { store, models: createCardOperationalReadModels(store) }; };

test('replay builds distinct operational models and reconciles every expected ID and count', () => {
  const { store, models } = setup();
  try {
    const result = models.rebuild([...events].reverse().flatMap(event => [event, event]), { provider_version: 'providers:7', index_version: 'indexes:3', strategy_version: 'strategy:2', rebuilt_at: '2026-07-10T00:05:00.000Z' });
    assert.equal(result.ok, true);
    assert.equal(result.variance_count, 0);
    assert.equal(result.projections.length, 8);
    assert.ok(result.reconciliation.every(row => row.variance === 0));
    assert.equal(models.get('browse').record_count, 1);
    assert.equal(models.get('owned').records['card:red'].owned, true);
    assert.equal(models.get('lineage').records['card:red'].edges.length, 1);
    assert.equal(models.get('lineage').records['card:red'].edges[0].type, 'forged_from');
    assert.equal(models.get('similarity').records['card:red'].recommendations[0].type, 'similarity');
    assert.equal(models.get('browse').provider_version, 'providers:7');
    assert.equal(models.get('browse').watermark, 5);
    assert.equal(models.get('browse').freshness_state, 'fresh');
    assert.equal(result.external_writes, 0);
  } finally { store.close(); }
});

test('event invalidation records cache keys and keeps lineage and similarity on separate lanes', () => {
  const { store, models } = setup();
  try {
    models.rebuild(events);
    const graph = models.dependencyGraph();
    assert.equal(graph.find(row => row.projection_name === 'lineage').lane, 'typed_lineage');
    assert.equal(graph.find(row => row.projection_name === 'similarity').lane, 'recommendation');
    assert.ok(models.invalidations().some(row => row.cache_key === 'lineage:card:red'));
    assert.ok(models.invalidations().some(row => row.cache_key === 'similarity:card:red'));
    assert.ok(models.invalidations().every(row => row.provider_version && row.index_version && row.strategy_version));
  } finally { store.close(); }
});

test('failed rebuild exposes degradation and recovers last-known-good without replacing records', () => {
  const { store, models } = setup();
  try {
    const good = models.rebuild(events);
    const prior = structuredClone(models.get('dossier').records);
    const failed = models.rebuild([...events, { ...events[0], global_sequence: 6, event_id: 'event:6' }], { inject_failure: 'index_unavailable' });
    assert.equal(failed.ok, false);
    assert.equal(failed.recovery, 'last_known_good');
    assert.equal(models.get('dossier').freshness_state, 'degraded');
    assert.equal(models.get('dossier').last_error_code, 'index_unavailable');
    assert.deepEqual(models.get('dossier').records, prior);
    const recovered = models.rebuild(events);
    assert.equal(recovered.ok, true);
    assert.equal(models.get('dossier').freshness_state, 'fresh');
    assert.equal(models.get('dossier').last_error_code, null);
    assert.equal(good.watermark, recovered.watermark);
  } finally { store.close(); }
});
