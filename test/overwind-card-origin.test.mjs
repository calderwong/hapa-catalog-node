import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildCatalogSource, canonicalCardId, HapaCatalogOverwindOrigin } from '../src/domains/overwind-card-origin.mjs';

function fixture(version = 1) {
  const product = id => ({ product: { product_id: id, name: `Product ${id}`, description: `v${version}`, lifecycle: 'active', rights_owner_entity_id: 'hapa' }, sku: { sku_id: `sku:${id}` }, provenance: {} });
  const offer = id => ({ offer_id: `offer:${id}`, product_id: id, price: { amount_minor: 100 + version } });
  const pool = id => ({ pool: { pool_id: `pool:${id}`, product_id: id, total_units: version }, units: [{ id: `media:${id}:${version}` }] });
  return {
    products: [product('shared'), product('other')], offers: [offer('shared'), offer('other')], inventory: [pool('shared'), pool('other')],
    parties: { product_rights: [], offer_party_assignments: [] }, groups: [{ group_id: 'group:one', label: 'One', group_type: 'topic', status: 'active', memberships: [{ product_id: 'shared', reason: 'fixture' }] }],
    manifest: { schema_version: 'fixture.v1', truth_status: 'source_backed', artifacts: [{ file: 'products.json', sha256: `${version}`.padStart(64, '0') }] },
    summary: { truth_status: 'source_backed' }
  };
}

const governance = [{ id: 'shared', card_kind: 'protocol', name: 'Shared Governance', owner_identity_id: 'operator', skills: '[]', context: '{}', tags: '[]', status: 'active', created_at: '2026-07-10T00:00:00Z', updated_at: '2026-07-10T00:00:00Z' }];

test('qualified identities, repeat revisions, relationships, facets, and tombstones remain append-only', () => {
  const root = mkdtempSync(join(tmpdir(), 'hcat-overwind-'));
  const origin = new HapaCatalogOverwindOrigin(join(root, 'origin.db'), { originNode: 'hapa-catalog-test' });
  try {
    const first = origin.reconcile(buildCatalogSource(fixture(1), governance));
    assert.deepEqual([first.product_count, first.governance_count, first.created], [2, 1, 3]);
    const ids = origin.db.prepare('SELECT local_id,card_id FROM card_heads ORDER BY local_id').all();
    assert.equal(new Set(ids.map(row => row.card_id)).size, 3);
    assert.equal(ids.find(row => row.local_id === 'commerce-product/shared').card_id, canonicalCardId('commerce-product/shared', 'hapa-catalog-test'));
    assert.equal(ids.find(row => row.local_id === 'governance-card/shared').card_id, canonicalCardId('governance-card/shared', 'hapa-catalog-test'));
    const repeat = origin.reconcile(buildCatalogSource(fixture(1), governance));
    assert.equal(repeat.unchanged, 3); assert.equal(origin.health().source_head, 3);
    const revised = origin.reconcile(buildCatalogSource(fixture(2), governance));
    assert.equal(revised.revised, 2);
    const reduced = origin.reconcile(buildCatalogSource({ ...fixture(2), products: fixture(2).products.slice(0, 1), offers: fixture(2).offers.slice(0, 1), inventory: fixture(2).inventory.slice(0, 1) }, governance));
    assert.equal(reduced.tombstoned, 1);
    assert.equal(origin.db.prepare('SELECT count(*) n FROM card_events').get().n, 6);
    assert.equal(origin.db.prepare('SELECT count(*) n FROM card_revision_facets').get().n, 5);
    assert.ok(origin.db.prepare('SELECT count(*) n FROM relationship_history').get().n >= 2);
    assert.equal(origin.db.prepare('SELECT count(*) n FROM source_snapshot_history').get().n, 2);
    assert.equal(origin.db.prepare("SELECT event_type FROM card_events ORDER BY origin_sequence DESC LIMIT 1").get().event_type, 'card.tombstoned');
  } finally { origin.close(); rmSync(root, { recursive: true, force: true }); }
});

test('replication remains false until every durable acknowledgement includes a cursor', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hcat-overwind-'));
  const origin = new HapaCatalogOverwindOrigin(join(root, 'origin.db'), { originNode: 'hapa-catalog-test-ack' });
  const originalFetch = global.fetch;
  try {
    origin.reconcile(buildCatalogSource(fixture(1), governance));
    global.fetch = async (_url, request) => {
      const events = JSON.parse(request.body).events;
      return { status: 200, async json() { return { ok: true, results: events.map(event => ({ event_id: event.event_id, outcome: 'accepted', durable: true })) }; } };
    };
    const missing = await origin.upload('http://overwind.invalid', 'token', 10);
    assert.equal(missing.acknowledged, 0); assert.equal(origin.health().replicated, false);
    global.fetch = async (_url, request) => {
      const events = JSON.parse(request.body).events;
      return { status: 200, async json() { return { ok: true, results: events.map((event, index) => ({ event_id: event.event_id, outcome: 'accepted', durable: true, overwind_watermark: index + 10 })) }; } };
    };
    const accepted = await origin.upload('http://overwind.invalid', 'token', 10);
    assert.equal(accepted.acknowledged, 3); assert.equal(origin.health().replicated, true);
  } finally { global.fetch = originalFetch; origin.close(); rmSync(root, { recursive: true, force: true }); }
});
