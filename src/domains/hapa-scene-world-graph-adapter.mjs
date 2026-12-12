import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HAPA_AVATAR_BUILDER_ROOT } from '../path-defaults.mjs';

export const DEFAULT_SCENE_WORLD_STORE_PATH = join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'scene-store.json');
export const DEFAULT_SCENE_WORLD_CONTRACT_PATH = new URL('../../data/fixtures/hapa_scene_world_graph_contract.json', import.meta.url);

const SCHEMA_VERSION = 'hapa.scene-world-graph-projection.v1';
const BROWSE_ONLY = Object.freeze({
  eligibility: 'browse_only',
  policy_status: 'not_evaluated',
  promotion_requires: 'explicit_versioned_commerce_policy'
});

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function array(value) {
  return Array.isArray(value) ? value : [];
}

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function sortedStrings(values) {
  return [...new Set(array(values).map(text).filter(Boolean))].sort();
}

function nodeId(kind, sourceId) {
  return `scene-world:${kind}:${sourceId}`;
}

function externalId(kind, sourceId) {
  return `external:${kind}:${sourceId}`;
}

function publicNode(kind, source, publicFields) {
  const sourceId = text(source.id);
  if (!sourceId) throw new Error(`Scene/World ${kind} record is missing id.`);
  return {
    node_id: nodeId(kind, sourceId),
    node_type: kind,
    source_id: sourceId,
    browse: publicFields,
    commerce: { ...BROWSE_ONLY },
    provenance: {
      truth_status: 'source_backed',
      source_role: 'authority',
      provider_id: 'hapa-avatar-builder-scene',
      source_contract: 'hapa.scene-graph.v1',
      source_record_type: kind,
      source_record_fingerprint: sha256(JSON.stringify(source)),
      source_mutated: false
    }
  };
}

function addEdge(edges, type, from, to, sourceRecordType, sourceRecordId, sourceField, attributes = {}) {
  if (!from || !to) return;
  const identity = `${type}|${from}|${to}|${sourceRecordType}|${sourceRecordId}|${sourceField}`;
  edges.push({
    edge_id: `scene-world-edge:${sha256(identity).slice(0, 24)}`,
    edge_type: type,
    from_node_id: from,
    to_node_id: to,
    attributes,
    provenance: {
      truth_status: 'source_backed',
      provider_id: 'hapa-avatar-builder-scene',
      source_contract: 'hapa.scene-graph.v1',
      source_record_type: sourceRecordType,
      source_record_id: sourceRecordId,
      source_field: sourceField,
      source_mutated: false
    }
  });
}

function assertUniqueIds(records, kind) {
  const seen = new Set();
  for (const record of records) {
    const id = text(record.id);
    if (!id) throw new Error(`Scene/World ${kind} record is missing id.`);
    if (seen.has(id)) throw new Error(`Duplicate Scene/World ${kind} id: ${id}`);
    seen.add(id);
  }
  return seen;
}

function validateSource(store) {
  if (store?.schemaVersion !== 'hapa.scene-graph.v1') {
    throw new Error(`Unsupported Scene/World source contract: ${store?.schemaVersion || 'missing'}`);
  }
  return {
    place: assertUniqueIds(array(store.places), 'place'),
    scene: assertUniqueIds(array(store.scenes), 'scene'),
    episode: assertUniqueIds(array(store.episodes), 'episode'),
    volume: assertUniqueIds(array(store.volumes), 'volume'),
    timeline: assertUniqueIds(array(store.timelines), 'timeline')
  };
}

function assertContract(summary, contract) {
  const actual = {
    places: summary.nodes_by_type.place,
    scenes: summary.nodes_by_type.scene,
    episodes: summary.nodes_by_type.episode,
    volumes: summary.nodes_by_type.volume,
    timelines: summary.nodes_by_type.timeline,
    assets: summary.media.assets,
    media_slots: summary.media.slots,
    duplicate_place_card_id_groups: summary.identity.duplicate_place_card_id_groups,
    duplicate_place_card_records: summary.identity.duplicate_place_card_records
  };
  const drift = Object.entries(contract.expected_counts || {})
    .filter(([key, expected]) => actual[key] !== expected)
    .map(([key, expected]) => ({ key, expected, actual: actual[key] }));
  if (drift.length) {
    const detail = drift.map(item => `${item.key}: expected ${item.expected}, observed ${item.actual}`).join('; ');
    throw new Error(`Scene/World source drift: ${detail}`);
  }
}

/**
 * Build a deterministic, read-only Scene/World browse graph. The adapter selects
 * only public identity, hierarchy, canon-time, cast, media, playlist, and
 * production-requirement fields; it never returns the source path or raw record.
 */
export function readSceneWorldGraph({
  sceneStorePath = DEFAULT_SCENE_WORLD_STORE_PATH,
  contractPath = DEFAULT_SCENE_WORLD_CONTRACT_PATH,
  enforceBaseline = true,
  sourceBaseline
} = {}) {
  const sourceText = readFileSync(sceneStorePath, 'utf8');
  const store = JSON.parse(sourceText);
  const contract = JSON.parse(readFileSync(contractPath instanceof URL ? contractPath : String(contractPath), 'utf8'));
  const sourceFingerprint = sha256(sourceText);
  if (sourceBaseline !== undefined) {
    const fields = ['schema', 'id', 'sha256', 'expected_counts'];
    const counts = sourceBaseline?.expected_counts;
    const keys = Object.keys(contract.expected_counts || {});
    if (!enforceBaseline || !sourceBaseline || typeof sourceBaseline !== 'object'
      || Object.keys(sourceBaseline).length !== fields.length
      || fields.some(key => !Object.hasOwn(sourceBaseline, key))
      || sourceBaseline.schema !== 'hapa.scene-world-source-baseline.v1'
      || typeof sourceBaseline.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,79}$/.test(sourceBaseline.id)
      || typeof sourceBaseline.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sourceBaseline.sha256)
      || !counts || typeof counts !== 'object' || Array.isArray(counts)
      || !keys.length || Object.keys(counts).length !== keys.length
      || keys.some(key => !Object.hasOwn(counts, key) || !Number.isSafeInteger(counts[key]) || counts[key] < 0)) {
      throw new TypeError('Scene/World requires an explicit, complete source baseline with enforcement enabled.');
    }
    if (sourceFingerprint !== sourceBaseline.sha256) {
      throw new Error('Scene/World source drift: fingerprint differs from the supplied baseline.');
    }
    contract.expected_counts = { ...counts };
  }
  const known = validateSource(store);
  const nodes = [];
  const edges = [];
  const assets = [];
  const mediaSlots = [];
  const unresolvedEdges = [];
  const placeCardClaims = [];
  const placeCardGroups = new Map();

  const internalTarget = (kind, sourceId, context) => {
    const id = text(sourceId);
    if (!id) return null;
    if (!known[kind].has(id)) {
      unresolvedEdges.push({
        conflict_type: 'unresolved_internal_reference',
        target_type: kind,
        target_source_id: id,
        source_record_type: context.recordType,
        source_record_id: context.recordId,
        source_field: context.field,
        resolution_status: 'open',
        truth_status: 'source_backed'
      });
      // Preserve the unresolved claim without projecting a link to an absent node.
      return null;
    }
    return nodeId(kind, id);
  };

  for (const place of array(store.places)) {
    const id = text(place.id);
    const cardId = text(place.placeCard?.id);
    nodes.push(publicNode('place', place, {
      title: text(place.name) || text(place.placeCard?.title) || id,
      summary: text(place.summary) || text(place.placeCard?.summary),
      place_type: text(place.type),
      tags: sortedStrings(place.tags),
      canon_status: text(place.placeCard?.canonStatus),
      place_card_projection_id: cardId ? `place-card-projection:${cardId}` : null,
      created_at: text(place.createdAt),
      updated_at: text(place.updatedAt)
    }));
    if (cardId) {
      const claim = {
        claim_id: `place-card-claim:${id}`,
        projection_id: `place-card-projection:${cardId}`,
        source_card_id: cardId,
        place_node_id: nodeId('place', id),
        source_record_fingerprint: sha256(JSON.stringify(place.placeCard)),
        truth_status: 'source_backed'
      };
      placeCardClaims.push(claim);
      if (!placeCardGroups.has(cardId)) placeCardGroups.set(cardId, []);
      placeCardGroups.get(cardId).push(claim);
    }
    for (const sceneId of sortedStrings(place.sceneIds)) {
      addEdge(edges, 'place_contains_scene', nodeId('place', id), internalTarget('scene', sceneId, { recordType: 'place', recordId: id, field: 'sceneIds' }), 'place', id, 'sceneIds');
    }
    for (const avatarId of sortedStrings(place.avatarIds)) {
      addEdge(edges, 'place_features_avatar', nodeId('place', id), externalId('avatar', avatarId), 'place', id, 'avatarIds');
    }
    for (const eventId of sortedStrings(place.canonEventIds)) {
      addEdge(edges, 'place_references_canon_event', nodeId('place', id), externalId('canon-event', eventId), 'place', id, 'canonEventIds');
    }
  }

  for (const scene of array(store.scenes)) {
    const id = text(scene.id);
    const sceneAssets = array(scene.assets);
    const sceneSlots = array(scene.mediaSlots);
    const assetIds = new Set(sceneAssets.map(asset => text(asset.id)).filter(Boolean));
    nodes.push(publicNode('scene', scene, {
      title: text(scene.title) || id,
      summary: text(scene.summary) || text(scene.quickPitch),
      tags: sortedStrings(scene.tags),
      aesthetic: text(scene.aesthetic),
      canon_status: text(scene.canonStatus),
      canonical_time: text(scene.canonicalTime),
      event_timestamp: text(scene.eventTimestamp),
      asset_count: sceneAssets.length,
      media_slot_count: sceneSlots.length,
      created_at: text(scene.createdAt),
      updated_at: text(scene.updatedAt)
    }));
    if (scene.placeId) addEdge(edges, 'scene_occurs_at_place', nodeId('scene', id), internalTarget('place', scene.placeId, { recordType: 'scene', recordId: id, field: 'placeId' }), 'scene', id, 'placeId');
    if (scene.episodeId) addEdge(edges, 'scene_part_of_episode', nodeId('scene', id), internalTarget('episode', scene.episodeId, { recordType: 'scene', recordId: id, field: 'episodeId' }), 'scene', id, 'episodeId');
    if (scene.volumeId) addEdge(edges, 'scene_part_of_volume', nodeId('scene', id), internalTarget('volume', scene.volumeId, { recordType: 'scene', recordId: id, field: 'volumeId' }), 'scene', id, 'volumeId');
    if (scene.timelineId) addEdge(edges, 'scene_on_timeline', nodeId('scene', id), internalTarget('timeline', scene.timelineId, { recordType: 'scene', recordId: id, field: 'timelineId' }), 'scene', id, 'timelineId', { canonical_time: text(scene.canonicalTime), event_timestamp: text(scene.eventTimestamp) });
    for (const eventId of sortedStrings(scene.canonEventIds)) addEdge(edges, 'scene_references_canon_event', nodeId('scene', id), externalId('canon-event', eventId), 'scene', id, 'canonEventIds');
    for (const placeCardId of sortedStrings(scene.placeCardRefs)) addEdge(edges, 'scene_references_place_card', nodeId('scene', id), `place-card-projection:${placeCardId}`, 'scene', id, 'placeCardRefs');
    for (const tag of array(scene.avatarTags)) {
      const avatarId = text(tag?.avatarId);
      if (avatarId) addEdge(edges, 'scene_features_avatar', nodeId('scene', id), externalId('avatar', avatarId), 'scene', id, 'avatarTags', { role: text(tag.role), presence: text(tag.presence), tags: sortedStrings(tag.tags) });
    }
    for (const entry of array(scene.playlist)) {
      const referenceId = text(entry?.songCardId) || text(entry?.cardId) || text(entry?.songId) || text(entry?.id);
      if (referenceId) addEdge(edges, 'scene_playlist_card', nodeId('scene', id), externalId('playlist-card', referenceId), 'scene', id, 'playlist', { role: text(entry.role), title: text(entry.title) || text(entry.cardTitle) });
    }
    for (const asset of sceneAssets) {
      const assetId = text(asset.id);
      if (!assetId) throw new Error(`Scene ${id} contains an asset without id.`);
      const assetNodeId = `scene-world:asset:${id}:${assetId}`;
      assets.push({
        asset_node_id: assetNodeId,
        scene_node_id: nodeId('scene', id),
        source_asset_id: assetId,
        media_type: text(asset.type) || 'other',
        name: text(asset.name),
        tags: sortedStrings(asset.tags),
        production_requirement_id: text(asset.requirementId),
        commerce: { ...BROWSE_ONLY },
        provenance: { truth_status: 'source_backed', provider_id: 'hapa-avatar-builder-scene', source_record_type: 'scene_asset', source_record_fingerprint: sha256(JSON.stringify(asset)), source_mutated: false }
      });
      addEdge(edges, 'scene_has_asset', nodeId('scene', id), assetNodeId, 'scene', id, 'assets', { media_type: text(asset.type) || 'other', production_requirement_id: text(asset.requirementId) });
      if (asset.requirementId) addEdge(edges, 'asset_fulfills_production_requirement', assetNodeId, externalId('production-requirement', asset.requirementId), 'scene', id, 'assets.requirementId', { media_type: text(asset.type) || 'other' });
    }
    for (const [slotIndex, slot] of sceneSlots.entries()) {
      const slotId = text(slot.id);
      if (!slotId) throw new Error(`Scene ${id} contains a media slot without id.`);
      const slotNodeId = `scene-world:media-slot:${id}:${slotId}`;
      const assignedAssetId = text(slot.assetId);
      const assignmentStatus = !assignedAssetId ? 'open' : assetIds.has(assignedAssetId) ? 'filled' : 'broken_reference';
      mediaSlots.push({
        slot_node_id: slotNodeId,
        scene_node_id: nodeId('scene', id),
        source_slot_id: slotId,
        slot_index: slotIndex,
        label: text(slot.label),
        required: Boolean(slot.required),
        overfill: Boolean(slot.overfill),
        preferred_tags: sortedStrings(slot.preferredTags),
        production_requirement_id: text(slot.requirementId),
        assigned_asset_node_id: assignedAssetId ? `scene-world:asset:${id}:${assignedAssetId}` : null,
        assignment_status: assignmentStatus,
        commerce: { ...BROWSE_ONLY },
        provenance: { truth_status: 'source_backed', provider_id: 'hapa-avatar-builder-scene', source_record_type: 'scene_media_slot', source_record_fingerprint: sha256(JSON.stringify(slot)), source_mutated: false }
      });
      addEdge(edges, 'scene_has_media_slot', nodeId('scene', id), slotNodeId, 'scene', id, 'mediaSlots', { required: Boolean(slot.required), production_requirement_id: text(slot.requirementId), assignment_status: assignmentStatus });
      if (slot.requirementId) addEdge(edges, 'slot_requests_production_requirement', slotNodeId, externalId('production-requirement', slot.requirementId), 'scene', id, 'mediaSlots.requirementId', { required: Boolean(slot.required), assignment_status: assignmentStatus });
      if (assignedAssetId) addEdge(edges, 'slot_filled_by_asset', slotNodeId, `scene-world:asset:${id}:${assignedAssetId}`, 'scene', id, 'mediaSlots.assetId', { assignment_status: assignmentStatus });
    }
  }

  for (const episode of array(store.episodes)) {
    const id = text(episode.id);
    nodes.push(publicNode('episode', episode, {
      title: text(episode.title) || id,
      summary: text(episode.quickPitch),
      episode_number: Number.isFinite(episode.episodeNumber) ? episode.episodeNumber : null,
      status: text(episode.status),
      canon_status: text(episode.canonStatus),
      setting_timeline: text(episode.settingTimeline),
      team_id: text(episode.teamId),
      team_title: text(episode.teamTitle),
      management_skills: sortedStrings(episode.managementSkills),
      mechanics_taught: sortedStrings(episode.mechanicsTaught),
      created_at: text(episode.createdAt),
      updated_at: text(episode.updatedAt)
    }));
    if (episode.volumeId) addEdge(edges, 'episode_part_of_volume', nodeId('episode', id), internalTarget('volume', episode.volumeId, { recordType: 'episode', recordId: id, field: 'volumeId' }), 'episode', id, 'volumeId');
    for (const sceneId of sortedStrings(episode.sceneIds)) addEdge(edges, 'episode_contains_scene', nodeId('episode', id), internalTarget('scene', sceneId, { recordType: 'episode', recordId: id, field: 'sceneIds' }), 'episode', id, 'sceneIds');
    for (const placeId of sortedStrings(episode.placeIds)) addEdge(edges, 'episode_features_place', nodeId('episode', id), internalTarget('place', placeId, { recordType: 'episode', recordId: id, field: 'placeIds' }), 'episode', id, 'placeIds');
    for (const avatarId of sortedStrings(episode.avatarIds)) addEdge(edges, 'episode_features_avatar', nodeId('episode', id), externalId('avatar', avatarId), 'episode', id, 'avatarIds');
  }

  for (const volume of array(store.volumes)) {
    const id = text(volume.id);
    nodes.push(publicNode('volume', volume, {
      title: text(volume.title) || id,
      summary: text(volume.summary) || text(volume.quickPitch),
      season_title: text(volume.seasonTitle),
      volume_number: Number.isFinite(volume.volumeNumber) ? volume.volumeNumber : null,
      status: text(volume.status),
      canon_status: text(volume.canonStatus),
      created_at: text(volume.createdAt),
      updated_at: text(volume.updatedAt)
    }));
    for (const episodeId of sortedStrings(volume.episodeIds)) addEdge(edges, 'volume_contains_episode', nodeId('volume', id), internalTarget('episode', episodeId, { recordType: 'volume', recordId: id, field: 'episodeIds' }), 'volume', id, 'episodeIds');
  }

  for (const timeline of array(store.timelines)) {
    const id = text(timeline.id);
    nodes.push(publicNode('timeline', timeline, {
      title: text(timeline.name) || id,
      description: text(timeline.description),
      created_at: text(timeline.createdAt),
      updated_at: text(timeline.updatedAt)
    }));
  }

  const placeCardProjections = [...placeCardGroups.entries()].map(([sourceCardId, claims]) => ({
    projection_id: `place-card-projection:${sourceCardId}`,
    source_card_id: sourceCardId,
    claim_count: claims.length,
    place_node_ids: claims.map(claim => claim.place_node_id).sort(),
    resolution_status: claims.length > 1 ? 'conflict_preserved' : 'unambiguous',
    commerce: { ...BROWSE_ONLY },
    truth_status: 'source_backed'
  })).sort((a, b) => a.projection_id.localeCompare(b.projection_id));
  const identityConflicts = placeCardProjections.filter(projection => projection.claim_count > 1).map(projection => ({
    conflict_id: `scene-world-conflict:${sha256(projection.source_card_id).slice(0, 24)}`,
    conflict_type: 'duplicate_place_card_id',
    source_card_id: projection.source_card_id,
    projection_id: projection.projection_id,
    claim_count: projection.claim_count,
    place_node_ids: projection.place_node_ids,
    resolution_status: 'preserved_for_governed_identity_decision',
    merge_performed: false,
    product_created: false,
    truth_status: 'source_backed'
  }));

  nodes.sort((a, b) => a.node_id.localeCompare(b.node_id));
  edges.sort((a, b) => a.edge_id.localeCompare(b.edge_id));
  assets.sort((a, b) => a.asset_node_id.localeCompare(b.asset_node_id));
  mediaSlots.sort((a, b) => a.slot_node_id.localeCompare(b.slot_node_id));
  placeCardClaims.sort((a, b) => a.claim_id.localeCompare(b.claim_id));

  const summary = {
    nodes: nodes.length,
    nodes_by_type: Object.fromEntries(contract.node_types.map(kind => [kind, nodes.filter(node => node.node_type === kind).length])),
    edges: edges.length,
    edge_types: Object.fromEntries(contract.edge_types.map(type => [type, edges.filter(edge => edge.edge_type === type).length])),
    media: {
      assets: assets.length,
      assets_by_type: Object.fromEntries([...new Set(assets.map(asset => asset.media_type))].sort().map(type => [type, assets.filter(asset => asset.media_type === type).length])),
      slots: mediaSlots.length,
      filled_slots: mediaSlots.filter(slot => slot.assignment_status === 'filled').length,
      open_slots: mediaSlots.filter(slot => slot.assignment_status === 'open').length,
      broken_slots: mediaSlots.filter(slot => slot.assignment_status === 'broken_reference').length,
      required_slots: mediaSlots.filter(slot => slot.required).length
    },
    identity: {
      place_card_claims: placeCardClaims.length,
      place_card_projections: placeCardProjections.length,
      duplicate_place_card_id_groups: identityConflicts.length,
      duplicate_place_card_records: identityConflicts.reduce((sum, conflict) => sum + conflict.claim_count, 0),
      silent_merges: 0,
      products_created: 0
    },
    commerce: { default_eligibility: 'browse_only', products: 0, offers: 0 },
    unresolved_internal_edges: unresolvedEdges.length,
    unsafe_fields_emitted: 0
  };
  if (enforceBaseline) assertContract(summary, contract);

  return {
    schema_version: SCHEMA_VERSION,
    source: {
      provider_id: contract.provider_id,
      source_contract: contract.source_contract,
      source_role: contract.source_role,
      source_fingerprint: sourceFingerprint,
      source_mutated: false,
      projection_policy: 'sanitized_read_only'
    },
    policy: { commerce: { ...BROWSE_ONLY }, products_emitted: false, offers_emitted: false },
    nodes,
    edges,
    assets,
    media_slots: mediaSlots,
    place_card_claims: placeCardClaims,
    place_card_projections: placeCardProjections,
    identity_conflicts: identityConflicts,
    unresolved_edges: unresolvedEdges,
    summary
  };
}
