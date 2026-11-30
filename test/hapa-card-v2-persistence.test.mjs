import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { importGeneratedHapaCardCatalog, loadGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';
import { getHapaCardCatalogProduct } from '../src/domains/hapa-card-catalog-query.mjs';
import { backfillCardCatalogV2, installCardCatalogV2Schema, legacyCardCommerceSnapshot, rollbackCardCatalogV2 } from '../src/domains/hapa-card-v2-persistence.mjs';
import { projectV1ProductToCardEnvelopeV2 } from '../src/domains/hapa-card-envelope-v2.mjs';

const ownerCatalog = {
  skip: existsSync('SOURCE_PACKAGE.md') && !existsSync('data/generated/hapa-card-catalog/manifest.json')
    && 'Requires the generated catalog from the owning checkout',
};

function fixture() { const root = mkdtempSync(join(tmpdir(), 'hcat-v2-persistence-')); const path = join(root, 'catalog.sqlite'); const store = new CatalogStore(path); const catalog = loadGeneratedHapaCardCatalog(); assert.equal(importGeneratedHapaCardCatalog(store, catalog).ok, true); return { root, path, store, catalog }; }

test('additive migration and double backfill preserve every v1 identity and commerce surface', ownerCatalog, () => {
  const { store, catalog } = fixture(); try {
    const oldClientBefore = getHapaCardCatalogProduct(store, 'HCARD-AVATAR-RED-REAPER'); const legacyBefore = legacyCardCommerceSnapshot(store.db);
    assert.equal(installCardCatalogV2Schema(store.db).ok, true); const first = backfillCardCatalogV2(store.db, catalog.products); const second = backfillCardCatalogV2(store.db, catalog.products);
    assert.equal(first.ok, true); assert.equal(first.persisted_records, 2021); assert.equal(first.compatibility_records, 2021); assert.equal(second.source_checksum, first.source_checksum); assert.equal(store.db.prepare('SELECT COUNT(*) count FROM card_v2_backfill_receipts').get().count, 1);
    assert.equal(second.legacy_after.digest, legacyBefore.digest); assert.deepEqual(getHapaCardCatalogProduct(store, 'HCARD-AVATAR-RED-REAPER'), oldClientBefore);
    assert.equal(store.db.prepare('SELECT COUNT(*) count FROM card_v2_compatibility c JOIN products p ON p.id=c.product_id JOIN skus s ON s.id=c.sku_id WHERE c.product_id=p.id AND c.sku_code=s.sku').get().count, 2021);
    assert.equal(store.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  } finally { store.close(); }
});

test('unknown fields are quarantined by digest without blocking known envelope persistence', ownerCatalog, () => {
  const { store, catalog } = fixture(); try {
    const result = backfillCardCatalogV2(store.db, catalog.products.slice(0, 1), { transform: record => ({ ...projectV1ProductToCardEnvelopeV2(record), future_provider_payload: { opaque: true, raw: 'not persisted' } }) });
    assert.equal(result.ok, true); assert.equal(result.persisted_records, 1); assert.equal(result.quarantined_fields, 1);
    const row = store.db.prepare('SELECT reason_code,json_pointer,payload_digest FROM card_v2_quarantine').get(); assert.equal(row.reason_code, 'unknown_v2_field'); assert.equal(row.json_pointer, '/future_provider_payload'); assert.match(row.payload_digest, /^[a-f0-9]{64}$/);
    assert.equal(JSON.parse(store.db.prepare('SELECT envelope_json FROM card_v2_envelopes').get().envelope_json).future_provider_payload, undefined);
  } finally { store.close(); }
});

test('contract, adapter, and entity major versions fail closed before backfill', ownerCatalog, () => {
  const { store, catalog } = fixture(); try {
    for (const options of [{ contractVersion: '3.0.0' }, { adapterVersion: '2.0.0' }, { entityVersion: '1.0.0' }]) { const result = backfillCardCatalogV2(store.db, catalog.products.slice(0, 1), options); assert.equal(result.ok, false); assert.equal(result.committed, false); }
    assert.equal(store.db.prepare('SELECT COUNT(*) count FROM card_v2_envelopes').get().count, 0);
  } finally { store.close(); }
});

test('backup restore and v2-only rollback leave legacy catalog, offers, stock, carts, orders, and entitlements unchanged', ownerCatalog, () => {
  const { root, path, store, catalog } = fixture(); const backup = join(root, 'before-v2.sqlite'); let baseline;
  try { baseline = legacyCardCommerceSnapshot(store.db); store.db.exec(`VACUUM INTO '${backup.replaceAll("'", "''")}'`); assert.equal(backfillCardCatalogV2(store.db, catalog.products).ok, true); const rollback = rollbackCardCatalogV2(store.db); assert.equal(rollback.ok, true); assert.equal(rollback.legacy_after.digest, baseline.digest); assert.equal(store.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok'); } finally { store.close(); }
  const restoredPath = join(root, 'restored.sqlite'); copyFileSync(backup, restoredPath); const restored = new CatalogStore(restoredPath); try { assert.equal(legacyCardCommerceSnapshot(restored.db).digest, baseline.digest); assert.equal(restored.db.prepare("SELECT COUNT(*) count FROM sqlite_master WHERE type='table' AND name LIKE 'card_v2_%'").get().count, 0); assert.equal(restored.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok'); } finally { restored.close(); }
});
