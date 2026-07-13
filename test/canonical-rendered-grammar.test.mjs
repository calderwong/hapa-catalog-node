import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const [html, app, css] = await Promise.all([
  readFile(new URL('web/index.html', root), 'utf8'),
  readFile(new URL('web/app.js', root), 'utf8'),
  readFile(new URL('web/styles.css', root), 'utf8')
]);

test('all legacy nodes map to canonical Hapa record types without route replacement', () => {
  const expected = {
    agents: 'avatar', board: 'quest', items: 'resource', cardshop: 'skill', inventory: 'resource',
    forecasts: 'resource', market: 'resource', workbench: 'node', quality: 'danger', ops: 'node',
    governance: 'protocol', cards: 'skill', audit: 'lore'
  };
  for (const [view, type] of Object.entries(expected)) {
    assert.match(app, new RegExp(`${view}: '${type}'`));
    assert.match(html, new RegExp(`data-view="${view}"`));
  }
  assert.match(app, /dataset\.cardType/);
  assert.match(app, /dataset\.state/);
  assert.match(app, /dataset\.priority/);
  assert.match(app, /dataset\.granularity/);
});

test('rendered controls, tables, badges, and record families adopt shared grammar', () => {
  for (const token of ["classList.add('hapa-btn')", "classList.add('hapa-input')", "classList.add('hapa-select')", "classList.add('hapa-table')", "classList.add('hapa-badge')", "classList.add('hapa-record-card')"]) assert.ok(app.includes(token), token);
  for (const family of ['.row', '.board-task', '.card-product-tile', '.agent-identity-card', '.performance-card', '.management-scorecard', '.offer-card', '.authority-inbox-list > button', '.flow-node']) assert.ok(app.includes(family), family);
  assert.match(css, /\.hapa-record-card\[data-card-type="skill"\]/);
  assert.match(css, /var\(--hapa-type-resource\)/);
  assert.match(css, /var\(--hapa-neon-red\)/);
});

test('canonical vendor order and preserved interaction ids remain explicit', () => {
  const order = ['hapa-neon.css', 'hapa-transitions.css', 'hapa-card.css', 'hapa-controls.css', 'hapa-panels.css', 'styles.css'];
  let position = -1;
  for (const filename of order) {
    const next = html.indexOf(filename);
    assert.ok(next > position, `${filename} must remain in canonical load order`);
    position = next;
  }
  for (const id of ['refresh', 'dryRunSample', 'loadSample', 'loadDemo', 'authState', 'reconnectAuth', 'signOutAuth', 'list', 'inspectorBody']) assert.match(html, new RegExp(`id="${id}"`));
});

test('visualizations expose names, alternatives, context metadata, and async lifecycle semantics', () => {
  for (const field of ['textAlternative', 'units', 'grain', 'source', 'freshness', 'selectedContext']) assert.match(app, new RegExp(`dataset\\.${field}`));
  for (const selector of ['.forecast-graph', '.scope-map', '.flow-constellation', '.performance-panorama', '.capital-flow', '.scenario-results', '.meter']) assert.ok(app.includes(selector));
  assert.match(app, /beginVisibleAsyncAction/);
  assert.match(app, /queued, now working/);
  assert.match(app, /'channeling'/);
  assert.match(app, /'triumphant'/);
  assert.match(app, /'error'/);
  assert.match(html, /id="asyncStatus"[^>]+aria-live="polite"/);
});

test('operational minimums, focus, and complete reduced-motion freeze are declared', () => {
  assert.match(css, /Operational minimums/);
  assert.match(css, /font-size: max\(12px/);
  assert.match(css, /outline: 2px solid var\(--hapa-neon-cyan\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\*::before/);
  assert.match(css, /animation-duration: 0\.001ms !important/);
  assert.match(css, /animation-iteration-count: 1 !important/);
});
