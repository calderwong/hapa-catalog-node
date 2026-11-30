#!/usr/bin/env node
import { CatalogStore } from '../src/store.mjs';
import { importGeneratedHapaCardCatalog, isExtensionCatalog, loadGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';
import { buildCatalogSource, HapaCatalogOverwindOrigin } from '../src/domains/overwind-card-origin.mjs';

function flag(name, fallback = null) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || true : fallback;
}

const dbPath = flag('--db', process.env.HAPA_CATALOG_DB_PATH || '/tmp/hapa-card-catalog-import.db');
const catalogDir = flag('--catalog-dir', 'data/generated/hapa-card-catalog');
const outboxDb = flag('--overwind-outbox', process.env.HAPA_CATALOG_OVERWIND_OUTBOX || `${dbPath}.overwind-card-origin.sqlite3`);
const dryRun = process.argv.includes('--dry-run');
const store = new CatalogStore(dbPath);
let origin;
try {
  const catalog = loadGeneratedHapaCardCatalog(catalogDir);
  let overwindOrigin = { staged: false, replicated: false, reason: 'dry_run' };
  // Reconciling tombstones every Card absent from the set it is given, so an extension catalog,
  // which holds only its own products, must never be reconciled on its own.
  if (!dryRun && isExtensionCatalog(catalog)) overwindOrigin = { staged: false, replicated: false, reason: 'extension_catalog_not_reconciled_alone' };
  else if (!dryRun) {
    origin = new HapaCatalogOverwindOrigin(outboxDb);
    const governance = store.db.prepare('SELECT * FROM hapa_cards ORDER BY id').all();
    const reconcile = origin.reconcile(buildCatalogSource(catalog, governance));
    overwindOrigin = { staged: true, replicated: origin.health().replicated, reconcile, health: origin.health() };
  }
  const result = importGeneratedHapaCardCatalog(store, catalog, { dryRun, actor: 'hapa-card-catalog-importer' });
  process.stdout.write(`${JSON.stringify({ ...result, db_path: dbPath, catalog_dir: catalog.root, overwind_origin: overwindOrigin }, null, 2)}\n`);
  if (!result.ok) process.exitCode = 1;
} finally {
  origin?.close();
  store.close();
}
