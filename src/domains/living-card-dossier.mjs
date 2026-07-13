export const LIVING_CARD_FORMS = Object.freeze(['avatar','item','scene','tarot','hell_week','set_deck','song','unknown']);

const CHAPTERS = Object.freeze({
  avatar: ['identity','traits','skills','equip_hardpoints','appearances'],
  item: ['identity','item_class','properties','equip_compatibility','crafting'],
  scene: ['identity','setting','cast','sequence','world_links'],
  tarot: ['identity','arcana','orientation','correspondences','deck_membership'],
  hell_week: ['identity','challenge','run_history','wiki_media','extractions'],
  set_deck: ['identity','membership','roles','rules','revision'],
  song: ['identity','credits','stems','duration','linked_scenes'],
  unknown: ['identity','source_fields','unresolved_classification']
});

const text = value => String(value ?? '').trim();
const list = value => Array.isArray(value) ? value : [];
const token = card => [card.semantic_type, card.form, card.product_class, card.taxonomy?.primary_category, card.taxonomy?.source_family, card.name].map(text).join(' ').toLowerCase();

export function livingCardForm(card = {}) {
  const value = token(card);
  if (/hell[ _-]?week/.test(value)) return 'hell_week';
  if (/avatar|character|phamili/.test(value)) return 'avatar';
  if (/tarot|arcana/.test(value)) return 'tarot';
  if (/scene|world|setting|episode/.test(value)) return 'scene';
  if (/\bdeck\b|\bset\b|collection/.test(value)) return 'set_deck';
  if (/song|music|audio|stem/.test(value)) return 'song';
  if (/item|relic|artifact|weapon|wardrobe|prop/.test(value)) return 'item';
  return 'unknown';
}

function state(value, fallback = 'not_observed') { return value === null || value === undefined || value === '' ? fallback : 'observed'; }
function ref(value, kind) { return value ? { ref: text(value), state: 'resolved' } : { ref: null, state: `no_${kind}` }; }

export function buildLivingCardDossier(card = {}, options = {}) {
  const form = livingCardForm(card);
  const relationships = list(options.relationships ?? card.relationships).map(edge => ({
    type: text(edge.type || edge.relationship || 'untyped'),
    from: text(edge.from || edge.source || edge.from_product_id),
    to: text(edge.to || edge.target || edge.to_product_id),
    truth_class: text(edge.truth_class || edge.evidence?.truth_status || 'unknown'),
    resolution_state: text(edge.resolution_state || 'resolved')
  }));
  const history = list(card.history ?? card.evolution?.history).map((event, index) => ({
    id: text(event.id || event.event_id || `history-${index + 1}`),
    at: text(event.at || event.observed_at || event.created_at),
    action: text(event.action || event.type || event.state || 'observed'),
    truth_class: text(event.truth_class || event.truth_status || 'unknown')
  }));
  const media = list(card.media).map(asset => ({
    id: text(asset.media_id || asset.id),
    type: text(asset.media_type || asset.type || 'unknown'),
    parent_asset_id: text(asset.lineage?.parent_media_id || asset.parent_asset_id) || null,
    truth_class: text(asset.provenance?.truth_status || asset.truth_status || 'unknown'),
    state: text(asset.preview_state || 'source_asset')
  }));
  const skills = list(card.skills ?? card.attributes?.skills);
  const hardpoints = list(card.hardpoints ?? card.compatibility?.hardpoints);
  const memberships = list(card.collections ?? card.memberships);
  const offers = list(card.offers);
  const availableOffer = offers.find(offer => offer.availability?.status !== 'out_of_stock');
  return Object.freeze({
    contract_id: 'hapa.living-card-dossier.v1',
    identity: {
      product_id: text(card.product_id || card.card_id || card.id) || null,
      title: text(card.name || card.title) || 'Untitled Card',
      form,
      source_family: text(card.source_family || card.taxonomy?.source_family) || 'unknown_source',
      schema: text(card.native_schema || card.schema_kind || card.schema_version) || 'schema_not_observed',
      canon: text(card.canon_state || card.truth?.canon?.state) || 'canon_not_observed',
      root: ref(card.root_id || card.relationships?.root_id, 'root'),
      parent: ref(card.parent_id || card.relationships?.parent_id, 'parent')
    },
    chapters: CHAPTERS[form],
    source_native: {
      skills: { state: state(card.skills ?? card.attributes?.skills), count: skills.length, values: skills },
      hardpoints: { state: state(card.hardpoints ?? card.compatibility?.hardpoints), count: hardpoints.length, values: hardpoints },
      fields: card.source_native_fields && typeof card.source_native_fields === 'object' ? card.source_native_fields : {},
      fields_state: state(card.source_native_fields)
    },
    lineage: { state: relationships.length ? 'observed' : 'no_typed_edges_observed', edges: relationships },
    chronology: { state: history.length ? 'observed' : 'history_not_observed', events: history },
    assets: { state: media.length ? 'observed' : 'no_assets_observed', records: media, branches: media.filter(asset => asset.parent_asset_id).length },
    compatibility: { state: hardpoints.length ? 'observed' : 'compatibility_not_observed', hardpoints },
    membership: { state: memberships.length ? 'observed' : 'membership_not_observed', records: memberships },
    commerce: { state: availableOffer ? 'eligible_offer_observed' : offers.length ? 'no_available_offer' : 'not_commerce_projected', offer_count: offers.length, selected_offer_id: availableOffer?.offer_id || null },
    truth: { mixed: new Set(media.map(asset => asset.truth_class).filter(Boolean)).size > 1, unknowns_are_explicit: true, recommendations_are_not_lineage: true },
    effects: { source_mutated: false, external_writes: 0 }
  });
}
