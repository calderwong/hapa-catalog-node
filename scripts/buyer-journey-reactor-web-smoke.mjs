#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const tmp = mkdtempSync(join(tmpdir(), 'buyer-journey-'));
const out = join(root, 'docs/audits/assets/2026-07-11/buyer-journey-reactor');
mkdirSync(out, { recursive: true });
const harness = await startServer({ root, dataDir: join(tmp, 'data'), artifactDir: join(tmp, 'artifacts'), token: 'journey-smoke', port: 0 });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [];
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${harness.url}/web/buyer-journey-reactor.html`, { waitUntil: 'networkidle' });
  assert.deepEqual(await page.evaluate(() => window.__buyerJourneyProof), { contract_id: 'hapa.analytics-buyer-journey.v1', stages: 10, drills: 7, faces: 5, states: 8, privacy_minimum: 25, operational_writes: 0, external_writes: 0 });
  assert.equal(await page.locator('[data-stage]').count(), 10);
  assert.match(await page.locator('.readouts').textContent(), /10,000.*2,500.*25.0%.*7,540.*\$942.5k.*2,460/is);
  assert.match(await page.locator('.segments').textContent(), /Device.*Mobile.*Channel.*Organic.*Cohort.*suppressed.*minimum 25/is);
  assert.match(await page.locator('.friction').textContent(), /Checkout source stale.*conclusion constrained.*Payment retry.*entitlement delay/is);

  await page.locator('[data-stage="product_view"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#title').textContent(), /Media engagement/i);
  assert.match(await page.locator('.dossier').textContent(), /6,100.*5,000.*1,100.*\$137.5k.*media_engagement/is);
  await page.locator('[data-stage="checkout"]').click();
  assert.equal(await page.locator('#truth').textContent(), 'STALE');
  assert.match(await page.locator('#owner').textContent(), /checkout Agent.*stale 15m/i);
  await page.locator('[data-stage="entitlement"]').click();
  assert.equal(await page.locator('#truth').textContent(), 'MIXED');
  assert.match(await page.locator('#refs').textContent(), /cell:entitlement:entered.*cell:entitlement:advanced/is);
  await page.getByRole('button', { name: 'Event grain' }).click();
  assert.equal(await page.getByRole('button', { name: 'Item grain' }).count(), 1);
  await page.getByRole('button', { name: 'Device: all' }).click();
  assert.match(await page.locator('#toast').textContent(), /Device, channel, collection, product, offer, and cohort/i);
  await page.getByRole('button', { name: 'Inspect population' }).click();
  assert.match(await page.locator('#toast').textContent(), /Entered, advanced, abandoned, and excluded/i);
  await page.getByRole('button', { name: 'Propose recovery' }).click();
  assert.match(await page.locator('#toast').textContent(), /execution authority none/i);

  await page.getByRole('button', { name: 'States' }).click();
  assert.match(await page.locator('#stateDialog').textContent(), /Loading topology.*Empty scope.*Partial media.*Stale checkout.*Offline last-known-good.*Query error.*Mixed entitlement truth.*Privacy-suppressed cohort/is);
  await page.getByRole('button', { name: /Close/ }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'states');
  const seal = await page.locator('footer code').textContent();
  for (const face of ['Narrative', 'Table', 'JSON', 'Explain', 'Visual']) {
    await page.getByRole('tab', { name: face, exact: true }).click();
    assert.equal(await page.locator('footer code').textContent(), seal);
  }
  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /Stage.*Entered.*Advanced.*Truth.*Impression.*Checkout.*Entitlement/is);
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /"stages":10.*"grain":"event".*"conversion":0.25.*"drills":7.*"writes":0/is);
  const aria = await page.locator('body').ariaSnapshot();
  assert.match(aria, /Buyer Journey Reactor.*Context.*grain spine.*Buyer journey funnel.*Friction radar.*Resident stage dossier.*Buyer Journey seal/is);

  await page.screenshot({ path: join(out, 'buyer-journey-desktop.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.setViewportSize({ width: 720, height: 1000 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(out, 'buyer-journey-mobile.png'), fullPage: true });
  assert.match(readFileSync(join(root, 'docs/buyer-journey-reactor.html'), 'utf8'), /Buyer Journey Reactor.*CONTEXT \+ GRAIN SPINE.*BUYER JOURNEY FUNNEL.*FRICTION RADAR.*RESIDENT STAGE DOSSIER.*BUYER JOURNEY SEAL/is);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, checks: 29, stages: 10, drills: 7, screenshot_dir: out, operational_writes: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  harness.server.closeAllConnections?.();
  harness.server.close();
  harness.core.close();
}
