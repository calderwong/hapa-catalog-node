export const ANALYTICS_ROLE_PACK_CONTRACT_ID = 'hapa.analytics-role-pack.v1';

export const ANALYTICS_ROLE_PACKS = Object.freeze({
  blended: ['business-pulse', 'revenue-margin', 'working-capital', 'plan-outcomes'],
  ecommerce: ['journey-funnel', 'search-discovery', 'merchandising', 'customers', 'fulfillment-returns'],
  distributor: ['inventory-control', 'portfolio', 'replenishment-otb', 'suppliers', 'logistics', 'account-service'],
  manufacturer: ['production', 'bom-mrp', 'materials', 'quality-oee', 'capacity-wip', 'finished-goods'],
  reseller: ['channel-economics', 'pricing-assortment', 'sourcing', 'digital-shelf', 'marketplace-funnel', 'payout-profitability']
});

export function resolveRolePack(role = 'blended') {
  const dashboards = ANALYTICS_ROLE_PACKS[role];
  if (!dashboards) throw new Error(`Unknown analytics role pack: ${role}`);
  return Object.freeze({ contract_id: ANALYTICS_ROLE_PACK_CONTRACT_ID, role, dashboards: [...dashboards] });
}
