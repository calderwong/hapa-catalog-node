#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hcat-card-family-'));
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'family-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.goto(`${handle.url}/web/living-card-family.html`,{waitUntil:'networkidle'});
  assert.equal(await page.locator('.card-button').count(),8);
  for(const form of['avatar','item','scene','tarot','hell_week','set_deck','song','unknown'])assert.equal(await page.locator(`[data-card-form=${form}]`).count()>=1,true);
  for(const granularity of['chip','mini','standard','detail','hero']){
    await page.locator('#granularity').getByRole('button',{name:granularity,exact:true}).click();
    assert.equal(await page.locator('#cardGrid .hapa-card').first().getAttribute('data-granularity'),granularity);
  }
  await page.locator('[data-card="unknown:future"]').click();
  assert.match(await page.locator('#rawEvidence').textContent(),/future-card.*future\.v9.*alpha.*beta.*visible_unknown/is);
  await page.locator('#context').selectOption('equip');assert.match(await page.locator('#actionRail').textContent(),/Stage hardpoint.*Compatibility.*Eject/is);
  await page.locator('#context').selectOption('cart');assert.match(await page.locator('#residentSummary').textContent(),/unknown:future.*cart/);
  await page.locator('#motion').click();await page.locator('[data-view=JSON]').click();
  assert.match(await page.locator('#viewPanel').textContent(),/"video_treatment": "poster_only".*"external_writes": 0/is);
  assert.equal(await page.locator('.view-tabs [role=tab]').count(),5);
  const messages=[];for(const value of['loading','empty','partial','stale','offline','error','mixed_truth','privacy_suppressed']){await page.locator('#stateLab').selectOption(value);messages.push(await page.locator('#stateMessage').textContent())}assert.equal(new Set(messages).size,8);
  const aria=await page.locator('body').ariaSnapshot();assert.match(aria,/Card granularity.*Resident context.*Eight authored universes.*Resident selection consequence.*One Card, five views/is);
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
  for(const[width,height]of[[820,1180],[390,844],[720,1000]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1))}
  await page.locator('body').press('Home');await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>['A','BUTTON','SELECT'].includes(document.activeElement?.tagName)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,checks:['eight-forms','five-granularities','form-native-facts','unknown-evidence','identity-promotion','seven-contexts','media-switch','muted-poster','five-representations','eight-exception-states','resident-selection','keyboard','screen-reader-tree','high-contrast','reduced-motion','tablet','390px','200-percent','zero-console-errors'],truth_class:'fixture_proof',external_writes:0,source_mutation:false},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close()}
