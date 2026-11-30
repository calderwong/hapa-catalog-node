#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createCore } from '../src/catalog-core.mjs';

const output='docs/hapa-card-commerce-release.json';
const finalizeOnly=process.argv.includes('--finalize-only');
const checks=[];

function run(name,command,args){
  const started=Date.now();
  const result=spawnSync(command,args,{cwd:process.cwd(),encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1'},maxBuffer:32*1024*1024});
  const combined=`${result.stdout||''}\n${result.stderr||''}`.trim();
  const check={name,ok:result.status===0,command:[command,...args].join(' '),duration_ms:Date.now()-started,output_tail:combined.split('\n').slice(-12).join('\n')};
  checks.push(check);
  if(!check.ok)throw new Error(`${name} failed: ${check.output_tail}`);
}

function verifyManifest(){
  const root='data/generated/hapa-card-catalog',manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
  for(const entry of manifest.artifacts){const content=readFileSync(join(root,entry.file));const digest=createHash('sha256').update(content).digest('hex');if(digest!==entry.sha256||content.length!==entry.bytes)throw new Error(`manifest mismatch ${entry.file}`);}
  checks.push({name:'generated manifest integrity',ok:true,artifacts:manifest.artifacts.length,total_bytes:manifest.artifacts.reduce((sum,item)=>sum+item.bytes,0)});
}

if(!finalizeOnly){
  verifyManifest();
  run('focused Card contracts and commerce tests','node',['--test','test/hapa-card-source-adapters.test.mjs','test/hapa-card-commerce.test.mjs']);
  run('canonical source census','npm',['run','cards:source-census']);
  run('canonical media audit','npm',['run','cards:media-audit']);
  run('full unit and API suite','npm',['test']);
  run('full rendered web regression','npm',['run','web:e2e']);
  run('rendered Card Shop','npm',['run','cards:web-smoke']);
  run('actual Electron parity','npm',['run','desktop:smoke']);
  run('static snapshot build','npm',['run','pages:build']);
  run('static snapshot smoke','npm',['run','pages:smoke']);
}

const core=createCore({root:process.cwd()});
const board=core.kanbanBoard().board.summary;
const artifactSummary=JSON.parse(readFileSync('data/generated/hapa-card-catalog/summary.json','utf8'));
core.close();
const previous=finalizeOnly?JSON.parse(readFileSync(output,'utf8')):{};
const receipt={
  ...previous,
  schema_version:'hapa.card-commerce-release.v1',
  ok:(finalizeOnly?previous.checks?.every(check=>check.ok):checks.every(check=>check.ok))&&board.blocked===0,
  released_at:new Date().toISOString(),
  truth_boundary:'source_backed_products_with_fixture_reference_offers',
  catalog:{products:artifactSummary.product_count,skus:artifactSummary.sku_count,offers:artifactSummary.offer_count,media:artifactSummary.accepted_media_inventory,entities:artifactSummary.entity_count,product_rights:artifactSummary.product_right_count,party_assignments:artifactSummary.offer_party_assignment_count,groups:artifactSummary.group_count,quarantine:artifactSummary.quarantined_media_count},
  surfaces:['core','API','CLI','web','Electron','static Pages'],
  source_mutations:0,
  human_gate_project_blockers:0,
  board,
  checks:finalizeOnly?previous.checks:checks
};
writeFileSync(output,`${JSON.stringify(receipt,null,2)}\n`);
console.log(JSON.stringify({ok:receipt.ok,output,checks:receipt.checks.length,board:receipt.board,catalog:receipt.catalog},null,2));
if(!receipt.ok)process.exitCode=1;
