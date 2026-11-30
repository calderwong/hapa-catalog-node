import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_MULTIVERSE_COUNT_BASELINE, CARD_MULTIVERSE_CENSUS_VERSION, CARD_MULTIVERSE_FINGERPRINT_BASELINE } from '../src/domains/hapa-card-multiverse-census.mjs';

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
