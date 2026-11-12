import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HAPA_AVATAR_BUILDER_ROOT } from '../path-defaults.mjs';
import {
  DEFAULT_TAXONOMY_PATH,
  EMPTY_BUCKETS,
  inventoryRecord,
  loadVocabulary,
  mediaType,
  sortedUnique,
  sourceIdentity
} from './hapa-card-source-adapters.mjs';

export const TAROT_SOURCE_FAMILY = 'hapa_avatar_builder_tarot';
export const SONG_SOURCE_FAMILY = 'hapa_avatar_builder_song';
export const DEFAULT_TAROT_STORE_PATH = join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'tarot-store.json');
export const DEFAULT_SONG_STORE_PATH = join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'hapa-songs-store.json');

const LOCAL_PATH = /(?:\/Users\/|[A-Za-z]:\\|file:\/\/)/i;
const COVER_FILE_NAMES = Object.freeze(['cover.jpeg', 'cover.jpg', 'cover.png']);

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

/** Buyer-facing text never carries a workstation path. */
function safeText(value) {
  const text = String(value || '').trim();
  return LOCAL_PATH.test(text) ? '' : text;
}

function firstText(...values) {
  for (const value of values) {
    const text = safeText(value);
    if (text) return text;
  }
  return '';
}

function isoOrNull(value) {
  const time = Date.parse(String(value || ''));
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

/** Resolve a media type from the declared type, falling back to the MIME type or file extension. */
function resolvedMediaType(type, mimeType, uri = '') {
  const declared = mediaType(type, mimeType);
  if (declared !== 'other') return declared;
  const fromMime = mediaType('', mimeType);
  if (fromMime !== 'other') return fromMime;
  const extension = String(uri).split('?')[0].split('.').pop().toLowerCase();
  if (['md', 'txt', 'pdf'].includes(extension)) return 'document';
  return 'other';
}

/** A `/media/...` URI is relative to the owner's data root and outlives moved storage paths. */
function sourcePathFor(uri, storagePath) {
  const value = String(uri || '');
  if (value.startsWith('/media/')) return value;
  return storagePath || value || null;
}

function sourceTotals(inventory) {
  return inventory.reduce((acc, item) => {
    for (const [type, count] of Object.entries(item.pool.buckets)) acc[type] += count;
    acc.total += item.pool.total_units;
    return acc;
  }, { ...EMPTY_BUCKETS, total: 0 });
}

function sourceResult({ sourceFamily, products, inventory, quarantine, sourceText }) {
  products.sort((a, b) => a.product.product_id.localeCompare(b.product.product_id));
  inventory.sort((a, b) => a.pool.product_id.localeCompare(b.pool.product_id));
  quarantine.sort((a, b) => a.quarantine_id.localeCompare(b.quarantine_id));
  return {
    source_family: sourceFamily,
    products,
    inventory,
    quarantine,
    summary: {
      products: products.length,
      skus: products.length,
      products_with_inventory: inventory.filter(item => item.pool.total_units > 0).length,
      zero_inventory_products: inventory.filter(item => item.pool.total_units === 0).length,
      accepted_media: sourceTotals(inventory),
      quarantined_media: quarantine.length,
      source_store_sha256: sha256(sourceText)
    }
  };
}

function assertSourceId(sourceId, label, seen) {
  if (!sourceId) throw new Error(`${label} is missing id.`);
  if (/\s/.test(sourceId)) throw new Error(`${label} id contains whitespace: ${sourceId}`);
  if (seen.has(sourceId)) throw new Error(`Duplicate ${label} id: ${sourceId}`);
  seen.add(sourceId);
}

function tarotAssets(card) {
  const all = [...(Array.isArray(card.assets) ? card.assets : []), ...(card.asset ? [card.asset] : [])].filter(Boolean);
  return all.filter((asset, index) => !asset.id || all.findIndex(candidate => candidate.id === asset.id) === index);
}

/**
 * Read Hapa Avatar Builder's Tarot library as sellable Card products.
 *
 * The source is read only. A Tarot Card's editorial status stays in its attributes; draft-stage
 * prompt notes and OCR text are never emitted. Inline `data:` media is registered without its
 * payload, so it counts as inventory the storefront cannot resolve to a file.
 */
export function readAvatarBuilderTarotCardCatalog({
  tarotStorePath = DEFAULT_TAROT_STORE_PATH,
  taxonomyPath = DEFAULT_TAXONOMY_PATH
} = {}) {
  const vocabulary = loadVocabulary(taxonomyPath);
  const rule = vocabulary.avatar_builder_tarot_rule;
  if (!rule) throw new Error('Taxonomy vocabulary has no avatar_builder_tarot_rule.');
  const sourceText = readFileSync(tarotStorePath, 'utf8');
  const store = JSON.parse(sourceText);
  const deckTitle = new Map((store.decks || []).map(deck => [String(deck.id), String(deck.title || deck.id)]));
  const setTitle = new Map((store.sets || []).map(set => [String(set.id), String(set.title || set.id)]));
  const products = [];
  const inventory = [];
  const quarantine = [];
  const seen = new Set();

  for (const card of store.cards || []) {
    const sourceId = String(card.id || '').trim();
    assertSourceId(sourceId, 'Avatar Builder Tarot Card', seen);
    const identity = sourceIdentity(TAROT_SOURCE_FAMILY, sourceId);
    const assets = tarotAssets(card);
    const deckIds = (card.deckIds || []).map(String).sort();
    const setIds = (card.setIds || []).map(String).sort();
    const name = String(card.title || sourceId);
    const taxonomy = {
      schema_version: 'hapa.card-taxonomy.v1',
      source_family: TAROT_SOURCE_FAMILY,
      product_class: 'tarot_card',
      primary_category: rule.primary_category,
      categories: ['hapa-card', 'hapa-avatar-builder', 'tarot-card', rule.primary_category],
      topics: sortedUnique([...deckIds.map(id => deckTitle.get(id) || id), ...setIds.map(id => setTitle.get(id) || id)]),
      tags: sortedUnique([...(card.keywords || []), card.cardType]),
      facets: {
        card_type: sortedUnique([card.cardType]),
        status: sortedUnique([card.status]),
        deck: sortedUnique(deckIds),
        set: sortedUnique(setIds),
        media_type: sortedUnique(assets.map(asset => resolvedMediaType(asset.type, asset.metadata?.mimeType, asset.uri)))
      },
      raw: { card_type: card.cardType || null, keywords: card.keywords || [], status: card.status || null, deck_ids: deckIds, set_ids: setIds },
      mapping: { vocabulary_id: vocabulary.vocabulary_id, rule_id: rule.rule_id, fallback_used: false }
    };
    products.push({
      schema_version: 'hapa.card-catalog-product.v1',
      product: {
        product_id: identity.productId,
        source_family: TAROT_SOURCE_FAMILY,
        source_card_id: sourceId,
        name,
        description: firstText(card.meaning, card.enrichment?.symbolicSummary, card.enrichment?.textSynopsis, name),
        product_class: 'tarot_card',
        lifecycle: 'active',
        rights_owner_entity_id: 'entity:the-hapa-protocol',
        aliases: [],
        taxonomy,
        attributes: {
          source_schema_version: card.schemaVersion || null,
          source_status: card.status || null,
          card_type: card.cardType || null,
          number: card.number ?? null,
          suit: safeText(card.suit) || null,
          arcana: safeText(card.arcana) || null,
          orientation: safeText(card.orientation) || null,
          reversed_meaning: safeText(card.reversedMeaning) || null,
          deck_ids: deckIds,
          set_ids: setIds,
          asset_count: assets.length,
          enrichment_status: card.enrichment?.status || null
        },
        created_at: isoOrNull(card.createdAt),
        updated_at: isoOrNull(card.updatedAt)
      },
      sku: {
        sku_id: identity.skuId,
        sku: identity.sku,
        product_id: identity.productId,
        name,
        status: 'active',
        fulfillment_type: 'digital_card_media',
        identifiers: { source_card_id: sourceId, slug: card.slug || '' },
        attributes: {}
      },
      provenance: {
        truth_status: 'source_backed',
        source_family: TAROT_SOURCE_FAMILY,
        source_card_id: sourceId,
        source_path: `${tarotStorePath}#cards/${sourceId}`,
        source_contract: String(card.schemaVersion || 'hapa.tarot-card.v1'),
        source_fingerprint: digest(card),
        source_created_at: isoOrNull(card.createdAt),
        source_updated_at: isoOrNull(card.updatedAt),
        lineage: { deck_ids: deckIds, set_ids: setIds, primary_asset_id: card.primaryAssetId || null },
        source_mutated: false
      }
    });

    const units = [];
    for (const [index, asset] of assets.entries()) {
      const sourceMediaId = String(asset.id || '').trim();
      const type = resolvedMediaType(asset.type, asset.metadata?.mimeType, asset.uri);
      if (!sourceMediaId) {
        quarantine.push({
          quarantine_id: `quarantine:avatar-builder-tarot:${sourceId}:asset-${index}`,
          source_family: TAROT_SOURCE_FAMILY,
          source_media_id: `asset-${index}`,
          candidate_product_id: identity.productId,
          media_type: type,
          reason_code: 'missing_source_identity',
          reason: 'Tarot Card asset has no stable id.',
          source_record_path: `${tarotStorePath}#cards/${sourceId}/assets/${index}`,
          suggested_remediation: 'Assign a stable asset id in the Hapa Avatar Builder Tarot library.',
          status: 'open'
        });
        continue;
      }
      const inline = String(asset.uri || '').startsWith('data:');
      const uri = inline ? null : (asset.uri || null);
      units.push({
        media_unit_id: `media-unit:avatar-builder-tarot:${sourceId}:${sourceMediaId}`,
        pool_id: identity.poolId,
        product_id: identity.productId,
        source_media_id: sourceMediaId,
        media_type: type,
        assignment_key: `${identity.productId}|${sourceMediaId}`,
        uri,
        source_path: inline ? null : sourcePathFor(asset.uri, asset.metadata?.storage?.path),
        mime_type: asset.metadata?.mimeType || (inline ? String(asset.uri).slice(5).split(/[;,]/)[0] : null) || null,
        source_authority: 'tarot_card_direct_asset',
        status: 'assignable',
        attributes: {
          name: asset.name || null,
          requirement_id: asset.requirementId || null,
          role: asset.metadata?.tarotMediaRole || null,
          primary: sourceMediaId === card.primaryAssetId,
          tags: asset.tags || [],
          size_bytes: asset.metadata?.sizeBytes || null,
          width: asset.metadata?.width || null,
          height: asset.metadata?.height || null,
          duration: asset.metadata?.duration || null,
          inline_media: inline ? 'data_uri_payload_not_registered' : null
        },
        provenance: {
          truth_status: 'source_backed',
          source_record_path: `${tarotStorePath}#cards/${sourceId}/assets/${sourceMediaId}`,
          source_fingerprint: asset.metadata?.sha256 ? String(asset.metadata.sha256) : null,
          enrichment_refs: []
        }
      });
    }
    inventory.push(inventoryRecord({ identity, sourceFamily: TAROT_SOURCE_FAMILY, units }));
  }

  return sourceResult({ sourceFamily: TAROT_SOURCE_FAMILY, products, inventory, quarantine, sourceText });
}

function registryCoverPath(audio) {
  if (!audio?.coverUri) return null;
  for (const audioPath of [audio.mp3Path, audio.localPath]) {
    if (!audioPath || !String(audioPath).startsWith('/')) continue;
    for (const name of COVER_FILE_NAMES) {
      const candidate = join(dirname(String(audioPath)), name);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

/**
 * Read Hapa Avatar Builder's song library as sellable Card products.
 *
 * The source is read only. Lyrics, timings, prompts and knowledge notes are never emitted. A song's
 * media is its linked media records, its primary audio, and its registry cover when the cover file
 * sits beside the primary audio.
 */
export function readAvatarBuilderSongCardCatalog({
  songStorePath = DEFAULT_SONG_STORE_PATH,
  taxonomyPath = DEFAULT_TAXONOMY_PATH
} = {}) {
  const vocabulary = loadVocabulary(taxonomyPath);
  const rule = vocabulary.avatar_builder_song_rule;
  if (!rule) throw new Error('Taxonomy vocabulary has no avatar_builder_song_rule.');
  const sourceText = readFileSync(songStorePath, 'utf8');
  const store = JSON.parse(sourceText);
  const products = [];
  const inventory = [];
  const quarantine = [];
  const seen = new Set();

  for (const song of store.songs || []) {
    const sourceId = String(song.cardId || song.id || '').trim();
    assertSourceId(sourceId, 'Avatar Builder Song Card', seen);
    const identity = sourceIdentity(SONG_SOURCE_FAMILY, sourceId);
    const audio = song.audio || {};
    const perspective = song.performancePerspective || {};
    const media = Array.isArray(song.media) ? song.media : [];
    const name = String(song.title || sourceId);
    const author = safeText(song.authorship?.author || song.author) || null;
    const albumTitle = safeText(song.albumTitle) || null;
    const coverPath = registryCoverPath(audio);
    const audioPath = [audio.mp3Path, audio.localPath].map(value => String(value || '')).find(value => value.startsWith('/')) || null;
    const trackId = String(audio.registryTrackId || '').trim();
    const unitTypes = [
      ...media.map(item => resolvedMediaType(item.type, item.mimeType || item.metadata?.mimeType, item.uri)),
      ...(audioPath ? ['audio'] : []),
      ...(coverPath ? ['image'] : [])
    ];
    const taxonomy = {
      schema_version: 'hapa.card-taxonomy.v1',
      source_family: SONG_SOURCE_FAMILY,
      product_class: 'song_card',
      primary_category: rule.primary_category,
      categories: ['hapa-card', 'hapa-avatar-builder', 'song-card', rule.primary_category],
      topics: sortedUnique([albumTitle]),
      tags: sortedUnique(song.tags || []),
      facets: {
        album: sortedUnique([song.albumId]),
        performance_team: sortedUnique([perspective.teamId]),
        performance_avatar: sortedUnique([perspective.avatarId]),
        status: sortedUnique([song.status]),
        media_type: sortedUnique(unitTypes)
      },
      raw: { tags: song.tags || [], album_id: song.albumId || null, status: song.status || null },
      mapping: { vocabulary_id: vocabulary.vocabulary_id, rule_id: rule.rule_id, fallback_used: false }
    };
    const fallbackDescription = [name, albumTitle ? `track ${song.trackNumber ?? '?'} on ${albumTitle}` : '', author ? `by ${author}` : ''].filter(Boolean).join(', ');
    products.push({
      schema_version: 'hapa.card-catalog-product.v1',
      product: {
        product_id: identity.productId,
        source_family: SONG_SOURCE_FAMILY,
        source_card_id: sourceId,
        name,
        description: firstText(song.lore?.summary, fallbackDescription),
        product_class: 'song_card',
        lifecycle: 'active',
        rights_owner_entity_id: 'entity:the-hapa-protocol',
        aliases: [],
        taxonomy,
        attributes: {
          source_schema_version: song.schemaVersion || null,
          source_status: song.status || null,
          lore_status: song.loreStatus || null,
          album_id: song.albumId || null,
          album_title: albumTitle,
          track_number: song.trackNumber ?? null,
          author,
          rights_status: safeText(song.authorship?.rightsStatus) || null,
          mood: safeText(song.lore?.mood) || null,
          duration_seconds: Number(audio.duration || 0) || null,
          performance_avatar_id: safeText(perspective.avatarId) || null,
          performance_avatar_name: safeText(perspective.avatarName) || null,
          performance_team_id: safeText(perspective.teamId) || null,
          stem_count: Array.isArray(song.stems) ? song.stems.length : 0,
          linked_media_count: media.length
        },
        created_at: isoOrNull(song.createdAt),
        updated_at: isoOrNull(song.updatedAt)
      },
      sku: {
        sku_id: identity.skuId,
        sku: identity.sku,
        product_id: identity.productId,
        name,
        status: 'active',
        fulfillment_type: 'digital_card_media',
        identifiers: { source_card_id: sourceId, song_id: song.songId || '', registry_track_id: trackId },
        attributes: {}
      },
      provenance: {
        truth_status: 'source_backed',
        source_family: SONG_SOURCE_FAMILY,
        source_card_id: sourceId,
        source_path: `${songStorePath}#songs/${sourceId}`,
        source_contract: String(song.schemaVersion || 'hapa.song-card.v1'),
        source_fingerprint: digest(song),
        source_created_at: isoOrNull(song.createdAt),
        source_updated_at: isoOrNull(song.updatedAt),
        lineage: { album_id: song.albumId || null, song_id: song.songId || null, registry_track_id: trackId || null },
        source_mutated: false
      }
    });

    const units = [];
    const seenAssignments = new Set();
    const pushUnit = ({ sourceMediaId, type, uri, sourcePath, mimeType, authority, attributes, recordPath, fingerprint = null }) => {
      const assignmentKey = `${identity.productId}|${sourceMediaId}`;
      if (seenAssignments.has(assignmentKey)) {
        quarantine.push({
          quarantine_id: `quarantine:avatar-builder-song:${sourceId}:${sourceMediaId}`,
          source_family: SONG_SOURCE_FAMILY,
          source_media_id: sourceMediaId,
          candidate_product_id: identity.productId,
          media_type: type,
          reason_code: 'duplicate_within_product',
          reason: 'Song Card repeats a media id within the same product.',
          source_record_path: recordPath,
          suggested_remediation: 'Remove or replace the duplicate song media link.',
          status: 'open'
        });
        return;
      }
      seenAssignments.add(assignmentKey);
      units.push({
        media_unit_id: `media-unit:avatar-builder-song:${sourceId}:${sourceMediaId}`,
        pool_id: identity.poolId,
        product_id: identity.productId,
        source_media_id: sourceMediaId,
        media_type: type,
        assignment_key: assignmentKey,
        uri: uri || null,
        source_path: sourcePath || null,
        mime_type: mimeType || null,
        source_authority: authority,
        status: 'assignable',
        attributes,
        provenance: { truth_status: 'source_backed', source_record_path: recordPath, source_fingerprint: fingerprint, enrichment_refs: [] }
      });
    };

    for (const [index, item] of media.entries()) {
      const sourceMediaId = String(item.id || '').trim();
      const type = resolvedMediaType(item.type, item.mimeType || item.metadata?.mimeType, item.uri);
      if (!sourceMediaId) {
        quarantine.push({
          quarantine_id: `quarantine:avatar-builder-song:${sourceId}:media-${index}`,
          source_family: SONG_SOURCE_FAMILY,
          source_media_id: `media-${index}`,
          candidate_product_id: identity.productId,
          media_type: type,
          reason_code: 'missing_source_identity',
          reason: 'Song Card media link has no stable id.',
          source_record_path: `${songStorePath}#songs/${sourceId}/media/${index}`,
          suggested_remediation: 'Assign a stable media id in the Hapa Avatar Builder song library.',
          status: 'open'
        });
        continue;
      }
      pushUnit({
        sourceMediaId,
        type,
        uri: item.uri,
        sourcePath: sourcePathFor(item.uri, item.metadata?.storage?.path),
        mimeType: item.mimeType || item.metadata?.mimeType,
        authority: 'song_card_media_link',
        attributes: {
          name: item.name || null,
          requirement_id: item.requirementId || null,
          role: item.role || null,
          tags: item.tags || [],
          size_bytes: item.metadata?.sizeBytes || null,
          width: item.metadata?.width || null,
          height: item.metadata?.height || null,
          duration: item.metadata?.duration || null
        },
        recordPath: `${songStorePath}#songs/${sourceId}/media/${sourceMediaId}`,
        fingerprint: item.metadata?.contentHash ? String(item.metadata.contentHash).replace(/^sha256:/, '') : null
      });
    }
    if (coverPath) {
      pushUnit({
        sourceMediaId: `registry-cover-${trackId || 'primary'}`,
        type: 'image',
        uri: audio.coverUri,
        sourcePath: coverPath,
        mimeType: coverPath.endsWith('.png') ? 'image/png' : 'image/jpeg',
        authority: 'song_card_registry_cover',
        attributes: { name: `${name} cover`, requirement_id: 'song_cover', role: 'cover', tags: ['song-cover'], size_bytes: null, width: null, height: null, duration: null },
        recordPath: `${songStorePath}#songs/${sourceId}/audio/coverUri`
      });
    }
    if (audioPath) {
      pushUnit({
        sourceMediaId: `registry-audio-${trackId || 'primary'}`,
        type: 'audio',
        uri: audio.mp3Uri && !LOCAL_PATH.test(String(audio.mp3Uri)) ? audio.mp3Uri : null,
        sourcePath: audioPath,
        mimeType: audioPath.toLowerCase().endsWith('.wav') ? 'audio/wav' : 'audio/mpeg',
        authority: 'song_card_primary_audio',
        attributes: { name, requirement_id: 'song_audio', role: 'primary_audio', tags: ['song-audio'], size_bytes: null, width: null, height: null, duration: Number(audio.duration || 0) || null },
        recordPath: `${songStorePath}#songs/${sourceId}/audio`
      });
    }
    inventory.push(inventoryRecord({ identity, sourceFamily: SONG_SOURCE_FAMILY, units }));
  }

  return sourceResult({ sourceFamily: SONG_SOURCE_FAMILY, products, inventory, quarantine, sourceText });
}
