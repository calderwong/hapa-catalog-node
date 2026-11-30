#!/usr/bin/env node
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'hapa-storefront-capture-'));
const output = join(root, 'docs', 'audits', 'assets', '2026-07-10');
mkdirSync(output, { recursive: true });
const handle = await startServer({ root, port: 0, token: 'storefront-capture', dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts') });
handle.core.importHapaCardCatalog({ actor: 'storefront-capture' });
const browser = await chromium.launch({ executablePath: process.env.HAPA_CATALOG_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-background-networking'] });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(handle.url, { waitUntil: 'networkidle' });
  await page.locator('.nav[data-view="storefront"]').click();
  await page.locator('.sf-hero').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: join(output, 'storefront-home-desktop.png'), fullPage: true });

  await page.locator('[data-sf-action="motion"]').first().click();
  await page.locator('.sf-motion-page').waitFor();
  await page.screenshot({ path: join(output, 'storefront-motion-wall-desktop.png'), fullPage: true });
  await page.locator('.sf-motion-card [data-sf-product]').first().click();
  await page.locator('.sf-pdp-grid').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: join(output, 'storefront-product-detail-desktop.png'), fullPage: true });
  await page.locator('[data-sf-action="theater"]').first().click();
  await page.locator('.sf-theater').waitFor();
  await page.screenshot({ path: join(output, 'storefront-card-theater-desktop.png') });
  await page.locator('[data-sf-action="close-theater"]').click();
  await page.locator('#sfStockLens').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, 'storefront-stock-lens-desktop.png'), fullPage: true });
  await page.evaluate(async()=>{
    const session_key=localStorage.getItem('hapaCatalogStorefrontSession.v1');
    const catalog=await fetch(`/v1/storefront/catalog?stock_state=in_stock&limit=1&session_key=${encodeURIComponent(session_key)}`).then(response=>response.json());
    const product=catalog.products[0];const offer=product.offers.find(item=>item.availability.status!=='out_of_stock')||product.offers[0];
    await fetch('/v1/storefront/cart',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session_key,action:'add',product_id:product.product_id,offer_id:offer.offer_id,quantity:1})});
  });
  await page.locator('[data-sf-action="cart"]').click();
  await page.locator('.sf-cart-layout').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: join(output, 'storefront-cart-desktop.png'), fullPage: true });

  await page.locator('[data-sf-action="checkout"]').click();
  await page.locator('[data-sf-form="checkout"]').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: join(output, 'storefront-checkout-desktop.png'), fullPage: true });

  await page.locator('[data-sf-action="home"]').first().click();
  await page.locator('.sf-product-card [data-sf-deck]').first().click();
  await page.locator('[data-sf-action="deck"]').first().click();
  await page.locator('.sf-deck-builder').waitFor();
  await page.screenshot({ path: join(output, 'storefront-deck-builder-desktop.png'), fullPage: true });
  await page.locator('[data-sf-action="atlas"]').first().click();
  await page.locator('.sf-atlas').waitFor();
  await page.screenshot({ path: join(output, 'storefront-constellation-atlas-desktop.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${handle.url}/?view=storefront`, { waitUntil: 'networkidle' });
  await page.locator('.sf-hero').waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: join(output, 'storefront-home-mobile.png'), fullPage: true });

  console.log(JSON.stringify({ ok: true, output, screenshots: ['storefront-home-desktop.png','storefront-motion-wall-desktop.png','storefront-product-detail-desktop.png','storefront-card-theater-desktop.png','storefront-stock-lens-desktop.png','storefront-deck-builder-desktop.png','storefront-constellation-atlas-desktop.png','storefront-cart-desktop.png','storefront-checkout-desktop.png','storefront-home-mobile.png'] }, null, 2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
