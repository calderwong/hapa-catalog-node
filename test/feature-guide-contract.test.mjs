import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');

test('.hapaCatalog feature guide covers the product and is integrated into navigation',async()=>{
  const [markdown,printable,index,app,styles]=await Promise.all([
    read('docs/HAPA_CATALOG_FEATURE_GUIDE.md'),read('docs/hapa-catalog-feature-guide.html'),read('web/index.html'),read('web/app.js'),read('web/styles.css')
  ]);
  for(const concept of ['Storefront','Avatar','Item','Scene','Tarot','Hell Week','Deck','Equip','lineage','forging','Control Tower','Query Studio','Data Health','authority']) assert.match(markdown,new RegExp(concept,'i'));
  assert.match(printable,/<title>\.hapaCatalog Feature Guide<\/title>/);
  for(const id of ['start','features','storefront','operator','analytics','truth','keys']) assert.match(printable,new RegExp(`id="${id}"`));
  assert.match(index,/data-view="guide"/);
  assert.match(app,/guide: 'Help · Feature Guide'/);
  assert.match(app,/const HAPA_CATALOG_GUIDE_SECTIONS/);
  assert.equal((app.match(/id:'(?:start|card-model|storefront|build|commerce|catalog-ops|planning|analytics|agents-governance|health-safety)'/g)||[]).length,10);
  assert.match(app,/hapa-catalog-feature-guide\.html/);
  assert.match(app,/HAPA_CATALOG_FEATURE_GUIDE\.md/);
  assert.match(styles,/\.feature-guide/);
  assert.match(app,/Context changes presentation, not permission/);
});
