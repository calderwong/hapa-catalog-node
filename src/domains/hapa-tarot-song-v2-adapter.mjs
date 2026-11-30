import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createCardEnvelopeV2 } from './hapa-card-envelope-v2.mjs';
import { DEFAULT_CARD_MULTIVERSE_PATHS } from './hapa-card-multiverse-census.mjs';

const PRIVATE_FIELD = /(mind|journal|note|prompt|path|contact|lyrics?)/i;
const LOCAL_PATH = /(?:\/Users\/|[A-Za-z]:\\|file:\/\/)/i;

function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
function stable(value) { if (Array.isArray(value)) return value.map(stable); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])); return value; }
function digest(value) { return sha256(JSON.stringify(stable(value))); }
function strings(values) { return [...new Set((Array.isArray(values) ? values : []).map(value => String(value).trim()).filter(Boolean))].sort(); }
function linkIds(values, keys) { return [...new Set((Array.isArray(values) ? values : []).map(value => { if (!value || typeof value !== 'object') return String(value || '').trim(); for (const key of keys) if (value[key]) return String(value[key]).trim(); return ''; }).filter(Boolean))].sort(); }
function safeText(value) { const text = String(value || ''); return LOCAL_PATH.test(text) ? '' : text; }
function histogram(values) { const counts = {}; for (const value of values) counts[String(value || 'unknown')] = (counts[String(value || 'unknown')] || 0) + 1; return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))); }

function mediaAsset(asset) {
  const metadata = asset?.metadata || {};
  return {
    asset_id: String(asset?.id || ''),
    name: String(asset?.name || ''),
    media_type: String(asset?.type || metadata.mimeType?.split('/')[0] || 'unknown'),
    requirement_id: asset?.requirementId || null,
    source_asset_id: metadata.sourceAssetId || null,
    tags: strings(asset?.tags),
    dimensions: { width: Number(metadata.width || 0) || null, height: Number(metadata.height || 0) || null },
    content_fingerprint: metadata.fingerprint ? digest(metadata.fingerprint) : null,
    buyer_uri_available: Boolean(asset?.uri && !LOCAL_PATH.test(String(asset.uri)))
  };
}

function unsafeFields(record, prefix = '') {
  const result = [];
  if (!record || typeof record !== 'object') return result;
  for (const [key, value] of Object.entries(record)) {
    const field = prefix ? `${prefix}.${key}` : key;
    if (PRIVATE_FIELD.test(key)) { result.push({ field, reason_code: 'private_buyer_field_prohibited' }); continue; }
    if (typeof value === 'string' && LOCAL_PATH.test(value)) result.push({ field, reason_code: 'local_path_prohibited' });
    else if (value && typeof value === 'object') result.push(...unsafeFields(value, field));
  }
  return result;
}

function quarantine(record, family, identity = record?.id || record?.cardId) {
  const ref = digest(record).slice(0, 24);
  const rows = unsafeFields(record).map(field => ({ record_ref: ref, family, ...field, disposition: 'field_quarantined' }));
  if (!String(identity || '').trim()) rows.push({ record_ref: ref, family, field: 'id', reason_code: 'incomplete_identity', disposition: 'record_quarantined' });
  return rows;
}

function tarotProjection(card, fingerprint, itemIds) {
  const id = String(card.id).trim();
  const assets = [...(card.assets || []), ...(card.asset ? [card.asset] : [])]
    .filter((asset, index, all) => asset && all.findIndex(candidate => candidate?.id === asset.id) === index)
    .map(mediaAsset);
  const sharedItem = itemIds.has(id);
  return {
    envelope: createCardEnvelopeV2({
      product_id: `hapa-card:avatar-builder-tarot:${id}`,
      source_record_id: id,
      name: card.title || id,
      provider_id: 'provider:avatar-builder-tarot',
      source_family: 'hapa_avatar_builder_tarot',
      native_schema: card.schemaVersion || 'unknown',
      schema_kind: 'tarot_card',
      semantic_type: card.cardType || 'Tarot Card',
      formation_grade: card.enrichment?.status === 'complete' ? 'refined' : card.status === 'complete' ? 'formed' : 'unknown',
      formation_evidence: card.enrichment ? [`enrichment-digest:${digest(card.enrichment)}`] : [],
      forge_state: String(card.status || '').includes('forg') ? 'forged' : 'unknown',
      source_sets: strings(card.setIds).map(value => `source-set:${value}`),
      commerce_mode: 'browse_only',
      assets: assets.filter(asset => asset.asset_id).map(asset => ({ id: asset.asset_id, provider_id: 'provider:avatar-builder-tarot', relationship: 'tarot_asset' })),
      derived_from: sharedItem ? [{ id: `hapa-card:avatar-builder-item:${id}`, provider_id: 'provider:avatar-builder-item', relationship: 'projection_of_shared_source_id' }] : [],
      source_fingerprint: digest(card)
    }),
    buyer: {
      title: String(card.title || id),
      card_type: String(card.cardType || 'unknown'),
      status: String(card.status || 'unknown'),
      arcana: safeText(card.arcana),
      suit: safeText(card.suit),
      number: card.number ?? null,
      orientation: safeText(card.orientation),
      keywords: strings(card.keywords),
      meaning: safeText(card.meaning),
      reversed_meaning: safeText(card.reversedMeaning),
      source_deck_ids: strings(card.deckIds),
      source_set_ids: strings(card.setIds),
      avatar_links: (card.avatarLinks || []).map(link => ({ avatar_id: String(link.avatarId || ''), role: String(link.role || ''), tags: strings(link.tags), linked_at: link.linkedAt || null })),
      assets,
      enrichment: card.enrichment ? {
        status: String(card.enrichment.status || 'unknown'),
        confidence: Number(card.enrichment.confidence || 0) || null,
        symbolic_summary: safeText(card.enrichment.symbolicSummary),
        visual_description: safeText(card.enrichment.visualDescription),
        visual_labels: strings(card.enrichment.visualLabels),
        tags: strings(card.enrichment.tags),
        needs_review: Boolean(card.enrichment.needsReview)
      } : null
    },
    operator_evidence: { raw_schema: String(card.schemaVersion || 'unknown'), raw_field_inventory: Object.keys(card).sort(), record_fingerprint: digest(card), provider_fingerprint: fingerprint, shared_item_id: sharedItem }
  };
}

function collectionProjection(record, kind, fingerprint) {
  const id = String(record.id).trim();
  return {
    envelope: createCardEnvelopeV2({
      product_id: `hapa-card:avatar-builder-tarot-${kind}:${id}`,
      source_record_id: id,
      name: record.title || id,
      provider_id: 'provider:avatar-builder-tarot',
      source_family: 'hapa_avatar_builder_tarot',
      native_schema: record.schemaVersion || 'unknown',
      schema_kind: kind,
      semantic_type: kind === 'deck' ? 'Source Tarot Deck' : 'Source Tarot Set',
      source_sets: kind === 'set' ? [`source-set:${id}`] : [],
      commerce_mode: 'browse_only',
      availability_state: 'not_applicable',
      source_fingerprint: digest(record)
    }),
    buyer: { title: String(record.title || id), subtitle: safeText(record.subtitle), description: safeText(record.description), status: String(record.status || 'unknown'), tags: strings(record.tags), member_card_ids: strings(record.cardIds), avatar_links: (record.avatarLinks || []).map(link => ({ avatar_id: String(link.avatarId || ''), role: String(link.role || '') })) },
    operator_evidence: { raw_schema: String(record.schemaVersion || 'unknown'), raw_field_inventory: Object.keys(record).sort(), record_fingerprint: digest(record), provider_fingerprint: fingerprint }
  };
}

function songProjection(song, fingerprint) {
  const id = String(song.cardId || song.id).trim();
  const audio = song.audio || {};
  const attachments = song.attachments || {};
  const stems = (song.stems || []).map(stem => ({ stem_id: String(stem.id || ''), kind: String(stem.kind || 'unknown'), title: String(stem.title || ''), stem_count: Number(stem.stemCount || 0) || null, buyer_uri_available: Boolean(stem.uri && !LOCAL_PATH.test(String(stem.uri))) }));
  return {
    envelope: createCardEnvelopeV2({
      product_id: `hapa-card:avatar-builder-song:${id}`,
      source_record_id: id,
      name: song.title || id,
      provider_id: 'provider:avatar-builder-song',
      source_family: 'hapa_avatar_builder_song',
      native_schema: song.schemaVersion || 'unknown',
      schema_kind: 'song',
      semantic_type: 'Song Card',
      media_subtype: 'audio',
      canon_state: song.loreStatus === 'canon' ? 'canon' : 'unknown',
      formation_grade: song.status === 'complete' ? 'formed' : 'unknown',
      source_sets: song.albumId ? [`source-set:${song.albumId}`] : [],
      commerce_mode: 'bundled_asset',
      assets: stems.filter(stem => stem.stem_id).map(stem => ({ id: stem.stem_id, provider_id: 'provider:avatar-builder-song', relationship: 'audio_stem' })),
      source_fingerprint: digest(song)
    }),
    buyer: {
      title: String(song.title || id),
      status: String(song.status || 'unknown'),
      lore_status: String(song.loreStatus || 'unknown'),
      album_id: safeText(song.albumId),
      album_title: safeText(song.albumTitle),
      track_number: song.trackNumber ?? null,
      tags: strings(song.tags),
      authorship: { author: safeText(song.authorship?.author || song.author), rights_status: safeText(song.authorship?.rightsStatus), singer_perspective_rule: safeText(song.authorship?.singerPerspectiveRule) },
      lore: song.lore ? { summary: safeText(song.lore.summary), mood: safeText(song.lore.mood), genesis_use: safeText(song.lore.genesisUse), learning_thing: safeText(song.lore.learningThing), relationship_lens: safeText(song.lore.relationshipLens), broad_game_mechanic: safeText(song.lore.broadGameMechanic) } : null,
      audio: { duration: Number(audio.duration || 0) || null, model: safeText(audio.model), registry_track_id: safeText(audio.registryTrackId), local_available: Boolean(audio.localAvailable), buyer_audio_available: [audio.mp3Uri, audio.wavUri].some(uri => uri && !LOCAL_PATH.test(String(uri))) },
      stems,
      links: { avatar_ids: linkIds(attachments.avatarLinks, ['avatarId', 'id']), card_ids: linkIds(attachments.cardLinks, ['cardId', 'id']), scene_ids: linkIds(attachments.sceneLinks, ['sceneId', 'id']), source_card_id: safeText(song.lineage?.sourceCardId), source_song_id: safeText(song.lineage?.sourceSongId), registry_track_id: safeText(song.lineage?.registryTrackId) },
      performance_perspective: song.performancePerspective ? { avatar_id: safeText(song.performancePerspective.avatarId), avatar_name: safeText(song.performancePerspective.avatarName), team_id: safeText(song.performancePerspective.teamId), team_color: safeText(song.performancePerspective.teamColor), voice_function: safeText(song.performancePerspective.voiceFunction), relationship_focus: safeText(song.performancePerspective.relationshipFocus) } : null,
      visualizer_count: (song.visualizers || []).length,
      media_count: (song.media || []).length,
      story_beat_count: (song.storyBeats || []).length,
      timed_text_segment_count: (song.lyricTimings || []).length,
      song_text_available: Boolean(song.lyrics)
    },
    operator_evidence: { raw_schema: String(song.schemaVersion || 'unknown'), raw_field_inventory: Object.keys(song).sort(), record_fingerprint: digest(song), provider_fingerprint: fingerprint, lyrics_digest: digest(song.lyrics || null), source_lineage_digest: digest(song.lineage || null) }
  };
}

export function buildTarotSongV2Projection({ tarotStorePath = DEFAULT_CARD_MULTIVERSE_PATHS.tarotStore, songStorePath = DEFAULT_CARD_MULTIVERSE_PATHS.songStore, itemStorePath = DEFAULT_CARD_MULTIVERSE_PATHS.itemStore } = {}) {
  const tarotBytes = readFileSync(tarotStorePath); const songBytes = readFileSync(songStorePath); const itemBytes = readFileSync(itemStorePath);
  const tarotStore = JSON.parse(tarotBytes); const songStore = JSON.parse(songBytes); const itemStore = JSON.parse(itemBytes);
  const tarotFingerprint = sha256(tarotBytes); const songFingerprint = sha256(songBytes); const itemIds = new Set((itemStore.cards || []).map(card => String(card.id || '').trim()).filter(Boolean));
  const tarotCards = (tarotStore.cards || []).filter(card => String(card.id || '').trim()).map(card => tarotProjection(card, tarotFingerprint, itemIds));
  const decks = (tarotStore.decks || []).filter(record => String(record.id || '').trim()).map(record => collectionProjection(record, 'deck', tarotFingerprint));
  const sets = (tarotStore.sets || []).filter(record => String(record.id || '').trim()).map(record => collectionProjection(record, 'set', tarotFingerprint));
  const songs = (songStore.songs || []).filter(song => String(song.cardId || song.id || '').trim()).map(song => songProjection(song, songFingerprint));
  const quarantineRows = [...(tarotStore.cards || []).flatMap(record => quarantine(record, 'tarot')), ...(tarotStore.decks || []).flatMap(record => quarantine(record, 'tarot_deck')), ...(tarotStore.sets || []).flatMap(record => quarantine(record, 'tarot_set')), ...(songStore.songs || []).flatMap(record => quarantine(record, 'song', record.cardId || record.id))].sort((a, b) => `${a.record_ref}:${a.field}`.localeCompare(`${b.record_ref}:${b.field}`));
  const projectionEdges = tarotCards.filter(record => record.operator_evidence.shared_item_id).map(record => ({ edge_type: 'same_source_id_projection', from_product_id: record.envelope.identity.product_id, to_product_id: `hapa-card:avatar-builder-item:${record.envelope.identity.source_record_id}`, evidence: 'exact_source_id', truth_status: 'source_backed' }));
  return {
    schema_version: 'hapa.tarot-song-catalog-projection.v2', truth_status: 'verified_read_only_source_projection',
    providers: [{ provider_id: 'provider:avatar-builder-tarot', native_schema: tarotStore.schemaVersion || 'unknown', fingerprint: tarotFingerprint, mutation_mode: 'read_only' }, { provider_id: 'provider:avatar-builder-song', native_schema: songStore.schemaVersion || 'unknown', fingerprint: songFingerprint, mutation_mode: 'read_only' }],
    tarot_cards: tarotCards, source_decks: decks, source_sets: sets, songs, projection_edges: projectionEdges, quarantine: quarantineRows,
    summary: { tarot_cards: tarotCards.length, tarot_decks: decks.length, tarot_sets: sets.length, songs: songs.length, shared_item_tarot_ids: projectionEdges.length, tarot_only_ids: tarotCards.length - projectionEdges.length, tarot_status: histogram(tarotCards.map(record => record.buyer.status)), song_status: histogram(songs.map(record => record.buyer.status)), tarot_assets: tarotCards.reduce((sum, record) => sum + record.buyer.assets.length, 0), tarot_avatar_links: tarotCards.reduce((sum, record) => sum + record.buyer.avatar_links.length, 0), song_cross_media_links: songs.reduce((sum, record) => sum + record.buyer.links.avatar_ids.length + record.buyer.links.card_ids.length + record.buyer.links.scene_ids.length, 0), quarantined_fields: quarantineRows.filter(row => row.disposition === 'field_quarantined').length, quarantined_records: quarantineRows.filter(row => row.disposition === 'record_quarantined').length },
    privacy: { lyrics_emitted: false, prompts_notes_emitted: false, filesystem_paths_emitted: false, raw_records_emitted: false, sensitive_content_represented_by_digests_or_counts: true },
    projection_digest: digest({ tarotCards, decks, sets, songs, projectionEdges, quarantineRows }), source_mutated: false, external_writes: 0
  };
}
