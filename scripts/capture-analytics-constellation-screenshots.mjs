#!/usr/bin/env node
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hapa-analytics-capture-'));
const output=join(process.cwd(),'docs','audits','assets','2026-07-10','analytics');
mkdirSync(output,{recursive:true});
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'analytics-capture',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});

try {
  const page=await browser.newPage({viewport:{width:1440,height:1100}});
  await page.goto(`${handle.url}/?view=control-tower&perspective=operator&role=distributor`,{waitUntil:'networkidle'});
  await page.locator('.analytics-switchboard').waitFor();
  await page.screenshot({path:join(output,'control-tower-desktop.png'),fullPage:true});

  await page.setViewportSize({width:820,height:1180});
  await page.screenshot({path:join(output,'control-tower-tablet.png'),fullPage:true});

  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:join(output,'control-tower-mobile.png'),fullPage:true});

  await page.setViewportSize({width:1440,height:1100});
  await page.evaluate(()=>{document.documentElement.style.zoom='2';});
  await page.screenshot({path:join(output,'control-tower-200-percent.png'),fullPage:true});
  await page.evaluate(()=>{document.documentElement.style.zoom='';});

  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await page.screenshot({path:join(output,'control-tower-high-contrast-reduced-motion.png'),fullPage:true});
  console.log(JSON.stringify({ok:true,output,files:['control-tower-desktop.png','control-tower-tablet.png','control-tower-mobile.png','control-tower-200-percent.png','control-tower-high-contrast-reduced-motion.png'],external_writes:0},null,2));
} finally {
  await browser.close();
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
