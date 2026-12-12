import assert from'node:assert/strict';import{mkdtempSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import test from'node:test';import{CatalogStore}from'../src/store.mjs';import{PROVIDER_CONFORMANCE_CASES,certificationFixtures,createCardProviderConformanceStore}from'../src/domains/card-provider-conformance.mjs';
const providers=['authority','mirror','projection','archive','evidence'].map((role,index)=>({schema_version:'hapa.card-provider.v1',provider_id:`provider:${role}`,owner:`owner:${role}`,source_role:role,adapter:{version:`1.${index}.0`},entities:[{schema:`schema:${role}`,version:'1.0.0'}]}));const setup=()=>{const store=new CatalogStore(join(mkdtempSync(join(tmpdir(),'hcat-provider-cert-')),'db.sqlite'));return{store,ops:createCardProviderConformanceStore(store)}};
test('every provider role passes all nine governed conformance fixtures',()=>{const{store,ops}=setup();try{for(const provider of providers){const result=ops.certify(provider,certificationFixtures(provider.provider_id),{created_at:'2026-07-10T00:00:00.000Z'});assert.equal(result.ok,true);assert.equal(result.cases.length,9);assert.ok(result.cases.every(row=>row.passed));assert.equal(result.privacy_safe_signal,true)}assert.equal(ops.list().length,5);assert.equal(ops.certifications().flatMap(row=>row.cases).length,45);assert.deepEqual(new Set(ops.list().map(row=>row.source_role)),new Set(['authority','mirror','projection','archive','evidence']))}finally{store.close()}});
test('breaking schema and leaked private payload fail certification without leaking signal values',()=>{const{store,ops}=setup();try{const fixtures=certificationFixtures('provider:authority');fixtures.find(row=>row.case_id==='breaking_schema').disposition='accepted';fixtures.find(row=>row.case_id==='private_field_leak').emitted_payload={operatorNotes:'private',path:'/Users/private/a'};const result=ops.certify(providers[0],fixtures);assert.equal(result.ok,false);assert.equal(result.failed_count,2);assert.equal(ops.get('provider:authority').health_state,'degraded');assert.doesNotMatch(JSON.stringify(ops.signals()),/operatorNotes|\/Users\/|private\/a/)}finally{store.close()}});
test('watermark, drift, lag, outage, and recovery preserve last-known-good', () => {
  const {store, ops} = setup();
  // Signals deduplicate identical events at the same instant. Give each
  // observation a distinct fixture timestamp even on a fast runner.
  const at = second => ({created_at: `2026-07-10T00:00:0${second}.000Z`});
  try {
    ops.certify(providers[1], certificationFixtures('provider:mirror'), at(0));
    const healthy = ops.observe('provider:mirror', {watermark: 'cursor:10', replay_lag: 0}, at(1));
    assert.equal(healthy.provider.health_state, 'healthy');
    const outage = ops.observe('provider:mirror', {outage: true, replay_lag: 7}, at(2));
    assert.equal(outage.provider.freshness_state, 'stale');
    assert.equal(outage.provider.last_known_good.status, 'served_stale');
    const recovery = ops.observe('provider:mirror', {watermark: 'cursor:17', replay_lag: 0, freshness_state: 'fresh'}, at(3));
    assert.equal(recovery.provider.health_state, 'healthy');
    assert.equal(recovery.provider.last_known_good.watermark, 'cursor:17');
    assert.equal(ops.signals('provider:mirror').length, 4);
  } finally {
    store.close();
  }
});
test('quarantine rejects private payloads and release remains governed',()=>{const{store,ops}=setup();try{ops.certify(providers[2],certificationFixtures('provider:projection'));assert.equal(ops.quarantine({provider_id:'provider:projection',record_ref:'record:one',reason_code:'schema_drift',evidence_ref:'evidence:one',raw_payload:{secret:'no'}}).error_code,'private_payload_rejected');const row=ops.quarantine({provider_id:'provider:projection',record_ref:'record:one',reason_code:'schema_drift',evidence_ref:'evidence:one'});assert.equal(row.ok,true);assert.equal(ops.release(row.id,{actor:'operator'}).error_code,'actor_and_reason_required');assert.equal(ops.release(row.id,{actor:'operator',reason:'Provider recertified'}).status,'released');assert.equal(ops.quarantineRows('provider:projection')[0].status,'released')}finally{store.close()}});
test('fixture vocabulary is closed over required failure classes',()=>{assert.deepEqual(PROVIDER_CONFORMANCE_CASES,['breaking_schema','private_field_leak','identity_conflict','tombstone','duplicate','replay','revoked_evidence','outage','last_known_good_recovery'])});
