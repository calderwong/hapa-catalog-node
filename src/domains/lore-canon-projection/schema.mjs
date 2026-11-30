export const BUYER_SAFE_LORE_CLAIM_CONTRACT_ID = 'hapa.buyer-safe-lore-claim.v1';
export const LORE_CLAIM_STATES = Object.freeze(['missing', 'disputed', 'provider_specific', 'superseded', 'unreviewed']);
export const LORE_CLAIM_KINDS = Object.freeze(['lore_statement', 'canon_claim']);

const required = (value, fields, scope, errors) => {
  for (const field of fields) if (value?.[field] === undefined || value?.[field] === null || value?.[field] === '') errors.push(`${scope} missing ${field}`);
};
const present = (value, fields, scope, errors) => {
  for (const field of fields) if (value?.[field] === undefined) errors.push(`${scope} missing ${field}`);
};

export function validateBuyerSafeLoreProjection(value = {}) {
  const errors = [];
  required(value, ['contract_id','projection_id','claim_id','subject_ref','claim_kind','claim_state','attribution','time','evidence','source_roles','presentation','authority','effects','lineage','projection_digest'], 'projection', errors);
  if (value.contract_id !== BUYER_SAFE_LORE_CLAIM_CONTRACT_ID) errors.push('invalid contract_id');
  if (!String(value.projection_id || '').startsWith('hapa://lore-claim-projection/')) errors.push('projection_id must be stable');
  if (!LORE_CLAIM_KINDS.includes(value.claim_kind)) errors.push('invalid claim_kind');
  if (!LORE_CLAIM_STATES.includes(value.claim_state)) errors.push('invalid claim_state');
  required(value.attribution, ['provider_id','source_ref','actor_ref','actor_role'], 'attribution', errors);
  present(value.time, ['asserted_at','observed_at','projected_at'], 'time', errors);
  required(value.time, ['observed_at','projected_at'], 'time', errors);
  if (!Array.isArray(value.evidence) || !value.evidence.length) errors.push('evidence references are required');
  for (const item of value.evidence || []) required(item, ['ref','kind','digest','observed_at'], 'evidence', errors);
  required(value.source_roles?.archive_markdown, ['role','record_ref','revision','digest'], 'archive_markdown', errors);
  required(value.source_roles?.sqlite_query_mirror, ['role','snapshot_ref','row_key','fingerprint','synced_at'], 'sqlite_query_mirror', errors);
  required(value.source_roles?.catalog_projection, ['role'], 'catalog_projection', errors);
  if (value.source_roles?.archive_markdown?.role !== 'authoritative_record_of_attributed_claim') errors.push('archive role escalation');
  if (value.source_roles?.sqlite_query_mirror?.role !== 'rebuildable_query_mirror') errors.push('query mirror role escalation');
  if (value.source_roles?.catalog_projection?.role !== 'buyer_safe_read_model') errors.push('catalog projection role escalation');
  present(value.presentation, ['state_label','qualifier','sanitized_claim_text','display_copy'], 'presentation', errors);
  required(value.presentation, ['state_label','qualifier','display_copy'], 'presentation', errors);
  if (value.claim_state === 'missing' && value.presentation?.sanitized_claim_text !== null) errors.push('missing claim must not invent text');
  required(value.authority, ['archive_record','query_mirror','projection','canon','commerce','authority_effect'], 'authority', errors);
  if (value.authority?.canon !== 'none' || value.authority?.commerce !== 'none' || value.authority?.authority_effect !== 'none') errors.push('projection must have no canon or commerce authority');
  required(value.effects, ['archive_writes','query_writes','canon_writes','commerce_writes','source_writes','external_writes'], 'effects', errors);
  if (Object.values(value.effects || {}).some(effect => effect !== 0)) errors.push('projection effects must be zero writes');
  required(value.lineage, ['archive_ref','query_snapshot_ref','strategy_id','strategy_version','immutable_input_digest'], 'lineage', errors);
  if (!String(value.projection_digest || '').startsWith('sha256:')) errors.push('projection_digest must be sha256');
  return { ok: errors.length === 0, errors };
}
