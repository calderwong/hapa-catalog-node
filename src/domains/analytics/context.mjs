export const ANALYTICS_CONTEXT_CONTRACT_ID = 'hapa.analytics-context.v1';

export const ANALYTICS_CONTEXT_FIELDS = Object.freeze([
  'tenant','role','sphere','geography','brand','category','product','sku','offer','channel','facility','customer','supplier','agent',
  'date_start','date_end','comparison','currency','timezone','scenario','truth','freshness','selection'
]);

export const ANALYTICS_CONTEXT_DEFAULTS = Object.freeze({
  tenant: 'local',
  role: 'blended',
  sphere: 'all',
  geography: 'all',
  brand: 'all',
  category: 'all',
  product: 'all',
  sku: 'all',
  offer: 'all',
  channel: 'all',
  facility: 'all',
  customer: 'all',
  supplier: 'all',
  agent: 'all',
  date_start: '',
  date_end: '',
  comparison: 'previous_period',
  currency: 'USD',
  timezone: 'America/Los_Angeles',
  scenario: 'canonical',
  truth: 'all',
  freshness: 'last_known_good',
  selection: ''
});

export function normalizeAnalyticsContext(input = {}, { rejectUnknown = true } = {}) {
  const source = input instanceof URLSearchParams ? Object.fromEntries(input) : input;
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('analytics context must be an object');
  const unknown = Object.keys(source).filter(key => !ANALYTICS_CONTEXT_FIELDS.includes(key));
  if (rejectUnknown && unknown.length) throw new Error(`Unknown analytics context fields: ${unknown.join(', ')}`);
  const context = { ...ANALYTICS_CONTEXT_DEFAULTS };
  for (const key of ANALYTICS_CONTEXT_FIELDS) {
    if (source[key] == null) continue;
    context[key] = String(source[key]).trim();
  }
  validateAnalyticsContext(context);
  return Object.freeze(context);
}

export function validateAnalyticsContext(context) {
  if (!['blended','ecommerce','distributor','manufacturer','reseller'].includes(context.role)) throw new Error(`Invalid analytics role: ${context.role}`);
  if (context.currency && !/^[A-Z]{3}$/.test(context.currency)) throw new Error('currency must be a three-letter ISO-style code');
  for (const key of ['date_start','date_end']) if (context[key] && !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(context[key])) throw new Error(`${key} must be an ISO date or timestamp`);
  if (context.date_start && context.date_end && Date.parse(context.date_start) > Date.parse(context.date_end)) throw new Error('date_start must not be after date_end');
  return true;
}

export function analyticsContextToSearchParams(input = {}, { includeDefaults = true } = {}) {
  const context = normalizeAnalyticsContext(input, { rejectUnknown: false });
  const params = new URLSearchParams();
  for (const key of ANALYTICS_CONTEXT_FIELDS) {
    const value = context[key];
    if (!includeDefaults && value === ANALYTICS_CONTEXT_DEFAULTS[key]) continue;
    if (value !== '') params.set(key, value);
  }
  return params;
}

export function analyticsContextEnvelope(input = {}) {
  const context = normalizeAnalyticsContext(input, { rejectUnknown: false });
  const query = analyticsContextToSearchParams(context).toString();
  return Object.freeze({
    ok: true,
    contract_id: ANALYTICS_CONTEXT_CONTRACT_ID,
    context,
    query,
    address: `?${query}`,
    digest: ANALYTICS_CONTEXT_FIELDS.map(key => `${key}=${context[key]}`).join('|'),
    effects: { permission: 'none', truth: 'none', authority: 'none' },
    reload_safe: true,
    history_safe: true
  });
}
