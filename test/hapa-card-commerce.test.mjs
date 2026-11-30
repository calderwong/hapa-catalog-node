import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { importGeneratedHapaCardCatalog, loadGeneratedHapaCardCatalog, validateGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';
import { getHapaCardCatalogProduct, hapaCardInventoryOverview, searchHapaCardCatalog } from '../src/domains/hapa-card-catalog-query.mjs';

const ownerCatalog = {
  skip: existsSync('SOURCE_PACKAGE.md') && !existsSync('data/generated/hapa-card-catalog/manifest.json')
    && 'Requires the generated catalog from the owning checkout',
};


test('Card commerce contract schemas are readable', () => {
  for(const name of ['hapa.card-catalog-product.v1','hapa.card-commerce-offer.v1','hapa.card-commerce-parties.v1','hapa.card-media-inventory.v1','hapa.card-product-group.v1','hapa.card-taxonomy.v1'])assert.doesNotThrow(()=>JSON.parse(readFileSync(`docs/contracts/${name}.schema.json`,'utf8')));
});

test('generated Card commerce contracts and artifact counts match the accepted source census', ownerCatalog,()=>{
  const catalog=loadGeneratedHapaCardCatalog();
  const validation=validateGeneratedHapaCardCatalog(catalog);assert.equal(validation.ok,true);
  assert.equal(catalog.products.length,2021);assert.equal(catalog.offers.length,4042);assert.equal(catalog.inventory.reduce((sum,row)=>sum+row.pool.total_units,0),7915);
});

test('dry-run, repeat import, multi-offer parties, inventory, groups, and query facets remain idempotent', ownerCatalog,()=>{
  const catalog=loadGeneratedHapaCardCatalog();
  const store=new CatalogStore(join(mkdtempSync(join(tmpdir(),'hcat-commerce-')),'catalog.db'));
  try{
    assert.equal(importGeneratedHapaCardCatalog(store,catalog,{dryRun:true}).committed,false);
    const first=importGeneratedHapaCardCatalog(store,catalog);const second=importGeneratedHapaCardCatalog(store,catalog);
    assert.equal(first.ok,true);assert.deepEqual(second.counts,first.counts);
    const red=getHapaCardCatalogProduct(store,'HCARD-AVATAR-RED-REAPER');assert.equal(red.item.offers.length,2);assert.equal(red.item.inventory.total,269);
    assert.match(red.item.primary_media?.url||'',/^\/v1\/storefront\/media\/.+\?variant=preview$/);
    const withoutThumbnails=searchHapaCardCatalog(store,{limit:60});assert.equal(Object.hasOwn(withoutThumbnails.items[0],'primary_media'),false);
    const withThumbnails=searchHapaCardCatalog(store,{limit:60,include_thumbnail:true});assert.equal(withThumbnails.items.length,60);
    const thumbnailDescriptors=withThumbnails.items.map(item=>item.primary_media).filter(Boolean);assert.ok(thumbnailDescriptors.length>0);assert.ok(thumbnailDescriptors.length<60);
    for(const thumbnail of thumbnailDescriptors){assert.deepEqual(Object.keys(thumbnail).sort(),['attributes','media_id','media_type','mime_type','observed_at','poster_url','preview_state','readiness_state','url']);assert.match(thumbnail.url,/^\/v1\/storefront\/media\/.+\?variant=preview$/);assert.deepEqual(Object.keys(thumbnail.attributes).sort(),['duration_seconds','height','orientation','width']);assert.doesNotMatch(JSON.stringify(thumbnail),/source_path|resolved_path|preview_path|poster_path|\/Users\//);}
    const repeated=searchHapaCardCatalog(store,{limit:60,include_thumbnail:'true'});assert.deepEqual(repeated.items.map(item=>item.primary_media?.media_id||null),withThumbnails.items.map(item=>item.primary_media?.media_id||null));
    for(const offer of red.item.offers){assert.equal(new Set(Object.values(offer.parties)).size,1);assert.deepEqual(Object.keys(offer.parties).sort(),['brand','distributor','manufacturer','seller']);assert.equal(offer.price.truth_status,'fixture_reference');}
    const inventory=hapaCardInventoryOverview(store);assert.equal(inventory.totals.total,7915);assert.equal(inventory.offer_pool_references.offer_count,4042);assert.equal(inventory.offer_pool_references.distinct_pool_count,2021);
    const avatar=searchHapaCardCatalog(store,{source_family:'hapa_avatar_builder',limit:100});assert.equal(avatar.total,74);assert.equal(avatar.facets.stock_state.out_of_stock,1);
  }finally{store.close();}
});

test('failed commerce import rolls back to the complete accepted projection', ownerCatalog,()=>{
  const catalog=loadGeneratedHapaCardCatalog();
  const store=new CatalogStore(join(mkdtempSync(join(tmpdir(),'hcat-rollback-')),'catalog.db'));
  try{
    assert.equal(importGeneratedHapaCardCatalog(store,catalog).ok,true);const before=store.summary();
    const bad=structuredClone(catalog);bad.inventory[0].units.push({...bad.inventory[0].units[0]});
    const failed=importGeneratedHapaCardCatalog(store,bad);const after=store.summary();
    assert.equal(failed.ok,false);assert.equal(failed.committed,false);
    for(const key of ['products','skus','card_media_units','card_offers','card_offer_party_assignments','card_product_group_memberships'])assert.equal(after[key],before[key]);
    assert.equal(store.db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  }finally{store.close();}
});
