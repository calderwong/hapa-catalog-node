export const CARD_MULTIVERSE_QUERY_AXES = Object.freeze(['source', 'schema_kind', 'semantic_type', 'canon', 'formation', 'run', 'collection', 'hardpoint', 'relationship', 'history', 'media_role', 'commerce_state']);
export const CARD_QUERY_ABSENCE_STATES = Object.freeze(['missing', 'not_applicable', 'unresolved', 'unauthorized', 'unsupported']);

const statusToken = status => CARD_QUERY_ABSENCE_STATES.includes(status) ? `@${status}` : null;
const strings = value => {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (typeof value === 'object') {
    const token = statusToken(value.status);
    if (token) return [token];
    return strings(value.id ?? value.value ?? value.type ?? value.name);
  }
  return [String(value)];
};
const unique = values => [...new Set(values.filter(Boolean))].sort();
const path = (value, keys) => keys.reduce((current, key) => current?.[key], value);

function axisValues(card, axis) {
  const direct = card.query_axes?.[axis];
  if (direct !== undefined) return normalizeAxis(direct);
  const selectors = {
    source: [card.source_family, path(card, ['source', 'family']), path(card, ['source', 'provider_id'])],
    schema_kind: [path(card, ['source', 'schema_kind']), path(card, ['attributes', 'source_schema_version']), card.schema_kind],
    semantic_type: [path(card, ['classification', 'semantic_type']), card.semantic_type, path(card, ['taxonomy', 'product_class']), card.product_class, path(card, ['taxonomy', 'primary_category'])],
    canon: [path(card, ['canon', 'state']), card.canon_state, card.canon],
    formation: [path(card, ['formation', 'state']), card.formation_state, card.formation],
    run: [path(card, ['forge', 'run_id']), card.run_id, card.run],
    collection: [card.collections, card.groups?.map(group => group.group_id), path(card, ['collections', 'source_sets']), path(card, ['collections', 'buyer_decks'])],
    hardpoint: [card.hardpoints, card.compatibility?.map(row => row.hardpoint || row.slot_id)],
    relationship: [card.relationships?.map(edge => edge.type)],
    history: [card.history?.events?.map(event => event.event_type), card.history_types],
    media_role: [card.media?.map(asset => asset.role || asset.media_role || asset.media_type), inventoryMedia(card.inventory)],
    commerce_state: [card.commerce_state, path(card, ['eligibility', 'state']), card.stock_state, commerceBehavior(card)]
  };
  const values = unique((selectors[axis] || []).flatMap(strings));
  return values.length ? values : [`@${defaultAbsence(card, axis)}`];
}

function normalizeAxis(value) {
  const values = unique(strings(value));
  return values.length ? values : ['@missing'];
}

function inventoryMedia(inventory = {}) {
  return ['image', 'video', 'model', 'audio', 'document', 'other'].filter(type => Number(inventory?.[type] || 0) > 0);
}

function commerceBehavior(card) {
  if (card.static_behavior) return card.static_behavior;
  if (card.offers?.length) return 'dynamic_available';
  if (card.compatibility?.length || card.hardpoints?.length) return 'equip_only';
  return 'source_only';
}

function defaultAbsence(card, axis) {
  const declared = card.absence_states?.[axis];
  if (CARD_QUERY_ABSENCE_STATES.includes(declared)) return declared;
  if (axis === 'hardpoint' && !['avatar_card', 'item_card', 'skill_card', 'protocol_card'].includes(card.product_class || card.card_type)) return 'not_applicable';
  return 'missing';
}

function requested(options, axis) {
  const value = options[axis];
  if (value == null || value === '') return [];
  return unique(String(value).split(',').map(part => part.trim()).filter(Boolean).map(part => CARD_QUERY_ABSENCE_STATES.includes(part) ? `@${part}` : part));
}

function textMatch(card, query) {
  if (!query) return true;
  const haystack = [card.id, card.product_id, card.title, card.name, card.description, ...(card.aliases || [])].join(' ').toLowerCase();
  return haystack.includes(query.toLowerCase());
}

export function normalizeCardQuery(options = {}) {
  const normalized = { q: String(options.q || options.query || '').trim() };
  for (const axis of CARD_MULTIVERSE_QUERY_AXES) {
    const values = requested(options, axis);
    if (values.length) normalized[axis] = values.join(',');
  }
  normalized.view = ['grid', 'list'].includes(options.view) ? options.view : 'grid';
  if (options.selected) normalized.selected = String(options.selected);
  return normalized;
}

export function serializeCardQuery(options = {}) {
  const normalized = normalizeCardQuery(options);
  const params = new URLSearchParams();
  for (const key of ['q', ...CARD_MULTIVERSE_QUERY_AXES, 'view', 'selected']) if (normalized[key]) params.set(key, normalized[key]);
  return `?${params.toString()}`;
}

export function parseCardQuery(value = '') {
  const params = value instanceof URLSearchParams ? value : new URLSearchParams(String(value).replace(/^\?/, ''));
  return normalizeCardQuery(Object.fromEntries(params));
}

export function queryHapaCardMultiverse(cards, options = {}) {
  const query = normalizeCardQuery(options);
  const enriched = cards.map(card => ({ ...card, id: card.id || card.product_id, query_axes: Object.fromEntries(CARD_MULTIVERSE_QUERY_AXES.map(axis => [axis, axisValues(card, axis)])), static_behavior: commerceBehavior(card) }));
  const items = enriched.filter(card => textMatch(card, query.q) && CARD_MULTIVERSE_QUERY_AXES.every(axis => {
    const wanted = requested(query, axis);
    return !wanted.length || wanted.some(value => card.query_axes[axis].includes(value));
  }));
  const facets = {};
  for (const axis of CARD_MULTIVERSE_QUERY_AXES) {
    const counts = {};
    const represented = new Set();
    for (const card of items) for (const value of card.query_axes[axis]) { counts[value] = (counts[value] || 0) + 1; represented.add(card.id); }
    facets[axis] = { values: Object.fromEntries(Object.entries(counts).filter(([key]) => !key.startsWith('@')).sort()), states: Object.fromEntries(CARD_QUERY_ABSENCE_STATES.map(state => [state, counts[`@${state}`] || 0])), represented_ids: represented.size, total_items: items.length, reconciled: represented.size === items.length };
  }
  const selected = query.selected ? items.find(card => card.id === query.selected) || null : null;
  return {
    ok: true,
    contract: 'hapa.card-multiverse-query.v2',
    query,
    canonical_href: serializeCardQuery(query),
    total: items.length,
    items,
    facets,
    selected,
    selection_state: query.selected ? selected ? 'resolved' : 'unresolved' : 'not_applicable',
    static_truth: { mode: 'read_only', dynamic_available: 'preview_only_no_checkout', source_only: 'browse_evidence_only', equip_only: 'local_proposal_only' },
    truth_class: 'derived_from_source_aware_card_projection',
    external_writes: 0
  };
}

export function cardQueryError(kind, detail = {}) {
  if (!CARD_QUERY_ABSENCE_STATES.includes(kind)) throw new Error(`Unsupported Card query error kind: ${kind}`);
  return Object.freeze({ ok: false, error: { kind, code: `card_query_${kind}`, message: detail.message || `Card query ${kind.replace('_', ' ')}.`, axis: detail.axis || null, value: detail.value || null, retryable: ['unresolved', 'unauthorized'].includes(kind) }, external_writes: 0 });
}

export function cardMultiverseQueryContract() {
  return Object.freeze({ contract: 'hapa.card-multiverse-query.v2', axes: CARD_MULTIVERSE_QUERY_AXES, absence_states: CARD_QUERY_ABSENCE_STATES, views: ['grid', 'list'], representations: ['Visual', 'Narrative', 'Table', 'JSON', 'Explain'], static_mode: 'read_only', external_writes: 0 });
}
