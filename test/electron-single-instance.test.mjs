import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../electron/main.cjs', import.meta.url), 'utf8');

test('desktop launches replace the prior catalog instance through Electron lock ownership', () => {
  assert.match(source, /app\.setName\('\.hapaCatalog'\)/);
  assert.match(source, /app\.setPath\('userData'.*'\.hapaCatalog'/);
  assert.match(source, /HAPA_CATALOG_DESKTOP_USER_DATA/);
  assert.match(source, /requestSingleInstanceLock\(\{ intent: 'replace-catalog-instance' \}\)/);
  assert.match(source, /app\.on\('second-instance'/);
  assert.match(source, /additionalData\?\.intent === 'replace-catalog-instance'/);
  assert.match(source, /app\.relaunch\(\{ args: process\.argv\.slice\(1\) \}\)/);
  assert.match(source, /replacementScheduled = true/);
  assert.match(source, /if \(hasSingleInstanceLock\) \{\s*app\.whenReady\(\)/);
});

test('desktop owns a fresh backend and capability-checks any explicit service', () => {
  assert.match(source, /serverHandle = await startServer\(\{ port: 0 \}\)/);
  assert.doesNotMatch(source, /process\.env\.HAPA_CATALOG_PORT \|\| DEFAULT_PORT/);
  assert.match(source, /findCompatibleCatalogService\(explicitServiceUrl\)/);
  assert.match(source, /'\/v1\/operator-shells\/contract'/);
  assert.match(source, /'\/v1\/card-catalog\/status'/);
  assert.match(source, /responses\.every\(response => response\.ok\)/);
});
