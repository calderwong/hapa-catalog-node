import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTarotSongV2Projection } from '../src/domains/hapa-tarot-song-v2-adapter.mjs';
import { cardCensusBaseline } from '../src/domains/hapa-card-multiverse-census.mjs';
import { validateCardEnvelopeV2 } from '../src/domains/hapa-card-envelope-v2.mjs';

const baseline = cardCensusBaseline();
let projection;
test.before(() => { projection = buildTarotSongV2Projection(); });

test('adapter projects accepted Tarot, source collection, and Song counts', () => {
  assert.equal(projection.summary.tarot_cards, baseline.counts['avatar_builder.tarot_cards']);
  assert.equal(projection.summary.tarot_decks, 1);
  assert.equal(projection.summary.tarot_sets, baseline.counts['avatar_builder.tarot_sets']);
  assert.equal(projection.summary.songs, baseline.counts['avatar_builder.song_cards']);
  assert.equal(projection.providers[0].fingerprint, baseline.fingerprints.avatar_builder_tarot);
  assert.equal(projection.providers[1].fingerprint, baseline.fingerprints.avatar_builder_song);
  assert.equal(projection.source_mutated, false);
  assert.equal(projection.external_writes, 0);
});

test('Tarot and Song records retain status, assets, memberships, links, and native schema evidence', () => {
  for (const record of [...projection.tarot_cards, ...projection.source_decks, ...projection.source_sets, ...projection.songs]) {
    assert.equal(validateCardEnvelopeV2(record.envelope).ok, true);
    assert.notEqual(record.operator_evidence.raw_schema, 'unknown');
    assert.match(record.operator_evidence.record_fingerprint, /^[a-f0-9]{64}$/);
  }
  assert.ok(projection.summary.tarot_assets > 0);
  assert.ok(projection.tarot_cards.some(record => record.buyer.source_deck_ids.length > 0));
  assert.ok(projection.tarot_cards.some(record => record.buyer.source_set_ids.length > 0));
  assert.ok(projection.tarot_cards.some(record => record.buyer.avatar_links.length > 0));
  assert.ok(projection.songs.some(record => record.buyer.audio.local_available));
  assert.ok(projection.songs.some(record => record.buyer.links.source_card_id || record.buyer.links.source_song_id));
});

test('176 shared Item/Tarot IDs become explicit projection edges and other identities remain Tarot-only', () => {
  assert.equal(projection.summary.shared_item_tarot_ids, 176);
  assert.equal(projection.summary.tarot_only_ids, baseline.counts['avatar_builder.tarot_cards'] - 176);
  assert.equal(new Set(projection.projection_edges.map(edge => edge.from_product_id)).size, 176);
  assert.ok(projection.projection_edges.every(edge => edge.edge_type === 'same_source_id_projection' && edge.evidence === 'exact_source_id'));
});

test('source decks and sets remain browse-only collections rather than offers', () => {
  for (const record of [...projection.source_decks, ...projection.source_sets]) {
    assert.equal(record.envelope.commerce.mode, 'browse_only');
    assert.equal(record.envelope.commerce.separately_offerable, false);
    assert.deepEqual(record.envelope.commerce.offer_ids, []);
  }
});

test('buyer projection excludes lyrics, prompts, notes, contacts, and filesystem paths', () => {
  const serialized = JSON.stringify({ tarot: projection.tarot_cards.map(record => record.buyer), decks: projection.source_decks.map(record => record.buyer), sets: projection.source_sets.map(record => record.buyer), songs: projection.songs.map(record => record.buyer) });
  assert.doesNotMatch(serialized, /"[^".]*(lyrics?|mind|journal|note|prompt|path|contact)[^".]*"\s*:/i);
  assert.doesNotMatch(serialized, /\/Users\/|[A-Za-z]:\\\\|file:\/\//i);
  assert.equal(projection.privacy.lyrics_emitted, false);
  assert.ok(projection.summary.quarantined_fields > 0);
});

test('projection replay is deterministic at identical source fingerprints', () => {
  const replay = buildTarotSongV2Projection();
  assert.equal(replay.projection_digest, projection.projection_digest);
  if (baseline.projection_digests) assert.equal(projection.projection_digest, baseline.projection_digests.tarot_song);
  assert.deepEqual(replay.summary, projection.summary);
});
