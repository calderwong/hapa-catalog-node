import { createHash } from 'node:crypto';

export const ANALYTIC_RESULT_CELL_CONTRACT = 'hapa.analytics-result-cell.v1';

const TRUTH_KINDS = new Set(['fixture', 'production', 'forecast', 'scenario', 'missing']);
const TRUTH_CLASSES = new Set(['fixture_proof', 'verified_fact', 'measured_outcome', 'production_evidence', 'model_output', 'assumption', 'agent_inference', 'scaffold']);
const COMPLETENESS = new Set(['complete', 'partial', 'missing']);
const QUALITY_STATES = new Set(['passed', 'warning', 'failed', 'unknown']);
const QUALITY_RANK = { passed: 0, unknown: 1, warning: 2, failed: 3 };
const PRIVACY_DECISIONS = new Set(['allow', 'suppress']);

export function createAnalyticResultCell(contribution, options = {}) {
  return aggregateAnalyticResultCell([contribution], options);
}

export function aggregateAnalyticResultCell(contributions, options = {}) {
  const asOf = parseInstant(options.as_of, 'as_of');
  const normalized = (contributions || []).map(item => normalizeContribution(item, asOf)).sort((a, b) => a.contribution_id.localeCompare(b.contribution_id));
  if (!normalized.length) throw new Error('at least one contribution is required');
  const metricRef = requiredString(options.metric_ref || normalized[0].metric_ref, 'metric_ref');
  const coordinates = structuredClone(options.coordinates || normalized[0].coordinates);
  const coordinateFingerprint = digest(coordinates);
  for (const item of normalized) {
    if (item.metric_ref !== metricRef) throw new Error('all contributions must share metric_ref');
    if (digest(item.coordinates) !== coordinateFingerprint) throw new Error('all contributions must share coordinates');
  }

  const privacyBlocks = normalized.filter(item => item.privacy.decision === 'suppress');
  if (privacyBlocks.length) return suppressedCell({ normalized, privacyBlocks, metricRef, coordinates, asOf, options });

  const truthKinds = unique(normalized.map(item => item.truth.kind));
  const freshnessStates = unique(normalized.map(item => item.freshness.state));
  if (truthKinds.length > 1 && options.allow_mixed_truth !== true) throw new Error(`mixed truth requires explicit allow_mixed_truth: ${truthKinds.join(',')}`);
  if (freshnessStates.length > 1 && options.allow_mixed_freshness !== true) throw new Error(`mixed freshness requires explicit allow_mixed_freshness: ${freshnessStates.join(',')}`);

  const present = normalized.filter(item => item.truth.kind !== 'missing' && item.value != null);
  const aggregation = options.aggregation || 'sum';
  const value = aggregateValues(present, aggregation);
  const mixed = truthKinds.length > 1 || freshnessStates.length > 1;
  const allMissing = present.length === 0;
  const completenessStates = unique(normalized.map(item => item.completeness));
  const completeness = allMissing ? 'missing' : completenessStates.length === 1 && completenessStates[0] === 'complete' ? 'complete' : 'partial';
  const confidence = aggregateConfidence(normalized, allMissing);
  const quality = aggregateQuality(normalized);
  const lineage = dedupeLineage(normalized.flatMap(item => item.lineage));
  const contributors = normalized.map(contributorSummary);
  return freezeResult({
    cell_id: cellId({ metricRef, coordinates, aggregation, contributors, asOf: asOf.toISOString() }),
    metric_ref: metricRef,
    coordinates,
    value,
    value_type: allMissing ? 'null' : valueType(value),
    aggregation,
    composition: {
      mode: allMissing ? 'missing' : mixed ? 'mixed' : 'homogeneous',
      mixed_truth_explicitly_allowed: truthKinds.length > 1 ? true : null,
      mixed_freshness_explicitly_allowed: freshnessStates.length > 1 ? true : null,
      contributor_count: normalized.length,
      contributing_truth_kinds: truthKinds,
      contributing_truth_classes: unique(normalized.map(item => item.truth.class)),
      contributing_freshness_states: freshnessStates,
      contributing_source_refs: unique(lineage.map(item => item.source_ref)),
      contributing_completeness: completenessStates,
      contributors
    },
    truth: {
      mode: allMissing ? 'missing' : mixed ? 'mixed' : 'single',
      kind: truthKinds.length === 1 ? truthKinds[0] : null,
      class: unique(normalized.map(item => item.truth.class)).length === 1 ? normalized[0].truth.class : null
    },
    freshness: aggregateFreshness(normalized, asOf),
    quality,
    confidence,
    completeness,
    lineage,
    privacy: { decision: 'allow', policy_refs: unique(normalized.map(item => item.privacy.policy_ref)), suppressed_contributors: 0 },
    observed_as_of: asOf.toISOString(),
    authority_effect: 'none',
    external_writes: 0
  });
}

function suppressedCell({ normalized, privacyBlocks, metricRef, coordinates, asOf, options }) {
  const policyRefs = unique(privacyBlocks.map(item => item.privacy.policy_ref));
  return freezeResult({
    cell_id: cellId({ metricRef, coordinates, privacy: 'suppressed', policyRefs, asOf: asOf.toISOString() }),
    metric_ref: metricRef,
    coordinates,
    value: null,
    value_type: 'null',
    aggregation: options.aggregation || 'sum',
    composition: {
      mode: 'suppressed',
      mixed_truth_explicitly_allowed: null,
      mixed_freshness_explicitly_allowed: null,
      contributor_count: normalized.length,
      contributing_truth_kinds: [],
      contributing_truth_classes: [],
      contributing_freshness_states: [],
      contributing_source_refs: [],
      contributing_completeness: ['suppressed'],
      contributors: []
    },
    truth: { mode: 'suppressed', kind: null, class: null },
    freshness: { state: 'suppressed', oldest_observed_at: null, newest_observed_at: null, oldest_ingested_at: null, newest_ingested_at: null, evaluated_at: asOf.toISOString() },
    quality: { status: 'suppressed', score: null, issue_codes: [] },
    confidence: { eligible: false, score: null, reason_codes: ['privacy_suppressed'] },
    completeness: 'suppressed',
    lineage: [],
    privacy: { decision: 'suppress', policy_refs: policyRefs, suppressed_contributors: privacyBlocks.length },
    observed_as_of: asOf.toISOString(),
    authority_effect: 'none',
    external_writes: 0
  });
}

function normalizeContribution(item, asOf) {
  const truthKind = item?.truth?.kind;
  const truthClass = item?.truth?.class;
  if (!TRUTH_KINDS.has(truthKind)) throw new Error('unsupported truth kind');
  if (!TRUTH_CLASSES.has(truthClass)) throw new Error('unsupported truth class');
  const completeness = item.completeness || (truthKind === 'missing' ? 'missing' : 'complete');
  if (!COMPLETENESS.has(completeness)) throw new Error('unsupported completeness');
  if (truthKind === 'missing' && item.value != null) throw new Error('missing contribution value must be null');
  if (truthKind !== 'missing' && item.value == null && completeness === 'complete') throw new Error('complete contribution value cannot be null');
  const observed = parseInstant(item.freshness?.observed_at, 'freshness observed_at');
  const ingested = parseInstant(item.freshness?.ingested_at, 'freshness ingested_at');
  if (ingested < observed) throw new Error('ingested_at cannot precede observed_at');
  const maxAgeSeconds = nonnegativeInteger(item.freshness?.max_age_seconds, 'max_age_seconds');
  const derivedState = asOf.getTime() - observed.getTime() > maxAgeSeconds * 1000 ? 'stale' : 'fresh';
  const declaredState = item.freshness?.state;
  if (!['fresh', 'stale'].includes(declaredState)) throw new Error('freshness state must be fresh or stale');
  const freshnessState = declaredState === 'stale' || derivedState === 'stale' ? 'stale' : 'fresh';
  const qualityStatus = item.quality?.status;
  if (!QUALITY_STATES.has(qualityStatus)) throw new Error('unsupported quality status');
  const qualityScore = nullableUnitNumber(item.quality?.score, 'quality score');
  const confidenceEligible = Boolean(item.confidence?.eligible);
  const confidenceScore = nullableUnitNumber(item.confidence?.score, 'confidence score');
  if (!confidenceEligible && confidenceScore != null) throw new Error('ineligible confidence must not carry a score');
  if (confidenceEligible && confidenceScore == null) throw new Error('eligible confidence requires a score');
  const privacyDecision = item.privacy?.decision;
  if (!PRIVACY_DECISIONS.has(privacyDecision)) throw new Error('privacy decision must be allow or suppress');
  const lineage = (item.lineage || []).map((row, index) => {
    const fingerprint = requiredString(row?.fingerprint, `lineage[${index}].fingerprint`);
    if (!/^sha256:[a-f0-9]{64}$/.test(fingerprint)) throw new Error(`lineage[${index}].fingerprint must be sha256:<64 lowercase hex>`);
    return {
      source_ref: requiredString(row?.source_ref, `lineage[${index}].source_ref`),
      transform_ref: requiredString(row?.transform_ref, `lineage[${index}].transform_ref`),
      fingerprint
    };
  });
  if (!lineage.length) throw new Error('at least one lineage record is required');
  return {
    contribution_id: requiredString(item.contribution_id, 'contribution_id'),
    metric_ref: requiredString(item.metric_ref, 'metric_ref'),
    coordinates: structuredClone(item.coordinates || {}),
    value: structuredClone(item.value),
    truth: { kind: truthKind, class: truthClass },
    freshness: { state: freshnessState, observed_at: observed.toISOString(), ingested_at: ingested.toISOString(), max_age_seconds: maxAgeSeconds },
    quality: { status: qualityStatus, score: qualityScore, issue_codes: unique(item.quality?.issue_codes || []) },
    confidence: { eligible: confidenceEligible, score: confidenceScore, reason_codes: unique(item.confidence?.reason_codes || []) },
    completeness,
    lineage,
    privacy: { decision: privacyDecision, policy_ref: requiredString(item.privacy?.policy_ref, 'privacy policy_ref') }
  };
}

function aggregateValues(items, aggregation) {
  if (!['sum', 'average', 'min', 'max', 'last'].includes(aggregation)) throw new Error('unsupported aggregation');
  if (!items.length) return null;
  if (items.some(item => !Number.isFinite(item.value))) throw new Error('aggregation values must be finite numbers');
  if (aggregation === 'sum') return items.reduce((sum, item) => sum + item.value, 0);
  if (aggregation === 'average') return items.reduce((sum, item) => sum + item.value, 0) / items.length;
  if (aggregation === 'min') return Math.min(...items.map(item => item.value));
  if (aggregation === 'max') return Math.max(...items.map(item => item.value));
  return [...items].sort((a, b) => a.freshness.observed_at.localeCompare(b.freshness.observed_at) || a.contribution_id.localeCompare(b.contribution_id)).at(-1).value;
}

function aggregateConfidence(items, allMissing) {
  const ineligible = items.filter(item => !item.confidence.eligible || item.truth.kind === 'missing' || item.completeness !== 'complete');
  if (allMissing || ineligible.length) return {
    eligible: false,
    score: null,
    reason_codes: unique(ineligible.flatMap(item => item.confidence.reason_codes.length ? item.confidence.reason_codes : [`${item.contribution_id}:ineligible`]))
  };
  return {
    eligible: true,
    score: Math.min(...items.map(item => item.confidence.score)),
    reason_codes: unique(items.flatMap(item => item.confidence.reason_codes))
  };
}

function aggregateQuality(items) {
  const worst = [...items].sort((a, b) => QUALITY_RANK[b.quality.status] - QUALITY_RANK[a.quality.status])[0].quality.status;
  const scores = items.map(item => item.quality.score).filter(value => value != null);
  return {
    status: worst,
    score: scores.length ? Math.min(...scores) : null,
    issue_codes: unique(items.flatMap(item => item.quality.issue_codes))
  };
}

function aggregateFreshness(items, asOf) {
  const observed = items.map(item => item.freshness.observed_at).sort();
  const ingested = items.map(item => item.freshness.ingested_at).sort();
  return {
    state: items.some(item => item.freshness.state === 'stale') ? 'stale' : 'fresh',
    oldest_observed_at: observed[0],
    newest_observed_at: observed.at(-1),
    oldest_ingested_at: ingested[0],
    newest_ingested_at: ingested.at(-1),
    evaluated_at: asOf.toISOString()
  };
}

function contributorSummary(item) {
  return {
    contribution_id: item.contribution_id,
    truth_kind: item.truth.kind,
    truth_class: item.truth.class,
    completeness: item.completeness,
    freshness_state: item.freshness.state,
    observed_at: item.freshness.observed_at,
    ingested_at: item.freshness.ingested_at,
    quality_status: item.quality.status,
    confidence_eligible: item.confidence.eligible,
    source_refs: unique(item.lineage.map(row => row.source_ref))
  };
}

function dedupeLineage(rows) {
  const map = new Map();
  for (const row of rows) map.set(`${row.source_ref}\u0000${row.transform_ref}\u0000${row.fingerprint}`, row);
  return [...map.values()].sort((a, b) => a.source_ref.localeCompare(b.source_ref) || a.transform_ref.localeCompare(b.transform_ref) || a.fingerprint.localeCompare(b.fingerprint));
}

function freezeResult(fields) {
  return deepFreeze({ contract: ANALYTIC_RESULT_CELL_CONTRACT, ...fields });
}

function cellId(value) { return `analytic-cell:${digest(value).slice(7, 31)}`; }
function digest(value) { return `sha256:${createHash('sha256').update(canonicalJson(value)).digest('hex')}`; }
function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
function unique(values) { return [...new Set(values)].sort(); }
function valueType(value) { return value === null ? 'null' : typeof value; }
function parseInstant(value, label) { const parsed = new Date(value); if (!value || Number.isNaN(parsed.getTime())) throw new Error(`${label} must be an ISO date-time`); return parsed; }
function requiredString(value, label) { if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`); return value.trim(); }
function nonnegativeInteger(value, label) { if (!Number.isInteger(value) || value < 0) throw new Error(`${label} must be a nonnegative integer`); return value; }
function nullableUnitNumber(value, label) { if (value == null) return null; if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error(`${label} must be null or between 0 and 1`); return value; }
function deepFreeze(value) { if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value; Object.freeze(value); for (const child of Object.values(value)) deepFreeze(child); return value; }
