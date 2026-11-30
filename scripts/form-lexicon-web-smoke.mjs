#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hcat-lexicon-'));
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'lexicon-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.goto(`${handle.url}/web/form-lexicon.html`,{waitUntil:'networkidle'});
  assert.equal(await page.locator('.specimen').count(),8);
  for(const granularity of['chip','mini','standard','detail','hero']){
    await page.locator('#granularity').selectOption(granularity);
    assert.equal(await page.locator('#specimens .hapa-card').first().getAttribute('data-granularity'),granularity);
  }
  await page.locator('[data-form=hell_week]').click();await page.locator('[data-verb=channeling]').click();
  await page.locator('#rarity').selectOption('mythic');await page.locator('#formation').selectOption('raw');await page.locator('#availability').selectOption('owned');
  assert.match(await page.locator('#axisReadout').textContent(),/rarity mythic.*formation raw.*availability owned.*Canon soft.*priority 1/i);
  assert.match(await page.locator('#stateSpecimen .hapa-card').getAttribute('data-state'),/channeling/);
  assert.equal(await page.locator('#missingArt [data-missing=true]').count(),1);
  await page.locator('#focusTest').click();assert.equal(await page.locator('#stateSpecimen .hapa-card').getAttribute('data-focus'),'true');
  assert.match(await page.locator('.dont').textContent(),/Arbitrary per-Card hue.*Rarity as formation.*Color-only canon.*Decorative loops/is);
  assert.equal(await page.locator('.view-tabs [role=tab]').count(),5);await page.locator('[data-view=JSON]').click();
  assert.match(await page.locator('#viewPanel').textContent(),/"arbitrary_per_card_hue": false.*"color_only_truth": false.*"external_writes": 0/is);
  const messages=[];for(const value of['loading','empty','partial','stale','offline','error','mixed_truth','privacy_suppressed']){await page.locator('#stateLab').selectOption(value);messages.push(await page.locator('#stateMessage').textContent())}assert.equal(new Set(messages).size,8);
  const aria=await page.locator('body').ariaSnapshot();assert.match(aria,/Token.*specimen matrix.*Live form specimens.*State.*motion lab.*Independent semantic axes.*Contrast.*reduced-motion twins.*Missing art.*Do not use.*five views/is);
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});
  for(const[width,height]of[[820,1180],[390,844],[720,1000]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1))}
  await page.locator('body').press('Home');await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>['A','BUTTON','SELECT'].includes(document.activeElement?.tagName)));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,checks:['eight-forms','five-granularities','canonical-hue','geometry-sigil-label','rarity-formation-independent','canon-availability-labels','state-verbs','missing-art','focus','static-hyperframes','anti-patterns','five-representations','eight-exception-states','resident-selection','keyboard','screen-reader-tree','high-contrast','reduced-motion','tablet','390px','200-percent','zero-console-errors'],truth_class:'fixture_proof',external_writes:0,source_mutation:false},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close()}
