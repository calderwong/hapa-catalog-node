#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../src/server.mjs';

const require = createRequire(import.meta.url);
const root = process.cwd();
const electronMain = join(root, 'electron', 'main.cjs');
const electronExecutable = require('electron');
const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-electron-e2e-'));
const probePath = join(temp, 'desktop-probe.json');
const failureDir = join(temp, 'failure');
const token = 'desktop-e2e-token';
let output = '';

if (!existsSync(electronMain)) throw new Error(`Missing Electron main file: ${electronMain}`);
if (!existsSync(electronExecutable)) throw new Error(`Missing Electron executable: ${electronExecutable}`);

const handle = await startServer({
  root,
  port: 0,
  token,
  dataDir: join(temp, 'data'),
  artifactDir: join(temp, 'artifacts')
});
const cardImport = handle.core.importHapaCardCatalog({ dry_run: false, actor: 'desktop-smoke' });
assert.equal(cardImport.ok, true, 'Desktop smoke could not import the Hapa Card commerce catalog.');

try {
  const child = spawn(electronExecutable, [electronMain], {
    cwd: root,
    env: {
      ...process.env,
      HAPA_CATALOG_DESKTOP_SMOKE: '1',
      HAPA_CATALOG_DESKTOP_URL: handle.url,
      HAPA_CATALOG_DESKTOP_PROBE_FILE: probePath,
      // Isolate the Electron single-instance lock from any operator demo that is
      // already open; verification must never replace or depend on that process.
      HAPA_CATALOG_DESKTOP_USER_DATA: join(temp, 'electron-user-data'),
      ELECTRON_DISABLE_SECURITY_WARNINGS: '1'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', chunk => { output += chunk; });
  child.stderr.on('data', chunk => { output += chunk; });

  const exit = await waitForExit(child, 20_000);
  assert.equal(exit.signal, null, `Electron terminated by ${exit.signal}`);
  assert.equal(exit.code, 0, `Electron exited ${exit.code}: ${redact(output)}`);
  assert.equal(existsSync(probePath), true, 'Electron did not write a BrowserWindow probe.');
  const probe = JSON.parse(readFileSync(probePath, 'utf8'));
  assert.equal(probe.ok, true);
  assert.equal(probe.main_process, true);
  assert.equal(probe.browser_window, true);
  assert.equal(probe.rendered.readyState, 'complete');
  assert.equal(probe.rendered.title, '.hapaCatalog');
  assert.equal(probe.rendered.heading, '.hapaCatalog');
  assert.equal(probe.rendered.health, 'healthy');
  assert.equal(probe.rendered.location, handle.url);
  assert.equal(probe.rendered.critical_path.shell_count, 8);
  assert.equal(probe.rendered.critical_path.approval_status, 'approved');
  assert.ok(probe.rendered.critical_path.receipt_runs > 0);
  assert.equal(probe.rendered.critical_path.external_writes, 0);
  assert.ok(probe.rendered.critical_path.outcomes > 0);
  assert.ok(probe.rendered.critical_path.stories > 0);
  assert.equal(probe.rendered.critical_path.golden_steps, 10);
  assert.ok(probe.rendered.critical_path.board_done >= 392);
  assert.equal(probe.rendered.critical_path.story_visible, true);
  assert.equal(probe.rendered.critical_path.shared_state_verified, true);
  assert.equal(probe.rendered.card_commerce.products, 2021);
  assert.equal(probe.rendered.card_commerce.offers, 4042);
  assert.equal(probe.rendered.card_commerce.inventory, 7915);
  assert.equal(probe.rendered.card_commerce.session_recovered, true);
  assert.equal(probe.rendered.card_commerce.identity_thumbnails, 60);
  assert.ok(probe.rendered.card_commerce.identity_images > 0);
  assert.equal(probe.rendered.card_commerce.red_offers, 2);
  assert.equal(probe.rendered.card_commerce.roles, 4);
  assert.equal(probe.hapa_cards_verified, true);
  assert.ok(probe.rendered.hapa_cards.rack_count >= 3);
  assert.equal(probe.rendered.hapa_cards.identity_thumbnails, probe.rendered.hapa_cards.rack_count);
  assert.ok(probe.rendered.hapa_cards.identity_fallbacks >= 0);
  assert.ok(probe.rendered.hapa_cards.identity_fallbacks <= probe.rendered.hapa_cards.rack_count);
  assert.ok(probe.rendered.hapa_cards.explicit_media >= 0);
  assert.ok(probe.rendered.hapa_cards.explicit_media <= probe.rendered.hapa_cards.rack_count);
  assert.equal(probe.rendered.hapa_cards.identity_truthful, true);
  assert.equal(probe.rendered.hapa_cards.typed_sigils, probe.rendered.hapa_cards.rack_count);
  assert.equal(probe.rendered.hapa_cards.distinct_markers, probe.rendered.hapa_cards.rack_count);
  assert.equal(probe.rendered.hapa_cards.source_identity_visible, true);
  assert.equal(probe.rendered.hapa_cards.inspector_thumbnail, true);
  assert.equal(probe.rendered.hapa_cards.inspector_specialized, true);
  assert.ok(probe.rendered.hapa_cards.placement_thumbnails > 0);
  assert.equal(probe.rendered.hapa_cards.command_thumbnail, true);
  assert.equal(probe.rendered.hapa_cards.command_navigation, true);
  assert.equal(probe.rendered.hapa_cards.decorative_images, true);
  assert.ok(probe.rendered.storefront.product_cards >= 20);
  assert.ok(probe.rendered.storefront.offer_choices >= 2);
  assert.equal(probe.rendered.storefront.buyer_truth_visible, true);
  assert.equal(probe.rendered.storefront.media_visible, true);
  assert.equal(probe.rendered.storefront.external_writes, 0);

  console.log(JSON.stringify({
    ok: true,
    electron_executable: electronExecutable,
    electron_main: electronMain,
    exit_code: exit.code,
    main_process: probe.main_process,
    browser_window: probe.browser_window,
    rendered: probe.rendered
  }, null, 2));
} catch (error) {
  mkdirSync(failureDir, { recursive: true });
  writeFileSync(join(failureDir, 'electron-output.txt'), redact(output));
  if (existsSync(probePath)) writeFileSync(join(failureDir, 'desktop-probe.json'), redact(readFileSync(probePath, 'utf8')));
  writeFileSync(join(failureDir, 'error.txt'), redact(error?.stack || error?.message || String(error)));
  console.error(JSON.stringify({ ok: false, error_code: 'electron_e2e_failed', message: redact(error.message), artifacts: failureDir }, null, 2));
  process.exitCode = 1;
} finally {
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}

function waitForExit(child, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`Electron did not exit within ${timeoutMs}ms.`));
    }, timeoutMs);
    child.once('error', error => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });
}

function redact(value) {
  return String(value || '').split(token).join('[REDACTED]');
}
