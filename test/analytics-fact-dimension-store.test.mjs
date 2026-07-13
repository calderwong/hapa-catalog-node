import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANALYTIC_DIMENSION_TYPES, ANALYTIC_FACT_GRAINS, validateAnalyticFact } from '../src/domains/analytics-fact-store/schema.mjs';
import { IsolatedAnalyticsFactStore } from '../src/domains/analytics-fact-store/store.mjs';

const schema = JSON.parse(readFileSync(new URL('../docs/contracts/hapa.analytics-fact-dimension-store.v1.schema.json', import.meta.url)));
const fixture = JSON.parse(readFileSync(new URL('../docs/contracts/examples/hapa.analytics-fact-dimension-store.v1.example.json', import.meta.url)));
const safe = value => encodeURIComponent(String(value));

const factFromSeed = (seed, index) => ({
  fact_id: `hapa://analytics/fact/${seed.fact_type}/${index + 1}`,
  fact_type: seed.fact_type,
  grain: structuredClone(seed.grain),
  event_time: fixture.common.event_time,
  as_of: fixture.common.as_of,
  recorded_at: fixture.common.recorded_at,
  truth: structuredClone(fixture.common.truth),
  freshness: structuredClone(fixture.common.freshness),
  lineage: structuredClone(fixture.common.lineage),
  dimension_refs: structuredClone(seed.dimension_refs),
  measures: structuredClone(seed.measures),
  source_event_id: `hapa://event/${seed.fact_type}/${index + 1}`,
  idempotency_key: `hcat-607:${seed.fact_type}:${index + 1}`
});

const dimensionFromSeed = (seed, index, validFrom = '2026-01-01T00:00:00.000Z') => ({
  dimension_version_id: `hapa://analytics/dimension-version/${seed.dimension_type}/${safe(seed.natural_key)}/${index + 1}`,
  dimension_type: seed.dimension_type,
  natural_key: seed.natural_key,
  valid_from: validFrom,
  attributes: structuredClone(seed.attributes),
  truth: structuredClone(fixture.common.truth),
  freshness: structuredClone(fixture.common.freshness),
  lineage: structuredClone(fixture.common.lineage)
});

test('HCAT-607 contract enumerates every fact grain and SCD dimension exactly once', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(fixture.fact_grains, ANALYTIC_FACT_GRAINS);
  assert.deepEqual(fixture.dimension_types, ANALYTIC_DIMENSION_TYPES);
  assert.deepEqual(fixture.invariants, {
    facts_immutable: true, dimensions_scd_type: 2, idempotent_replay: true,
    as_of_history: true, truth_freshness_lineage_required: true, external_writes: 0
  });
});

test('migration creates a separately addressable read view for every fact family', () => {
  const store = new IsolatedAnalyticsFactStore();
  const views = new Set(store.schemaObjects('view').map(row => row.name));
  for (const type of Object.keys(ANALYTIC_FACT_GRAINS)) assert.ok(views.has(`analytics_fact_${type}`), type);
  assert.equal(store.db.prepare('SELECT count(*) AS count FROM analytics_fact_store_migrations').get().count, 1);
  store.close();
});

test('all operational fact families persist at their declared grain with truth, freshness, and lineage', () => {
  const store = new IsolatedAnalyticsFactStore();
  const facts = fixture.fact_seeds.map(factFromSeed);
  for (const fact of facts) assert.deepEqual(store.putFact(fact), { inserted: true, deduped: false, record: fact });
  assert.equal(store.facts().length, Object.keys(ANALYTIC_FACT_GRAINS).length);
  for (const [type] of Object.entries(ANALYTIC_FACT_GRAINS)) {
    const [stored] = store.facts({ factType: type });
    assert.equal(stored.fact_type, type);
    assert.deepEqual(stored.truth, fixture.common.truth);
    assert.deepEqual(stored.freshness, fixture.common.freshness);
    assert.deepEqual(stored.lineage, fixture.common.lineage);
  }
  store.close();
});

test('fact replay is idempotent and payload or grain collisions fail closed', () => {
  const store = new IsolatedAnalyticsFactStore();
  const fact = factFromSeed(fixture.fact_seeds[0], 0);
  assert.equal(store.putFact(fact).inserted, true);
  assert.deepEqual(store.putFact(structuredClone(fact)), { inserted: false, deduped: true, record: fact });
  assert.equal(store.facts().length, 1);

  const changed = structuredClone(fact); changed.measures.quantity = 2;
  assert.throws(() => store.putFact(changed), /idempotency collision/);
  const sameGrain = structuredClone(fact); sameGrain.fact_id = 'hapa://analytics/fact/commerce_event/other'; sameGrain.idempotency_key = 'other-key';
  assert.throws(() => store.putFact(sameGrain), /grain collision/);
  store.close();
});

test('fact validation rejects a generic or contaminated grain', () => {
  const fact = factFromSeed(fixture.fact_seeds.find(seed => seed.fact_type === 'forecast_snapshot'), 4);
  delete fact.grain.model_version;
  fact.grain.browser_panel = 'forecast-chart';
  const result = validateAnalyticFact(fact);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /missing model_version/);
  assert.match(result.errors.join(' '), /undeclared keys: browser_panel/);
});

test('all thirteen dimensions persist as SCD Type 2 records', () => {
  const store = new IsolatedAnalyticsFactStore();
  fixture.dimension_seeds.map((seed, index) => dimensionFromSeed(seed, index)).forEach(record => store.putDimensionVersion(record));
  for (const seed of fixture.dimension_seeds) {
    const row = store.dimensionAsOf(seed.dimension_type, seed.natural_key, '2026-07-10T00:00:00.000Z');
    assert.equal(row.dimension_type, seed.dimension_type);
    assert.equal(row.is_current, true);
    assert.deepEqual(row.truth, fixture.common.truth);
    assert.deepEqual(row.freshness, fixture.common.freshness);
    assert.deepEqual(row.lineage, fixture.common.lineage);
  }
  store.close();
});

test('dimension history supports forward changes and backdated as-of reconstruction without erasure', () => {
  const store = new IsolatedAnalyticsFactStore();
  const seed = fixture.dimension_seeds.find(item => item.dimension_type === 'product');
  const v1 = dimensionFromSeed(seed, 0, '2026-01-01T00:00:00.000Z');
  const v2 = { ...dimensionFromSeed(seed, 1, '2026-07-01T00:00:00.000Z'), attributes: { ...seed.attributes, name: 'Forecast Friend Prime' } };
  const v0 = { ...dimensionFromSeed(seed, 2, '2025-10-01T00:00:00.000Z'), attributes: { ...seed.attributes, name: 'Forecast Friend Preview' } };
  store.putDimensionVersion(v1);
  store.putDimensionVersion(v2);
  store.putDimensionVersion(v0);

  assert.equal(store.dimensionAsOf('product', seed.natural_key, '2025-12-01T00:00:00.000Z').attributes.name, 'Forecast Friend Preview');
  assert.equal(store.dimensionAsOf('product', seed.natural_key, '2026-06-01T00:00:00.000Z').attributes.name, 'Forecast Friend');
  assert.equal(store.dimensionAsOf('product', seed.natural_key, '2026-07-10T00:00:00.000Z').attributes.name, 'Forecast Friend Prime');
  const history = store.dimensionHistory('product', seed.natural_key);
  assert.deepEqual(history.map(row => [row.valid_from, row.valid_to, row.is_current]), [
    ['2025-10-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', false],
    ['2026-01-01T00:00:00.000Z', '2026-07-01T00:00:00.000Z', false],
    ['2026-07-01T00:00:00.000Z', null, true]
  ]);
  assert.equal(store.putDimensionVersion(structuredClone(v1)).deduped, true);
  store.close();
});

test('the reference store is disposable and performs no filesystem or external writes', () => {
  const store = new IsolatedAnalyticsFactStore();
  const databases = store.db.prepare('PRAGMA database_list').all();
  assert.equal(databases.length, 1);
  assert.equal(databases[0].file, '');
  assert.equal(fixture.invariants.external_writes, 0);
  store.close();
});
