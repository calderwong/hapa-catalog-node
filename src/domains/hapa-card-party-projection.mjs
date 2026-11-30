import { createHash } from 'node:crypto';

export const PARTY_ROLES = Object.freeze(['brand', 'manufacturer', 'distributor', 'seller']);
export const PARTY_SURFACES = Object.freeze(['compare', 'cart', 'checkout', 'receipt', 'entitlement', 'static_showcase', 'deck_quote']);
const RESOLUTION_STATES = new Set(['known', 'unknown', 'divergent']);

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
}

function requiredText(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} must be a non-empty string`);
  return value.trim();
}

function evidenceList(value, path) {
  if (!Array.isArray(value) || !value.length) throw new Error(`${path} requires at least one evidence record`);
  return value.map((item, index) => {
    const observed_at = requiredText(item?.observed_at, `${path}[${index}].observed_at`);
    if (!Number.isFinite(Date.parse(observed_at))) throw new Error(`${path}[${index}].observed_at must be an ISO timestamp`);
    return {
      ref: requiredText(item.ref, `${path}[${index}].ref`),
      truth_status: requiredText(item.truth_status, `${path}[${index}].truth_status`),
      observed_at
    };
  });
}

function normalizeCandidates(value, path) {
  if (!Array.isArray(value)) return [];
  return value.map((candidate, index) => ({
    entity_id: requiredText(candidate?.entity_id, `${path}[${index}].entity_id`),
    display_name: requiredText(candidate?.display_name, `${path}[${index}].display_name`),
    evidence: evidenceList(candidate?.evidence, `${path}[${index}].evidence`)
  })).sort((a, b) => a.entity_id.localeCompare(b.entity_id));
}

function normalizeParty(value, path) {
  const state = requiredText(value?.state, `${path}.state`);
  if (!RESOLUTION_STATES.has(state)) throw new Error(`${path}.state must be known, unknown, or divergent`);
  const candidates = normalizeCandidates(value?.candidates, `${path}.candidates`);
  const entity_id = value?.entity_id == null ? null : requiredText(value.entity_id, `${path}.entity_id`);
  const display_name = value?.display_name == null ? null : requiredText(value.display_name, `${path}.display_name`);
  if (state === 'known' && (!entity_id || !display_name || candidates.length)) throw new Error(`${path} known state requires one entity and no candidates`);
  if (state === 'unknown' && (entity_id || display_name || candidates.length)) throw new Error(`${path} unknown state cannot imply an entity`);
  if (state === 'divergent' && (entity_id || display_name || candidates.length < 2)) throw new Error(`${path} divergent state requires at least two candidates and no selected entity`);
  return { state, entity_id, display_name, candidates, evidence: evidenceList(value?.evidence, `${path}.evidence`) };
}

function normalizeEligibility(value) {
  const state = requiredText(value?.state, 'eligibility.state');
  if (!['eligible', 'ineligible', 'unknown'].includes(state)) throw new Error('eligibility.state must be eligible, ineligible, or unknown');
  return {
    state,
    region: requiredText(value.region, 'eligibility.region'),
    channel: requiredText(value.channel, 'eligibility.channel'),
    reasons: [...new Set(value.reasons || [])].map(item => requiredText(item, 'eligibility.reasons[]')).sort(),
    evidence: evidenceList(value.evidence, 'eligibility.evidence')
  };
}

function normalizeAuthorship(value) {
  const state = requiredText(value?.state, 'source_authorship.state');
  if (!RESOLUTION_STATES.has(state)) throw new Error('source_authorship.state must be known, unknown, or divergent');
  const authors = (value.authors || []).map((author, index) => ({
    author_id: requiredText(author?.author_id, `source_authorship.authors[${index}].author_id`),
    display_name: requiredText(author?.display_name, `source_authorship.authors[${index}].display_name`)
  })).sort((a, b) => a.author_id.localeCompare(b.author_id));
  if (state === 'known' && authors.length < 1) throw new Error('known source authorship requires an author');
  if (state === 'unknown' && authors.length) throw new Error('unknown source authorship cannot imply an author');
  if (state === 'divergent' && authors.length < 2) throw new Error('divergent source authorship requires candidates');
  return { state, authors, evidence: evidenceList(value.evidence, 'source_authorship.evidence') };
}

export function createSelectedOfferPartyTruth(input) {
  const roles = {};
  for (const role of PARTY_ROLES) roles[role] = normalizeParty(input?.roles?.[role], `roles.${role}`);
  const truth = {
    contract_id: 'hapa.card-selected-offer-party-truth.v1',
    offer_id: requiredText(input.offer_id, 'offer_id'),
    product_id: requiredText(input.product_id, 'product_id'),
    roles,
    rights_owner: normalizeParty(input.rights_owner, 'rights_owner'),
    eligibility: normalizeEligibility(input.eligibility),
    source_authorship: normalizeAuthorship(input.source_authorship),
    source_mutated: false,
    external_writes: 0
  };
  return structuredClone(truth);
}

export function replacePartyRole(truth, role, nextValue) {
  if (!PARTY_ROLES.includes(role)) throw new Error(`unsupported party role ${role}`);
  const next = structuredClone(truth);
  next.roles[role] = normalizeParty(nextValue, `roles.${role}`);
  return createSelectedOfferPartyTruth(next);
}

export function projectSelectedOfferPartyTruth(truthInput, { surface, projected_at = '2026-07-10T00:00:00.000Z' } = {}) {
  if (!PARTY_SURFACES.includes(surface)) throw new Error(`unsupported party projection surface ${surface}`);
  if (!Number.isFinite(Date.parse(projected_at))) throw new Error('projected_at must be an ISO timestamp');
  const truth = createSelectedOfferPartyTruth(truthInput);
  const historical = ['receipt', 'entitlement', 'deck_quote'].includes(surface);
  const projection = {
    contract_id: 'hapa.card-selected-offer-party-projection.v1',
    projection_id: `party-projection:${digest([truth.offer_id, surface, projected_at]).slice(0, 32)}`,
    surface,
    selected_offer: { offer_id: truth.offer_id, product_id: truth.product_id },
    roles: structuredClone(truth.roles),
    rights_owner: structuredClone(truth.rights_owner),
    eligibility: structuredClone(truth.eligibility),
    source_authorship: structuredClone(truth.source_authorship),
    projected_at,
    immutable_snapshot: historical,
    source_mutated: false,
    external_writes: 0
  };
  projection.truth_checksum = digest({ ...projection, projection_id: undefined, truth_checksum: undefined });
  return projection;
}

export function buildPartyCompareProjection(truthInputs, { projected_at = '2026-07-10T00:00:00.000Z' } = {}) {
  const offers = truthInputs.map(truth => projectSelectedOfferPartyTruth(truth, { surface: 'compare', projected_at }));
  const facets = [...PARTY_ROLES, 'rights_owner', 'eligibility', 'source_authorship'];
  const rows = facets.map(facet => {
    const values = offers.map(offer => facet === 'eligibility' || facet === 'source_authorship' || facet === 'rights_owner' ? offer[facet] : offer.roles[facet]);
    return { facet, values, differs: new Set(values.map(value => JSON.stringify(stable(value)))).size > 1 };
  });
  return { contract_id: 'hapa.card-party-compare.v1', offers, rows, external_writes: 0 };
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function partyLabel(party) {
  if (party.state === 'known') return party.display_name;
  if (party.state === 'unknown') return 'Unknown';
  return `Divergent: ${party.candidates.map(candidate => candidate.display_name).join(' / ')}`;
}

export function renderPartyProvenanceStatic(truthInput, { projected_at = '2026-07-10T00:00:00.000Z' } = {}) {
  const projection = projectSelectedOfferPartyTruth(truthInput, { surface: 'static_showcase', projected_at });
  const roleRows = PARTY_ROLES.map(role => `<li data-party-role="${role}"><strong>${role[0].toUpperCase() + role.slice(1)}</strong><span>${escapeHtml(partyLabel(projection.roles[role]))}</span><time datetime="${escapeHtml(projection.roles[role].evidence[0].observed_at)}">${escapeHtml(projection.roles[role].evidence[0].observed_at)}</time></li>`).join('');
  return `<section class="party-provenance-plate" data-offer-id="${escapeHtml(projection.selected_offer.offer_id)}"><h2>Selected offer custody</h2><ul>${roleRows}<li data-party-role="rights_owner"><strong>Rights owner</strong><span>${escapeHtml(partyLabel(projection.rights_owner))}</span><time datetime="${escapeHtml(projection.rights_owner.evidence[0].observed_at)}">${escapeHtml(projection.rights_owner.evidence[0].observed_at)}</time></li></ul><p data-eligibility="${projection.eligibility.state}">Eligibility: ${escapeHtml(projection.eligibility.state)}</p><p data-source-authorship="${projection.source_authorship.state}">Source authorship: ${escapeHtml(projection.source_authorship.authors.map(author => author.display_name).join(', ') || 'Unknown')}</p></section>`;
}

export function exportDeckQuotePartyTruth({ quote_id, deck_id, selections, exported_at = '2026-07-10T00:00:00.000Z' }) {
  const offers = selections.map(selection => ({
    quantity: Number(selection.quantity || 1),
    party_truth: projectSelectedOfferPartyTruth(selection.party_truth, { surface: 'deck_quote', projected_at: exported_at })
  }));
  if (offers.some(item => !Number.isSafeInteger(item.quantity) || item.quantity < 1)) throw new Error('Deck quote quantities must be positive integers');
  const quote = {
    contract_id: 'hapa.deck-quote-party-truth.v1',
    quote_id: requiredText(quote_id, 'quote_id'),
    deck_id: requiredText(deck_id, 'deck_id'),
    exported_at,
    offers,
    source_mutated: false,
    external_writes: 0
  };
  return { ...quote, quote_checksum: digest(quote) };
}
