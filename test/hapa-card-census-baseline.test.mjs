import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCardCensusBaseline } from '../src/domains/hapa-card-multiverse-census.mjs';

test('the published baseline stays the default and private deltas are explicit and immutable', () => {
  const base = resolveCardCensusBaseline();
  const count = Object.keys(base.counts)[0];
  const provider = Object.keys(base.fingerprints)[0];
  const custom = resolveCardCensusBaseline({
    schema: 'hapa.card-census-baseline.v1',
    id: 'synthetic-v2',
    counts: { [count]: 16 },
    fingerprints: { [provider]: 'a'.repeat(64) }
  });
  assert.equal(base.id, '2026-07-13-paramation-publication');
  assert.equal(custom.id, 'synthetic-v2');
  assert.equal(custom.counts[count], 16);
  assert.equal(custom.fingerprints[provider], 'a'.repeat(64));
  assert.equal(Object.isFrozen(custom.counts), true);
  assert.deepEqual(resolveCardCensusBaseline(), base);
});

test('a custom census baseline rejects unrecognized fields and values', () => {
  const doc = { schema: 'hapa.card-census-baseline.v1', id: 'synthetic' };
  const count = Object.keys(resolveCardCensusBaseline().counts)[0];
  assert.throws(() => resolveCardCensusBaseline(doc), TypeError);
  assert.throws(() => resolveCardCensusBaseline({ ...doc, counts: { unknown: 1 } }), TypeError);
  assert.throws(() => resolveCardCensusBaseline({ ...doc, counts: { [count]: -1 } }), TypeError);
  assert.throws(() => resolveCardCensusBaseline(JSON.parse('{"schema":"hapa.card-census-baseline.v1","id":"synthetic","counts":{"__proto__":1}}')), TypeError);
});
