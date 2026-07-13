#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'hapa-discovery-radar-'));
const proof = join(root, 'docs/audits/assets/2026-07-12/discovery-radar');
mkdirSync(proof, { recursive: true });
const handle = await startServer({ root, port: 0, token: 'discovery-radar-smoke', dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts') });
const browser = await chromium.launch({ executablePath: process.env.HAPA_CATALOG_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-background-networking'] });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  const external = [];
  page.setDefaultTimeout(20000);
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('request', (request) => !request.url().startsWith(handle.url) && !request.url().startsWith('data:') && external.push(request.url()));
  await page.goto(`${handle.url}/web/discovery-radar.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('.query').first().waitFor();

  const model = await page.evaluate(() => window.__discoveryRadarProof);
  assert.equal(model.contract_id, 'hapa.analytics.search-discovery.v1');
  assert.deepEqual(model.kpis, { queries: 5, unique_queries: 5, zero_results: 2, zero_result_rate: .4, reformulations: 2, suggestion_ctr: .5, result_ctr: .4, conversion_rate: .2, filter_uses: 1, unmet_demand: 4 });
  assert.deepEqual(model.effects, { catalog_mutations: 0, taxonomy_mutations: 0, merchandising_mutations: 0, external_writes: 0 });
  assert.match(await page.locator('#coverage').textContent(), /16 events.*3 sessions.*fixture_reference/i);
  assert.ok(await page.locator('.cluster[data-state="dark_zone"]').count() > 0);
  assert.equal(await page.locator('.query').count(), 4);
  assert.match(await page.locator('#path').textContent(), /query.*zero_result.*reformulation/is);

  const first = page.locator('.query').first();
  await first.focus();
  const firstId = await first.getAttribute('data-query');
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction((old) => document.activeElement?.getAttribute('data-query') !== old, firstId);
  await page.locator('.query').filter({ hasText: 'scene cast healer' }).click();
  await page.waitForFunction(() => document.activeElement?.id === 'dossier');
  const healer = await page.locator('#dossier').textContent();
  assert.match(healer, /scene cast healer.*healer item.*scene_role:healer.*no affected product observed.*fixture_reference.*fresh/is);
  assert.match(await page.locator('#pathTitle').textContent(), /scene cast healer.*healer item/i);
  assert.match(await page.locator('#path').textContent(), /query.*zero_result.*reformulation.*query.*suggestion/is);

  await page.locator('.proposal').click();
  await page.waitForFunction(() => window.__discoveryRadarProposal?.state === 'draft');
  const proposal = await page.evaluate(() => window.__discoveryRadarProposal);
  assert.equal(proposal.execution_authority, 'none');
  assert.equal(proposal.proposal_type, 'taxonomy_mapping_review');
  assert.deepEqual(proposal.taxonomy_gaps, ['scene_role:healer']);
  assert.deepEqual(proposal.effects, { catalog_mutations: 0, taxonomy_mutations: 0, merchandising_mutations: 0, external_writes: 0 });
  assert.match(await page.locator('#toast').textContent(), /mutations 0/i);

  await page.locator('.query').filter({ hasText: 'tactical avatar' }).count().then((count) => assert.equal(count, 0));
  await page.locator('.cluster').filter({ hasText: 'avatar' }).click();
  assert.match(await page.locator('#dossier').textContent(), /tactical avatar.*source:avatar_builder.*hapa-card:avatar:aurelia/i);
  await page.getByRole('button', { name: 'Inspect path evidence' }).click();
  assert.equal(await page.getByRole('tab', { name: 'Explain' }).getAttribute('aria-selected'), 'true');
  assert.match(await page.locator('#twin').textContent(), /shared normalized terms.*conversion events divided by submitted queries.*draft only.*mutations 0/is);

  const seal = await page.locator('footer code').textContent();
  for (const face of ['Visual', 'Narrative', 'Table', 'JSON', 'Explain']) {
    await page.getByRole('tab', { name: face, exact: true }).click();
    assert.equal(await page.getByRole('tab', { name: face, exact: true }).getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('footer code').textContent(), seal);
  }
  await page.getByRole('tab', { name: 'Table', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /Query.*State.*Zero.*Reforms.*CTR.*Conversion.*Gaps.*scene cast healer.*tactical familiar/is);
  await page.getByRole('tab', { name: 'JSON', exact: true }).click();
  assert.match(await page.locator('#twin').textContent(), /"query": "scene cast healer".*"taxonomy_gaps".*"scene_role:healer"/is);

  await page.getByRole('button', { name: 'States' }).click();
  assert.match(await page.locator('#stateDialog').textContent(), /Loading.*Empty.*Partial.*Stale.*Offline.*Error.*Mixed truth.*Privacy/is);
  await page.getByRole('button', { name: 'Close states' }).click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'states');
  const aria = await page.locator('body').ariaSnapshot();
  assert.match(aria, /Discovery Radar.*Demand skyline.*Selected query evidence path.*Unmet-demand matrix.*Resident query and taxonomy dossier.*Discovery governance seal.*representations/is);

  await page.getByRole('tab', { name: 'Visual', exact: true }).click();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: join(proof, 'discovery-radar-desktop.png'), fullPage: true });
  for (const [width, name] of [[820, 'tablet'], [390, 'mobile']]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    await page.screenshot({ path: join(proof, `discovery-radar-${name}.png`), fullPage: name === 'mobile' });
  }
  await page.setViewportSize({ width: 720, height: 900 });
  await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
  await page.screenshot({ path: join(proof, 'discovery-radar-200-percent.png'), fullPage: false });
  await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  assert.ok(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(forced-colors: active)').matches));
  await page.screenshot({ path: join(proof, 'discovery-radar-high-contrast.png'), fullPage: false });

  const staticHtml = readFileSync(join(root, 'docs/discovery-radar.html'), 'utf8');
  assert.match(staticHtml, /Discovery Radar.*DEMAND SKYLINE.*QUERY → SUGGESTION → RESULT → FILTER.*UNMET-DEMAND MATRIX.*DISCOVERY GOVERNANCE SEAL.*DISCOVERY RADAR SEAL/is);
  for (const asset of ['discovery-radar.css', 'discovery-radar-polish.css', 'discovery-radar.js']) assert.ok(readFileSync(join(root, 'docs', asset), 'utf8').length > 100);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(JSON.stringify({ ok: true, checks: 30, proof, catalog_mutations: 0, taxonomy_mutations: 0, merchandising_mutations: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
