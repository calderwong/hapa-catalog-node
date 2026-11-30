import { createSemanticResult } from './semantic-core.mjs';

export const ANALYTICS_QUERY_CONTRACT_ID = 'hapa.analytics-query.v1';

export function createAnalyticsReadSpine({ readers = {} } = {}) {
  const readerMap = Object.freeze({ ...readers });
  return Object.freeze({
    contract_id: ANALYTICS_QUERY_CONTRACT_ID,
    available_sources: Object.keys(readerMap).sort(),
    async read({ source, metric, context = {}, filters = {}, truth = 'fixture_proof' } = {}) {
      const reader = readerMap[source];
      if (typeof reader !== 'function') throw new Error(`Unknown analytics read source: ${source}`);
      const snapshot = await reader(structuredClone({ context, filters }));
      return createSemanticResult({
        metric,
        context,
        rows: snapshot?.rows || [],
        lineage: snapshot?.lineage || [{ source, operation: 'read' }],
        freshness: snapshot?.freshness || null,
        truth: snapshot?.truth || truth
      });
    }
  });
}

export function analyticsQueryFingerprint({ source, metric_id, context = {}, filters = {} }) {
  return JSON.stringify({ source, metric_id, context: sortObject(context), filters: sortObject(filters) });
}

function sortObject(value) {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortObject(value[key])]));
}
