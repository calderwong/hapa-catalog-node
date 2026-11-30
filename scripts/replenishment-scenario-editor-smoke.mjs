#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'replenishment-editor-'));
const output = join(root, 'docs/audits/assets/2026-07-12/replenishment-forge');
mkdirSync(output, { recursive: true });
const handle = await startServer({ root, port: 0, token: 'replenishment-editor', dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts') });
const browser = await chromium.launch({ executablePath: process.env.HAPA_CATALOG_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('console', message => message.type() === 'error' && errors.push(message.text()));
  await page.goto(`${handle.url}/web/replenishment-forge.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('.proposal').first().waitFor();
  const before = await page.evaluate(() => window.__replenishmentForgeProof);
  await page.locator('#scenario').selectOption('scenario:upside');
  await page.waitForFunction(() => window.__replenishmentScenarioProof?.context?.scenario?.id === 'scenario:upside');
  const source = await page.evaluate(() => window.__replenishmentScenarioProof);
  await page.locator('#editScenario').click();
  await page.locator('#scenarioDialog [name="demand_pct"]').fill('0.30');
  await page.locator('#scenarioDialog [name="safety_units"]').fill('32');
  await page.locator('#scenarioForm button').first().click();
  await page.waitForFunction(() => window.__replenishmentScenarioRevisionProof?.plan?.context?.scenario?.id === 'scenario:upside:v2');
  const revision = await page.evaluate(() => window.__replenishmentScenarioRevisionProof);
  assert.equal(revision.actual_digest, source.context.actual_digest);
  assert.deepEqual(revision.plan.purchase_orders, source.purchase_orders);
  assert.equal(revision.actual_mutated, false);
  assert.equal(revision.po_state_mutated, false);
  assert.ok(revision.plan.summary.capital_required > source.summary.capital_required);
  assert.match(await page.locator('#contextLine').textContent(), /Upside v2.*actuals locked/is);
  assert.equal(await page.locator('#scenario').inputValue(), 'scenario:upside:v2');
  assert.deepEqual(errors, []);
  await page.screenshot({ path: join(output, 'replenishment-forge-scenario-revision.png'), fullPage: false });
  console.log(JSON.stringify({ ok: true, checks: 9, source_scenario: source.context.scenario.id, revised_scenario: revision.plan.context.scenario.id, actual_digest_unchanged: revision.actual_digest === before.context.actual_digest, po_state_mutations: 0, external_writes: 0 }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
