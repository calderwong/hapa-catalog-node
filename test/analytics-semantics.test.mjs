import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ANALYTICS_SEMANTICS_CONTRACT,
  aggregateMeasure,
  calendarBucket,
  commerceConversion,
  inventoryAsOf,
  normalizeCurrency,
  weightedRatio
} from '../src/domains/analytics/semantics.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/hapa_analytics_semantics.json', 'utf8'));
const evidence = fixture.evidence;

test('HCAT-611 schema, fixture, and documentation define a closed zero-write contract', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.analytics-semantics.v1.schema.json', 'utf8'));
  const document = readFileSync('docs/ANALYTICS_SEMANTICS.md', 'utf8');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.analytics-semantics.v1.schema.json');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.external_writes.const, 0);
  assert.equal(schema.properties.authority_effect.const, 'none');
  assert.equal(fixture.contract, 'hapa.analytics-semantics-fixture.v1');
  for (const term of ['Gregorian', 'fiscal', 'spring-forward', 'as-of', 'one_base_equals_rate_quote', 'Weighted ratios', 'Non-additive', 'event.*scope', 'item.*scope', 'external_writes: 0']) assert.match(document, new RegExp(term, 'i'));
});

test('calendar buckets use local civil boundaries across DST and fiscal calendars', () => {
  for (const entry of fixture.calendar_cases) {
    const result = calendarBucket(entry.timestamp, entry.options, evidence);
    for (const [key, value] of Object.entries(entry.expected)) assert.equal(result.value[key], value, `${entry.id}/${key}`);
    assert.equal(result.contract, ANALYTICS_SEMANTICS_CONTRACT);
    assert.equal(result.external_writes, 0);
  }
  const utc = calendarBucket('2026-03-08T07:30:00.000Z', { calendar: 'gregorian', grain: 'day', timezone: 'UTC' }, evidence);
  const losAngeles = calendarBucket('2026-03-08T07:30:00.000Z', { calendar: 'gregorian', grain: 'day', timezone: 'America/Los_Angeles' }, evidence);
  assert.equal(utc.value.local_start_date, '2026-03-08');
  assert.equal(losAngeles.value.local_start_date, '2026-03-07');
  assert.notEqual(utc.value.start_at, losAngeles.value.start_at);
});

test('inventory as-of excludes future events and preserves deterministic lineage', () => {
  const result = inventoryAsOf(fixture.inventory_events, { as_of: '2026-07-10T23:59:59.000Z', item_id: 'card-blue', location_id: 'west' }, evidence);
  assert.equal(result.value.quantity, 7);
  assert.deepEqual(result.value.included_event_ids, ['inv-1', 'inv-2']);
  assert.equal(result.value.latest_event_at, '2026-07-05T00:00:00.000Z');
  assert.ok(result.lineage.some(row => row.source_ref === 'hapa://inventory/inv-1'));
  assert.ok(result.lineage.some(row => row.source_ref === 'hapa://inventory/inv-2'));
  assert.equal(result.lineage.some(row => row.source_ref === 'hapa://inventory/inv-3'), false);
  assert.equal(Object.isFrozen(result), true);
  assert.throws(() => { result.value.quantity = 99; }, TypeError);
});

test('currency normalization requires explicit base, quote, rate, as-of, convention, and minor-unit rounding', () => {
  const conversion = { base: 'USD', quote: 'CAD', rate: 1.25, as_of: '2026-07-10T16:00:00.000Z' };
  const forward = normalizeCurrency({ currency: 'USD', amount_minor: 101 }, conversion, evidence);
  assert.deepEqual(forward.value.output, { currency: 'CAD', amount_minor: 126 });
  assert.deepEqual(forward.value.conversion, { ...conversion, convention: 'one_base_equals_rate_quote' });
  const inverse = normalizeCurrency({ currency: 'CAD', amount_minor: 125 }, conversion, evidence);
  assert.deepEqual(inverse.value.output, { currency: 'USD', amount_minor: 100 });
  const negative = normalizeCurrency({ currency: 'USD', amount_minor: -101 }, conversion, evidence);
  assert.equal(negative.value.output.amount_minor, -126);
  assert.throws(() => normalizeCurrency({ currency: 'EUR', amount_minor: 100 }, conversion, evidence), /must equal conversion base or quote/);
});

test('weighted ratios aggregate components and make null/zero denominator policy explicit', () => {
  const ratio = weightedRatio([
    { numerator: 1, denominator: 2 },
    { numerator: 9, denominator: 10 },
    { numerator: null, denominator: 10 }
  ], { zero_denominator: 'null' }, evidence);
  assert.equal(ratio.value.numerator, 10);
  assert.equal(ratio.value.denominator, 12);
  assert.equal(ratio.value.value, 10 / 12);
  assert.equal(ratio.value.excluded_null_rows, 1);
  assert.equal(ratio.value.method, 'sum_numerators_divided_by_sum_denominators');
  assert.equal(weightedRatio([], { zero_denominator: 'null' }, evidence).value.value, null);
  assert.equal(weightedRatio([], { zero_denominator: 'zero' }, evidence).value.value, 0);
  assert.throws(() => weightedRatio([], { zero_denominator: 'error' }, evidence), /denominator is zero/);
});

test('non-additive and semi-additive measures reject invalid sums and support point-in-time aggregation', () => {
  const rows = [
    { value: 10, occurred_at: '2026-07-01T00:00:00.000Z' },
    { value: 12, occurred_at: '2026-07-02T00:00:00.000Z' },
    { value: null, occurred_at: '2026-07-03T00:00:00.000Z' }
  ];
  assert.equal(aggregateMeasure(rows, { field: 'value', additivity: 'additive', aggregator: 'sum', across_dimension: 'location' }, evidence).value.value, 22);
  assert.equal(aggregateMeasure(rows, { field: 'value', additivity: 'semi_additive', aggregator: 'last', across_dimension: 'time', forbidden_dimensions: ['time'] }, evidence).value.value, 12);
  assert.throws(() => aggregateMeasure(rows, { field: 'value', additivity: 'semi_additive', aggregator: 'sum', across_dimension: 'time', forbidden_dimensions: ['time'] }, evidence), /non-additive across time/);
  assert.throws(() => aggregateMeasure(rows, { field: 'value', additivity: 'non_additive', aggregator: 'sum' }, evidence), /cannot be summed/);
});

test('commerce conversion separates event trials from item-scoped opportunities within an explicit window', () => {
  const options = { exposure_event_types: ['product_view'], conversion_event_types: ['purchase'], window: { amount: 7, unit: 'day' }, zero_denominator: 'null' };
  const eventScoped = commerceConversion(fixture.commerce_events, { ...options, scope: 'event' }, evidence);
  assert.deepEqual({ numerator: eventScoped.value.numerator, denominator: eventScoped.value.denominator, value: eventScoped.value.value }, { numerator: 2, denominator: 3, value: 2 / 3 });
  assert.equal(eventScoped.value.definition, 'qualifying_exposure_events');
  const itemScoped = commerceConversion(fixture.commerce_events, { ...options, scope: 'item' }, evidence);
  assert.deepEqual({ numerator: itemScoped.value.numerator, denominator: itemScoped.value.denominator, value: itemScoped.value.value }, { numerator: 1, denominator: 2, value: 0.5 });
  assert.equal(itemScoped.value.definition, 'distinct_session_item_opportunities');
  assert.equal(itemScoped.value.conversion_window.start_inclusive, true);
  assert.equal(itemScoped.value.conversion_window.end_inclusive, true);
  assert.equal(commerceConversion([], { ...options, scope: 'event', zero_denominator: 'zero' }, evidence).value.value, 0);
  assert.equal(commerceConversion([], { ...options, scope: 'item', zero_denominator: 'null' }, evidence).value.value, null);
});

test('every semantic operation preserves truth, freshness, lineage, no authority, and zero writes', () => {
  const results = [
    calendarBucket('2026-07-10T12:00:00.000Z', { calendar: 'gregorian', grain: 'month', timezone: 'UTC' }, evidence),
    inventoryAsOf(fixture.inventory_events, { as_of: '2026-07-10T12:00:00.000Z' }, evidence),
    normalizeCurrency({ currency: 'USD', amount_minor: 100 }, { base: 'USD', quote: 'CAD', rate: 1.25, as_of: '2026-07-10T12:00:00.000Z' }, evidence),
    weightedRatio([{ numerator: 1, denominator: 2 }], {}, evidence),
    aggregateMeasure([{ value: 1 }], { field: 'value', additivity: 'additive', aggregator: 'sum' }, evidence),
    commerceConversion(fixture.commerce_events, { scope: 'item', window: { amount: 7, unit: 'day' } }, evidence)
  ];
  for (const result of results) {
    assert.deepEqual(result.truth, { class: 'fixture_proof', completeness: 'complete' });
    assert.deepEqual(result.freshness, evidence.freshness);
    assert.ok(result.lineage.length >= 1);
    assert.equal(result.authority_effect, 'none');
    assert.equal(result.external_writes, 0);
    assert.equal(Object.isFrozen(result), true);
  }
});
