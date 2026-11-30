import { createHash } from 'node:crypto';
import { GOVERNED_METRIC_CONTRACT_ID, validateGovernedMetric } from '../metric-registry/schema.mjs';

export const CERTIFIED_METRIC_LIBRARY_CONTRACT_ID = 'hapa.certified-metric-library.v1';
export const CERTIFIED_METRIC_LIBRARY_EFFECTS = Object.freeze({ registry_writes: 0, business_writes: 0, external_writes: 0 });

const sum = values => {
  if (!Array.isArray(values)) throw new Error('formula input must be an array');
  if (values.some(value => value == null || !Number.isFinite(Number(value)))) throw new Error('formula input contains null or non-numeric value');
  return values.reduce((total, value) => total + Number(value), 0);
};
const ratio = (numerator, denominator) => Number(denominator) === 0 ? null : Number(numerator) / Number(denominator);
const sumField = (rows, field) => sum(rows.map(row => row[field]));
const lastByTime = rows => {
  if (!Array.isArray(rows) || !rows.length) return null;
  return [...rows].sort((a, b) => String(a.observed_at).localeCompare(String(b.observed_at))).at(-1);
};

export const CERTIFIED_METRIC_FORMULAS = Object.freeze({
  net_revenue: input => sum(input.revenue) - sum(input.refunds),
  gross_margin: input => sum(input.net_revenue) - sum(input.cogs),
  conversion_rate: input => ratio(input.orders, input.sessions),
  repeat_customer_rate: input => ratio(input.repeat_customers, input.customers),
  marketing_roas: input => ratio(input.attributed_revenue, input.spend),
  customer_acquisition_cost: input => ratio(input.spend, input.new_customers),
  available_units: input => lastByTime(input.snapshots)?.available ?? null,
  inventory_turns: input => ratio(input.cogs, input.average_inventory_cost),
  purchase_order_fill_rate: input => ratio(input.received_units, input.ordered_units),
  on_time_delivery_rate: input => ratio(input.on_time_deliveries, input.deliveries),
  manufacturing_yield: input => ratio(input.good_units, input.total_units),
  schedule_attainment: input => ratio(input.completed_on_time, input.planned_orders),
  reseller_contribution_margin: input => Number(input.resale_revenue) - Number(input.acquisition_cost) - Number(input.marketplace_fees) - Number(input.fulfillment_cost),
  reseller_sell_through: input => ratio(input.sold_units, Number(input.opening_units) + Number(input.received_units)),
  catalog_completeness: input => ratio(input.complete_required_fields, input.eligible_required_fields),
  media_readiness_rate: input => ratio(input.ready_media, input.required_media),
  forecast_accuracy_wape: input => {
    const actual = sumField(input.rows, 'actual');
    const absoluteError = sum(input.rows.map(row => Math.abs(Number(row.actual) - Number(row.forecast))));
    const wape = ratio(absoluteError, Math.abs(actual));
    return wape == null ? null : 1 - wape;
  },
  forecast_bias: input => ratio(sum(input.rows.map(row => Number(row.forecast) - Number(row.actual))), sumField(input.rows, 'actual')),
  agent_action_success_rate: input => ratio(input.successful_actions, input.acknowledged_actions),
  agent_realized_roi: input => ratio(Number(input.realized_value) - Number(input.cost), input.cost)
});

const canonicalize = value => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  return value;
};
const sha256 = value => `sha256:${createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex')}`;
const freeze = value => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value); Object.values(value).forEach(freeze); return value;
};

export function evaluateCertifiedMetric(formulaKey, input) {
  const formula = CERTIFIED_METRIC_FORMULAS[formulaKey];
  if (!formula) throw new Error(`unknown certified formula: ${formulaKey}`);
  const before = JSON.stringify(input);
  const result = formula(structuredClone(input));
  if (JSON.stringify(input) !== before) throw new Error(`formula mutated input: ${formulaKey}`);
  return result;
}

export function hydrateCertifiedMetric(entry, common) {
  const seed = entry.metric;
  const metric = {
    contract_id: GOVERNED_METRIC_CONTRACT_ID,
    id: `hapa://analytics/metric/${seed.id}`,
    version: common.version,
    name: seed.name,
    description: seed.description,
    question_aliases: structuredClone(seed.question_aliases),
    domain: seed.domain,
    expression: seed.expression,
    aggregation: seed.aggregation,
    numerator: structuredClone(seed.numerator),
    denominator: structuredClone(seed.denominator),
    additivity: structuredClone(seed.additivity),
    entity_grain: seed.entity_grain,
    time_grain: seed.time_grain,
    null_behavior: structuredClone(seed.null_behavior || common.null_behavior),
    zero_behavior: structuredClone(seed.zero_behavior),
    unit: structuredClone(seed.unit),
    format: structuredClone(seed.format),
    dimensions: structuredClone(seed.dimensions),
    owner: structuredClone(seed.owner),
    sensitivity: structuredClone(seed.sensitivity || common.sensitivity),
    certification: {
      status: 'certified', certifier_ref: common.certifier_ref, certified_at: common.certified_at,
      evidence_refs: [`hapa://evidence/metric-certification/${seed.id}`, ...structuredClone(entry.certification_evidence_refs || [])]
    },
    lifecycle: { state: 'certified', reason: 'Formula vectors and dimension contract passed the HCAT-609 certification fixture.', effective_at: common.certified_at, successor_ref: null },
    truth: structuredClone(common.truth),
    freshness: structuredClone(common.freshness),
    lineage: {
      source_refs: [common.source_ref], strategy_id: 'hapa://strategy/certified-metric-library', strategy_version: common.version,
      transformation_digest: sha256({ metric: seed, formula_key: entry.formula_key, test_vectors: entry.test_vectors })
    },
    usage_lineage: structuredClone(seed.usage_lineage),
    created_at: common.created_at,
    updated_at: common.updated_at
  };
  const validation = validateGovernedMetric(metric);
  if (!validation.ok) throw new Error(`${seed.id}: ${validation.errors.join('; ')}`);
  return freeze(metric);
}

export function buildCertifiedMetricCatalog(fixture) {
  if (fixture?.contract_id !== CERTIFIED_METRIC_LIBRARY_CONTRACT_ID) throw new Error('invalid certified metric library contract');
  const seen = new Set();
  const entries = fixture.entries.map(entry => {
    if (!CERTIFIED_METRIC_FORMULAS[entry.formula_key]) throw new Error(`missing formula implementation: ${entry.formula_key}`);
    const metric = hydrateCertifiedMetric(entry, fixture.common);
    if (seen.has(metric.id)) throw new Error(`duplicate certified metric id: ${metric.id}`);
    seen.add(metric.id);
    if (!Array.isArray(entry.test_vectors) || entry.test_vectors.length < 2) throw new Error(`${metric.id} requires at least two formula test vectors`);
    return freeze({ metric, formula_key: entry.formula_key, formula_example: entry.formula_example, test_vectors: structuredClone(entry.test_vectors) });
  });
  return freeze({ contract_id: CERTIFIED_METRIC_LIBRARY_CONTRACT_ID, entries, effects: CERTIFIED_METRIC_LIBRARY_EFFECTS });
}
