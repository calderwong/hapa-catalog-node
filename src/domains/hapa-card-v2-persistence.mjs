import { createHash } from 'node:crypto';
import { projectV1ProductToCardEnvelopeV2 } from './hapa-card-envelope-v2.mjs';

export const CARD_V2_MIGRATION_VERSION = 'hapa-card-catalog-v2-001';
const TOP_LEVEL_FIELDS = new Set(['schema_version', 'identity', 'source', 'classification', 'truth', 'evolution', 'relationships', 'collections', 'commerce', 'provenance']);

function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
function stable(value) { if (Array.isArray(value)) return value.map(stable); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])); return value; }
function digest(value) { return sha256(JSON.stringify(stable(value))); }
function tableExists(db, table) { return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table)); }
function count(db, table) { return tableExists(db, table) ? Number(db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count) : 0; }

export function legacyCardCommerceSnapshot(db) {
  const tables = ['products', 'skus', 'card_offers', 'card_media_pools', 'card_media_units', 'storefront_sessions', 'storefront_orders', 'storefront_entitlements'];
  const counts = {}; const fingerprints = {};
  for (const table of tables) {
    counts[table] = count(db, table);
    fingerprints[table] = tableExists(db, table) ? digest(db.prepare(`SELECT * FROM ${table} ORDER BY 1`).all()) : digest([]);
  }
  return { counts, fingerprints, digest: digest({ counts, fingerprints }) };
}

export function installCardCatalogV2Schema(db, { appliedAt = '2026-07-10T00:00:00.000Z' } = {}) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS card_v2_envelopes (
        product_id TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
        schema_version TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        source_family TEXT NOT NULL,
        native_schema TEXT NOT NULL,
        schema_kind TEXT NOT NULL,
        semantic_type TEXT NOT NULL,
        canon_state TEXT NOT NULL,
        formation_grade TEXT NOT NULL,
        declared_rarity TEXT,
        evolution_state TEXT NOT NULL,
        forge_state TEXT NOT NULL,
        commerce_mode TEXT NOT NULL,
        envelope_json TEXT NOT NULL,
        source_checksum TEXT NOT NULL,
        contract_version TEXT NOT NULL,
        adapter_version TEXT NOT NULL,
        entity_version TEXT NOT NULL,
        migrated_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_card_v2_envelopes_browse ON card_v2_envelopes(provider_id, schema_kind, semantic_type, commerce_mode);
      CREATE TABLE IF NOT EXISTS card_v2_compatibility (
        product_id TEXT PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
        sku_id TEXT NOT NULL UNIQUE REFERENCES skus(id) ON DELETE CASCADE,
        sku_code TEXT NOT NULL UNIQUE,
        v1_schema_version TEXT NOT NULL,
        v2_schema_version TEXT NOT NULL,
        identity_checksum TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_v2_quarantine (
        id TEXT PRIMARY KEY,
        product_id TEXT,
        reason_code TEXT NOT NULL,
        json_pointer TEXT NOT NULL,
        payload_digest TEXT NOT NULL,
        contract_version TEXT NOT NULL,
        adapter_version TEXT NOT NULL,
        entity_version TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL,
        UNIQUE(product_id, reason_code, json_pointer, payload_digest)
      );
      CREATE INDEX IF NOT EXISTS idx_card_v2_quarantine_open ON card_v2_quarantine(status, reason_code, product_id);
      CREATE TABLE IF NOT EXISTS card_v2_backfill_receipts (
        id TEXT PRIMARY KEY,
        source_checksum TEXT NOT NULL UNIQUE,
        input_records INTEGER NOT NULL,
        persisted_records INTEGER NOT NULL,
        quarantined_fields INTEGER NOT NULL,
        legacy_before_digest TEXT NOT NULL,
        legacy_after_digest TEXT NOT NULL,
        status TEXT NOT NULL,
        contract_version TEXT NOT NULL,
        adapter_version TEXT NOT NULL,
        entity_version TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    if (tableExists(db, 'schema_migrations')) db.prepare(`INSERT INTO schema_migrations(id,version,name,status,applied_at,rollback_plan,checksum,evidence) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(version) DO UPDATE SET name=excluded.name,status=excluded.status,rollback_plan=excluded.rollback_plan,checksum=excluded.checksum,evidence=excluded.evidence`).run(`migration:${CARD_V2_MIGRATION_VERSION}`, CARD_V2_MIGRATION_VERSION, 'Additive Card Catalog v2 envelope and compatibility projection', 'applied', appliedAt, JSON.stringify({ strategy: 'drop_v2_projection_tables_only', preserves: ['products', 'skus', 'offers', 'stock', 'sessions', 'orders', 'entitlements'] }), sha256(CARD_V2_MIGRATION_VERSION), JSON.stringify(['additive tables', 'v1 identity compatibility', 'unknown-field quarantine']));
    db.exec('COMMIT');
    return { ok: true, version: CARD_V2_MIGRATION_VERSION, tables: ['card_v2_envelopes', 'card_v2_compatibility', 'card_v2_quarantine', 'card_v2_backfill_receipts'] };
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

function compatible(version, major) { return new RegExp(`^${major}\\.\\d+\\.\\d+(?:[-+].*)?$`).test(String(version)); }

export function backfillCardCatalogV2(db, v1Records, {
  contractVersion = '2.0.0', adapterVersion = '1.0.0', entityVersion = '2.0.0', migratedAt = '2026-07-10T00:00:00.000Z', transform = projectV1ProductToCardEnvelopeV2
} = {}) {
  if (!tableExists(db, 'card_v2_envelopes')) installCardCatalogV2Schema(db, { appliedAt: migratedAt });
  const versionErrors = [];
  if (!compatible(contractVersion, 2)) versionErrors.push('unsupported_contract_version');
  if (!compatible(adapterVersion, 1)) versionErrors.push('unsupported_adapter_version');
  if (!compatible(entityVersion, 2)) versionErrors.push('unsupported_entity_version');
  if (versionErrors.length) return { ok: false, committed: false, error_codes: versionErrors };
  const before = legacyCardCommerceSnapshot(db); const sourceChecksum = digest(v1Records.map(record => ({ product_id: record.product?.product_id, checksum: digest(record) })));
  db.exec('BEGIN IMMEDIATE');
  try {
    const upsertEnvelope = db.prepare(`INSERT INTO card_v2_envelopes(product_id,schema_version,provider_id,source_family,native_schema,schema_kind,semantic_type,canon_state,formation_grade,declared_rarity,evolution_state,forge_state,commerce_mode,envelope_json,source_checksum,contract_version,adapter_version,entity_version,migrated_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(product_id) DO UPDATE SET schema_version=excluded.schema_version,provider_id=excluded.provider_id,source_family=excluded.source_family,native_schema=excluded.native_schema,schema_kind=excluded.schema_kind,semantic_type=excluded.semantic_type,canon_state=excluded.canon_state,formation_grade=excluded.formation_grade,declared_rarity=excluded.declared_rarity,evolution_state=excluded.evolution_state,forge_state=excluded.forge_state,commerce_mode=excluded.commerce_mode,envelope_json=excluded.envelope_json,source_checksum=excluded.source_checksum,contract_version=excluded.contract_version,adapter_version=excluded.adapter_version,entity_version=excluded.entity_version,updated_at=excluded.updated_at`);
    const upsertCompatibility = db.prepare(`INSERT INTO card_v2_compatibility(product_id,sku_id,sku_code,v1_schema_version,v2_schema_version,identity_checksum,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(product_id) DO UPDATE SET sku_id=excluded.sku_id,sku_code=excluded.sku_code,v1_schema_version=excluded.v1_schema_version,v2_schema_version=excluded.v2_schema_version,identity_checksum=excluded.identity_checksum,updated_at=excluded.updated_at`);
    const upsertQuarantine = db.prepare(`INSERT INTO card_v2_quarantine(id,product_id,reason_code,json_pointer,payload_digest,contract_version,adapter_version,entity_version,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(product_id,reason_code,json_pointer,payload_digest) DO UPDATE SET contract_version=excluded.contract_version,adapter_version=excluded.adapter_version,entity_version=excluded.entity_version`);
    let quarantined = 0;
    for (const record of v1Records) {
      const envelope = transform(record);
      for (const key of Object.keys(envelope).filter(key => !TOP_LEVEL_FIELDS.has(key)).sort()) { const payloadDigest = digest(envelope[key]); upsertQuarantine.run(`quarantine:${digest(`${record.product.product_id}:${key}:${payloadDigest}`).slice(0, 40)}`, record.product.product_id, 'unknown_v2_field', `/${key}`, payloadDigest, contractVersion, adapterVersion, entityVersion, 'open', migratedAt); quarantined += 1; delete envelope[key]; }
      const envelopeJson = JSON.stringify(envelope); const sourceRecordChecksum = digest(record);
      upsertEnvelope.run(envelope.identity.product_id, envelope.schema_version, envelope.source.provider_id, envelope.source.source_family, envelope.source.native_schema, envelope.classification.schema_kind, envelope.classification.semantic_type, envelope.truth.canon.state, envelope.truth.formation.grade, envelope.truth.declared_rarity.label, envelope.evolution.state, envelope.evolution.forge_state, envelope.commerce.mode, envelopeJson, sourceRecordChecksum, contractVersion, adapterVersion, entityVersion, migratedAt, migratedAt);
      const legacy = envelope.identity.legacy_v1; upsertCompatibility.run(envelope.identity.product_id, legacy.sku_id, legacy.sku, record.schema_version, envelope.schema_version, digest(legacy), migratedAt, migratedAt);
    }
    const after = legacyCardCommerceSnapshot(db); if (after.digest !== before.digest) throw new Error('legacy_commerce_surface_changed');
    const receiptId = `backfill:${sourceChecksum.slice(0, 40)}`;
    db.prepare(`INSERT INTO card_v2_backfill_receipts(id,source_checksum,input_records,persisted_records,quarantined_fields,legacy_before_digest,legacy_after_digest,status,contract_version,adapter_version,entity_version,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(source_checksum) DO UPDATE SET input_records=excluded.input_records,persisted_records=excluded.persisted_records,quarantined_fields=excluded.quarantined_fields,legacy_before_digest=excluded.legacy_before_digest,legacy_after_digest=excluded.legacy_after_digest,status=excluded.status,contract_version=excluded.contract_version,adapter_version=excluded.adapter_version,entity_version=excluded.entity_version`).run(receiptId, sourceChecksum, v1Records.length, count(db, 'card_v2_envelopes'), count(db, 'card_v2_quarantine'), before.digest, after.digest, 'reconciled', contractVersion, adapterVersion, entityVersion, migratedAt);
    db.exec('COMMIT');
    return { ok: true, committed: true, source_checksum: sourceChecksum, input_records: v1Records.length, persisted_records: count(db, 'card_v2_envelopes'), compatibility_records: count(db, 'card_v2_compatibility'), quarantined_fields: count(db, 'card_v2_quarantine'), legacy_before: before, legacy_after: after, receipt_id: receiptId };
  } catch (error) { db.exec('ROLLBACK'); return { ok: false, committed: false, error_code: error.message, legacy_before: before, legacy_after: legacyCardCommerceSnapshot(db) }; }
}

export function rollbackCardCatalogV2(db) {
  const before = legacyCardCommerceSnapshot(db); db.exec('BEGIN IMMEDIATE');
  try { db.exec('DROP TABLE IF EXISTS card_v2_backfill_receipts; DROP TABLE IF EXISTS card_v2_quarantine; DROP TABLE IF EXISTS card_v2_compatibility; DROP TABLE IF EXISTS card_v2_envelopes;'); if (tableExists(db, 'schema_migrations')) db.prepare('DELETE FROM schema_migrations WHERE version=?').run(CARD_V2_MIGRATION_VERSION); db.exec('COMMIT'); const after = legacyCardCommerceSnapshot(db); return { ok: after.digest === before.digest, legacy_before: before, legacy_after: after }; } catch (error) { db.exec('ROLLBACK'); return { ok: false, error_code: error.message }; }
}
