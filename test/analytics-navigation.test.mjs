import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANALYTICS_BUSINESS_ROLES,
  ANALYTICS_NAVIGATION_MANIFEST,
  ANALYTICS_PRESENTATIONS,
  analyticsSitemap,
  buildAnalyticsAddress,
  resolveAnalyticsRoute
} from '../src/domains/analytics-navigation.mjs';

const EXISTING_VIEW_IDS = ['agents','board','items','cardshop','storefront','inventory','forecasts','market','workbench','quality','ops','governance','cards','audit'];
const ANALYTIC_VIEW_IDS = ['control-tower','query-studio','metric-library','watches','reports','data-health'];

test('Analytic Constellation preserves every existing management node and adds the analytic core', () => {
  const ids = ANALYTICS_NAVIGATION_MANIFEST.routes.map(route => route.id);
  for (const id of [...EXISTING_VIEW_IDS, ...ANALYTIC_VIEW_IDS]) assert.ok(ids.includes(id), `missing route ${id}`);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(analyticsSitemap().map(group => group.id), ['now','analytics','business','control']);
});

test('presentation and business role are independent, serializable axes with no authority effect', () => {
  for (const presentation of ANALYTICS_PRESENTATIONS) {
    for (const role of ANALYTICS_BUSINESS_ROLES) {
      const resolved = resolveAnalyticsRoute({ view: 'control-tower', perspective: presentation.id, role: role.id });
      assert.equal(resolved.route.id, 'control-tower');
      assert.equal(resolved.presentation.id, presentation.id);
      assert.equal(resolved.business_role.id, role.id);
      assert.equal(resolved.truth_effect, 'read_only');
      assert.equal(resolved.authority_effect, 'none');
      const address = buildAnalyticsAddress({ view: 'control-tower', perspective: presentation.id, role: role.id });
      const params = new URLSearchParams(address.slice(1));
      assert.equal(params.get('view'), 'control-tower');
      assert.equal(params.get('perspective'), presentation.id);
      assert.equal(params.get('role'), role.id);
    }
  }
});

test('route manifest carries one accessible interaction contract for desktop and mobile launchers', () => {
  const interaction = ANALYTICS_NAVIGATION_MANIFEST.interaction;
  assert.equal(interaction.searchable, true);
  assert.equal(interaction.previewable, true);
  assert.equal(interaction.keyboard_launcher, true);
  assert.equal(interaction.accessible_sitemap, true);
  assert.equal(interaction.selected_route_updates_resident_dossier, true);
  assert.match(interaction.reduced_motion, /focus transfer/i);
});
