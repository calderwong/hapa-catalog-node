import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { CatalogOverwindSubscriber } from '../src/overwind-card-subscriber.mjs';

const id = local => `hapa-card:v1:${Buffer.from('hapa-catalog-node').toString('base64url')}:${Buffer.from(local).toString('base64url')}`;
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
