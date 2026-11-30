#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'assortment-forge-'));
const output = join(root, 'docs/audits/assets/2026-07-12/assortment-forge');
mkdirSync(output, { recursive: true });
const handle = await startServer({ root, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), token: 'assortment-smoke', port: 0 });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${handle.url}/web/assortment-forge.html`, { waitUntil: 'networkidle' });
  assert.deepEqual(await page.evaluate(() => window.__assortmentProof), {
    contract_id: 'hapa.analytics-pricing-assortment-sourcing.v1', skus: 2, scenarios: 3,
    executable: 1, rights_blocks: 1, source_gaps: 1, faces: 5, states: 8,
    execution_authority: 'none', operational_writes: 0, external_writes: 0,
  });
  assert.match(await page.locator('body').textContent(), /PRICE RISK.*RIGHTS BLOCK.*SOURCE GAP.*ASSORTMENT GAPS.*CANNIBALIZATION.*REVERSIBLE.*ASSORTMENT QUADRANT.*PRICE HISTORY \+ LADDER.*SOURCE \/ MAP \/ RIGHTS GATES.*REVERSIBLE SCENARIO CHANNEL.*RECOMMENDATION DOSSIER/is);

  await page.locator('.skuRail [data-sku="sku:avatar"]').click();
  assert.match(await page.locator('.dossier').textContent(), /Avatar Builder Card.*\$90 \/ \$105.*\$95.*None eligible.*0.*Unavailable.*Growth.*STOP.*rights review/is);
  assert.match(await page.locator('.history svg').getAttribute('aria-label'), /Avatar price history rose from 86 to 90.*MAP 95.*100 and 110/i);
  assert.match(await page.locator('.gates').textContent(), /0 eligible.*landed unavailable.*out of stock.*100 units.*\$60 landed.*rights review.*\$95 minimum.*REVIEW/is);
  assert.match(await page.locator('.ghost').textContent(), /Avatar Builder · \$90.*margin unavailable.*0 eligible.*Avatar · \$105.*42.9%.*STOP.*rights gate \+ source blocked/is);
  assert.match(await page.locator('#cells').textContent(), /cell:sku:avatar:price.*cell:sku:avatar:margin.*cell:sku:avatar:rights.*cell:scenario:avatar-source.*cell:rec:avatar/is);
  await page.getByRole('button', { name: 'Stage recommendation' }).click();
  assert.match(await page.locator('#toast').textContent(), /Scenario blocked.*no recommendation staged/i);

  await page.locator('[data-scenario="scenario:blade-up"]').click();
  assert.match(await page.locator('.dossier').textContent(), /PASS.*NeonBlade Card.*\$120 \/ \$120.*Protocol Direct.*100.*\$77.*35.8%.*Core.*\$125.*PASS/is);
  assert.match(await page.locator('.gates').textContent(), /100 units.*\$77 landed.*rights allowed.*50 units.*rights review.*\$100 minimum.*ALLOWED/is);
  assert.match(await page.locator('.ghost').textContent(), /NeonBlade · \$120.*35.8% margin.*100 available.*NeonBlade · \$125.*38.4% margin.*demand −4%.*PASS/is);
  await page.getByRole('button', { name: 'Stage recommendation' }).click();
  assert.match(await page.locator('#toast').textContent(), /staged locally.*execution authority none/i);
  await page.locator('[data-scenario="scenario:blade-below-map"]').click();
  assert.match(await page.locator('#cells').textContent(), /cell:scenario:blade-below-map/);
  assert.match(await page.locator('.ghost').textContent(), /NeonBlade · \$90.*14.4%.*STOP.*below MAP \$100/is);
  await page.getByRole('button', { name: 'Stage without execution' }).click();
  assert.match(await page.locator('#toast').textContent(), /blocked.*no recommendation staged/i);

  await page.locator('.skuRail [data-sku="sku:blade"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#title').textContent(), 'Avatar Builder Card');
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.sku), 'sku:avatar');
  await page.getByRole('button', { name: 'Compare sources' }).click();
  assert.match(await page.locator('#toast').textContent(), /landed cost.*availability.*lead time.*rights.*freshness/i);
  await page.getByRole('button', { name: 'Filters: all' }).click();
  assert.equal(await page.getByRole('button', { name: 'Filters: rights allowed' }).count(), 1);
  await page.getByRole('button', { name: 'Inspect market + rights' }).click();
  assert.match(await page.locator('#toast').textContent(), /market.*MAP.*rights.*source.*freshness receipts/i);
  await page.getByRole('button', { name: 'Preview source consequences' }).click();
  assert.match(await page.locator('#toast').textContent(), /inventory and rights remain unmutated/i);
  await page.getByRole('button', { name: 'Reset scenario' }).click();
  assert.equal(await page.locator('#title').textContent(), 'NeonBlade Card');

  await page.getByRole('button', { name: 'States' }).click();
  assert.match(await page.locator('#stateDialog').textContent(), /Loading assortment.*Empty eligible scope.*Partial market signals.*Stale rights evidence.*Offline last-known-good.*Pricing error.*Mixed truth.*Privacy-suppressed source/is);
  await page.getByRole('button', { name: 'Close states' }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'states');
  const seal = await page.locator('footer code').textContent();
  for (const face of ['Narrative', 'Table', 'JSON', 'Explain', 'Visual']) {
    await page.getByRole('tab', { name: face, exact: true }).click();
    assert.equal(await page.locator('footer code').textContent(), seal);
  }
  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /SKU.*Price.*Market.*MAP.*Source.*Available.*Margin.*Rights.*Lifecycle.*NeonBlade.*Avatar/is);
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /"skus":2.*"rights_blocks":1.*"source_gaps":1.*"scenarios":3.*"executable_scenarios":1.*"execution_authority":"none".*"writes":0/is);
  const aria = await page.locator('body').ariaSnapshot();
  assert.match(aria, /Assortment Forge.*Assortment SKU cards.*Assortment price parity and landed margin quadrant.*Resident pricing and assortment recommendation dossier.*Assortment representations/is);

  await page.screenshot({ path: join(output, 'assortment-forge-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 720, height: 1000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(output, 'assortment-forge-mobile.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(output, 'assortment-forge-high-contrast.png'), fullPage: true });
  assert.match(readFileSync(join(root, 'docs/assortment-forge.html'), 'utf8'), /Assortment Forge.*MARKET CONTEXT.*ASSORTMENT QUADRANT.*PRICE HISTORY \+ LADDER.*SOURCE \/ MAP \/ RIGHTS GATES.*REVERSIBLE SCENARIO CHANNEL.*RECOMMENDATION DOSSIER.*ASSORTMENT GOVERNANCE SEAL/is);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, checks: 34, skus: 2, scenarios: 3, executable: 1, screenshot_dir: output, operational_writes: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
