import { createHash } from 'node:crypto';

export const AVATAR_NODE_MEDIA_PROVIDER_ID = 'provider:hapa-avatar-node-media';

const PRIVATE_KEY = /(^|_)(prompt|negative_prompt|system_prompt|path|filepath|directory|seed|private_seed|credential|credentials|token|api_key|apikey|secret|password|generation|generation_controls|sampler|steps|cfg|cfg_scale|controlnet|workflow|command)($|_)/i;
const PRIVATE_VALUE = /(^file:\/\/|^\/Users\/|^\/home\/|^[A-Za-z]:\\|\bsk-[A-Za-z0-9_-]{12,})/;

function isPrivateKey(key, value) {
  if (key === 'generation_invocations' && value === 0) return false;
  return PRIVATE_KEY.test(key);
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
}

function text(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} must be a non-empty string`);
  return value.trim();
}

function timestamp(value, path) {
  const normalized = text(value, path);
  if (!Number.isFinite(Date.parse(normalized))) throw new Error(`${path} must be an ISO timestamp`);
  return normalized;
}

function normalizeEvidence(items, path) {
  if (!Array.isArray(items) || !items.length) throw new Error(`${path} requires explicit evidence`);
  return items.map((item, index) => ({
    ref: text(item?.ref, `${path}[${index}].ref`),
    truth_status: text(item?.truth_status, `${path}[${index}].truth_status`),
    observed_at: timestamp(item?.observed_at, `${path}[${index}].observed_at`)
  }));
}

export function sanitizeAvatarMediaProjection(value) {
  if (Array.isArray(value)) return value.map(sanitizeAvatarMediaProjection).filter(item => item !== undefined);
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && PRIVATE_VALUE.test(value)) return undefined;
    return value;
  }
  const output = {};
  for (const [key, child] of Object.entries(value)) {
    if (isPrivateKey(key, child)) continue;
    const sanitized = sanitizeAvatarMediaProjection(child);
    if (sanitized !== undefined) output[key] = sanitized;
  }
  return output;
}

export function scanAvatarMediaProjectionPrivacy(value, path = '$') {
  const findings = [];
  if (Array.isArray(value)) {
    value.forEach((item, index) => findings.push(...scanAvatarMediaProjectionPrivacy(item, `${path}[${index}]`)));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (isPrivateKey(key, child)) findings.push({ path: `${path}.${key}`, reason: 'private_key' });
      findings.push(...scanAvatarMediaProjectionPrivacy(child, `${path}.${key}`));
    }
  } else if (typeof value === 'string' && PRIVATE_VALUE.test(value)) {
    findings.push({ path, reason: 'private_value' });
  }
  return findings;
}

function normalizedPublicMedia(record) {
  const media = sanitizeAvatarMediaProjection(record.public_media || {});
  return {
    media_id: record.media_id,
    media_type: media.media_type || 'unknown',
    mime_type: media.mime_type || null,
    public_url: media.public_url || null,
    alt: media.alt || null,
    width: Number.isFinite(Number(media.width)) ? Number(media.width) : null,
    height: Number.isFinite(Number(media.height)) ? Number(media.height) : null,
    duration_seconds: Number.isFinite(Number(media.duration_seconds)) ? Number(media.duration_seconds) : null
  };
}

export function projectAvatarNodeMediaLineage(input, { expected_provider_id = AVATAR_NODE_MEDIA_PROVIDER_ID } = {}) {
  const bundle = structuredClone(input);
  const provider_id = text(bundle.provider_id, 'provider_id');
  if (provider_id !== expected_provider_id) throw new Error(`provider_identity_mismatch:${provider_id}`);
  const export_id = text(bundle.export_id, 'export_id');
  const export_version = text(bundle.export_version, 'export_version');
  const exported_at = timestamp(bundle.exported_at, 'exported_at');
  const export_evidence = normalizeEvidence(bundle.evidence, 'evidence');
  const knownCardRefs = new Set((bundle.known_card_refs || []).map(ref => `${text(ref.provider_id, 'known_card_refs[].provider_id')}::${text(ref.source_id, 'known_card_refs[].source_id')}`));
  const records = Array.isArray(bundle.records) ? bundle.records : [];
  const mediaIds = new Set();
  for (const record of records) {
    const mediaId = text(record?.media_id, 'records[].media_id');
    if (mediaIds.has(mediaId)) throw new Error(`duplicate_media_id:${mediaId}`);
    mediaIds.add(mediaId);
  }

  const buyer = [];
  const analytics = [];
  const quarantine = [];
  for (const rawRecord of records) {
    const record = structuredClone(rawRecord);
    const media_id = record.media_id;
    if (record.provider_id !== provider_id) {
      quarantine.push({ media_id, disposition: 'provider_id_mismatch', expected_provider_id: provider_id, observed_provider_id: record.provider_id || null });
      continue;
    }
    const cardProvider = record.card_ref?.provider_id;
    const cardSourceId = record.card_ref?.source_id;
    if (!cardProvider || !cardSourceId || !knownCardRefs.has(`${cardProvider}::${cardSourceId}`)) {
      quarantine.push({ media_id, disposition: 'unknown_card_source_id', card_ref: sanitizeAvatarMediaProjection(record.card_ref || {}) });
      continue;
    }
    let recordEvidence;
    try {
      recordEvidence = normalizeEvidence(record.evidence, `records.${media_id}.evidence`);
    } catch (error) {
      quarantine.push({ media_id, disposition: 'missing_explicit_evidence', error: error.message });
      continue;
    }
    const parent_media_id = record.lineage?.parent_media_id || null;
    const variant_of_media_id = record.lineage?.variant_of_media_id || null;
    const parentKnown = !parent_media_id || mediaIds.has(parent_media_id);
    const variantKnown = !variant_of_media_id || mediaIds.has(variant_of_media_id);
    const lineage = {
      variant: record.lineage?.variant || 'original',
      parent_media_id,
      variant_of_media_id,
      parent_state: parentKnown ? (parent_media_id ? 'resolved' : 'root') : 'unresolved',
      variant_state: variantKnown ? (variant_of_media_id ? 'resolved' : 'root') : 'unresolved',
      evidence: normalizeEvidence(record.lineage?.evidence || record.evidence, `records.${media_id}.lineage.evidence`)
    };
    const export_provenance = {
      provider_id,
      export_id,
      export_version,
      exported_at,
      artifact_checksum: text(record.export_provenance?.artifact_checksum, `records.${media_id}.export_provenance.artifact_checksum`),
      evidence: export_evidence
    };
    const base = {
      contract_id: 'hapa.avatar-node-media-lineage-projection.v1',
      projection_id: `avatar-media-projection:${digest([provider_id, media_id, export_id, export_version]).slice(0, 32)}`,
      provider_id,
      media_id,
      card_ref: { provider_id: cardProvider, source_id: cardSourceId },
      media: normalizedPublicMedia(record),
      lineage,
      export_provenance,
      evidence: recordEvidence,
      source_mutated: false,
      generation_invocations: 0,
      media_mutations: 0,
      external_writes: 0
    };
    buyer.push(sanitizeAvatarMediaProjection({ ...base, audience: 'buyer' }));
    analytics.push(sanitizeAvatarMediaProjection({
      ...base,
      audience: 'analytics',
      analytic_attributes: record.analytics || {},
      lineage_depth: Number.isSafeInteger(record.lineage?.depth) ? record.lineage.depth : null
    }));
  }
  buyer.sort((a, b) => a.media_id.localeCompare(b.media_id));
  analytics.sort((a, b) => a.media_id.localeCompare(b.media_id));
  quarantine.sort((a, b) => String(a.media_id).localeCompare(String(b.media_id)));
  const result = {
    contract_id: 'hapa.avatar-node-media-lineage-adapter-result.v1',
    provider: { provider_id, source_role: 'enrichment_authority', mutation_mode: 'read_only', export_id, export_version, exported_at },
    buyer,
    analytics,
    quarantine,
    report: {
      input_records: records.length,
      projected_records: buyer.length,
      quarantined_records: quarantine.length,
      unresolved_parent_links: buyer.filter(item => item.lineage.parent_state === 'unresolved').length,
      unresolved_variant_links: buyer.filter(item => item.lineage.variant_state === 'unresolved').length,
      privacy_findings: scanAvatarMediaProjectionPrivacy({ buyer, analytics }).length,
      generation_invocations: 0,
      media_mutations: 0,
      external_writes: 0,
      source_mutated: false
    }
  };
  return { ...result, result_digest: digest(result) };
}
