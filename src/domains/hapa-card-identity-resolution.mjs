import { createHash } from 'node:crypto';

export const CARD_IDENTITY_DECISION_TYPES = Object.freeze(['same_as', 'projection_of', 'variation_of', 'distinct_from', 'no_merge']);

function sha256(value) { return createHash('sha256').update(value).digest('hex'); }
function stable(value) { if (Array.isArray(value)) return value.map(stable); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])); return value; }
function digest(value) { return sha256(JSON.stringify(stable(value))); }
function normalizedTitle(value) { return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

export function createCardIdentityDecision(input) {
  const decision = {
    contract_id: 'hapa.card-identity-resolution.v1',
    decision_id: String(input.decision_id || `identity-decision:${digest(input).slice(0, 32)}`),
    decision_type: String(input.decision_type),
    from_product_id: String(input.from_product_id),
    to_product_id: String(input.to_product_id),
    evidence: (input.evidence || []).map(item => ({ ref: String(item.ref), kind: String(item.kind), truth_status: item.truth_status || 'source_backed' })),
    confidence: Number(input.confidence),
    authority: input.authority || 'source_evidence',
    actor: input.actor || 'system:identity-resolver',
    reason: String(input.reason || ''),
    source_versions: { ...(input.source_versions || {}) },
    effective_at: input.effective_at || '2026-07-10T00:00:00.000Z',
    source_mutated: false
  };
  const validation = validateCardIdentityDecision(decision);
  if (!validation.ok) throw new Error(validation.errors.join('; '));
  return decision;
}

export function validateCardIdentityDecision(value) {
  const errors = [];
  if (value?.contract_id !== 'hapa.card-identity-resolution.v1') errors.push('unsupported contract_id');
  if (!String(value?.decision_id || '').startsWith('identity-decision:')) errors.push('decision_id must be stable');
  if (!CARD_IDENTITY_DECISION_TYPES.includes(value?.decision_type)) errors.push('unsupported decision_type');
  if (!value?.from_product_id || !value?.to_product_id || value.from_product_id === value.to_product_id) errors.push('two distinct product IDs are required');
  if (!Array.isArray(value?.evidence) || !value.evidence.length) errors.push('evidence is required');
  const linkDecision = ['same_as', 'projection_of'].includes(value?.decision_type);
  const titleOnlyEvidence = Array.isArray(value?.evidence) && value.evidence.length > 0 && value.evidence.every(item => ['normalized_title', 'title_similarity', 'same_title'].includes(String(item?.kind || '').toLowerCase().replace(/[^a-z0-9]+/g, '_')));
  if (linkDecision && titleOnlyEvidence) errors.push('normalized title evidence cannot merge identities alone');
  if (!Number.isFinite(value?.confidence) || value.confidence < 0 || value.confidence > 1) errors.push('confidence must be between 0 and 1');
  if (!['source_evidence', 'curator_override'].includes(value?.authority)) errors.push('unsupported authority');
  if (!value?.actor || !value?.reason || !Object.keys(value?.source_versions || {}).length) errors.push('actor, reason, and source_versions are required');
  if (value?.authority === 'curator_override' && !String(value.actor).startsWith('identity:')) errors.push('curator override requires an identity actor');
  if (value?.source_mutated !== false) errors.push('source_mutated must be false');
  return { ok: errors.length === 0, errors };
}

export class CardIdentityResolver {
  constructor(records = [], decisions = []) {
    this.records = new Map(records.map(record => [String(record.product_id), { ...record, product_id: String(record.product_id) }]));
    if (this.records.size !== records.length) throw new Error('duplicate product_id in identity input');
    this.decisions = decisions.map(decision => ({ ...decision }));
    this.result = this.resolve();
  }

  resolve() {
    const parent = new Map([...this.records.keys()].map(id => [id, id]));
    const owner = new Map([...this.records.keys()].map(id => [id, id]));
    const excluded = new Set();
    const relationships = [];
    const find = id => { let cursor = id; const seen = new Set(); while (parent.get(cursor) !== cursor) { if (seen.has(cursor)) throw new Error('identity_cycle'); seen.add(cursor); cursor = parent.get(cursor); } return cursor; };
    const union = (left, right) => { const a = find(left); const b = find(right); if (a === b) return; const ordered = [a, b].sort(); parent.set(ordered[1], ordered[0]); };
    for (const decision of this.decisions) {
      const validation = validateCardIdentityDecision(decision); if (!validation.ok) throw new Error(validation.errors.join('; '));
      if (!this.records.has(decision.from_product_id) || !this.records.has(decision.to_product_id)) throw new Error('identity_decision_unknown_product');
      const pair = [decision.from_product_id, decision.to_product_id].sort().join('|');
      const fromRecord = this.records.get(decision.from_product_id);
      const toRecord = this.records.get(decision.to_product_id);
      if (['same_as', 'projection_of'].includes(decision.decision_type) && fromRecord.independent_forge_id && toRecord.independent_forge_id && fromRecord.independent_forge_id !== toRecord.independent_forge_id) throw new Error('independently_forged_identity_merge_forbidden');
      if (['distinct_from', 'no_merge'].includes(decision.decision_type)) excluded.add(pair);
      if (decision.decision_type === 'same_as') { if (excluded.has(pair)) throw new Error('identity_decision_conflict'); union(decision.from_product_id, decision.to_product_id); }
      if (decision.decision_type === 'projection_of') { if (excluded.has(pair)) throw new Error('identity_decision_conflict'); owner.set(decision.from_product_id, decision.to_product_id); union(decision.from_product_id, decision.to_product_id); }
      relationships.push({ decision_id: decision.decision_id, edge_type: decision.decision_type, from_product_id: decision.from_product_id, to_product_id: decision.to_product_id, evidence: decision.evidence, confidence: decision.confidence, authority: decision.authority, resolution_state: 'resolved' });
    }
    const resolveOwner = id => { let cursor = id; const seen = new Set(); while (owner.get(cursor) !== cursor) { if (seen.has(cursor)) throw new Error('projection_owner_cycle'); seen.add(cursor); cursor = owner.get(cursor); } return cursor; };
    const membersByRoot = new Map();
    for (const id of this.records.keys()) { const root = find(id); if (!membersByRoot.has(root)) membersByRoot.set(root, []); membersByRoot.get(root).push(id); }
    const identities = [...membersByRoot.values()].map(members => {
      members.sort(); const preferredOwners = members.map(resolveOwner); const ownerProductId = preferredOwners.find(id => !members.some(member => owner.get(id) !== id && member === id)) || preferredOwners.sort()[0];
      return { identity_id: `hapa-identity:${digest(members).slice(0, 40)}`, member_product_ids: members, commerce_owner_product_id: resolveOwner(ownerProductId), identity_checksum: digest(members), source_ids: members.map(id => ({ product_id: id, provider_id: this.records.get(id).provider_id, source_id: this.records.get(id).source_id })) };
    }).sort((a, b) => a.identity_id.localeCompare(b.identity_id));
    const identityByProduct = new Map(); for (const identity of identities) for (const id of identity.member_product_ids) identityByProduct.set(id, identity);
    const titleGroups = new Map(); for (const record of this.records.values()) { const key = normalizedTitle(record.title); if (!key) continue; if (!titleGroups.has(key)) titleGroups.set(key, []); titleGroups.get(key).push(record.product_id); }
    const recommendations = [...titleGroups.entries()].filter(([, ids]) => ids.length > 1).map(([key, ids]) => ({ recommendation_id: `identity-recommendation:${digest({ key, ids: ids.sort() }).slice(0, 32)}`, recommendation_type: 'same_title_edition_candidate', product_ids: ids.sort(), identity_effect: 'none', requires_evidence_or_curator_decision: true }));
    return { contract_id: 'hapa.card-identity-resolution-result.v1', identities, relationships, recommendations, identityByProduct, resolveOwner, source_mutated: false };
  }

  identityFor(productId) { const identity = this.result.identityByProduct.get(productId); return identity ? structuredClone(identity) : null; }
  commerceOwner(productId) { if (!this.records.has(productId)) return null; return this.result.resolveOwner(productId); }
}

export function dedupeIdentityCommerceRecords(resolver, records, { kind, logicalKey }) {
  const accepted = []; const duplicates = []; const index = new Map();
  for (const record of records) {
    const owner = resolver.commerceOwner(record.product_id);
    if (!owner) throw new Error(`unknown commerce product: ${record.product_id}`);
    const nativeKey = logicalKey(record);
    const canonicalKey = `${kind}:${owner}:${nativeKey}`;
    if (index.has(canonicalKey)) { const first = index.get(canonicalKey); first.source_product_ids = [...new Set([...first.source_product_ids, record.product_id])].sort(); duplicates.push({ canonical_key: canonicalKey, duplicate_product_id: record.product_id, retained_product_id: first.product_id, disposition: 'suppressed_projection_duplicate' }); continue; }
    const projected = { ...record, product_id: owner, canonical_key: canonicalKey, source_product_ids: [record.product_id] };
    index.set(canonicalKey, projected); accepted.push(projected);
  }
  return { kind, accepted, duplicates, input_count: records.length, accepted_count: accepted.length, duplicate_count: duplicates.length, source_mutated: false };
}
