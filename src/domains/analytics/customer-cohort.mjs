import { createHash } from 'node:crypto';

export const CUSTOMER_COHORT_CONTRACT_ID = 'hapa.analytics-customer-cohort.v1';
export const COHORT_MODES = Object.freeze(['retention', 'value', 'refund']);
export const RFM_BANDS = Object.freeze(['champions', 'loyal', 'promising', 'at_risk', 'hibernating']);

export class CustomerCohortError extends Error {
  constructor(code, message, field = '', alternatives = []) { super(message); this.name = 'CustomerCohortError'; this.code = code; this.field = field; this.alternatives = alternatives; this.typed = true; }
  toJSON() { return { code: this.code, message: this.message, field: this.field, alternatives: this.alternatives, operational_writes: 0, external_writes: 0 }; }
}

export function createCustomerCohortIntelligence(input = {}) {
  const policy = normalizePolicy(input.policy);
  const context = normalizeContext(input.context, policy);
  const cohorts = normalizeCohorts(input.cohorts, policy);
  const visible = cohorts.filter(row => row.privacy_state === 'visible');
  const selected = find(cohorts, input.selected_cohort || cohorts[0]?.id);
  const customers = visible.reduce((sum, row) => sum + row.eligible_population, 0);
  const repeats = visible.reduce((sum, row) => sum + row.repeat_customers, 0);
  const orders = visible.reduce((sum, row) => sum + row.orders, 0);
  const revenue = visible.reduce((sum, row) => sum + row.revenue, 0);
  return freeze({
    ok: true,
    contract_id: CUSTOMER_COHORT_CONTRACT_ID,
    context,
    policy,
    summary: { eligible_customers: customers, new_customers: visible.reduce((sum, row) => sum + row.new_customers, 0), repeat_customers: repeats, repeat_rate: customers ? repeats / customers : 0, frequency: customers ? orders / customers : 0, aov: orders ? revenue / orders : 0, lifetime_contribution: visible.reduce((sum, row) => sum + row.lifetime_contribution, 0), refunds: visible.reduce((sum, row) => sum + row.refunds, 0), returns: visible.reduce((sum, row) => sum + row.returns, 0) },
    cohorts,
    retention_curves: visible.map(row => ({ cohort_id: row.id, points: row.retention_curve, cell_ids: row.cell_ids.filter(id => id.includes('retention')) })),
    rfm_matrix: RFM_BANDS.map(band => ({ band, population: visible.filter(row => row.rfm_band === band).reduce((sum, row) => sum + row.eligible_population, 0), cohort_ids: visible.filter(row => row.rfm_band === band).map(row => row.id) })),
    category_migration: visible.flatMap(row => row.category_migration.map(edge => ({ ...edge, cohort_id: row.id }))),
    selected_cohort: selected,
    resident_dossier: dossier(selected),
    modes: [...COHORT_MODES],
    twins: ['visual', 'narrative', 'table', 'json', 'explain'],
    states: ['loading', 'empty', 'partial', 'stale', 'offline', 'error', 'mixed_truth', 'privacy_suppressed'],
    stable_cell_ids: unique(visible.flatMap(row => row.cell_ids)),
    effects: { operational_writes: 0, configuration_writes: 0, external_writes: 0 },
    fingerprint: digest({ context, policy, cohorts })
  });
}

function normalizeCohorts(value, policy) {
  if (!Array.isArray(value) || !value.length) fail('invalid_cohorts', 'cohorts must be a non-empty array.', 'cohorts');
  const ids = value.map(row => required(row.id, 'cohorts.id'));
  if (new Set(ids).size !== ids.length) fail('duplicate_cohort', 'Cohort IDs must be unique.', 'cohorts');
  return value.map((row, index) => {
    const dimension = required(row.dimension, `cohorts.${index}.dimension`);
    const sensitive = policy.sensitive_dimensions.includes(dimension);
    const population = count(row.eligible_population, `cohorts.${index}.eligible_population`);
    const suppressed = sensitive || population < policy.minimum_cohort_size;
    if (suppressed) return { id: ids[index], label: required(row.label, `cohorts.${index}.label`), dimension, privacy_state: 'suppressed', suppression_reason: sensitive ? 'sensitive_dimension' : 'minimum_cohort_size', eligible_population: population, minimum_required: policy.minimum_cohort_size, retention_curve: [], category_migration: [], cell_ids: [], pseudonymous_ids: [], metrics: null };
    const pseudo = strings(row.pseudonymous_ids, `cohorts.${index}.pseudonymous_ids`);
    if (pseudo.some(id => !id.startsWith(policy.pseudonymous_prefix))) fail('raw_identity', 'Only policy-compliant pseudonymous IDs are allowed.', `cohorts.${index}.pseudonymous_ids`);
    const retention = normalizeRetention(row.retention_curve, `cohorts.${index}.retention_curve`);
    const cells = strings(row.cell_ids, `cohorts.${index}.cell_ids`);
    if (!cells.length) fail('citations_required', 'Visible cohorts require stable cells.', `cohorts.${index}.cell_ids`);
    const numeric = name => number(row[name], `cohorts.${index}.${name}`);
    return { id: ids[index], label: required(row.label, `cohorts.${index}.label`), dimension, privacy_state: 'visible', suppression_reason: null, eligible_population: population, minimum_required: policy.minimum_cohort_size, new_customers: count(row.new_customers, `cohorts.${index}.new_customers`), repeat_customers: count(row.repeat_customers, `cohorts.${index}.repeat_customers`), orders: count(row.orders, `cohorts.${index}.orders`), revenue: numeric('revenue'), frequency: numeric('frequency'), aov: numeric('aov'), lifetime_contribution: numeric('lifetime_contribution'), refunds: numeric('refunds'), returns: count(row.returns, `cohorts.${index}.returns`), rfm_band: oneOf(row.rfm_band, RFM_BANDS, `cohorts.${index}.rfm_band`), retention_curve: retention, category_migration: normalizeMigration(row.category_migration, `cohorts.${index}.category_migration`), cell_ids: cells, pseudonymous_ids: pseudo, owner_ref: required(row.owner_ref, `cohorts.${index}.owner_ref`), freshness: normalizeFreshness(row.freshness, `cohorts.${index}.freshness`), truth_class: required(row.truth_class, `cohorts.${index}.truth_class`) };
  });
}

function dossier(row) { if (row.privacy_state === 'suppressed') return { cohort_id: row.id, privacy_state: 'suppressed', reason: row.suppression_reason, eligible_population: row.eligible_population, minimum_required: row.minimum_required, values: null, cell_ids: [], pseudonymous_ids: [] }; return { cohort_id: row.id, privacy_state: 'visible', eligible_population: row.eligible_population, retention_curve: row.retention_curve, rfm_band: row.rfm_band, category_migration: row.category_migration, contribution_refund_balance: row.lifetime_contribution - row.refunds, cell_ids: [...row.cell_ids], pseudonymous_ids: [...row.pseudonymous_ids], owner_ref: row.owner_ref, freshness: row.freshness, proposal: { enabled: true, execution_authority: 'none' } }; }
function normalizePolicy(value = {}) { const minimum = count(value.minimum_cohort_size || 25, 'policy.minimum_cohort_size'); if (minimum < 2) fail('unsafe_minimum', 'minimum_cohort_size must be at least 2.', 'policy.minimum_cohort_size'); return { minimum_cohort_size: minimum, sensitive_dimensions: strings(value.sensitive_dimensions || [], 'policy.sensitive_dimensions'), allowed_dimensions: strings(value.allowed_dimensions || ['acquisition_month', 'first_category', 'channel', 'region'], 'policy.allowed_dimensions'), pseudonymous_prefix: required(value.pseudonymous_prefix || 'cust_', 'policy.pseudonymous_prefix') }; }
function normalizeContext(value = {}, policy) { const basis = required(value.cohort_basis || 'acquisition_month', 'context.cohort_basis'); if (!policy.allowed_dimensions.includes(basis)) fail('dimension_denied', `${basis} is not an allowed cohort basis.`, 'context.cohort_basis', policy.allowed_dimensions); return { period: { start: required(value.period?.start, 'context.period.start'), end: required(value.period?.end, 'context.period.end'), timezone: required(value.period?.timezone, 'context.period.timezone') }, cohort_basis: basis, cohort_age: count(value.cohort_age ?? 12, 'context.cohort_age'), comparison: required(value.comparison || 'previous_period', 'context.comparison'), mode: oneOf(value.mode || 'retention', COHORT_MODES, 'context.mode'), currency: required(value.currency || 'USD', 'context.currency') }; }
function normalizeRetention(value, field) { if (!Array.isArray(value) || !value.length) fail('invalid_retention', `${field} must be non-empty.`, field); let prior = 1; return value.map((row, index) => { const rate = number(row.rate, `${field}.${index}.rate`); if (rate > 1 || rate > prior) fail('invalid_retention', 'Retention must be between 0 and 1 and non-increasing.', `${field}.${index}.rate`); prior = rate; return { age: count(row.age, `${field}.${index}.age`), rate, cell_id: required(row.cell_id, `${field}.${index}.cell_id`) }; }); }
function normalizeMigration(value, field) { if (!Array.isArray(value)) fail('invalid_migration', `${field} must be an array.`, field); return value.map((row, index) => ({ from: required(row.from, `${field}.${index}.from`), to: required(row.to, `${field}.${index}.to`), customers: count(row.customers, `${field}.${index}.customers`), contribution: number(row.contribution, `${field}.${index}.contribution`), cell_id: required(row.cell_id, `${field}.${index}.cell_id`) })); }
function normalizeFreshness(value = {}, field) { return { state: oneOf(value.state, ['fresh', 'stale', 'partial', 'offline', 'error'], `${field}.state`), observed_at: required(value.observed_at, `${field}.observed_at`), age_seconds: count(value.age_seconds, `${field}.age_seconds`) }; }
function find(rows, id) { const row = rows.find(item => item.id === id); if (!row) fail('unknown_cohort', `Unknown cohort ${id}.`, 'selected_cohort', rows.map(item => item.id)); return row; }
function count(value, field) { const n = Number(value); if (!Number.isInteger(n) || n < 0) fail('invalid_count', `${field} must be a nonnegative integer.`, field); return n; }
function number(value, field) { const n = Number(value); if (!Number.isFinite(n) || n < 0) fail('invalid_number', `${field} must be finite and nonnegative.`, field); return n; }
function strings(value, field) { if (!Array.isArray(value)) fail('invalid_array', `${field} must be an array.`, field); return unique(value.map(item => required(item, field))); }
function oneOf(value, allowed, field) { if (!allowed.includes(value)) fail('invalid_enum', `${field} must be one of ${allowed.join(', ')}.`, field, allowed); return value; }
function required(value, field) { const text = String(value || '').trim(); if (!text) fail('required_field', `${field} is required.`, field); return text; }
function unique(value) { return [...new Set(value)]; }
function digest(value) { return `sha256:${createHash('sha256').update(JSON.stringify(value)).digest('hex')}`; }
function freeze(value) { if (value && typeof value === 'object') { Object.freeze(value); for (const nested of Object.values(value)) freeze(nested); } return value; }
function fail(code, message, field = '', alternatives = []) { throw new CustomerCohortError(code, message, field, alternatives); }
