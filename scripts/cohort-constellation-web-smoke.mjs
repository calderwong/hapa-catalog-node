#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd(), tmp = mkdtempSync(join(tmpdir(), 'cohort-'));
const out = join(root, 'docs/audits/assets/2026-07-11/cohort-constellation');
mkdirSync(out, { recursive: true });
const harness = await startServer({ root, dataDir: join(tmp, 'data'), artifactDir: join(tmp, 'artifacts'), token: 'cohort-smoke', port: 0 });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } }), errors = [];
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${harness.url}/web/cohort-constellation.html`, { waitUntil: 'networkidle' });
  assert.deepEqual(await page.evaluate(() => window.__cohortProof), { contract_id: 'hapa.analytics-customer-cohort.v1', eligible: 1240, visible_cohorts: 3, suppressed: 2, minimum: 25, sensitive_denied: true, faces: 5, states: 8, operational_writes: 0, external_writes: 0 });
  const body = await page.locator('body').textContent();
  assert.match(body, /1,240.*762.*478.*1.8×.*\$148.*\$174k.*\$12.4k.*82 returns/is);
  assert.doesNotMatch(body, /raw-person|secret-cell|person@example\.com/i);
  assert.equal(await page.locator('[data-cohort]').count(), 18);
  assert.equal(await page.locator('.grid .locked').count(), 14);
  assert.match(await page.locator('.suppression').textContent(), /Small West.*12.*minimum 25.*Sensitive dimension.*denied.*No protected values.*cells.*identifiers.*tooltips.*exports.*placeholders/is);

  await page.locator('[data-cohort="jan"][data-age="1"]').focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('#cohortTitle').textContent(), /January.*M2/i);
  assert.match(await page.locator('.dossier').textContent(), /48%.*224 eligible.*cust_a19f.*cust_b72e.*cell:jan:retention:2/is);
  await page.locator('[data-cohort="mar"][data-age="5"]').click();
  assert.match(await page.locator('#cohortTitle').textContent(), /March.*M5/i);
  assert.match(await page.locator('#migrationLabel').textContent(), /March cohort/i);
  assert.match(await page.locator('.dossier').textContent(), /38%.*\$33.8k.*−\$1.9k.*\$31.9k/is);
  for (const mode of ['Value', 'Refund', 'Retention']) { await page.getByRole('tab', { name: mode, exact: true }).click(); assert.match(await page.locator('#toast').textContent(), new RegExp(`${mode} mode.*eligible populations unchanged`, 'i')); }
  await page.getByRole('button', { name: /CHAMPIONS/ }).click();
  assert.match(await page.locator('#segment').textContent(), /Champions.*214.*eligible cohort/is);
  await page.getByRole('button', { name: /Basis:/ }).click();
  assert.match(await page.getByRole('button', { name: /Basis:/ }).textContent(), /first category/i);
  await page.getByRole('button', { name: /Age:/ }).click();
  assert.match(await page.getByRole('button', { name: /Age:/ }).textContent(), /12 months/i);
  await page.getByRole('button', { name: 'Compare prior' }).click();
  assert.match(await page.locator('#toast').textContent(), /Previous-period comparison aligned/i);
  await page.getByRole('button', { name: 'Inspect eligible detail' }).click();
  assert.match(await page.locator('#toast').textContent(), /Only policy-eligible pseudonymous detail/i);
  await page.getByRole('button', { name: 'Propose retention action' }).click();
  assert.match(await page.locator('#toast').textContent(), /execution authority none/i);
  await page.getByRole('button', { name: 'States' }).click();
  assert.match(await page.locator('#stateDialog').textContent(), /Loading topology.*Empty eligible population.*Partial refunds.*Stale returns.*Offline last-known-good.*Query error.*Mixed contribution truth.*Privacy-suppressed cohort/is);
  await page.getByRole('button', { name: /Close/ }).click(); assert.equal(await page.evaluate(() => document.activeElement?.id), 'states');
  const seal = await page.locator('footer code').textContent();
  for (const face of ['Narrative', 'Table', 'JSON', 'Explain', 'Visual']) { await page.getByRole('tab', { name: face, exact: true }).click(); assert.equal(await page.locator('footer code').textContent(), seal); }
  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /Cohort.*Eligible.*M1.*M5.*Privacy.*Small West.*Locked.*Suppressed/is);
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /"eligible":1240.*"visible_cohorts":3.*"suppressed":2.*"minimum":25.*"writes":0/is);
  assert.doesNotMatch(await page.locator('#twin').textContent(), /raw-person|secret-cell/i);
  const aria = await page.locator('body').ariaSnapshot();
  assert.match(aria, /Cohort Constellation.*Context.*privacy gate.*Customer.*Retention Constellation.*Cohort retention.*RFM matrix.*Category migration.*Pseudonymous cohort dossier.*Privacy ledger.*Cohort privacy seal/is);
  assert.doesNotMatch(aria, /raw-person|secret-cell/i);
  await page.screenshot({ path: join(out, 'cohort-constellation-desktop.png'), fullPage: true });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.setViewportSize({ width: 720, height: 1000 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; }); await page.setViewportSize({ width: 390, height: 844 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(out, 'cohort-constellation-mobile.png'), fullPage: true });
  assert.match(readFileSync(join(root, 'docs/cohort-constellation.html'), 'utf8'), /Cohort Constellation.*CONTEXT \+ PRIVACY GATE.*RETENTION CONSTELLATION.*RFM MATRIX.*CATEGORY MIGRATION.*PSEUDONYMOUS COHORT DOSSIER.*PRIVACY LEDGER/is);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ok: true, checks: 32, visible_cohorts: 3, suppressed: 2, screenshot_dir: out, operational_writes: 0, external_writes: 0 }, null, 2));
} finally { await browser.close(); harness.server.closeAllConnections?.(); harness.server.close(); harness.core.close(); }
