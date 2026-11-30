import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { HAPA_AVATAR_BUILDER_ROOT, HAPA_WIKI_ROOT } from '../path-defaults.mjs';

export const DEFAULT_DEV_PROTO_CARDS_ROOT = join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards', 'Cards');
export const DEFAULT_DEV_PROTO_MEDIA_ROOT = join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards', 'Media');
export const DEFAULT_AVATAR_STORE_PATH = join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'avatar-store.json');
export const DEFAULT_TAXONOMY_PATH = new URL('../../data/fixtures/hapa_card_taxonomy.json', import.meta.url);

const MEDIA_TYPES = new Set(['image', 'video', 'model', 'audio', 'document', 'other']);
export const EMPTY_BUCKETS = Object.freeze({ image: 0, video: 0, model: 0, audio: 0, document: 0, other: 0 });

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function parseScalar(raw) {
  const value = raw.trim();
  if (!value) return '';
  if ((value.startsWith('"') && value.endsWith('"')) || value.startsWith('[') || value.startsWith('{')) {
    try { return JSON.parse(value); } catch { return value.replace(/^"|"$/g, ''); }
  }
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

export function parseMarkdownFrontmatter(markdown) {
  const match = String(markdown || '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { attributes: {}, body: String(markdown || '') };
  const attributes = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(':');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    attributes[key] = parseScalar(line.slice(separator + 1));
  }
  return { attributes, body: String(markdown || '').slice(match[0].length) };
}

export function normalizeSlug(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeSkuToken(value) {
  return normalizeSlug(value).toUpperCase();
}

export function sortedUnique(values) {
  return [...new Set((values || []).map(normalizeSlug).filter(Boolean))].sort();
}

const SOURCE_FAMILY_IDENTITY = Object.freeze({
  hapa_dev_proto: { familySlug: 'dev-proto', skuPrefix: 'DEV' },
  hapa_avatar_builder: { familySlug: 'avatar-builder', skuPrefix: 'AVATAR' },
  hapa_avatar_builder_tarot: { familySlug: 'avatar-builder-tarot', skuPrefix: 'TAROT' },
  hapa_avatar_builder_song: { familySlug: 'avatar-builder-song', skuPrefix: 'SONG' }
});

export function sourceIdentity(sourceFamily, sourceId) {
  const family = SOURCE_FAMILY_IDENTITY[sourceFamily];
  if (!family) throw new Error(`Unknown Hapa Card source family: ${sourceFamily}`);
  const { familySlug, skuPrefix } = family;
  return {
    productId: `hapa-card:${familySlug}:${sourceId}`,
    skuId: `hapa-card-sku:${familySlug}:${sourceId}`,
    sku: `HCARD-${skuPrefix}-${normalizeSkuToken(sourceId)}`,
    poolId: `media-pool:hapa-card:${familySlug}:${sourceId}`,
    familySlug
  };
}

function section(markdown, heading) {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(markdown || '').match(new RegExp(`^## ${escaped}\\s*\\n([\\s\\S]*?)(?=^## |\\s*$)`, 'm'));
  return match ? match[1].trim() : '';
}

export function mediaType(value, mimeType = '') {
  const normalized = normalizeSlug(value || String(mimeType).split('/')[0]);
  if (normalized === '3d' || normalized === 'mesh' || normalized === 'gltf' || normalized === 'glb') return 'model';
  if (MEDIA_TYPES.has(normalized)) return normalized;
  if (normalized.includes('image')) return 'image';
  if (normalized.includes('video')) return 'video';
  if (normalized.includes('audio')) return 'audio';
  if (normalized.includes('model')) return 'model';
  if (normalized.includes('document') || normalized === 'pdf' || normalized === 'text') return 'document';
  return 'other';
}

export function loadVocabulary(taxonomyPath = DEFAULT_TAXONOMY_PATH) {
  const path = taxonomyPath instanceof URL ? taxonomyPath : String(taxonomyPath);
  return JSON.parse(readFileSync(path, 'utf8'));
}

function devTaxonomy(metadata, vocabulary) {
  const rawType = String(metadata.card_type || '');
  const rule = vocabulary.dev_proto_card_type_rules.find(candidate => candidate.match_any.includes(rawType)) || vocabulary.fallback_rule;
  const topics = sortedUnique(Array.isArray(metadata.topics) ? metadata.topics : []);
  const tags = sortedUnique([rawType, metadata.state]);
  return {
    schema_version: 'hapa.card-taxonomy.v1',
    source_family: 'hapa_dev_proto',
    product_class: 'protocol_card',
    primary_category: rule.primary_category,
    categories: ['hapa-card', 'hapa-dev-proto', 'protocol-card', rule.primary_category],
    topics,
    tags,
    facets: { card_type: rawType ? [normalizeSlug(rawType)] : [], state: metadata.state ? [normalizeSlug(metadata.state)] : [] },
    raw: { card_type: rawType, topics: metadata.topics || [], state: metadata.state || null },
    mapping: { vocabulary_id: vocabulary.vocabulary_id, rule_id: rule.rule_id, fallback_used: rule === vocabulary.fallback_rule }
  };
}

function avatarTaxonomy(avatar, teams, assets, vocabulary) {
  const membership = teams.filter(team => (team.members || []).some(member => member.avatarId === avatar.id));
  return {
    schema_version: 'hapa.card-taxonomy.v1',
    source_family: 'hapa_avatar_builder',
    product_class: 'avatar_card',
    primary_category: 'avatars',
    categories: ['hapa-card', 'hapa-avatar-builder', 'avatar-card', 'avatars'],
    topics: sortedUnique(membership.map(team => team.title || team.id)),
    tags: sortedUnique([...(avatar.tags || []), ...(avatar.aliases || [])]),
    facets: {
      team: sortedUnique(membership.map(team => team.id)),
      media_type: sortedUnique(assets.map(asset => mediaType(asset.type, asset.metadata?.mimeType)))
    },
    raw: {
      tags: avatar.tags || [],
      aliases: avatar.aliases || [],
      team_ids: membership.map(team => team.id).sort()
    },
    mapping: { vocabulary_id: vocabulary.vocabulary_id, rule_id: vocabulary.avatar_builder_rule.rule_id, fallback_used: false }
  };
}

export function inventoryRecord({ identity, sourceFamily, units, quarantine = [], sourceSnapshotId = null }) {
  const buckets = { ...EMPTY_BUCKETS };
  for (const unit of units) buckets[unit.media_type] += 1;
  const total = Object.values(buckets).reduce((sum, count) => sum + count, 0);
  return {
    schema_version: 'hapa.card-media-inventory.v1',
    pool: {
      pool_id: identity.poolId,
      product_id: identity.productId,
      sku_id: identity.skuId,
      source_family: sourceFamily,
      inventory_semantics: 'one_assignable_media_record_one_unit',
      buckets,
      total_units: total,
      reconciliation_status: 'reconciled',
      source_snapshot_id: sourceSnapshotId
    },
    units: units.sort((a, b) => a.media_unit_id.localeCompare(b.media_unit_id)),
    quarantine
  };
}

function markdownFiles(root) {
  return readdirSync(root).filter(name => name.endsWith('.md')).sort().map(name => join(root, name));
}

export function readDevProtoCardCatalog({
  cardsRoot = DEFAULT_DEV_PROTO_CARDS_ROOT,
  mediaRoot = DEFAULT_DEV_PROTO_MEDIA_ROOT,
  taxonomyPath = DEFAULT_TAXONOMY_PATH
} = {}) {
  const vocabulary = loadVocabulary(taxonomyPath);
  const products = [];
  const productBySourceId = new Map();
  const inventoryByProduct = new Map();
  const quarantine = [];

  for (const sourcePath of markdownFiles(cardsRoot)) {
    const markdown = readFileSync(sourcePath, 'utf8');
    const { attributes: metadata, body } = parseMarkdownFrontmatter(markdown);
    const declaredSourceId = String(metadata.card_id || '').trim();
    const sourceId = declaredSourceId || `pointer-${normalizeSlug(basename(sourcePath, '.md'))}`;
    if (productBySourceId.has(sourceId)) throw new Error(`Duplicate Dev Proto card_id: ${sourceId}`);
    const identity = sourceIdentity('hapa_dev_proto', sourceId);
    const taxonomy = devTaxonomy(metadata, vocabulary);
    const description = section(body, 'Why this card matters') || section(body, 'Lore') || String(metadata.title || sourceId);
    const record = {
      schema_version: 'hapa.card-catalog-product.v1',
      product: {
        product_id: identity.productId,
        source_family: 'hapa_dev_proto',
        source_card_id: sourceId,
        name: String(metadata.title || sourceId),
        description,
        product_class: 'protocol_card',
        lifecycle: metadata.state === 'archived' ? 'archived' : 'active',
        rights_owner_entity_id: 'entity:the-hapa-protocol',
        aliases: [],
        taxonomy,
        attributes: {
          card_type: metadata.card_type || null,
          state: metadata.state || null,
          parent_artifact: metadata.parent_artifact || null,
          run_id: metadata.run_id || null
        },
        created_at: null,
        updated_at: null
      },
      sku: {
        sku_id: identity.skuId,
        sku: identity.sku,
        product_id: identity.productId,
        name: String(metadata.title || sourceId),
        status: metadata.state === 'archived' ? 'archived' : 'active',
        fulfillment_type: 'digital_card_media',
        identifiers: {
          source_card_id: sourceId,
          retrieval_id: metadata.retrieval_id || '',
          core_key: metadata.core_key || '',
          discovery_key: metadata.discovery_key || ''
        },
        attributes: {}
      },
      provenance: {
        truth_status: 'source_backed',
        source_family: 'hapa_dev_proto',
        source_card_id: sourceId,
        source_path: sourcePath,
        source_contract: String(metadata.type === 'card-pointer' ? 'hapa_dev_proto_card_pointer' : metadata.type || 'hapa_dev_proto_card'),
        source_fingerprint: sha256(markdown),
        source_created_at: null,
        source_updated_at: null,
        lineage: {
          core_name: metadata.core_name || null,
          core_key: metadata.core_key || null,
          discovery_key: metadata.discovery_key || null,
          retrieval_id: metadata.retrieval_id || null,
          run_id: metadata.run_id || null
        },
        source_mutated: false
      }
    };
    products.push(record);
    productBySourceId.set(sourceId, record);
    inventoryByProduct.set(identity.productId, []);
  }

  for (const sourcePath of markdownFiles(mediaRoot)) {
    const markdown = readFileSync(sourcePath, 'utf8');
    const { attributes: metadata } = parseMarkdownFrontmatter(markdown);
    const sourceMediaId = String(metadata.card_id || '').trim();
    const parentId = String(metadata.parent_card_id || '').trim();
    const type = mediaType(metadata.media_kind);
    const parent = productBySourceId.get(parentId);
    if (!parent) {
      quarantine.push({
        quarantine_id: `quarantine:dev-proto:${sourceMediaId || sha256(sourcePath).slice(0, 16)}`,
        source_family: 'hapa_dev_proto',
        source_media_id: sourceMediaId || sourcePath,
        candidate_product_id: parentId ? `hapa-card:dev-proto:${parentId}` : null,
        media_type: type,
        reason_code: parentId ? 'missing_parent' : 'missing_source_identity',
        reason: parentId ? `No canonical Dev Proto Card has card_id ${parentId}.` : 'Media record has no parent_card_id.',
        source_record_path: sourcePath,
        suggested_remediation: 'Restore or explicitly map the parent Card; do not infer identity from the title.',
        status: 'open'
      });
      continue;
    }
    const identity = sourceIdentity('hapa_dev_proto', parentId);
    inventoryByProduct.get(identity.productId).push({
      media_unit_id: `media-unit:dev-proto:${parentId}:${sourceMediaId}`,
      pool_id: identity.poolId,
      product_id: identity.productId,
      source_media_id: sourceMediaId,
      media_type: type,
      assignment_key: `${identity.productId}|${sourceMediaId}`,
      uri: metadata.asset || null,
      source_path: metadata.asset || null,
      mime_type: null,
      source_authority: 'dev_proto_media_projection',
      status: 'assignable',
      attributes: { parent_card_id: parentId, source_projection_type: metadata.type || null },
      provenance: { truth_status: 'source_backed', source_record_path: sourcePath, source_fingerprint: sha256(markdown), enrichment_refs: [] }
    });
  }

  products.sort((a, b) => a.product.product_id.localeCompare(b.product.product_id));
  const inventory = products.map(record => {
    const identity = sourceIdentity('hapa_dev_proto', record.product.source_card_id);
    return inventoryRecord({ identity, sourceFamily: 'hapa_dev_proto', units: inventoryByProduct.get(identity.productId) || [] });
  });
  const totals = inventory.reduce((acc, item) => {
    for (const [type, count] of Object.entries(item.pool.buckets)) acc[type] += count;
    acc.total += item.pool.total_units;
    return acc;
  }, { ...EMPTY_BUCKETS, total: 0 });

  return {
    source_family: 'hapa_dev_proto',
    products,
    inventory,
    quarantine: quarantine.sort((a, b) => a.quarantine_id.localeCompare(b.quarantine_id)),
    summary: {
      products: products.length,
      skus: products.length,
      products_with_inventory: inventory.filter(item => item.pool.total_units > 0).length,
      zero_inventory_products: inventory.filter(item => item.pool.total_units === 0).length,
      accepted_media: totals,
      quarantined_media: quarantine.length
    }
  };
}

export function readAvatarBuilderCardCatalog({
  avatarStorePath = DEFAULT_AVATAR_STORE_PATH,
  taxonomyPath = DEFAULT_TAXONOMY_PATH
} = {}) {
  const vocabulary = loadVocabulary(taxonomyPath);
  const sourceText = readFileSync(avatarStorePath, 'utf8');
  const store = JSON.parse(sourceText);
  const teams = Array.isArray(store.teams) ? store.teams : [];
  const products = [];
  const inventory = [];
  const quarantine = [];
  const seenAvatarIds = new Set();

  for (const avatar of store.avatars || []) {
    const sourceId = String(avatar.id || '').trim();
    if (!sourceId) throw new Error('Avatar Builder Card is missing id.');
    if (seenAvatarIds.has(sourceId)) throw new Error(`Duplicate Avatar Builder id: ${sourceId}`);
    seenAvatarIds.add(sourceId);
    const identity = sourceIdentity('hapa_avatar_builder', sourceId);
    const assets = Array.isArray(avatar.assets) ? avatar.assets : [];
    const taxonomy = avatarTaxonomy(avatar, teams, assets, vocabulary);
    const memberships = teams.filter(team => (team.members || []).some(member => member.avatarId === sourceId));
    const record = {
      schema_version: 'hapa.card-catalog-product.v1',
      product: {
        product_id: identity.productId,
        source_family: 'hapa_avatar_builder',
        source_card_id: sourceId,
        name: String(avatar.primaryName || sourceId),
        description: String(avatar.summary || avatar.three_paragraph_background_narrative || avatar.primaryName || sourceId),
        product_class: 'avatar_card',
        lifecycle: 'active',
        rights_owner_entity_id: 'entity:the-hapa-protocol',
        aliases: sortedUnique(avatar.aliases || []),
        taxonomy,
        attributes: {
          source_schema_version: avatar.schemaVersion || null,
          primary_name: avatar.primaryName || null,
          team_ids: memberships.map(team => team.id).sort(),
          asset_count: assets.length,
          slot_count: Array.isArray(avatar.slots) ? avatar.slots.length : Object.keys(avatar.slots || {}).length
        },
        created_at: avatar.createdAt || null,
        updated_at: avatar.updatedAt || null
      },
      sku: {
        sku_id: identity.skuId,
        sku: identity.sku,
        product_id: identity.productId,
        name: String(avatar.primaryName || sourceId),
        status: 'active',
        fulfillment_type: 'digital_card_media',
        identifiers: { source_card_id: sourceId },
        attributes: { avatar_names: (avatar.names || []).map(item => item?.name).filter(Boolean) }
      },
      provenance: {
        truth_status: 'source_backed',
        source_family: 'hapa_avatar_builder',
        source_card_id: sourceId,
        source_path: `${avatarStorePath}#avatars/${sourceId}`,
        source_contract: String(avatar.schemaVersion || 'hapa.avatar-card.v1'),
        source_fingerprint: null,
        source_created_at: avatar.createdAt || null,
        source_updated_at: avatar.updatedAt || null,
        lineage: { hapa_merge_provenance: avatar.hapaMergeProvenance || null },
        source_mutated: false
      }
    };
    products.push(record);

    const units = [];
    const seenAssignments = new Set();
    for (const [index, asset] of assets.entries()) {
      const sourceMediaId = String(asset.id || '').trim();
      if (!sourceMediaId) {
        quarantine.push({
          quarantine_id: `quarantine:avatar-builder:${sourceId}:asset-${index}`,
          source_family: 'hapa_avatar_builder',
          source_media_id: `asset-${index}`,
          candidate_product_id: identity.productId,
          media_type: mediaType(asset.type, asset.metadata?.mimeType),
          reason_code: 'missing_source_identity',
          reason: 'Direct Avatar Card asset has no stable id.',
          source_record_path: `${avatarStorePath}#avatars/${sourceId}/assets/${index}`,
          suggested_remediation: 'Assign a stable asset id in Hapa Avatar Builder.',
          status: 'open'
        });
        continue;
      }
      const assignmentKey = `${identity.productId}|${sourceMediaId}`;
      if (seenAssignments.has(assignmentKey)) {
        quarantine.push({
          quarantine_id: `quarantine:avatar-builder:${sourceId}:${sourceMediaId}`,
          source_family: 'hapa_avatar_builder',
          source_media_id: sourceMediaId,
          candidate_product_id: identity.productId,
          media_type: mediaType(asset.type, asset.metadata?.mimeType),
          reason_code: 'duplicate_within_product',
          reason: 'Direct Avatar Card repeats an asset id within the same product.',
          source_record_path: `${avatarStorePath}#avatars/${sourceId}/assets/${index}`,
          suggested_remediation: 'Remove or replace the duplicate direct asset assignment.',
          status: 'open'
        });
        continue;
      }
      seenAssignments.add(assignmentKey);
      units.push({
        media_unit_id: `media-unit:avatar-builder:${sourceId}:${sourceMediaId}`,
        pool_id: identity.poolId,
        product_id: identity.productId,
        source_media_id: sourceMediaId,
        media_type: mediaType(asset.type, asset.metadata?.mimeType),
        assignment_key: assignmentKey,
        uri: asset.uri || null,
        source_path: asset.metadata?.storage?.path || asset.uri || null,
        mime_type: asset.metadata?.mimeType || null,
        source_authority: 'avatar_card_direct_asset',
        status: 'assignable',
        attributes: {
          name: asset.name || null,
          requirement_id: asset.requirementId || null,
          tags: asset.tags || [],
          size_bytes: asset.metadata?.sizeBytes || null,
          width: asset.metadata?.width || null,
          height: asset.metadata?.height || null,
          duration: asset.metadata?.duration || null
        },
        provenance: {
          truth_status: 'source_backed',
          source_record_path: `${avatarStorePath}#avatars/${sourceId}/assets/${sourceMediaId}`,
          source_fingerprint: asset.metadata?.fingerprint ? sha256(JSON.stringify(asset.metadata.fingerprint)) : null,
          enrichment_refs: []
        }
      });
    }
    inventory.push(inventoryRecord({ identity, sourceFamily: 'hapa_avatar_builder', units }));
  }

  products.sort((a, b) => a.product.product_id.localeCompare(b.product.product_id));
  inventory.sort((a, b) => a.pool.product_id.localeCompare(b.pool.product_id));
  const totals = inventory.reduce((acc, item) => {
    for (const [type, count] of Object.entries(item.pool.buckets)) acc[type] += count;
    acc.total += item.pool.total_units;
    return acc;
  }, { ...EMPTY_BUCKETS, total: 0 });

  return {
    source_family: 'hapa_avatar_builder',
    products,
    inventory,
    quarantine: quarantine.sort((a, b) => a.quarantine_id.localeCompare(b.quarantine_id)),
    summary: {
      products: products.length,
      skus: products.length,
      products_with_inventory: inventory.filter(item => item.pool.total_units > 0).length,
      zero_inventory_products: inventory.filter(item => item.pool.total_units === 0).length,
      accepted_media: totals,
      quarantined_media: quarantine.length,
      source_store_sha256: sha256(sourceText)
    }
  };
}

export function combinedSourceSummary(...sources) {
  const accepted = { ...EMPTY_BUCKETS, total: 0 };
  const sum = key => sources.reduce((total, source) => total + Number(source.summary[key] || 0), 0);
  for (const source of sources) {
    for (const key of Object.keys(accepted)) accepted[key] += Number(source.summary.accepted_media[key] || 0);
  }
  return {
    products: sum('products'),
    skus: sum('skus'),
    products_with_inventory: sum('products_with_inventory'),
    zero_inventory_products: sum('zero_inventory_products'),
    accepted_media: accepted,
    quarantined_media: sum('quarantined_media')
  };
}
