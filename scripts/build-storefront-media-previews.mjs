#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createCore } from '../src/catalog-core.mjs';
import { reconcileStorefrontMediaReadiness, setStorefrontMediaDerivative } from '../src/domains/storefront-media-readiness.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const index=args.indexOf(name); return index<0?fallback:args[index+1]; };
const perProduct = Math.max(1, Math.min(4, Number(flag('--per-product', 1))));
const max = Math.max(1, Number(flag('--limit', 200)));
const force = args.includes('--force');
const core = createCore();
let generated = 0;
let reused = 0;
let failed = 0;
try {
  reconcileStorefrontMediaReadiness(core.store, { force: false });
  const output = join(dirname(core.store.dbPath), 'storefront-media', 'previews');
  mkdirSync(output, { recursive: true });
  const rows = core.store.db.prepare(`SELECT r.media_id,r.product_id,r.resolved_path,r.preview_path,r.poster_path,r.attributes
    FROM card_media_readiness r WHERE r.media_type='video' AND r.accessible=1
    ORDER BY r.product_id,CASE WHEN json_extract(r.attributes,'$.duration') BETWEEN 4 AND 12 THEN 0 ELSE 1 END,r.media_id`).all();
  const selected=[];const counts=new Map();
  for(const row of rows){const count=counts.get(row.product_id)||0;if(count>=perProduct)continue;counts.set(row.product_id,count+1);selected.push(row);if(selected.length>=max)break;}
  for(const row of selected){
    const token=createHash('sha256').update(row.media_id).digest('hex').slice(0,20);
    const preview=join(output,`${token}.preview.mp4`);const poster=join(output,`${token}.poster.jpg`);
    if(!force&&existsSync(preview)&&existsSync(poster)){setStorefrontMediaDerivative(core.store,row.media_id,{previewPath:preview,posterPath:poster});reused++;continue;}
    const posterRun=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-ss','0.2','-i',row.resolved_path,'-frames:v','1','-vf','scale=min(720\\,iw):-2',poster],{encoding:'utf8'});
    const previewRun=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',row.resolved_path,'-t','6','-an','-vf','scale=min(540\\,iw):-2','-c:v','libx264','-preset','veryfast','-crf','28','-movflags','+faststart',preview],{encoding:'utf8'});
    if(posterRun.status===0&&previewRun.status===0&&existsSync(preview)&&existsSync(poster)){setStorefrontMediaDerivative(core.store,row.media_id,{previewPath:preview,posterPath:poster});generated++;}
    else {failed++;process.stderr.write(`Preview failed for ${row.media_id}: ${posterRun.stderr||previewRun.stderr||'ffmpeg error'}\n`);}
  }
  console.log(JSON.stringify({ok:failed===0,output,selected:selected.length,products:counts.size,generated,reused,failed,policy:{per_product:perProduct,max,preview_seconds:6,audio:'removed',source_mutated:false}},null,2));
  if(failed)process.exitCode=1;
} finally { core.close(); }
