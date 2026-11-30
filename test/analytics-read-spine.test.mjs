import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANALYTICS_MODULE_BOUNDARIES,
  analyticsQueryFingerprint,
  composeDashboard,
  createAnalyticsReadSpine,
  createChartSpec,
  resolveRolePack
} from '../src/domains/analytics/index.mjs';
import { runExplicitAnalyticsDemoSetup } from '../src/domains/analytics/demo-setup.mjs';

const metric = { id: 'inventory.available_units', unit: 'units', grain: ['sku','facility','day'] };

test('analytics read spine is repeatable and performs no business-data writes', async () => {
  let reads = 0;
  let writes = 0;
  const spine = createAnalyticsReadSpine({ readers: {
    inventory: async ({ filters }) => {
      reads += 1;
      return { rows: [{ sku: filters.sku, value: 12 }], lineage: [{ source: 'inventory_positions', operation: 'read' }], freshness: '2026-07-10T00:00:00.000Z' };
    }
  }});
  const input = { source: 'inventory', metric, context: { role: 'distributor' }, filters: { sku: 'HCARD-001' } };
  const first = await spine.read(input);
  const second = await spine.read(input);
  assert.deepEqual(first, second);
  assert.equal(reads, 2);
  assert.equal(writes, 0);
  assert.equal(Object.isFrozen(first), true);
  assert.throws(() => { first.rows.push({}); }, TypeError);
});

test('demo writes exist only behind the explicit demo setup module', async () => {
  let writes = 0;
  const receipt = await runExplicitAnalyticsDemoSetup({ writer: payload => { writes += 1; return { ok: true, ...payload }; } });
  assert.equal(writes, 1);
  assert.equal(receipt.explicit, true);
  assert.equal(receipt.truth_class, 'fixture_proof');
  assert.equal(Object.hasOwn(ANALYTICS_MODULE_BOUNDARIES, 'explicit_demo_setup'), true);
});

test('semantic query, chart, dashboard, and role modules share stable references', () => {
  const fingerprint = analyticsQueryFingerprint({ source: 'inventory', metric_id: metric.id, context: { role: 'distributor' }, filters: { sku: 'HCARD-001' } });
  const chart = createChartSpec({ id: 'available-trend', title: 'Available units', x: 'day', y: 'value', result_ref: fingerprint });
  const dashboard = composeDashboard({ id: 'inventory-control', title: 'Inventory Control', role: 'distributor', cards: [chart], context_keys: ['role','sku','facility','dates'] });
  const role = resolveRolePack('distributor');
  assert.ok(role.dashboards.includes(dashboard.id));
  assert.deepEqual(chart.twins, ['visual','narrative','table','json','explain']);
  assert.equal(dashboard.authority_effect, 'none');
  assert.deepEqual(Object.keys(ANALYTICS_MODULE_BOUNDARIES), ['semantic_core','query','chart_specs','dashboard_composition','role_packs','explicit_demo_setup']);
});
