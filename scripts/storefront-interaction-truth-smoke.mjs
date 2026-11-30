#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hapa-storefront-interaction-truth-'));
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'storefront-interaction-truth',port:0});
assert.equal(handle.core.importHapaCardCatalog({actor:'storefront-interaction-truth'}).ok,true);
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});

try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(handle.url,{waitUntil:'networkidle'});
  await page.locator('.nav[data-view="storefront"]').click();
  await page.locator('.sf-hero').waitFor();

  await page.locator('[data-sf-action="motion"]').first().click();
  await page.locator('.sf-motion-wall').waitFor();
  const storyBeat=page.locator('[data-sf-motion-tag]:not([data-sf-motion-tag="all"])').first();
  assert.ok(await storyBeat.count(),'fixture media exposes at least one real story-beat control');
  const expectedBeatCount=Number(await storyBeat.locator('b').textContent());
  await storyBeat.click();
  assert.equal(await page.locator('.sf-motion-card').count(),expectedBeatCount);
  assert.equal(await page.locator('[data-sf-motion-tag][aria-pressed="true"]').count(),1);

  const sound=page.locator('[data-sf-pref="muted"]');
  const soundBefore=await sound.getAttribute('aria-checked');
  await sound.click();
  assert.notEqual(await page.locator('[data-sf-pref="muted"]').getAttribute('aria-checked'),soundBefore);
  assert.match(await page.locator('[data-sf-pref="muted"]').textContent(),/Sound (on|muted)/);
  assert.equal(await page.locator('[data-sf-pref][data-state="selected"]').count(),2);

  await page.locator('[data-sf-action="home"]').first().click();
  const deckButton=page.locator('.sf-product-card [data-sf-deck]').first();
  const deckId=await deckButton.getAttribute('data-sf-deck');
  const deckName=(await deckButton.getAttribute('aria-label')).replace(/^Stage | in capability deck$/g,'');
  await deckButton.click();
  const stagedCopies=page.locator(`.sf-product-card [data-sf-deck="${deckId}"]`);
  await page.waitForFunction(id=>[...document.querySelectorAll(`[data-sf-deck="${CSS.escape(id)}"]`)].every(button=>button.getAttribute('aria-pressed')==='true'),deckId);
  assert.ok(await stagedCopies.count()>=1);
  assert.equal(await stagedCopies.evaluateAll(buttons=>buttons.every(button=>button.getAttribute('aria-pressed')==='true')),true);
  assert.equal(await page.locator('[data-sf-action="deck"] b').first().textContent(),'1');
  assert.match(await page.locator('#sfStatus').textContent(),new RegExp(`${escapeRegExp(deckName)}.*(position 1 of 10|first revision).*`,'i'));
  await page.locator('[data-sf-action="deck"]').first().click();
  await page.locator('.capability-deck-v3').waitFor();
  assert.equal(await page.locator('.capability-deck-v3 .named-deck-entry').count(),1);
  assert.match(await page.locator('.capability-deck-v3 .named-deck-summary').textContent(),/1\/7Active.*0\/3Sideboard.*0Library/is);

  await page.locator('[data-sf-action="home"]').first().click();
  await page.locator('.sf-product-card [data-sf-compare]').nth(0).click();
  await page.locator('.sf-product-card [data-sf-compare]').nth(1).click();
  await page.locator('[data-sf-action="compare"]').first().click();
  await page.locator('.sf-compare-table').waitFor();
  assert.match(await page.locator('.sf-compare-table').textContent(),/Parties.*The Hapa Protocol.*Entity:The-Hapa-Protocol.*Offer.*Rights.*Truth/is);

  await page.locator('[data-sf-action="home"]').first().click();
  await page.locator('.sf-product-card .sf-card-open').first().click();
  await page.locator('.sf-gallery-ledgers').waitFor();
  assert.match(await page.locator('.sf-media-ledger').textContent(),/Media library.*images.*videos.*models/is);
  assert.match(await page.locator('.sf-capacity-ledger').textContent(),/Commerce stock.*qualified license unit/is);
  await page.locator('.sf-pdp-copy [data-sf-add]').click();
  const triumph=page.locator('[data-sf-add][data-state="triumphant"]');
  await triumph.waitFor();
  assert.equal(await triumph.evaluate(element=>getComputedStyle(element).animationDuration),'0.9s');
  await page.waitForTimeout(450);
  assert.equal(await triumph.count(),1,'cart triumph remains perceptible midway through its 900ms beat');
  await page.waitForTimeout(520);
  assert.equal(await page.locator('[data-sf-add][data-state="triumphant"]').count(),0,'cart triumph settles after its finite beat');

  await page.locator('[data-sf-action="cart"]').first().click();
  await page.locator('[data-sf-action="checkout"]').click();
  await page.locator('[name="display_name"]').fill('Interaction Truth Buyer');
  await page.locator('[name="email"]').fill('truth@example.test');
  await page.locator('[name="accepted_test_terms"]').check();
  await page.locator('[data-sf-form="checkout"] button').last().click();
  await page.locator('[data-sf-action="place-order"]').click();
  await page.locator('.sf-receipt').waitFor();
  assert.match(await page.locator('.sf-receipt').textContent(),/Selected-offer custody chain.*Seller.*The Hapa Protocol.*Selected offer record.*entity_id.*entity:the-hapa-protocol/is);

  await page.locator('[data-sf-action="home"]').last().click();
  await page.locator('.sf-product-card .sf-card-open').first().click();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.sf-pdp-copy [data-sf-add]').click();
  const reducedTriumph=page.locator('[data-sf-add][data-state="triumphant"]');
  await reducedTriumph.waitFor();
  assert.ok(await reducedTriumph.evaluate(element=>parseFloat(getComputedStyle(element).animationDuration)<=0.001));

  console.log(JSON.stringify({ok:true,checks:['real-story-beat-filter','preference-state-label-sync','deck-feedback','selected-party-compare','separate-gallery-ledgers','900ms-cart-triumph','selected-party-receipt','reduced-motion'],external_writes:0},null,2));
}finally{
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}

function escapeRegExp(value){return String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
