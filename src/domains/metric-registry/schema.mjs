export const GOVERNED_METRIC_CONTRACT_ID = 'hapa.governed-metric.v1';
export const METRIC_REGISTRY_CONTRACT_ID = 'hapa.governed-metric-registry.v1';
export const METRIC_LIFECYCLE_STATES = Object.freeze(['draft', 'certified', 'deprecated', 'superseded']);
export const METRIC_SENSITIVITY_CLASSES = Object.freeze(['public', 'internal', 'restricted', 'suppressed']);
export const METRIC_CERTIFICATION_STATES = Object.freeze(['uncertified', 'certified', 'expired', 'revoked']);

export const GOVERNED_METRIC_REQUIRED_FIELDS = Object.freeze([
  'contract_id', 'id', 'version', 'name', 'description', 'question_aliases', 'domain',
  'expression', 'aggregation', 'numerator', 'denominator', 'additivity',
  'entity_grain', 'time_grain', 'null_behavior', 'zero_behavior', 'unit', 'format',
  'dimensions', 'owner', 'sensitivity', 'certification', 'lifecycle',
  'truth', 'freshness', 'lineage', 'usage_lineage', 'created_at', 'updated_at'
]);

const required = (value, fields, scope, errors) => {
  for (const field of fields) if (value?.[field] === undefined || value?.[field] === null || value?.[field] === '') errors.push(`${scope} missing ${field}`);
};
const present = (value, fields, scope, errors) => {
  for (const field of fields) if (value?.[field] === undefined) errors.push(`${scope} missing ${field}`);
};

export function validateGovernedMetric(metric = {}) {
  const errors = [];
  required(metric, GOVERNED_METRIC_REQUIRED_FIELDS, 'metric', errors);
  if (metric.contract_id !== GOVERNED_METRIC_CONTRACT_ID) errors.push('invalid governed metric contract_id');
  if (!String(metric.id || '').startsWith('hapa://analytics/metric/')) errors.push('metric id must be a stable hapa://analytics/metric/ reference');
  if (!/^\d+\.\d+\.\d+(?:[-+].*)?$/.test(String(metric.version || ''))) errors.push('metric version must be semantic');
  if (!Array.isArray(metric.question_aliases) || !metric.question_aliases.length) errors.push('metric requires question aliases');
  required(metric.numerator, ['expression','semantic_role'], 'numerator', errors);
  required(metric.denominator, ['expression','semantic_role'], 'denominator', errors);
  required(metric.additivity, ['classification','across_dimensions','across_time','reason'], 'additivity', errors);
  required(metric.null_behavior, ['input_null','empty_set'], 'null_behavior', errors);
  required(metric.zero_behavior, ['meaning','denominator_zero'], 'zero_behavior', errors);
  required(metric.unit, ['code','kind'], 'unit', errors);
  required(metric.format, ['style','decimals','scale'], 'format', errors);
  required(metric.owner, ['identity_ref','team'], 'owner', errors);
  required(metric.sensitivity, ['class','reason'], 'sensitivity', errors);
  if (!METRIC_SENSITIVITY_CLASSES.includes(metric.sensitivity?.class)) errors.push('invalid sensitivity class');
  present(metric.certification, ['status','certifier_ref','certified_at','evidence_refs'], 'certification', errors);
  if (!METRIC_CERTIFICATION_STATES.includes(metric.certification?.status)) errors.push('invalid certification status');
  present(metric.lifecycle, ['state','reason','effective_at','successor_ref'], 'lifecycle', errors);
  if (!METRIC_LIFECYCLE_STATES.includes(metric.lifecycle?.state)) errors.push('invalid lifecycle state');
  if (metric.lifecycle?.state === 'certified' && metric.certification?.status !== 'certified') errors.push('certified lifecycle requires certified evidence');
  if (metric.certification?.status === 'certified') required(metric.certification, ['certifier_ref','certified_at','evidence_refs'], 'certification', errors);
  if (metric.lifecycle?.state === 'superseded' && !metric.lifecycle?.successor_ref) errors.push('superseded metric requires successor_ref');
  if (!Array.isArray(metric.dimensions) || !metric.dimensions.length) errors.push('metric requires dimension compatibility declarations');
  for (const dimension of metric.dimensions || []) {
    required(dimension, ['dimension_ref','status','reason'], 'dimension', errors);
    if (!['compatible','incompatible','requires_filter'].includes(dimension.status)) errors.push(`invalid dimension status: ${dimension.status}`);
  }
  if (new Set((metric.dimensions || []).map(item => item.dimension_ref)).size !== (metric.dimensions || []).length) errors.push('dimension declarations must be unique');
  required(metric.truth, ['class','completeness','confidence'], 'truth', errors);
  required(metric.freshness, ['status','as_of','policy_seconds'], 'freshness', errors);
  required(metric.lineage, ['source_refs','strategy_id','strategy_version','transformation_digest'], 'lineage', errors);
  if (!Array.isArray(metric.usage_lineage)) errors.push('usage_lineage must be an array');
  return { ok: errors.length === 0, errors };
}
