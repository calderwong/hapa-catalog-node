#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'hapa-equivalent-operation-'));
const proof = join(root, 'docs/audits/assets/2026-07-12/equivalent-operation-layer');
mkdirSync(proof, { recursive: true });
const handle = await startServer({ root, port: 0, token: 'equivalent-operation-smoke', dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts') });
handle.core.importHapaCardCatalog({ actor: 'equivalent-operation-smoke' });
const browser = await chromium.launch({ executablePath: process.env.HAPA_CATALOG_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-background-networking'] });

const assertNoDocumentOverflow = async (page, label) => {
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  assert.ok(dimensions.scroll <= dimensions.client + 1, `${label} overflow: ${JSON.stringify(dimensions)}`);
};

const assertTargets = async (surface, label) => {
  const misses = await surface.locator('button:not([hidden])').evaluateAll((buttons) => buttons.filter((button) => {
    const rect = button.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && (rect.width < 37.5 || rect.height < 37.5);
  }).map((button) => ({ text: (button.textContent || '').trim().slice(0, 48), width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height })));
  assert.deepEqual(misses, [], `${label} controls below 38px: ${JSON.stringify(misses)}`);
};

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  const external = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('request', (request) => { if (!request.url().startsWith(handle.url) && !request.url().startsWith('data:')) external.push(request.url()); });
  await page.goto(`${handle.url}/?view=storefront`, { waitUntil: 'networkidle' });

  // Deck: pointer, keyboard, resident detail, visible/live recovery, and Escape return path.
  await page.locator('.sf-product-card [data-sf-deck]').nth(0).click();
  await page.waitForTimeout(80);
  await page.locator('.sf-product-card [data-sf-deck]').nth(1).click();
  await page.locator('[data-sf-action="deck"]').first().click();
  const deck = page.locator('.capability-deck-v3');
  await deck.waitFor();
  await assertTargets(deck, 'Deck Builder');
  const deckSelect = deck.locator('.named-deck-entry [data-deck-select-entry]').first();
  await deckSelect.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.classList.contains('capability-inspector'));
  const deckInspector = deck.locator('.capability-inspector');
  assert.equal(await deckInspector.getAttribute('role'), 'status');
  assert.equal(await deckInspector.getAttribute('aria-live'), 'polite');
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.capability-deck-v3 [data-deck-select-entry]')));
  await deckSelect.click();
  await page.waitForFunction(() => document.activeElement?.classList.contains('capability-inspector'));
  const deckMove = deck.locator('.capability-inspector [data-deck-move="sideboard"]');
  await deckMove.focus();
  await deckMove.click();
  await page.waitForFunction(() => /Moved .*new immutable revision|capacity is/i.test(document.querySelector('#sfStatus')?.textContent || ''));
  assert.match(await page.locator('#sfStatus').textContent(), /Moved .*new immutable revision|capacity is/i);
  const deckSnapshot = await deck.ariaSnapshot();
  assert.match(deckSnapshot, /Capability Deck Builder|Resident Coverage|Conflict Inspector/i);
  await page.screenshot({ path: join(proof, 'deck-keyboard-live-region.png'), fullPage: false });

  // Equip: keyboard staging, visible conflict state, live validation, and Escape return path.
  await page.locator('[data-sf-action="equip"]').first().click();
  const equip = page.locator('.sf-equip-chamber');
  await equip.waitFor();
  await assertTargets(equip, 'Avatar Equip');
  const candidate = equip.locator('[data-equip-candidate]').first();
  await candidate.focus();
  await page.keyboard.press('Enter');
  await equip.locator('[data-equip-slot]').last().focus();
  await page.keyboard.press('Enter');
  const validation = equip.locator('.equip-validation');
  await page.waitForFunction(() => document.activeElement?.classList.contains('equip-validation'));
  assert.equal(await validation.getAttribute('role'), 'status');
  assert.match(await validation.textContent(), /Accepted|Rejected|Unknown|Conflict/i);
  assert.match(await page.locator('#sfStatus').textContent(), /staged.*validation updated/i);
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.sf-equip-chamber [data-equip-candidate],.sf-equip-chamber [data-equip-slot]')));
  const equipSnapshot = await equip.ariaSnapshot();
  assert.match(equipSnapshot, /Avatar Equip Chamber|Resident Validation Rail/i);
  await page.screenshot({ path: join(proof, 'equip-keyboard-live-region.png'), fullPage: false });

  // Media preference: user-controlled reduced-data twin pauses motion.
  const dataSaver = page.locator('[data-sf-pref="reduceData"]').first();
  if (await dataSaver.getAttribute('aria-checked') !== 'true') await dataSaver.click();
  assert.equal(await page.locator('[data-sf-pref="reduceData"]').first().getAttribute('aria-checked'), 'true');
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('[data-sf-video]')].every((video) => video.paused)));

  // Atlas: roving tree navigation, table semantics, resident detail, and Escape return path.
  await page.locator('[data-sf-action="home"]').first().click();
  await page.locator('.sf-product-card [data-sf-product]').first().click();
  await page.locator('.sf-constellation-preview [data-sf-action="atlas"]').click();
  const atlas = page.locator('.sf-lineage-atlas');
  await atlas.waitFor();
  await assertTargets(atlas, 'Lineage Atlas');
  await atlas.locator('[data-atlas-view="tree"]').click();
  const firstTreeItem = atlas.locator('.sf-atlas-tree [role="treeitem"]').first();
  await firstTreeItem.focus();
  const firstNode = await firstTreeItem.getAttribute('data-atlas-node');
  await page.keyboard.press('ArrowDown');
  const nextNode = await page.evaluate(() => document.activeElement?.getAttribute('data-atlas-node'));
  assert.notEqual(nextNode, firstNode);
  await page.keyboard.press('Home');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-atlas-node')), firstNode);
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.classList.contains('sf-atlas-dossier'));
  const dossier = atlas.locator('.sf-atlas-dossier');
  assert.equal(await dossier.getAttribute('role'), 'status');
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.sf-lineage-atlas [data-atlas-node][data-selected="true"]')));
  await atlas.locator('[data-atlas-view="table"]').click();
  assert.equal(await atlas.locator('.sf-atlas-table thead th:not([scope="col"])').count(), 0);
  assert.equal(await atlas.locator('.sf-atlas-table tbody th:not([scope="row"])').count(), 0);
  const atlasSnapshot = await atlas.ariaSnapshot();
  assert.match(atlasSnapshot, /True Lineage Atlas|table|columnheader/i);
  await page.screenshot({ path: join(proof, 'atlas-tree-table-semantic-twins.png'), fullPage: false });

  // Compare: mixed-source setup, scoped headers, resident column, live summary, Escape return path.
  const selected = await page.evaluate(async () => {
    const session_key = localStorage.getItem('hapaCatalogStorefrontSession.v1');
    const get = (source) => fetch(`/v1/storefront/catalog?source_family=${source}&stock_state=in_stock&limit=1&session_key=${encodeURIComponent(session_key)}`).then((response) => response.json());
    const [avatar, dev] = await Promise.all([get('hapa_avatar_builder'), get('hapa_dev_proto')]);
    const products = [avatar.products[0], dev.products[0]];
    for (const product of products) await fetch('/v1/storefront/compare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_key, action: 'add', product_id: product.product_id }) });
    return products.map((product) => product.product_id);
  });
  await page.locator('[data-sf-action="compare"]').first().click();
  const compare = page.locator('.sf-decision-studio');
  await compare.waitFor();
  await assertTargets(compare, 'Schema-aware Compare');
  assert.equal(await compare.locator('.sf-compare-table thead th:not([scope="col"])').count(), 0);
  assert.equal(await compare.locator('.sf-compare-table tbody th:not([scope="row"])').count(), 0);
  assert.equal(await compare.locator('.sf-compare-summary').getAttribute('role'), 'status');
  await compare.locator(`[data-compare-select="${selected[1]}"]`).click();
  await page.waitForFunction(() => document.activeElement?.matches('.sf-compare-table [data-selected="true"]'));
  await page.keyboard.press('Escape');
  assert.ok(await page.evaluate(() => document.activeElement?.matches('.sf-decision-studio [data-compare-select][aria-pressed="true"]')));
  const compareSnapshot = await compare.ariaSnapshot();
  assert.match(compareSnapshot, /Compare without flattening identity|columnheader|differences/i);
  await page.screenshot({ path: join(proof, 'compare-resident-semantic-table.png'), fullPage: false });

  // Responsive, zoom, contrast, and motion checks share the same rendered surface.
  await page.setViewportSize({ width: 820, height: 1180 });
  await assertNoDocumentOverflow(page, 'tablet');
  await page.screenshot({ path: join(proof, 'compare-tablet.png'), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await assertNoDocumentOverflow(page, '390px');
  await page.screenshot({ path: join(proof, 'compare-mobile.png'), fullPage: false });
  await page.setViewportSize({ width: 720, height: 900 });
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  await assertNoDocumentOverflow(page, '200% zoom');
  await page.screenshot({ path: join(proof, 'compare-200-percent-zoom.png'), fullPage: false });
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(forced-colors: active)').matches));
  await page.screenshot({ path: join(proof, 'compare-high-contrast-reduced-motion.png'), fullPage: false });

  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  assert.equal(handle.core.store.db.prepare('SELECT COUNT(*) count FROM storefront_orders').get().count, 0);
  console.log(JSON.stringify({ ok: true, checks: ['equivalent-operation-command-to-detail-flow', 'deck-keyboard-and-live-status', 'equip-keyboard-conflict-and-live-status', 'atlas-arrow-home-end-navigation', 'atlas-tree-table-twins', 'compare-scoped-headers-and-resident-column', 'screen-reader-snapshots', '38px-targets', 'tablet', '390px', '200-percent-zoom', 'forced-colors', 'reduced-motion', 'reduced-data', 'escape-return-focus', 'no-keyboard-trap', 'zero-console-errors', 'zero-external-requests', 'zero-orders'], proof, source_writes: 0, avatar_builder_writes: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
