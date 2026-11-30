#!/usr/bin/env node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const output = join(root, 'docs', 'assets');
const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-lovable-screens-'));
const boardLogPath = join(temp, 'events.ndjson');
const token = 'lovable-screenshot-token';
writeFileSync(boardLogPath, '');
mkdirSync(output, { recursive: true });

const handle = await startServer({ root, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), boardLogPath, token, port: 0 });
const browser = await chromium.launch({ executablePath: process.env.HAPA_CATALOG_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-background-networking'] });
const context = await browser.newContext({ viewport: { width: 1500, height: 1050 }, colorScheme: 'dark', reducedMotion: 'reduce' });
const page = await context.newPage();

try {
  await page.goto(handle.url, { waitUntil: 'networkidle' });
  await page.locator('.nav[data-view="agents"]').click();
  await page.getByRole('button', { name: 'Meet the Northstar demo team' }).click();
  await page.locator('[data-shell-id="shell-demo-cascadia"]').waitFor();
  await page.waitForFunction(() => /8 accountable teammates/.test(document.querySelector('.lovable-workspace')?.textContent || ''));
  await page.locator('[data-shell-id="shell-demo-atlas"]').click();
  await page.locator('.operating-room-controls').waitFor();
  await page.screenshot({ path: join(output, 'lovable-agent-operating-room.png'), fullPage: true });

  await page.locator('[data-workspace-tab="council"]').click();
  await page.locator('[data-workspace-panel="council"]').waitFor();
  await page.locator('.content').screenshot({ path: join(output, 'lovable-council-decision-room.png') });

  await page.locator('[data-workspace-tab="scenario"]').click();
  await page.setViewportSize({ width: 760, height: 900 });
  await page.locator('[data-workspace-panel="scenario"]').waitFor();
  await page.screenshot({ path: join(output, 'lovable-scenario-mobile.png'), fullPage: true });

  await page.setViewportSize({ width: 1500, height: 1050 });
  await page.route('**/v1/lovable-workspaces/contract', route => route.abort('internetdisconnected'));
  await page.locator('.nav[data-view="items"]').click();
  await page.locator('.nav[data-view="agents"]').click();
  await page.waitForFunction(() => document.querySelector('#listMeta')?.textContent === 'Unavailable');
  await page.screenshot({ path: join(output, 'lovable-offline-recovery-state.png'), fullPage: true });
  await page.unroute('**/v1/lovable-workspaces/contract');

  console.log(JSON.stringify({ ok: true, screenshots: ['lovable-agent-operating-room.png', 'lovable-council-decision-room.png', 'lovable-scenario-mobile.png', 'lovable-offline-recovery-state.png'].map(name => `docs/assets/${name}`) }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
