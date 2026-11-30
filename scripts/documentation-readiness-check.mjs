#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root=resolve(import.meta.dirname,'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const required=[
  'README.md','AGENTS.md','SECURITY.md','hapa-node.json','manifest.json',
  'docs/INDEX.md','docs/DOCUMENT_CATALOG.md','docs/SURFACE_CENSUS.md','docs/SURFACE_CENSUS.json','docs/API.md','docs/API_REFERENCE.md','docs/CLI.md',
  'docs/HAPA_CATALOG_FEATURE_GUIDE.md','docs/FEATURE_PARITY.md','docs/RUNBOOK.md','docs/RELEASE_HANDOFF.md','docs/REPOSITORY_READINESS.md'
];
for(const path of required)assert.ok(existsSync(resolve(root,path)),`required documentation missing: ${path}`);
execFileSync(process.execPath,[resolve(root,'scripts/generate-documentation-surfaces.mjs'),'--check'],{stdio:'pipe'});
for(const path of ['hapa-node.json','manifest.json','package.json'])JSON.parse(read(path));

const concepts=['Card Multiverse','Storefront','Deck','Equip','Owned','Control Tower','Hapa Productivity','Query Studio','Metric Library','Watches','Reports','Data Health','Guide','Overwind','Operator Shell'];
const corpus=['README.md','docs/INDEX.md','docs/SURFACE_CENSUS.md','docs/HAPA_CATALOG_FEATURE_GUIDE.md','docs/HAPA_PRODUCTIVITY_DASHBOARD.md','docs/FEATURE_PARITY.md'].map(read).join('\n');
for(const concept of concepts)assert.match(corpus,new RegExp(escapeRegex(concept),'i'),`missing current capability in core docs: ${concept}`);

const localLinkFiles=['README.md','AGENTS.md','SECURITY.md','CONTRIBUTING.md','docs/INDEX.md','docs/CONTRACT_INDEX.md','docs/API.md','docs/API_REFERENCE.md','docs/CLI.md','docs/FEATURE_PARITY.md','docs/HAPA_CATALOG_FEATURE_GUIDE.md','docs/OPERATOR_GUIDE.md','docs/RUNBOOK.md','docs/RELEASE_HANDOFF.md','docs/REPOSITORY_READINESS.md'];
const broken=[];
for(const path of localLinkFiles){
  const content=read(path);
  for(const match of content.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
    const target=match[1].split('#')[0];
    if(!target||/^(?:https?:|mailto:|#|\/Users\/|\$HAPA_)/.test(target))continue;
    const decoded=decodeURIComponent(target.replace(/^<|>$/g,''));
    const resolved=resolve(root,dirname(path),decoded);
    if(!existsSync(resolved))broken.push({source:path,target});
  }
}
assert.deepEqual(broken,[],`broken local documentation links: ${JSON.stringify(broken)}`);

const gitRoot=execFileSync('git',['rev-parse','--show-toplevel'],{cwd:root,encoding:'utf8'}).trim();
assert.equal(gitRoot,root,'repository root mismatch');
const origin=execFileSync('git',['remote','get-url','origin'],{cwd:root,encoding:'utf8'}).trim();
assert.match(origin,/hapa-catalog-node(?:\.git)?$/);

const inventory=JSON.parse(read('docs/SURFACE_CENSUS.json'));
assert.ok(inventory.counts.api_routes>=487);
assert.ok(inventory.counts.cli_commands>=283);
assert.equal(inventory.counts.ui_views,22);
assert.equal(inventory.counts.storefront_universes,11);
console.log(JSON.stringify({ok:true,required_files:required.length,checked_links:localLinkFiles.length,api_routes:inventory.counts.api_routes,cli_commands:inventory.counts.cli_commands,ui_views:inventory.counts.ui_views,storefront_universes:inventory.counts.storefront_universes,git_root:gitRoot,origin,external_writes:0},null,2));

function escapeRegex(value){return value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
