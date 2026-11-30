export const ANALYTICS_NAVIGATION_CONTRACT_ID = 'hapa.analytics-navigation.v1';

export const ANALYTICS_PRESENTATIONS = Object.freeze([
  { id: 'executive', label: 'Executive', purpose: 'Outcomes, constraints, capital, targets, and accountable owners.' },
  { id: 'operator', label: 'Operator', purpose: 'Objects, queues, exceptions, actions, and operating evidence.' },
  { id: 'agent', label: 'Agent', purpose: 'Inputs, tools, confidence, authority, next action, and escalation.' },
  { id: 'evidence', label: 'Evidence', purpose: 'Truth class, lineage, freshness, formula, authority, and replay.' }
]);

export const ANALYTICS_BUSINESS_ROLES = Object.freeze([
  { id: 'blended', label: 'Blended enterprise' },
  { id: 'ecommerce', label: 'Ecommerce' },
  { id: 'distributor', label: 'Distributor' },
  { id: 'manufacturer', label: 'Manufacturer' },
  { id: 'reseller', label: 'Reseller' }
]);

const ANALYTIC_ROUTES = [
  ['control-tower', 'Control Tower', 'Pulse', 'Cross-domain outcomes, plan variance, material risk, opportunity, owner, and evidence freshness.'],
  ['hapa-productivity', 'Hapa Productivity', 'Ecosystem', 'Read-only Hapa ecosystem delivery metrics: Kanban creation/closure, completed points, cost context, and dated evidence from the canonical productivity dashboard artifact.'],
  ['query-studio', 'Query Studio', 'Plan + explain', 'Allowlisted semantic planning with permission stamps, bounded SQLite stages, cancellation, fingerprints, and five equal views.'],
  ['metric-library', 'Metric Library', 'Certified metrics', 'Definitions, formulas, grains, dimensions, versions, targets, owners, quality, and lineage.'],
  ['watches', 'Watches', 'Attention', 'Saved conditions, anomalies, opportunities, ownership, due time, consequence, and resolution learning.'],
  ['reports', 'Reports', 'Snapshots', 'Saved queries, reproducible local snapshots, export, delivery history, and adapter-gated schedules.'],
  ['data-health', 'Data Health', 'Freshness', 'Ingestion, fact coverage, rejects, joins, metric tests, cache latency, errors, and stale consumers.']
].map(([id, label, badge, purpose], order) => ({
  id,
  label,
  badge,
  purpose,
  group: 'analytics',
  kind: 'analytic',
  order,
  accent: 'cyan',
  presentations: ANALYTICS_PRESENTATIONS.map(item => item.id),
  business_roles: ANALYTICS_BUSINESS_ROLES.map(item => item.id),
  truth_effect: 'read_only',
  authority_effect: 'none'
}));

const EXISTING_ROUTES = [
  ['agents', 'Agents', '8 active', 'now'],
  ['board', 'Board', 'Attention', 'now'],
  ['items', 'Items', 'Catalog', 'business'],
  ['cardshop', 'Card Shop', 'Offers', 'business'],
  ['storefront', 'Storefront', 'Shop', 'business'],
  ['inventory', 'Inventory', 'Supply', 'business'],
  ['forecasts', 'Forecasts', 'Demand', 'business'],
  ['market', 'Market', 'Signals', 'business'],
  ['workbench', 'Workbench', 'Sources', 'control'],
  ['quality', 'Quality', 'Exceptions', 'control'],
  ['ops', 'Ops', 'Healthy', 'control'],
  ['governance', 'Governance', 'Identity', 'control'],
  ['cards', 'Cards', 'Capabilities', 'control'],
  ['audit', 'Audit', 'Evidence', 'control']
].map(([id, label, badge, group], order) => ({
  id,
  label,
  badge,
  group,
  kind: 'admin',
  order,
  accent: group === 'now' ? 'magenta' : 'neutral',
  presentations: ANALYTICS_PRESENTATIONS.map(item => item.id),
  business_roles: ANALYTICS_BUSINESS_ROLES.map(item => item.id),
  truth_effect: 'read_only',
  authority_effect: 'none'
}));

export const ANALYTICS_NAVIGATION_MANIFEST = Object.freeze({
  contract_id: ANALYTICS_NAVIGATION_CONTRACT_ID,
  version: 1,
  axes: {
    presentation: ANALYTICS_PRESENTATIONS,
    business_role: ANALYTICS_BUSINESS_ROLES,
    independence_rule: 'Presentation changes representation only. Business role changes question priority and composition only. Neither changes permission, source truth, or authority.'
  },
  groups: [
    { id: 'now', label: 'Now', order: 0 },
    { id: 'analytics', label: 'Analytics', order: 1 },
    { id: 'business', label: 'Business', order: 2 },
    { id: 'control', label: 'Control', order: 3 }
  ],
  routes: [...ANALYTIC_ROUTES, ...EXISTING_ROUTES],
  interaction: {
    searchable: true,
    previewable: true,
    pinnable: true,
    recent_routes: true,
    keyboard_launcher: true,
    accessible_sitemap: true,
    stable_layout_across_axes: true,
    selected_route_updates_resident_dossier: true,
    selection_motion_ms: [150, 220],
    reduced_motion: 'Static path emphasis plus immediate focus transfer.'
  },
  serialization: {
    route_key: 'view',
    presentation_key: 'perspective',
    business_role_key: 'role',
    reload_safe: true,
    history_safe: true
  }
});

export function resolveAnalyticsRoute({ view = 'control-tower', perspective = 'operator', role = 'blended' } = {}) {
  const route = ANALYTICS_NAVIGATION_MANIFEST.routes.find(candidate => candidate.id === view);
  const presentation = ANALYTICS_PRESENTATIONS.find(candidate => candidate.id === perspective);
  const businessRole = ANALYTICS_BUSINESS_ROLES.find(candidate => candidate.id === role);
  if (!route) throw new Error(`Unknown management route: ${view}`);
  if (!presentation) throw new Error(`Unknown analytics presentation: ${perspective}`);
  if (!businessRole) throw new Error(`Unknown analytics business role: ${role}`);
  return {
    contract_id: ANALYTICS_NAVIGATION_CONTRACT_ID,
    route,
    presentation,
    business_role: businessRole,
    truth_effect: route.truth_effect,
    authority_effect: route.authority_effect
  };
}

export function buildAnalyticsAddress(context = {}) {
  const resolved = resolveAnalyticsRoute(context);
  const params = new URLSearchParams({
    view: resolved.route.id,
    perspective: resolved.presentation.id,
    role: resolved.business_role.id
  });
  return `?${params.toString()}`;
}

export function analyticsSitemap() {
  return ANALYTICS_NAVIGATION_MANIFEST.groups.map(group => ({
    ...group,
    routes: ANALYTICS_NAVIGATION_MANIFEST.routes
      .filter(route => route.group === group.id)
      .sort((left, right) => left.order - right.order)
  }));
}
