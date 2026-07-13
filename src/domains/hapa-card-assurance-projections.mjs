import { createHash } from 'node:crypto';

export const CARD_ASSURANCE_PROJECTION_CONTRACT = 'hapa.card-assurance-projection.v1';

export const ASSURANCE_EFFECT_BOUNDARY = deepFreeze({
  identity: false,
  canon: false,
  rarity: false,
  quality: false,
  eligibility: false,
  price: false,
  ownership: false
});

export function projectAssuranceRecord(sourceRecord, options = {}) {
  const snapshot = structuredClone(sourceRecord || {});
  const asOf = instant(options.as_of, 'as_of');
  const normalized = normalizeSourceRecord(snapshot);
  const compatibility = evaluateCompatibility(normalized, options.compatibility || {});
  const temporal = temporalState(normalized, asOf);
  const state = normalized.revocation.revoked
    ? 'revoked'
    : compatibility.compatible === false
      ? 'incompatible'
      : temporal.expired || ['stale', 'offline'].includes(normalized.freshness.status)
        ? 'stale'
        : 'current';
  const sourceSnapshotDigest = digest(snapshot);
  const projectionId = `assurance:${digest({ source_record_id: normalized.source_record_id, source_snapshot_digest: sourceSnapshotDigest }).slice(7, 31)}`;
  return deepFreeze({
    contract: CARD_ASSURANCE_PROJECTION_CONTRACT,
    projection_id: projectionId,
    projection_kind: normalized.kind,
    source: {
      provider_id: normalized.provider_id,
      record_id: normalized.source_record_id,
      contract: normalized.source_contract.id,
      version: normalized.source_contract.version,
      snapshot_digest: sourceSnapshotDigest,
      immutable: true
    },
    subject: normalized.subject,
    issuer: normalized.issuer,
    result: normalized.result,
    issued_at: normalized.issued_at,
    expires_at: normalized.expires_at,
    revocation: normalized.revocation,
    evidence: normalized.evidence,
    compatibility,
    state,
    state_reasons: stateReasons(state, normalized, compatibility, temporal),
    observed_as_of: asOf.toISOString(),
    truth: normalized.truth,
    freshness: {
      status: state === 'current' ? normalized.freshness.status : state,
      source_observed_at: normalized.freshness.source_observed_at,
      evaluated_at: asOf.toISOString()
    },
    lineage: {
      source_record_ref: `${normalized.provider_id}:${normalized.source_record_id}`,
      source_snapshot_digest: sourceSnapshotDigest,
      transform_contract: CARD_ASSURANCE_PROJECTION_CONTRACT
    },
    effect_boundary: ASSURANCE_EFFECT_BOUNDARY,
    commerce_acceptance: 'separate_decision_required',
    authority_effect: 'evidence_only',
    upstream_mutations: 0,
    external_writes: 0
  });
}

export function projectAssuranceRecords(records, options = {}) {
  const projections = (records || []).map(record => projectAssuranceRecord(record, options)).sort((a, b) => a.projection_id.localeCompare(b.projection_id));
  return deepFreeze({
    contract: CARD_ASSURANCE_PROJECTION_CONTRACT,
    observed_as_of: instant(options.as_of, 'as_of').toISOString(),
    projections,
    summary: {
      total: projections.length,
      current: projections.filter(row => row.state === 'current').length,
      stale: projections.filter(row => row.state === 'stale').length,
      revoked: projections.filter(row => row.state === 'revoked').length,
      incompatible: projections.filter(row => row.state === 'incompatible').length
    },
    effect_boundary: ASSURANCE_EFFECT_BOUNDARY,
    authority_effect: 'evidence_only',
    upstream_mutations: 0,
    external_writes: 0
  });
}

function normalizeSourceRecord(record) {
  const kind = record.kind;
  if (!['anvil_evaluation', 'consul_attestation'].includes(kind)) throw new Error('kind must be anvil_evaluation or consul_attestation');
  const subjectFingerprint = requiredString(record.subject?.fingerprint, 'subject fingerprint');
  if (!/^sha256:[a-f0-9]{64}$/.test(subjectFingerprint)) throw new Error('subject fingerprint must be sha256:<64 lowercase hex>');
  const truthClass = record.truth?.class;
  if (!['fixture_proof', 'live_integration', 'external_receipt', 'human_review', 'production_evidence'].includes(truthClass)) throw new Error('unsupported truth class');
  const freshnessStatus = record.freshness?.status;
  if (!['live', 'fresh', 'stale', 'offline'].includes(freshnessStatus)) throw new Error('unsupported freshness status');
  const evidence = (record.evidence || []).map((item, index) => {
    const evidenceDigest = requiredString(item?.digest, `evidence[${index}].digest`);
    if (!/^sha256:[a-f0-9]{64}$/.test(evidenceDigest)) throw new Error(`evidence[${index}].digest must be sha256:<64 lowercase hex>`);
    return {
      ref: requiredString(item?.ref, `evidence[${index}].ref`),
      digest: evidenceDigest,
      media_type: requiredString(item?.media_type, `evidence[${index}].media_type`)
    };
  });
  if (!evidence.length) throw new Error('at least one evidence record is required');
  const revokedAt = optionalInstant(record.revocation?.revoked_at, 'revoked_at');
  const revoked = Boolean(record.revocation?.revoked || revokedAt);
  return {
    kind,
    provider_id: requiredString(record.provider_id, 'provider_id'),
    source_record_id: requiredString(record.source_record_id, 'source_record_id'),
    source_contract: {
      id: requiredString(record.source_contract?.id, 'source contract id'),
      version: semanticVersion(record.source_contract?.version, 'source contract version')
    },
    subject: {
      ref: requiredString(record.subject?.ref, 'subject ref'),
      contract: requiredString(record.subject?.contract, 'subject contract'),
      version: semanticVersion(record.subject?.version, 'subject version'),
      fingerprint: subjectFingerprint
    },
    issuer: {
      id: requiredString(record.issuer?.id, 'issuer id'),
      kind: requiredString(record.issuer?.kind, 'issuer kind'),
      verification_ref: requiredString(record.issuer?.verification_ref, 'issuer verification_ref')
    },
    result: structuredClone(record.result || {}),
    issued_at: instant(record.issued_at, 'issued_at').toISOString(),
    expires_at: optionalInstant(record.expires_at, 'expires_at')?.toISOString() || null,
    revocation: {
      revoked,
      revoked_at: revokedAt?.toISOString() || null,
      reason: revoked ? requiredString(record.revocation?.reason, 'revocation reason') : null,
      evidence_ref: revoked ? requiredString(record.revocation?.evidence_ref, 'revocation evidence_ref') : null
    },
    evidence,
    compatibility_claim: {
      adapter_id: requiredString(record.compatibility?.adapter_id, 'compatibility adapter_id'),
      adapter_version: semanticVersion(record.compatibility?.adapter_version, 'compatibility adapter_version'),
      subject_contract: requiredString(record.compatibility?.subject_contract, 'compatibility subject_contract'),
      supported_subject_major: requiredInteger(record.compatibility?.supported_subject_major, 'supported_subject_major')
    },
    truth: { class: truthClass, completeness: record.truth?.completeness || 'complete' },
    freshness: {
      status: freshnessStatus,
      source_observed_at: instant(record.freshness?.source_observed_at, 'source_observed_at').toISOString()
    }
  };
}

function evaluateCompatibility(record, policy) {
  const acceptedContracts = policy.accepted_source_contracts || {};
  const acceptedMajor = acceptedContracts[record.source_contract.id];
  const sourceMajor = major(record.source_contract.version);
  const subjectMajor = major(record.subject.version);
  const reasons = [];
  if (!Number.isInteger(acceptedMajor)) reasons.push('source_contract_not_accepted');
  else if (acceptedMajor !== sourceMajor) reasons.push('source_contract_major_unsupported');
  if (record.compatibility_claim.subject_contract !== record.subject.contract) reasons.push('subject_contract_mismatch');
  if (record.compatibility_claim.supported_subject_major !== subjectMajor) reasons.push('subject_major_unsupported');
  const acceptedAdapters = policy.accepted_adapters || {};
  const adapterMajor = acceptedAdapters[record.compatibility_claim.adapter_id];
  if (!Number.isInteger(adapterMajor)) reasons.push('adapter_not_accepted');
  else if (adapterMajor !== major(record.compatibility_claim.adapter_version)) reasons.push('adapter_major_unsupported');
  return {
    compatible: reasons.length === 0,
    reasons,
    source_contract: record.source_contract,
    adapter: { id: record.compatibility_claim.adapter_id, version: record.compatibility_claim.adapter_version },
    subject: { id: record.subject.contract, version: record.subject.version }
  };
}

function temporalState(record, asOf) {
  const expires = record.expires_at ? new Date(record.expires_at) : null;
  return { expired: Boolean(expires && expires.getTime() <= asOf.getTime()) };
}

function stateReasons(state, record, compatibility, temporal) {
  if (state === 'revoked') return ['source_record_revoked'];
  if (state === 'incompatible') return compatibility.reasons;
  if (state === 'stale' || temporal.expired) return ['source_record_expired'];
  if (record.freshness.status === 'stale' || record.freshness.status === 'offline') return [`source_freshness_${record.freshness.status}`];
  return [];
}

function digest(value) {
  return `sha256:${createHash('sha256').update(canonicalJson(value)).digest('hex')}`;
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

function semanticVersion(value, label) {
  const version = requiredString(value, label);
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error(`${label} must be semantic version`);
  return version;
}

function major(version) { return Number(version.split('.')[0]); }
function instant(value, label) { const parsed = new Date(value); if (!value || Number.isNaN(parsed.getTime())) throw new Error(`${label} must be an ISO date-time`); return parsed; }
function optionalInstant(value, label) { return value == null || value === '' ? null : instant(value, label); }
function requiredString(value, label) { if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`); return value.trim(); }
function requiredInteger(value, label) { if (!Number.isInteger(value) || value < 0) throw new Error(`${label} must be a nonnegative integer`); return value; }

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
