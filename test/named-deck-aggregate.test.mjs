import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  applyNamedDeckCommand,
  compareNamedDeckRevisions,
  createEmptyNamedDeckState
} from '../src/domains/named-deck-aggregate.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/named-deck-aggregate.json', 'utf8'));

const effects = {
  purchase_created: false,
  source_mutated: false,
  canon_asserted: false,
  entitlement_created: false,
  commerce_eligibility_changed: false,
  external_writes: 0
};

test('create persists a named versioned Deck with ordered Library, Active, Sideboard, history, roles, and provenance', () => {
  const applied = applyNamedDeckCommand(createEmptyNamedDeckState(), fixture.create_command);
  const deck = applied.result;
  assert.equal(deck.record_kind, 'buyer_deck');
  assert.equal(deck.name, 'Signal Expedition');
  assert.equal(deck.revisions.length, 1);
  assert.equal(deck.current_revision_id, deck.revisions[0].revision_id);
  assert.deepEqual(Object.keys(deck.revisions[0].zones), ['library', 'active', 'sideboard']);
  assert.deepEqual(deck.revisions[0].zones.active.map(item => item.role), ['leader', 'utility']);
  assert.deepEqual(deck.revisions[0].zones.active.map(item => item.order), [0, 1]);
  assert.equal(deck.history[0].event_type, 'create');
  assert.equal(deck.provenance.created_by.actor_id, 'buyer:7');
  assert.deepEqual(deck.effects, effects);
});

test('relations keep source set, Tarot deck, Avatar inventory, equipped loadout, and cart distinct from buyer Deck', () => {
  const deck = applyNamedDeckCommand(createEmptyNamedDeckState(), fixture.create_command).result;
  const targets = Object.fromEntries(deck.relations.map(item => [item.relation_type, item.target_record_kind]));
  assert.equal(targets.seeded_from_source_forged_set, 'source_forged_set');
  assert.equal(targets.references_tarot_deck, 'tarot_source_deck');
  assert.equal(targets.references_avatar_inventory, 'avatar_inventory');
  assert.equal(targets.references_equipped_loadout, 'equipped_loadout');
  assert.equal(targets.references_cart, 'cart');
  assert.ok(deck.relations.every(item => item.target_record_kind !== deck.record_kind && item.evidence.length));
  const invalid = structuredClone(fixture.create_command);
  invalid.idempotency_key = 'deck:create:invalid-relation';
  invalid.deck_id = 'buyer-deck:invalid-relation';
  invalid.relations[0].target_record_kind = 'cart';
  assert.throws(() => applyNamedDeckCommand(createEmptyNamedDeckState(), invalid), /must target source_forged_set/);
});

test('rename, clone, and archive remain append-only buyer composition operations', () => {
  let applied = applyNamedDeckCommand(createEmptyNamedDeckState(), fixture.create_command);
  applied = applyNamedDeckCommand(applied.state, {
    type: 'rename', idempotency_key: 'deck:rename:signal-expedition:v2', deck_id: fixture.create_command.deck_id,
    name: 'Signal Expedition Prime', actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Clarify the mission.', occurred_at: '2026-07-10T18:06:00.000Z'
  });
  assert.equal(applied.result.name, 'Signal Expedition Prime');
  assert.equal(applied.result.revisions.length, 1);

  const cloned = applyNamedDeckCommand(applied.state, {
    type: 'clone', idempotency_key: 'deck:clone:signal-expedition:v1', deck_id: fixture.create_command.deck_id,
    new_deck_id: 'buyer-deck:signal-expedition-copy', name: 'Signal Expedition Copy',
    provenance: { truth_class: 'buyer_authored_composition', evidence: fixture.create_command.provenance.evidence },
    actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Explore an alternate build.', occurred_at: '2026-07-10T18:07:00.000Z'
  });
  assert.equal(cloned.state.decks.length, 2);
  assert.equal(cloned.result.revisions.length, 1);
  assert.ok(cloned.result.relations.some(item => item.relation_type === 'cloned_from_buyer_deck' && item.target_id === fixture.create_command.deck_id));

  const archived = applyNamedDeckCommand(cloned.state, {
    type: 'archive', idempotency_key: 'deck:archive:copy:v1', deck_id: cloned.result.deck_id,
    actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Retire the alternate build.', occurred_at: '2026-07-10T18:08:00.000Z'
  });
  assert.equal(archived.result.status, 'archived');
  assert.equal(archived.result.history.at(-1).event_type, 'archive');
  assert.deepEqual(archived.effects, effects);
});

test('reorder, version, compare, and restore preserve every deliberate revision', () => {
  let applied = applyNamedDeckCommand(createEmptyNamedDeckState(), fixture.create_command);
  const revision1 = applied.result.revisions[0];
  const reversedActiveIds = [...revision1.zones.active].reverse().map(item => item.entry_id);
  applied = applyNamedDeckCommand(applied.state, {
    type: 'reorder', idempotency_key: 'deck:reorder:active:v2', deck_id: fixture.create_command.deck_id, zone: 'active', ordered_entry_ids: reversedActiveIds,
    actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Lead with utility.', occurred_at: '2026-07-10T18:09:00.000Z'
  });
  const revision2 = applied.result;
  assert.equal(revision2.revision_number, 2);
  assert.deepEqual(revision2.zones.active.map(item => item.card_identity_id), ['card:active-lantern', 'card:active-navigator']);

  const zones3 = structuredClone(revision2.zones);
  const promoted = zones3.library.shift();
  zones3.sideboard.push({ ...promoted, role: 'alternate-utility' });
  applied = applyNamedDeckCommand(applied.state, {
    type: 'version', idempotency_key: 'deck:version:composition:v3', deck_id: fixture.create_command.deck_id, zones: zones3,
    actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Promote a Library option.', occurred_at: '2026-07-10T18:10:00.000Z'
  });
  const revision3 = applied.result;
  const comparison = compareNamedDeckRevisions(applied.state, { deck_id: fixture.create_command.deck_id, left_revision_id: revision1.revision_id, right_revision_id: revision3.revision_id });
  assert.ok(comparison.changes.some(item => item.card_identity_id === 'card:library-compass'));
  assert.ok(comparison.changes.some(item => item.card_identity_id === 'card:active-navigator'));
  assert.equal(comparison.external_writes, 0);

  applied = applyNamedDeckCommand(applied.state, {
    type: 'restore', idempotency_key: 'deck:restore:v1-as-v4', deck_id: fixture.create_command.deck_id, revision_id: revision1.revision_id,
    actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Return to the original composition.', occurred_at: '2026-07-10T18:11:00.000Z'
  });
  const restored = applied.result;
  assert.equal(restored.revision_number, 4);
  assert.equal(restored.restored_from_revision_id, revision1.revision_id);
  assert.deepEqual(restored.zones, revision1.zones);
  const deck = applied.state.decks.find(item => item.deck_id === fixture.create_command.deck_id);
  assert.equal(deck.revisions.length, 4);
  assert.deepEqual(deck.revisions.map(item => item.revision_number), [1, 2, 3, 4]);
});

test('source set and run imports seed new buyer Decks without retyping the source record', () => {
  const runInput = structuredClone(fixture.source_run_seed_command);
  const before = JSON.stringify(runInput);
  const run = applyNamedDeckCommand(createEmptyNamedDeckState(), runInput);
  assert.equal(run.result.record_kind, 'buyer_deck');
  assert.equal(run.result.revisions[0].zones.active.length, 2);
  assert.equal(run.result.relations[0].relation_type, 'seeded_from_source_run');
  assert.equal(run.result.relations[0].target_record_kind, 'source_run');
  assert.equal(JSON.stringify(runInput), before);

  const setCommand = structuredClone(runInput);
  setCommand.idempotency_key = 'deck:seed:set-alpha:v1';
  setCommand.deck_id = 'buyer-deck:set-alpha-study';
  setCommand.seed.record_kind = 'source_forged_set';
  setCommand.seed.source_id = 'source-set:alpha';
  const set = applyNamedDeckCommand(run.state, setCommand);
  assert.equal(set.result.relations[0].relation_type, 'seeded_from_source_forged_set');
  assert.equal(set.state.decks.length, 2);
});

test('Deck edits never imply purchase, source mutation, canon, entitlement, eligibility, or external writes', () => {
  let applied = applyNamedDeckCommand(createEmptyNamedDeckState(), fixture.create_command);
  const commands = [
    { type: 'rename', idempotency_key: 'effects:rename', deck_id: fixture.create_command.deck_id, name: 'Effects Test', actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Test.', occurred_at: '2026-07-10T19:00:00.000Z' },
    { type: 'archive', idempotency_key: 'effects:archive', deck_id: fixture.create_command.deck_id, actor: { actor_id: 'buyer:7', actor_type: 'human' }, reason: 'Test.', occurred_at: '2026-07-10T19:01:00.000Z' }
  ];
  assert.deepEqual(applied.effects, effects);
  for (const command of commands) {
    applied = applyNamedDeckCommand(applied.state, command);
    assert.deepEqual(applied.effects, effects);
    assert.deepEqual(applied.result.effects, effects);
  }
});

test('replay is deterministic, idempotent, immutable, and conflict-safe', () => {
  const state = createEmptyNamedDeckState();
  const input = structuredClone(fixture.create_command);
  const before = JSON.stringify(input);
  const first = applyNamedDeckCommand(state, input);
  const replay = applyNamedDeckCommand(first.state, input);
  assert.equal(replay.replayed, true);
  assert.deepEqual(replay.result, first.result);
  assert.deepEqual(replay.state, first.state);
  assert.equal(replay.state.decks.length, 1);
  assert.equal(JSON.stringify(input), before);
  assert.deepEqual(state, createEmptyNamedDeckState());
  assert.throws(() => applyNamedDeckCommand(first.state, { ...input, name: 'Collision' }), /idempotency_key_conflict/);
});

test('schema and fixture are valid isolated persistent contracts', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.named-buyer-deck.v1.schema.json', 'utf8'));
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.record_kind.const, 'buyer_deck');
  assert.equal(schema.$defs.noEffects.properties.external_writes.const, 0);
  assert.equal(fixture.create_command.zones.active.length, 2);
});
