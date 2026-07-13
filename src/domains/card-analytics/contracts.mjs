import { ANALYTICS_CONTEXT_CONTRACT_ID, ANALYTICS_CONTEXT_FIELDS } from '../analytics/context.mjs';
import { ANALYTICS_OBJECT_MODEL_CONTRACT_ID } from '../analytics/contracts.mjs';

export const CARD_EXPERIENCE_ANALYTICS_CONTRACT_ID = 'hapa.card-experience-analytics.v1';
export const CARD_ANALYTICS_RECORD_KINDS = Object.freeze(['experience_event', 'analytics_fact']);
export const CARD_ANALYTICS_IDENTITY_KEYS = Object.freeze([
  'card_id', 'source_id', 'source_family', 'form_id', 'form_type', 'lineage_id',
  'shelf_id', 'query_id', 'compare_id', 'deck_id', 'equip_id', 'commerce', 'ownership'
]);

const required = (value, fields, scope, errors) => {
  for (const field of fields) if (value?.[field] === undefined) errors.push(`${scope} missing ${field}`);
};

export function validateCardAnalyticsRecord(value = {}) {
  const errors = [];
  required(value, ['contract_id','record_id','record_kind','strategy','grain','analytics_context','analytics_object','identity','truth','freshness','privacy','lineage','delivery','idempotency','payload'], 'record', errors);
  if (value.contract_id !== CARD_EXPERIENCE_ANALYTICS_CONTRACT_ID) errors.push('invalid contract_id');
  if (!CARD_ANALYTICS_RECORD_KINDS.includes(value.record_kind)) errors.push('invalid record_kind');
  const prefix = value.record_kind === 'analytics_fact' ? 'hapa://card-analytics/fact/' : 'hapa://card-analytics/event/';
  if (!String(value.record_id || '').startsWith(prefix)) errors.push(`record_id must use ${prefix}`);
  if (!String(value.strategy?.id || '').startsWith('hapa://strategy/') || !value.strategy?.version) errors.push('strategy requires stable id and version');
  if (value.grain?.entity !== value.record_kind) errors.push('grain entity must equal record_kind');
  if (!Array.isArray(value.grain?.uniqueness_dimensions) || !value.grain.uniqueness_dimensions.length) errors.push('grain requires uniqueness_dimensions');

  if (value.analytics_context?.contract_id !== ANALYTICS_CONTEXT_CONTRACT_ID) errors.push(`analytics_context must reuse ${ANALYTICS_CONTEXT_CONTRACT_ID}`);
  required(value.analytics_context?.context, ANALYTICS_CONTEXT_FIELDS, 'analytics_context.context', errors);
  if (!value.analytics_context?.digest) errors.push('analytics_context requires canonical digest');
  if (value.analytics_context?.effects?.permission !== 'none' || value.analytics_context?.effects?.truth !== 'none' || value.analytics_context?.effects?.authority !== 'none') errors.push('analytics context must not change permission, truth, or authority');
  if (value.analytics_object?.contract_id !== ANALYTICS_OBJECT_MODEL_CONTRACT_ID) errors.push(`analytics_object must reuse ${ANALYTICS_OBJECT_MODEL_CONTRACT_ID}`);
  if (!String(value.analytics_object?.object_id || '').startsWith('hapa://analytics/')) errors.push('analytics_object requires stable object_id');

  required(value.identity, CARD_ANALYTICS_IDENTITY_KEYS, 'identity', errors);
  required(value.identity?.commerce, ['product_id','sku','offer_id','cart_id','order_id','line_item_id','entitlement_id'], 'identity.commerce', errors);
  required(value.identity?.ownership, ['owner_actor_id','rights_owner_party_id','brand_party_id','manufacturer_party_id','distributor_party_id','seller_party_id','customer_id'], 'identity.ownership', errors);
  required(value.truth, ['class','observed_at','completeness','confidence'], 'truth', errors);
  required(value.freshness, ['status','as_of','policy_seconds'], 'freshness', errors);
  required(value.privacy, ['classification','consent_basis','subject_key_mode','suppressed','suppressed_fields','suppression_reason','unauthorized_values_materialized'], 'privacy', errors);
  if (value.privacy?.unauthorized_values_materialized !== false) errors.push('unauthorized values must never be materialized');
  if (value.privacy?.suppressed && value.truth?.completeness !== 'suppressed') errors.push('suppressed privacy requires suppressed truth completeness');
  if (value.privacy?.suppressed && value.payload?.value_kind && value.payload.value_kind !== 'suppressed') errors.push('suppressed fact requires suppressed value_kind');

  required(value.lineage, ['source_refs','upstream_event_ids','transform_ref','strategy_id','strategy_version','transformation_digest','ingest_receipt_ref'], 'lineage', errors);
  if (value.lineage?.strategy_id !== value.strategy?.id || value.lineage?.strategy_version !== value.strategy?.version) errors.push('lineage strategy must match record strategy');
  required(value.delivery, ['state','attempt_count','max_attempts','retryable','next_attempt_at','last_error_code'], 'delivery', errors);
  required(value.idempotency, ['idempotency_key','dedupe_key','dedupe_algorithm','dedupe_version','collision_policy','replay_safe'], 'idempotency', errors);
  if (value.idempotency?.dedupe_algorithm !== 'sha256' || value.idempotency?.collision_policy !== 'quarantine_conflict_never_sum' || value.idempotency?.replay_safe !== true) errors.push('idempotency must be replay-safe and quarantine collisions');

  if (value.record_kind === 'experience_event') {
    required(value.payload, ['payload_kind','event_id','event_type','occurred_at','sequence','quantity'], 'payload', errors);
    if (value.payload?.payload_kind !== 'experience_event' || value.payload?.event_id !== value.record_id) errors.push('experience event payload and stable record id must agree');
    if (value.idempotency?.idempotency_key !== value.payload?.event_id) errors.push('event id must be the idempotency key');
  }
  if (value.record_kind === 'analytics_fact') {
    required(value.payload, ['payload_kind','fact_id','metric_ref','query_ref','result_cell_ref','window_start','window_end','value','unit','value_kind'], 'payload', errors);
    if (value.payload?.payload_kind !== 'analytics_fact' || value.payload?.fact_id !== value.record_id) errors.push('analytics fact payload and stable record id must agree');
    if (value.payload?.query_ref !== value.analytics_object?.object_id) errors.push('fact query_ref must equal governed analytics object id');
    if (!Array.isArray(value.lineage?.upstream_event_ids) || !value.lineage.upstream_event_ids.length) errors.push('analytics fact requires upstream event lineage');
  }
  return { ok: errors.length === 0, errors };
}
