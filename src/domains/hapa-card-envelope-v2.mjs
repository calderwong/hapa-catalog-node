export const CARD_SCHEMA_KINDS = Object.freeze([
  'avatar',
  'item',
  'object',
  'scene',
  'place',
  'episode',
  'volume',
  'tarot_card',
  'song',
  'set',
  'deck',
  'skill',
  'node',
  'quest',
  'protocol',
  'media_derivative',
  'pointer',
  'unknown'
]);

export const CARD_COMMERCE_MODES = Object.freeze([
  'browse_only',
  'equip_only',
  'bundled_asset',
  'separately_offerable'
]);

export const CARD_FORMATION_GRADES = Object.freeze([
  'raw',
  'forming',
  'formed',
  'refined',
  'masterwork',
  'unknown',
  'not_applicable'
]);

function uniqueStrings(values = []) {
  return [...new Set(values.map(value => String(value).trim()).filter(Boolean))].sort();
}

function nullableString(value) {
  if (value === undefined || value === null || value === '') return null;
  return String(value);
}

function reference(value) {
  return {
    id: String(value.id),
    provider_id: nullableString(value.provider_id),
    relationship: nullableString(value.relationship),
    truth_status: value.truth_status || 'source_backed'
  };
}

export function createCardEnvelopeV2(input) {
  const schemaKind = CARD_SCHEMA_KINDS.includes(input.schema_kind) ? input.schema_kind : 'unknown';
  const commerceMode = CARD_COMMERCE_MODES.includes(input.commerce_mode) ? input.commerce_mode : 'browse_only';
  const formationGrade = CARD_FORMATION_GRADES.includes(input.formation_grade) ? input.formation_grade : 'unknown';
  const sourceRecordId = String(input.source_record_id || input.product_id);
  const productId = String(input.product_id);
  return {
    schema_version: 'hapa.card-catalog-product.v2',
    identity: {
      product_id: productId,
      source_record_id: sourceRecordId,
      name: String(input.name || sourceRecordId),
      aliases: uniqueStrings(input.aliases),
      legacy_v1: input.legacy_v1 ? {
        product_id: String(input.legacy_v1.product_id),
        sku_id: String(input.legacy_v1.sku_id),
        sku: String(input.legacy_v1.sku)
      } : null
    },
    source: {
      provider_id: String(input.provider_id || 'provider:unknown'),
      source_family: String(input.source_family || 'unknown'),
      native_schema: String(input.native_schema || 'unknown'),
      native_path: nullableString(input.native_path),
      source_role: input.source_role || 'system_of_record'
    },
    classification: {
      schema_kind: schemaKind,
      semantic_type: String(input.semantic_type || schemaKind),
      media_subtype: nullableString(input.media_subtype)
    },
    truth: {
      canon: {
        state: input.canon_state || 'unknown',
        evidence: uniqueStrings(input.canon_evidence)
      },
      formation: {
        grade: formationGrade,
        evidence: uniqueStrings(input.formation_evidence)
      },
      declared_rarity: {
        label: nullableString(input.declared_rarity),
        declared_by: nullableString(input.rarity_declared_by)
      }
    },
    evolution: {
      state: input.evolution_state || 'stable',
      forge_state: input.forge_state || 'unforged',
      edition: nullableString(input.edition),
      revision: nullableString(input.revision)
    },
    relationships: {
      parents: (input.parents || []).map(reference),
      children: (input.children || []).map(reference),
      assets: (input.assets || []).map(reference),
      derived_from: (input.derived_from || []).map(reference)
    },
    collections: {
      source_sets: uniqueStrings(input.source_sets),
      buyer_decks: uniqueStrings(input.buyer_decks)
    },
    commerce: {
      mode: commerceMode,
      separately_offerable: commerceMode === 'separately_offerable',
      equip_eligible: commerceMode === 'equip_only' || Boolean(input.equip_eligible),
      availability_state: input.availability_state || 'unknown',
      offer_ids: uniqueStrings(input.offer_ids)
    },
    provenance: {
      truth_status: input.truth_status || 'source_backed',
      source_fingerprint: nullableString(input.source_fingerprint),
      observed_at: nullableString(input.observed_at),
      source_mutated: false
    }
  };
}

export function projectV1ProductToCardEnvelopeV2(record, overrides = {}) {
  if (record?.schema_version !== 'hapa.card-catalog-product.v1') throw new Error('Expected hapa.card-catalog-product.v1 record.');
  const { product, sku, provenance } = record;
  if (product.product_id !== sku.product_id) throw new Error('v1 product and SKU identities disagree.');
  const pointer = provenance.source_contract === 'hapa_dev_proto_card_pointer';
  const schemaKind = pointer ? 'pointer' : product.product_class === 'avatar_card' ? 'avatar' : 'protocol';
  return createCardEnvelopeV2({
    product_id: product.product_id,
    source_record_id: product.source_card_id,
    name: product.name,
    aliases: product.aliases,
    legacy_v1: { product_id: product.product_id, sku_id: sku.sku_id, sku: sku.sku },
    provider_id: `provider:${product.source_family.replaceAll('_', '-')}`,
    source_family: product.source_family,
    native_schema: provenance.source_contract,
    native_path: provenance.source_path,
    schema_kind: schemaKind,
    semantic_type: product.attributes?.card_type || product.product_class,
    declared_rarity: product.attributes?.rarity,
    rarity_declared_by: product.attributes?.rarity ? product.source_family : null,
    canon_state: 'unknown',
    formation_grade: 'unknown',
    commerce_mode: 'separately_offerable',
    availability_state: sku.status === 'active' ? 'available' : 'unavailable',
    truth_status: provenance.truth_status,
    source_fingerprint: provenance.source_fingerprint,
    observed_at: provenance.observed_at,
    ...overrides
  });
}

export function validateCardEnvelopeV2(record) {
  const errors = [];
  if (record?.schema_version !== 'hapa.card-catalog-product.v2') errors.push('schema_version must be hapa.card-catalog-product.v2.');
  if (!record?.identity?.product_id) errors.push('identity.product_id is required.');
  if (!record?.identity?.source_record_id) errors.push('identity.source_record_id is required.');
  if (!record?.source?.provider_id || !record?.source?.source_family || !record?.source?.native_schema) errors.push('source provider, family, and native schema are required.');
  if (!CARD_SCHEMA_KINDS.includes(record?.classification?.schema_kind)) errors.push('classification.schema_kind is unsupported.');
  if (!record?.classification?.semantic_type) errors.push('classification.semantic_type is required.');
  if (!CARD_FORMATION_GRADES.includes(record?.truth?.formation?.grade)) errors.push('truth.formation.grade is unsupported.');
  if (!['unknown', 'not_applicable'].includes(record?.truth?.formation?.grade) && !record?.truth?.formation?.evidence?.length) errors.push('evidence-derived formation grades require evidence.');
  if (record?.truth?.declared_rarity?.label !== null && !record?.truth?.declared_rarity?.declared_by) errors.push('declared rarity requires its declaration source.');
  if (!CARD_COMMERCE_MODES.includes(record?.commerce?.mode)) errors.push('commerce.mode is unsupported.');
  if (record?.commerce?.separately_offerable !== (record?.commerce?.mode === 'separately_offerable')) errors.push('commerce.separately_offerable must agree with commerce.mode.');
  if (record?.identity?.legacy_v1 && record.identity.legacy_v1.product_id !== record.identity.product_id) errors.push('legacy v1 product identity was re-keyed.');
  if (record?.provenance?.source_mutated !== false) errors.push('provenance.source_mutated must be false.');
  return { ok: errors.length === 0, errors };
}
