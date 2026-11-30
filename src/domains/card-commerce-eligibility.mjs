export const CARD_COMMERCE_ELIGIBILITY_CONTRACT_ID = 'hapa.card-commerce-eligibility.v1';
export const CARD_ELIGIBILITY_STATES = Object.freeze(['source_only','discoverable','equip_only','bundle_included','offer_eligible','unavailable','owned']);

export function normalizeCardEligibility(input = {}) {
  const states = Object.fromEntries(CARD_ELIGIBILITY_STATES.map(key => [key, input.states?.[key] === true]));
  if (!Object.values(states).some(Boolean)) states.source_only = true;
  return Object.freeze({
    contract_id: CARD_COMMERCE_ELIGIBILITY_CONTRACT_ID,
    card_ref: String(input.card_ref || ''),
    states: Object.freeze(states),
    compatibility: Object.freeze({ equip_slots: [...(input.compatibility?.equip_slots || [])], bundle_refs: [...(input.compatibility?.bundle_refs || [])] }),
    discovery: Object.freeze({ title: String(input.discovery?.title || input.card_ref || 'Untitled Card'), form: String(input.discovery?.form || 'unknown'), source_ref: String(input.discovery?.source_ref || '') })
  });
}

export function evaluateCardCommerceEligibility(input = {}) {
  const card = normalizeCardEligibility(input);
  const policy = input.policy || {};
  const evidence = input.evidence || {};
  const reasons = [];
  if (!card.card_ref) reasons.push('missing_card_ref');
  if (!card.states.offer_eligible) reasons.push('state_not_offer_eligible');
  if (card.states.unavailable) reasons.push('state_unavailable');
  if (!policy.id || !Number.isInteger(policy.version) || policy.version < 1) reasons.push('missing_versioned_policy');
  if (!evidence.rights?.rights_owner_ref || !evidence.rights?.evidence_ref) reasons.push('missing_rights_evidence');
  for (const role of ['brand','manufacturer','distributor','seller']) if (!evidence.parties?.[role]?.party_ref || !evidence.parties?.[role]?.evidence_ref) reasons.push(`missing_${role}_evidence`);
  if (!evidence.fulfillment?.mode || !evidence.fulfillment?.delivery_semantics) reasons.push('missing_fulfillment_semantics');
  if (!['fixture_reference','live_integration','production_evidence'].includes(evidence.truth?.class)) reasons.push('missing_offer_truth_label');
  const eligible = reasons.length === 0;
  return Object.freeze({
    ok: true,
    contract_id: CARD_COMMERCE_ELIGIBILITY_CONTRACT_ID,
    card,
    eligible,
    reasons,
    browse_projection: browseCardProjection(card),
    build_projection: buildCardProjection(card),
    offer_preview: eligible ? buildOfferPreview(card, policy, evidence) : null,
    authority_effect: 'none',
    external_writes: 0
  });
}

export function browseCardProjection(cardInput = {}) {
  const card = cardInput.contract_id ? cardInput : normalizeCardEligibility(cardInput);
  return Object.freeze({ card_ref: card.card_ref, title: card.discovery.title, form: card.discovery.form, source_ref: card.discovery.source_ref, states: card.states, commerce: card.states.offer_eligible ? 'eligibility_pending_evidence' : 'no_offer', useful_without_offer: true });
}

export function buildCardProjection(cardInput = {}) {
  const card = cardInput.contract_id ? cardInput : normalizeCardEligibility(cardInput);
  return Object.freeze({ card_ref: card.card_ref, equip_slots: card.compatibility.equip_slots, bundle_refs: card.compatibility.bundle_refs, equip_capable: card.states.equip_only || card.compatibility.equip_slots.length > 0, bundle_capable: card.states.bundle_included || card.compatibility.bundle_refs.length > 0, useful_without_offer: true });
}

function buildOfferPreview(card, policy, evidence) {
  return Object.freeze({
    offer_ref: `hapa://offer-preview/${encodeURIComponent(card.card_ref)}/policy-${policy.version}`,
    card_ref: card.card_ref,
    policy: { id: policy.id, version: policy.version },
    rights_owner_ref: evidence.rights.rights_owner_ref,
    parties: Object.fromEntries(Object.entries(evidence.parties).map(([role,value]) => [role,value.party_ref])),
    fulfillment: structuredClone(evidence.fulfillment),
    truth: structuredClone(evidence.truth),
    status: 'preview_only_requires_governed_offer_write',
    external_writes: 0
  });
}
