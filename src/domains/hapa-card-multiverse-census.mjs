import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseMarkdownFrontmatter } from './hapa-card-source-adapters.mjs';
import { HAPA_APPLICATION_SUPPORT_ROOT, HAPA_AVATAR_BUILDER_ROOT, HAPA_WIKI_ROOT } from '../path-defaults.mjs';

export const CARD_MULTIVERSE_CENSUS_VERSION = 'hapa.card-multiverse-census.v1';

export const DEFAULT_CARD_MULTIVERSE_PATHS = Object.freeze({
  avatarStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'avatar-store.json'),
  itemStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'item-manager-store.json'),
  inventoryStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'inventory-store.json'),
  sceneStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'scene-store.json'),
  tarotStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'tarot-store.json'),
  songStore: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'hapa-songs-store.json'),
  mediaLibrary: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'media-library.json'),
  devCards: join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards', 'Cards'),
  devMedia: join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards', 'Media'),
  devRuns: join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards', 'Runs'),
  devProjection: join(HAPA_APPLICATION_SUPPORT_ROOT, 'hapa-ag', 'persistence.db')
});

export const CARD_MULTIVERSE_COUNT_BASELINE = Object.freeze({
  'avatar_builder.avatar_cards': 74,
  'avatar_builder.item_cards': 1690,
  'avatar_builder.avatar_inventories': 74,
  'avatar_builder.places': 75,
  'avatar_builder.scenes': 249,
  'avatar_builder.episodes': 119,
  'avatar_builder.volumes': 6,
  'avatar_builder.timelines': 3,
  'avatar_builder.tarot_cards': 195,
  'avatar_builder.tarot_decks': 1,
  'avatar_builder.tarot_sets': 1,
  'avatar_builder.song_cards': 79,
  'avatar_builder.media_records': 2724,
  'identity.explicit_builder_records': 2113,
  'identity.distinct_builder_ids': 1932,
  'identity.item_tarot_shared_ids': 176,
  'identity.duplicate_place_card_ids': 5,
  'dev_proto.wiki_records': 1947,
  'dev_proto.full_cards': 1941,
  'dev_proto.pointers': 6,
  'dev_proto.semantic_types': 34,
  'dev_proto.topics': 14,
  'dev_proto.runs': 6,
  'dev_proto.parent_artifacts': 5,
  'dev_proto.duplicate_title_groups': 34,
  'dev_proto.duplicate_title_records': 78,
  'dev_proto.media_records': 1765,
  'dev_proto.orphan_media': 2,
  'dev_projection.active_rows': 14098,
  'dev_projection.image_rows': 6093,
  'dev_projection.video_rows': 6100,
  'dev_projection.parent_links': 9663,
  'dev_projection.resolved_parents': 9592,
  'dev_projection.unresolved_parents': 71,
  'dev_projection.set_memberships': 207,
  'dev_projection.set_rows': 4
});

export const CARD_MULTIVERSE_FINGERPRINT_BASELINE = Object.freeze({
  avatar_builder_avatar: '7e57391f0742077293610400e6481b99de6f858ad04f857ab8b8e1de706d60d7',
  avatar_builder_item: 'e95f41f87dbeed67f0b74df5f8943a04fa8d9634574435dffb751b721a40895d',
  avatar_builder_inventory: '9127dc966a192d314776dda82a273fdf5af07a2b649422ad63bec683c4e1b7ab',
  avatar_builder_scene: 'cc508232373538fc066655b3551da419b0009041888fd7848aa9c72904610f41',
  avatar_builder_tarot: '24d55da7ef772a7ccf7f5ff4899386de81f84fc9e75ca2bdb0115b0602985864',
  avatar_builder_song: '071e099cefae8355c4343684d6f6c52f82b96a53f1091b5277d5a99da57b1e25',
  avatar_builder_media_library: 'ae28921db2b79277d73b222e2e5cd9f206da49ed368d47f020405f984e05c0c9',
  dev_proto_wiki_cards: '9c5d778158dabfdb3e987df8b787a11f619d168989942e3d2ced81cea1268678',
  dev_proto_wiki_media: 'ba9c4d3c50a32865e07da21994b841c69e1206c90015889969013f2274338709',
  dev_proto_wiki_runs: '83d95ebeea966d3c697d476b904ba11e8dca8964528fc4a083cb1be39829be15',
  dev_proto_live_sqlite: 'ebd50db4c32d1173d4150db982873b203cc3981314f29357d666a231a86b7ff2'
});

const defaultCensusBaseline = Object.freeze({
  id: '2026-07-13-paramation-publication',
  counts: CARD_MULTIVERSE_COUNT_BASELINE,
  fingerprints: CARD_MULTIVERSE_FINGERPRINT_BASELINE
});

function validatedDeltas(deltas, defaults, valid) {
  if (deltas === undefined) return {};
  if (!deltas || typeof deltas !== 'object' || Array.isArray(deltas)) {
    throw new TypeError('A baseline override must be a plain key/value mapping.');
  }
  for (const [key, value] of Object.entries(deltas)) {
    if (!Object.hasOwn(defaults, key) || !valid(value)) {
      throw new TypeError('A baseline override contains an unsupported key or value.');
    }
  }
  return deltas;
}

export function resolveCardCensusBaseline(override) {
  if (override === undefined) return defaultCensusBaseline;
  if (!override || typeof override !== 'object' || Array.isArray(override)
      || override.schema !== 'hapa.card-census-baseline.v1'
      || typeof override.id !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,79}$/.test(override.id)
      || Object.keys(override).some(key => !['schema', 'id', 'counts', 'fingerprints'].includes(key))) {
    throw new TypeError('A versioned, labeled census baseline is required.');
  }
  const counts = validatedDeltas(override.counts, defaultCensusBaseline.counts, value => Number.isSafeInteger(value) && value >= 0);
  const fingerprints = validatedDeltas(override.fingerprints, defaultCensusBaseline.fingerprints, value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value));
  if (!Object.keys(counts).length && !Object.keys(fingerprints).length) {
    throw new TypeError('A custom baseline must specify at least one explicit override.');
  }
  return Object.freeze({ id: override.id, counts: Object.freeze({ ...defaultCensusBaseline.counts, ...counts }), fingerprints: Object.freeze({ ...defaultCensusBaseline.fingerprints, ...fingerprints }) });
}

export function buildCardMultiverseCensus(paths = DEFAULT_CARD_MULTIVERSE_PATHS, { baseline } = {}) {
  const expectedBaseline = resolveCardCensusBaseline(baseline);
  const providers = [];
  const sourceIds = {};

  const avatarLoaded = readJson(paths.avatarStore, 'avatar-builder:avatar-store.json');
  const avatar = summarizeAvatars(avatarLoaded.data);
  providers.push(provider('avatar_builder_avatar', 'authority', avatarLoaded, avatar.schema_version, 'read_only_snapshot'));
  sourceIds.avatar = avatar.ids;

  const itemLoaded = readJson(paths.itemStore, 'avatar-builder:item-manager-store.json');
  const items = summarizeItems(itemLoaded.data);
  providers.push(provider('avatar_builder_item', 'authority', itemLoaded, items.schema_version, 'read_only_snapshot'));
  sourceIds.item = items.ids;

  const inventoryLoaded = readJson(paths.inventoryStore, 'avatar-builder:inventory-store.json');
  const inventory = summarizeInventory(inventoryLoaded.data, items.ids);
  providers.push(provider('avatar_builder_inventory', 'authority', inventoryLoaded, inventory.schema_version, 'read_only_snapshot'));

  const sceneLoaded = readJson(paths.sceneStore, 'avatar-builder:scene-store.json');
  const scenes = summarizeScenes(sceneLoaded.data);
  providers.push(provider('avatar_builder_scene', 'authority', sceneLoaded, scenes.schema_version, 'read_only_snapshot'));
  sourceIds.place = scenes.place_card_ids;

  const tarotLoaded = readJson(paths.tarotStore, 'avatar-builder:tarot-store.json');
  const tarot = summarizeTarot(tarotLoaded.data);
  providers.push(provider('avatar_builder_tarot', 'authority', tarotLoaded, tarot.schema_version, 'read_only_snapshot'));
  sourceIds.tarot = tarot.ids;

  const songLoaded = readJson(paths.songStore, 'avatar-builder:hapa-songs-store.json');
  const songs = summarizeSongs(songLoaded.data);
  providers.push(provider('avatar_builder_song', 'authority', songLoaded, songs.schema_version, 'read_only_snapshot'));
  sourceIds.song = songs.ids;

  const mediaLoaded = readJson(paths.mediaLibrary, 'avatar-builder:media-library.json');
  const mediaLibrary = summarizeMediaLibrary(mediaLoaded.data);
  providers.push(provider('avatar_builder_media_library', 'enrichment_index', mediaLoaded, mediaLibrary.schema_version, 'read_only_snapshot'));

  const dev = summarizeDevProto(paths.devCards, paths.devMedia, paths.devRuns);
  providers.push(providerFromTree('dev_proto_wiki_cards', 'accepted_mirror', dev.fingerprints.cards, 'hapa_dev_proto_card_markdown', 'read_only_tree'));
  providers.push(providerFromTree('dev_proto_wiki_media', 'accepted_mirror', dev.fingerprints.media, 'hapa_dev_proto_media_markdown', 'read_only_tree'));
  providers.push(providerFromTree('dev_proto_wiki_runs', 'accepted_mirror', dev.fingerprints.runs, 'hapa_dev_proto_run_markdown', 'read_only_tree'));
  sourceIds.dev = dev.full_ids;

  const projection = summarizeDevProjection(paths.devProjection);
  providers.push({
    provider_id: 'dev_proto_live_sqlite',
    source_role: 'rebuildable_projection',
    schema_version: `sqlite-user-${projection.user_version}:projection-${projection.projection_version}`,
    adapter_version: CARD_MULTIVERSE_CENSUS_VERSION,
    interface: 'read_only_sqlite',
    fingerprint: projection.fingerprint,
    observed_bytes: projection.observed_bytes,
    source_mutated: false
  });

  const identity = summarizeIdentity(sourceIds, scenes.place_card_occurrences);
  const devProjectionIds = projection.ids;
  const builderUnion = new Set([...sourceIds.avatar, ...sourceIds.item, ...sourceIds.tarot, ...sourceIds.place, ...sourceIds.song]);
  const projectionOverlap = {
    wiki_full_cards: intersectionSummary(sourceIds.dev, devProjectionIds),
    avatar_builder_distinct_cards: intersectionSummary(builderUnion, devProjectionIds)
  };

  const publicReport = {
    schema_version: CARD_MULTIVERSE_CENSUS_VERSION,
    generated_at: new Date().toISOString(),
    truth_class: 'verified_read_only_source_census',
    adapter_version: CARD_MULTIVERSE_CENSUS_VERSION,
    providers,
    avatar_builder: {
      avatars: avatar.public,
      items: items.public,
      inventory: inventory.public,
      scenes: scenes.public,
      tarot: tarot.public,
      songs: songs.public,
      media_library: mediaLibrary.public
    },
    dev_proto: dev.public,
    dev_projection: projection.public,
    identity,
    projection_overlap: projectionOverlap,
    authority_policy: {
      native_builder_records: 'avatar_builder_authority',
      dev_wiki: 'accepted_mirror_of_hypercore_card_history',
      dev_sqlite: 'rebuildable_projection_for_drift_only',
      media_library: 'enrichment_index_not_additive_inventory',
      identity_resolution: 'exact_source_ids_and_explicit_projection_edges_only',
      title_matching: 'diagnostic_edition_groups_only_never_merge_authority'
    },
    privacy: {
      raw_records_emitted: false,
      local_paths_emitted: false,
      prompts_notes_minds_lore_emitted: false,
      source_ids_in_issue_lists: false,
      digests_used_for_overlap_and_issue_evidence: true
    },
    source_mutation: false,
    external_writes: 0
  };

  const observed = flattenObserved(publicReport);
  const drift = Object.entries(expectedBaseline.counts).map(([key, expected]) => ({
    key,
    expected,
    observed: observed[key] ?? null,
    status: observed[key] === expected ? 'match' : 'drift'
  }));
  publicReport.drift = {
    baseline: expectedBaseline.id,
    match_count: drift.filter(item => item.status === 'match').length,
    drift_count: drift.filter(item => item.status === 'drift').length,
    checks: drift,
    fingerprints: providers.map(item => ({
      provider_id: item.provider_id,
      expected: expectedBaseline.fingerprints[item.provider_id] || null,
      observed: item.fingerprint,
      status: expectedBaseline.fingerprints[item.provider_id] === item.fingerprint ? 'match' : 'drift'
    }))
  };
  publicReport.drift.fingerprint_match_count = publicReport.drift.fingerprints.filter(item => item.status === 'match').length;
  publicReport.drift.fingerprint_drift_count = publicReport.drift.fingerprints.filter(item => item.status === 'drift').length;
  publicReport.ok = publicReport.drift.drift_count === 0
    && publicReport.drift.fingerprint_drift_count === 0
    && identity.item_tarot_shared_ids.count === 176
    && identity.duplicate_place_card_ids.groups === 5
    && dev.public.orphan_media.count === 2
    && projection.public.parent_links.unresolved === 71;
  return publicReport;
}

function summarizeAvatars(store) {
  const avatars = array(store.avatars);
  const assets = avatars.flatMap(item => array(item.assets));
  const types = histogram(assets.map(asset => normalizeMediaType(asset.type, asset.metadata?.mimeType)));
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    ids: new Set(avatars.map(item => cleanId(item.id)).filter(Boolean)),
    public: {
      cards: avatars.length,
      distinct_ids: new Set(avatars.map(item => cleanId(item.id)).filter(Boolean)).size,
      teams: array(store.teams).length,
      record_schema_versions: histogram(avatars.map(item => item.schemaVersion || 'unknown')),
      minds: avatars.filter(item => item.mind && typeof item.mind === 'object').length,
      character_sheets: avatars.filter(item => item.characterSheet && typeof item.characterSheet === 'object').length,
      assets: { total: assets.length, by_type: types },
      parent_asset_links: assets.filter(asset => cleanId(asset.parentAssetId)).length,
      derived_assets: assets.filter(asset => asset.metadata?.derivedFrom).length,
      video_branch_links: assets.filter(asset => normalizeMediaType(asset.type, asset.metadata?.mimeType) === 'video' && (asset.parentAssetId || asset.metadata?.sourceVideoAssetId || asset.metadata?.sourceFrameId || asset.metadata?.sourceFramePath)).length
    }
  };
}

function summarizeItems(store) {
  const cards = array(store.cards);
  const ids = new Set(cards.map(card => cleanId(card.id)).filter(Boolean));
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    ids,
    public: {
      cards: cards.length,
      distinct_ids: ids.size,
      record_schema_versions: histogram(cards.map(card => card.schemaVersion || 'unknown')),
      kinds: histogram(cards.map(card => card.kind || 'unknown')),
      card_types: histogram(cards.map(card => card.cardType || 'unknown')),
      card_type_count: new Set(cards.map(card => card.cardType).filter(Boolean)).size,
      media_assets: sum(cards.map(card => array(card.mediaAssets).length)),
      history_events: sum(cards.map(card => array(card.history).length)),
      source_refs: sum(cards.map(card => array(card.sourceRefs).length)),
      connection_references: sum(cards.map(card => Object.values(card.connections || {}).filter(Array.isArray).reduce((total, values) => total + values.length, 0)))
    }
  };
}

function summarizeInventory(store, itemIds) {
  const inventories = array(store.avatarInventories);
  const allReferenced = new Set();
  const zoneCounts = {};
  let hardpointPlacements = 0;
  let driftedInventories = 0;
  const canonical = new Map(array(store.hardpoints).map(hardpoint => [hardpoint.id, hardpoint]));
  for (const inventory of inventories) {
    for (const key of ['library', 'deck', 'hand', 'trainingDeck']) for (const id of array(inventory[key])) allReferenced.add(cleanId(id));
    for (const state of array(inventory.cardStates)) {
      const id = cleanId(state.cardId); if (id) allReferenced.add(id);
      const zone = String(state.zone || 'unknown'); zoneCounts[zone] = (zoneCounts[zone] || 0) + 1;
    }
    let drifted = false;
    for (const hardpoint of array(inventory.hardpoints)) {
      hardpointPlacements += array(hardpoint.cardIds).length;
      for (const id of array(hardpoint.cardIds)) allReferenced.add(cleanId(id));
      const base = canonical.get(hardpoint.id);
      if (!base || Number(base.maxCards) !== Number(hardpoint.maxCards) || digest(array(base.accepts).slice().sort()) !== digest(array(hardpoint.accepts).slice().sort())) drifted = true;
    }
    if (drifted) driftedInventories += 1;
  }
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    public: {
      avatar_inventories: inventories.length,
      hardpoint_families: array(store.hardpoints).length,
      library_entries: sum(inventories.map(item => array(item.library).length)),
      deck_entries: sum(inventories.map(item => array(item.deck).length)),
      hand_entries: sum(inventories.map(item => array(item.hand).length)),
      training_deck_entries: sum(inventories.map(item => array(item.trainingDeck).length)),
      card_state_events: sum(inventories.map(item => array(item.cardStates).length)),
      state_zones: sortObject(zoneCounts),
      hardpoint_placements: hardpointPlacements,
      referenced_distinct_cards: allReferenced.size,
      referenced_item_cards: [...allReferenced].filter(id => itemIds.has(id)).length,
      inventories_with_contract_drift: driftedInventories,
      hardpoint_contract_digest: digest(array(store.hardpoints).map(item => ({ id: item.id, accepts: array(item.accepts).slice().sort(), maxCards: item.maxCards })))
    }
  };
}

function summarizeScenes(store) {
  const places = array(store.places);
  const placeCards = places.map(place => place.placeCard).filter(value => value && typeof value === 'object');
  const placeCardIds = placeCards.map(card => cleanId(card.id)).filter(Boolean);
  const placeCardOccurrences = histogram(placeCardIds);
  const scenes = array(store.scenes);
  const assets = scenes.flatMap(scene => array(scene.assets));
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    place_card_ids: new Set(placeCardIds),
    place_card_occurrences: placeCardOccurrences,
    public: {
      places: places.length,
      place_card_records: placeCards.length,
      distinct_place_card_ids: new Set(placeCardIds).size,
      duplicate_place_card_ids: Object.values(placeCardOccurrences).filter(count => count > 1).length,
      scenes: scenes.length,
      episodes: array(store.episodes).length,
      volumes: array(store.volumes).length,
      timelines: array(store.timelines).length,
      assets: { total: assets.length, by_type: histogram(assets.map(asset => normalizeMediaType(asset.type, asset.mimeType || asset.metadata?.mimeType))) },
      media_slots: sum(scenes.map(scene => array(scene.mediaSlots).length))
    }
  };
}

function summarizeTarot(store) {
  const cards = array(store.cards);
  const ids = new Set(cards.map(card => cleanId(card.id)).filter(Boolean));
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    ids,
    public: {
      cards: cards.length,
      distinct_ids: ids.size,
      decks: array(store.decks).length,
      sets: array(store.sets).length,
      spreads: array(store.spreads).length,
      record_schema_versions: histogram(cards.map(card => card.schemaVersion || 'unknown')),
      card_types: histogram(cards.map(card => card.cardType || 'unknown')),
      status: histogram(cards.map(card => card.status || 'unknown')),
      assets: sum(cards.map(card => array(card.assets).length)),
      deck_linked_cards: cards.filter(card => array(card.deckIds).length > 0).length,
      set_linked_cards: cards.filter(card => array(card.setIds).length > 0).length,
      avatar_links: sum(cards.map(card => array(card.avatarLinks).length))
    }
  };
}

function summarizeSongs(store) {
  const songs = array(store.songs);
  const ids = new Set(songs.map(song => cleanId(song.cardId || song.id)).filter(Boolean));
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    ids,
    public: {
      cards: songs.length,
      distinct_ids: ids.size,
      record_schema_versions: histogram(songs.map(song => song.schemaVersion || 'unknown')),
      status: histogram(songs.map(song => song.status || 'unknown')),
      lore_status: histogram(songs.map(song => song.loreStatus || 'unknown'))
    }
  };
}

function summarizeMediaLibrary(store) {
  const records = array(store.records);
  return {
    schema_version: String(store.schemaVersion || 'unknown'),
    public: {
      records: records.length,
      batches: array(store.batches).length,
      media_types: histogram(records.map(record => record.mediaType || 'unknown')),
      source_kinds: histogram(records.map(record => record.sourceKind || 'unknown')),
      relationships: sum(records.map(record => array(record.relationships).length))
    }
  };
}

function summarizeDevProto(cardsRoot, mediaRoot, runsRoot) {
  const cardFiles = markdownFiles(cardsRoot);
  const mediaFiles = markdownFiles(mediaRoot);
  const runFiles = markdownFiles(runsRoot);
  const fullIds = new Set();
  const fullRecords = [];
  const pointers = [];
  for (const file of cardFiles) {
    const markdown = readFileSync(file, 'utf8');
    const { attributes, body } = parseMarkdownFrontmatter(markdown);
    const id = cleanId(attributes.card_id);
    if (!id || attributes.type === 'card-pointer') {
      const target = body.match(/Historical source card retained for provenance:\s*\[\[([^\]]+)\]\]/i)?.[1] || '';
      pointers.push({ pointer: basename(file, '.md'), target: basename(target) });
      continue;
    }
    fullIds.add(id);
    fullRecords.push({ id, title: String(attributes.title || ''), card_type: String(attributes.card_type || 'unknown'), state: String(attributes.state || 'unknown'), run_id: cleanId(attributes.run_id), parent_artifact: String(attributes.parent_artifact || ''), topics: array(attributes.topics) });
  }
  const titleGroups = groupBy(fullRecords, record => normalizeTitle(record.title));
  const duplicateTitles = [...titleGroups.entries()].filter(([key, records]) => key && new Set(records.map(record => record.id)).size > 1);
  const mediaTypes = {};
  const orphans = [];
  for (const file of mediaFiles) {
    const markdown = readFileSync(file, 'utf8');
    const { attributes } = parseMarkdownFrontmatter(markdown);
    const type = normalizeMediaType(attributes.media_kind);
    mediaTypes[type] = (mediaTypes[type] || 0) + 1;
    const parentId = cleanId(attributes.parent_card_id);
    if (!parentId || !fullIds.has(parentId)) orphans.push({ media_id: cleanId(attributes.card_id), parent_id: parentId, media_kind: type });
  }
  const topicSet = new Set(fullRecords.flatMap(record => record.topics.map(String)));
  const publicSummary = {
    wiki_records: cardFiles.length,
    full_cards: fullRecords.length,
    pointers: { count: pointers.length, digest: digest(pointers) },
    semantic_types: { count: new Set(fullRecords.map(record => record.card_type)).size, histogram: histogram(fullRecords.map(record => record.card_type)) },
    states: histogram(fullRecords.map(record => record.state)),
    topics: topicSet.size,
    runs: new Set(fullRecords.map(record => record.run_id).filter(Boolean)).size,
    run_records: runFiles.length,
    parent_artifacts: new Set(fullRecords.map(record => record.parent_artifact).filter(Boolean)).size,
    duplicate_title_editions: { groups: duplicateTitles.length, records: sum(duplicateTitles.map(([, records]) => records.length)), digest: digest(duplicateTitles.map(([title, records]) => ({ title_digest: digest(title), ids: records.map(record => record.id).sort() }))) },
    media_records: mediaFiles.length,
    media_types: sortObject(mediaTypes),
    orphan_media: { count: orphans.length, digest: digest(orphans) }
  };
  return {
    full_ids: fullIds,
    fingerprints: { cards: directoryFingerprint(cardsRoot), media: directoryFingerprint(mediaRoot), runs: directoryFingerprint(runsRoot) },
    public: publicSummary
  };
}

function summarizeDevProjection(path) {
  const before = statSync(path);
  const db = new DatabaseSync(path, { readOnly: true });
  let rows;
  let setMemberships;
  let projectionMeta;
  let userVersion;
  try {
    db.exec('BEGIN');
    rows = db.prepare('SELECT id, type, media_kind, parent_id FROM cards WHERE is_deleted = 0').all();
    setMemberships = Number(db.prepare("SELECT SUM(CASE WHEN json_valid(metadata_json) THEN COALESCE(json_array_length(json_extract(metadata_json, '$.memberOfSets')), 0) ELSE 0 END) AS count FROM cards WHERE is_deleted = 0").get().count || 0);
    projectionMeta = Object.fromEntries(db.prepare('SELECT key, value FROM projection_meta ORDER BY key').all().map(row => [row.key, row.value]));
    userVersion = Number(db.prepare('PRAGMA user_version').get().user_version || 0);
    db.exec('COMMIT');
  } finally {
    db.close();
  }
  const after = statSync(path);
  const ids = new Set(rows.map(row => cleanId(row.id)).filter(Boolean));
  const parentRows = rows.filter(row => cleanId(row.parent_id));
  const resolved = parentRows.filter(row => ids.has(cleanId(row.parent_id))).length;
  const fingerprint = sha256(readFileSync(path));
  return {
    ids,
    user_version: userVersion,
    projection_version: projectionMeta.projection_version || 'unknown',
    fingerprint,
    observed_bytes: after.size,
    public: {
      active_rows: rows.length,
      types: histogram(rows.map(row => row.type || 'unknown')),
      media_kinds: histogram(rows.map(row => row.media_kind || 'none')),
      image_rows: rows.filter(row => row.media_kind === 'image').length,
      video_rows: rows.filter(row => row.media_kind === 'video').length,
      parent_links: { total: parentRows.length, resolved, unresolved: parentRows.length - resolved },
      set_memberships: setMemberships,
      set_rows: rows.filter(row => row.type === 'set').length,
      projection_meta: { projection_version: projectionMeta.projection_version || null, checkpoint: projectionMeta.card_library_index_last_seq || null },
      consistent_read: before.size === after.size && before.mtimeMs === after.mtimeMs
    }
  };
}

function summarizeIdentity(sourceIds, placeOccurrences) {
  const families = new Map();
  for (const [family, ids] of Object.entries(sourceIds)) for (const id of ids) {
    if (!families.has(id)) families.set(id, new Set());
    families.get(id).add(family);
  }
  const explicitRecords = sourceIds.avatar.size + sourceIds.item.size + sourceIds.tarot.size + Object.values(placeOccurrences).reduce((total, count) => total + count, 0) + sourceIds.song.size;
  const itemTarot = intersectionSummary(sourceIds.item, sourceIds.tarot);
  const duplicatePlaces = Object.entries(placeOccurrences).filter(([, count]) => count > 1);
  const builderUnion = new Set([...sourceIds.avatar, ...sourceIds.item, ...sourceIds.tarot, ...sourceIds.place, ...sourceIds.song]);
  const crossFamily = [...families.entries()].filter(([, value]) => value.size > 1).map(([id, value]) => ({ id, families: [...value].sort() }));
  return {
    explicit_builder_records: explicitRecords,
    distinct_builder_ids: builderUnion.size,
    item_tarot_shared_ids: itemTarot,
    duplicate_place_card_ids: { groups: duplicatePlaces.length, records: sum(duplicatePlaces.map(([, count]) => count)), digest: digest(duplicatePlaces) },
    cross_family_identity_ids: { count: crossFamily.length, digest: digest(crossFamily) },
    rule: 'exact_ids_only_no_title_guessing'
  };
}

function flattenObserved(report) {
  return {
    'avatar_builder.avatar_cards': report.avatar_builder.avatars.cards,
    'avatar_builder.item_cards': report.avatar_builder.items.cards,
    'avatar_builder.avatar_inventories': report.avatar_builder.inventory.avatar_inventories,
    'avatar_builder.places': report.avatar_builder.scenes.places,
    'avatar_builder.scenes': report.avatar_builder.scenes.scenes,
    'avatar_builder.episodes': report.avatar_builder.scenes.episodes,
    'avatar_builder.volumes': report.avatar_builder.scenes.volumes,
    'avatar_builder.timelines': report.avatar_builder.scenes.timelines,
    'avatar_builder.tarot_cards': report.avatar_builder.tarot.cards,
    'avatar_builder.tarot_decks': report.avatar_builder.tarot.decks,
    'avatar_builder.tarot_sets': report.avatar_builder.tarot.sets,
    'avatar_builder.song_cards': report.avatar_builder.songs.cards,
    'avatar_builder.media_records': report.avatar_builder.media_library.records,
    'identity.explicit_builder_records': report.identity.explicit_builder_records,
    'identity.distinct_builder_ids': report.identity.distinct_builder_ids,
    'identity.item_tarot_shared_ids': report.identity.item_tarot_shared_ids.count,
    'identity.duplicate_place_card_ids': report.identity.duplicate_place_card_ids.groups,
    'dev_proto.wiki_records': report.dev_proto.wiki_records,
    'dev_proto.full_cards': report.dev_proto.full_cards,
    'dev_proto.pointers': report.dev_proto.pointers.count,
    'dev_proto.semantic_types': report.dev_proto.semantic_types.count,
    'dev_proto.topics': report.dev_proto.topics,
    'dev_proto.runs': report.dev_proto.runs,
    'dev_proto.parent_artifacts': report.dev_proto.parent_artifacts,
    'dev_proto.duplicate_title_groups': report.dev_proto.duplicate_title_editions.groups,
    'dev_proto.duplicate_title_records': report.dev_proto.duplicate_title_editions.records,
    'dev_proto.media_records': report.dev_proto.media_records,
    'dev_proto.orphan_media': report.dev_proto.orphan_media.count,
    'dev_projection.active_rows': report.dev_projection.active_rows,
    'dev_projection.image_rows': report.dev_projection.image_rows,
    'dev_projection.video_rows': report.dev_projection.video_rows,
    'dev_projection.parent_links': report.dev_projection.parent_links.total,
    'dev_projection.resolved_parents': report.dev_projection.parent_links.resolved,
    'dev_projection.unresolved_parents': report.dev_projection.parent_links.unresolved,
    'dev_projection.set_memberships': report.dev_projection.set_memberships,
    'dev_projection.set_rows': report.dev_projection.set_rows
  };
}

function readJson(path, locator) {
  const buffer = readFileSync(path);
  return { data: JSON.parse(buffer.toString('utf8')), locator, fingerprint: sha256(buffer), observed_bytes: buffer.length };
}

function provider(id, sourceRole, loaded, schemaVersion, interfaceName) {
  return { provider_id: id, source_role: sourceRole, schema_version: schemaVersion, adapter_version: CARD_MULTIVERSE_CENSUS_VERSION, interface: interfaceName, locator: loaded.locator, fingerprint: loaded.fingerprint, observed_bytes: loaded.observed_bytes, source_mutated: false };
}

function providerFromTree(id, role, fingerprint, schemaVersion, interfaceName) {
  return { provider_id: id, source_role: role, schema_version: schemaVersion, adapter_version: CARD_MULTIVERSE_CENSUS_VERSION, interface: interfaceName, fingerprint: fingerprint.sha256, observed_bytes: fingerprint.bytes, records: fingerprint.files, source_mutated: false };
}

function directoryFingerprint(root) {
  const files = walk(root).sort();
  const entries = files.map(path => { const buffer = readFileSync(path); return { path: relative(root, path), bytes: buffer.length, sha256: sha256(buffer) }; });
  return { sha256: digest(entries), bytes: sum(entries.map(entry => entry.bytes)), files: entries.length };
}

function walk(root) {
  const result = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) result.push(...walk(path));
    else if (entry.isFile()) result.push(path);
  }
  return result;
}

function markdownFiles(root) {
  return walk(root).filter(path => path.endsWith('.md')).sort();
}

function intersectionSummary(left, right) {
  const ids = [...left].filter(id => right.has(id)).sort();
  return { count: ids.length, digest: digest(ids) };
}

function groupBy(values, keyFn) {
  const result = new Map();
  for (const value of values) { const key = keyFn(value); if (!result.has(key)) result.set(key, []); result.get(key).push(value); }
  return result;
}

function normalizeTitle(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function normalizeMediaType(value, mime = '') {
  const raw = String(value || String(mime).split('/')[0] || 'unknown').toLowerCase();
  if (raw.includes('image')) return 'image';
  if (raw.includes('video')) return 'video';
  if (raw.includes('audio')) return 'audio';
  if (raw.includes('model') || raw.includes('3d') || raw.includes('mesh') || raw.includes('gltf') || raw.includes('glb')) return 'model';
  if (raw.includes('text') || raw.includes('document') || raw.includes('pdf')) return 'document';
  return raw || 'unknown';
}

function cleanId(value) { return String(value || '').trim(); }
function array(value) { return Array.isArray(value) ? value : []; }
function sum(values) { return values.reduce((total, value) => total + Number(value || 0), 0); }
function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
function digest(value) { return sha256(JSON.stringify(value)); }
function histogram(values) { const result = {}; for (const value of values) { const key = String(value ?? 'unknown'); result[key] = (result[key] || 0) + 1; } return sortObject(result); }
function sortObject(value) { return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right))); }
