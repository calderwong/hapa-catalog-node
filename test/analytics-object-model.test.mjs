import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANALYTICS_OBJECT_MODEL_CONTRACT_ID, ANALYTICS_OBJECT_TYPES, validateAnalyticsObject } from '../src/domains/analytics/contracts.mjs';

const schema=JSON.parse(readFileSync(new URL('../docs/contracts/hapa.analytics-object-model.v1.schema.json',import.meta.url)));
const fixture=JSON.parse(readFileSync(new URL('../docs/contracts/examples/hapa.analytics-object-model.v1.example.json',import.meta.url)));
const hydrated=fixture.objects.map((object,index)=>({contract_id:ANALYTICS_OBJECT_MODEL_CONTRACT_ID,id:`hapa://analytics/${object.object_type}/example-${index+1}`,version:fixture.common.version,...object,truth:fixture.common.truth,freshness:fixture.common.freshness,lineage:fixture.common.lineage,authorization_context:fixture.common.authorization_context}));

test('analytics object-model schema is draft 2020-12 and covers all ten required types',()=>{
  assert.equal(schema.$schema,'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(schema.properties.object_type.enum,ANALYTICS_OBJECT_TYPES);
  assert.equal(schema.allOf.length,10);
});

test('every analytic object carries stable id, version, truth, freshness, lineage, and authorization context',()=>{
  assert.equal(hydrated.length,10);
  for(const object of hydrated){const result=validateAnalyticsObject(object);assert.deepEqual(result,{ok:true,errors:[]},`${object.object_type}: ${result.errors.join(', ')}`);assert.equal(object.authorization_context.decision_effect,'none');assert.match(object.id,/^hapa:\/\/analytics\//);}
});

test('each required object type has its interoperable specific fields',()=>{
  assert.deepEqual(hydrated.map(item=>item.object_type),ANALYTICS_OBJECT_TYPES);
  const visual=hydrated.find(item=>item.object_type==='visualization_spec');
  assert.deepEqual(visual.representation_twins,['visual','narrative','table','json','explain']);
  const query=hydrated.find(item=>item.object_type==='semantic_query');
  const cell=hydrated.find(item=>item.object_type==='result_cell');
  assert.equal(cell.query_ref,query.id.replace('/semantic_query/example-3','/query/stockout-risk'));
});

test('missing provenance or attempted authority fails validation',()=>{
  const missing=structuredClone(hydrated[0]);delete missing.lineage;assert.equal(validateAnalyticsObject(missing).ok,false);
  const authority=structuredClone(hydrated[0]);authority.authorization_context.decision_effect='execute';assert.match(validateAnalyticsObject(authority).errors.join(' '),/must not grant/);
});
