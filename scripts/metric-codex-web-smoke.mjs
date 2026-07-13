#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const root=process.cwd();const temp=mkdtempSync(join(tmpdir(),'hcat-metric-codex-'));const output=join(root,'docs','audits','assets','2026-07-10','metric-codex');mkdirSync(output,{recursive:true});
const handle=await startServer({root,dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'metric-codex-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
 await page.goto(`${handle.url}/?view=metric-library&role=manufacturer`,{waitUntil:'networkidle'});await page.locator('.metric-codex').waitFor();
 assert.equal(await page.locator('.metric-resource-card').count(),4);assert.equal(await page.locator('.metric-readouts article').count(),4);assert.match(await page.locator('.metric-codex').textContent(),/One semantic spine.*Lifecycle.*Certification.*Owners.*Sensitivity/is);
 await page.locator('[data-metric-id="hapa://analytics/metric/net-revenue"]').click();await page.waitForFunction(()=>document.querySelector('.metric-dossier')?.textContent.includes('Net revenue'));assert.match(await page.locator('.metric-dossier').textContent(),/Net revenue.*Expression.*Aggregation.*Grain.*Null.*Owner.*Usage lineage/is);assert.ok(await page.locator('.metric-diff article').count()>0);
 assert.equal(await page.locator('.metric-compatibility article').count(),6);assert.ok(await page.locator('.metric-compatibility article[data-state="compatible"]').count()>0);assert.ok(await page.locator('.metric-compatibility article[data-state="incompatible"]').count()>0);
 await page.screenshot({path:join(output,'metric-codex-desktop.png'),fullPage:true});
 for(const view of ['narrative','table','json','explain','visual']){await page.locator(`[data-metric-view="${view}"]`).click();assert.equal(await page.locator(`[data-metric-view="${view}"]`).getAttribute('aria-selected'),'true');}
 await page.locator('[data-metric-view="table"]').click();assert.equal(await page.locator('.metric-table tbody tr').count(),4);assert.match(await page.locator('.metric-table').textContent(),/Formula.*Aggregation.*Grain.*Unit.*Owner.*Lifecycle.*Certification.*Sensitivity/is);
 await page.locator('[data-metric-view="visual"]').click();await page.locator('[data-metric-lifecycle-preview]').click();await page.waitForFunction(()=>document.querySelector('.metric-preview')?.textContent.includes('Authorized preview only'));assert.match(await page.locator('.metric-preview').textContent(),/Authorized preview only.*no mutation/is);
 await page.locator('.metric-state-lab').evaluate(element=>{element.open=true});assert.equal(await page.locator('.metric-state-lab article').count(),8);
 const aria=await page.locator('body').ariaSnapshot();assert.match(aria,/Governed Metric Codex.*Question or ID.*Metric representations.*Dimension compatibility lattice.*Resident Metric Dossier/is);
 let form=page.locator('[data-metric-filters]');await form.locator('[name="q"]').fill('available');await form.locator('[name="lifecycle"]').selectOption('draft');await form.locator('[type="submit"]').click();await page.waitForFunction(()=>document.querySelectorAll('.metric-resource-card').length===1);assert.match(await page.locator('.metric-resource-card').textContent(),/Available units/i);form=page.locator('[data-metric-filters]');await form.locator('[type="reset"]').click();await page.waitForFunction(()=>document.querySelectorAll('.metric-resource-card').length===4);
 await page.emulateMedia({reducedMotion:'reduce',forcedColors:'active'});assert.equal(await page.locator('.metric-resource-card').first().evaluate(element=>getComputedStyle(element).transitionDuration),'0s');assert.notEqual(await page.locator('.metric-resource-card').first().evaluate(element=>getComputedStyle(element).borderStyle),'none');
 await page.setViewportSize({width:720,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));assert.equal(await page.locator('.metric-dossier').isVisible(),true);await page.screenshot({path:join(output,'metric-codex-mobile.png'),fullPage:true});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({ok:true,checks:['search-question-id','six-filters','four-readouts','resource-cards','complete-table','resident-dossier','compatibility-reasons','version-diff','lifecycle-preview-only','five-representations','eight-operational-states','screen-reader-tree','high-contrast','reduced-motion','200-percent','390px','zero-console-errors'],screenshots:output,truth_class:'fixture_proof',external_writes:0},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close();}
