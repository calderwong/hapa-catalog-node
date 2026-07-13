import { createHash } from 'node:crypto';

export const DECK_ZONES = Object.freeze(['library', 'active', 'sideboard']);
export const DECK_RELATION_TYPES = Object.freeze([
  'cloned_from_buyer_deck',
  'seeded_from_source_forged_set',
  'seeded_from_source_run',
  'references_tarot_deck',
  'references_avatar_inventory',
  'references_equipped_loadout',
  'references_cart'
]);

const RELATION_TARGET_KIND = Object.freeze({
  cloned_from_buyer_deck: 'buyer_deck',
  seeded_from_source_forged_set: 'source_forged_set',
  seeded_from_source_run: 'source_run',
  references_tarot_deck: 'tarot_source_deck',
  references_avatar_inventory: 'avatar_inventory',
  references_equipped_loadout: 'equipped_loadout',
  references_cart: 'cart'
});

const NO_SIDE_EFFECTS = Object.freeze({
  purchase_created: false,
  source_mutated: false,
  canon_asserted: false,
  entitlement_created: false,
  commerce_eligibility_changed: false,
  external_writes: 0
});

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
}

function text(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} must be a non-empty string`);
  return value.trim();
}

function timestamp(value, path) {
  const normalized = text(value, path);
  if (!Number.isFinite(Date.parse(normalized))) throw new Error(`${path} must be an ISO timestamp`);
  return normalized;
}

function evidence(items, path) {
  if (!Array.isArray(items) || !items.length) throw new Error(`${path} requires evidence`);
  return items.map((item, index) => ({
    ref: text(item?.ref, `${path}[${index}].ref`),
    truth_status: text(item?.truth_status, `${path}[${index}].truth_status`),
    observed_at: timestamp(item?.observed_at, `${path}[${index}].observed_at`)
  }));
}

function normalizeActor(value, path = 'actor') {
  const actor = { actor_id: text(value?.actor_id, `${path}.actor_id`), actor_type: text(value?.actor_type, `${path}.actor_type`) };
  if (!['human', 'agent'].includes(actor.actor_type)) throw new Error(`${path}.actor_type must be human or agent`);
  return actor;
}

function normalizeRelations(items = []) {
  return items.map((item, index) => {
    const relation_type = text(item?.relation_type, `relations[${index}].relation_type`);
    if (!DECK_RELATION_TYPES.includes(relation_type)) throw new Error(`unsupported Deck relation ${relation_type}`);
    const target_record_kind = text(item.target_record_kind, `relations[${index}].target_record_kind`);
    if (target_record_kind !== RELATION_TARGET_KIND[relation_type]) throw new Error(`relation ${relation_type} must target ${RELATION_TARGET_KIND[relation_type]}`);
    return {
      relation_id: item.relation_id || `deck-relation:${digest([relation_type, item.target_record_kind, item.target_id]).slice(0, 32)}`,
      relation_type,
      target_record_kind,
      target_id: text(item.target_id, `relations[${index}].target_id`),
      evidence: evidence(item.evidence, `relations[${index}].evidence`)
    };
  });
}

function normalizeZones(input) {
  const zones = {};
  const cards = new Set();
  for (const zone of DECK_ZONES) {
    zones[zone] = (input?.[zone] || []).map((item, index) => {
      const card_identity_id = text(item?.card_identity_id, `zones.${zone}[${index}].card_identity_id`);
      if (cards.has(card_identity_id)) throw new Error(`Card appears in more than one Deck zone: ${card_identity_id}`);
      cards.add(card_identity_id);
      return {
        entry_id: item.entry_id || `deck-entry:${digest(card_identity_id).slice(0, 32)}`,
        card_identity_id,
        role: text(item.role, `zones.${zone}[${index}].role`),
        order: index
      };
    });
  }
  return zones;
}

function makeRevision(deckId, number, zones, { actor, reason, recorded_at, restored_from_revision_id = null }) {
  const normalizedZones = normalizeZones(zones);
  const revisionSeed = { deck_id: deckId, revision_number: number, zones: normalizedZones, actor, reason, recorded_at, restored_from_revision_id };
  return {
    revision_id: `deck-revision:${digest(revisionSeed).slice(0, 32)}`,
    revision_number: number,
    zones: normalizedZones,
    actor: structuredClone(actor),
    reason,
    recorded_at,
    restored_from_revision_id,
    revision_checksum: digest(revisionSeed)
  };
}

function event(command, deckId, details = {}) {
  return {
    event_id: `deck-event:${digest([command.idempotency_key, deckId, command.type]).slice(0, 32)}`,
    event_type: command.type,
    deck_id: deckId,
    actor: normalizeActor(command.actor),
    reason: text(command.reason, 'reason'),
    occurred_at: timestamp(command.occurred_at, 'occurred_at'),
    details: structuredClone(details)
  };
}

export function createEmptyNamedDeckState() {
  return { contract_id: 'hapa.named-deck-state.v1', decks: [], idempotency: {}, effects: structuredClone(NO_SIDE_EFFECTS) };
}

function normalizeState(input) {
  return { contract_id: 'hapa.named-deck-state.v1', decks: structuredClone(input?.decks || []), idempotency: structuredClone(input?.idempotency || {}), effects: structuredClone(NO_SIDE_EFFECTS) };
}

function buildDeck(command, { deck_id, name, zones, relations = [], provenance, clonedFrom = null }) {
  const actor = normalizeActor(command.actor);
  const occurred_at = timestamp(command.occurred_at, 'occurred_at');
  const reason = text(command.reason, 'reason');
  const revision = makeRevision(deck_id, 1, zones, { actor, reason, recorded_at: occurred_at });
  const deck = {
    contract_id: 'hapa.named-buyer-deck.v1',
    record_kind: 'buyer_deck',
    deck_id,
    name: text(name, 'name'),
    status: 'active',
    current_revision_id: revision.revision_id,
    revisions: [revision],
    relations: normalizeRelations(relations),
    history: [],
    provenance: {
      created_by: actor,
      evidence: evidence(provenance?.evidence, 'provenance.evidence'),
      truth_class: text(provenance?.truth_class, 'provenance.truth_class')
    },
    created_at: occurred_at,
    updated_at: occurred_at,
    effects: structuredClone(NO_SIDE_EFFECTS)
  };
  deck.history.push(event(command, deck_id, { revision_id: revision.revision_id, cloned_from_deck_id: clonedFrom }));
  return deck;
}

function currentRevision(deck) {
  return deck.revisions.find(item => item.revision_id === deck.current_revision_id);
}

function appendRevision(deck, command, zones, restoredFrom = null) {
  const revision = makeRevision(deck.deck_id, deck.revisions.length + 1, zones, {
    actor: normalizeActor(command.actor), reason: text(command.reason, 'reason'), recorded_at: timestamp(command.occurred_at, 'occurred_at'), restored_from_revision_id: restoredFrom
  });
  deck.revisions.push(revision);
  deck.current_revision_id = revision.revision_id;
  deck.updated_at = command.occurred_at;
  deck.history.push(event(command, deck.deck_id, { revision_id: revision.revision_id, restored_from_revision_id: restoredFrom }));
  return revision;
}

function requireDeck(state, deckId) {
  const deck = state.decks.find(item => item.deck_id === deckId);
  if (!deck) throw new Error(`unknown Deck ${deckId}`);
  return deck;
}

function handle(state, command) {
  if (command.type === 'create') {
    const deckId = text(command.deck_id, 'deck_id');
    if (state.decks.some(item => item.deck_id === deckId)) throw new Error('Deck already exists');
    const deck = buildDeck(command, { deck_id: deckId, name: command.name, zones: command.zones, relations: command.relations, provenance: command.provenance });
    state.decks.push(deck);
    return structuredClone(deck);
  }
  if (command.type === 'import_seed') {
    const seedKind = text(command.seed?.record_kind, 'seed.record_kind');
    const relationType = seedKind === 'source_forged_set' ? 'seeded_from_source_forged_set' : seedKind === 'source_run' ? 'seeded_from_source_run' : null;
    if (!relationType) throw new Error('Deck seed must be a source_forged_set or source_run');
    const seedEvidence = evidence(command.seed.evidence, 'seed.evidence');
    const deck = buildDeck(command, {
      deck_id: text(command.deck_id, 'deck_id'), name: command.name,
      zones: { library: [], active: (command.seed.cards || []).map(card => ({ card_identity_id: card.card_identity_id, role: card.role || 'seed_member' })), sideboard: [] },
      relations: [{ relation_type: relationType, target_record_kind: seedKind, target_id: command.seed.source_id, evidence: seedEvidence }],
      provenance: { evidence: seedEvidence, truth_class: 'source_seeded_buyer_composition' }
    });
    if (state.decks.some(item => item.deck_id === deck.deck_id)) throw new Error('Deck already exists');
    state.decks.push(deck);
    return structuredClone(deck);
  }
  const deck = requireDeck(state, text(command.deck_id, 'deck_id'));
  if (command.type === 'rename') {
    deck.name = text(command.name, 'name'); deck.updated_at = timestamp(command.occurred_at, 'occurred_at'); deck.history.push(event(command, deck.deck_id, { name: deck.name }));
    return structuredClone(deck);
  }
  if (command.type === 'archive') {
    deck.status = 'archived'; deck.updated_at = timestamp(command.occurred_at, 'occurred_at'); deck.history.push(event(command, deck.deck_id));
    return structuredClone(deck);
  }
  if (command.type === 'version') return appendRevision(deck, command, command.zones || currentRevision(deck).zones);
  if (command.type === 'reorder') {
    const zone = text(command.zone, 'zone');
    if (!DECK_ZONES.includes(zone)) throw new Error('unsupported Deck zone');
    const zones = structuredClone(currentRevision(deck).zones);
    const byId = new Map(zones[zone].map(item => [item.entry_id, item]));
    const order = command.ordered_entry_ids || [];
    if (order.length !== byId.size || new Set(order).size !== byId.size || order.some(id => !byId.has(id))) throw new Error('reorder must name every entry exactly once');
    zones[zone] = order.map(id => byId.get(id));
    return appendRevision(deck, command, zones);
  }
  if (command.type === 'restore') {
    const target = deck.revisions.find(item => item.revision_id === command.revision_id);
    if (!target) throw new Error('unknown Deck revision');
    return appendRevision(deck, command, target.zones, target.revision_id);
  }
  if (command.type === 'clone') {
    const newDeckId = text(command.new_deck_id, 'new_deck_id');
    if (state.decks.some(item => item.deck_id === newDeckId)) throw new Error('Deck already exists');
    const cloneEvidence = evidence(command.provenance?.evidence, 'provenance.evidence');
    const relations = [...deck.relations, { relation_type: 'cloned_from_buyer_deck', target_record_kind: 'buyer_deck', target_id: deck.deck_id, evidence: cloneEvidence }];
    const clone = buildDeck(command, { deck_id: newDeckId, name: command.name, zones: currentRevision(deck).zones, relations, provenance: command.provenance, clonedFrom: deck.deck_id });
    state.decks.push(clone);
    return structuredClone(clone);
  }
  throw new Error(`unsupported Deck command ${command.type}`);
}

export function applyNamedDeckCommand(inputState, inputCommand) {
  const state = normalizeState(inputState);
  const command = structuredClone(inputCommand);
  const key = text(command.idempotency_key, 'idempotency_key');
  const commandDigest = digest(command);
  const prior = state.idempotency[key];
  if (prior) {
    if (prior.command_digest !== commandDigest) throw new Error('idempotency_key_conflict');
    return { state, result: structuredClone(prior.result), replayed: true, effects: structuredClone(NO_SIDE_EFFECTS) };
  }
  const result = handle(state, command);
  state.decks.sort((a, b) => a.deck_id.localeCompare(b.deck_id));
  state.idempotency[key] = { command_digest: commandDigest, result: structuredClone(result) };
  return { state, result, replayed: false, effects: structuredClone(NO_SIDE_EFFECTS) };
}

function positions(revision) {
  return Object.fromEntries(DECK_ZONES.flatMap(zone => revision.zones[zone].map(item => [item.card_identity_id, { zone, role: item.role, order: item.order }])));
}

export function compareNamedDeckRevisions(inputState, { deck_id, left_revision_id, right_revision_id }) {
  const state = normalizeState(inputState);
  const deck = requireDeck(state, deck_id);
  const left = deck.revisions.find(item => item.revision_id === left_revision_id);
  const right = deck.revisions.find(item => item.revision_id === right_revision_id);
  if (!left || !right) throw new Error('unknown Deck revision');
  const a = positions(left); const b = positions(right);
  const ids = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  const changes = ids.flatMap(id => {
    if (!a[id]) return [{ card_identity_id: id, change: 'added', to: b[id] }];
    if (!b[id]) return [{ card_identity_id: id, change: 'removed', from: a[id] }];
    if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) return [{ card_identity_id: id, change: 'position_or_role_changed', from: a[id], to: b[id] }];
    return [];
  });
  const comparison = { contract_id: 'hapa.named-deck-comparison.v1', deck_id, left_revision_id, right_revision_id, changes, source_mutated: false, external_writes: 0 };
  return { ...comparison, comparison_checksum: digest(comparison) };
}
