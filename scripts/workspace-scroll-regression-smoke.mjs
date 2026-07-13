#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const temp=mkdtempSync(join(tmpdir(),'hcat-workspace-scroll-'));
const handle=await startServer({root:process.cwd(),dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),token:'workspace-scroll-smoke',port:0});
const browser=await chromium.launch({executablePath:process.env.HAPA_CATALOG_CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-background-networking']});

async function openView(page,view,readySelector){
  await page.locator(`.nav[data-view="${view}"]`).click();
  await page.waitForFunction(expected=>document.body.dataset.view===expected,view);
  if(readySelector)await page.locator(readySelector).waitFor({timeout:15000});
}

async function assertBoundedWorkspace(page,view,{minimumPaneHeight=180}={}){
  const metrics=await page.evaluate(()=>{
    const box=selector=>{const element=document.querySelector(selector);const rect=element.getBoundingClientRect();return {top:rect.top,bottom:rect.bottom,height:rect.height,clientHeight:element.clientHeight,scrollHeight:element.scrollHeight,overflowY:getComputedStyle(element).overflowY}};
    return {viewport:innerHeight,bodyScrollHeight:document.documentElement.scrollHeight,bodyY:scrollY,workspace:box('.workspace'),sidebar:box('.sidebar'),content:box('.content'),listPanel:box('.list-panel'),list:box('#list'),inspector:box('.inspector'),inspectorBody:box('#inspectorBody')};
  });
  assert.ok(metrics.bodyScrollHeight<=metrics.viewport+1,`${view}: document must not become the competing desktop scrollport`);
  assert.equal(metrics.bodyY,0,`${view}: document scroll position remains stable`);
  assert.ok(metrics.workspace.bottom<=metrics.viewport+1,`${view}: workspace stays inside the viewport`);
  assert.ok(metrics.list.bottom<=metrics.workspace.bottom+1,`${view}: primary scrollport reaches the workspace floor`);
  assert.ok(metrics.inspectorBody.bottom<=metrics.workspace.bottom+1,`${view}: inspector scrollport reaches the workspace floor`);
  assert.ok(metrics.list.clientHeight>=minimumPaneHeight,`${view}: primary pane remains usable`);
  assert.equal(metrics.list.overflowY,'auto',`${view}: primary pane is independently scrollable`);
  assert.equal(metrics.inspectorBody.overflowY,'auto',`${view}: inspector is independently scrollable`);
  const primary=await page.locator('#list').evaluate(element=>{element.scrollTop=0;const max=element.scrollHeight-element.clientHeight;element.scrollTop=max;return {max,actual:element.scrollTop}});
  if(primary.max>0)assert.ok(primary.actual>0,`${view}: content below the fold is reachable`);
  await page.locator('#list').evaluate(element=>{element.scrollTop=0});
  const sidebar=await page.locator('.sidebar').evaluate(element=>{element.scrollTop=0;const max=element.scrollHeight-element.clientHeight;element.scrollTop=max;return {max,actual:element.scrollTop}});
  if(sidebar.max>0)assert.ok(sidebar.actual>0,`${view}: navigation remains independently reachable`);
  assert.equal(await page.evaluate(()=>scrollY),0,`${view}: pane scrolling must not move the document`);
}

try{
  const page=await browser.newPage({viewport:{width:1640,height:1100}});const errors=[];const external=[];
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(new URL(request.url()).origin!==new URL(handle.url).origin)external.push(request.url())});
  await page.goto(`${handle.url}/?view=guide`,{waitUntil:'domcontentloaded'});await page.locator('.feature-guide').waitFor({timeout:15000});
  await assertBoundedWorkspace(page,'guide');
  await openView(page,'cardshop','.multiverse-command-ribbon');await assertBoundedWorkspace(page,'cardshop');
  await openView(page,'control-tower','.analytics-switchboard');await assertBoundedWorkspace(page,'control-tower');
  await openView(page,'data-health','.analytics-switchboard');await assertBoundedWorkspace(page,'data-health');
  await openView(page,'board',null);await assertBoundedWorkspace(page,'board');
  await openView(page,'items',null);await assertBoundedWorkspace(page,'items');

  await openView(page,'guide','.feature-guide');await page.setViewportSize({width:1280,height:640});await assertBoundedWorkspace(page,'guide-compact-height',{minimumPaneHeight:140});
  await page.setViewportSize({width:1024,height:768});await assertBoundedWorkspace(page,'guide-1024',{minimumPaneHeight:180});

  await page.setViewportSize({width:1640,height:1100});await openView(page,'storefront','#storefrontRoot:not([hidden])');
  const storefront=await page.evaluate(()=>({bodyOverflow:getComputedStyle(document.body).overflowY,shellHeight:getComputedStyle(document.querySelector('.shell')).height,rootVisible:!document.querySelector('#storefrontRoot').hidden}));
  assert.equal(storefront.rootVisible,true);assert.notEqual(storefront.bodyOverflow,'hidden','Storefront keeps its full-page scroll model');
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({ok:true,views:['guide','cardshop','control-tower','data-health','board','items','storefront'],desktop_viewports:['1640x1100','1280x640','1024x768'],independent_scrollports:['sidebar','main','inspector'],external_writes:0},null,2));
}finally{await browser.close();handle.server.closeAllConnections?.();handle.server.close();handle.core.close();}
