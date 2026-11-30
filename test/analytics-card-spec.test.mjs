import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyticsCardSpec, createChartSpec, validateAnalyticsCardSpec, AnalyticsCardSpecError, ANALYTICS_CARD_FACES, ANALYTICS_CARD_STATES } from '../src/domains/analytics/chart-specs.mjs';

const fingerprint = `sha256:${'a'.repeat(64)}`;
const cells = ['analytic-cell:revenue-2026-07-09', 'analytic-cell:revenue-2026-07-10', 'analytic-cell:forecast-2026-07-11'];

function input(overrides = {}) {
  return {
    id: 'revenue-pulse', title: 'Revenue pulse', question: 'How is daily net revenue tracking against forecast?', description: 'Observed and forecast revenue by day.',
    value: 18240, comparison: { label: 'vs prior period', value: 0.084 }, target: 20000, unit: 'USD',
    result: { query_fingerprint: fingerprint, version: 'result-v7', rows: 3 },
    metric_ids: ['commerce.net_revenue'], cell_ids: cells, mark: 'line',
    encodings: [
      { channel: 'x', field: 'day', type: 'temporal' },
      { channel: 'y', field: 'value', type: 'quantitative', cell_ids: cells, format: 'currency' },
      { channel: 'color', field: 'series', type: 'nominal' }
    ],
    series: [
      { id: 'observed', label: 'Observed', metric_id: 'commerce.net_revenue', cell_ids: cells.slice(0, 2), semantics: 'observed', truth: 'production' },
      { id: 'forecast', label: 'Forecast', metric_id: 'commerce.net_revenue', cell_ids: cells.slice(2), semantics: 'forecast', truth: 'forecast', pattern: 'diagonal' }
    ],
    interactions: { select: true, drill: true, focus: true, copy_refs: true, export: true, zoom: false, brush: false },
    context: { scope: { role: 'ecommerce', region: 'North America' }, footer: { as_of: '2026-07-11T16:00:00.000Z', freshness: 'fresh', truth: 'mixed', query_fingerprint: fingerprint, timezone: 'America/Los_Angeles', grain: 'day', unit: 'USD', quality: 'passed', confidence: 0.91, completeness: 'complete' } },
    state: { kind: 'mixed_truth', label: 'Observed + forecast', detail: 'Solid marks are observed; patterned marks are forecast.', missing_refs: [], recovery: null },
    provenance: { source_refs: ['hapa://commerce/orders', 'hapa://forecast/revenue'], transform_refs: ['hapa://metric/commerce.net_revenue@2.1.0'], query_fingerprint: fingerprint, metric_versions: { 'commerce.net_revenue': '2.1.0' }, compiled_at: '2026-07-11T16:00:01.000Z' },
    accessible: { narrative: 'Net revenue is $18,240, up 8.4 percent from the prior period and $1,760 below target. The final day is forecast.', table: { columns: ['Day', 'Series', 'Value', 'Truth'], rows: [{ values: ['Jul 9', 'Observed', '$16,820', 'Production'], cell_ids: [cells[0]] }, { values: ['Jul 10', 'Observed', '$18,240', 'Production'], cell_ids: [cells[1]] }, { values: ['Jul 11', 'Forecast', '$19,400', 'Forecast'], cell_ids: [cells[2]] }] }, announcements: true },
    actions: [{ id: 'inspect-orders', label: 'Inspect orders', hook: 'analytics.drill.orders', authority: 'read', confirmation: 'none', enabled: true }, { id: 'propose-campaign', label: 'Propose campaign', hook: 'merchandising.propose', authority: 'propose', confirmation: 'review', enabled: true }],
    selection: { mode: 'single', resident_dossier: true, selected_cell_ids: [cells[1]] },
    ...overrides
  };
}

test('seals every representation to one result fingerprint and stable cell set', () => {
  const card = createAnalyticsCardSpec(input());
  assert.equal(card.contract_id, 'hapa.analytics-card.v1');
  assert.deepEqual(card.twins, ANALYTICS_CARD_FACES);
  for (const face of ANALYTICS_CARD_FACES) {
    assert.equal(card.faces[face].query_fingerprint, fingerprint);
    assert.deepEqual(card.faces[face].cell_ids, cells);
    assert.deepEqual(card.faces[face].metric_ids, ['commerce.net_revenue']);
  }
  assert.equal(card.calculation_layer, 'none');
  assert.equal(card.authority_effect, 'none');
  assert.equal(card.operational_writes, 0);
  assert.equal(card.external_writes, 0);
  assert.equal(card.series[1].pattern, 'diagonal');
  assert.equal(Object.isFrozen(card), true);
  assert.equal(Object.isFrozen(card.faces.table), true);
  assert.throws(() => { card.cell_ids.push('new'); }, TypeError);
});

test('fingerprint and normalized spec are deterministic across caller key order', () => {
  const first = createAnalyticsCardSpec(input());
  const reversed = Object.fromEntries(Object.entries(input()).reverse());
  const second = createAnalyticsCardSpec(reversed);
  assert.deepEqual(first, second);
  assert.match(first.spec_fingerprint, /^sha256:[a-f0-9]{64}$/);
});

test('grammar fails closed on unknown fields, undeclared refs, fingerprint drift, and color-only or tooltip-only escape hatches', () => {
  assert.throws(() => createAnalyticsCardSpec(input({ arbitrary_sql: 'DROP TABLE' })), error => error instanceof AnalyticsCardSpecError && error.code === 'unknown_field');
  assert.throws(() => createAnalyticsCardSpec(input({ series: [{ id: 'bad', label: 'Bad', metric_id: 'unknown.metric', cell_ids: [cells[0]], semantics: 'observed' }] })), /not declared/);
  assert.throws(() => createAnalyticsCardSpec(input({ context: { scope: {}, footer: { freshness: 'fresh', truth: 'production', query_fingerprint: `sha256:${'b'.repeat(64)}` } } })), /must carry the result query fingerprint/);
  assert.throws(() => createAnalyticsCardSpec(input({ accessible: { ...input().accessible, tooltip_only_facts: true } })), /not allowed/);
  const card = createAnalyticsCardSpec(input());
  assert.equal(card.accessible.tooltip_only_facts, false);
  assert.equal(card.accessible.color_only_facts, false);
});

test('all operational states have an explicit label, detail, and safe last-known-good/recovery slots', () => {
  assert.deepEqual(ANALYTICS_CARD_STATES, ['loading', 'ready', 'empty', 'partial', 'stale', 'offline', 'error', 'mixed_truth', 'privacy_suppressed']);
  for (const kind of ANALYTICS_CARD_STATES) {
    const card = createAnalyticsCardSpec(input({ state: { kind, label: kind.replaceAll('_', ' '), detail: `Explicit ${kind} state.`, last_known_good: kind === 'stale' || kind === 'offline' ? fingerprint : null, recovery: kind === 'error' ? 'retry' : null } }));
    assert.equal(card.state.kind, kind);
    assert.ok(card.state.label);
    assert.ok(card.state.detail);
  }
});

test('validator returns typed machine errors without writes', () => {
  const valid = validateAnalyticsCardSpec(createAnalyticsCardSpec(input()));
  assert.equal(valid.ok, true);
  const invalid = validateAnalyticsCardSpec({ ...input(), result: { query_fingerprint: 'not-a-fingerprint', version: 'v1' } });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.errors[0].code, 'invalid_fingerprint');
  assert.equal(invalid.external_writes, 0);
});

test('legacy chart constructor upgrades into the sealed grammar', () => {
  const card = createChartSpec({ id: 'legacy', title: 'Available units', x: 'day', y: 'value', result_ref: fingerprint });
  assert.equal(card.contract_id, 'hapa.analytics-card.v1');
  assert.equal(card.question, 'Available units');
  assert.deepEqual(card.twins, ANALYTICS_CARD_FACES);
  assert.equal(card.accessible.color_only_facts, false);
});
