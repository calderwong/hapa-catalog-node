#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const tmp = mkdtempSync(join(tmpdir(), 'business-vitals-'));
const out = join(root, 'docs/audits/assets/2026-07-11/business-vitals-board');
mkdirSync(out, { recursive: true });
const harness = await startServer({ root, dataDir: join(tmp, 'data'), artifactDir: join(tmp, 'artifacts'), token: 'business-vitals-smoke', port: 0 });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [];
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${harness.url}/web/business-vitals-board.html`, { waitUntil: 'networkidle' });

  const proof = await page.evaluate(() => window.__businessPulseProof);
  assert.deepEqual(proof, {
    contract_id: 'hapa.analytics-business-pulse.v1', vitals: 11, risks: 8, opportunities: 3,
    owners: 11, faces: 5, states: 8, period_aligned: true, operational_writes: 0, external_writes: 0
  });
  assert.equal(await page.locator('[data-vital]').count(), 11);
  assert.equal(await page.locator('[data-vital][data-signal="risk"]').count(), 8);
  assert.equal(await page.locator('[data-vital][data-signal="opportunity"]').count(), 3);
  assert.match(await page.locator('.context').textContent(), /Jun 01–30.*West.*CAD.*Upside.*Previous period.*Compare target/is);
  assert.match(await page.locator('.riskpair').textContent(), /Top risk.*Committed cash.*Top opportunity.*Agent outcome value/is);
  assert.match(await page.locator('.ownerstrip').textContent(), /9 fresh.*1 stale.*1 attention-live.*Service.*conclusion constrained/is);

  await page.locator('[data-vital="orders"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#dossierTitle').textContent(), /Units/i);
  assert.match(await page.locator('.dossier').textContent(), /Catalog Agent.*Fresh.*Executive.*Catalog.*Units/is);
  await page.getByRole('button', { name: 'Inspect cash' }).click();
  assert.match(await page.locator('#dossierTitle').textContent(), /Committed cash/i);
  await page.getByRole('button', { name: 'Inspect agent value' }).click();
  assert.match(await page.locator('#dossierTitle').textContent(), /Agent outcome value/i);
  assert.match(await page.locator('#evidenceRefs').textContent(), /metric:agent_outcome_value@1.*query:agent_outcome_value.*cell:agent_outcome_value:current/is);
  await page.getByRole('button', { name: 'Previous period' }).click();
  assert.match(await page.locator('#toast').textContent(), /11 vitals aligned/i);
  await page.getByRole('button', { name: 'Compare target' }).click();
  assert.match(await page.locator('#toast').textContent(), /every vital/i);
  await page.getByRole('button', { name: 'Refresh context' }).click();
  assert.match(await page.locator('#toast').textContent(), /11 synchronized.*0 coercions/i);
  await page.getByRole('button', { name: 'Drill evidence' }).click();
  assert.match(await page.locator('#toast').textContent(), /canonical evidence path.*stable cells/i);
  await page.getByRole('button', { name: 'Pin to decision brief' }).click();
  assert.match(await page.locator('#toast').textContent(), /proposal only/i);

  await page.getByRole('button', { name: 'States' }).click();
  assert.match(await page.locator('#stateDialog').textContent(), /Loading heartbeat.*Empty vital.*Partial service.*Stale service.*Offline last-known-good.*Query error.*Mixed truth.*Privacy-suppressed/is);
  await page.getByRole('button', { name: /Close/ }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'states');
  const seal = await page.locator('.seal code').textContent();
  for (const face of ['Narrative', 'Table', 'JSON', 'Explain', 'Visual']) {
    await page.getByRole('tab', { name: face, exact: true }).click();
    assert.equal(await page.locator('.seal code').textContent(), seal);
  }
  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /Vital.*Value.*Signal.*Freshness.*Owner.*Net sales.*Orders.*Service/is);
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /"vitals":11.*"risks":8.*"opportunities":3.*"writes":0/is);
  const aria = await page.locator('body').ariaSnapshot();
  assert.match(aria, /Business Vitals Board.*Executive vital KPI band.*Top risk.*Resident vital dossier.*Owner.*freshness strip.*Business Pulse seal/is);

  await page.screenshot({ path: join(out, 'business-vitals-desktop.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.setViewportSize({ width: 720, height: 1000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(out, 'business-vitals-mobile.png'), fullPage: true });
  assert.match(readFileSync(join(root, 'docs/business-vitals-board.html'), 'utf8'), /Business Vitals Board.*EXECUTIVE VITAL KPI BAND.*TOP RISK.*RESIDENT VITAL DOSSIER.*OWNER \+ FRESHNESS STRIP.*BUSINESS PULSE SEAL/is);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, checks: 30, screenshot_dir: out, vitals: 11, risks: 8, opportunities: 3, operational_writes: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  harness.server.closeAllConnections?.();
  harness.server.close();
  harness.core.close();
}
