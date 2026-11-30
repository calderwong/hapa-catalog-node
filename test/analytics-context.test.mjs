import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  ANALYTICS_CONTEXT_FIELDS,
  analyticsContextEnvelope,
  normalizeAnalyticsContext
} from '../src/domains/analytics/context.mjs';

const complete = Object.fromEntries(ANALYTICS_CONTEXT_FIELDS.map((key, index) => [key, key === 'role' ? 'distributor' : key === 'currency' ? 'CAD' : key === 'date_start' ? '2026-01-01' : key === 'date_end' ? '2026-12-31' : `value-${index}`]));

test('universal context round-trips every required dimension without truth or authority effects', () => {
  const envelope = analyticsContextEnvelope(complete);
  const restored = normalizeAnalyticsContext(new URLSearchParams(envelope.query));
  assert.deepEqual(restored, envelope.context);
  assert.deepEqual(envelope.effects, { permission: 'none', truth: 'none', authority: 'none' });
  assert.equal(envelope.reload_safe, true);
  assert.equal(envelope.history_safe, true);
  assert.deepEqual(Object.keys(envelope.context), ANALYTICS_CONTEXT_FIELDS);
});

test('invalid, unknown, and reversed context never coerce silently', () => {
  assert.throws(() => normalizeAnalyticsContext({ mystery: 'x' }), /Unknown analytics context fields/);
  assert.throws(() => normalizeAnalyticsContext({ role: 'admin' }), /Invalid analytics role/);
  assert.throws(() => normalizeAnalyticsContext({ date_start: '2026-12-31', date_end: '2026-01-01' }), /must not be after/);
});

test('CLI projects the same universal context envelope', () => {
  const output = execFileSync(process.execPath, ['bin/hapa-catalog.mjs','analytics','context','--role','manufacturer','--sku','HCARD-001','--currency','USD'], { encoding: 'utf8' });
  const payload = JSON.parse(output);
  assert.equal(payload.contract_id, 'hapa.analytics-context.v1');
  assert.equal(payload.context.role, 'manufacturer');
  assert.equal(payload.context.sku, 'HCARD-001');
  assert.deepEqual(payload.effects, { permission: 'none', truth: 'none', authority: 'none' });
});
