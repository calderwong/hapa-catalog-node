import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createCardEnvelopeV2 } from './hapa-card-envelope-v2.mjs';
import { DEFAULT_CARD_MULTIVERSE_PATHS } from './hapa-card-multiverse-census.mjs';
import { normalizeSkuToken, parseMarkdownFrontmatter } from './hapa-card-source-adapters.mjs';

function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
function stable(value) { if (Array.isArray(value)) return value.map(stable); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])); return value; }
function digest(value) { return sha256(JSON.stringify(stable(value))); }
function strings(values) { return [...new Set((Array.isArray(values) ? values : []).map(value => String(value).trim()).filter(Boolean))].sort(); }
function normalizeTitle(value) { return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function safeText(value) { return String(value || '').replace(/\/Users\/[^\s`)'"\]]+/g, '[local reference withheld]').replace(/[A-Za-z]:\\[^\s`)'"\]]+/g, '[local reference withheld]').replace(/file:\/\/[^\s`)'"\]]+/gi, '[local reference withheld]'); }

function files(root) { return readdirSync(root).filter(name => name.endsWith('.md')).sort().map(name => join(root, name)); }
function treeFingerprint(root) { const entries = files(root).map(path => { const bytes = readFileSync(path); return { path: relative(root, path), bytes: bytes.length, sha256: sha256(bytes) }; }); return { fingerprint: sha256(JSON.stringify(entries)), bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0), records: entries.length }; }

function section(body, heading) {
  const lines = String(body || '').split(/\r?\n/);
  const start = lines.findIndex(line => line.trim() === `## ${heading}`);
  if (start < 0) return '';
  let end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end).join('\n').trim();
}

function skills(body) {
  return section(body, 'Skills / capabilities encoded').split(/\r?\n/).filter(line => /^[-*]\s+/.test(line)).map((line, index) => {
    const text = safeText(line.replace(/^[-*]\s+/, '').trim());
    const match = text.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    return { ordinal: index + 1, name: match ? match[1].trim() : text, description: match ? match[2].trim() : '' };
  });
}

function kindFor(cardType) {
  const value = String(cardType || '').toLowerCase();
  if (value === 'node') return 'node';
  if (value === 'quest' || value === 'mission') return 'quest';
  if (value === 'skill') return 'skill';
  return 'protocol';
}

function fullCard(path, markdown, attributes, body, wikiFingerprint) {
  const id = String(attributes.card_id).trim();
  const encodedSkills = skills(body);
  const productId = `hapa-card:dev-proto:${id}`;
  return {
    envelope: createCardEnvelopeV2({
      product_id: productId, source_record_id: id, name: attributes.title || id,
      legacy_v1: { product_id: productId, sku_id: `hapa-card-sku:dev-proto:${id}`, sku: `HCARD-DEV-${normalizeSkuToken(id)}` },
      provider_id: 'provider:dev-proto-wiki', source_family: 'hapa_dev_proto', native_schema: attributes.type || 'hapa_dev_proto_card',
      schema_kind: kindFor(attributes.card_type), semantic_type: attributes.card_type || 'unknown', evolution_state: attributes.state === 'archived' ? 'archived' : 'stable',
      source_sets: attributes.run_id ? [`source-set:${attributes.run_id}`] : [], commerce_mode: 'browse_only', source_fingerprint: sha256(markdown)
    }),
    buyer: {
      title: String(attributes.title || id), semantic_type: String(attributes.card_type || 'unknown'), state: String(attributes.state || 'unknown'),
      topics: strings(attributes.topics), why_it_matters: safeText(section(body, 'Why this card matters')), lore: safeText(section(body, 'Lore')), skills: encodedSkills,
      run_id: String(attributes.run_id || ''), parent_artifact: safeText(attributes.parent_artifact)
    },
    operator_evidence: {
      source_contract: String(attributes.type || 'hapa_dev_proto_card'), record_fingerprint: sha256(markdown), provider_fingerprint: wikiFingerprint,
      retrieval_id_digest: digest(attributes.retrieval_id || ''), core_key_digest: digest(attributes.core_key || ''), discovery_key_digest: digest(attributes.discovery_key || ''),
      raw_frontmatter_fields: Object.keys(attributes).sort(), source_file_digest: digest(basename(path)), skill_count: encodedSkills.length
    }
  };
}

function pointerCard(path, markdown, attributes, body, wikiFingerprint) {
  const id = `pointer-${basename(path, '.md').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  const target = body.match(/Historical source card retained for provenance:\s*\[\[([^\]]+)\]\]/i)?.[1] || '';
  const productId = `hapa-card:dev-proto:${id}`;
  return {
    envelope: createCardEnvelopeV2({ product_id: productId, source_record_id: id, name: attributes.title || id, legacy_v1: { product_id: productId, sku_id: `hapa-card-sku:dev-proto:${id}`, sku: `HCARD-DEV-${normalizeSkuToken(id)}` }, provider_id: 'provider:dev-proto-wiki', source_family: 'hapa_dev_proto', native_schema: 'hapa_dev_proto_card_pointer', source_role: 'pointer', schema_kind: 'pointer', semantic_type: 'Deprecated Card Pointer', commerce_mode: 'browse_only', derived_from: target ? [{ id: `wiki-ref:${digest(target).slice(0, 24)}`, provider_id: 'provider:dev-proto-wiki', relationship: 'historical_pointer_target' }] : [], source_fingerprint: sha256(markdown) }),
    buyer: { title: String(attributes.title || id), semantic_type: 'Deprecated Card Pointer', state: String(attributes.status || 'deprecated'), topics: [], why_it_matters: '', lore: '', skills: [], run_id: '', parent_artifact: '' },
    operator_evidence: { source_contract: 'hapa_dev_proto_card_pointer', record_fingerprint: sha256(markdown), provider_fingerprint: wikiFingerprint, target_digest: target ? digest(target) : null, raw_frontmatter_fields: Object.keys(attributes).sort(), source_file_digest: digest(basename(path)), skill_count: 0 }
  };
}

function readProjection(path) {
  const before = statSync(path); const dbFingerprint = sha256(readFileSync(path)); const db = new DatabaseSync(path, { readOnly: true });
  let rows; let meta;
  try { db.exec('BEGIN'); rows = db.prepare('SELECT id,type,media_kind,parent_id,is_deleted,deleted_at,metadata_json FROM cards').all(); meta = Object.fromEntries(db.prepare('SELECT key,value FROM projection_meta ORDER BY key').all().map(row => [row.key, row.value])); db.exec('COMMIT'); } finally { db.close(); }
  const after = statSync(path); const active = rows.filter(row => !row.is_deleted); const ids = new Set(active.map(row => String(row.id)));
  const parents = active.filter(row => row.parent_id).map(row => ({ child_id: String(row.id), parent_id: String(row.parent_id), relationship: row.media_kind === 'image' ? 'image_asset' : row.media_kind === 'video' ? 'loop_asset' : 'parent', resolved: ids.has(String(row.parent_id)) }));
  const extraction = active.filter(row => /extract/i.test(`${row.id} ${row.metadata_json || ''}`)).map(row => ({ child_id: String(row.id), parent_id: row.parent_id ? String(row.parent_id) : null, relationship: 'extraction_asset', resolved: !row.parent_id || ids.has(String(row.parent_id)) }));
  const sets = [];
  for (const row of active) { let metadata = {}; try { metadata = JSON.parse(row.metadata_json || '{}'); } catch {} for (const setId of Array.isArray(metadata.memberOfSets) ? metadata.memberOfSets : []) sets.push({ card_id: String(row.id), set_id: String(setId), relationship: 'source_set_membership' }); }
  const tombstones = rows.filter(row => row.is_deleted).map(row => ({ card_id: String(row.id), deleted_at: row.deleted_at || null, relationship: 'tombstone' }));
  return { fingerprint: dbFingerprint, ids, parent_edges: parents, extraction_edges: extraction, set_edges: sets, tombstones, set_rows: active.filter(row => row.type === 'set').length, active_rows: active.length, image_rows: active.filter(row => row.media_kind === 'image').length, video_rows: active.filter(row => row.media_kind === 'video').length, projection_meta: { projection_version: meta.projection_version || null, checkpoint: meta.card_library_index_last_seq || null }, consistent_read: before.size === after.size && before.mtimeMs === after.mtimeMs };
}

export function buildHellWeekV2Projection({ cardsRoot = DEFAULT_CARD_MULTIVERSE_PATHS.devCards, mediaRoot = DEFAULT_CARD_MULTIVERSE_PATHS.devMedia, runsRoot = DEFAULT_CARD_MULTIVERSE_PATHS.devRuns, projectionPath = DEFAULT_CARD_MULTIVERSE_PATHS.devProjection } = {}) {
  const cardTree = treeFingerprint(cardsRoot); const mediaTree = treeFingerprint(mediaRoot); const runTree = treeFingerprint(runsRoot);
  const cards = []; const pointers = [];
  for (const path of files(cardsRoot)) { const markdown = readFileSync(path, 'utf8'); const { attributes, body } = parseMarkdownFrontmatter(markdown); if (attributes.card_id && attributes.type !== 'card-pointer') cards.push(fullCard(path, markdown, attributes, body, cardTree.fingerprint)); else pointers.push(pointerCard(path, markdown, attributes, body, cardTree.fingerprint)); }
  const wikiIds = new Set(cards.map(record => record.envelope.identity.source_record_id));
  const media = files(mediaRoot).map(path => { const markdown = readFileSync(path, 'utf8'); const { attributes } = parseMarkdownFrontmatter(markdown); const parentId = String(attributes.parent_card_id || ''); return { media_id: String(attributes.card_id || digest(basename(path)).slice(0, 24)), parent_card_id: parentId || null, relationship: attributes.media_kind === 'video' ? 'loop_asset' : attributes.media_kind === 'image' ? 'image_asset' : String(attributes.media_kind || 'media_asset'), resolved: Boolean(parentId && wikiIds.has(parentId)), record_fingerprint: sha256(markdown), source_file_digest: digest(basename(path)) }; });
  const runs = files(runsRoot).map(path => { const markdown = readFileSync(path, 'utf8'); const { attributes } = parseMarkdownFrontmatter(markdown); return { run_id: String(attributes.run_id || ''), title: String(attributes.title || ''), declared_card_count: Number(attributes.card_count || 0), record_fingerprint: sha256(markdown) }; });
  const titleGroups = new Map(); for (const record of cards) { const key = normalizeTitle(record.buyer.title); if (!titleGroups.has(key)) titleGroups.set(key, []); titleGroups.get(key).push(record.envelope.identity.product_id); }
  const editions = [...titleGroups.entries()].filter(([key, ids]) => key && ids.length > 1).map(([title, ids]) => ({ edition_group_id: `edition-group:${digest(title).slice(0, 24)}`, product_ids: ids.sort(), relationship: 'same_title_edition_candidates', merge_authority: false }));
  const live = readProjection(projectionPath); const overlap = [...wikiIds].filter(id => live.ids.has(id));
  const relationshipCounts = { wiki_media: media.length, wiki_orphans: media.filter(edge => !edge.resolved).length, projection_parents: live.parent_edges.length, projection_resolved_parents: live.parent_edges.filter(edge => edge.resolved).length, projection_unresolved_parents: live.parent_edges.filter(edge => !edge.resolved).length, image_edges: live.parent_edges.filter(edge => edge.relationship === 'image_asset').length, loop_edges: live.parent_edges.filter(edge => edge.relationship === 'loop_asset').length, extraction_edges: live.extraction_edges.length, set_edges: live.set_edges.length, set_rows: live.set_rows, edition_groups: editions.length, edition_records: editions.reduce((sum, group) => sum + group.product_ids.length, 0), tombstones: live.tombstones.length };
  const result = {
    schema_version: 'hapa.hell-week-catalog-projection.v2', truth_status: 'verified_read_only_source_projection',
    providers: [{ provider_id: 'provider:dev-proto-wiki', role: 'mirror', fingerprint: cardTree.fingerprint, mutation_mode: 'read_only' }, { provider_id: 'provider:dev-proto-live-sqlite', role: 'projection', fingerprint: live.fingerprint, mutation_mode: 'read_only' }],
    cards, pointers, runs,
    relationships: { wiki_media: media, projection_parents: live.parent_edges, projection_extractions: live.extraction_edges, source_sets: live.set_edges, edition_candidates: editions, unresolved_parents: live.parent_edges.filter(edge => !edge.resolved), tombstones: live.tombstones },
    reconciliation: { wiki_full_ids_in_projection: overlap.length, wiki_full_ids_missing_from_projection: cards.length - overlap.length, live_projection_authority: false, consistent_sqlite_read: live.consistent_read, projection_meta: live.projection_meta, relationship_counts: relationshipCounts,
      drift: { wiki_cards_fingerprint: cardTree.fingerprint, wiki_media_fingerprint: mediaTree.fingerprint, wiki_runs_fingerprint: runTree.fingerprint, live_sqlite_fingerprint: live.fingerprint, live_active_rows: live.active_rows, live_image_rows: live.image_rows, live_video_rows: live.video_rows } },
    summary: { wiki_records: cards.length + pointers.length, full_cards: cards.length, pointers: pointers.length, semantic_types: new Set(cards.map(record => record.buyer.semantic_type)).size, topics: new Set(cards.flatMap(record => record.buyer.topics)).size, runs: runs.length, parent_artifacts: new Set(cards.map(record => record.buyer.parent_artifact).filter(Boolean)).size, skill_min: Math.min(...cards.map(record => record.buyer.skills.length)), skill_max: Math.max(...cards.map(record => record.buyer.skills.length)), skill_histogram: Object.fromEntries([...new Set(cards.map(record => record.buyer.skills.length))].sort((a, b) => a - b).map(count => [count, cards.filter(record => record.buyer.skills.length === count).length])), ...relationshipCounts },
    privacy: { source_blob_previews_emitted: false, local_paths_emitted: false, raw_hypercore_keys_emitted: false, buyer_lore_and_skills_sanitized: true }, source_mutated: false, external_writes: 0
  };
  result.projection_digest = digest({ cards, pointers, runs, relationships: result.relationships, reconciliation: result.reconciliation });
  return result;
}
