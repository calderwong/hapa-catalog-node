export const ANALYTICS_DEMO_SETUP_CONTRACT_ID = 'hapa.analytics-demo-setup.v1';

export async function runExplicitAnalyticsDemoSetup({ writer, actor = 'demo-seed', fixture_id = 'northstar-analytics-v1' } = {}) {
  if (typeof writer !== 'function') throw new Error('Explicit analytics demo setup requires a writer');
  return writer({ actor, fixture_id, truth_class: 'fixture_proof', explicit: true });
}
