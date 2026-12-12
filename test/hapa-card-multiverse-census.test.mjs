import assert from 'node:assert/strict';
import test from 'node:test';
import { cardCensusBaseline, CARD_MULTIVERSE_COUNT_BASELINE, CARD_MULTIVERSE_CENSUS_VERSION, CARD_MULTIVERSE_FINGERPRINT_BASELINE } from '../src/domains/hapa-card-multiverse-census.mjs';

test('Card Multiverse census contract freezes orthogonal provider and drift axes', () => {
  assert.equal(CARD_MULTIVERSE_CENSUS_VERSION, 'hapa.card-multiverse-census.v1');
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['avatar_builder.avatar_cards'], 74);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['avatar_builder.item_cards'], 1690);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['identity.item_tarot_shared_ids'], 176);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['identity.duplicate_place_card_ids'], 5);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['dev_proto.full_cards'], 1941);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['dev_proto.pointers'], 6);
  assert.equal(CARD_MULTIVERSE_COUNT_BASELINE['dev_projection.unresolved_parents'], 71);
  assert.equal(Object.keys(CARD_MULTIVERSE_FINGERPRINT_BASELINE).length, 11);
  assert.match(CARD_MULTIVERSE_FINGERPRINT_BASELINE.dev_proto_live_sqlite, /^[a-f0-9]{64}$/);
});

test('owner snapshots keep July replay exact, independent of the live provider census', () => {
  const july = cardCensusBaseline('2026-07-13');
  const current = cardCensusBaseline('2026-12-11');
  assert.deepEqual(july.counts, CARD_MULTIVERSE_COUNT_BASELINE);
  assert.deepEqual(july.fingerprints, CARD_MULTIVERSE_FINGERPRINT_BASELINE);
  assert.equal(july.counts['avatar_builder.tarot_cards'] - 176, 19);
  assert.equal(july.scene.assets, 5179);
  assert.equal(july.scene.slots, 8665);
  assert.equal(july.scene.missing_timeline_links, 0);
  assert.equal(current.counts['avatar_builder.avatar_cards'], 78);
  assert.equal(current.counts['avatar_builder.tarot_cards'] - 176, 37);
  assert.equal(Object.keys(current.counts).length, 36);
  assert.equal(Object.keys(current.fingerprints).length, 11);
  assert.equal(Object.entries(current.counts).filter(([k, v]) => july.counts[k] !== v).length, 14);
  assert.equal(Object.entries(current.fingerprints).filter(([k, v]) => july.fingerprints[k] !== v).length, 7);
  assert.throws(() => cardCensusBaseline('latest'), /Unsupported/);
});
