import { createHash } from 'node:crypto';

export const CARD_COMPOSITION_RESULT_STATES = Object.freeze(['accepted', 'rejected', 'conflicting', 'unknown']);
export const CARD_COMPOSITION_INPUTS = Object.freeze(['source_collections', 'buyer_deck', 'avatar_inventory', 'equipped_state', 'cart_bundle', 'entitlements']);

const stable = value => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
const digest = value => createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
const copy = value => structuredClone(value ?? null);
const text = (value, name) => { if (typeof value !== 'string' || !value.trim()) throw new Error(`${name} is required`); return value.trim(); };

export function normalizeCompositionRuleset(input = {}) {
  const rules = (input.rules || []).map((rule, index) => ({
    id: text(rule.id, `rules[${index}].id`),
    version: text(rule.version || input.version, `rules[${index}].version`),
    role: text(rule.role, `rules[${index}].role`),
    hardpoint: rule.hardpoint ? text(rule.hardpoint, `rules[${index}].hardpoint`) : null,
    accepts_types: [...new Set((rule.accepts_types || []).map(String))].sort(),
    requires_tags: [...new Set((rule.requires_tags || []).map(String))].sort(),
    capacity: Math.max(1, Number(rule.capacity || 1)),
    evidence_refs: [...new Set((rule.evidence_refs || []).map(String))].sort()
  })).sort((a, b) => a.id.localeCompare(b.id));
  const ids = new Set();
  for (const rule of rules) { if (ids.has(rule.id)) throw new Error(`duplicate rule id: ${rule.id}`); ids.add(rule.id); }
  return Object.freeze({
    contract_id: 'hapa.card-composition-ruleset.v1',
    id: text(input.id, 'ruleset.id'),
    version: text(input.version, 'ruleset.version'),
    source_versions: Object.freeze(Object.fromEntries(Object.entries(input.source_versions || {}).sort())),
    rules: Object.freeze(rules.map(Object.freeze)),
    recipes: Object.freeze((input.recipes || []).map(recipe => Object.freeze({ id: text(recipe.id, 'recipe.id'), version: text(recipe.version || input.version, 'recipe.version'), required_roles: Object.freeze([...(recipe.required_roles || [])]), evidence_refs: Object.freeze([...(recipe.evidence_refs || [])]) }))),
    substitutes: Object.freeze((input.substitutes || []).map(group => Object.freeze({ id: text(group.id, 'substitute.id'), card_ids: Object.freeze([...(group.card_ids || [])].sort()), reason: String(group.reason || ''), evidence_refs: Object.freeze([...(group.evidence_refs || [])]) }))),
    checksum: digest({ id: input.id, version: input.version, source_versions: input.source_versions || {}, rules, recipes: input.recipes || [], substitutes: input.substitutes || [] })
  });
}

function inputSnapshot(inputs = {}) {
  return Object.freeze(Object.fromEntries(CARD_COMPOSITION_INPUTS.map(name => [name, Object.freeze({ checksum: digest(inputs[name] ?? null), value: copy(inputs[name] ?? null) })])));
}

function availability(cardId, inputs) {
  const contains = name => JSON.stringify(inputs[name]?.value ?? null).includes(cardId);
  return Object.freeze({
    in_avatar_inventory: contains('avatar_inventory'),
    currently_equipped: contains('equipped_state'),
    in_cart_bundle: contains('cart_bundle'),
    entitled: contains('entitlements')
  });
}

export function validateCardComposition(input = {}) {
  const ruleset = input.ruleset?.contract_id ? input.ruleset : normalizeCompositionRuleset(input.ruleset || {});
  const cards = new Map((input.cards || []).map(card => [String(card.card_id), copy(card)]));
  const inputs = inputSnapshot(input.inputs);
  const placements = (input.proposal?.placements || []).map((placement, index) => ({ ...copy(placement), placement_id: placement.placement_id || `placement:${index + 1}` }));
  const hardpointUse = new Map();
  for (const placement of placements) if (placement.hardpoint) hardpointUse.set(placement.hardpoint, (hardpointUse.get(placement.hardpoint) || 0) + 1);
  const outcomes = placements.map(placement => {
    const card = cards.get(String(placement.card_id));
    const candidates = ruleset.rules.filter(rule => rule.role === placement.role && (!rule.hardpoint || rule.hardpoint === placement.hardpoint));
    const evidence = { ruleset_id: ruleset.id, ruleset_version: ruleset.version, ruleset_checksum: ruleset.checksum, source_versions: ruleset.source_versions, rule_ids: candidates.map(rule => rule.id), evidence_refs: [...new Set(candidates.flatMap(rule => rule.evidence_refs))].sort(), card_source_version: card?.source_version || null, card_evidence_refs: [...(card?.evidence_refs || [])] };
    let state = 'accepted'; const reasons = [];
    if (!card) { state = 'unknown'; reasons.push('card_not_in_validation_catalog'); }
    else if (!candidates.length) { state = ruleset.rules.some(rule => rule.role === placement.role) ? 'unknown' : 'rejected'; reasons.push(ruleset.rules.some(rule => rule.role === placement.role) ? 'hardpoint_rule_unresolved' : 'role_not_supported'); }
    else {
      const rule = candidates[0];
      if (rule.accepts_types.length && !rule.accepts_types.includes(card.semantic_type)) { state = 'rejected'; reasons.push('semantic_type_rejected'); }
      if (rule.requires_tags.some(tag => !(card.tags || []).includes(tag))) { state = 'rejected'; reasons.push('required_tag_missing'); }
      if (card.source_provider && ruleset.source_versions[card.source_provider] && ruleset.source_versions[card.source_provider] !== card.source_version) { state = 'unknown'; reasons.push('source_version_mismatch'); }
      if (placement.hardpoint && (hardpointUse.get(placement.hardpoint) || 0) > rule.capacity) { state = 'conflicting'; reasons.push('hardpoint_capacity_exceeded'); }
    }
    return Object.freeze({ placement_id: placement.placement_id, card_id: placement.card_id, role: placement.role, hardpoint: placement.hardpoint || null, state, reasons: Object.freeze(reasons), availability: availability(String(placement.card_id), inputs), evidence: Object.freeze(evidence) });
  });
  const recipe = ruleset.recipes.find(item => item.id === input.proposal?.recipe_id) || null;
  const presentRoles = new Set(placements.map(item => item.role));
  const recipeGaps = recipe ? recipe.required_roles.filter(role => !presentRoles.has(role)) : [];
  const substitutes = outcomes.filter(outcome => outcome.state !== 'accepted').map(outcome => ({ placement_id: outcome.placement_id, groups: ruleset.substitutes.filter(group => group.card_ids.includes(String(outcome.card_id)) || group.card_ids.some(id => cards.has(id))) }));
  const counts = Object.fromEntries(CARD_COMPOSITION_RESULT_STATES.map(state => [state, outcomes.filter(outcome => outcome.state === state).length]));
  return Object.freeze({
    ok: true,
    contract_id: 'hapa.card-composition-validation.v1',
    validation_id: `composition-validation:${digest({ ruleset: ruleset.checksum, proposal: input.proposal, inputs: Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, value.checksum])) }).slice(0, 32)}`,
    ruleset: Object.freeze({ id: ruleset.id, version: ruleset.version, checksum: ruleset.checksum, source_versions: ruleset.source_versions }),
    proposal: Object.freeze({ id: String(input.proposal?.id || ''), revision: String(input.proposal?.revision || ''), recipe_id: input.proposal?.recipe_id || null }),
    outcomes: Object.freeze(outcomes),
    counts: Object.freeze(counts),
    recipe: Object.freeze({ id: recipe?.id || null, version: recipe?.version || null, gaps: Object.freeze(recipeGaps), complete: Boolean(recipe) && recipeGaps.length === 0, evidence_refs: Object.freeze([...(recipe?.evidence_refs || [])]) }),
    substitutes: Object.freeze(substitutes),
    inputs,
    input_independence: Object.freeze({ source_collection_is_buyer_deck: false, inventory_is_equipped: false, cart_is_entitlement: false, compatibility_grants_ownership: false }),
    authority_effect: 'none',
    source_mutated: false,
    external_writes: 0
  });
}

export function cardCompositionContract() {
  return Object.freeze({ contract_id: 'hapa.card-composition-validation.v1', result_states: CARD_COMPOSITION_RESULT_STATES, independent_inputs: CARD_COMPOSITION_INPUTS, ruleset_version_required: true, source_versions_required_for_claimed_providers: true, authority_effect: 'none', external_writes: 0 });
}
