export const ANALYTICS_SEMANTICS_CONTRACT = 'hapa.analytics-semantics.v1';

const TRUTH_CLASSES = new Set(['verified_fact', 'assumption', 'agent_recommendation', 'committed_action', 'external_receipt', 'measured_outcome', 'fixture_proof', 'scaffold', 'live_integration', 'production_evidence']);
const FRESHNESS_STATES = new Set(['live', 'fresh', 'stale', 'offline']);
const formatterCache = new Map();

export function calendarBucket(timestamp, options, evidence) {
  const instant = parseInstant(timestamp, 'timestamp');
  const timezone = requiredString(options?.timezone, 'timezone');
  const calendar = options?.calendar || 'gregorian';
  const grain = options?.grain || 'day';
  if (!['gregorian', 'fiscal'].includes(calendar)) throw new Error('calendar must be gregorian or fiscal');
  if (!['day', 'week', 'month', 'quarter', 'year'].includes(grain)) throw new Error('unsupported calendar grain');
  const local = localParts(instant, timezone);
  const weekStartsOn = integerInRange(options?.week_starts_on ?? 1, 0, 6, 'week_starts_on');
  const fiscalStartMonth = integerInRange(options?.fiscal_year_start_month ?? 1, 1, 12, 'fiscal_year_start_month');
  const range = calendar === 'fiscal'
    ? fiscalRange(local, grain, fiscalStartMonth, weekStartsOn)
    : gregorianRange(local, grain, weekStartsOn);
  const start = zonedMidnightToInstant(range.start, timezone);
  const end = zonedMidnightToInstant(range.end, timezone);
  return semanticResult('calendar_bucket', {
    calendar,
    grain,
    timezone,
    week_starts_on: weekStartsOn,
    fiscal_year_start_month: calendar === 'fiscal' ? fiscalStartMonth : null,
    key: range.key,
    label: range.label,
    local_start_date: dateKey(range.start),
    local_end_date_exclusive: dateKey(range.end),
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    duration_seconds: (end.getTime() - start.getTime()) / 1000
  }, evidence);
}

export function inventoryAsOf(events, { as_of, item_id = null, location_id = null } = {}, evidence) {
  const cutoff = parseInstant(as_of, 'as_of');
  const applicable = (events || [])
    .filter(event => (!item_id || event.item_id === item_id) && (!location_id || event.location_id === location_id))
    .map(validateInventoryEvent)
    .filter(event => event.occurred_at.getTime() <= cutoff.getTime())
    .sort((a, b) => a.occurred_at - b.occurred_at || a.event_id.localeCompare(b.event_id));
  let quantity = 0;
  for (const event of applicable) quantity = event.operation === 'set' ? event.quantity : quantity + event.quantity;
  const latest = applicable.at(-1);
  return semanticResult('inventory_as_of', {
    as_of: cutoff.toISOString(), item_id, location_id, quantity,
    included_event_count: applicable.length,
    latest_event_at: latest?.occurred_at.toISOString() || null,
    included_event_ids: applicable.map(event => event.event_id)
  }, mergeEvidence(evidence, applicable.map(event => event.lineage_ref).filter(Boolean)));
}

export function normalizeCurrency(amount, conversion, evidence) {
  const amountMinor = requiredInteger(amount?.amount_minor, 'amount_minor');
  const currency = currencyCode(amount?.currency, 'amount currency');
  const base = currencyCode(conversion?.base, 'conversion base');
  const quote = currencyCode(conversion?.quote, 'conversion quote');
  const rate = requiredPositiveNumber(conversion?.rate, 'conversion rate');
  const asOf = parseInstant(conversion?.as_of, 'conversion as_of').toISOString();
  if (currency !== base && currency !== quote) throw new Error('amount currency must equal conversion base or quote');
  const raw = currency === base ? amountMinor * rate : amountMinor / rate;
  const normalizedCurrency = currency === base ? quote : base;
  return semanticResult('currency_normalization', {
    input: { currency, amount_minor: amountMinor },
    output: { currency: normalizedCurrency, amount_minor: roundMinor(raw) },
    conversion: { base, quote, rate, as_of: asOf, convention: 'one_base_equals_rate_quote' },
    rounding: 'nearest_minor_unit_half_away_from_zero'
  }, evidence);
}

export function weightedRatio(rows, { numerator_field = 'numerator', denominator_field = 'denominator', zero_denominator = 'null' } = {}, evidence) {
  const policy = denominatorPolicy(zero_denominator);
  let numerator = 0;
  let denominator = 0;
  let includedRows = 0;
  let excludedNullRows = 0;
  for (const row of rows || []) {
    const n = row?.[numerator_field];
    const d = row?.[denominator_field];
    if (n == null || d == null) { excludedNullRows += 1; continue; }
    if (!Number.isFinite(n) || !Number.isFinite(d)) throw new Error('ratio inputs must be finite numbers or null');
    numerator += n;
    denominator += d;
    includedRows += 1;
  }
  return semanticResult('weighted_ratio', {
    numerator, denominator,
    value: divide(numerator, denominator, policy),
    zero_denominator: policy,
    included_rows: includedRows,
    excluded_null_rows: excludedNullRows,
    method: 'sum_numerators_divided_by_sum_denominators'
  }, evidence);
}

export function aggregateMeasure(rows, definition, evidence) {
  const field = requiredString(definition?.field, 'measure field');
  const aggregator = definition?.aggregator || 'sum';
  const additivity = definition?.additivity || 'additive';
  const across = definition?.across_dimension || null;
  const forbidden = new Set(definition?.forbidden_dimensions || []);
  if (!['additive', 'semi_additive', 'non_additive'].includes(additivity)) throw new Error('invalid additivity');
  if (!['sum', 'average', 'min', 'max', 'last', 'distinct_count'].includes(aggregator)) throw new Error('invalid aggregator');
  if (additivity === 'non_additive' && aggregator === 'sum') throw new Error('non-additive measures cannot be summed');
  if (additivity === 'semi_additive' && aggregator === 'sum' && forbidden.has(across)) throw new Error(`measure is non-additive across ${across}`);
  const available = (rows || []).filter(row => row?.[field] != null);
  const values = available.map(row => row[field]);
  if (values.some(value => !Number.isFinite(value) && aggregator !== 'distinct_count')) throw new Error('measure values must be finite numbers');
  let value = null;
  if (values.length) {
    if (aggregator === 'sum') value = values.reduce((sum, current) => sum + current, 0);
    if (aggregator === 'average') value = values.reduce((sum, current) => sum + current, 0) / values.length;
    if (aggregator === 'min') value = Math.min(...values);
    if (aggregator === 'max') value = Math.max(...values);
    if (aggregator === 'last') {
      const ordered = [...available].sort((a, b) => parseInstant(a.occurred_at, 'occurred_at') - parseInstant(b.occurred_at, 'occurred_at'));
      value = ordered.at(-1)[field];
    }
    if (aggregator === 'distinct_count') value = new Set(values.map(item => JSON.stringify(item))).size;
  }
  return semanticResult('measure_aggregation', {
    field, aggregator, additivity, across_dimension: across,
    forbidden_dimensions: [...forbidden].sort(), value,
    included_rows: values.length,
    excluded_null_rows: (rows || []).length - values.length
  }, evidence);
}

export function commerceConversion(events, options, evidence) {
  const exposureTypes = new Set(options?.exposure_event_types || ['product_view']);
  const conversionTypes = new Set(options?.conversion_event_types || ['purchase']);
  const scope = options?.scope || 'event';
  if (!['event', 'item'].includes(scope)) throw new Error('commerce conversion scope must be event or item');
  const windowSeconds = durationSeconds(options?.window || { amount: 7, unit: 'day' });
  const policy = denominatorPolicy(options?.zero_denominator || 'null');
  const ordered = (events || []).map(validateCommerceEvent).sort((a, b) => a.occurred_at - b.occurred_at || a.event_id.localeCompare(b.event_id));
  const exposures = ordered.filter(event => exposureTypes.has(event.event_type));
  const conversions = ordered.filter(event => conversionTypes.has(event.event_type));
  const qualifies = exposure => conversions.some(conversion =>
    conversion.session_id === exposure.session_id &&
    conversion.item_id === exposure.item_id &&
    conversion.occurred_at >= exposure.occurred_at &&
    conversion.occurred_at.getTime() - exposure.occurred_at.getTime() <= windowSeconds * 1000
  );
  let numerator;
  let denominator;
  if (scope === 'event') {
    denominator = exposures.length;
    numerator = exposures.filter(qualifies).length;
  } else {
    const opportunities = new Map();
    for (const exposure of exposures) {
      const key = `${exposure.session_id}\u0000${exposure.item_id}`;
      const prior = opportunities.get(key);
      if (!prior || exposure.occurred_at < prior.occurred_at) opportunities.set(key, exposure);
    }
    denominator = opportunities.size;
    numerator = [...opportunities.values()].filter(qualifies).length;
  }
  return semanticResult('commerce_conversion', {
    scope,
    numerator,
    denominator,
    value: divide(numerator, denominator, policy),
    zero_denominator: policy,
    conversion_window: { ...options?.window, seconds: windowSeconds, start_inclusive: true, end_inclusive: true },
    exposure_event_types: [...exposureTypes].sort(),
    conversion_event_types: [...conversionTypes].sort(),
    definition: scope === 'event' ? 'qualifying_exposure_events' : 'distinct_session_item_opportunities'
  }, mergeEvidence(evidence, ordered.map(event => event.lineage_ref).filter(Boolean)));
}

export function semanticResult(operation, value, evidence) {
  const normalized = validateEvidence(evidence);
  return deepFreeze({
    contract: ANALYTICS_SEMANTICS_CONTRACT,
    operation,
    value,
    truth: normalized.truth,
    freshness: normalized.freshness,
    lineage: normalized.lineage,
    authority_effect: 'none',
    external_writes: 0
  });
}

function validateEvidence(evidence = {}) {
  const truthClass = evidence.truth_class || evidence.truth?.class;
  if (!TRUTH_CLASSES.has(truthClass)) throw new Error('recognized truth_class is required');
  const freshness = evidence.freshness || {};
  if (!FRESHNESS_STATES.has(freshness.status)) throw new Error('recognized freshness status is required');
  const asOf = parseInstant(freshness.as_of, 'freshness as_of').toISOString();
  const sourceUpdatedAt = parseInstant(freshness.source_updated_at, 'freshness source_updated_at').toISOString();
  const lineage = (evidence.lineage || []).map((item, index) => ({
    source_ref: requiredString(item?.source_ref, `lineage[${index}].source_ref`),
    transform_ref: requiredString(item?.transform_ref, `lineage[${index}].transform_ref`)
  }));
  if (!lineage.length) throw new Error('at least one lineage record is required');
  return {
    truth: { class: truthClass, completeness: evidence.completeness || 'complete' },
    freshness: { status: freshness.status, as_of: asOf, source_updated_at: sourceUpdatedAt },
    lineage
  };
}

function mergeEvidence(evidence = {}, sourceRefs = []) {
  const lineage = [...(evidence.lineage || [])];
  for (const source_ref of sourceRefs) if (!lineage.some(item => item.source_ref === source_ref)) lineage.push({ source_ref, transform_ref: ANALYTICS_SEMANTICS_CONTRACT });
  return { ...evidence, lineage };
}

function gregorianRange(local, grain, weekStartsOn) {
  const current = { year: local.year, month: local.month, day: local.day };
  if (grain === 'day') return range(current, addLocalDays(current, 1), `gregorian:day:${dateKey(current)}`, dateKey(current));
  if (grain === 'week') {
    const weekday = localWeekday(current);
    const start = addLocalDays(current, -((weekday - weekStartsOn + 7) % 7));
    return range(start, addLocalDays(start, 7), `gregorian:week:${dateKey(start)}`, `Week of ${dateKey(start)}`);
  }
  if (grain === 'month') {
    const start = { year: local.year, month: local.month, day: 1 };
    return range(start, addLocalMonths(start, 1), `gregorian:month:${local.year}-${pad(local.month)}`, `${local.year}-${pad(local.month)}`);
  }
  if (grain === 'quarter') {
    const quarter = Math.floor((local.month - 1) / 3) + 1;
    const start = { year: local.year, month: (quarter - 1) * 3 + 1, day: 1 };
    return range(start, addLocalMonths(start, 3), `gregorian:quarter:${local.year}-Q${quarter}`, `${local.year} Q${quarter}`);
  }
  const start = { year: local.year, month: 1, day: 1 };
  return range(start, { year: local.year + 1, month: 1, day: 1 }, `gregorian:year:${local.year}`, String(local.year));
}

function fiscalRange(local, grain, startMonth, weekStartsOn) {
  if (grain === 'day' || grain === 'week') {
    const base = gregorianRange(local, grain, weekStartsOn);
    const fiscalYear = local.month >= startMonth ? local.year : local.year - 1;
    return { ...base, key: `fiscal:${grain}:FY${fiscalYear}:${dateKey(base.start)}`, label: `FY${fiscalYear} ${base.label}` };
  }
  const fiscalYear = local.month >= startMonth ? local.year : local.year - 1;
  const fiscalMonth = ((local.month - startMonth + 12) % 12) + 1;
  if (grain === 'month') {
    const start = { year: local.year, month: local.month, day: 1 };
    return range(start, addLocalMonths(start, 1), `fiscal:month:FY${fiscalYear}-P${pad(fiscalMonth)}`, `FY${fiscalYear} P${pad(fiscalMonth)}`);
  }
  if (grain === 'quarter') {
    const quarter = Math.floor((fiscalMonth - 1) / 3) + 1;
    const fiscalStart = { year: fiscalYear, month: startMonth, day: 1 };
    const start = addLocalMonths(fiscalStart, (quarter - 1) * 3);
    return range(start, addLocalMonths(start, 3), `fiscal:quarter:FY${fiscalYear}-Q${quarter}`, `FY${fiscalYear} Q${quarter}`);
  }
  const start = { year: fiscalYear, month: startMonth, day: 1 };
  return range(start, addLocalMonths(start, 12), `fiscal:year:FY${fiscalYear}`, `FY${fiscalYear}`);
}

function range(start, end, key, label) { return { start, end, key, label }; }

function localParts(instant, timezone) {
  const formatter = zonedFormatter(timezone);
  const values = Object.fromEntries(formatter.formatToParts(instant).filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  return { year: values.year, month: values.month, day: values.day, hour: values.hour === 24 ? 0 : values.hour, minute: values.minute, second: values.second };
}

function zonedFormatter(timezone) {
  if (!formatterCache.has(timezone)) {
    try {
      formatterCache.set(timezone, new Intl.DateTimeFormat('en-CA-u-ca-gregory', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }));
    } catch { throw new Error(`invalid timezone: ${timezone}`); }
  }
  return formatterCache.get(timezone);
}

function zonedMidnightToInstant(date, timezone) {
  let candidate = Date.UTC(date.year, date.month - 1, date.day, 0, 0, 0);
  for (let index = 0; index < 4; index += 1) {
    const local = localParts(new Date(candidate), timezone);
    const represented = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);
    const correction = Date.UTC(date.year, date.month - 1, date.day, 0, 0, 0) - represented;
    if (!correction) break;
    candidate += correction;
  }
  const verified = localParts(new Date(candidate), timezone);
  if (verified.year !== date.year || verified.month !== date.month || verified.day !== date.day || verified.hour !== 0) throw new Error(`timezone ${timezone} has no deterministic local midnight for ${dateKey(date)}`);
  return new Date(candidate);
}

function addLocalDays(date, amount) {
  const value = new Date(Date.UTC(date.year, date.month - 1, date.day + amount));
  return { year: value.getUTCFullYear(), month: value.getUTCMonth() + 1, day: value.getUTCDate() };
}

function addLocalMonths(date, amount) {
  const value = new Date(Date.UTC(date.year, date.month - 1 + amount, 1));
  return { year: value.getUTCFullYear(), month: value.getUTCMonth() + 1, day: 1 };
}

function localWeekday(date) { return new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay(); }
function dateKey(date) { return `${date.year}-${pad(date.month)}-${pad(date.day)}`; }
function pad(value) { return String(value).padStart(2, '0'); }

function validateInventoryEvent(event) {
  const operation = event?.operation || 'delta';
  if (!['delta', 'set'].includes(operation)) throw new Error('inventory operation must be delta or set');
  return {
    event_id: requiredString(event?.event_id, 'inventory event_id'),
    item_id: requiredString(event?.item_id, 'inventory item_id'),
    location_id: requiredString(event?.location_id, 'inventory location_id'),
    operation,
    quantity: requiredNumber(event?.quantity, 'inventory quantity'),
    occurred_at: parseInstant(event?.occurred_at, 'inventory occurred_at'),
    lineage_ref: event?.lineage_ref || null
  };
}

function validateCommerceEvent(event) {
  return {
    event_id: requiredString(event?.event_id, 'commerce event_id'),
    event_type: requiredString(event?.event_type, 'commerce event_type'),
    session_id: requiredString(event?.session_id, 'commerce session_id'),
    item_id: requiredString(event?.item_id, 'commerce item_id'),
    occurred_at: parseInstant(event?.occurred_at, 'commerce occurred_at'),
    lineage_ref: event?.lineage_ref || null
  };
}

function durationSeconds(window) {
  const amount = requiredPositiveNumber(window?.amount, 'window amount');
  const multipliers = { second: 1, minute: 60, hour: 3600, day: 86400 };
  if (!multipliers[window?.unit]) throw new Error('window unit must be second, minute, hour, or day');
  return amount * multipliers[window.unit];
}

function denominatorPolicy(value) {
  if (!['zero', 'null', 'error'].includes(value)) throw new Error('zero_denominator must be zero, null, or error');
  return value;
}

function divide(numerator, denominator, policy) {
  if (denominator !== 0) return numerator / denominator;
  if (policy === 'zero') return 0;
  if (policy === 'null') return null;
  throw new Error('denominator is zero');
}

function currencyCode(value, label) {
  const result = requiredString(value, label).toUpperCase();
  if (!/^[A-Z]{3}$/.test(result)) throw new Error(`${label} must be ISO 4217 alpha-3`);
  return result;
}

function roundMinor(value) { return value < 0 ? -Math.round(-value) : Math.round(value); }
function parseInstant(value, label) { const result = new Date(value); if (!value || Number.isNaN(result.getTime())) throw new Error(`${label} must be an ISO date-time`); return result; }
function requiredString(value, label) { if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`); return value.trim(); }
function requiredNumber(value, label) { if (!Number.isFinite(value)) throw new Error(`${label} must be finite`); return value; }
function requiredPositiveNumber(value, label) { const result = requiredNumber(value, label); if (result <= 0) throw new Error(`${label} must be positive`); return result; }
function requiredInteger(value, label) { if (!Number.isInteger(value)) throw new Error(`${label} must be an integer`); return value; }
function integerInRange(value, min, max, label) { const result = requiredInteger(value, label); if (result < min || result > max) throw new Error(`${label} must be between ${min} and ${max}`); return result; }

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}
