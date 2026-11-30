import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { CatalogOverwindSubscriber } from '../src/overwind-card-subscriber.mjs';

const id = local => `hapa-card:v1:${Buffer.from('hapa-catalog-node').toString('base64url')}:${Buffer.from(local).toString('base64url')}`;
const avatarId = local => `hapa-card:v1:${Buffer.from('hapa-avatar-builder').toString('base64url')}:${Buffer.from(local).toString('base64url')}`;
const docs = [
  { card_id:id('commerce-product/hapa-card:a'),card_type:'catalog_commerce_product',title:'A',status:'active',revision:1,event_id:'e1',event_digest:'d1',ledger_position:3 },
  { card_id:id('commerce-product/hapa-card:b'),card_type:'catalog_commerce_product',title:'B',status:'active',revision:1,event_id:'e2',event_digest:'d2',ledger_position:3 },
  { card_id:id('governance/avatar'),card_type:'catalog_governance_avatar',title:'Gov',status:'active',revision:1,event_id:'e3',event_digest:'d3',ledger_position:3 }
];
const response = (body,status=200) => ({ok:status>=200&&status<300,status,json:async()=>body});

test('Catalog subscriber rebuilds append-only projection and uses Overwind candidates', async () => {
  const dir=mkdtempSync(path.join(os.tmpdir(),'hapa-catalog-overwind-'));
  const store=new CatalogStore(path.join(dir,'catalog.db'));
  const originalFetch=globalThis.fetch;
  const calls=[];
  globalThis.fetch=async(url,options={})=>{
    calls.push({url:String(url),options});
    const parsed=new URL(url);
    if(parsed.pathname.endsWith('/subscriptions/register')||parsed.pathname.endsWith('/subscriptions/ack'))return response({ok:true});
    if(parsed.pathname.endsWith('/subscriptions/deltas'))return response({head:3,items:[{cursor:3,event_id:'e3'}],has_more:false});
    if(parsed.pathname.endsWith('/cards/search')){
      const types=String(parsed.searchParams.get('types')||'').split(',').filter(Boolean);
      const selected=types.length?docs.filter(doc=>types.includes(doc.card_type)):docs;
      return response({ok:true,items:selected,total:selected.length,count:selected.length,next_cursor:null,as_of_watermark:3,origin_watermark:3,projection_watermarks:{'elasticsearch-card-index':3},consistency_state:'accelerated_current',serving_backend:'elasticsearch',facets:{card_type:{catalog_commerce_product:2,catalog_governance_avatar:1}}});
    }
    return response({ok:true,card:docs[0],envelope:{schema:'hapa.card.envelope.v1'},revision:1,origin_watermark:3});
  };
  const subscriber=new CatalogOverwindSubscriber(store,{token:'token'});
  try{
    const before=subscriber.commerceCounts();
    subscriber.rememberEvents([{event_id:'historic-tombstone',card_id:docs[0].card_id,event_type:'card.tombstoned',cursor:1,event:{revision:{resulting:2},digests:{event:'historic-digest'}}}]);
    const rebuilt=await subscriber.rebuild();
    assert.equal(rebuilt.total,3);
    assert.deepEqual(rebuilt.counts,{catalog_commerce_product:2,catalog_governance_avatar:1});
    assert.deepEqual(rebuilt.preserved,before);
    assert.equal(Number(store.db.prepare('SELECT count(*) n FROM overwind_card_projection_events WHERE event_id=?').get('historic-tombstone').n),1);
    let hydratedIds=null;
    const search=await subscriber.searchProducts({q:'A',limit:2},ids=>{hydratedIds=ids;return{ok:true,items:ids.map(product_id=>({product_id})),facets:{}};});
    assert.deepEqual(hydratedIds,['hapa-card:a','hapa-card:b']);
    assert.equal(search.candidate_backend,'overwind-elasticsearch');
    assert.equal(search.as_of_watermark,3);
    await subscriber.comment(docs[0].card_id,{origin_node:'hapa-catalog-node'});
    assert.equal(calls.at(-1).options.headers['x-hapa-origin-node'],'hapa-catalog-node');
    globalThis.fetch=async()=>{throw new Error('offline drill');};
    const fallback=await subscriber.searchProducts({limit:2},ids=>({ok:true,items:ids.map(product_id=>({product_id})),facets:{}}));
    assert.equal(fallback.truth_state,'local-stale');
    assert.equal(fallback.fallback_policy.reversible,true);
    assert.deepEqual(subscriber.commerceCounts(),before);
  }finally{
    globalThis.fetch=originalFetch;
    store.close();
    rmSync(dir,{recursive:true,force:true});
  }
});

test('Catalog projects one exact Stargate Context head as source-only and quarantines unsafe authority', () => {
  const dir=mkdtempSync(path.join(os.tmpdir(),'hapa-catalog-stargate-'));
  const store=new CatalogStore(path.join(dir,'catalog.db'));
  const subscriber=new CatalogOverwindSubscriber(store,{token:'token'});
  const before=subscriber.commerceCounts();
  const cardId=avatarId('tarot-stargate-context:demo');
  const authoritative={
    id:'tarot-stargate-context:demo',title:'Build Week Return Card',tarotMainType:'stargate_context',
    stargateContext:{schemaVersion:'hapa.stargate-context-card.v1',connectionPolicy:'requires-fresh-gate-pass',contextDigest:'safe-commitment',gate:{addressRedacted:'hapa-gate:v1:abc…xyz'},formation:{members:[{position:0,cardId:'card-a'},{position:1,cardId:'card-b'}]}}
  };
  const document={card_id:cardId,card_type:'stargate_context',title:authoritative.title,status:'active',revision:1,event_id:'stargate-event-1',event_digest:'sha256:event-one',ledger_position:11,envelope:{content:{authoritative}}};
  try {
    subscriber.rememberDocuments([document],11);
    const exact=subscriber.statusForCard(cardId,1);
    assert.equal(exact.state,'catalog_indexed');
    assert.equal(exact.indexed_revision,1);
    assert.equal(exact.identity.second_card_head_created,false);
    assert.deepEqual(exact.commerce,{eligibility:'not_inferred',source_only:true,offer_count:0,sellable:false});
    assert.deepEqual(subscriber.commerceCounts(),before);
    assert.equal(subscriber.statusForCard(cardId,2).state,'revision_mismatch');
    subscriber.rememberDocuments([{...document,revision:2,event_id:'stargate-event-2',event_digest:'sha256:event-two',ledger_position:12,title:'Build Week Return Card r2'}],12);
    const pinned=subscriber.statusForCard(cardId,1);
    assert.equal(pinned.state,'catalog_indexed');
    assert.equal(pinned.indexed_revision,1);
    assert.equal(pinned.source_head_revision,2);
    assert.equal(pinned.newer_revision_available,true);
    assert.equal(subscriber.localRevisionDocument(cardId,1).title,'Build Week Return Card');
    assert.equal(subscriber.localRevisionDocument(cardId,2).title,'Build Week Return Card r2');
    subscriber.rememberDocuments([{...document,card_id:avatarId('tarot-stargate-context:unsafe'),event_id:'unsafe-1',envelope:{content:{authoritative:{...authoritative,gatePass:'secret'}}}}],12);
    assert.equal(subscriber.statusForCard(avatarId('tarot-stargate-context:unsafe'),1).state,'quarantined');
  } finally {
    store.close();
    rmSync(dir,{recursive:true,force:true});
  }
});

test('Catalog rebuild hydrates a Stargate search projection before applying its security gate', async () => {
  const dir=mkdtempSync(path.join(os.tmpdir(),'hapa-catalog-stargate-rebuild-'));
  const store=new CatalogStore(path.join(dir,'catalog.db'));
  const originalFetch=globalThis.fetch;
  const cardId=avatarId('tarot-stargate-context:rebuild');
  const authoritative={
    id:'tarot-stargate-context:rebuild',title:'Hydrated Return Card',tarotMainType:'stargate_context',
    stargateContext:{schemaVersion:'hapa.stargate-context-card.v1',connectionPolicy:'requires-fresh-gate-pass',contextDigest:'safe-commitment',gate:{addressRedacted:'hapa-gate:redacted'},formation:{members:[{position:0,cardId:'card-a'},{position:1,cardId:'card-b'}]}}
  };
  const projected={card_id:cardId,card_type:'stargate_context',title:authoritative.title,status:'active',revision:1,event_id:'stargate-rebuild-1',event_digest:'sha256:rebuild-one',ledger_position:41};
  const calls=[];
  globalThis.fetch=async(url)=>{
    const parsed=new URL(url);calls.push(parsed.pathname);
    if(parsed.pathname.endsWith('/subscriptions/register')||parsed.pathname.endsWith('/subscriptions/ack'))return response({ok:true});
    if(parsed.pathname.endsWith('/subscriptions/deltas'))return response({head:41,items:[{cursor:41,event_id:projected.event_id}],has_more:false});
    if(parsed.pathname.endsWith('/cards/search'))return response({ok:true,items:[projected],next_cursor:null,as_of_watermark:41});
    if(parsed.pathname.endsWith(`/v1/cards/${encodeURIComponent(cardId)}`))return response({ok:true,card:projected,envelope:{content:{authoritative}}});
    return response({error:'unexpected request'},404);
  };
  const subscriber=new CatalogOverwindSubscriber(store,{token:'token'});
  try {
    const rebuilt=await subscriber.rebuild();
    assert.equal(rebuilt.total,1);
    assert.ok(calls.some(pathname=>pathname.endsWith(`/v1/cards/${encodeURIComponent(cardId)}`)),'the authoritative envelope is fetched before projection');
    assert.equal(subscriber.statusForCard(cardId,1).state,'catalog_indexed');
    assert.equal(store.db.prepare('SELECT count(*) n FROM overwind_card_projection_quarantine').get().n,0);
  } finally {
    globalThis.fetch=originalFetch;
    store.close();
    rmSync(dir,{recursive:true,force:true});
  }
});
