export const ANALYTICS_DASHBOARD_CONTRACT_ID = 'hapa.analytics-dashboard.v1';

export function composeDashboard({ id, title, role = 'blended', cards = [], context_keys = [] }) {
  if (!id || !title) throw new Error('dashboard id and title are required');
  return Object.freeze({
    contract_id: ANALYTICS_DASHBOARD_CONTRACT_ID,
    id,
    title,
    role,
    cards: cards.map(card => structuredClone(card)),
    context_keys: [...context_keys],
    layout: { version: 1, editable: true, resettable: true },
    authority_effect: 'none'
  });
}
