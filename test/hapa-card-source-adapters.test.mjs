import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parseMarkdownFrontmatter, readAvatarBuilderCardCatalog, readDevProtoCardCatalog } from '../src/domains/hapa-card-source-adapters.mjs';

test('frontmatter parser retains arrays, pointers, and colon-bearing values',()=>{
  const parsed=parseMarkdownFrontmatter('---\ntitle: "A: Card"\ncard_id: "card-1"\ntopics: ["A", "B"]\n---\n# Body');
  assert.equal(parsed.attributes.title,'A: Card');
  assert.deepEqual(parsed.attributes.topics,['A','B']);
  assert.match(parsed.body,/# Body/);
});

test('Dev Proto adapter emits deterministic products, pointer identity, typed media, and orphan quarantine',()=>{
  const root=mkdtempSync(join(tmpdir(),'hcat-dev-adapter-')),cards=join(root,'Cards'),media=join(root,'Media');mkdirSync(cards);mkdirSync(media);
  writeFileSync(join(cards,'alpha.md'),'---\ntitle: "Alpha"\ntype: hapa_dev_proto_card\ncard_id: "card-alpha"\ncard_type: "Rule"\nstate: "sorted"\ntopics: ["Hapa Protocol"]\n---\n## Why this card matters\nAlpha source truth.\n');
  writeFileSync(join(cards,'legacy-pointer.md'),'---\ntitle: Legacy Pointer\ntype: card-pointer\nstatus: deprecated-alias\n---\n# Legacy Pointer\n');
  writeFileSync(join(media,'alpha-image.md'),'---\ntitle: Alpha Image\ntype: hapa_dev_proto_media_card\ncard_id: "img-alpha"\nparent_card_id: "card-alpha"\nmedia_kind: "image"\nasset: "Assets/alpha.png"\n---\n');
  writeFileSync(join(media,'orphan-video.md'),'---\ntitle: Orphan\ntype: hapa_dev_proto_media_card\ncard_id: "video-orphan"\nparent_card_id: "missing"\nmedia_kind: "video"\nasset: "Assets/orphan.mp4"\n---\n');
  const result=readDevProtoCardCatalog({cardsRoot:cards,mediaRoot:media});
  assert.equal(result.summary.products,2);assert.equal(result.summary.accepted_media.image,1);assert.equal(result.summary.quarantined_media,1);
  assert.ok(result.products.some(record=>record.product.source_card_id.startsWith('pointer-legacy-pointer')));
  assert.equal(result.quarantine[0].reason_code,'missing_parent');
  assert.match(result.quarantine[0].suggested_remediation,/do not infer identity/i);
});

test('Avatar Builder adapter uses direct assets as typed inventory and preserves zero-stock Cards',()=>{
  const root=mkdtempSync(join(tmpdir(),'hcat-avatar-adapter-')),storePath=join(root,'avatar-store.json');
  writeFileSync(storePath,JSON.stringify({schemaVersion:'hapa.avatar-store.v1',teams:[{id:'team-one',title:'Team One',members:[{avatarId:'avatar-one'}]}],avatars:[
    {schemaVersion:'hapa.avatar-card.v1',id:'avatar-one',primaryName:'One',summary:'One summary',aliases:['Uno'],tags:['hero'],assets:[{id:'image-one',type:'image',uri:'/one.png',metadata:{mimeType:'image/png'}},{id:'video-one',type:'video',uri:'/one.mp4',metadata:{mimeType:'video/mp4'}}],slots:{}},
    {schemaVersion:'hapa.avatar-card.v1',id:'avatar-zero',primaryName:'Zero',summary:'Zero summary',aliases:[],tags:[],assets:[],slots:{}}
  ]}));
  const result=readAvatarBuilderCardCatalog({avatarStorePath:storePath});
  assert.equal(result.summary.products,2);assert.equal(result.summary.accepted_media.image,1);assert.equal(result.summary.accepted_media.video,1);assert.equal(result.summary.zero_inventory_products,1);assert.equal(result.summary.quarantined_media,0);
  assert.deepEqual(result.products.find(record=>record.product.source_card_id==='avatar-one').product.taxonomy.topics,['team-one']);
});
