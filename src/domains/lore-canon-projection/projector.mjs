import { createHash } from 'node:crypto';
import {
  BUYER_SAFE_LORE_CLAIM_CONTRACT_ID,
  LORE_CLAIM_KINDS,
  LORE_CLAIM_STATES,
  validateBuyerSafeLoreProjection
} from './schema.mjs';

const canonicalize = value => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  return value;
};
const json = value => JSON.stringify(canonicalize(value));
const sha256 = value => `sha256:${createHash('sha256').update(typeof value === 'string' ? value : json(value)).digest('hex')}`;
const freeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  Object.values(value).forEach(freeze);
  return value;
};

export function sanitizeLoreText(value) {
  if (value == null) return null;
  return String(value)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/(?:file:\/\/)?\/(?:Users|home|var|private|tmp)\/[\w./%+@~-]+/gi, '[private path removed]')
    .replace(/[A-Za-z]:\\(?:[^\s\\]+\\)*[^\s\\]*/g, '[private path removed]')
    .replace(/\b(?:api[_-]?key|token|password|secret|private[_-]?key)\s*[:=]\s*[^\s,;]+/gi, '[credential removed]')
    .replace(/\b(?:prompt|negative prompt|private notes?|operator notes?)\s*[:=]\s*[^\n]+/gi, '[private instruction removed]')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

function validateInput(input) {
  const errors = [];
  for (const field of ['claim_id','subject_ref','claim_kind','claim_state','attribution','time','evidence','archive_markdown','sqlite_query_mirror']) if (input?.[field] == null) errors.push(`input missing ${field}`);
  if (!LORE_CLAIM_KINDS.includes(input?.claim_kind)) errors.push('unsupported claim_kind');
  if (!LORE_CLAIM_STATES.includes(input?.claim_state)) errors.push('unsupported claim_state');
  for (const field of ['provider_id','source_ref','actor_ref','actor_role']) if (!input?.attribution?.[field]) errors.push(`attribution missing ${field}`);
  for (const field of ['observed_at','projected_at']) if (!input?.time?.[field]) errors.push(`time missing ${field}`);
  if (!Array.isArray(input?.evidence) || !input.evidence.length) errors.push('at least one evidence reference is required');
  for (const field of ['record_ref','revision','digest']) if (!input?.archive_markdown?.[field]) errors.push(`archive_markdown missing ${field}`);
  for (const field of ['snapshot_ref','row_key','fingerprint','synced_at']) if (!input?.sqlite_query_mirror?.[field]) errors.push(`sqlite_query_mirror missing ${field}`);
  if (input?.claim_state !== 'missing' && !sanitizeLoreText(input?.claim_text)) errors.push('non-missing claim requires buyer-safe text');
  if (input?.claim_state === 'missing' && !input?.absence_reason) errors.push('missing claim requires absence_reason');
  if (input?.claim_state === 'disputed' && (!Array.isArray(input?.disputed_with) || input.disputed_with.length < 1)) errors.push('disputed claim requires conflicting claim refs');
  if (input?.claim_state === 'provider_specific' && !input?.attribution?.provider_id) errors.push('provider-specific claim requires provider_id');
  if (input?.claim_state === 'superseded' && !input?.superseded_by) errors.push('superseded claim requires successor ref');
  if (input?.claim_state === 'unreviewed' && input?.review_status !== 'pending') errors.push('unreviewed claim requires pending review status');
  if (errors.length) throw new Error(errors.join('; '));
}

export function projectBuyerSafeLoreClaim(input) {
  const immutableInputDigest = sha256(input);
  const before = json(input);
  validateInput(input);
  const sanitizedText = input.claim_state === 'missing' ? null : sanitizeLoreText(input.claim_text);
  const providerLabel = sanitizeLoreText(input.attribution.provider_label || input.attribution.provider_id);
  const stateCopy = presentationFor(input, sanitizedText, providerLabel);
  const evidence = input.evidence.map(item => ({
    ref: String(item.ref), kind: String(item.kind), digest: String(item.digest), observed_at: String(item.observed_at)
  })).sort((a, b) => a.ref.localeCompare(b.ref));
  const core = {
    contract_id: BUYER_SAFE_LORE_CLAIM_CONTRACT_ID,
    claim_id: String(input.claim_id), subject_ref: String(input.subject_ref),
    claim_kind: input.claim_kind, claim_state: input.claim_state,
    attribution: {
      provider_id: String(input.attribution.provider_id), source_ref: String(input.attribution.source_ref),
      actor_ref: String(input.attribution.actor_ref), actor_role: sanitizeLoreText(input.attribution.actor_role)
    },
    time: {
      asserted_at: input.time.asserted_at == null ? null : String(input.time.asserted_at),
      observed_at: String(input.time.observed_at), projected_at: String(input.time.projected_at)
    },
    evidence,
    source_roles: {
      archive_markdown: {
        role: 'authoritative_record_of_attributed_claim', record_ref: String(input.archive_markdown.record_ref),
        revision: String(input.archive_markdown.revision), digest: String(input.archive_markdown.digest)
      },
      sqlite_query_mirror: {
        role: 'rebuildable_query_mirror', snapshot_ref: String(input.sqlite_query_mirror.snapshot_ref),
        row_key: String(input.sqlite_query_mirror.row_key), fingerprint: String(input.sqlite_query_mirror.fingerprint),
        synced_at: String(input.sqlite_query_mirror.synced_at)
      },
      catalog_projection: { role: 'buyer_safe_read_model' }
    },
    presentation: stateCopy,
    authority: {
      archive_record: 'claim_record_only', query_mirror: 'index_only', projection: 'presentation_only',
      canon: 'none', commerce: 'none', authority_effect: 'none'
    },
    effects: { archive_writes: 0, query_writes: 0, canon_writes: 0, commerce_writes: 0, source_writes: 0, external_writes: 0 },
    lineage: {
      archive_ref: String(input.archive_markdown.record_ref), query_snapshot_ref: String(input.sqlite_query_mirror.snapshot_ref),
      strategy_id: 'hapa://strategy/buyer-safe-lore-claim-projection', strategy_version: '1.0.0',
      immutable_input_digest: immutableInputDigest
    }
  };
  const projectionDigest = sha256(core);
  const projection = {
    ...core,
    projection_id: `hapa://lore-claim-projection/${encodeURIComponent(input.claim_id)}/${projectionDigest.slice(7, 23)}`,
    projection_digest: projectionDigest
  };
  if (json(input) !== before) throw new Error('projection mutated its input');
  const validation = validateBuyerSafeLoreProjection(projection);
  if (!validation.ok) throw new Error(validation.errors.join('; '));
  return freeze(projection);
}

function presentationFor(input, claimText, providerLabel) {
  const extras = {
    disputed: ` Conflicts: ${(input.disputed_with || []).map(String).sort().join(', ')}.`,
    superseded: ` Replaced by ${String(input.superseded_by)}.`,
    unreviewed: ' Review is pending.',
    provider_specific: ` Attribution is limited to ${providerLabel}.`,
    missing: ` ${sanitizeLoreText(input.absence_reason)}.`
  };
  const labels = {
    missing: 'Missing', disputed: 'Disputed', provider_specific: 'Provider-specific',
    superseded: 'Superseded', unreviewed: 'Unreviewed'
  };
  const qualifiers = {
    missing: 'No attributed claim is available in the cited archive observation.',
    disputed: 'Sources disagree; no universal canon conclusion is projected.',
    provider_specific: 'This statement is attributed only to the named provider.',
    superseded: 'This historical statement is retained but is not the latest attributed claim.',
    unreviewed: 'This attributed statement has not completed review.'
  };
  const displayCopy = input.claim_state === 'missing'
    ? `Missing claim: ${qualifiers.missing}${extras.missing}`
    : `${labels[input.claim_state]} claim: ${claimText}.${extras[input.claim_state]}`;
  return {
    state_label: labels[input.claim_state], qualifier: qualifiers[input.claim_state],
    sanitized_claim_text: claimText, display_copy: displayCopy.replace(/\s+/g, ' ').trim()
  };
}
