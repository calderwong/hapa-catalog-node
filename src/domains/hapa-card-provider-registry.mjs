import { createHash } from 'node:crypto';

export const CARD_PROVIDER_ROLES = Object.freeze(['authority', 'mirror', 'projection', 'archive', 'evidence']);
export const CARD_PROVIDER_MUTATION_MODES = Object.freeze(['read_only', 'proposal_only', 'action_contract']);

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

function fingerprint(value) {
  return createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');
}

function versionTuple(value) {
  const match = String(value).match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
  return match ? match.slice(1).map(Number) : null;
}

function compatibleVersion(value, range) {
  const tuple = versionTuple(value);
  if (!tuple) return false;
  const major = Number(String(range || '').match(/\d+/)?.[0]);
  return Number.isInteger(major) && tuple[0] === major;
}

export function validateCardProviderManifest(manifest, { supportedEntitySchemas = {} } = {}) {
  const errors = [];
  if (manifest?.schema_version !== 'hapa.card-provider.v1') errors.push('schema_version must be hapa.card-provider.v1.');
  if (!manifest?.provider_id || !String(manifest.provider_id).startsWith('provider:')) errors.push('provider_id must use the provider: namespace.');
  if (!manifest?.owner) errors.push('owner is required.');
  if (!CARD_PROVIDER_ROLES.includes(manifest?.source_role)) errors.push('source_role is unsupported.');
  if (!CARD_PROVIDER_MUTATION_MODES.includes(manifest?.mutation_mode)) errors.push('mutation_mode is unsupported.');
  if (!versionTuple(manifest?.adapter?.version)) errors.push('adapter.version must be semantic versioning.');
  if (!manifest?.adapter?.compatibility_range) errors.push('adapter.compatibility_range is required.');
  if (!['active', 'deprecated', 'disabled'].includes(manifest?.adapter?.lifecycle)) errors.push('adapter.lifecycle is unsupported.');
  if (!Array.isArray(manifest?.authority_scopes)) errors.push('authority_scopes must be an array.');
  if (!Array.isArray(manifest?.entities) || manifest.entities.length === 0) errors.push('entities must declare at least one native schema.');
  for (const entity of manifest?.entities || []) {
    if (!entity.kind || !entity.schema || !entity.version) errors.push('each entity requires kind, schema, and version.');
    const allowed = supportedEntitySchemas[entity.schema];
    if (!allowed || !compatibleVersion(entity.version, allowed)) errors.push(`unsupported entity schema: ${entity.schema}@${entity.version}`);
  }
  if (!['none', 'candidate_only'].includes(manifest?.commerce_eligibility)) errors.push('commerce_eligibility must be none or candidate_only.');
  if (!['kill_switch', 'last_known_good', 'quarantine'].includes(manifest?.capabilities?.failure_mode)) errors.push('capabilities.failure_mode is unsupported.');
  if (manifest?.capabilities?.kill_switch !== true) errors.push('capabilities.kill_switch must be supported.');
  if (!['none', 'soft', 'hard'].includes(manifest?.interfaces?.tombstone_behavior)) errors.push('interfaces.tombstone_behavior is unsupported.');
  if (!['idempotent_snapshot', 'idempotent_events', 'unsupported'].includes(manifest?.interfaces?.replay_semantics)) errors.push('interfaces.replay_semantics is unsupported.');
  if (!Array.isArray(manifest?.privacy?.classes) || !Array.isArray(manifest?.privacy?.prohibited_buyer_fields)) errors.push('privacy classes and prohibited buyer fields are required.');
  const serialized = JSON.stringify(manifest || {}).toLowerCase();
  if (/"(password|token|secret|api_key|private_key)"\s*:/.test(serialized)) errors.push('provider manifests may contain credential references, never credential material.');
  return { ok: errors.length === 0, errors };
}

export class CardProviderRegistry {
  constructor({ supportedEntitySchemas = {}, clock = () => new Date().toISOString() } = {}) {
    this.supportedEntitySchemas = { ...supportedEntitySchemas };
    this.clock = clock;
    this.providers = new Map();
    this.audit = [];
  }

  register(manifest, command = {}) {
    const providerId = String(manifest?.provider_id || 'provider:unknown');
    const before = this.providers.get(providerId) || null;
    const validation = validateCardProviderManifest(manifest, { supportedEntitySchemas: this.supportedEntitySchemas });
    const roleChange = Boolean(before && before.source_role !== manifest.source_role);
    const commerceChange = Boolean(before && before.commerce_eligibility !== manifest.commerce_eligibility);
    if (roleChange && !command.approvals?.source_role) validation.errors.push('source_role change requires an explicit approval reference.');
    if (commerceChange && !command.approvals?.commerce_eligibility) validation.errors.push('commerce_eligibility change requires an explicit approval reference.');
    if (!command.actor) validation.errors.push('actor is required for adapter lifecycle audit.');
    validation.ok = validation.errors.length === 0;

    const event = {
      sequence: this.audit.length + 1,
      at: command.at || this.clock(),
      actor: command.actor || 'unknown',
      provider_id: providerId,
      action: before ? 'provider_manifest_update' : 'provider_manifest_register',
      outcome: validation.ok ? 'accepted' : 'rejected',
      prior_fingerprint: before ? fingerprint(before) : null,
      proposed_fingerprint: fingerprint(manifest || {}),
      resulting_fingerprint: validation.ok ? fingerprint(manifest) : before ? fingerprint(before) : null,
      approvals: {
        source_role: command.approvals?.source_role || null,
        commerce_eligibility: command.approvals?.commerce_eligibility || null
      },
      errors: [...validation.errors],
      source_mutated: false,
      external_writes: 0
    };
    this.audit.push(Object.freeze(event));
    if (!validation.ok) return { ok: false, provider: before, validation, audit_event: event };
    const accepted = structuredClone(manifest);
    accepted.registry = { fingerprint: event.resulting_fingerprint, registered_at: event.at, registered_by: event.actor };
    this.providers.set(providerId, Object.freeze(accepted));
    return { ok: true, provider: accepted, validation, audit_event: event };
  }

  disable(providerId, { actor, reason, at } = {}) {
    const current = this.providers.get(providerId);
    if (!current) return { ok: false, error_code: 'provider_not_found' };
    if (!actor || !reason) return { ok: false, error_code: 'actor_and_reason_required' };
    const disabled = structuredClone(current);
    disabled.adapter.lifecycle = 'disabled';
    disabled.capabilities.enabled = [];
    const event = {
      sequence: this.audit.length + 1,
      at: at || this.clock(),
      actor,
      provider_id: providerId,
      action: 'provider_kill_switch',
      outcome: 'accepted',
      reason,
      prior_fingerprint: fingerprint(current),
      resulting_fingerprint: fingerprint(disabled),
      source_mutated: false,
      external_writes: 0
    };
    disabled.registry = { fingerprint: event.resulting_fingerprint, registered_at: event.at, registered_by: event.actor };
    this.providers.set(providerId, Object.freeze(disabled));
    this.audit.push(Object.freeze(event));
    return { ok: true, provider: disabled, audit_event: event };
  }

  get(providerId) {
    const provider = this.providers.get(providerId);
    return provider ? structuredClone(provider) : null;
  }

  events() {
    return this.audit.map(event => structuredClone(event));
  }
}
