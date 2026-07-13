#!/usr/bin/env node
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'hapa-storefront-static-'));
const core = createCore({ root, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts') });
try {
  core.importHapaCardCatalog({ actor: 'static-storefront-builder' });
  const catalog = core.storefrontCatalog({ stock_state: 'in_stock', sort: 'featured', limit: 12 });
  const compare = catalog.products.slice(0, 3);
  const money = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0) / 100);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[char]);
  const cards = catalog.products.map(product => `<article><div class="art">◇</div><small>${safe(product.taxonomy.primary_category.replaceAll('_',' '))}</small><h2>${safe(product.name)}</h2><p>${money(product.price.min_amount_minor)} · ${product.inventory.available} available media units</p><span>Read-only showcase</span></article>`).join('');
  const row = (label, value) => `<tr><th>${safe(label)}</th>${compare.map(product => `<td>${safe(value(product))}</td>`).join('')}</tr>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hapa Cards · Static Storefront Showcase</title><style>:root{color-scheme:dark;font-family:Inter,system-ui;background:#02040a;color:#f8f3e7}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 70% 0,#251044,transparent 35%),#02040a}header,main{max-width:1280px;margin:auto;padding:24px}header{display:flex;justify-content:space-between;gap:20px;border-bottom:1px solid #19304b}header b{color:#00f3ff;letter-spacing:.14em}header span{color:#f6c96d}.hero{padding:70px 24px 40px}.hero h1{max-width:850px;margin:8px 0;font-size:clamp(44px,7vw,86px);line-height:.95}.hero h1 em{color:#ff00ff;font-style:normal}.hero p{max-width:720px;color:#aeb9ca;font-size:18px;line-height:1.6}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}.grid article{display:grid;gap:8px;padding:12px;border:1px solid #19304b;background:#07101f}.art{display:grid;place-items:center;aspect-ratio:5/4;color:#00f3ff;background:radial-gradient(circle,#173357,transparent 45%),#050914;font-size:48px}.grid small{color:#00f3ff;text-transform:uppercase}.grid h2{margin:0}.grid p{color:#f6c96d}.grid span,.note{color:#aeb9ca}.compare{margin-top:60px;overflow:auto}.compare table{width:100%;min-width:760px;border-collapse:collapse}.compare th,.compare td{padding:13px;border:1px solid #19304b;text-align:left}.compare th{color:#00f3ff;background:#050914}.note{margin-top:40px;padding:18px;border:1px dashed #f6c96d;line-height:1.6}</style></head><body><header><b>HAPA CARDS · STATIC ATELIER</b><span>Read-only fixture projection</span></header><section class="hero"><small>THE HAPA PROTOCOL · FIRST EDITION</small><h1>Collect capability.<br><em>Equip imagination.</em></h1><p>A portable, read-only showcase of source-backed Hapa Cards. Prices are fixture references. Cart, checkout, orders, and entitlements are available only in the local authenticated app.</p></section><main><h2>Featured Cards</h2><div class="grid">${cards}</div><section class="compare"><h2>At-a-glance comparison</h2><table><thead><tr><th>Attribute</th>${compare.map(product=>`<th>${safe(product.name)}</th>`).join('')}</tr></thead><tbody>${row('From price',product=>money(product.price.min_amount_minor))}${row('Availability',product=>`${product.inventory.available} media units`)}${row('Offers',product=>product.offers.map(offer=>offer.offer_type.replaceAll('_',' ')).join(', '))}${row('Seller',()=> 'The Hapa Protocol')}${row('Truth',product=>product.price.truth_status)}</tbody></table></section><p class="note"><strong>Truth boundary:</strong> products and media are source backed; prices and tax are fixture references; this static page performs zero writes and cannot create a cart, charge, order, or entitlement.</p></main></body></html>`;
  const output = join(root, 'docs', 'storefront.html');
  writeFileSync(output, html);
  console.log(JSON.stringify({ ok: true, output, products: catalog.products.length, compare: compare.length, read_only: true }, null, 2));
} finally {
  core.close();
}
