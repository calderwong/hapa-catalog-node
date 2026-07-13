#!/usr/bin/env node
import { resolve } from 'node:path';
import { CatalogStore } from '../src/store.mjs';
import { loadGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';
import { buildCatalogSource, HapaCatalogOverwindOrigin } from '../src/domains/overwind-card-origin.mjs';

function flag(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

const stateRoot = process.env.HAPA_CATALOG_STATE_ROOT || resolve(process.env.HOME, 'Library/Application Support/HapaCatalog');
const sourceDb = resolve(flag('--catalog-db', process.env.HAPA_CATALOG_DB_PATH || `${stateRoot}/data/hapa-catalog.db`));
const originDb = resolve(flag('--outbox-db', process.env.HAPA_CATALOG_OVERWIND_OUTBOX || `${stateRoot}/data/overwind-card-origin.sqlite3`));
const generated = resolve(flag('--catalog-dir', 'data/generated/hapa-card-catalog'));
const baseUrl = flag('--overwind-url', process.env.HAPA_OVERWIND_URL || 'http://127.0.0.1:8788');
const token = flag('--overwind-token', process.env.HAPA_OVERWIND_TOKEN || '');
const upload = process.argv.includes('--upload');
const batchSize = Number(flag('--batch-size', '25'));

const store = new CatalogStore(sourceDb);
const origin = new HapaCatalogOverwindOrigin(originDb);
try {
  const governance = store.db.prepare('SELECT * FROM hapa_cards ORDER BY id').all();
  const catalog = loadGeneratedHapaCardCatalog(generated);
  const reconcile = origin.reconcile(buildCatalogSource(catalog, governance));
  const uploads = [];
  if (upload) {
    if (!token) throw new Error('HAPA_OVERWIND_TOKEN or --overwind-token is required for upload.');
    while (origin.health().pending_count > 0) {
      const result = await origin.upload(baseUrl, token, batchSize);
      uploads.push({ ok: result.ok, sent: result.sent, acknowledged: result.acknowledged, pending: result.pending, error: result.error });
      if (!result.ok) break;
    }
  }
  const health = origin.health();
  process.stdout.write(`${JSON.stringify({ ok: reconcile.ok && (!upload || health.replicated), source_db: sourceDb, origin_db: originDb,
    generated_catalog: generated, reconcile, upload_requested: upload, uploads, health }, null, 2)}\n`);
  if (!reconcile.ok || (upload && !health.replicated)) process.exitCode = 1;
} finally {
  origin.close(); store.close();
}
