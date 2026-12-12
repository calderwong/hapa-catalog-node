import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DEFAULT_SCENE_WORLD_STORE_PATH, readSceneWorldGraph } from '../src/domains/hapa-scene-world-graph-adapter.mjs';

const contract = JSON.parse(readFileSync(new URL('../data/fixtures/hapa_scene_world_graph_contract.json', import.meta.url), 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');

function keysDeep(value, result = new Set()) {
  if (Array.isArray(value)) for (const item of value) keysDeep(item, result);
  else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) { result.add(key); keysDeep(item, result); }
  return result;
}

test('Scene/World adapter reconciles the verified source without mutating it', () => {
  const before = readFileSync(DEFAULT_SCENE_WORLD_STORE_PATH);
  const beforeHash = hash(before);
  const graph = readSceneWorldGraph();
  const afterHash = hash(readFileSync(DEFAULT_SCENE_WORLD_STORE_PATH));

  assert.equal(afterHash, beforeHash);
  assert.deepEqual(graph.summary.nodes_by_type, { place: 75, scene: 249, episode: 119, volume: 6, timeline: 3 });
  assert.equal(graph.summary.nodes, 452);
  assert.equal(graph.summary.media.assets, 5_179);
  assert.deepEqual(graph.summary.media.assets_by_type, { image: 3_408, video: 1_771 });
  assert.equal(graph.summary.media.slots, 8_665);
  assert.equal(graph.summary.media.filled_slots, 5_179);
  assert.equal(graph.summary.media.open_slots, 3_486);
  assert.equal(graph.summary.media.broken_slots, 0);
  assert.equal(graph.summary.media.required_slots, 3_735);
  assert.equal(graph.summary.unresolved_internal_edges, 0);
  assert.equal(graph.source.source_mutated, false);
});

test('all graph relationships are typed, source-backed, and media slots are complete', () => {
  const graph = readSceneWorldGraph();
  const observedTypes = new Set(graph.edges.map(edge => edge.edge_type));
  for (const type of contract.edge_types) assert.ok(observedTypes.has(type), `missing typed edge ${type}`);
  for (const edge of graph.edges) {
    assert.match(edge.edge_id, /^scene-world-edge:/);
    assert.equal(edge.provenance.truth_status, 'source_backed');
    assert.equal(edge.provenance.source_contract, 'hapa.scene-graph.v1');
    assert.equal(edge.provenance.source_mutated, false);
  }
  assert.equal(new Set(graph.media_slots.map(slot => slot.slot_node_id)).size, 8_665);
  assert.equal(new Set(graph.assets.map(asset => asset.asset_node_id)).size, 5_179);
  const assets = new Set(graph.assets.map(asset => asset.asset_node_id));
  for (const slot of graph.media_slots.filter(slot => slot.assignment_status === 'filled')) assert.ok(assets.has(slot.assigned_asset_node_id));
});

test('five repeated Place Card IDs stay as explicit conflicts, never products or silent merges', () => {
  const graph = readSceneWorldGraph();
  assert.equal(graph.place_card_claims.length, 75);
  assert.equal(graph.place_card_projections.length, 70);
  assert.equal(graph.identity_conflicts.length, 5);
  assert.deepEqual(graph.identity_conflicts.map(conflict => conflict.claim_count), [2, 2, 2, 2, 2]);
  assert.ok(graph.identity_conflicts.every(conflict => conflict.merge_performed === false && conflict.product_created === false));
  assert.deepEqual(graph.summary.identity, {
    place_card_claims: 75,
    place_card_projections: 70,
    duplicate_place_card_id_groups: 5,
    duplicate_place_card_records: 10,
    silent_merges: 0,
    products_created: 0
  });
  assert.equal(graph.policy.products_emitted, false);
  assert.equal(graph.policy.offers_emitted, false);
  assert.equal('products' in graph, false);
  assert.equal('offers' in graph, false);
});

test('every node and Place Card projection is browse-only and unsafe source fields are absent', () => {
  const graph = readSceneWorldGraph();
  assert.ok(graph.nodes.every(node => node.commerce.eligibility === 'browse_only'));
  assert.ok(graph.assets.every(asset => asset.commerce.eligibility === 'browse_only'));
  assert.ok(graph.media_slots.every(slot => slot.commerce.eligibility === 'browse_only'));
  assert.ok(graph.place_card_projections.every(projection => projection.commerce.eligibility === 'browse_only'));
  const emittedKeys = keysDeep(graph);
  for (const key of contract.excluded_source_fields) assert.equal(emittedKeys.has(key), false, `unsafe field emitted: ${key}`);
  const serialized = JSON.stringify(graph);
  assert.equal(serialized.includes(DEFAULT_SCENE_WORLD_STORE_PATH), false);
  assert.equal(graph.summary.unsafe_fields_emitted, 0);
});

test('adapter is deterministic and preserves conflicts in a bounded synthetic source', () => {
  const root = mkdtempSync(join(tmpdir(), 'hcat-scene-world-'));
  const storePath = join(root, 'scene-store.json');
  const fixture = {
    schemaVersion: 'hapa.scene-graph.v1',
    places: [
      { id: 'place-a', name: 'A', lore: 'private', imagePrompt: 'private', sceneIds: ['scene-a', 'scene-missing'], avatarIds: [], canonEventIds: [], placeCard: { id: 'shared-card', title: 'A Card', lore: 'private' } },
      { id: 'place-b', name: 'B', visualDescription: 'private', sceneIds: [], avatarIds: [], canonEventIds: [], placeCard: { id: 'shared-card', title: 'B Card' } }
    ],
    scenes: [{ id: 'scene-a', title: 'Scene A', placeId: 'place-a', timelineId: 'timeline-a', assets: [{ id: 'asset-a', type: 'video', uri: '/private/video.mp4', notes: 'private', requirementId: 'req-a' }], mediaSlots: [{ id: 'slot-a', required: true, requirementId: 'req-a', assetId: 'asset-a', preferredTags: [] }], avatarTags: [], playlist: [], placeCardRefs: [], canonEventIds: [], productionPrompt: 'private', promptPack: { secret: true } }],
    episodes: [], volumes: [], timelines: [{ id: 'timeline-a', name: 'Timeline A' }]
  };
  writeFileSync(storePath, JSON.stringify(fixture));
  const one = readSceneWorldGraph({ sceneStorePath: storePath, enforceBaseline: false });
  const two = readSceneWorldGraph({ sceneStorePath: storePath, enforceBaseline: false });
  assert.deepEqual(one, two);
  assert.equal(one.summary.unresolved_internal_edges, 1);
  assert.equal(one.unresolved_edges[0].target_source_id, 'scene-missing');
  assert.ok(one.edges.length > 0);
  assert.equal(JSON.stringify(one.edges).includes('scene-missing'), false);
  assert.equal(one.identity_conflicts.length, 1);
  assert.equal(one.place_card_projections.length, 1);
  assert.equal(one.summary.identity.products_created, 0);
  assert.equal(one.media_slots[0].assignment_status, 'filled');
  for (const key of contract.excluded_source_fields) assert.equal(keysDeep(one).has(key), false);
});

test('an explicit Scene/World baseline pins a synthetic source and rejects drift', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'hcat-scene-baseline-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const sceneStorePath = join(root, 'scene.json');
  const fixture = JSON.stringify({
    schemaVersion: 'hapa.scene-graph.v1',
    places: [], scenes: [], episodes: [], volumes: [], timelines: []
  });
  writeFileSync(sceneStorePath, fixture);
  const sourceBaseline = {
    schema: 'hapa.scene-world-source-baseline.v1', id: 'synthetic-v1', sha256: hash(fixture),
    expected_counts: Object.fromEntries(Object.keys(contract.expected_counts).map(key => [key, 0]))
  };
  const options = { sceneStorePath, sourceBaseline };
  assert.equal(readSceneWorldGraph(options).source.source_fingerprint, sourceBaseline.sha256);
  assert.equal(readFileSync(sceneStorePath, 'utf8'), fixture);
  assert.throws(() => readSceneWorldGraph({ sceneStorePath }), /source drift/);
  assert.throws(() => readSceneWorldGraph({ ...options, enforceBaseline: false }), /with enforcement enabled/);
  assert.throws(() => readSceneWorldGraph({ ...options, sourceBaseline: { ...sourceBaseline, expected_counts: {} } }), /complete source baseline/);
  assert.throws(() => readSceneWorldGraph({
    ...options, sourceBaseline: { ...sourceBaseline, expected_counts: { ...sourceBaseline.expected_counts, places: 1 } }
  }), /places: expected 1, observed 0/);
  writeFileSync(sceneStorePath, fixture + '\n');
  assert.throws(() => readSceneWorldGraph(options), /fingerprint differs/);
});
