import { createHash } from 'node:crypto';

export const ANALYTICS_GOVERNANCE_CONTRACT_ID = 'hapa.analytics-governance.v1';
export const GOVERNED_OPERATIONS = Object.freeze(['query', 'dashboard', 'export']);

export class AnalyticsGovernanceError extends Error {
  constructor(code, message, field = '', alternatives = []) { super(message); this.name = 'AnalyticsGovernanceError'; this.code = code; this.field = field; this.alternatives = alternatives; this.typed = true; }
  toJSON() { return { code: this.code, message: this.message, field: this.field, alternatives: this.alternatives, operational_writes: 0, external_writes: 0 }; }
}

export function createAnalyticsGovernor(input = {}) {
  const policy = normalizePolicy(input.policy);
  return freeze({ contract_id: ANALYTICS_GOVERNANCE_CONTRACT_ID, policy, evaluate, manifest: () => manifest(policy) });

  function evaluate(request = {}) {
    const normalized = normalizeRequest(request);
    const reasons = [];
    if (!policy.allowed_tenants.includes(normalized.actor.tenant_id)) reasons.push(decision('tenant_denied', 'tenant', normalized.actor.tenant_id, policy.allowed_tenants));
    if (!intersects(normalized.actor.roles, policy.allowed_roles)) reasons.push(decision('role_denied', 'roles', normalized.actor.roles, policy.allowed_roles));
    if (normalized.scope.sphere_ids.some(id => !normalized.actor.sphere_ids.includes(id) || !policy.allowed_spheres.includes(id))) reasons.push(decision('sphere_denied', 'scope.sphere_ids', normalized.scope.sphere_ids, intersect(normalized.actor.sphere_ids, policy.allowed_spheres)));
    if (normalized.metric.lifecycle !== 'active') reasons.push(decision('metric_lifecycle_denied', 'metric.lifecycle', normalized.metric.lifecycle, ['active']));
    const deniedDimensions = normalized.dimensions.filter(id => policy.sensitive_dimensions.includes(id) || !policy.allowed_dimensions.includes(id));
    if (deniedDimensions.length) reasons.push(decision('dimension_denied', 'dimensions', deniedDimensions, policy.allowed_dimensions));
    const deniedFields = normalized.fields.filter(id => !policy.allowed_fields.includes(id));
    if (deniedFields.length) reasons.push(decision('field_denied', 'fields', deniedFields, policy.allowed_fields));
    const deniedRows = normalized.rows.filter(row => row.tenant_id !== normalized.actor.tenant_id || row.sphere_id && !normalized.actor.sphere_ids.includes(row.sphere_id));
    if (deniedRows.length) reasons.push(decision('row_denied', 'rows', deniedRows.map(row => row.row_id), []));
    if (normalized.customer_ids.some(id => !id.startsWith(policy.pseudonymous_prefix))) reasons.push(decision('raw_customer_identity', 'customer_ids', ['redacted'], [`${policy.pseudonymous_prefix}*`]));
    if (normalized.cohort_size !== null && normalized.cohort_size < policy.minimum_cohort_size) reasons.push(decision('minimum_cohort_denied', 'cohort_size', normalized.cohort_size, [policy.minimum_cohort_size]));
    if (!normalized.actor.permissions.includes(`analytics:${normalized.operation}`) && !normalized.actor.permissions.includes('analytics:*')) reasons.push(decision('permission_denied', 'actor.permissions', `analytics:${normalized.operation}`, normalized.actor.permissions));
    const allowed = reasons.length === 0;
    const audit = freeze({ event_id: digest({ policy: policy.version, request: normalized.request_id, actor: normalized.actor.actor_ref, operation: normalized.operation, allowed, reasons }), actor_ref: normalized.actor.actor_ref, tenant_id: normalized.actor.tenant_id, policy_version: policy.version, request_id: normalized.request_id, operation: normalized.operation, decision: allowed ? 'allow' : 'deny', reason_codes: reasons.map(row => row.code), query_fingerprint: normalized.query_fingerprint, metric_ref: normalized.metric.ref, occurred_at: normalized.occurred_at });
    if (!allowed) return freeze({ ok: false, contract_id: ANALYTICS_GOVERNANCE_CONTRACT_ID, status: 'denied', plan: null, result: null, export: null, reasons, safe_alternatives: unique(reasons.flatMap(row => row.alternatives)), audit, effects: effects() });
    const authorizedRows = normalized.rows.map(row => projectRow(row, normalized.fields));
    const cells = normalized.cells.filter(cell => normalized.fields.includes(cell.field) && (!cell.customer_id || cell.customer_id.startsWith(policy.pseudonymous_prefix)));
    const plan = { request_id: normalized.request_id, operation: normalized.operation, actor_ref: normalized.actor.actor_ref, tenant_id: normalized.actor.tenant_id, role_ids: normalized.actor.roles, sphere_ids: normalized.scope.sphere_ids, metric_ref: normalized.metric.ref, metric_lifecycle: normalized.metric.lifecycle, dimensions: normalized.dimensions, fields: normalized.fields, query_fingerprint: normalized.query_fingerprint, policy_stamp: `${policy.version}:${audit.event_id}` };
    return freeze({ ok: true, contract_id: ANALYTICS_GOVERNANCE_CONTRACT_ID, status: 'allowed', plan, result: { rows: authorizedRows, cells, cell_ids: cells.map(cell => cell.cell_id) }, export: normalized.operation === 'export' ? { format: normalized.format, rows: authorizedRows, cells, policy_stamp: plan.policy_stamp } : null, reasons: [], safe_alternatives: [], audit, effects: effects() });
  }
}

function normalizePolicy(value = {}) { return { version: required(value.version, 'policy.version'), allowed_tenants: strings(value.allowed_tenants, 'policy.allowed_tenants'), allowed_roles: strings(value.allowed_roles, 'policy.allowed_roles'), allowed_spheres: strings(value.allowed_spheres, 'policy.allowed_spheres'), allowed_dimensions: strings(value.allowed_dimensions, 'policy.allowed_dimensions'), sensitive_dimensions: strings(value.sensitive_dimensions || [], 'policy.sensitive_dimensions'), allowed_fields: strings(value.allowed_fields, 'policy.allowed_fields'), minimum_cohort_size: minimum(value.minimum_cohort_size, 'policy.minimum_cohort_size'), pseudonymous_prefix: required(value.pseudonymous_prefix || 'cust_', 'policy.pseudonymous_prefix') }; }
function normalizeRequest(value) { const operation = oneOf(value.operation, GOVERNED_OPERATIONS, 'operation'); return { request_id: required(value.request_id, 'request_id'), occurred_at: required(value.occurred_at, 'occurred_at'), operation, format: String(value.format || 'json'), actor: { actor_ref: required(value.actor?.actor_ref, 'actor.actor_ref'), tenant_id: required(value.actor?.tenant_id, 'actor.tenant_id'), roles: strings(value.actor?.roles, 'actor.roles'), sphere_ids: strings(value.actor?.sphere_ids, 'actor.sphere_ids'), permissions: strings(value.actor?.permissions, 'actor.permissions') }, scope: { sphere_ids: strings(value.scope?.sphere_ids || [], 'scope.sphere_ids') }, metric: { ref: required(value.metric?.ref, 'metric.ref'), lifecycle: oneOf(value.metric?.lifecycle, ['draft', 'active', 'deprecated', 'archived'], 'metric.lifecycle') }, dimensions: strings(value.dimensions || [], 'dimensions'), fields: strings(value.fields || [], 'fields'), rows: normalizeRows(value.rows || []), cells: normalizeCells(value.cells || []), customer_ids: strings(value.customer_ids || [], 'customer_ids'), cohort_size: value.cohort_size == null ? null : count(value.cohort_size, 'cohort_size'), query_fingerprint: fingerprint(value.query_fingerprint, 'query_fingerprint') }; }
function normalizeRows(value) { if (!Array.isArray(value)) fail('invalid_rows', 'rows must be an array.', 'rows'); return value.map((row, index) => { if (!row || typeof row !== 'object' || Array.isArray(row)) fail('invalid_row', `rows.${index} must be an object.`, `rows.${index}`); return structuredClone(row); }); }
function normalizeCells(value) { if (!Array.isArray(value)) fail('invalid_cells', 'cells must be an array.', 'cells'); return value.map((cell, index) => ({ cell_id: required(cell.cell_id, `cells.${index}.cell_id`), field: required(cell.field, `cells.${index}.field`), value: structuredClone(cell.value), customer_id: cell.customer_id == null ? null : required(cell.customer_id, `cells.${index}.customer_id`) })); }
function projectRow(row, fields) { const out = { row_id: required(row.row_id, 'row.row_id') }; for (const field of fields) if (Object.hasOwn(row, field)) out[field] = structuredClone(row[field]); return out; }
function manifest(policy) { return freeze({ contract_id: ANALYTICS_GOVERNANCE_CONTRACT_ID, policy_version: policy.version, operations: [...GOVERNED_OPERATIONS], gates: ['tenant', 'role', 'sphere', 'row', 'field', 'sensitive_dimension', 'pseudonymous_customer', 'minimum_cohort', 'metric_lifecycle', 'permission'], denial: { plan: null, result: null, export: null }, audit: { actor_bound: true, denied_plans_recorded: true }, effects: effects() }); }
function decision(code, field, received, alternatives) { return { code, field, received: structuredClone(received), alternatives: structuredClone(alternatives) }; }
function effects() { return { operational_writes: 0, configuration_writes: 0, filesystem_writes: 0, external_writes: 0 }; }
function minimum(value, field) { const n = count(value, field); if (n < 2) fail('unsafe_minimum', `${field} must be at least 2.`, field); return n; }
function count(value, field) { const n = Number(value); if (!Number.isInteger(n) || n < 0) fail('invalid_count', `${field} must be a nonnegative integer.`, field); return n; }
function strings(value, field) { if (!Array.isArray(value)) fail('invalid_array', `${field} must be an array.`, field); return unique(value.map(item => required(item, field))); }
function oneOf(value, allowed, field) { if (!allowed.includes(value)) fail('invalid_enum', `${field} must be one of ${allowed.join(', ')}.`, field, allowed); return value; }
function fingerprint(value, field) { const text = required(value, field); if (!/^sha256:[a-f0-9]{64}$/.test(text)) fail('invalid_fingerprint', `${field} must be sha256.`, field); return text; }
function required(value, field) { const text = String(value || '').trim(); if (!text) fail('required_field', `${field} is required.`, field); return text; }
function intersects(a, b) { return a.some(value => b.includes(value)); }
function intersect(a, b) { return a.filter(value => b.includes(value)); }
function unique(value) { return [...new Set(value)]; }
function digest(value) { return `sha256:${createHash('sha256').update(JSON.stringify(value)).digest('hex')}`; }
function freeze(value) { if (value && typeof value === 'object') { Object.freeze(value); for (const nested of Object.values(value)) freeze(nested); } return value; }
function fail(code, message, field = '', alternatives = []) { throw new AnalyticsGovernanceError(code, message, field, alternatives); }
