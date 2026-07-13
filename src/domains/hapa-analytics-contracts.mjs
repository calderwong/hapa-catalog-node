export const ANALYTICS_OBJECT_KINDS = Object.freeze(['metric_definition', 'dimension', 'semantic_query', 'result_cell', 'visualization_spec', 'insight', 'dashboard_layout', 'annotation', 'watch_rule', 'report_snapshot']);

export function validateAnalyticsContractSet(contractSet) {
  const errors = [];
  if (contractSet?.schema_version !== 'hapa.analytics-contract-set.v1') errors.push('contract set schema_version is unsupported.');
  const objects = Array.isArray(contractSet?.objects) ? contractSet.objects : [];
  const ids = new Set();
  for (const object of objects) {
    if (object?.contract !== 'hapa.analytics-object.v1') errors.push(`${object?.id || 'unknown'} has an unsupported contract.`);
    if (!String(object?.id || '').startsWith('hapa://analytics/')) errors.push(`${object?.id || 'unknown'} lacks a stable Hapa ID.`);
    if (ids.has(object.id)) errors.push(`${object.id} is duplicated.`); else ids.add(object.id);
    if (!/^1\.\d+\.\d+(?:[-+].*)?$/.test(String(object?.version || ''))) errors.push(`${object?.id || 'unknown'} has an unsupported version.`);
    if (!ANALYTICS_OBJECT_KINDS.includes(object?.kind)) errors.push(`${object?.id || 'unknown'} has an unsupported kind.`);
    if (!object?.truth?.status || !Array.isArray(object?.truth?.evidence_refs)) errors.push(`${object?.id || 'unknown'} lacks truth context.`);
    if (!object?.freshness?.observed_at || !object?.freshness?.watermark) errors.push(`${object?.id || 'unknown'} lacks freshness context.`);
    if (!Array.isArray(object?.lineage?.source_refs) || !Array.isArray(object?.lineage?.upstream_object_refs)) errors.push(`${object?.id || 'unknown'} lacks lineage context.`);
    if (!object?.authorization_context?.actor_ref || !object?.authorization_context?.role || !Array.isArray(object?.authorization_context?.scopes) || object?.authorization_context?.decision !== 'read') errors.push(`${object?.id || 'unknown'} lacks read authorization context.`);
    if (!object?.payload || typeof object.payload !== 'object') errors.push(`${object?.id || 'unknown'} lacks a payload.`);
  }
  const referenced = objects.flatMap(object => object.lineage?.upstream_object_refs || []);
  for (const ref of referenced) if (!ids.has(ref)) errors.push(`unknown upstream analytics object: ${ref}`);
  for (const kind of ANALYTICS_OBJECT_KINDS) if (!objects.some(object => object.kind === kind)) errors.push(`missing analytics object kind: ${kind}`);
  return { ok: errors.length === 0, errors, object_count: objects.length, referenced_object_count: referenced.length };
}
