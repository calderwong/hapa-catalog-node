export const ANALYTICS_OBJECT_MODEL_CONTRACT_ID = 'hapa.analytics-object-model.v1';

export const ANALYTICS_OBJECT_TYPES = Object.freeze([
  'metric_definition','dimension','semantic_query','result_cell','visualization_spec',
  'insight','dashboard_layout','annotation','watch_rule','report_snapshot'
]);

export const ANALYTICS_COMMON_FIELDS = Object.freeze([
  'contract_id','id','version','object_type','truth','freshness','lineage','authorization_context'
]);

export function validateAnalyticsObject(value = {}) {
  const errors = [];
  for (const field of ANALYTICS_COMMON_FIELDS) if (value[field] == null) errors.push(`missing ${field}`);
  if (value.contract_id !== ANALYTICS_OBJECT_MODEL_CONTRACT_ID) errors.push('invalid contract_id');
  if (!String(value.id || '').startsWith('hapa://analytics/')) errors.push('id must be a stable hapa://analytics/ reference');
  if (!ANALYTICS_OBJECT_TYPES.includes(value.object_type)) errors.push('invalid object_type');
  if (!Number.isInteger(value.version) || value.version < 1) errors.push('version must be a positive integer');
  if (!value.truth?.class || !value.truth?.completeness) errors.push('truth class and completeness are required');
  if (!value.freshness?.status || !value.freshness?.as_of) errors.push('freshness status and as_of are required');
  if (!Array.isArray(value.lineage) || !value.lineage.length || value.lineage.some(item => !item.source_ref || !item.transform_ref)) errors.push('lineage requires source_ref and transform_ref');
  if (!value.authorization_context?.tenant_id || !value.authorization_context?.identity_id) errors.push('authorization tenant and identity are required');
  if (value.authorization_context?.decision_effect !== 'none') errors.push('analytics objects must not grant decision authority');
  for (const field of specificFields(value.object_type)) if (value[field] == null) errors.push(`missing ${field}`);
  return { ok: errors.length === 0, errors };
}

function specificFields(type) {
  return {
    metric_definition: ['name','formula','unit','grain','compatible_dimensions'],
    dimension: ['name','value_type','hierarchy'],
    semantic_query: ['question','metric_refs','dimension_refs','context','fingerprint'],
    result_cell: ['query_ref','metric_ref','coordinates','value','value_kind'],
    visualization_spec: ['title','result_ref','mark','encodings','representation_twins'],
    insight: ['claim_class','result_refs','statement','confidence','evidence_refs'],
    dashboard_layout: ['title','role','presentation','card_refs','layout'],
    annotation: ['target_ref','body','author_ref','created_at'],
    watch_rule: ['name','query_ref','condition','owner_ref','resolution_policy'],
    report_snapshot: ['title','context','query_refs','result_refs','captured_at','fingerprints']
  }[type] || [];
}
