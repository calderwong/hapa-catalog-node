import assert from 'node:assert/strict';
import test from 'node:test';
import { BUYER_PROJECTION_SURFACES, projectBuyerSurface, scanBuyerProjection, verifyBuyerSurface } from '../src/domains/buyer-projection-safety.mjs';

const hostile = {
  items: [{ id: 'card:one', title: 'Safe title', card_type: 'avatar', description: 'Safe', operatorNotes: 'private', media: [{ id: 'media:one', public_url: '/media/one.webp', sourcePath: '/Users/private/one.webp', alt: 'One' }], provenance: { truth_class: 'source_backed', rawSourceBody: 'private' } }],
  assets: [{ id: 'media:one', public_url: '/media/one.webp', sourcePath: '/Users/private/one.webp', alt: 'One' }],
  edges: [{ id: 'edge:one', type: 'parent_of', target_id: 'card:two', truth_class: 'source_backed', prompt: 'private' }],
  events: [{ id: 'event:one', event_type: 'changed', aggregate_id: 'card:one', aggregate_sequence: 1, occurred_at: '2026-07-10T00:00:00.000Z', summary: 'Changed', truth_class: 'source_backed', raw_payload: { secret: 'private' } }],
  results: [{ id: 'card:one', title: 'Safe title', bearerToken: 'Bearer abcdefghijk' }],
  cards: [{ id: 'card:one', title: 'Safe title', privateNote: 'private' }],
  deck: { id: 'deck:one', title: 'Starter', revision: 1, slots: [{ id: 'slot:one', role: 'lead', card: { id: 'card:one', title: 'Safe title', prompt: 'private' } }], journal: 'private' },
  avatar: { id: 'card:avatar', title: 'Avatar', privateMind: 'private' },
  loadout: { id: 'loadout:one', title: 'Loadout', slots: [] },
  compatibility: [{ card_id: 'card:one', slot_id: 'slot:one', state: 'accepted', reasons: ['compatible'], truth_class: 'derived', operatorNotes: 'private' }],
  error: { code: 'safe_error', message: 'Try again', retryable: true, correlation_id: 'corr:one', stack: '/Users/private/app.mjs:1', rawBody: 'private' },
  captures: [{ id: 'capture:one', surface: 'storefront', label: 'Mobile', viewport: { width: 390, height: 844 }, state: 'passed', truth_class: 'verified_local', checksum: 'abc', absolutePath: '/Users/private/capture.png' }],
  schema_version: 'hapa.static.v1', generated_at: '2026-07-10T00:00:00.000Z', products: [{ id: 'card:one', title: 'Safe title', sourcePath: '/Users/private/card.json' }], navigation: [{ id: 'avatars', label: 'Avatars', href: '#avatars', count: 1 }], checksum: 'abc',
  task_id: 'HCAT-571', summary: 'Verified', checks: [{ label: 'tests', result: 'passed', evidence_ref: 'test:buyer-safety', privateNote: 'private' }], external_writes: 0, source_mutation: false,
  truth_class: 'verified_local',
  authorization: 'Bearer abcdefghijk',
  nested: { prompt: 'private', raw_source_body: 'private', email: 'buyer@example.test' }
};

test('every buyer surface is a recursive closed allowlist and strips nested hostile fields', () => {
  assert.equal(BUYER_PROJECTION_SURFACES.length, 13);
  for (const surface of BUYER_PROJECTION_SURFACES) {
    const result = verifyBuyerSurface(surface, structuredClone(hostile));
    assert.equal(result.ok, true, surface);
    assert.equal(result.policy, 'recursive_closed_allowlist');
    assert.deepEqual(scanBuyerProjection(result.projection), [], surface);
    assert.doesNotMatch(JSON.stringify(result.projection), /Bearer abcdef|\/Users\/|operatorNotes|privateNote|raw_source|sourcePath|"prompt"|buyer@example/i, surface);
    assert.equal(result.external_writes, 0);
    assert.equal(Object.isFrozen(result.projection), true);
  }
});

test('scalar slots cannot smuggle objects or arrays past the allowlist', () => {
  const result = projectBuyerSurface('errors', { ok: { secret: 'private' }, error: { code: ['not', 'scalar'], message: { prompt: 'private' }, retryable: true } });
  assert.deepEqual(result, { error: { retryable: true } });
});

test('the scanner catches forbidden keys and bearer, key, and absolute-path value shapes', () => {
  const findings = scanBuyerProjection({ safe: [{ note: 'private' }], value: 'Bearer abcdefghijk', pathLike: '/Users/private/a', key: '-----BEGIN PRIVATE KEY-----' });
  assert.deepEqual(new Set(findings.map(item => item.code)), new Set(['forbidden_key', 'forbidden_value']));
  assert.ok(findings.every(item => item.path.startsWith('/')));
});

test('unsupported surfaces fail closed', () => {
  assert.throws(() => projectBuyerSurface('future_surface', hostile), /Unsupported buyer projection surface/);
});
