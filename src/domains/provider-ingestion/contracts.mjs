import { createHash } from 'node:crypto';

export const INGESTIBLE_KINDS = Object.freeze([
  'product',
  'edge',
  'offer',
  'inventory',
  'composition',
  'entitlement'
]);

export class IngestionContractError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'IngestionContractError';
    this.code = code;
    this.details = details;
  }
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  }
  return value;
}

export function stableDigest(value) {
  return createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex');
}

function requiredString(value, path) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new IngestionContractError('invalid_batch', `${path} must be a non-empty string`, { path });
  }
  return value.trim();
}

export function validateBatch(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new IngestionContractError('invalid_batch', 'batch must be an object');
  }
  const provider = input.provider || {};
  const cursor = input.cursor || {};
  const freshness = input.freshness || {};
  const normalized = {
    provider: {
      id: requiredString(provider.id, 'provider.id'),
      fingerprint: requiredString(provider.fingerprint, 'provider.fingerprint'),
      adapter_version: requiredString(provider.adapter_version, 'provider.adapter_version')
    },
    cursor: {
      sequence: cursor.sequence,
      value: requiredString(cursor.value, 'cursor.value')
    },
    idempotency_key: requiredString(input.idempotency_key, 'idempotency_key'),
    freshness: {
      observed_at: requiredString(freshness.observed_at, 'freshness.observed_at'),
      status: freshness.status || 'online',
      complete_snapshot: freshness.complete_snapshot === true
    },
    operations: Array.isArray(input.operations) ? input.operations.map((operation, index) => ({
      action: requiredString(operation?.action, `operations[${index}].action`),
      kind: requiredString(operation?.kind, `operations[${index}].kind`),
      id: requiredString(operation?.id, `operations[${index}].id`),
      payload: operation?.payload === undefined ? null : structuredClone(operation.payload)
    })) : []
  };
  if (!Number.isSafeInteger(normalized.cursor.sequence) || normalized.cursor.sequence < 0) {
    throw new IngestionContractError('invalid_cursor', 'cursor.sequence must be a non-negative safe integer');
  }
  if (!['online', 'offline'].includes(normalized.freshness.status)) {
    throw new IngestionContractError('invalid_freshness', 'freshness.status must be online or offline');
  }
  if (!Number.isFinite(Date.parse(normalized.freshness.observed_at))) {
    throw new IngestionContractError('invalid_freshness', 'freshness.observed_at must be an ISO timestamp');
  }
  const seen = new Set();
  for (const operation of normalized.operations) {
    if (!['create', 'change', 'disappearance', 'tombstone'].includes(operation.action)) {
      throw new IngestionContractError('invalid_operation', `Unsupported action: ${operation.action}`);
    }
    if (!INGESTIBLE_KINDS.includes(operation.kind)) {
      throw new IngestionContractError('invalid_operation', `Unsupported kind: ${operation.kind}`);
    }
    const operationKey = `${operation.kind}:${operation.id}`;
    if (seen.has(operationKey)) {
      throw new IngestionContractError('duplicate_operation', `Batch contains more than one outcome for ${operationKey}`);
    }
    seen.add(operationKey);
    if (['create', 'change'].includes(operation.action) && (!operation.payload || typeof operation.payload !== 'object' || Array.isArray(operation.payload))) {
      throw new IngestionContractError('invalid_operation', `${operation.action} requires an object payload`, { operationKey });
    }
    if (['disappearance', 'tombstone'].includes(operation.action) && !normalized.freshness.complete_snapshot) {
      throw new IngestionContractError('unsafe_removal', `${operation.action} requires freshness.complete_snapshot=true`, { operationKey });
    }
  }
  return normalized;
}
