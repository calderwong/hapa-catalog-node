import { createHash } from 'node:crypto';

export const ANALYTICS_CARD_CONTRACT_ID = 'hapa.analytics-card.v1';
export const ANALYTICS_CHART_CONTRACT_ID = ANALYTICS_CARD_CONTRACT_ID;
export const ANALYTICS_CARD_FACES = Object.freeze(['visual', 'narrative', 'table', 'json', 'explain']);
export const ANALYTICS_CARD_STATES = Object.freeze(['loading', 'ready', 'empty', 'partial', 'stale', 'offline', 'error', 'mixed_truth', 'privacy_suppressed']);
export const ANALYTICS_MARKS = Object.freeze(['line', 'area', 'bar', 'stacked_bar', 'spark', 'gauge', 'donut', 'heatmap', 'waterfall', 'funnel', 'scatter', 'table', 'gantt', 'sankey', 'node_graph', 'map', 'treemap', 'capacity']);
const CHANNELS = new Set(['x', 'y', 'color', 'size', 'shape', 'detail', 'facet', 'tooltip']);
const ACTION_AUTHORITY = new Set(['read', 'configure', 'propose', 'execute']);

export class AnalyticsCardSpecError extends Error {
  constructor(code, message, { field = null, alternatives = [] } = {}) {
    super(message);
    this.name = 'AnalyticsCardSpecError';
    this.code = code;
    this.field = field;
    this.alternatives = alternatives;
    this.typed = true;
  }
  toJSON() { return { contract_id: 'hapa.analytics-card-error.v1', code: this.code, message: this.message, field: this.field, alternatives: this.alternatives, external_writes: 0 }; }
}

/**
 * Compile one semantic result into a sealed, deeply immutable Analytics Card.
 * This is a representation contract only: it never calculates, fetches, or writes.
 */
export function createAnalyticsCardSpec(input = {}) {
  assertObject(input, 'spec');
  rejectUnknown(input, new Set(['id', 'title', 'question', 'description', 'result', 'metric_ids', 'cell_ids', 'mark', 'encodings', 'series', 'interactions', 'context', 'state', 'provenance', 'accessible', 'actions', 'selection', 'value', 'comparison', 'target', 'unit']), 'spec');
  const id = required(input.id, 'id');
  const title = required(input.title, 'title');
  const question = required(input.question, 'question');
  const result = normalizeResult(input.result);
  const metricIds = uniqueStrings(input.metric_ids, 'metric_ids');
  const cellIds = uniqueStrings(input.cell_ids, 'cell_ids');
  if (!metricIds.length) fail('missing_metric_ids', 'At least one metric ID is required.', 'metric_ids');
  if (!cellIds.length) fail('missing_cell_ids', 'At least one stable result cell ID is required.', 'cell_ids');
  const mark = enumValue(input.mark || 'line', ANALYTICS_MARKS, 'mark');
  const encodings = normalizeEncodings(input.encodings, cellIds);
  const series = normalizeSeries(input.series, metricIds, cellIds);
  const state = normalizeState(input.state);
  const context = normalizeContext(input.context, result.query_fingerprint);
  const provenance = normalizeProvenance(input.provenance, result.query_fingerprint);
  const interactions = normalizeInteractions(input.interactions);
  const selection = normalizeSelection(input.selection, cellIds);
  const accessible = normalizeAccessible(input.accessible, result.query_fingerprint, cellIds);
  const actions = normalizeActions(input.actions);
  const faces = Object.fromEntries(ANALYTICS_CARD_FACES.map(face => [face, {
    face,
    query_fingerprint: result.query_fingerprint,
    metric_ids: metricIds,
    cell_ids: cellIds,
    result_version: result.version
  }]));
  const spec = {
    contract_id: ANALYTICS_CARD_CONTRACT_ID,
    contract_version: '1.0.0',
    id, title, question,
    description: String(input.description || ''),
    value: input.value ?? null,
    comparison: input.comparison ?? null,
    target: input.target ?? null,
    unit: input.unit ? String(input.unit) : null,
    result,
    result_ref: result.query_fingerprint,
    metric_ids: metricIds,
    cell_ids: cellIds,
    mark,
    encodings,
    series,
    interactions,
    context,
    state,
    provenance,
    accessible,
    actions,
    selection,
    twins: ANALYTICS_CARD_FACES,
    faces,
    calculation_layer: 'none',
    authority_effect: 'none',
    operational_writes: 0,
    external_writes: 0
  };
  spec.spec_fingerprint = digest(spec);
  return deepFreeze(spec);
}

/** Backward-compatible constructor for the original read-spine call shape. */
export function createChartSpec({ id, title, question = title, mark = 'line', x, y, color = null, result_ref, metric_ids = [y], cell_ids = [`${result_ref}#${y}`], ...rest }) {
  if (!id || !title || !x || !y || !result_ref) fail('missing_legacy_field', 'chart id, title, x, y, and result_ref are required');
  const sealedResultRef = /^sha256:[a-f0-9]{64}$/.test(result_ref) ? result_ref : digest({ legacy_result_ref: result_ref });
  const sealedCellIds = cell_ids.map(cellId => cellId.startsWith(result_ref) ? `${sealedResultRef}${cellId.slice(result_ref.length)}` : cellId);
  return createAnalyticsCardSpec({
    id, title, question, mark, metric_ids, cell_ids: sealedCellIds,
    result: { query_fingerprint: sealedResultRef, version: 'legacy-read-spine-v1', rows: null },
    encodings: [
      { channel: 'x', field: x, type: 'temporal' },
      { channel: 'y', field: y, type: 'quantitative', cell_ids: sealedCellIds },
      ...(color ? [{ channel: 'color', field: color, type: 'nominal' }] : [])
    ],
    series: [{ id: 'primary', label: title, metric_id: metric_ids[0], cell_ids: sealedCellIds, semantics: 'observed' }],
    interactions: { select: true, drill: false, focus: true, copy_refs: true, export: true },
    context: { scope: {}, footer: { as_of: null, freshness: 'unknown', truth: 'unknown', query_fingerprint: sealedResultRef } },
    state: { kind: 'ready', label: 'Ready', detail: 'Legacy read-spine representation.' },
    provenance: { source_refs: ['hapa://analytics/read-spine'], transform_refs: [], query_fingerprint: sealedResultRef },
    accessible: { narrative: `${title}. Show data for exact values.`, table: { columns: [x, y], rows: [] }, announcements: true },
    actions: [],
    selection: { mode: 'single', resident_dossier: true, selected_cell_ids: [] },
    ...rest
  });
}

export function validateAnalyticsCardSpec(value) {
  try {
    const normalized = createAnalyticsCardSpec(stripCompiledFields(value));
    return { ok: true, contract_id: 'hapa.analytics-card-validation.v1', spec: normalized, errors: [], external_writes: 0 };
  } catch (error) {
    if (!(error instanceof AnalyticsCardSpecError)) throw error;
    return { ok: false, contract_id: 'hapa.analytics-card-validation.v1', spec: null, errors: [error.toJSON()], external_writes: 0 };
  }
}

function normalizeResult(value = {}) { assertObject(value, 'result'); rejectUnknown(value, new Set(['query_fingerprint', 'version', 'rows']), 'result'); const queryFingerprint = required(value.query_fingerprint, 'result.query_fingerprint'); if (!/^sha256:[a-f0-9]{64}$/.test(queryFingerprint)) fail('invalid_fingerprint', 'query_fingerprint must be sha256:<64 lowercase hex>.', 'result.query_fingerprint'); return { query_fingerprint: queryFingerprint, version: required(value.version, 'result.version'), rows: value.rows == null ? null : nonnegativeInteger(value.rows, 'result.rows') }; }
function normalizeEncodings(values, cellIds) { if (!Array.isArray(values) || !values.length) fail('missing_encodings', 'At least one encoding is required.', 'encodings'); const seen = new Set(); return values.map((value, index) => { assertObject(value, `encodings[${index}]`); rejectUnknown(value, new Set(['channel', 'field', 'type', 'aggregate', 'scale', 'sort', 'cell_ids', 'format']), `encodings[${index}]`); const channel = enumValue(value.channel, [...CHANNELS], `encodings[${index}].channel`); if (seen.has(channel) && channel !== 'tooltip') fail('duplicate_channel', `${channel} encoding is duplicated.`, `encodings[${index}].channel`); seen.add(channel); const refs = value.cell_ids == null ? [] : uniqueStrings(value.cell_ids, `encodings[${index}].cell_ids`); ensureSubset(refs, cellIds, `encodings[${index}].cell_ids`); return { channel, field: required(value.field, `encodings[${index}].field`), type: enumValue(value.type, ['quantitative', 'temporal', 'ordinal', 'nominal'], `encodings[${index}].type`), aggregate: value.aggregate || null, scale: value.scale || null, sort: value.sort || null, cell_ids: refs, format: value.format || null }; }); }
function normalizeSeries(values, metricIds, cellIds) { if (!Array.isArray(values) || !values.length) fail('missing_series', 'At least one series declaration is required.', 'series'); return values.map((value, index) => { assertObject(value, `series[${index}]`); rejectUnknown(value, new Set(['id', 'label', 'metric_id', 'cell_ids', 'semantics', 'truth', 'pattern']), `series[${index}]`); const metricId = required(value.metric_id, `series[${index}].metric_id`); ensureSubset([metricId], metricIds, `series[${index}].metric_id`); const refs = uniqueStrings(value.cell_ids, `series[${index}].cell_ids`); ensureSubset(refs, cellIds, `series[${index}].cell_ids`); return { id: required(value.id, `series[${index}].id`), label: required(value.label, `series[${index}].label`), metric_id: metricId, cell_ids: refs, semantics: enumValue(value.semantics, ['observed', 'forecast', 'scenario', 'target', 'comparison', 'unknown'], `series[${index}].semantics`), truth: value.truth || 'unspecified', pattern: value.pattern || (value.semantics === 'forecast' ? 'diagonal' : 'solid') }; }); }
function normalizeInteractions(value = {}) { assertObject(value, 'interactions'); rejectUnknown(value, new Set(['select', 'drill', 'focus', 'copy_refs', 'export', 'zoom', 'brush']), 'interactions'); return Object.fromEntries(['select', 'drill', 'focus', 'copy_refs', 'export', 'zoom', 'brush'].map(key => [key, Boolean(value[key])])); }
function normalizeContext(value = {}, fingerprint) { assertObject(value, 'context'); rejectUnknown(value, new Set(['scope', 'footer']), 'context'); assertObject(value.scope || {}, 'context.scope'); const footer = value.footer || {}; assertObject(footer, 'context.footer'); rejectUnknown(footer, new Set(['as_of', 'freshness', 'truth', 'query_fingerprint', 'timezone', 'grain', 'unit', 'quality', 'confidence', 'completeness']), 'context.footer'); if (footer.query_fingerprint !== fingerprint) fail('fingerprint_mismatch', 'Context footer must carry the result query fingerprint.', 'context.footer.query_fingerprint'); return { scope: structuredClone(value.scope || {}), footer: { as_of: footer.as_of ?? null, freshness: required(footer.freshness, 'context.footer.freshness'), truth: required(footer.truth, 'context.footer.truth'), query_fingerprint: fingerprint, timezone: footer.timezone || 'UTC', grain: footer.grain || null, unit: footer.unit || null, quality: footer.quality || 'unknown', confidence: footer.confidence ?? null, completeness: footer.completeness || 'unknown' } }; }
function normalizeState(value = {}) { assertObject(value, 'state'); rejectUnknown(value, new Set(['kind', 'label', 'detail', 'last_known_good', 'missing_refs', 'recovery']), 'state'); const kind = enumValue(value.kind, ANALYTICS_CARD_STATES, 'state.kind'); return { kind, label: required(value.label, 'state.label'), detail: required(value.detail, 'state.detail'), last_known_good: value.last_known_good || null, missing_refs: uniqueStrings(value.missing_refs || [], 'state.missing_refs'), recovery: value.recovery || null }; }
function normalizeProvenance(value = {}, fingerprint) { assertObject(value, 'provenance'); rejectUnknown(value, new Set(['source_refs', 'transform_refs', 'query_fingerprint', 'metric_versions', 'compiled_at']), 'provenance'); if (value.query_fingerprint !== fingerprint) fail('fingerprint_mismatch', 'Provenance must carry the result query fingerprint.', 'provenance.query_fingerprint'); const sources = uniqueStrings(value.source_refs, 'provenance.source_refs'); if (!sources.length) fail('missing_source_refs', 'At least one source reference is required.', 'provenance.source_refs'); return { source_refs: sources, transform_refs: uniqueStrings(value.transform_refs || [], 'provenance.transform_refs'), query_fingerprint: fingerprint, metric_versions: structuredClone(value.metric_versions || {}), compiled_at: value.compiled_at || null }; }
function normalizeAccessible(value = {}, fingerprint, cellIds) { assertObject(value, 'accessible'); rejectUnknown(value, new Set(['narrative', 'table', 'announcements', 'keyboard_model', 'high_contrast', 'reduced_motion', 'reduced_data']), 'accessible'); assertObject(value.table, 'accessible.table'); const tableCellIds = (value.table.rows || []).flatMap(row => row.cell_ids || []); ensureSubset(tableCellIds, cellIds, 'accessible.table.rows.cell_ids'); return { narrative: required(value.narrative, 'accessible.narrative'), table: structuredClone(value.table), announcements: value.announcements !== false, keyboard_model: value.keyboard_model || 'Tab enters; arrows traverse marks; Enter selects; Escape clears.', high_contrast: value.high_contrast !== false, reduced_motion: value.reduced_motion !== false, reduced_data: value.reduced_data !== false, query_fingerprint: fingerprint, cell_ids: cellIds, tooltip_only_facts: false, color_only_facts: false }; }
function normalizeActions(values = []) { if (!Array.isArray(values)) fail('invalid_actions', 'actions must be an array.', 'actions'); return values.map((value, index) => { assertObject(value, `actions[${index}]`); rejectUnknown(value, new Set(['id', 'label', 'hook', 'authority', 'confirmation', 'enabled', 'reason']), `actions[${index}]`); return { id: required(value.id, `actions[${index}].id`), label: required(value.label, `actions[${index}].label`), hook: required(value.hook, `actions[${index}].hook`), authority: enumValue(value.authority, [...ACTION_AUTHORITY], `actions[${index}].authority`), confirmation: enumValue(value.confirmation || 'none', ['none', 'review', 'explicit'], `actions[${index}].confirmation`), enabled: value.enabled !== false, reason: value.reason || null }; }); }
function normalizeSelection(value = {}, cellIds) { assertObject(value, 'selection'); rejectUnknown(value, new Set(['mode', 'resident_dossier', 'stable_cell_refs', 'selected_cell_ids']), 'selection'); const selected = uniqueStrings(value.selected_cell_ids || [], 'selection.selected_cell_ids'); ensureSubset(selected, cellIds, 'selection.selected_cell_ids'); return { mode: enumValue(value.mode || 'single', ['none', 'single', 'multiple', 'interval'], 'selection.mode'), resident_dossier: value.resident_dossier !== false, stable_cell_refs: true, selected_cell_ids: selected }; }
function stripCompiledFields(value = {}) { const copy = structuredClone(value); for (const key of ['contract_id', 'contract_version', 'result_ref', 'twins', 'faces', 'calculation_layer', 'authority_effect', 'operational_writes', 'external_writes', 'spec_fingerprint']) delete copy[key]; if(copy.accessible)for(const key of ['query_fingerprint','cell_ids','tooltip_only_facts','color_only_facts'])delete copy.accessible[key]; if(copy.selection)delete copy.selection.stable_cell_refs; return copy; }
function rejectUnknown(value, allowed, field) { for (const key of Object.keys(value)) if (!allowed.has(key)) fail('unknown_field', `${field}.${key} is not allowed.`, `${field}.${key}`, [...allowed].sort()); }
function ensureSubset(values, allowed, field) { for (const value of values) if (!allowed.includes(value)) fail('unknown_reference', `${value} is not declared by this card.`, field, allowed); }
function enumValue(value, allowed, field) { if (!allowed.includes(value)) fail('unsupported_value', `${field} must be one of: ${allowed.join(', ')}.`, field, allowed); return value; }
function uniqueStrings(values, field) { if (!Array.isArray(values)) fail('invalid_array', `${field} must be an array.`, field); const out = values.map((value, index) => required(value, `${field}[${index}]`)); if (new Set(out).size !== out.length) fail('duplicate_reference', `${field} contains duplicates.`, field); return [...out]; }
function required(value, field) { if (typeof value !== 'string' || !value.trim()) fail('missing_field', `${field} is required.`, field); return value.trim(); }
function nonnegativeInteger(value, field) { if (!Number.isInteger(value) || value < 0) fail('invalid_integer', `${field} must be a nonnegative integer.`, field); return value; }
function assertObject(value, field) { if (!value || typeof value !== 'object' || Array.isArray(value)) fail('invalid_object', `${field} must be an object.`, field); }
function fail(code, message, field = null, alternatives = []) { throw new AnalyticsCardSpecError(code, message, { field, alternatives }); }
function digest(value) { return `sha256:${createHash('sha256').update(canonicalJson(value)).digest('hex')}`; }
function canonicalJson(value) { if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`; if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`; return JSON.stringify(value); }
function deepFreeze(value) { if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value; Object.freeze(value); for (const child of Object.values(value)) deepFreeze(child); return value; }
