export const ANALYTICS_SEMANTIC_CONTRACT_ID = 'hapa.analytics-semantic-core.v1';

export function createSemanticResult({ metric, context, rows = [], lineage = [], freshness = null, truth = 'fixture_proof' }) {
  if (!metric?.id || !metric?.unit || !metric?.grain) throw new Error('metric id, unit, and grain are required');
  const result = {
    contract_id: ANALYTICS_SEMANTIC_CONTRACT_ID,
    metric: structuredClone(metric),
    context: structuredClone(context || {}),
    rows: structuredClone(rows),
    lineage: structuredClone(lineage),
    truth: { class: truth, freshness, completeness: rows.length ? 'complete' : 'empty' }
  };
  return deepFreeze(result);
}

export function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
