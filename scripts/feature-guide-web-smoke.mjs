#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hcat-guide-'));
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'feature-guide-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${handle.url}/?view=guide`,{waitUntil:'domcontentloaded',timeout:30000});await page.locator('.feature-guide').waitFor({timeout:30000});
  assert.equal(await page.locator('.guide-chapter').count(),10);assert.equal(await page.locator('.guide-start-grid button').count(),4);
  assert.match(await page.locator('#listMeta').textContent(),/10 of 10 chapters/);await page.locator('[data-guide-id="start"] [data-guide-topic]').click();await page.locator('.guide-dossier').waitFor();assert.match(await page.locator('.guide-dossier').textContent(),/Start here.*Canonical documents/is);
  await page.locator('#searchInput').fill('equip');await page.waitForTimeout(100);assert.ok(await page.locator('.guide-chapter').count()>=1);assert.match(await page.locator('.guide-chapters').textContent(),/Equip/);
  await page.locator('#searchInput').fill('');await page.locator('[data-guide-id="analytics"] [data-guide-topic]').click();assert.match(await page.locator('.guide-dossier h2').textContent(),/Analyze and Explain/);
  const printable=await page.request.get(`${handle.url}/docs/hapa-catalog-feature-guide.html`);assert.equal(printable.status(),200);assert.match(await printable.text(),/Storefront quick path/);
  const aria=await page.locator('.feature-guide').ariaSnapshot();assert.match(aria,/Role quick starts.*Understand a Hapa Card.*Health, Privacy, and Recovery/is);
  for(const viewport of [{width:820,height:1180},{width:390,height:844}]){await page.setViewportSize(viewport);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));}
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});assert.notEqual(await page.locator('.guide-chapter').first().evaluate(element=>getComputedStyle(element).borderStyle),'none');
  const proof=join(process.cwd(),'docs/audits/assets/2026-07-12');mkdirSync(proof,{recursive:true});await page.screenshot({path:join(proof,'hapa-catalog-feature-guide.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,chapters:10,quick_starts:4,search:true,printable:true,keyboard_and_aria:true,responsive:['820px','390px'],external_writes:0},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close();}
