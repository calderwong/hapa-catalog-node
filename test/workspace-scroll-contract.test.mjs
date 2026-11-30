import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('desktop shell exposes independent bounded scroll regions',async()=>{
  const css=await readFile(new URL('../web/styles.css',import.meta.url),'utf8');
  assert.match(css,/@media \(min-width: 981px\)/);
  assert.match(css,/body:not\(\[data-view="storefront"\]\) \{\s*overflow: hidden;/);
  assert.match(css,/grid-template-rows: auto auto auto minmax\(0, 1fr\)/);
  assert.match(css,/body:not\(\[data-view="storefront"\]\) \.sidebar \{[\s\S]*?overflow-y: auto;/);
  assert.match(css,/body:not\(\[data-view="storefront"\]\) \.list-panel,[\s\S]*?grid-template-rows: auto minmax\(0, 1fr\)/);
  assert.match(css,/body:not\(\[data-view="storefront"\]\) \.list,[\s\S]*?height: auto;[\s\S]*?min-height: 0;[\s\S]*?overflow: auto;/);
});
