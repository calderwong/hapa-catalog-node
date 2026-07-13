import { createHash } from 'node:crypto';

const QUERY_FIELDS = new Set(['product_id', 'source_family', 'schema_kind', 'semantic_type', 'truth_class', 'commerce_eligibility', 'availability_state', 'collection_id', 'relationship_type', 'tag']);
const ORDER_FIELDS = new Set(['product_id', 'title', 'source_family', 'semantic_type']);
const FORBIDDEN_BASIS = new Set(['media_count', 'fixture_price']);
const GUARDED_CLAIMS = new Set(['popularity', 'rarity', 'scarcity', 'value', 'recency']);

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

function time(value, path) {
  const normalized = text(value, path);
  if (!Number.isFinite(Date.parse(normalized))) throw new Error(`${path} must be an ISO timestamp`);
  return normalized;
}

function evidence(items, path) {
  if (!Array.isArray(items) || !items.length) throw new Error(`${path} requires evidence`);
  return items.map((item, index) => ({
    ref: text(item?.ref, `${path}[${index}].ref`),
    truth_status: text(item?.truth_status, `${path}[${index}].truth_status`),
    observed_at: time(item?.observed_at, `${path}[${index}].observed_at`)
  }));
}

function normalizePredicate(predicate, path) {
  const field = text(predicate?.field, `${path}.field`);
  if (!QUERY_FIELDS.has(field)) throw new Error(`non_deterministic_or_forbidden_query_field:${field}`);
  const operator = text(predicate?.operator, `${path}.operator`);
  if (!['eq', 'in', 'contains'].includes(operator)) throw new Error(`unsupported_query_operator:${operator}`);
  if (operator === 'in' && !Array.isArray(predicate.value)) throw new Error(`${path}.value must be an array for in`);
  return { field, operator, value: structuredClone(predicate.value) };
}

function normalizeQuery(value) {
  const predicates = (value?.all || []).map((item, index) => normalizePredicate(item, `selection.query.all[${index}]`));
  const order_by = (value?.order_by || [{ field: 'product_id', direction: 'asc' }]).map((item, index) => {
    const field = text(item?.field, `selection.query.order_by[${index}].field`);
    if (!ORDER_FIELDS.has(field)) throw new Error(`non_deterministic_or_forbidden_order_field:${field}`);
    const direction = item.direction || 'asc';
    if (!['asc', 'desc'].includes(direction)) throw new Error('order direction must be asc or desc');
    return { field, direction };
  });
  const limit = Number(value?.limit);
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('selection.query.limit must be a positive integer');
  return { all: predicates, order_by, limit };
}

export function createAuthoredShelfManifest(input) {
  const mode = text(input?.selection?.mode, 'selection.mode');
  if (!['explicit_membership', 'deterministic_query'].includes(mode)) throw new Error('selection.mode must be explicit_membership or deterministic_query');
  const selection = mode === 'explicit_membership'
    ? { mode, product_ids: [...new Set(input.selection.product_ids || [])].map((id, index) => text(id, `selection.product_ids[${index}]`)) }
    : { mode, query: normalizeQuery(input.selection.query) };
  if (mode === 'explicit_membership' && !selection.product_ids.length) throw new Error('explicit membership requires product IDs');
  const starts_at = time(input.schedule?.starts_at, 'schedule.starts_at');
  const expires_at = time(input.schedule?.expires_at, 'schedule.expires_at');
  if (Date.parse(expires_at) <= Date.parse(starts_at)) throw new Error('schedule expiry must follow start');
  const claims = (input.claims || []).map((claim, index) => {
    const claim_type = text(claim?.claim_type, `claims[${index}].claim_type`);
    const basis = text(claim?.basis, `claims[${index}].basis`);
    const normalizedClaim = claim_type.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const normalizedBasis = basis.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    if (GUARDED_CLAIMS.has(normalizedClaim) && FORBIDDEN_BASIS.has(normalizedBasis)) throw new Error(`forbidden_merchandising_inference:${normalizedClaim}:${normalizedBasis}`);
    return { claim_type, basis, evidence: evidence(claim.evidence, `claims[${index}].evidence`) };
  });
  const sourceBalance = {
    strategy: input.source_balance?.strategy || 'round_robin',
    enforcement: input.source_balance?.enforcement || 'advisory',
    min_distinct_sources: Number(input.source_balance?.min_distinct_sources || 1),
    max_items_per_source: Number(input.source_balance?.max_items_per_source || Number.MAX_SAFE_INTEGER),
    required_source_families: [...new Set(input.source_balance?.required_source_families || [])].sort()
  };
  if (sourceBalance.strategy !== 'round_robin' || !['advisory', 'hard'].includes(sourceBalance.enforcement)) throw new Error('unsupported source balance policy');
  if (!Number.isSafeInteger(sourceBalance.min_distinct_sources) || sourceBalance.min_distinct_sources < 1 || !Number.isSafeInteger(sourceBalance.max_items_per_source) || sourceBalance.max_items_per_source < 1) throw new Error('invalid source balance bounds');
  const fallbackStrategy = text(input.fallback?.strategy, 'fallback.strategy');
  if (!['empty', 'explicit_membership'].includes(fallbackStrategy)) throw new Error('fallback strategy must be empty or explicit_membership');
  const manifest = {
    contract_id: 'hapa.authored-merchandising-shelf.v1',
    shelf_id: text(input.shelf_id, 'shelf_id'),
    version: text(input.version, 'version'),
    selection,
    portfolio_scope: {
      source_families: [...new Set(input.portfolio_scope?.source_families || [])].sort(),
      semantic_types: [...new Set(input.portfolio_scope?.semantic_types || [])].sort(),
      truth_classes: [...new Set(input.portfolio_scope?.truth_classes || [])].sort(),
      commerce_eligibility: [...new Set(input.portfolio_scope?.commerce_eligibility || [])].sort()
    },
    source_balance: sourceBalance,
    curator: {
      actor_id: text(input.curator?.actor_id, 'curator.actor_id'),
      display_name: text(input.curator?.display_name, 'curator.display_name'),
      actor_type: text(input.curator?.actor_type, 'curator.actor_type'),
      evidence: evidence(input.curator?.evidence, 'curator.evidence')
    },
    explanation: text(input.explanation, 'explanation'),
    truth_class: text(input.truth_class, 'truth_class'),
    claims,
    schedule: { starts_at, expires_at },
    fallback: {
      strategy: fallbackStrategy,
      product_ids: fallbackStrategy === 'explicit_membership' ? [...new Set(input.fallback.product_ids || [])].map((id, index) => text(id, `fallback.product_ids[${index}]`)) : [],
      explanation: text(input.fallback.explanation, 'fallback.explanation')
    },
    source_mutated: false,
    external_writes: 0
  };
  if (!['human', 'agent'].includes(manifest.curator.actor_type)) throw new Error('curator.actor_type must be human or agent');
  return { ...manifest, manifest_checksum: digest(manifest) };
}

function includesValue(recordValue, expected) {
  return Array.isArray(recordValue) ? recordValue.includes(expected) : String(recordValue ?? '').includes(String(expected));
}

function readField(record, field) {
  if (field === 'collection_id') return record.collection_ids || [];
  if (field === 'relationship_type') return record.relationship_types || [];
  if (field === 'tag') return record.tags || [];
  return record[field];
}

function matches(record, predicate) {
  const actual = readField(record, predicate.field);
  if (predicate.operator === 'eq') return actual === predicate.value;
  if (predicate.operator === 'in') return predicate.value.includes(actual);
  return includesValue(actual, predicate.value);
}

function inScope(record, scope) {
  return (!scope.source_families.length || scope.source_families.includes(record.source_family))
    && (!scope.semantic_types.length || scope.semantic_types.includes(record.semantic_type))
    && (!scope.truth_classes.length || scope.truth_classes.includes(record.truth_class))
    && (!scope.commerce_eligibility.length || scope.commerce_eligibility.includes(record.commerce_eligibility));
}

function sortRecords(records, orderBy) {
  return [...records].sort((left, right) => {
    for (const order of orderBy) {
      const comparison = String(left[order.field] ?? '').localeCompare(String(right[order.field] ?? ''));
      if (comparison) return order.direction === 'asc' ? comparison : -comparison;
    }
    return String(left.product_id).localeCompare(String(right.product_id));
  });
}

function roundRobin(records, limit) {
  const bySource = new Map();
  for (const record of records) {
    if (!bySource.has(record.source_family)) bySource.set(record.source_family, []);
    bySource.get(record.source_family).push(record);
  }
  const sources = [...bySource.keys()].sort();
  const selected = [];
  let index = 0;
  while (selected.length < limit && sources.some(source => index < bySource.get(source).length)) {
    for (const source of sources) {
      const record = bySource.get(source)[index];
      if (record && selected.length < limit) selected.push(record);
    }
    index += 1;
  }
  return selected;
}

function resolveFallback(manifest, index) {
  if (manifest.fallback.strategy === 'empty') return [];
  return manifest.fallback.product_ids.map(id => index.get(id)).filter(Boolean);
}

export function computeAuthoredShelf(inputManifest, { portfolio, current_page = [], as_of } = {}) {
  const manifest = createAuthoredShelfManifest(inputManifest);
  const portfolioCopy = structuredClone(portfolio || []);
  const index = new Map(portfolioCopy.map(record => [text(record.product_id, 'portfolio[].product_id'), record]));
  if (index.size !== portfolioCopy.length) throw new Error('portfolio contains duplicate product IDs');
  const evaluated_at = time(as_of, 'as_of');
  const active = Date.parse(evaluated_at) >= Date.parse(manifest.schedule.starts_at) && Date.parse(evaluated_at) < Date.parse(manifest.schedule.expires_at);
  const scoped = portfolioCopy.filter(record => inScope(record, manifest.portfolio_scope));
  let selected;
  let disposition = 'authored_selection';
  if (!active) {
    selected = resolveFallback(manifest, index);
    disposition = 'scheduled_fallback';
  } else if (manifest.selection.mode === 'explicit_membership') {
    selected = manifest.selection.product_ids.map(id => index.get(id)).filter(record => record && inScope(record, manifest.portfolio_scope));
  } else {
    const qualified = scoped.filter(record => manifest.selection.query.all.every(predicate => matches(record, predicate)));
    const ordered = sortRecords(qualified, manifest.selection.query.order_by);
    selected = roundRobin(ordered, manifest.selection.query.limit);
  }
  const sourceCounts = Object.fromEntries([...new Set(selected.map(record => record.source_family))].sort().map(source => [source, selected.filter(record => record.source_family === source).length]));
  const balance = {
    distinct_sources: Object.keys(sourceCounts).length,
    source_counts: sourceCounts,
    missing_required_sources: manifest.source_balance.required_source_families.filter(source => !sourceCounts[source]),
    over_limit_sources: Object.entries(sourceCounts).filter(([, count]) => count > manifest.source_balance.max_items_per_source).map(([source]) => source)
  };
  balance.satisfied = balance.distinct_sources >= manifest.source_balance.min_distinct_sources && !balance.missing_required_sources.length && !balance.over_limit_sources.length;
  if (active && manifest.source_balance.enforcement === 'hard' && !balance.satisfied) {
    selected = resolveFallback(manifest, index);
    disposition = 'source_balance_fallback';
  }
  const result = {
    contract_id: 'hapa.authored-merchandising-shelf-computation.v1',
    shelf_id: manifest.shelf_id,
    version: manifest.version,
    manifest_checksum: manifest.manifest_checksum,
    evaluated_at,
    disposition,
    product_ids: selected.map(record => record.product_id),
    member_reasons: selected.map(record => ({ product_id: record.product_id, reason: manifest.selection.mode === 'explicit_membership' ? 'explicit_membership' : disposition.includes('fallback') ? 'fallback_membership' : 'deterministic_query_match' })),
    source_balance: balance,
    portfolio_records_examined: portfolioCopy.length,
    scoped_portfolio_records: scoped.length,
    current_page_records_ignored: Array.isArray(current_page) ? current_page.length : 0,
    inferred_rankings_used: [],
    source_mutated: false,
    external_writes: 0
  };
  return { ...result, computation_checksum: digest(result) };
}
