import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLivingCardDossier, livingCardForm, LIVING_CARD_FORMS } from '../src/domains/living-card-dossier.mjs';

const fixtures = [
  ['avatar',{name:'Nami Avatar',semantic_type:'Avatar'}],
  ['item',{name:'NeonBlade Relic',semantic_type:'Item'}],
  ['scene',{name:'Trellis Arrival',semantic_type:'Scene'}],
  ['tarot',{name:'The Signal',semantic_type:'Tarot Card'}],
  ['hell_week',{name:'Hell Week Day 3',source_family:'hapa_dev_proto'}],
  ['set_deck',{name:'Starter Capability Deck',semantic_type:'Deck'}],
  ['song',{name:'Hyperframes Song',semantic_type:'Song'}],
  ['unknown',{name:'Unclassified Root Card'}]
];

test('every required source form selects a stable source-native chapter scaffold', () => {
  assert.deepEqual(fixtures.map(([,card]) => livingCardForm(card)), LIVING_CARD_FORMS);
  for (const [form, card] of fixtures) {
    const dossier = buildLivingCardDossier({product_id:`card:${form}`,...card});
    assert.equal(dossier.identity.form, form);
    assert.ok(dossier.chapters.length >= 3);
  }
});

test('lineage, history, assets, hardpoints, memberships, and commerce remain typed and truth-bearing', () => {
  const dossier = buildLivingCardDossier({
    product_id:'card:avatar', name:'Nami', semantic_type:'Avatar', parent_id:'card:root',
    skills:['navigation','memory'], hardpoints:['hand:right'], memberships:['deck:starter'],
    history:[{id:'forge:1',at:'2026-07-10T00:00:00Z',action:'forged',truth_class:'provider_fact'}],
    media:[{media_id:'asset:portrait',media_type:'image',provenance:{truth_status:'provider_fact'}},{media_id:'asset:loop',media_type:'video',parent_asset_id:'asset:portrait',provenance:{truth_status:'derived_asset'}}],
    offers:[{offer_id:'offer:1',availability:{status:'available'}}]
  },{relationships:[{type:'forged_from',source:'card:avatar',target:'card:root',truth_class:'provider_fact'}]});
  assert.equal(dossier.identity.parent.state,'resolved');
  assert.equal(dossier.lineage.edges[0].type,'forged_from');
  assert.equal(dossier.assets.branches,1);
  assert.equal(dossier.compatibility.state,'observed');
  assert.equal(dossier.commerce.state,'eligible_offer_observed');
  assert.equal(dossier.truth.mixed,true);
});

test('root, missing arrays, unresolved history, and not-applicable commerce fail visibly instead of inventing claims', () => {
  const dossier=buildLivingCardDossier({product_id:'card:root',name:'Root'});
  assert.equal(dossier.identity.parent.state,'no_parent');
  assert.equal(dossier.lineage.state,'no_typed_edges_observed');
  assert.equal(dossier.chronology.state,'history_not_observed');
  assert.equal(dossier.compatibility.state,'compatibility_not_observed');
  assert.equal(dossier.commerce.state,'not_commerce_projected');
  assert.deepEqual(dossier.effects,{source_mutated:false,external_writes:0});
});
