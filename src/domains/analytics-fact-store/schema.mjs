export const ANALYTICS_FACT_DIMENSION_STORE_CONTRACT_ID = 'hapa.analytics-fact-dimension-store.v1';

export const ANALYTIC_FACT_GRAINS = Object.freeze({
  commerce_event: ['event_id'],
  commerce_order_line: ['order_id', 'line_item_id'],
  inventory_snapshot: ['sku', 'location_id', 'observed_at'],
  inventory_movement: ['movement_id'],
  forecast_snapshot: ['forecast_id', 'sku', 'location_id', 'horizon_start', 'horizon_end', 'model_version'],
  catalog_product_snapshot: ['product_id', 'observed_at'],
  catalog_offer_snapshot: ['offer_id', 'observed_at'],
  catalog_media_snapshot: ['media_id', 'observed_at'],
  marketing_event: ['campaign_id', 'event_id'],
  logistics_event: ['shipment_id', 'event_id'],
  production_event: ['production_order_id', 'event_id'],
  agent_action: ['action_id'],
  agent_outcome: ['outcome_id', 'action_id']
});

export const ANALYTIC_DIMENSION_TYPES = Object.freeze([
  'time', 'product', 'offer', 'party', 'geography', 'channel', 'location',
  'customer_cohort', 'supplier', 'agent', 'sphere', 'scenario', 'truth_class'
]);

const required = (object, fields, scope, errors) => {
  for (const field of fields) if (object?.[field] === undefined || object?.[field] === null || object?.[field] === '') errors.push(`${scope} missing ${field}`);
};

const validateEvidence = (record, errors) => {
  required(record.truth, ['class','observed_at','completeness','confidence'], 'truth', errors);
  required(record.freshness, ['status','as_of','policy_seconds'], 'freshness', errors);
  required(record.lineage, ['source_refs','upstream_refs','transform_ref','strategy_id','strategy_version','transformation_digest'], 'lineage', errors);
  if (!Array.isArray(record.lineage?.source_refs) || !record.lineage.source_refs.length) errors.push('lineage requires source_refs');
  if (!Array.isArray(record.lineage?.upstream_refs)) errors.push('lineage upstream_refs must be an array');
};

export function validateAnalyticFact(record = {}) {
  const errors = [];
  required(record, ['fact_id','fact_type','grain','event_time','as_of','recorded_at','truth','freshness','lineage','dimension_refs','measures','source_event_id','idempotency_key'], 'fact', errors);
  if (!String(record.fact_id || '').startsWith('hapa://analytics/fact/')) errors.push('fact_id must be a stable hapa://analytics/fact/ reference');
  const grainFields = ANALYTIC_FACT_GRAINS[record.fact_type];
  if (!grainFields) errors.push('unknown fact_type');
  else {
    required(record.grain, grainFields, `${record.fact_type} grain`, errors);
    const extras = Object.keys(record.grain || {}).filter(key => !grainFields.includes(key));
    if (extras.length) errors.push(`${record.fact_type} grain has undeclared keys: ${extras.join(', ')}`);
  }
  if (!record.dimension_refs || typeof record.dimension_refs !== 'object' || Array.isArray(record.dimension_refs)) errors.push('dimension_refs must be an object');
  if (!record.measures || typeof record.measures !== 'object' || Array.isArray(record.measures)) errors.push('measures must be an object');
  validateEvidence(record, errors);
  return { ok: errors.length === 0, errors };
}

export function validateDimensionVersion(record = {}) {
  const errors = [];
  required(record, ['dimension_version_id','dimension_type','natural_key','valid_from','attributes','truth','freshness','lineage'], 'dimension', errors);
  if (!String(record.dimension_version_id || '').startsWith('hapa://analytics/dimension-version/')) errors.push('dimension_version_id must be stable');
  if (!ANALYTIC_DIMENSION_TYPES.includes(record.dimension_type)) errors.push('unknown dimension_type');
  if (!record.attributes || typeof record.attributes !== 'object' || Array.isArray(record.attributes)) errors.push('attributes must be an object');
  validateEvidence(record, errors);
  return { ok: errors.length === 0, errors };
}
