import { createHash } from 'node:crypto';

export const PEER_HORIZON_CONTRACT_ID = 'hapa.analytics.peer-horizon.v1';
export const PEER_AXES = Object.freeze(['geography', 'brand', 'product_line', 'channel', 'facility', 'supplier', 'customer_segment', 'named_agent']);
export const PEER_MODES = Object.freeze(['absolute', 'indexed', 'normalized']);

export class PeerHorizonError extends Error {
  constructor(code, message) { super(message); this.name = 'PeerHorizonError'; this.code = code; }
  toJSON() { return { ok: false, error_code: this.code, message: this.message, effects: effects() }; }
}

const effects = () => ({ operational_writes: 0, configuration_writes: 0, external_writes: 0 });
const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const freeze = (value) => { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const required = (value, code, label) => { if (value == null || value === '') throw new PeerHorizonError(code, `${label} is required.`); return value; };

export function buildPeerHorizon(input = {}) {
  const source = structuredClone(input);
  const axis = source.axis || 'geography', mode = source.mode || 'absolute', metric = source.metric || {}, rows = source.rows || [];
  if (!PEER_AXES.includes(axis)) throw new PeerHorizonError('unsupported_peer_axis', `Unsupported peer axis: ${axis}`);
  if (!PEER_MODES.includes(mode)) throw new PeerHorizonError('unsupported_normalization', `Unsupported normalization mode: ${mode}`);
  required(metric.id, 'metric_required', 'metric.id'); required(metric.unit, 'unit_required', 'metric.unit'); required(metric.grain, 'grain_required', 'metric.grain');
  if (!Array.isArray(rows) || !rows.length) throw new PeerHorizonError('peer_rows_required', 'Peer rows are required.');
  const ids = new Set();
  const candidates = rows.filter((row) => row.axis === axis).map((row) => {
    required(row.id, 'peer_id_required', 'peer.id');
    if (ids.has(row.id)) throw new PeerHorizonError('duplicate_peer', `Duplicate peer row: ${row.id}`); ids.add(row.id);
    const reasons = [];
    if (row.metric_id !== metric.id) reasons.push('metric_definition_mismatch');
    if (row.unit !== metric.unit) reasons.push('unit_mismatch');
    if (row.grain !== metric.grain) reasons.push('grain_mismatch');
    if (row.evidence_class !== 'production_evidence') reasons.push(row.evidence_class === 'missing' ? 'production_evidence_missing' : 'evidence_class_mismatch');
    if (row.privacy_suppressed) reasons.push('privacy_suppressed');
    if (!Number.isFinite(row.value)) reasons.push('value_missing');
    if (mode === 'normalized' && !(Number.isFinite(row.denominator) && row.denominator > 0)) reasons.push('denominator_missing');
    return { ...row, comparable: reasons.length === 0, exclusion_reasons: reasons, normalization_denominator: mode === 'normalized' ? row.denominator ?? null : null };
  });
  if (!candidates.length) throw new PeerHorizonError('axis_empty', `No rows exist for ${axis}.`);
  const eligible = candidates.filter((row) => row.comparable);
  const baseline = median(eligible.map((row) => row.value));
  const comparable = eligible.map((row) => ({ ...row, display_value: mode === 'absolute' ? row.value : mode === 'indexed' ? baseline ? row.value / baseline * 100 : null : row.value / row.denominator, baseline_value: baseline, rank: null })).sort((a, b) => (metric.direction === 'lower_is_better' ? a.display_value - b.display_value : b.display_value - a.display_value) || a.id.localeCompare(b.id)).map((row, index) => ({ ...row, rank: index + 1 }));
  const unranked = candidates.filter((row) => !row.comparable).map((row) => ({ ...row, display_value: null, baseline_value: baseline, rank: null }));
  const selectedId = source.selected_peer_id || comparable[0]?.id || unranked[0]?.id;
  const all = [...comparable, ...unranked], selected = all.find((row) => row.id === selectedId);
  if (!selected) throw new PeerHorizonError('unknown_selected_peer', `Unknown selected peer: ${selectedId}`);
  const freshness = [...new Set(all.map((row) => row.freshness_state || 'unknown'))];
  const output = { ok: true, contract_id: PEER_HORIZON_CONTRACT_ID, fingerprint: digest({ axis, mode, metric, candidates }), context: { axis, mode, metric: { ...metric }, comparable_count: comparable.length, unranked_count: unranked.length, baseline, freshness_states: freshness }, comparable, unranked, selected, focus_line: { value: selected.display_value, denominator: selected.normalization_denominator, eligible: selected.comparable }, representations: representations(comparable, unranked, axis, mode, metric), states: ['loading', 'empty', 'partial', 'stale', 'offline', 'error', 'mixed_truth', 'privacy'], effects: effects() };
  return freeze(output);
}

export function peerHorizonFixture({ axis = 'geography', mode = 'absolute', selected_peer_id = '' } = {}) {
  const labels = { geography: ['West', 'East', 'North', 'South'], brand: ['Hapa', 'Neon', 'Trellis', 'Unknown Brand'], product_line: ['Avatar', 'Item', 'Scene', 'Unmapped'], channel: ['Direct', 'Marketplace', 'Wholesale', 'Unobserved'], facility: ['Forge 1', 'Forge 2', 'Forge 3', 'Facility ?'], supplier: ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier ?'], customer_segment: ['Collectors', 'Builders', 'Operators', 'Suppressed'], named_agent: ['Blue', 'Green', 'Red', 'Fixture Agent'] };
  const rows = PEER_AXES.flatMap((peerAxis, axisIndex) => labels[peerAxis].map((label, index) => ({ id: `${peerAxis}:${index + 1}`, axis: peerAxis, peer_id: `${peerAxis}:${index + 1}`, peer_label: label, metric_id: 'net_revenue', value: index === 3 ? null : 112000 + axisIndex * 7000 - index * 9000, denominator: index === 3 ? null : 1000 + index * 100, unit: 'USD_minor', grain: 'peer_period', evidence_class: index === 3 ? 'missing' : 'production_evidence', truth_class: index === 2 ? 'production_plus_late_evidence' : index === 3 ? 'missing' : 'production_evidence', freshness_state: index === 2 ? 'stale' : index === 3 ? 'missing' : 'fresh', observed_at: index === 2 ? '2026-07-08T00:00:00.000Z' : '2026-07-12T00:00:00.000Z', privacy_suppressed: peerAxis === 'customer_segment' && index === 3, evidence_refs: index === 3 ? [] : [`cell:${peerAxis}:${index + 1}:net-revenue`] })));
  return buildPeerHorizon({ axis, mode, selected_peer_id, metric: { id: 'net_revenue', label: 'Net revenue', unit: 'USD_minor', grain: 'peer_period', direction: 'higher_is_better', definition: 'Gross sales less discounts and returns at peer × period grain.', denominator_definition: 'Qualified peer opportunities in the same period.' }, rows });
}

function median(values) { const sorted = values.filter(Number.isFinite).sort((a, b) => a - b); if (!sorted.length) return null; const middle = Math.floor(sorted.length / 2); return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2; }
function representations(comparable, unranked, axis, mode, metric) { const rows = [...comparable, ...unranked]; return { visual: { axis, mode, focus_line: true, small_multiples: comparable.map((row) => ({ id: row.id, value: row.display_value, denominator: row.normalization_denominator })) }, narrative: `${comparable.length} ${axis} peers compare on ${metric.label}; ${unranked.length} remain visible and unranked.`, table: rows.map((row) => ({ peer: row.peer_label, value: row.display_value, rank: row.rank, reasons: row.exclusion_reasons, freshness: row.freshness_state })), json: { axis, mode, metric, comparable, unranked }, explain: { definition: metric.definition, grain: metric.grain, unit: metric.unit, denominator: metric.denominator_definition, ranking_rule: 'Only evidence-equivalent peers rank; excluded peers never receive a value or rank.' } }; }
