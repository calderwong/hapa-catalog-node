import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { startServer } from '../src/server.mjs';

test('core, API, CLI discovery, web/Electron route, and static showcase share query v2', async () => {
  const root = mkdtempSync(join(tmpdir(), 'hcat-query-parity-'));
  const handle = await startServer({ root: process.env.HAPA_CATALOG_TEST_ROOT || process.cwd(), dataDir: join(root, 'data'), artifactDir: join(root, 'artifacts'), token: 'query-parity', port: 0 });
  try {
    assert.equal(handle.core.importHapaCardCatalog({ actor: 'query-parity' }).ok, true);
    const options = { source: 'hapa_avatar_builder', commerce_state: 'in_stock', view: 'list' };
    const core = handle.core.hapaCardMultiverseQuery(options);
    const api = await fetch(`${handle.url}/v2/card-query?source=hapa_avatar_builder&commerce_state=in_stock&view=list`, { headers: { Authorization: 'Bearer query-parity' } }).then(response => response.json());
    assert.equal(api.contract, 'hapa.card-multiverse-query.v2');
    assert.equal(api.total, core.total);
    assert.equal(api.canonical_href, core.canonical_href);
    assert.deepEqual(api.facets.source, core.facets.source);
    const contract = await fetch(`${handle.url}/v2/card-query/contract`, { headers: { Authorization: 'Bearer query-parity' } }).then(response => response.json());
    assert.equal(contract.axes.length, 12);
    const staticPage = await fetch(`${handle.url}/web/multiverse-command.html`).then(response => response.text());
    assert.match(staticPage, /Multiverse Command Ribbon/);
    assert.match(readFileSync('electron/main.cjs', 'utf8'), /startServer/);
    const help = spawnSync(process.execPath, ['bin/hapa-catalog.mjs', 'help'], { cwd: process.cwd(), encoding: 'utf8', env: { ...process.env, HAPA_CATALOG_STATE_ROOT: join(root, 'cli-state') } });
    assert.equal(help.status, 0);
    assert.match(help.stdout, /card-catalog query-v2/);
    assert.equal(core.external_writes, 0);
  } finally {
    handle.server.closeAllConnections?.();
    handle.server.close();
    handle.core.close();
  }
});
