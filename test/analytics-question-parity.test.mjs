import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createCore} from '../src/catalog-core.mjs';
import {startServer} from '../src/server.mjs';

const authorization={actor_ref:'hapa://actor/question-tester',tenant_id:'tenant:hapa',allowed_tenants:['tenant:hapa'],permissions:['analytics:read'],policy_version:'analytics-question-v1'};
const question={question:'Show available stock by product and location in west for the last 30 days compared with prior period',as_of:'2026-07-11T12:00:00Z',authorization};
const options=()=>{const root=mkdtempSync(join(tmpdir(),'hcat-question-parity-'));return{root:process.cwd(),dataDir:join(root,'data'),artifactDir:join(root,'artifacts'),token:'question-parity'}};

test('core and agent ask expose the identical grounded preview without writes',()=>{const core=createCore(options());try{const direct=core.analyticsCompileQuestion(question),agent=core.analyticsAgentExecute('ask',question);assert.equal(direct.ok,true);assert.equal(agent.query_fingerprint,direct.query_fingerprint);assert.deepEqual(agent.interpreted,direct.interpreted);assert.equal(agent.plan.statement.read_only,true);assert.deepEqual(agent.effects,{business_writes:0,configuration_writes:0,external_writes:0});assert.ok(core.analyticsAgentTools().actions.some(action=>action.id==='ask'));}finally{core.close()}});

test('HTTP compile and cited answer preserve fingerprint and typed citation refusal',async()=>{const handle=await startServer({...options(),port:0});const headers={Authorization:'Bearer question-parity','Content-Type':'application/json'};try{const compiled=await fetch(`${handle.url}/v1/analytics/questions/compile`,{method:'POST',headers,body:JSON.stringify(question)}).then(response=>response.json());assert.equal(compiled.ok,true);const denied=await fetch(`${handle.url}/v1/analytics/questions/answer`,{method:'POST',headers,body:JSON.stringify({compilation:compiled,narrative:'Seven units.',cell_ids:[]})});assert.equal(denied.status,400);assert.equal((await denied.json()).error.code,'citations_required');const answer=await fetch(`${handle.url}/v1/analytics/questions/answer`,{method:'POST',headers,body:JSON.stringify({compilation:compiled,narrative:'Seven units are available.',cell_ids:['analytic-cell:available:west']})}).then(response=>response.json());assert.equal(answer.query_fingerprint,compiled.query_fingerprint);assert.equal(answer.citations[0].cell_id,'analytic-cell:available:west');}finally{handle.server.closeAllConnections?.();handle.server.close();handle.core.close()}});

test('CLI ask uses the same contract and fingerprint',()=>{const config=options(),file=join(config.dataDir,'question.json');mkdirSync(config.dataDir,{recursive:true});writeFileSync(file,JSON.stringify(question));const run=spawnSync(process.execPath,['bin/hapa-catalog.mjs','analytics','ask','--file',file,'--data-dir',config.dataDir,'--artifact-dir',config.artifactDir],{cwd:process.cwd(),encoding:'utf8',env:{...process.env,HAPA_CATALOG_TOKEN:'question-parity'}});assert.equal(run.status,0,run.stderr);const output=JSON.parse(run.stdout);assert.equal(output.ok,true);assert.equal(output.contract_id,'hapa.analytics-grounded-question.v1');assert.equal(output.interpreted.metric.id,'hapa://analytics/metric/available-units');assert.equal(output.plan.statement.read_only,true)});
