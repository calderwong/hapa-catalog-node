import { createHash } from 'node:crypto';

export const COMMERCE_SNAPSHOT_STAGES = Object.freeze(['cart', 'order', 'receipt', 'entitlement']);

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

export function stableCommerceBytes(value) {
  return JSON.stringify(stable(value));
}

function digest(value) {
  return createHash('sha256').update(stableCommerceBytes(value)).digest('hex');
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

function evidence(value, path) {
  if (!Array.isArray(value) || !value.length) throw new Error(`${path} requires evidence`);
  return value.map((item, index) => ({
    ref: text(item?.ref, `${path}[${index}].ref`),
    observed_at: timestamp(item?.observed_at, `${path}[${index}].observed_at`),
    truth_status: text(item?.truth_status, `${path}[${index}].truth_status`)
  }));
}

function normalizeNativeCard(value) {
  return {
    record_kind: 'native_card_identity',
    native_identity_id: text(value?.native_identity_id, 'native_card.native_identity_id'),
    provider_id: text(value?.provider_id, 'native_card.provider_id'),
    source_id: text(value?.source_id, 'native_card.source_id'),
    source_version: text(value?.source_version, 'native_card.source_version'),
    source_snapshot_checksum: text(value?.source_snapshot_checksum, 'native_card.source_snapshot_checksum')
  };
}

function normalizeProjection(value) {
  return {
    record_kind: 'catalog_projection',
    projection_id: text(value?.projection_id, 'catalog_projection.projection_id'),
    identity_id: text(value?.identity_id, 'catalog_projection.identity_id'),
    edition_id: text(value?.edition_id, 'catalog_projection.edition_id'),
    projection_version: text(value?.projection_version, 'catalog_projection.projection_version')
  };
}

function normalizeFact(value, path, states) {
  const state = text(value?.state, `${path}.state`);
  if (!states.includes(state)) throw new Error(`${path}.state must be one of ${states.join(', ')}`);
  return { state, evidence: evidence(value?.evidence, `${path}.evidence`) };
}

function normalizeTruthAxes(value) {
  return {
    discovery: normalizeFact(value?.discovery, 'truth_axes.discovery', ['discoverable', 'hidden', 'unknown']),
    compatibility: normalizeFact(value?.compatibility, 'truth_axes.compatibility', ['compatible', 'incompatible', 'unknown']),
    ownership: normalizeFact(value?.ownership, 'truth_axes.ownership', ['owned', 'not_owned', 'unknown']),
    sellability: normalizeFact(value?.sellability, 'truth_axes.sellability', ['eligible', 'ineligible', 'unknown'])
  };
}

function normalizePolicy(value) {
  const decision = text(value?.decision, 'eligibility_policy.decision');
  if (!['eligible', 'ineligible', 'unknown'].includes(decision)) throw new Error('eligibility_policy.decision must be eligible, ineligible, or unknown');
  return {
    contract_id: 'hapa.card-commerce-eligibility-policy-decision.v1',
    decision_id: text(value?.decision_id, 'eligibility_policy.decision_id'),
    policy_id: text(value?.policy_id, 'eligibility_policy.policy_id'),
    policy_version: text(value?.policy_version, 'eligibility_policy.policy_version'),
    policy_checksum: text(value?.policy_checksum, 'eligibility_policy.policy_checksum'),
    decision,
    evaluated_at: timestamp(value?.evaluated_at, 'eligibility_policy.evaluated_at'),
    evidence: evidence(value?.evidence, 'eligibility_policy.evidence')
  };
}

export function createEmptyCommerceBoundaryState() {
  return { contract_id: 'hapa.card-commerce-boundary-state.v1', mappings: [], snapshots: [], idempotency: {}, external_writes: 0 };
}

function normalizeState(input) {
  return {
    contract_id: 'hapa.card-commerce-boundary-state.v1',
    mappings: structuredClone(input?.mappings || []),
    snapshots: structuredClone(input?.snapshots || []),
    idempotency: structuredClone(input?.idempotency || {}),
    external_writes: 0
  };
}

function commercialize(state, command) {
  const native_card = normalizeNativeCard(command.native_card);
  const catalog_projection = normalizeProjection(command.catalog_projection);
  const truth_axes = normalizeTruthAxes(command.truth_axes);
  const eligibility_policy = normalizePolicy(command.eligibility_policy);
  if (eligibility_policy.decision !== 'eligible' || truth_axes.sellability.state !== 'eligible') {
    throw new Error('commerce_creation_rejected_by_eligibility_policy');
  }
  const keys = {
    commercialization_key: text(command.commercialization_key, 'commercialization_key'),
    sku_key: text(command.sku_key, 'sku_key'),
    offer_key: text(command.offer_key, 'offer_key'),
    stock_key: text(command.stock_key, 'stock_key')
  };
  const identitySeed = { provider_id: native_card.provider_id, source_id: native_card.source_id, edition_id: catalog_projection.edition_id, commercialization_key: keys.commercialization_key };
  const product_id = `product:${digest(identitySeed).slice(0, 32)}`;
  const sku_id = `sku:${digest([product_id, keys.sku_key]).slice(0, 32)}`;
  const offer_id = `offer:${digest([sku_id, keys.offer_key]).slice(0, 32)}`;
  const stock_id = `stock:${digest([sku_id, keys.stock_key]).slice(0, 32)}`;
  if (state.mappings.some(item => item.offer_record.offer_id === offer_id)) throw new Error('commerce_offer_already_exists');
  const mapping = {
    contract_id: 'hapa.card-commerce-mapping.v1',
    mapping_id: `commerce-mapping:${digest([native_card.native_identity_id, product_id, sku_id, offer_id]).slice(0, 32)}`,
    native_card_record: native_card,
    catalog_projection_record: catalog_projection,
    product_record: { record_kind: 'commerce_product', product_id, native_identity_ref: native_card.native_identity_id, identity_id_at_creation: catalog_projection.identity_id, edition_id_at_creation: catalog_projection.edition_id },
    sku_record: { record_kind: 'commerce_sku', sku_id, product_id, sku_key: keys.sku_key },
    offer_record: { record_kind: 'commerce_offer', offer_id, sku_id, offer_key: keys.offer_key, offer_version: 1, price: structuredClone(command.price), status: 'active' },
    stock_record: { record_kind: 'commerce_stock', stock_id, sku_id, stock_key: keys.stock_key, available: Number(command.available) },
    truth_axes,
    eligibility_policy,
    created_at: timestamp(command.created_at, 'created_at'),
    source_mutated: false,
    external_writes: 0
  };
  if (!Number.isSafeInteger(mapping.stock_record.available) || mapping.stock_record.available < 0) throw new Error('available must be a non-negative integer');
  if (!mapping.offer_record.price || typeof mapping.offer_record.price !== 'object') throw new Error('price must be an object');
  state.mappings.push(mapping);
  state.mappings.sort((a, b) => a.mapping_id.localeCompare(b.mapping_id));
  return structuredClone(mapping);
}

function reviseOffer(state, command) {
  const mapping = state.mappings.find(item => item.mapping_id === command.mapping_id);
  if (!mapping) throw new Error('unknown_commerce_mapping');
  mapping.offer_record = {
    ...mapping.offer_record,
    offer_version: mapping.offer_record.offer_version + 1,
    price: command.price === undefined ? structuredClone(mapping.offer_record.price) : structuredClone(command.price),
    status: command.status === undefined ? mapping.offer_record.status : text(command.status, 'status'),
    revision_id: text(command.revision_id, 'revision_id'),
    revised_at: timestamp(command.revised_at, 'revised_at')
  };
  return structuredClone(mapping.offer_record);
}

function captureSnapshot(state, command) {
  const stage = text(command.stage, 'stage');
  if (!COMMERCE_SNAPSHOT_STAGES.includes(stage)) throw new Error(`unsupported snapshot stage ${stage}`);
  const mapping = state.mappings.find(item => item.mapping_id === command.mapping_id);
  if (!mapping) throw new Error('unknown_commerce_mapping');
  const quantity = Number(command.quantity ?? 1);
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('quantity must be a positive integer');
  const snapshot_key = text(command.snapshot_key, 'snapshot_key');
  const captured_at = timestamp(command.captured_at, 'captured_at');
  const payload = {
    native_card_record: structuredClone(mapping.native_card_record),
    catalog_projection_record: structuredClone(mapping.catalog_projection_record),
    product_record: structuredClone(mapping.product_record),
    sku_record: structuredClone(mapping.sku_record),
    offer_record: structuredClone(mapping.offer_record),
    stock_record: structuredClone(mapping.stock_record),
    truth_axes: structuredClone(mapping.truth_axes),
    eligibility_policy: structuredClone(mapping.eligibility_policy),
    quantity
  };
  const snapshot = {
    contract_id: 'hapa.card-commerce-historical-snapshot.v1',
    snapshot_id: `${stage}-snapshot:${digest([stage, snapshot_key]).slice(0, 32)}`,
    record_kind: `${stage}_snapshot`,
    stage,
    snapshot_key,
    captured_at,
    payload,
    payload_checksum: digest(payload),
    immutable: true,
    source_mutated: false,
    external_writes: 0
  };
  if (stage === 'entitlement') snapshot.entitlement_record = { record_kind: 'commerce_entitlement', entitlement_id: `entitlement:${digest([snapshot.snapshot_id, mapping.product_record.product_id]).slice(0, 32)}`, product_id: mapping.product_record.product_id, policy_decision_id: mapping.eligibility_policy.decision_id };
  const existing = state.snapshots.find(item => item.snapshot_id === snapshot.snapshot_id);
  if (existing) {
    if (stableCommerceBytes(existing) !== stableCommerceBytes(snapshot)) throw new Error('historical_snapshot_key_conflict');
    return structuredClone(existing);
  }
  state.snapshots.push(snapshot);
  state.snapshots.sort((a, b) => a.snapshot_id.localeCompare(b.snapshot_id));
  return structuredClone(snapshot);
}

export function applyCommerceBoundaryCommand(inputState, inputCommand) {
  const state = normalizeState(inputState);
  const command = structuredClone(inputCommand);
  const idempotency_key = text(command.idempotency_key, 'idempotency_key');
  const commandDigest = digest(command);
  const prior = state.idempotency[idempotency_key];
  if (prior) {
    if (prior.command_digest !== commandDigest) throw new Error('idempotency_key_conflict');
    return { state, result: structuredClone(prior.result), replayed: true, external_writes: 0 };
  }
  let result;
  if (command.type === 'commercialize') result = commercialize(state, command);
  else if (command.type === 'revise_offer') result = reviseOffer(state, command);
  else if (command.type === 'capture_snapshot') result = captureSnapshot(state, command);
  else throw new Error(`unsupported commerce boundary command ${command.type}`);
  state.idempotency[idempotency_key] = { command_digest: commandDigest, result: structuredClone(result) };
  return { state, result, replayed: false, external_writes: 0 };
}
