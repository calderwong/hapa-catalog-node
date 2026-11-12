export const THE_HAPA_PROTOCOL_ENTITY_ID = 'entity:the-hapa-protocol';
export const REQUIRED_OFFER_ROLES = Object.freeze(['brand', 'manufacturer', 'distributor', 'seller']);

export const THE_HAPA_PROTOCOL_ENTITY = Object.freeze({
  entity_id: THE_HAPA_PROTOCOL_ENTITY_ID,
  display_name: 'The Hapa Protocol',
  legal_name: null,
  entity_kind: 'protocol',
  status: 'active',
  identifiers: { slug: 'the-hapa-protocol' },
  contact_refs: [],
  attributes: {},
  provenance: {
    truth_status: 'operator_asserted',
    source: 'user-request-2026-07-10',
    observed_at: null
  }
});

const CATEGORY_BASE_PRICE_MINOR = Object.freeze({
  rules: 1200,
  concepts: 1000,
  entities: 1600,
  protocols: 1800,
  systems: 2200,
  processes: 1500,
  tools_and_mechanisms: 2000,
  artifacts_and_world: 2500,
  quests_and_missions: 1400,
  nodes: 3000,
  avatars: 3500,
  tarot: 900,
  songs: 700,
  uncategorized: 800
});

const SOURCE_FAMILY_GROUP_LABEL = Object.freeze({
  hapa_dev_proto: 'Hapa Dev Proto Cards',
  hapa_avatar_builder: 'Hapa Avatar Builder Cards',
  hapa_avatar_builder_tarot: 'Hapa Tarot Cards',
  hapa_avatar_builder_song: 'Hapa Song Cards'
});

function slug(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function code(value) {
  return slug(value).toUpperCase();
}

function assignmentId(offerId, role) {
  return `assignment:${offerId}:${role}`;
}

export function buildHapaProtocolEntityGraph(products = [], offers = []) {
  const productRights = products.map(record => {
    const product = record.product || record;
    return {
      right_id: `right:${product.product_id}:rights-owner`,
      product_id: product.product_id,
      entity_id: THE_HAPA_PROTOCOL_ENTITY_ID,
      right_type: 'rights_owner',
      status: 'active',
      effective_from: null,
      effective_to: null,
      territories: ['GLOBAL'],
      provenance: { truth_status: 'operator_asserted', source: 'user-request-2026-07-10' }
    };
  }).sort((a, b) => a.right_id.localeCompare(b.right_id));

  const offerPartyAssignments = offers.flatMap(offer => REQUIRED_OFFER_ROLES.map(role => ({
    assignment_id: assignmentId(offer.offer_id, role),
    offer_id: offer.offer_id,
    role,
    entity_id: THE_HAPA_PROTOCOL_ENTITY_ID,
    status: 'active',
    effective_from: null,
    effective_to: null,
    territories: [...offer.territories],
    channels: [offer.channel.channel_id],
    provenance: { truth_status: 'operator_asserted', source: 'user-request-2026-07-10' }
  }))).sort((a, b) => a.assignment_id.localeCompare(b.assignment_id));

  return {
    schema_version: 'hapa.card-commerce-parties.v1',
    entities: [{ ...THE_HAPA_PROTOCOL_ENTITY, identifiers: { ...THE_HAPA_PROTOCOL_ENTITY.identifiers }, contact_refs: [], attributes: {}, provenance: { ...THE_HAPA_PROTOCOL_ENTITY.provenance } }],
    product_rights: productRights,
    offer_party_assignments: offerPartyAssignments
  };
}

export function fixturePriceForProduct(productRecord, inventoryRecord) {
  const product = productRecord.product || productRecord;
  const category = product.taxonomy?.primary_category || 'uncategorized';
  const baseMinor = CATEGORY_BASE_PRICE_MINOR[category] ?? CATEGORY_BASE_PRICE_MINOR.uncategorized;
  const inventoryUnits = Number(inventoryRecord?.pool?.total_units || 0);
  const mediaBonusMinor = Math.min(inventoryUnits * 25, 2500);
  const individualMinor = baseMinor + mediaBonusMinor;
  return {
    rule_id: 'hapa-card-fixture-price-v1',
    category,
    base_minor: baseMinor,
    media_bonus_minor: mediaBonusMinor,
    individual_minor: individualMinor,
    team_minor: individualMinor * 3
  };
}

function offerFor({ productRecord, inventoryRecord, profile, amountMinor }) {
  const product = productRecord.product;
  const sku = productRecord.sku;
  const offerId = `offer:${product.product_id}:${profile.slug}`;
  const availableUnits = Number(inventoryRecord?.pool?.total_units || 0);
  const licenseType = profile.slug === 'individual' ? 'individual' : 'team';
  return {
    schema_version: 'hapa.card-commerce-offer.v1',
    offer_id: offerId,
    offer_code: `HOFFER-${code(product.source_family)}-${code(product.source_card_id)}-${code(profile.slug)}`,
    product_id: product.product_id,
    sku_id: sku.sku_id,
    offer_type: profile.offer_type,
    status: 'active',
    channel: { channel_id: 'hapa-direct', channel_type: 'direct' },
    price: {
      currency: 'USD',
      amount_minor: amountMinor,
      compare_at_minor: null,
      price_type: 'one_time',
      billing_interval: 'none',
      truth_status: 'fixture_reference',
      rule_id: 'hapa-card-fixture-price-v1',
      observed_at: null
    },
    license_terms: {
      license_id: `license:hapa-card:${profile.slug}:v1`,
      license_type: licenseType,
      seat_count: profile.seats,
      commercial_use: false,
      transferable: false,
      usage_scope: ['catalog-demonstration', 'hapa-protocol-development'],
      term_days: null,
      terms_ref: 'docs/HAPA_CARD_OFFER_AND_PRICING_CONTRACT.md'
    },
    inventory: {
      pool_id: inventoryRecord.pool.pool_id,
      allocation_mode: 'shared_product_media_pool',
      availability_status: availableUnits > 0 ? 'in_stock' : 'out_of_stock',
      available_units: availableUnits,
      observed_at: null
    },
    party_assignment_ids: Object.fromEntries(REQUIRED_OFFER_ROLES.map(role => [role, assignmentId(offerId, role)])),
    territories: ['GLOBAL'],
    valid_from: null,
    valid_to: null,
    attributes: { fixture_profile: profile.slug },
    provenance: {
      truth_status: 'fixture_reference',
      source: 'hapa-card-fixture-price-v1',
      generated_by: 'hapa-card-catalog-generator',
      generated_at: null
    }
  };
}

export function buildFixtureOffers(products = [], inventory = []) {
  const inventoryByProduct = new Map(inventory.map(record => [record.pool.product_id, record]));
  const profiles = [
    { slug: 'individual', offer_type: 'individual_license', seats: 1 },
    { slug: 'team', offer_type: 'team_license', seats: 5 }
  ];
  return products.flatMap(productRecord => {
    const inventoryRecord = inventoryByProduct.get(productRecord.product.product_id);
    if (!inventoryRecord) throw new Error(`Missing inventory pool for ${productRecord.product.product_id}`);
    const pricing = fixturePriceForProduct(productRecord, inventoryRecord);
    return profiles.map(profile => offerFor({
      productRecord,
      inventoryRecord,
      profile,
      amountMinor: profile.slug === 'individual' ? pricing.individual_minor : pricing.team_minor
    }));
  }).sort((a, b) => a.offer_id.localeCompare(b.offer_id));
}

function createGroup(groupId, label, groupType, members, reason) {
  return {
    schema_version: 'hapa.card-product-group.v1',
    group_id: groupId,
    label,
    group_type: groupType,
    status: 'active',
    memberships: [...members].sort().map(productId => ({
      product_id: productId,
      reason,
      provenance: { truth_status: 'derived_from_source', source: 'hapa-card-taxonomy-2026-07-10' }
    })),
    provenance: { truth_status: 'derived_from_source', source: 'hapa-card-catalog-generator' }
  };
}

export function buildProductGroups(products = [], inventory = []) {
  const inventoryByProduct = new Map(inventory.map(record => [record.pool.product_id, record]));
  const buckets = new Map();
  const labels = new Map();
  const types = new Map();
  const reasons = new Map();
  const add = (id, label, type, productId, reason) => {
    if (!buckets.has(id)) buckets.set(id, new Set());
    buckets.get(id).add(productId);
    labels.set(id, label);
    types.set(id, type);
    reasons.set(id, reason);
  };

  for (const record of products) {
    const product = record.product;
    const taxonomy = product.taxonomy;
    const inv = inventoryByProduct.get(product.product_id);
    add(`group:source:${slug(product.source_family)}`, SOURCE_FAMILY_GROUP_LABEL[product.source_family] || 'Hapa Avatar Builder Cards', 'source_family', product.product_id, `Source family ${product.source_family}`);
    add(`group:category:${slug(taxonomy.primary_category)}`, taxonomy.primary_category.replaceAll('_', ' '), 'category', product.product_id, `Primary category ${taxonomy.primary_category}`);
    for (const topic of taxonomy.topics || []) add(`group:topic:${slug(topic)}`, topic, 'topic', product.product_id, `Taxonomy topic ${topic}`);
    for (const team of taxonomy.facets?.team || []) add(`group:team:${slug(team)}`, team, 'team', product.product_id, `Avatar team ${team}`);
    if (inv.pool.total_units === 0) add('collection:zero-stock', 'Zero Media Inventory', 'collection', product.product_id, 'Product has zero accepted media units');
    if (inv.pool.total_units >= 10) add('collection:media-rich', 'Media Rich Cards', 'collection', product.product_id, 'Product has at least ten accepted media units');
    if (inv.pool.buckets.video > 0) add('collection:motion-ready', 'Motion Ready Cards', 'collection', product.product_id, 'Product has at least one accepted video unit');
    if (inv.pool.buckets.model > 0) add('collection:model-ready', '3D Model Ready Cards', 'collection', product.product_id, 'Product has at least one accepted model unit');
  }

  return [...buckets].map(([id, members]) => createGroup(id, labels.get(id), types.get(id), members, reasons.get(id))).sort((a, b) => a.group_id.localeCompare(b.group_id));
}
