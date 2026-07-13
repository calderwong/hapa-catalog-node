export * from './semantic-core.mjs';
export * from './query.mjs';
export * from './chart-specs.mjs';
export * from './temporal-primitives.mjs';
export * from './comparison-primitives.mjs';
export * from './behavior-primitives.mjs';
export * from './operational-relationship-primitives.mjs';
export * from './natural-language-query.mjs';
export * from './dual-channel-interaction.mjs';
export * from './context-bus.mjs';
export * from './dashboard-composer.mjs';
export * from './cross-filter.mjs';
export * from './analysis-relay.mjs';
export * from './role-templates.mjs';
export * from './business-pulse.mjs';
export * from './buyer-journey.mjs';
export * from './customer-cohort.mjs';
export * from './governance.mjs';
export * from './inventory-control.mjs';
export * from './inventory-portfolio.mjs';
export * from './logistics-control.mjs';
export * from './b2b-account-service.mjs';
export * from './production-operations.mjs';
export * from './material-requirements.mjs';
export * from './manufacturing-quality.mjs';
export * from './revenue-margin.mjs';
export * from './reseller-channel-economics.mjs';
export * from './pricing-assortment-sourcing.mjs';
export * from './dashboards.mjs';
export * from './role-packs.mjs';

export const ANALYTICS_MODULE_BOUNDARIES = Object.freeze({
  semantic_core: './semantic-core.mjs',
  query: './query.mjs',
  chart_specs: './chart-specs.mjs',
  dashboard_composition: './dashboards.mjs',
  role_packs: './role-packs.mjs',
  explicit_demo_setup: './demo-setup.mjs'
});
