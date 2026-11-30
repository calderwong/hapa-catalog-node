import test from 'node:test';
import assert from 'node:assert/strict';
import { CARD_ELIGIBILITY_STATES, evaluateCardCommerceEligibility, normalizeCardEligibility } from '../src/domains/card-commerce-eligibility.mjs';

const base={card_ref:'hapa://card/avatar/forecast-friend',states:{discoverable:true,offer_eligible:true},compatibility:{equip_slots:['forecast-advisor'],bundle_refs:['deck:planning']},discovery:{title:'Forecast Friend',form:'avatar',source_ref:'hapa://source/avatar-builder/forecast-friend'}};
const policy={id:'hapa.card-offer-policy',version:1};
const evidence={rights:{rights_owner_ref:'hapa://party/the-hapa-protocol',evidence_ref:'hapa://evidence/rights/1'},parties:Object.fromEntries(['brand','manufacturer','distributor','seller'].map(role=>[role,{party_ref:'hapa://party/the-hapa-protocol',evidence_ref:`hapa://evidence/${role}/1`}])),fulfillment:{mode:'digital_entitlement',delivery_semantics:'idempotent_local_test_entitlement'},truth:{class:'fixture_reference'}};

test('all seven Card states are independent and source discovery defaults safely',()=>{
  const source=normalizeCardEligibility({card_ref:'hapa://card/source/new'});
  assert.equal(source.states.source_only,true);
  assert.equal(source.states.offer_eligible,false);
  const all=normalizeCardEligibility({...base,states:Object.fromEntries(CARD_ELIGIBILITY_STATES.map(key=>[key,true]))});
  assert.deepEqual(Object.keys(all.states),CARD_ELIGIBILITY_STATES);
  assert.equal(Object.values(all.states).every(Boolean),true);
});

test('discovery and compatibility never create an offer without explicit eligibility evidence',()=>{
  const result=evaluateCardCommerceEligibility({...base,states:{discoverable:true,equip_only:true,bundle_included:true}});
  assert.equal(result.eligible,false);
  assert.equal(result.offer_preview,null);
  assert.ok(result.reasons.includes('state_not_offer_eligible'));
  assert.equal(result.browse_projection.useful_without_offer,true);
  assert.equal(result.build_projection.useful_without_offer,true);
  assert.deepEqual(result.build_projection.equip_slots,['forecast-advisor']);
});

test('versioned policy, rights, parties, fulfillment, and truth are all required',()=>{
  const missing=evaluateCardCommerceEligibility({...base,policy:{},evidence:{}});
  for(const reason of ['missing_versioned_policy','missing_rights_evidence','missing_brand_evidence','missing_manufacturer_evidence','missing_distributor_evidence','missing_seller_evidence','missing_fulfillment_semantics','missing_offer_truth_label'])assert.ok(missing.reasons.includes(reason));
  assert.equal(missing.offer_preview,null);
});

test('fully evidenced offer eligibility yields a preview but performs no write',()=>{
  const result=evaluateCardCommerceEligibility({...base,policy,evidence});
  assert.equal(result.eligible,true);
  assert.equal(result.offer_preview.status,'preview_only_requires_governed_offer_write');
  assert.equal(result.offer_preview.parties.seller,'hapa://party/the-hapa-protocol');
  assert.equal(result.authority_effect,'none');
  assert.equal(result.external_writes,0);
});

test('unavailable and owned remain independent from offer eligibility',()=>{
  const unavailable=evaluateCardCommerceEligibility({...base,states:{offer_eligible:true,unavailable:true,owned:true},policy,evidence});
  assert.equal(unavailable.card.states.owned,true);
  assert.equal(unavailable.card.states.unavailable,true);
  assert.equal(unavailable.eligible,false);
  assert.ok(unavailable.reasons.includes('state_unavailable'));
  assert.equal(unavailable.browse_projection.useful_without_offer,true);
});
