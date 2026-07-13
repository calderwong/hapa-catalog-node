import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createCardEnvelopeV2 } from './hapa-card-envelope-v2.mjs';
import { DEFAULT_CARD_MULTIVERSE_PATHS } from './hapa-card-multiverse-census.mjs';

const PRIVATE_FIELD = /(mind|journal|note|prompt|path|contact)/i;
const LOCAL_PATH = /(?:\/Users\/|[A-Za-z]:\\|file:\/\/)/i;

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

function digest(value) {
  return sha256(JSON.stringify(stable(value)));
}

function strings(values) {
  return [...new Set((Array.isArray(values) ? values : []).map(value => String(value).trim()).filter(Boolean))].sort();
}

function safeScalar(value) {
  if (typeof value === 'string' && LOCAL_PATH.test(value)) return null;
  return value === undefined ? null : value;
}

function safeObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (PRIVATE_FIELD.test(key)) continue;
    if (typeof item === 'string') {
      if (!LOCAL_PATH.test(item)) result[key] = item;
    } else if (Array.isArray(item)) {
      result[key] = item.map(entry => typeof entry === 'object' ? safeObject(entry) : safeScalar(entry)).filter(entry => entry !== null);
    } else if (item && typeof item === 'object') result[key] = safeObject(item);
    else if (item !== undefined) result[key] = item;
  }
  return result;
}

function histogram(values) {
  const counts = {};
  for (const value of values) counts[String(value || 'unknown')] = (counts[String(value || 'unknown')] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
}

function unsafeFields(record, prefix = '') {
  const fields = [];
  if (!record || typeof record !== 'object') return fields;
  for (const [key, value] of Object.entries(record)) {
    const field = prefix ? `${prefix}.${key}` : key;
    if (PRIVATE_FIELD.test(key)) {
      fields.push({ field, reason_code: key.toLowerCase().includes('path') ? 'local_path_prohibited' : 'private_buyer_field_prohibited' });
      continue;
    }
    if (typeof value === 'string' && LOCAL_PATH.test(value)) fields.push({ field, reason_code: 'local_path_prohibited' });
    else if (value && typeof value === 'object') fields.push(...unsafeFields(value, field));
  }
  return fields;
}

function assetProjection(asset) {
  const metadata = asset.metadata || {};
  return {
    asset_id: String(asset.id || ''),
    name: String(asset.name || asset.title || ''),
    media_type: String(asset.type || metadata.mimeType?.split('/')[0] || 'unknown'),
    state: String(asset.state || 'unknown'),
    requirement_id: safeScalar(asset.requirementId),
    parent_asset_id: safeScalar(asset.parentAssetId),
    source_asset_id: safeScalar(metadata.sourceAssetId || asset.sourceAssetId),
    derived_from_asset_id: safeScalar(metadata.derivedFrom),
    source_video_asset_id: safeScalar(metadata.sourceVideoAssetId),
    source_frame_id: safeScalar(metadata.sourceFrameId),
    tags: strings(asset.tags),
    dimensions: { width: Number(metadata.width || asset.width || 0) || null, height: Number(metadata.height || asset.height || 0) || null },
    duration: Number(metadata.duration || 0) || null,
    content_fingerprint: metadata.fingerprint ? digest(metadata.fingerprint) : null,
    buyer_uri_available: Boolean((asset.uri || metadata.uri) && !LOCAL_PATH.test(String(asset.uri || metadata.uri)))
  };
}

function quarantine(record, family) {
  const recordFingerprint = digest(record);
  const result = [];
  if (!String(record?.id || '').trim()) result.push({ record_ref: recordFingerprint.slice(0, 24), family, field: 'id', reason_code: 'incomplete_identity', disposition: 'record_quarantined' });
  for (const field of unsafeFields(record)) result.push({ record_ref: recordFingerprint.slice(0, 24), family, ...field, disposition: 'field_quarantined' });
  return result;
}

function avatarProjection(avatar, teams, providerFingerprint) {
  const id = String(avatar.id).trim();
  const assets = (avatar.assets || []).map(assetProjection);
  const memberships = teams.filter(team => (team.members || []).some(member => member.avatarId === id)).map(team => String(team.id)).sort();
  const requiredSlots = (avatar.slots || []).filter(slot => slot.required);
  const filledSlotIds = new Set((avatar.slots || []).filter(slot => slot.assetId).map(slot => slot.id));
  const envelope = createCardEnvelopeV2({
    product_id: `hapa-card:avatar-builder:${id}`,
    source_record_id: id,
    name: avatar.primaryName || id,
    aliases: [...(avatar.aliases || []), ...(avatar.names || [])],
    provider_id: 'provider:avatar-builder',
    source_family: 'hapa_avatar_builder',
    native_schema: avatar.schemaVersion || 'unknown',
    schema_kind: 'avatar',
    semantic_type: 'Avatar',
    canon_state: 'unknown',
    formation_grade: requiredSlots.length > 0 && requiredSlots.every(slot => filledSlotIds.has(slot.id)) ? 'formed' : 'forming',
    formation_evidence: [`slot-completeness:${filledSlotIds.size}/${requiredSlots.length}`],
    commerce_mode: 'browse_only',
    assets: assets.filter(asset => asset.asset_id).map(asset => ({ id: asset.asset_id, provider_id: 'provider:avatar-builder', relationship: 'direct_asset' })),
    source_fingerprint: digest(avatar)
  });
  return {
    envelope,
    buyer: {
      summary: String(avatar.summary || ''),
      background: String(avatar.three_paragraph_background_narrative || ''),
      tags: strings(avatar.tags),
      team_ids: memberships,
      slots: (avatar.slots || []).map(slot => ({ id: String(slot.id), label: String(slot.label || ''), required: Boolean(slot.required), filled: Boolean(slot.assetId), preferred_tags: strings(slot.preferredTags), overfill: Boolean(slot.overfill) })),
      completeness: { required_slots: requiredSlots.length, filled_required_slots: requiredSlots.filter(slot => filledSlotIds.has(slot.id)).length },
      assets,
      activity: (avatar.activity || []).map(event => ({ id: String(event.id || ''), type: String(event.type || 'unknown'), at: safeScalar(event.at), message: String(event.message || '') }))
    },
    operator_evidence: {
      raw_schema: String(avatar.schemaVersion || 'unknown'),
      raw_field_inventory: Object.keys(avatar).sort(),
      record_fingerprint: digest(avatar),
      provider_fingerprint: providerFingerprint,
      mind_present: Boolean(avatar.mind && typeof avatar.mind === 'object'),
      character_sheet_present: Boolean(avatar.characterSheet && typeof avatar.characterSheet === 'object'),
      merge_provenance_present: Boolean(avatar.hapaMergeProvenance && typeof avatar.hapaMergeProvenance === 'object')
    }
  };
}

function itemProjection(card, providerFingerprint) {
  const id = String(card.id).trim();
  const assets = (card.mediaAssets || []).map(assetProjection);
  const connections = Object.fromEntries(Object.entries(card.connections || {})
    .filter(([key, value]) => key !== 'contact' && Array.isArray(value))
    .map(([key, value]) => [key, strings(value)]));
  const derivedFrom = assets.filter(asset => asset.derived_from_asset_id).map(asset => ({ id: asset.derived_from_asset_id, provider_id: 'provider:avatar-builder-item', relationship: 'derived_from_asset' }));
  const envelope = createCardEnvelopeV2({
    product_id: `hapa-card:avatar-builder-item:${id}`,
    source_record_id: id,
    name: card.name || card.title || id,
    aliases: [],
    provider_id: 'provider:avatar-builder-item',
    source_family: 'hapa_avatar_builder_item',
    native_schema: card.schemaVersion || 'unknown',
    schema_kind: card.kind === 'object' ? 'object' : 'item',
    semantic_type: card.cardType || card.kind || 'Item',
    canon_state: String(card.canonStatus || 'unknown').toLowerCase().replaceAll(' ', '_'),
    formation_grade: card.quality?.grade || card.quality?.state || 'unknown',
    formation_evidence: card.quality ? [`quality-digest:${digest(card.quality)}`] : [],
    declared_rarity: card.rank || null,
    rarity_declared_by: card.rank ? 'provider:avatar-builder-item' : null,
    forge_state: card.status === 'forged' ? 'forged' : 'unknown',
    source_sets: strings(card.memberOfSets).map(value => `source-set:${value}`),
    commerce_mode: Object.keys(card.equipment || {}).length ? 'equip_only' : 'browse_only',
    equip_eligible: Object.keys(card.equipment || {}).length > 0,
    assets: assets.filter(asset => asset.asset_id).map(asset => ({ id: asset.asset_id, provider_id: 'provider:avatar-builder-item', relationship: 'media_asset' })),
    derived_from: derivedFrom,
    source_fingerprint: digest(card)
  });
  return {
    envelope,
    buyer: {
      summary: String(card.summary || card.description || ''),
      lore: String(card.lore || ''),
      kind: String(card.kind || 'unknown'),
      card_type: String(card.cardType || 'unknown'),
      status: String(card.status || 'unknown'),
      canon_status: String(card.canonStatus || 'unknown'),
      quality: safeObject(card.quality),
      mechanics: (card.broadGameMechanics || []).map(safeObject),
      utility: (card.utility || []).map(value => typeof value === 'object' ? safeObject(value) : safeScalar(value)).filter(value => value !== null),
      equipment: safeObject(card.equipment),
      connections,
      contained_card_ids: strings(card.containedCards),
      source_set_ids: strings(card.memberOfSets),
      history: (card.history || []).map(event => ({ event_id: String(event.eventId || ''), happened_at: safeScalar(event.happenedAt), label: String(event.label || '') })),
      assets,
      tags: strings(card.tags),
      song_links: (card.songLinks || []).map(value => typeof value === 'object' ? safeObject(value) : safeScalar(value)).filter(value => value !== null)
    },
    operator_evidence: {
      raw_schema: String(card.schemaVersion || 'unknown'),
      raw_field_inventory: Object.keys(card).sort(),
      record_fingerprint: digest(card),
      provider_fingerprint: providerFingerprint,
      source_ref_count: (card.sourceRefs || []).length,
      source_ref_digest: digest(card.sourceRefs || []),
      history_count: (card.history || []).length,
      connection_reference_count: Object.values(card.connections || {}).filter(Array.isArray).reduce((sum, values) => sum + values.length, 0)
    }
  };
}

export function buildAvatarItemV2Projection({
  avatarStorePath = DEFAULT_CARD_MULTIVERSE_PATHS.avatarStore,
  itemStorePath = DEFAULT_CARD_MULTIVERSE_PATHS.itemStore
} = {}) {
  const avatarBytes = readFileSync(avatarStorePath);
  const itemBytes = readFileSync(itemStorePath);
  const avatarStore = JSON.parse(avatarBytes);
  const itemStore = JSON.parse(itemBytes);
  const avatarFingerprint = sha256(avatarBytes);
  const itemFingerprint = sha256(itemBytes);
  const quarantineRows = [
    ...(avatarStore.avatars || []).flatMap(record => quarantine(record, 'avatar')),
    ...(itemStore.cards || []).flatMap(record => quarantine(record, 'item'))
  ].sort((left, right) => `${left.record_ref}:${left.field}`.localeCompare(`${right.record_ref}:${right.field}`));
  const avatars = (avatarStore.avatars || []).filter(record => String(record.id || '').trim()).map(record => avatarProjection(record, avatarStore.teams || [], avatarFingerprint));
  const items = (itemStore.cards || []).filter(record => String(record.id || '').trim()).map(record => itemProjection(record, itemFingerprint));
  return {
    schema_version: 'hapa.avatar-item-catalog-projection.v2',
    truth_status: 'verified_read_only_source_projection',
    providers: [
      { provider_id: 'provider:avatar-builder', native_schema: avatarStore.schemaVersion || 'unknown', fingerprint: avatarFingerprint, mutation_mode: 'read_only' },
      { provider_id: 'provider:avatar-builder-item', native_schema: itemStore.schemaVersion || 'unknown', fingerprint: itemFingerprint, mutation_mode: 'read_only' }
    ],
    avatars,
    items,
    quarantine: quarantineRows,
    summary: {
      avatars: avatars.length,
      items: items.length,
      avatar_schema_versions: histogram(avatars.map(record => record.operator_evidence.raw_schema)),
      item_schema_versions: histogram(items.map(record => record.operator_evidence.raw_schema)),
      item_kinds: histogram(items.map(record => record.buyer.kind)),
      item_card_types: histogram(items.map(record => record.buyer.card_type)),
      item_card_type_count: new Set(items.map(record => record.buyer.card_type)).size,
      item_kind_count: new Set(items.map(record => record.buyer.kind)).size,
      parent_asset_links: avatars.flatMap(record => record.buyer.assets).filter(asset => asset.parent_asset_id).length,
      derived_asset_links: avatars.flatMap(record => record.buyer.assets).filter(asset => asset.derived_from_asset_id).length,
      video_branch_links: avatars.flatMap(record => record.buyer.assets).filter(asset => asset.media_type === 'video' && (asset.parent_asset_id || asset.source_video_asset_id || asset.source_frame_id)).length,
      history_events: items.reduce((sum, record) => sum + record.buyer.history.length, 0),
      connection_references: items.reduce((sum, record) => sum + record.operator_evidence.connection_reference_count, 0),
      quarantined_records: quarantineRows.filter(row => row.disposition === 'record_quarantined').length,
      quarantined_fields: quarantineRows.filter(row => row.disposition === 'field_quarantined').length
    },
    privacy: {
      buyer_projection_field_policy: 'allowlist_plus_recursive_private_field_removal',
      minds_emitted: false,
      character_sheets_emitted: false,
      journals_notes_prompts_emitted: false,
      filesystem_paths_emitted: false,
      raw_records_emitted: false
    },
    projection_digest: digest({ avatars, items, quarantineRows }),
    source_mutated: false,
    external_writes: 0
  };
}
