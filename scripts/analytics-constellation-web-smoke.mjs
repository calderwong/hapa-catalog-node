#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hapa-analytics-constellation-'));
const proofDir=join(process.cwd(),'docs/audits/assets/2026-07-11/analytics-control-tower');
mkdirSync(proofDir,{recursive:true});
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'analytics-constellation-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});

try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const consoleErrors=[];
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
  await page.goto(`${handle.url}/?view=control-tower&perspective=operator&role=distributor`,{waitUntil:'networkidle'});
  await page.locator('.analytics-switchboard').waitFor();
  assert.equal(await page.locator('.analytics-launch-card').count(),6);
  assert.equal(await page.locator('#analyticsNodeRoutes .nav').count(),6);
  assert.match(await page.locator('.analytics-axis-readout').textContent(),/Operator.*Distributor.*Read only/is);
  const commandBridge=page.locator('.analytics-command-bridge');
  assert.equal(await commandBridge.locator('[data-control-answer]').count(),6);
  assert.match(await commandBridge.textContent(),/Business health.*Plan variance.*Highest-value opportunity.*Highest-risk exception.*Accountable owner.*Evidence freshness/is);
  await commandBridge.locator('[data-control-answer="highest_risk"]').click();
  assert.match(await page.locator('.analytics-dossier').textContent(),/Forecast Friend Card.*node:sku:forecast-friend/is);
  await commandBridge.locator('[data-control-answer="accountable_owner"]').click();
  assert.match(await page.locator('.analytics-dossier').textContent(),/Inventory Governor.*node:actor:inventory-governor/is);
  await page.screenshot({path:join(proofDir,'control-tower-desktop.png'),fullPage:true});

  await page.locator('#contextRole').selectOption('manufacturer');
  await page.waitForFunction(()=>new URL(location.href).searchParams.get('role')==='manufacturer');
  assert.match(await page.locator('.analytics-axis-readout').textContent(),/Manufacturer/);
  assert.equal(new URL(page.url()).searchParams.get('perspective'),'operator','role does not coerce presentation');

  const form=page.locator('[data-analytics-context-form]');
  await form.locator('[name="sku"]').fill('HCARD-AVATAR-FORECAST-FRIEND');
  await form.locator('[name="currency"]').fill('CAD');
  await form.locator('[type="submit"]').click();
  await page.waitForFunction(()=>new URL(location.href).searchParams.get('sku')==='HCARD-AVATAR-FORECAST-FRIEND');
  await page.waitForFunction(()=>document.querySelector('.analytics-context-sentence')?.textContent.includes('HCARD-AVATAR-FORECAST-FRIEND'));
  assert.match(await page.locator('.analytics-context-sentence').textContent(),/HCARD-AVATAR-FORECAST-FRIEND.*CAD/is);

  assert.equal(await page.locator('.drill-node').count(),9);
  assert.equal(await page.locator('.drill-breadcrumbs [aria-current="step"]').count(),1);
  const firstDossier=await page.locator('.analytics-dossier h2').textContent();
  await page.locator('[data-drill-step="1"]').click();
  const secondDossier=await page.locator('.analytics-dossier h2').textContent();
  assert.notEqual(firstDossier,secondDossier);
  assert.match(await page.locator('.analytics-dossier').textContent(),/Stable ref.*Truth class.*Object.*never executes/is);
  await page.locator('[data-drill-cursor="8"]').first().click();
  assert.match(await page.locator('.analytics-dossier').textContent(),/Immutable inventory snapshot.*production_evidence/is);
  await page.locator('[data-drill-clear]').click();
  assert.match(await page.locator('.analytics-dossier h2').textContent(),/Service level below target/);

  await page.locator('.analytics-equal-views').evaluate(element=>{element.open=true;});
  assert.match(await page.locator('.analytics-equal-views').textContent(),/Visual.*Narrative.*Table.*JSON.*Explain/is);
  assert.equal(await page.locator('.analytics-state-grid article').count(),8);

  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.analytics-context-flight').evaluate(element=>getComputedStyle(element,'::after').display),'none');
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('.analytics-switchboard').isVisible(),true);
  assert.ok(await page.locator('.analytics-launch-card').first().evaluate(element=>element.getBoundingClientRect().width<=390));
  assert.equal(await page.locator('.analytics-command-bridge [data-control-answer]').count(),6);
  await page.screenshot({path:join(proofDir,'control-tower-mobile.png'),fullPage:true});
  assert.deepEqual(consoleErrors,[]);

  console.log(JSON.stringify({ok:true,checks:['six-route-manifest','six-answer-first-viewport','risk-owner-dossier-drill','presentation-role-independence','context-url-roundtrip','nine-stage-reversible-drill','resident-dossier','equal-representation-contract','eight-operational-states','reduced-motion','390px-responsive','desktop-mobile-proof','zero-console-errors'],external_writes:0},null,2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
