import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHellWeekV2Projection } from '../src/domains/hapa-hell-week-v2-adapter.mjs';
import { CARD_MULTIVERSE_FINGERPRINT_BASELINE } from '../src/domains/hapa-card-multiverse-census.mjs';
import { validateCardEnvelopeV2 } from '../src/domains/hapa-card-envelope-v2.mjs';

// Public fixtures are hashed before the adapter reads them. The owner
// checkout still checks against its independently pinned source baseline.
const expectedFingerprints = process.env.HAPA_TEST_FINGERPRINTS
  ? JSON.parse(process.env.HAPA_TEST_FINGERPRINTS)
  : CARD_MULTIVERSE_FINGERPRINT_BASELINE;
let projection;
test.before(() => { projection = buildHellWeekV2Projection(); });

test('adapter preserves the complete Wiki Card, pointer, taxonomy, run, artifact, and skill census', () => {
  assert.equal(projection.summary.wiki_records, 1947); assert.equal(projection.summary.full_cards, 1941); assert.equal(projection.summary.pointers, 6);
  assert.equal(projection.summary.semantic_types, 34); assert.equal(projection.summary.topics, 14); assert.equal(projection.summary.runs, 6); assert.equal(projection.summary.parent_artifacts, 5);
  assert.equal(projection.summary.skill_min, 1); assert.equal(projection.summary.skill_max, 9); assert.equal(Object.values(projection.summary.skill_histogram).reduce((sum, count) => sum + count, 0), 1941);
  assert.ok(projection.cards.every(record => record.buyer.lore && record.buyer.skills.length >= 1 && record.buyer.skills.length <= 9));
});

test('every Wiki identity has a v2 envelope and preserves the existing v1 product and SKU key', () => {
  for (const record of [...projection.cards, ...projection.pointers]) { assert.equal(validateCardEnvelopeV2(record.envelope).ok, true); assert.equal(record.envelope.identity.legacy_v1.product_id, record.envelope.identity.product_id); assert.match(record.envelope.identity.legacy_v1.sku, /^HCARD-DEV-/); }
});

test('Wiki, media, run, and live SQLite fingerprints reconcile without promoting the projection to authority', () => {
  assert.equal(projection.providers[0].fingerprint, expectedFingerprints.dev_proto_wiki_cards);
  assert.equal(projection.reconciliation.drift.wiki_media_fingerprint, expectedFingerprints.dev_proto_wiki_media);
  assert.equal(projection.reconciliation.drift.wiki_runs_fingerprint, expectedFingerprints.dev_proto_wiki_runs);
  assert.equal(projection.providers[1].fingerprint, expectedFingerprints.dev_proto_live_sqlite);
  assert.equal(projection.reconciliation.wiki_full_ids_in_projection, 1941); assert.equal(projection.reconciliation.wiki_full_ids_missing_from_projection, 0); assert.equal(projection.reconciliation.live_projection_authority, false); assert.equal(projection.reconciliation.consistent_sqlite_read, true);
});

test('image, loop, extraction, set, edition, unresolved-parent, and tombstone relations stay explicit', () => {
  const c = projection.reconciliation.relationship_counts;
  assert.equal(c.wiki_media, 1765); assert.equal(c.wiki_orphans, 2); assert.equal(c.projection_parents, 9663); assert.equal(c.projection_resolved_parents, 9592); assert.equal(c.projection_unresolved_parents, 71);
  assert.equal(c.image_edges > 0, true); assert.equal(c.loop_edges > 0, true); assert.equal(c.extraction_edges > 0, true); assert.equal(c.set_edges, 207); assert.equal(c.set_rows, 4); assert.equal(c.edition_groups, 34); assert.equal(c.edition_records, 78); assert.equal(c.tombstones, 0);
  assert.equal(projection.relationships.unresolved_parents.length, 71); assert.ok(projection.relationships.edition_candidates.every(group => group.merge_authority === false)); assert.ok(Array.isArray(projection.relationships.tombstones));
});

test('buyer records exclude source blobs, raw keys, and local filesystem paths', () => {
  const serialized = JSON.stringify({ cards: projection.cards.map(record => record.buyer), pointers: projection.pointers.map(record => record.buyer) });
  assert.doesNotMatch(serialized, /\/Users\/|[A-Za-z]:\\\\|file:\/\//i); assert.doesNotMatch(serialized, /core_key|discovery_key|source blob preview/i);
  assert.equal(projection.privacy.source_blob_previews_emitted, false); assert.equal(projection.privacy.raw_hypercore_keys_emitted, false); assert.equal(projection.source_mutated, false); assert.equal(projection.external_writes, 0);
});

test('projection replay is deterministic at identical source fingerprints', () => { const replay = buildHellWeekV2Projection(); assert.equal(replay.projection_digest, projection.projection_digest); assert.deepEqual(replay.summary, projection.summary); });
