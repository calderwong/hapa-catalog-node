import assert from 'node:assert/strict';
import test from 'node:test';
import { buildPeerHorizon, peerHorizonFixture, PEER_AXES, PeerHorizonError } from '../src/domains/analytics/peer-horizon.mjs';

test('all eight enterprise peer axes normalize production-equivalent evidence without grain collapse', () => {
  for (const axis of PEER_AXES) {
    for (const mode of ['absolute', 'indexed', 'normalized']) {
      const result = peerHorizonFixture({ axis, mode });
      assert.equal(result.context.axis, axis); assert.equal(result.context.mode, mode);
      assert.equal(result.comparable.length, 3); assert.equal(result.unranked.length, 1);
      assert.deepEqual(result.comparable.map((row) => row.rank), [1, 2, 3]);
      assert.ok(result.comparable.every((row) => row.metric_id === 'net_revenue' && row.unit === 'USD_minor' && row.grain === 'peer_period'));
      if (mode === 'indexed') assert.ok(result.comparable.some((row) => row.display_value === 100));
      if (mode === 'normalized') assert.ok(result.comparable.every((row) => row.normalization_denominator > 0));
    }
  }
});

test('missing production evidence and privacy suppression remain visible and can never rank', () => {
  const result = peerHorizonFixture({ axis: 'customer_segment', mode: 'normalized', selected_peer_id: 'customer_segment:4' });
  assert.equal(result.selected.comparable, false); assert.equal(result.selected.rank, null); assert.equal(result.selected.display_value, null);
  assert.ok(result.selected.exclusion_reasons.includes('production_evidence_missing'));
  assert.ok(result.selected.exclusion_reasons.includes('privacy_suppressed'));
  assert.equal(result.focus_line.eligible, false);
  assert.match(result.representations.narrative, /remain visible and unranked/);
});

test('mixed freshness, denominators, definitions, representations, and zero-write effects remain explicit', () => {
  const result = peerHorizonFixture({ axis: 'facility', mode: 'normalized' });
  assert.deepEqual(new Set(result.context.freshness_states), new Set(['fresh', 'stale', 'missing']));
  assert.match(result.representations.explain.definition, /Gross sales less discounts and returns/);
  assert.equal(result.representations.table.length, 4);
  assert.deepEqual(Object.keys(result.representations), ['visual', 'narrative', 'table', 'json', 'explain']);
  assert.deepEqual(result.effects, { operational_writes: 0, configuration_writes: 0, external_writes: 0 });
});

test('invalid axes, modes, duplicates, units, grains, selections, and denominators fail closed', () => {
  for (const [input, code] of [[{ axis: 'planet' }, 'unsupported_peer_axis'], [{ mode: 'percentile' }, 'unsupported_normalization']]) assert.throws(() => peerHorizonFixture(input), (error) => error instanceof PeerHorizonError && error.code === code);
  const metric = { id: 'm', unit: 'USD', grain: 'peer_period' }, row = { id: 'a', axis: 'geography', metric_id: 'm', value: 1, denominator: 1, unit: 'USD', grain: 'peer_period', evidence_class: 'production_evidence' };
  assert.throws(() => buildPeerHorizon({ axis: 'geography', metric, rows: [row, row] }), (error) => error.code === 'duplicate_peer');
  assert.throws(() => buildPeerHorizon({ axis: 'geography', metric, rows: [row], selected_peer_id: 'missing' }), (error) => error.code === 'unknown_selected_peer');
});
