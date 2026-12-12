import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAvatarItemV2Projection } from '../src/domains/hapa-avatar-item-v2-adapter.mjs';
import { CARD_MULTIVERSE_FINGERPRINT_BASELINE } from '../src/domains/hapa-card-multiverse-census.mjs';
import { validateCardEnvelopeV2 } from '../src/domains/hapa-card-envelope-v2.mjs';

// Public fixtures are hashed before the adapter reads them. The owner
// checkout still checks against its independently pinned source baseline.
const expectedFingerprints = process.env.HAPA_TEST_FINGERPRINTS
  ? JSON.parse(process.env.HAPA_TEST_FINGERPRINTS)
  : CARD_MULTIVERSE_FINGERPRINT_BASELINE;
let projection;
test.before(() => { projection = buildAvatarItemV2Projection(); });

test('read-only adapter projects the verified Avatar and Item source census', () => {
  assert.equal(projection.summary.avatars, 74);
  assert.equal(projection.summary.items, 1690);
  assert.equal(projection.summary.item_card_type_count, 33);
  assert.equal(projection.summary.item_kind_count, 8);
  assert.equal(projection.summary.history_events, 9344);
  assert.equal(projection.summary.connection_references, 25110);
  assert.equal(projection.providers[0].fingerprint, expectedFingerprints.avatar_builder_avatar);
  assert.equal(projection.providers[1].fingerprint, expectedFingerprints.avatar_builder_item);
  assert.equal(projection.source_mutated, false);
  assert.equal(projection.external_writes, 0);
});

test('every projected identity retains native schema and a valid v2 envelope', () => {
  for (const record of [...projection.avatars, ...projection.items]) {
    assert.equal(validateCardEnvelopeV2(record.envelope).ok, true);
    assert.notEqual(record.operator_evidence.raw_schema, 'unknown');
    assert.match(record.operator_evidence.record_fingerprint, /^[a-f0-9]{64}$/);
    assert.match(record.operator_evidence.provider_fingerprint, /^[a-f0-9]{64}$/);
  }
});

test('Avatar projections retain completeness, teams, parent, derived, and video branch evidence', () => {
  assert.equal(projection.summary.parent_asset_links > 0, true);
  assert.equal(projection.summary.derived_asset_links > 0, true);
  assert.equal(projection.summary.video_branch_links > 0, true);
  assert.ok(projection.avatars.every(record => record.buyer.completeness.required_slots >= record.buyer.completeness.filled_required_slots));
  assert.ok(projection.avatars.some(record => record.buyer.team_ids.length > 0));
  assert.ok(projection.avatars.some(record => record.operator_evidence.mind_present));
  assert.ok(projection.avatars.some(record => record.operator_evidence.character_sheet_present));
});

test('Item projections retain canon, quality, mechanics, history, connections, media, and equipment profiles', () => {
  assert.ok(projection.items.some(record => record.buyer.canon_status !== 'unknown'));
  assert.ok(projection.items.some(record => Object.keys(record.buyer.quality).length > 0));
  assert.ok(projection.items.some(record => record.buyer.mechanics.length > 0));
  assert.ok(projection.items.some(record => record.buyer.history.length > 0));
  assert.ok(projection.items.some(record => Object.keys(record.buyer.connections).length > 0));
  assert.ok(projection.items.some(record => record.buyer.assets.length > 0));
  assert.ok(projection.items.some(record => Object.keys(record.buyer.equipment).length > 0));
});

test('buyer projection excludes private fields and local filesystem paths with typed quarantine evidence', () => {
  const serialized = JSON.stringify({ avatars: projection.avatars.map(item => item.buyer), items: projection.items.map(item => item.buyer) });
  assert.doesNotMatch(serialized, /"[^".]*(mind|journal|note|prompt|path|contact)[^".]*"\s*:/i);
  assert.doesNotMatch(serialized, /\/Users\/|[A-Za-z]:\\\\|file:\/\//i);
  assert.equal(projection.privacy.minds_emitted, false);
  assert.equal(projection.privacy.journals_notes_prompts_emitted, false);
  assert.equal(projection.privacy.filesystem_paths_emitted, false);
  assert.ok(projection.summary.quarantined_fields > 0);
  assert.ok(projection.quarantine.every(row => ['private_buyer_field_prohibited', 'local_path_prohibited', 'incomplete_identity'].includes(row.reason_code)));
});

test('projection replay is deterministic at identical source fingerprints', () => {
  const replay = buildAvatarItemV2Projection();
  assert.equal(replay.projection_digest, projection.projection_digest);
  assert.deepEqual(replay.summary, projection.summary);
});
