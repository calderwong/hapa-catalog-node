import assert from 'node:assert/strict';
import test from 'node:test';
import { CARD_MULTIVERSE_QUERY_AXES, cardMultiverseQueryContract, cardQueryError, parseCardQuery, queryHapaCardMultiverse, serializeCardQuery } from '../src/domains/hapa-card-multiverse-query.mjs';

const cards=[
 {id:'card:avatar:red',title:'Red Reaper',product_class:'avatar_card',source:{family:'hapa_avatar_builder',schema_kind:'hapa.avatar-card.v2'},classification:{semantic_type:'avatar'},canon:{state:'soft'},formation:{state:'formed'},forge:{run_id:'run:red'},collections:{source_sets:['set:avatar'],buyer_decks:['deck:starter']},hardpoints:['avatar:lead'],relationships:[{type:'forged_from'}],history:{events:[{event_type:'forge_run'}]},media:[{role:'hero'}],offers:[{id:'offer:red'}],stock_state:'in_stock'},
 {id:'card:item:blade',title:'Blade',product_class:'item_card',source:{family:'hapa_avatar_builder',schema_kind:'hapa.item-card.v2'},classification:{semantic_type:'item'},canon:{status:'unauthorized'},formation:{state:'scaffold'},absence_states:{run:'unresolved'},collections:{source_sets:['set:item']},hardpoints:['hand:right'],relationships:[{type:'equips'}],history_types:['source_revision'],media:[{media_role:'turntable'}],compatibility:[{slot_id:'hand:right'}],stock_state:'out_of_stock'},
 {id:'card:scene:moon',title:'Moon Gate',product_class:'scene_card',source:{family:'hapa_scene_world',schema_kind:'hapa.scene-card.v1'},classification:{semantic_type:'scene'},canon:{state:'hard'},formation:{status:'unsupported'},collections:{source_sets:['world:moon']},relationships:[],media:[],absence_states:{history:'missing',commerce_state:'not_applicable'}}
];

test('all required source-aware axes filter together with reconciled counts',()=>{
 const result=queryHapaCardMultiverse(cards,{source:'hapa_avatar_builder',schema_kind:'hapa.avatar-card.v2',semantic_type:'avatar',canon:'soft',formation:'formed',run:'run:red',collection:'deck:starter',hardpoint:'avatar:lead',relationship:'forged_from',history:'forge_run',media_role:'hero',commerce_state:'in_stock'});
 assert.equal(result.total,1);assert.equal(result.items[0].id,'card:avatar:red');assert.equal(CARD_MULTIVERSE_QUERY_AXES.length,12);assert.ok(Object.values(result.facets).every(facet=>facet.reconciled));assert.equal(result.external_writes,0);
});

test('absence states remain distinct, filterable, and error-safe',()=>{
 assert.equal(queryHapaCardMultiverse(cards,{canon:'unauthorized'}).items[0].id,'card:item:blade');
 assert.equal(queryHapaCardMultiverse(cards,{run:'unresolved'}).items[0].id,'card:item:blade');
 assert.equal(queryHapaCardMultiverse(cards,{hardpoint:'not_applicable'}).items[0].id,'card:scene:moon');
 assert.equal(queryHapaCardMultiverse(cards,{formation:'unsupported'}).items[0].id,'card:scene:moon');
 for(const kind of ['missing','not_applicable','unresolved','unauthorized','unsupported'])assert.equal(cardQueryError(kind).error.kind,kind);
});

test('canonical deep links round-trip every facet, route, and resident selection exactly',()=>{
 const input={q:'red gate',source:'hapa_avatar_builder',semantic_type:'avatar,item',canon:'soft',hardpoint:'avatar:lead',view:'list',selected:'card:avatar:red'};
 const href=serializeCardQuery(input);const restored=parseCardQuery(href);assert.equal(serializeCardQuery(restored),href);assert.equal(restored.selected,'card:avatar:red');assert.equal(restored.view,'list');
 const result=queryHapaCardMultiverse(cards,restored);assert.equal(result.canonical_href,href);assert.equal(result.selection_state,'unresolved');
});

test('static truth distinguishes dynamic, source-only, and equip-only behavior',()=>{
 const result=queryHapaCardMultiverse(cards);assert.equal(result.items.find(card=>card.id==='card:avatar:red').static_behavior,'dynamic_available');assert.equal(result.items.find(card=>card.id==='card:item:blade').static_behavior,'equip_only');assert.equal(result.items.find(card=>card.id==='card:scene:moon').static_behavior,'source_only');assert.equal(result.static_truth.mode,'read_only');assert.equal(cardMultiverseQueryContract().external_writes,0);
});
