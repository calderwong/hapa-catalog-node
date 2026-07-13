#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root=process.cwd();
const temp=mkdtempSync(join(tmpdir(),'hapa-living-dossier-'));
const proof=join(root,'docs/audits/assets/2026-07-11/living-card-dossier');
mkdirSync(proof,{recursive:true});
const handle=await startServer({root,port:0,token:'living-dossier-smoke',dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts')});
handle.core.importHapaCardCatalog({actor:'living-dossier-smoke'});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.goto(`${handle.url}/?view=storefront`,{waitUntil:'networkidle'});
  await page.locator('.sf-product-card [data-sf-product]').first().click();
  const dossier=page.locator('.sf-living-dossier');await dossier.waitFor();
  assert.match(await dossier.textContent(),/One Card\. Its whole living life\..*Source-native chapters.*Typed lineage.*Asset family.*Compatibility.*Membership/is);
  assert.match(await dossier.textContent(),/not observed|observed/is);
  assert.ok(await page.locator('.sf-pdp [data-sf-add],.sf-pdp [data-sf-notify]').first().isVisible(),'purchase action remains resident');
  const chapterCount=await dossier.locator('.sf-dossier-chapters section').count();assert.ok(chapterCount>=2);
  await dossier.locator('.sf-dossier-evidence summary').click();
  assert.match(await dossier.locator('.sf-dossier-evidence').textContent(),/Visual.*Narrative.*Table.*JSON.*Explain.*Recommendations are not lineage/is);
  assert.match(await dossier.locator('.sf-dossier-evidence pre').textContent(),/"source_mutated": false.*"external_writes": 0/is);
  await page.addStyleTag({content:'.sf-header,.sf-portals,.sf-truthbar,.sf-skip{display:none!important}'});
  await dossier.scrollIntoViewIfNeeded();
  await dossier.screenshot({path:join(proof,'living-card-dossier-desktop.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await dossier.evaluate(element=>getComputedStyle(element,'::before').animationName),'none');
  await page.setViewportSize({width:390,height:844});
  await dossier.scrollIntoViewIfNeeded();
  assert.ok(await dossier.evaluate(element=>element.getBoundingClientRect().width<=390));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile page does not overflow horizontally');
  const overflowingText=await dossier.evaluate(element=>[...element.querySelectorAll('h2,h3,p,dd,strong,small')].filter(node=>!node.closest('.sf-lineage-path,.sf-history-path')&&node.getBoundingClientRect().right>element.getBoundingClientRect().right+1).map(node=>({tag:node.tagName,text:node.textContent.slice(0,80),right:node.getBoundingClientRect().right,boundary:element.getBoundingClientRect().right})));
  assert.deepEqual(overflowingText,[],'dossier text remains inside its mobile boundary');
  await dossier.screenshot({path:join(proof,'living-card-dossier-mobile.png')});
  await page.setViewportSize({width:720,height:900});await page.evaluate(()=>{document.documentElement.style.zoom='2'});
  assert.equal(await dossier.isVisible(),true);
  await page.screenshot({path:join(proof,'living-card-dossier-200-percent.png'),fullPage:false});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,checks:['resident-commerce-action','polymorphic-chapters','typed-lineage-separation','explicit-unknowns','asset-compatibility-membership','visual-narrative-table-json-explain','reduced-motion','390px','200-percent-zoom','zero-console-errors'],proof,external_writes:0},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close()}
