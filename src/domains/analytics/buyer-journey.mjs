import { createHash } from 'node:crypto';

export const BUYER_JOURNEY_CONTRACT_ID = 'hapa.analytics-buyer-journey.v1';
export const BUYER_JOURNEY_STAGES = Object.freeze(['impression', 'product_view', 'media_engagement', 'compare', 'wishlist', 'cart', 'checkout', 'purchase', 'order', 'entitlement']);
export const BUYER_JOURNEY_DIMENSIONS = Object.freeze(['time', 'device', 'channel', 'collection', 'product', 'offer', 'cohort']);

export class BuyerJourneyError extends Error {
  constructor(code, message, field = '', alternatives = []) { super(message); this.name = 'BuyerJourneyError'; this.code = code; this.field = field; this.alternatives = alternatives; this.typed = true; }
  toJSON() { return { code: this.code, message: this.message, field: this.field, alternatives: this.alternatives, operational_writes: 0, external_writes: 0 }; }
}

export function createBuyerJourney(input = {}) {
  const context = normalizeContext(input.context);
  const grain = oneOf(input.grain || 'event', ['event', 'item'], 'grain');
  const stages = normalizeStages(input.stages, grain);
  const selected = find(stages, input.selected_stage || stages[0].id);
  const comparisons = normalizeComparisons(input.comparisons || [], context.minimum_cohort_size);
  const entered = stages[0].entered;
  const completed = find(stages, 'entitlement').advanced;
  const purchases = find(stages, 'purchase').advanced;
  const revenue = find(stages, 'purchase').revenue;
  const fallout = stages.map((stage, index) => ({
    stage_id: stage.id,
    from_previous: index ? stages[index - 1].advanced - stage.entered : 0,
    abandoned: stage.abandoned,
    lost_revenue: stage.lost_revenue,
    cell_ids: [...stage.cell_ids]
  }));
  return freeze({
    ok: true,
    contract_id: BUYER_JOURNEY_CONTRACT_ID,
    context,
    grain,
    stages,
    summary: {
      conversion_rate: entered ? purchases / entered : 0,
      entitlement_rate: entered ? completed / entered : 0,
      abandonment: stages.reduce((sum, stage) => sum + stage.abandoned, 0),
      aov: purchases ? revenue / purchases : 0,
      revenue,
      entered
    },
    fallout,
    comparisons,
    selected_stage: selected,
    resident_dossier: dossier(selected),
    supported_drilldowns: [...BUYER_JOURNEY_DIMENSIONS],
    twins: ['visual', 'narrative', 'table', 'json', 'explain'],
    states: ['loading', 'empty', 'partial', 'stale', 'offline', 'error', 'mixed_truth', 'privacy_suppressed'],
    stable_cell_ids: unique(stages.flatMap(stage => stage.cell_ids)),
    effects: { operational_writes: 0, configuration_writes: 0, external_writes: 0 },
    fingerprint: digest({ context, grain, stages, comparisons })
  });
}

function normalizeStages(value, grain) {
  if (!Array.isArray(value)) fail('invalid_stages', 'stages must be an array.', 'stages');
  const ids = value.map(row => row.id);
  const missing = BUYER_JOURNEY_STAGES.filter(id => !ids.includes(id));
  if (missing.length) fail('missing_stages', `Journey is missing ${missing.join(', ')}.`, 'stages', missing);
  if (new Set(ids).size !== ids.length) fail('duplicate_stage', 'Journey stage IDs must be unique.', 'stages');
  if (ids.join('|') !== BUYER_JOURNEY_STAGES.join('|')) fail('stage_order', 'Journey stages must retain canonical order.', 'stages', BUYER_JOURNEY_STAGES);
  let prior = Infinity;
  return value.map((row, index) => {
    const scoped = row.scopes?.[grain];
    if (!scoped) fail('missing_grain', `${row.id} has no ${grain}-grain scope.`, `stages.${index}.scopes.${grain}`);
    const entered = count(scoped.entered, `stages.${index}.scopes.${grain}.entered`);
    const advanced = count(scoped.advanced, `stages.${index}.scopes.${grain}.advanced`);
    const abandoned = count(scoped.abandoned, `stages.${index}.scopes.${grain}.abandoned`);
    const excluded = count(scoped.excluded || 0, `stages.${index}.scopes.${grain}.excluded`);
    if (entered > prior || advanced > entered || abandoned + advanced > entered) fail('invalid_population', `${row.id} populations do not reconcile monotonically.`, `stages.${index}.scopes.${grain}`);
    prior = advanced;
    const cellIds = strings(row.cell_ids, `stages.${index}.cell_ids`);
    if (!cellIds.length) fail('citations_required', 'Every journey stage requires stable cells.', `stages.${index}.cell_ids`);
    const revenue = number(scoped.revenue || 0, `stages.${index}.scopes.${grain}.revenue`);
    return { id: oneOf(row.id, BUYER_JOURNEY_STAGES, `stages.${index}.id`), label: required(row.label, `stages.${index}.label`), entered, advanced, abandoned, excluded, revenue, lost_revenue: number(scoped.lost_revenue || 0, `stages.${index}.scopes.${grain}.lost_revenue`), survival_rate: entered ? advanced / entered : 0, owner_ref: required(row.owner_ref, `stages.${index}.owner_ref`), freshness: normalizeFreshness(row.freshness, `stages.${index}.freshness`), truth_class: required(row.truth_class, `stages.${index}.truth_class`), cell_ids: cellIds, source_refs: strings(row.source_refs, `stages.${index}.source_refs`), drill_path: strings(row.drill_path, `stages.${index}.drill_path`) };
  });
}

function normalizeComparisons(value, minimum) {
  if (!Array.isArray(value)) fail('invalid_comparisons', 'comparisons must be an array.', 'comparisons');
  return value.map((row, index) => {
    const dimension = oneOf(row.dimension, BUYER_JOURNEY_DIMENSIONS, `comparisons.${index}.dimension`);
    const cohortSize = count(row.cohort_size ?? minimum, `comparisons.${index}.cohort_size`);
    const suppressed = dimension === 'cohort' && cohortSize < minimum;
    return { dimension, key: required(row.key, `comparisons.${index}.key`), cohort_size: cohortSize, privacy_state: suppressed ? 'suppressed' : 'visible', conversion_rate: suppressed ? null : number(row.conversion_rate, `comparisons.${index}.conversion_rate`), revenue: suppressed ? null : number(row.revenue, `comparisons.${index}.revenue`), cell_ids: suppressed ? [] : strings(row.cell_ids, `comparisons.${index}.cell_ids`) };
  });
}

function dossier(stage) { return { stage_id: stage.id, populations: { entered: stage.entered, advanced: stage.advanced, abandoned: stage.abandoned, excluded: stage.excluded }, revenue: stage.revenue, lost_revenue: stage.lost_revenue, owner_ref: stage.owner_ref, freshness: stage.freshness, truth_class: stage.truth_class, canonical_path: [...stage.drill_path], cell_ids: [...stage.cell_ids], proposal: { enabled: true, execution_authority: 'none' } }; }
function normalizeContext(value = {}) { return { period: { start: required(value.period?.start, 'context.period.start'), end: required(value.period?.end, 'context.period.end'), timezone: required(value.period?.timezone, 'context.period.timezone') }, scope: structuredClone(value.scope || {}), currency: required(value.currency || 'USD', 'context.currency'), comparison: required(value.comparison || 'previous_period', 'context.comparison'), minimum_cohort_size: count(value.minimum_cohort_size || 25, 'context.minimum_cohort_size') }; }
function normalizeFreshness(value = {}, field) { return { state: oneOf(value.state, ['fresh', 'stale', 'partial', 'offline', 'error'], `${field}.state`), observed_at: required(value.observed_at, `${field}.observed_at`), age_seconds: count(value.age_seconds, `${field}.age_seconds`) }; }
function find(rows, id) { const row = rows.find(item => item.id === id); if (!row) fail('unknown_stage', `Unknown stage ${id}.`, 'selected_stage', BUYER_JOURNEY_STAGES); return row; }
function count(value, field) { const n = Number(value); if (!Number.isInteger(n) || n < 0) fail('invalid_count', `${field} must be a nonnegative integer.`, field); return n; }
function number(value, field) { const n = Number(value); if (!Number.isFinite(n) || n < 0) fail('invalid_number', `${field} must be finite and nonnegative.`, field); return n; }
function strings(value, field) { if (!Array.isArray(value)) fail('invalid_array', `${field} must be an array.`, field); return unique(value.map(item => required(item, field))); }
function oneOf(value, allowed, field) { if (!allowed.includes(value)) fail('invalid_enum', `${field} must be one of ${allowed.join(', ')}.`, field, allowed); return value; }
function required(value, field) { const text = String(value || '').trim(); if (!text) fail('required_field', `${field} is required.`, field); return text; }
function unique(value) { return [...new Set(value)]; }
function digest(value) { return `sha256:${createHash('sha256').update(JSON.stringify(value)).digest('hex')}`; }
function freeze(value) { if (value && typeof value === 'object') { Object.freeze(value); for (const nested of Object.values(value)) freeze(nested); } return value; }
function fail(code, message, field = '', alternatives = []) { throw new BuyerJourneyError(code, message, field, alternatives); }
