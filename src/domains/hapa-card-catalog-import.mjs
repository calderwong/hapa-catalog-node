import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { HAPA_AVATAR_BUILDER_ROOT, HAPA_WIKI_ROOT } from '../path-defaults.mjs';

const STABLE_FALLBACK_AT = '2026-07-10T00:00:00.000Z';
const BASE_SOURCE_FAMILIES = Object.freeze(['hapa_dev_proto', 'hapa_avatar_builder']);
const SOURCE_FAMILY_PATHS = Object.freeze({
  hapa_dev_proto: join(HAPA_WIKI_ROOT, 'Cards', 'Hapa Dev Proto Cards'),
  hapa_avatar_builder: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'avatar-store.json'),
  hapa_avatar_builder_tarot: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'tarot-store.json'),
  hapa_avatar_builder_song: join(HAPA_AVATAR_BUILDER_ROOT, 'data', 'hapa-songs-store.json')
});

function encode(value) {
  return JSON.stringify(value ?? null);
}

function sha256Json(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function readJson(root, name) {
  return JSON.parse(readFileSync(join(root, name), 'utf8'));
}

export function loadGeneratedHapaCardCatalog(catalogDir = 'data/generated/hapa-card-catalog') {
  const root = resolve(catalogDir);
  return {
    root,
    manifest: readJson(root, 'manifest.json'),
    summary: readJson(root, 'summary.json'),
    validation: readJson(root, 'validation.json'),
    products: readJson(root, 'products.json').products,
    offers: readJson(root, 'offers.json').offers,
    parties: readJson(root, 'parties.json'),
    inventory: readJson(root, 'inventory.json').inventory,
    groups: readJson(root, 'groups.json').groups,
    quarantine: readJson(root, 'quarantine.json').quarantine
  };
}

export function isExtensionCatalog(catalog) {
  return catalog?.summary?.catalog_profile === 'extension';
}

/**
 * An extension catalog adds products to the base catalog. It has no fixed accepted census, so it is
 * reconciled against its own generated summary, and it may not restate a base source family.
 */
function validateExtensionCatalog(catalog) {
  const errors = [];
  const summary = catalog.summary || {};
  const families = Object.keys(summary.source_summaries || {});
  if (!catalog.validation?.ok) errors.push('Generated validation receipt is not ok.');
  if (!String(summary.extension_id || '').trim()) errors.push('Extension catalog is missing extension_id.');
  if (!families.length) errors.push('Extension catalog names no source families.');
  for (const family of families) {
    if (!SOURCE_FAMILY_PATHS[family]) errors.push(`Extension source family ${family} has no registered source path.`);
    if (BASE_SOURCE_FAMILIES.includes(family)) errors.push(`Extension catalog may not restate base source family ${family}.`);
  }
  if (catalog.products.some(record => !families.includes(record.product.source_family))) errors.push('Extension product is outside the declared source families.');
  if (catalog.products.length !== summary.product_count) errors.push('Product count does not match the extension summary.');
  if (catalog.offers.length !== summary.offer_count || catalog.offers.length !== catalog.products.length * 2) errors.push('Offer count does not match the extension summary.');
  if (catalog.inventory.length !== catalog.products.length) errors.push('Every extension product must have one inventory pool.');
  if (catalog.inventory.reduce((sum, item) => sum + item.pool.total_units, 0) !== summary.accepted_media_inventory?.total) errors.push('Accepted media units do not match the extension summary.');
  if (catalog.parties.entities.length !== 1) errors.push('Expected one seed commerce entity.');
  if (catalog.parties.product_rights.length !== catalog.products.length) errors.push('Every extension product must have one product right.');
  if (catalog.parties.offer_party_assignments.length !== summary.offer_party_assignment_count) errors.push('Offer party assignments do not match the extension summary.');
  if (catalog.quarantine.length !== summary.quarantined_media_count) errors.push('Quarantine records do not match the extension summary.');
  const mediaUnits = catalog.inventory.flatMap(record => record.units || []);
  if (new Set(mediaUnits.map(item => item.media_unit_id)).size !== mediaUnits.length) errors.push('Media unit IDs must be unique.');
  if (new Set(mediaUnits.map(item => `${item.pool_id}:${item.assignment_key}`)).size !== mediaUnits.length) errors.push('Media pool assignment keys must be unique.');
  return { ok: errors.length === 0, errors };
}

export function validateGeneratedHapaCardCatalog(catalog) {
  if (isExtensionCatalog(catalog)) return validateExtensionCatalog(catalog);
  const errors = [];
  if (!catalog.validation?.ok) errors.push('Generated validation receipt is not ok.');
  if (catalog.products.length !== 2021) errors.push('Expected 2,021 products.');
  if (catalog.offers.length !== 4042) errors.push('Expected 4,042 offers.');
  if (catalog.inventory.length !== 2021) errors.push('Expected 2,021 inventory pools.');
  if (catalog.inventory.reduce((sum, item) => sum + item.pool.total_units, 0) !== 7915) errors.push('Expected 7,915 accepted media units.');
  if (catalog.parties.entities.length !== 1) errors.push('Expected one seed commerce entity.');
  if (catalog.parties.product_rights.length !== 2021) errors.push('Expected 2,021 product rights.');
  if (catalog.parties.offer_party_assignments.length !== 16168) errors.push('Expected 16,168 offer party assignments.');
  if (catalog.quarantine.length !== 2) errors.push('Expected two quarantine records.');
  const mediaUnits = catalog.inventory.flatMap(record => record.units || []);
  if (new Set(mediaUnits.map(item => item.media_unit_id)).size !== mediaUnits.length) errors.push('Media unit IDs must be unique.');
  if (new Set(mediaUnits.map(item => `${item.pool_id}:${item.assignment_key}`)).size !== mediaUnits.length) errors.push('Media pool assignment keys must be unique.');
  return { ok: errors.length === 0, errors };
}

function sourceSnapshots(catalog) {
  const families = isExtensionCatalog(catalog) ? Object.keys(catalog.summary.source_summaries) : BASE_SOURCE_FAMILIES;
  const configs = families.map(family => ({
    family,
    sourcePath: SOURCE_FAMILY_PATHS[family],
    summary: catalog.summary.source_summaries[family]
  }));
  return configs.map(config => {
    const fingerprint = config.summary.source_store_sha256 || sha256Json(config.summary);
    return {
      id: `snapshot:${config.family}:${fingerprint.slice(0, 24)}`,
      source_family: config.family,
      source_path: config.sourcePath,
      source_fingerprint: fingerprint,
      product_count: config.summary.products,
      media_count: config.summary.accepted_media.total,
      quarantine_count: config.summary.quarantined_media,
      status: 'accepted',
      truth_status: 'source_backed',
      summary: config.summary,
      created_at: isExtensionCatalog(catalog) ? new Date().toISOString() : STABLE_FALLBACK_AT
    };
  });
}

function projectionCounts(db) {
  const tables = [
    'card_commerce_entities',
    'card_source_snapshots',
    'card_media_pools',
    'card_media_units',
    'card_media_quarantine',
    'card_offers',
    'card_product_rights',
    'card_offer_party_assignments',
    'card_product_groups',
    'card_product_group_memberships'
  ];
  return Object.fromEntries(tables.map(table => [table, db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count]));
}

export function importGeneratedHapaCardCatalog(store, catalog, { dryRun = false, actor = 'local_operator' } = {}) {
  const validation = validateGeneratedHapaCardCatalog(catalog);
  if (!validation.ok) return { ok: false, dry_run: dryRun, validation, committed: false };
  const expected = {
    products: catalog.products.length,
    skus: catalog.products.length,
    entities: catalog.parties.entities.length,
    source_snapshots: sourceSnapshots(catalog).length,
    media_pools: catalog.inventory.length,
    media_units: catalog.summary.accepted_media_inventory.total,
    quarantine: catalog.quarantine.length,
    offers: catalog.offers.length,
    product_rights: catalog.parties.product_rights.length,
    offer_party_assignments: catalog.parties.offer_party_assignments.length,
    groups: catalog.groups.length,
    group_memberships: catalog.groups.reduce((sum, group) => sum + group.memberships.length, 0)
  };
  if (dryRun) return { ok: true, dry_run: true, committed: false, validation, expected };

  const db = store.db;
  const snapshots = sourceSnapshots(catalog);
  const snapshotByFamily = new Map(snapshots.map(item => [item.source_family, item.id]));
  const individualPrice = new Map(catalog.offers.filter(offer => offer.offer_type === 'individual_license').map(offer => [offer.product_id, offer.price.amount_minor / 100]));
  const ts = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const upsertProduct = db.prepare(`
      INSERT INTO products (id, name, brand, category, lifecycle, taxonomy, attributes, provenance, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name=excluded.name, brand=excluded.brand, category=excluded.category, lifecycle=excluded.lifecycle,
        taxonomy=excluded.taxonomy, attributes=excluded.attributes, provenance=excluded.provenance, updated_at=excluded.updated_at
    `);
    const upsertSku = db.prepare(`
      INSERT INTO skus (id, product_id, sku, name, identifiers, supplier_id, status, attributes, sales_30d, lead_time_days, price, cost, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, NULL, ?, ?, 0, 0, ?, 0, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        product_id=excluded.product_id, sku=excluded.sku, name=excluded.name, identifiers=excluded.identifiers,
        supplier_id=NULL, status=excluded.status, attributes=excluded.attributes, price=excluded.price, cost=excluded.cost, updated_at=excluded.updated_at
    `);
    for (const record of catalog.products) {
      const product = record.product;
      const sku = record.sku;
      const stableAt = product.updated_at || product.created_at || record.provenance.source_updated_at || record.provenance.source_created_at || STABLE_FALLBACK_AT;
      upsertProduct.run(product.product_id, product.name, 'The Hapa Protocol', product.taxonomy.primary_category, product.lifecycle, encode(product.taxonomy), encode({ ...product.attributes, description: product.description, aliases: product.aliases || [] }), encode(record.provenance), stableAt, stableAt);
      upsertSku.run(sku.sku_id, sku.product_id, sku.sku, sku.name, encode(sku.identifiers), sku.status, encode(sku.attributes), Number(individualPrice.get(product.product_id) || 0), stableAt, stableAt);
    }

    const insertEntity = db.prepare(`INSERT INTO card_commerce_entities (id, display_name, legal_name, entity_kind, status, identifiers, contact_refs, attributes, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET display_name=excluded.display_name,legal_name=excluded.legal_name,entity_kind=excluded.entity_kind,status=excluded.status,identifiers=excluded.identifiers,contact_refs=excluded.contact_refs,attributes=excluded.attributes,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    for (const item of catalog.parties.entities) insertEntity.run(item.entity_id, item.display_name, item.legal_name, item.entity_kind, item.status, encode(item.identifiers), encode(item.contact_refs), encode(item.attributes), encode(item.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);

    const insertSnapshot = db.prepare('INSERT OR IGNORE INTO card_source_snapshots (id, source_family, source_path, source_fingerprint, product_count, media_count, quarantine_count, status, truth_status, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const item of snapshots) insertSnapshot.run(item.id, item.source_family, item.source_path, item.source_fingerprint, item.product_count, item.media_count, item.quarantine_count, item.status, item.truth_status, encode(item.summary), item.created_at);

    const insertPool = db.prepare(`INSERT INTO card_media_pools (id, product_id, sku_id, source_family, inventory_semantics, image_units, video_units, model_units, audio_units, document_units, other_units, total_units, reconciliation_status, source_snapshot_id, observed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET product_id=excluded.product_id,sku_id=excluded.sku_id,source_family=excluded.source_family,inventory_semantics=excluded.inventory_semantics,image_units=excluded.image_units,video_units=excluded.video_units,model_units=excluded.model_units,audio_units=excluded.audio_units,document_units=excluded.document_units,other_units=excluded.other_units,total_units=excluded.total_units,reconciliation_status=excluded.reconciliation_status,source_snapshot_id=excluded.source_snapshot_id,observed_at=excluded.observed_at,updated_at=excluded.updated_at`);
    const insertUnit = db.prepare(`INSERT INTO card_media_units (id, pool_id, product_id, source_media_id, media_type, assignment_key, uri, source_path, mime_type, source_authority, status, attributes, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET pool_id=excluded.pool_id,product_id=excluded.product_id,source_media_id=excluded.source_media_id,media_type=excluded.media_type,assignment_key=excluded.assignment_key,uri=excluded.uri,source_path=excluded.source_path,mime_type=excluded.mime_type,source_authority=excluded.source_authority,status=excluded.status,attributes=excluded.attributes,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    for (const record of catalog.inventory) {
      const pool = record.pool;
      const snapshotId = snapshotByFamily.get(pool.source_family);
      insertPool.run(pool.pool_id, pool.product_id, pool.sku_id, pool.source_family, pool.inventory_semantics, pool.buckets.image, pool.buckets.video, pool.buckets.model, pool.buckets.audio, pool.buckets.document, pool.buckets.other, pool.total_units, pool.reconciliation_status, snapshotId, pool.observed_at || null, STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);
      for (const unit of record.units) insertUnit.run(unit.media_unit_id, unit.pool_id, unit.product_id, unit.source_media_id, unit.media_type, unit.assignment_key, unit.uri, unit.source_path, unit.mime_type, unit.source_authority, unit.status, encode(unit.attributes), encode(unit.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);
    }

    const insertQuarantine = db.prepare(`INSERT INTO card_media_quarantine (id, source_family, source_media_id, candidate_product_id, media_type, reason_code, reason, source_record_path, suggested_remediation, status, source_snapshot_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET source_family=excluded.source_family,source_media_id=excluded.source_media_id,candidate_product_id=excluded.candidate_product_id,media_type=excluded.media_type,reason_code=excluded.reason_code,reason=excluded.reason,source_record_path=excluded.source_record_path,suggested_remediation=excluded.suggested_remediation,status=excluded.status,source_snapshot_id=excluded.source_snapshot_id,updated_at=excluded.updated_at`);
    for (const item of catalog.quarantine) insertQuarantine.run(item.quarantine_id, item.source_family, item.source_media_id, item.candidate_product_id, item.media_type, item.reason_code, item.reason, item.source_record_path, item.suggested_remediation, item.status, snapshotByFamily.get(item.source_family), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);

    const insertOffer = db.prepare(`INSERT INTO card_offers (id, offer_code, product_id, sku_id, offer_type, status, channel, price, license_terms, inventory_pool_id, inventory_cache, party_assignment_ids, territories, valid_from, valid_to, attributes, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET offer_code=excluded.offer_code,product_id=excluded.product_id,sku_id=excluded.sku_id,offer_type=excluded.offer_type,status=excluded.status,channel=excluded.channel,price=excluded.price,license_terms=excluded.license_terms,inventory_pool_id=excluded.inventory_pool_id,inventory_cache=excluded.inventory_cache,party_assignment_ids=excluded.party_assignment_ids,territories=excluded.territories,valid_from=excluded.valid_from,valid_to=excluded.valid_to,attributes=excluded.attributes,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    for (const item of catalog.offers) insertOffer.run(item.offer_id, item.offer_code, item.product_id, item.sku_id, item.offer_type, item.status, encode(item.channel), encode(item.price), encode(item.license_terms), item.inventory.pool_id, encode(item.inventory), encode(item.party_assignment_ids), encode(item.territories), item.valid_from, item.valid_to, encode(item.attributes), encode(item.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);

    const insertRight = db.prepare(`INSERT INTO card_product_rights (id, product_id, entity_id, right_type, status, effective_from, effective_to, territories, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET product_id=excluded.product_id,entity_id=excluded.entity_id,right_type=excluded.right_type,status=excluded.status,effective_from=excluded.effective_from,effective_to=excluded.effective_to,territories=excluded.territories,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    for (const item of catalog.parties.product_rights) insertRight.run(item.right_id, item.product_id, item.entity_id, item.right_type, item.status, item.effective_from, item.effective_to, encode(item.territories), encode(item.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);

    const insertAssignment = db.prepare(`INSERT INTO card_offer_party_assignments (id, offer_id, role, entity_id, status, effective_from, effective_to, territories, channels, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET offer_id=excluded.offer_id,role=excluded.role,entity_id=excluded.entity_id,status=excluded.status,effective_from=excluded.effective_from,effective_to=excluded.effective_to,territories=excluded.territories,channels=excluded.channels,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    for (const item of catalog.parties.offer_party_assignments) insertAssignment.run(item.assignment_id, item.offer_id, item.role, item.entity_id, item.status, item.effective_from, item.effective_to, encode(item.territories), encode(item.channels), encode(item.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);

    const insertGroup = db.prepare(`INSERT INTO card_product_groups (id, label, group_type, status, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET label=excluded.label,group_type=excluded.group_type,status=excluded.status,provenance=excluded.provenance,updated_at=excluded.updated_at`);
    const insertMembership = db.prepare(`INSERT INTO card_product_group_memberships (id, group_id, product_id, reason, provenance, created_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET reason=excluded.reason,provenance=excluded.provenance`);
    for (const group of catalog.groups) {
      insertGroup.run(group.group_id, group.label, group.group_type, group.status, encode(group.provenance), STABLE_FALLBACK_AT, STABLE_FALLBACK_AT);
      for (const membership of group.memberships) insertMembership.run(`membership:${group.group_id}:${membership.product_id}`, group.group_id, membership.product_id, membership.reason, encode(membership.provenance), STABLE_FALLBACK_AT);
    }

    const counts = projectionCounts(db);
    db.prepare('INSERT INTO audit_events (id, actor, action, object_type, object_id, summary, payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(`audit_hapa_card_import_${Date.now()}`, actor, 'hapa_card_catalog_import', 'hapa_card_catalog', catalog.summary.schema_version, 'Imported source-backed Hapa Card commerce catalog without destructive projection resets.', encode({ expected, counts, catalog_profile: catalog.summary.catalog_profile || 'base', extension_id: catalog.summary.extension_id || null, truth_status: catalog.summary.truth_status, source_mutations: 0, projection_mode: 'append_preserving_upsert', history_owner: 'overwind-card-origin.sqlite3' }), ts);
    db.exec('COMMIT');
    return { ok: true, dry_run: false, committed: true, validation, expected, counts, audit_at: ts };
  } catch (error) {
    db.exec('ROLLBACK');
    return { ok: false, dry_run: false, committed: false, validation, expected, error: error.message };
  }
}
