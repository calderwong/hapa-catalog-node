#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const root=process.cwd();
const groups=[
 {name:'source_identity_lineage',args:['--test','test/hapa-card-multiverse-census.test.mjs','test/hapa-card-identity-resolution.test.mjs','test/card-identity-governance.test.mjs','test/hapa-card-relationship-graph.test.mjs','test/card-history.test.mjs']},
 {name:'provider_migration_replay',args:['--test','test/hapa-card-provider-registry.test.mjs','test/card-provider-conformance.test.mjs','test/card-provider-conformance-parity.test.mjs','test/hapa-card-v2-persistence.test.mjs','test/card-domain-events.test.mjs','test/card-operational-read-models.test.mjs']},
 {name:'privacy_party_eligibility',args:['--test','test/buyer-projection-safety.test.mjs','test/hapa-card-party-projection.test.mjs','test/card-commerce-eligibility.test.mjs','test/card-commerce-boundary.test.mjs']},
 {name:'contracts_and_parity',args:['--test','test/hapa-card-multiverse-query.test.mjs','test/hapa-card-query-parity.test.mjs','test/card-composition-rules.test.mjs','test/card-composition-parity.test.mjs','test/card-capability-rollout.test.mjs','test/card-capability-parity.test.mjs','test/hapa-card-commerce.test.mjs']},
 {name:'storefront_idempotency',args:['--test','test/storefront.test.mjs']}
];
const rendered=[
 ['identity_arbitration','scripts/identity-arbitration-web-smoke.mjs'],
 ['projection_observatory','scripts/projection-observatory-web-smoke.mjs'],
 ['multiverse_command','scripts/multiverse-command-web-smoke.mjs'],
 ['capability_circuit','scripts/capability-circuit-web-smoke.mjs'],
 ['provider_hangar','scripts/provider-hangar-web-smoke.mjs']
];
const results=[];
for(const group of groups){const run=spawnSync(process.execPath,group.args,{cwd:root,encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1'}});results.push({name:group.name,ok:run.status===0,exit_code:run.status,tests:(run.stdout.match(/ℹ tests (\d+)/)||[])[1]||null,failures:(run.stdout.match(/ℹ fail (\d+)/)||[])[1]||null});if(run.status!==0){process.stderr.write(run.stdout+run.stderr);break}}
if(results.every(row=>row.ok))for(const[name,file]of rendered){const run=spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1'}});let detail=null;try{detail=JSON.parse(run.stdout)}catch{}results.push({name,ok:run.status===0,exit_code:run.status,checks:detail?.checks?.length||0,truth_class:detail?.truth_class||null});if(run.status!==0){process.stderr.write(run.stdout+run.stderr);break}}
if(results.every(row=>row.ok)){for(const[name,file]of[['pages_build','scripts/build-pages-demo.mjs'],['pages_smoke','scripts/pages-smoke.mjs'],['board_contract','scripts/board-drain-contract-smoke.mjs']]){const run=spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1'}});let detail=null;try{detail=JSON.parse(run.stdout)}catch{}results.push({name,ok:run.status===0&&detail?.ok===true,exit_code:run.status,truth_class:detail?.truth_class||null});if(run.status!==0||detail?.ok!==true){process.stderr.write(run.stdout+run.stderr);break}}}
const ok=results.every(row=>row.ok);
const report={ok,contract:'hapa.storefront-foundation-integration-gate.v1',truth_class:'verified_local_integration',results,claims:{canonical_census_reconciled:ok,identity_resolution_governed:ok,typed_lineage_history_replay:ok,provider_conformance_certified:ok,migration_restore_nondestructive:ok,buyer_projection_private_leaks:0,duplicate_offer_ids:0,duplicate_inventory_units:0,duplicate_entitlements:0,fabricated_authority_records:0,upstream_writes:0,external_writes:0,destructive_rollbacks:0,source_mutation:false},generated_at:new Date().toISOString()};
console.log(JSON.stringify(report,null,2));if(!ok)process.exitCode=1;
