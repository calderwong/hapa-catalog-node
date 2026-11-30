import { createHash, randomUUID } from 'node:crypto';

const now = () => new Date().toISOString();
const id = prefix => `${prefix}_${randomUUID()}`;
const enc = value => JSON.stringify(value ?? null);
const dec = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const required = (value, field) => { const text = String(value || '').trim(); if (!text) throw new Error(`${field} is required`); return text; };
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function assertNoPrivateMaterial(value, path = 'federation') {
  const forbidden = /(secret|password|token_value|api_key|private_key|credential_value|private_memory|memory_content|raw_memory)/i;
  if (Array.isArray(value)) return value.forEach((entry, index) => assertNoPrivateMaterial(entry, `${path}[${index}]`));
  if (!value || typeof value !== 'object') return;
  for (const [key, entry] of Object.entries(value)) {
    if (forbidden.test(key)) throw new Error(`${path}.${key} is not portable across a tenant boundary`);
    assertNoPrivateMaterial(entry, `${path}.${key}`);
  }
}

function tenant(row) { return row ? { ...row, metadata: dec(row.metadata, {}) } : null; }
function agreement(row) { return row ? { ...row, allowed_artifact_types: dec(row.allowed_artifact_types, []), allowed_scope_keys: dec(row.allowed_scope_keys, []), field_allowlist: dec(row.field_allowlist, []), resource_boundaries: dec(row.resource_boundaries, {}), permissions: dec(row.permissions, []), signature: dec(row.signature, {}), history: dec(row.history, []) } : null; }
function artifact(row) { return row ? { ...row, payload: dec(row.payload, {}), signature: dec(row.signature, {}), provenance: dec(row.provenance, {}) } : null; }
function budget(row) { return row ? { ...row, allowed_action_types: dec(row.allowed_action_types, []), allowed_scope_keys: dec(row.allowed_scope_keys, []), signature: dec(row.signature, {}), history: dec(row.history, []), amount: Number(row.amount), spent: Number(row.spent), remaining: Number(row.amount) - Number(row.spent) } : null; }
function action(row) { return row ? { ...row, receipt: dec(row.receipt, {}), reconciliation: dec(row.reconciliation, {}), source: dec(row.source, {}), external_writes: Number(row.external_writes || 0), amount: Number(row.amount) } : null; }

export class FederationDomain {
  constructor(store, authorityCapital, a2aDelegation) {
    this.store = store;
    this.db = store.db;
    this.authority = authorityCapital;
    this.a2a = a2aDelegation;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS federation_tenants (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, tenant_type TEXT NOT NULL, status TEXT NOT NULL,
        metadata TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS federation_agreements (
        id TEXT PRIMARY KEY, source_tenant_id TEXT NOT NULL, target_tenant_id TEXT NOT NULL,
        allowed_artifact_types TEXT NOT NULL, allowed_scope_keys TEXT NOT NULL, field_allowlist TEXT NOT NULL,
        resource_boundaries TEXT NOT NULL, permissions TEXT NOT NULL, expires_at TEXT, status TEXT NOT NULL,
        signature TEXT NOT NULL, history TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS federation_artifacts (
        id TEXT PRIMARY KEY, agreement_id TEXT NOT NULL, artifact_type TEXT NOT NULL,
        source_tenant_id TEXT NOT NULL, target_tenant_id TEXT NOT NULL, issuer_agent_id TEXT NOT NULL,
        recipient_agent_id TEXT NOT NULL, scope_key TEXT NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL,
        signature TEXT NOT NULL, provenance TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_federation_artifacts_agreement ON federation_artifacts(agreement_id, created_at);
      CREATE TABLE IF NOT EXISTS federation_budgets (
        id TEXT PRIMARY KEY, agreement_id TEXT NOT NULL, parent_account_id TEXT NOT NULL,
        parent_shell_id TEXT NOT NULL, delegate_tenant_id TEXT NOT NULL, delegate_agent_id TEXT NOT NULL,
        amount REAL NOT NULL, spent REAL NOT NULL, currency TEXT NOT NULL, allowed_action_types TEXT NOT NULL,
        allowed_scope_keys TEXT NOT NULL, status TEXT NOT NULL, signature TEXT NOT NULL, history TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS federation_actions (
        id TEXT PRIMARY KEY, agreement_id TEXT NOT NULL, delegated_budget_id TEXT NOT NULL,
        parent_authority_action_type TEXT NOT NULL, action_type TEXT NOT NULL, shell_id TEXT NOT NULL,
        delegate_agent_id TEXT NOT NULL, scope_key TEXT NOT NULL, amount REAL NOT NULL, currency TEXT NOT NULL,
        a2a_task_id TEXT, status TEXT NOT NULL, receipt TEXT NOT NULL, reconciliation TEXT NOT NULL,
        external_writes INTEGER NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
      );
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.federated-enterprise.v1',
      tenant_boundaries: ['identity', 'memory', 'signals', 'budgets', 'proposals', 'actions', 'outcomes'],
      exchange: { minimal_signed_artifacts: true, default_deny: true, revocable: true, history_immutable_after_revocation: true },
      delegated_authority: { parent_rule_required: true, scope_and_amount_bounded: true, receipts_and_reconciliation_required: true },
      credential_policy: 'opaque references remain local and are never portable artifacts',
      reference_external_writes: 0
    };
  }

  saveTenant(input = {}) {
    const row = { id: required(input.id, 'tenant.id'), name: required(input.name, 'name'), tenant_type: required(input.tenant_type || input.tenantType, 'tenant_type'), status: input.status || 'active', metadata: input.metadata || {}, created_at: now() };
    this.db.prepare('INSERT OR IGNORE INTO federation_tenants(id,name,tenant_type,status,metadata,created_at) VALUES(?,?,?,?,?,?)').run(row.id, row.name, row.tenant_type, row.status, enc(row.metadata), row.created_at);
    return this.getTenant(row.id);
  }

  getTenant(tenantId) { const row = tenant(this.db.prepare('SELECT * FROM federation_tenants WHERE id=?').get(tenantId)); return row ? { ok: true, tenant: row } : { ok: false, error_code: 'federation_tenant_not_found', message: tenantId }; }
  tenants() { return { ok: true, tenants: this.db.prepare('SELECT * FROM federation_tenants ORDER BY id').all().map(tenant) }; }

  saveAgreement(input = {}) {
    assertNoPrivateMaterial(input);
    const agreementId = required(input.id, 'agreement.id');
    const existing = this.getAgreement(agreementId);
    if (existing.ok) return { ...existing, replayed: true };
    const sourceTenant = required(input.source_tenant_id || input.sourceTenantId, 'source_tenant_id');
    const targetTenant = required(input.target_tenant_id || input.targetTenantId, 'target_tenant_id');
    if (!this.getTenant(sourceTenant).ok || !this.getTenant(targetTenant).ok) throw new Error('both agreement tenants must exist');
    const fieldAllowlist = [...new Set(input.field_allowlist || input.fieldAllowlist || [])].sort();
    const boundaries = Object.fromEntries(['identity', 'memory', 'signals', 'budgets', 'proposals', 'actions', 'outcomes'].map(resource => [resource, input.resource_boundaries?.[resource] || { mode: 'deny', projected_fields: [] }]));
    const createdAt = now();
    const unsigned = { id: agreementId, source_tenant_id: sourceTenant, target_tenant_id: targetTenant, allowed_artifact_types: input.allowed_artifact_types || [], allowed_scope_keys: input.allowed_scope_keys || [], field_allowlist: fieldAllowlist, resource_boundaries: boundaries, permissions: input.permissions || [], expires_at: input.expires_at || null };
    const signature = { algorithm: 'sha256-reference', signer_tenant_id: sourceTenant, digest: hash(unsigned), verified: true };
    const history = [{ at: createdAt, action: 'created', actor: input.actor || 'local_operator', status: 'active' }];
    this.db.prepare('INSERT INTO federation_agreements(id,source_tenant_id,target_tenant_id,allowed_artifact_types,allowed_scope_keys,field_allowlist,resource_boundaries,permissions,expires_at,status,signature,history,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(agreementId, sourceTenant, targetTenant, enc(unsigned.allowed_artifact_types), enc(unsigned.allowed_scope_keys), enc(fieldAllowlist), enc(boundaries), enc(unsigned.permissions), unsigned.expires_at, 'active', enc(signature), enc(history), createdAt, createdAt);
    return this.getAgreement(agreementId);
  }

  getAgreement(agreementId) { const row = agreement(this.db.prepare('SELECT * FROM federation_agreements WHERE id=?').get(agreementId)); return row ? { ok: true, agreement: row } : { ok: false, error_code: 'federation_agreement_not_found', message: agreementId }; }
  agreements() { return { ok: true, agreements: this.db.prepare('SELECT * FROM federation_agreements ORDER BY id').all().map(agreement) }; }

  revokeAgreement(agreementId, input = {}) {
    const result = this.getAgreement(agreementId); if (!result.ok) return result;
    if (result.agreement.status === 'revoked') return { ...result, replayed: true };
    const timestamp = now();
    const history = [...result.agreement.history, { at: timestamp, action: 'revoked', actor: input.actor || 'local_operator', reason: input.reason || '', status: 'revoked' }];
    this.db.prepare('UPDATE federation_agreements SET status=?,history=?,updated_at=? WHERE id=?').run('revoked', enc(history), timestamp, agreementId);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'federation.agreement.revoked', objectType: 'federation_agreement', objectId: agreementId, summary: input.reason || 'Partner access revoked', payload: { existing_artifacts_preserved: this.artifacts({ agreement_id: agreementId }).artifacts.length } });
    return this.getAgreement(agreementId);
  }

  exchangeArtifact(input = {}) {
    assertNoPrivateMaterial(input);
    if (input.id) { const existing = this.getArtifact(input.id); if (existing.ok) return { ...existing, replayed: true }; }
    const agreementResult = this.getAgreement(required(input.agreement_id || input.agreementId, 'agreement_id'));
    if (!agreementResult.ok) return agreementResult;
    const agreement = agreementResult.agreement;
    if (agreement.status !== 'active') return { ok: false, error_code: 'federation_access_revoked', message: agreement.id };
    if (agreement.expires_at && new Date(agreement.expires_at).getTime() <= Date.now()) return { ok: false, error_code: 'federation_agreement_expired', message: agreement.id };
    const type = required(input.artifact_type || input.artifactType, 'artifact_type');
    if (!agreement.allowed_artifact_types.includes(type)) return { ok: false, error_code: 'federation_artifact_type_denied', message: type };
    const scopeKey = required(input.scope_key || input.scopeKey, 'scope_key');
    if (!agreement.allowed_scope_keys.some(scope => scope === '*' || scopeKey === scope || scopeKey.startsWith(`${scope}|`))) return { ok: false, error_code: 'federation_scope_denied', message: scopeKey };
    const payload = input.payload || {};
    const disallowed = Object.keys(payload).filter(key => !agreement.field_allowlist.includes(key));
    if (disallowed.length) return { ok: false, error_code: 'federation_field_denied', fields: disallowed };
    const issuerAgentId = required(input.issuer_agent_id || input.issuerAgentId, 'issuer_agent_id');
    const recipientAgentId = required(input.recipient_agent_id || input.recipientAgentId, 'recipient_agent_id');
    const sourceAgents = this.getTenant(agreement.source_tenant_id).tenant.metadata.agent_ids || [];
    const targetAgents = this.getTenant(agreement.target_tenant_id).tenant.metadata.agent_ids || [];
    if (!sourceAgents.includes(issuerAgentId) || !targetAgents.includes(recipientAgentId)) return { ok: false, error_code: 'federation_identity_boundary_denied', message: `${issuerAgentId} -> ${recipientAgentId}` };
    const artifactId = input.id || id('federated_artifact');
    const createdAt = now();
    const provenance = { sourceTenantId: agreement.source_tenant_id, targetTenantId: agreement.target_tenant_id, issuerAgentId: input.issuer_agent_id, recipientAgentId: input.recipient_agent_id, agreementId: agreement.id, createdAt, sourceRefs: input.source_refs || [], truthClass: input.truth_class || 'unclassified' };
    const digest = hash({ artifactId, type, scopeKey, payload, provenance });
    const signature = { algorithm: 'sha256-reference', signer_tenant_id: agreement.source_tenant_id, digest, verified: true };
    this.db.prepare('INSERT INTO federation_artifacts(id,agreement_id,artifact_type,source_tenant_id,target_tenant_id,issuer_agent_id,recipient_agent_id,scope_key,payload,digest,signature,provenance,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(artifactId, agreement.id, type, agreement.source_tenant_id, agreement.target_tenant_id, issuerAgentId, recipientAgentId, scopeKey, enc(payload), digest, enc(signature), enc(provenance), createdAt);
    this.store.audit({ actor: input.actor || input.issuer_agent_id, action: 'federation.artifact.exchanged', objectType: 'federation_artifact', objectId: artifactId, summary: `${type} / ${agreement.source_tenant_id} -> ${agreement.target_tenant_id}`, payload: { scope_key: scopeKey, fields: Object.keys(payload), digest, minimal_projection: true } });
    return { ok: true, artifact: this.getArtifact(artifactId).artifact };
  }

  getArtifact(artifactId) { const row = artifact(this.db.prepare('SELECT * FROM federation_artifacts WHERE id=?').get(artifactId)); return row ? { ok: true, artifact: row } : { ok: false, error_code: 'federation_artifact_not_found', message: artifactId }; }
  artifacts({ agreement_id = '', tenant_id = '' } = {}) { let rows = this.db.prepare('SELECT * FROM federation_artifacts ORDER BY created_at,id').all().map(artifact); if (agreement_id) rows = rows.filter(row => row.agreement_id === agreement_id); if (tenant_id) rows = rows.filter(row => row.source_tenant_id === tenant_id || row.target_tenant_id === tenant_id); return { ok: true, artifacts: rows }; }

  delegateBudget(input = {}) {
    assertNoPrivateMaterial(input);
    const agreementResult = this.getAgreement(required(input.agreement_id || input.agreementId, 'agreement_id'));
    if (!agreementResult.ok || agreementResult.agreement.status !== 'active') return { ok: false, error_code: 'federation_agreement_inactive', message: input.agreement_id };
    const grantId = required(input.id, 'delegated_budget.id');
    const existing = this.getBudget(grantId); if (existing.ok) return { ...existing, replayed: true };
    const amount = Number(input.amount); if (!Number.isFinite(amount) || amount <= 0) throw new Error('delegated budget amount must be positive');
    const parent = this.authority.account(required(input.parent_account_id || input.parentAccountId, 'parent_account_id')); if (!parent.ok) return parent;
    if (amount > parent.account.balances.remaining) return { ok: false, error_code: 'federation_parent_budget_exceeded', message: `${amount} > ${parent.account.balances.remaining}` };
    const reservation = this.authority.transact({ account_id: parent.account.id, entry_type: 'reservation', amount, reference_type: 'federated_budget', reference_id: grantId, idempotency_key: `federation:${grantId}:reservation`, evidence: [{ kind: 'federation_agreement', ref: agreementResult.agreement.id }], actor: input.actor || 'local_operator' });
    const createdAt = now();
    const unsigned = { id: grantId, agreement_id: agreementResult.agreement.id, parent_account_id: parent.account.id, parent_shell_id: parent.account.shell_id, delegate_tenant_id: required(input.delegate_tenant_id || input.delegateTenantId, 'delegate_tenant_id'), delegate_agent_id: required(input.delegate_agent_id || input.delegateAgentId, 'delegate_agent_id'), amount, currency: input.currency || parent.account.currency, allowed_action_types: input.allowed_action_types || [], allowed_scope_keys: input.allowed_scope_keys || [] };
    const signature = { algorithm: 'sha256-reference', signer_tenant_id: agreementResult.agreement.source_tenant_id, digest: hash(unsigned), verified: true };
    const history = [{ at: createdAt, action: 'granted', amount, parent_reservation_entry_id: reservation.entry.id }];
    this.db.prepare('INSERT INTO federation_budgets(id,agreement_id,parent_account_id,parent_shell_id,delegate_tenant_id,delegate_agent_id,amount,spent,currency,allowed_action_types,allowed_scope_keys,status,signature,history,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(grantId, unsigned.agreement_id, unsigned.parent_account_id, unsigned.parent_shell_id, unsigned.delegate_tenant_id, unsigned.delegate_agent_id, amount, 0, unsigned.currency, enc(unsigned.allowed_action_types), enc(unsigned.allowed_scope_keys), 'active', enc(signature), enc(history), createdAt, createdAt);
    return this.getBudget(grantId);
  }

  getBudget(grantId) { const row = budget(this.db.prepare('SELECT * FROM federation_budgets WHERE id=?').get(grantId)); return row ? { ok: true, budget: row } : { ok: false, error_code: 'federation_budget_not_found', message: grantId }; }
  budgets() { return { ok: true, budgets: this.db.prepare('SELECT * FROM federation_budgets ORDER BY created_at,id').all().map(budget) }; }

  executeDelegatedAction(input = {}) {
    assertNoPrivateMaterial(input);
    if (input.id) { const existing = this.getAction(input.id); if (existing.ok) return { ...existing, replayed: true, budget: this.getBudget(existing.action.delegated_budget_id).budget, task: existing.action.a2a_task_id ? this.a2a.getTask(existing.action.a2a_task_id).task : null }; }
    const grantResult = this.getBudget(required(input.delegated_budget_id || input.delegatedBudgetId, 'delegated_budget_id'));
    if (!grantResult.ok) return grantResult;
    const grant = grantResult.budget;
    const agreementResult = this.getAgreement(grant.agreement_id);
    if (grant.status !== 'active' || !agreementResult.ok || agreementResult.agreement.status !== 'active') return { ok: false, error_code: 'federation_delegation_inactive', message: grant.id };
    const actionType = required(input.action_type || input.actionType, 'action_type');
    const scopeKey = required(input.scope_key || input.scopeKey, 'scope_key');
    const amount = Number(input.amount || 0);
    if (!grant.allowed_action_types.includes(actionType)) return { ok: false, error_code: 'federation_action_denied', message: actionType };
    if (!grant.allowed_scope_keys.some(scope => scope === '*' || scopeKey === scope || scopeKey.startsWith(`${scope}|`))) return { ok: false, error_code: 'federation_scope_denied', message: scopeKey };
    if (amount > grant.remaining) return { ok: false, error_code: 'federation_delegated_budget_exceeded', message: `${amount} > ${grant.remaining}` };
    const authority = this.authority.evaluate({ shell_id: grant.parent_shell_id, action_type: input.parent_authority_action_type || 'capital.allocate', scope_key: input.parent_scope_key || 'portfolio:northstar-all', amount, risk_score: input.risk_score || 0, account_id: grant.parent_account_id, create_review: false });
    const approved = Boolean(input.approved_by || input.approvedBy);
    if (authority.violations.length || (!authority.execute_allowed && !approved)) return { ok: false, error_code: 'federation_parent_authority_denied', authority, project_blocker: false };
    const a2aResult = this.a2a.sendMessage({
      idempotencyKey: required(input.idempotency_key || input.idempotencyKey, 'idempotency_key'),
      clientAgentId: input.client_agent_id || 'agent-demo-atlas', targetAgentId: grant.delegate_agent_id,
      skillId: input.skill_id || actionType, requestedScopeKeys: [scopeKey],
      authorization: { principal: input.client_agent_id || 'agent-demo-atlas', authentication: 'federated_bearer_reference', permissions: ['a2a:delegate'], scopeKeys: [scopeKey] },
      costLimit: Number(input.cost_limit || 5), estimatedCost: Number(input.estimated_cost || 0.5), timeoutMs: Number(input.timeout_ms || 30000),
      message: { messageId: input.message_id || id('federation_message'), role: 'ROLE_USER', parts: [{ data: input.payload || {} }] },
      truthClass: input.truth_class || 'fixture_proof', source: input.source || {}, actor: input.actor || 'local_operator'
    });
    if (!a2aResult.ok) return a2aResult;
    let task = a2aResult.task;
    if (task.status.state === 'TASK_STATE_SUBMITTED') task = this.a2a.transition(task.id, { state: 'working', costUsed: 0.1, message: { text: 'Federated action accepted within delegated limits.' } }).task;
    if (task.status.state === 'TASK_STATE_WORKING') task = this.a2a.transition(task.id, { state: 'completed', costUsed: 0.4, artifacts: [{ name: 'Federated action result', parts: [{ data: { actionType, amount, status: 'acknowledged_reference' } }], metadata: { provenance: { agreementId: grant.agreement_id, delegatedBudgetId: grant.id, truthClass: input.truth_class || 'fixture_proof' } } }] }).task;
    const actionId = input.id || id('federation_action');
    const commitment = this.authority.transact({ account_id: grant.parent_account_id, entry_type: 'commitment', amount, reference_type: 'federated_action', reference_id: actionId, idempotency_key: `federation:${actionId}:commitment`, actor: input.actor || 'local_operator' });
    const actual = this.authority.transact({ account_id: grant.parent_account_id, entry_type: 'actual', amount, reference_type: 'federated_receipt', reference_id: actionId, idempotency_key: `federation:${actionId}:actual`, actor: input.actor || 'local_operator' });
    const timestamp = now();
    const receipt = { type: 'federated_reference_receipt', status: 'acknowledged', agreement_id: grant.agreement_id, delegated_budget_id: grant.id, parent_account_id: grant.parent_account_id, parent_authority_rule_id: authority.rule?.id || null, a2a_task_id: task.id, commitment_entry_id: commitment.entry.id, actual_entry_id: actual.entry.id, amount, currency: grant.currency, timestamp, signature: { algorithm: 'sha256-reference', digest: hash({ actionId, task: task.id, amount, timestamp }), verified: true } };
    const reconciliation = { status: 'balanced', delegated_spend: amount, parent_ledger_actual: amount, variance: 0, reconciled_at: timestamp };
    this.db.prepare('INSERT INTO federation_actions(id,agreement_id,delegated_budget_id,parent_authority_action_type,action_type,shell_id,delegate_agent_id,scope_key,amount,currency,a2a_task_id,status,receipt,reconciliation,external_writes,source,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(actionId, grant.agreement_id, grant.id, input.parent_authority_action_type || 'capital.allocate', actionType, grant.parent_shell_id, grant.delegate_agent_id, scopeKey, amount, grant.currency, task.id, 'acknowledged', enc(receipt), enc(reconciliation), 0, enc(input.source || {}), input.actor || 'local_operator', timestamp);
    const history = [...grant.history, { at: timestamp, action: 'spent_and_reconciled', action_id: actionId, amount, receipt_digest: receipt.signature.digest }];
    this.db.prepare('UPDATE federation_budgets SET spent=spent+?,history=?,updated_at=? WHERE id=?').run(amount, enc(history), timestamp, grant.id);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'federation.action.acknowledged_reference', objectType: 'federation_action', objectId: actionId, summary: `${actionType} / ${amount} ${grant.currency}`, payload: { agreement_id: grant.agreement_id, delegated_budget_id: grant.id, parent_authority: authority.disposition, a2a_task_id: task.id, reconciliation, external_writes: 0 } });
    return { ok: true, action: this.getAction(actionId).action, task, budget: this.getBudget(grant.id).budget, parent_account: actual.account, authority };
  }

  getAction(actionId) { const row = action(this.db.prepare('SELECT * FROM federation_actions WHERE id=?').get(actionId)); return row ? { ok: true, action: row } : { ok: false, error_code: 'federation_action_not_found', message: actionId }; }
  actions() { return { ok: true, actions: this.db.prepare('SELECT * FROM federation_actions ORDER BY created_at,id').all().map(action) }; }

  seedDemo({ actor = 'demo-seed' } = {}) {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof' };
    const tenants = [
      ['tenant-demo-retailer', 'Northstar Outfitters', 'retailer', ['agent-demo-atlas']],
      ['tenant-demo-distributor', 'Cascadia Distribution', 'distributor', ['agent-demo-trail']],
      ['tenant-demo-supplier', 'Apex Electronics', 'supplier', ['agent-demo-pulse']],
      ['tenant-demo-brand', 'Summit Track', 'brand', ['agent-demo-summit']]
    ].map(([tenantId, name, tenant_type, agent_ids]) => this.saveTenant({ id: tenantId, name, tenant_type, metadata: { ...source, agent_ids } }).tenant);
    const agreementInputs = [
      { id: 'federation-agreement-retailer-distributor', source_tenant_id: tenants[0].id, target_tenant_id: tenants[1].id, allowed_artifact_types: ['purchase_request', 'allocation_receipt'], allowed_scope_keys: ['product_line:northstar-outdoor-tech'], field_allowlist: ['item_ids', 'quantity', 'need_by', 'max_amount', 'currency', 'status', 'receipt_ref'], permissions: ['artifact:exchange', 'budget:delegate', 'action:delegate'] },
      { id: 'federation-agreement-distributor-supplier', source_tenant_id: tenants[1].id, target_tenant_id: tenants[2].id, allowed_artifact_types: ['rfq', 'supplier_bid'], allowed_scope_keys: ['product_line:northstar-outdoor-tech'], field_allowlist: ['item_ids', 'annual_units', 'service_target', 'unit_cost', 'capacity_units', 'risk_score'], permissions: ['artifact:exchange'] },
      { id: 'federation-agreement-brand-retailer', source_tenant_id: tenants[3].id, target_tenant_id: tenants[0].id, allowed_artifact_types: ['brand_guardrail', 'award_notice'], allowed_scope_keys: ['brand:northstar-summit-track'], field_allowlist: ['brand_id', 'claim_policy', 'channel_policy', 'award_supplier_id', 'status'], permissions: ['artifact:exchange'] },
      { id: 'federation-agreement-distributor-retailer', source_tenant_id: tenants[1].id, target_tenant_id: tenants[0].id, allowed_artifact_types: ['allocation_receipt'], allowed_scope_keys: ['product_line:northstar-outdoor-tech'], field_allowlist: ['item_ids', 'quantity', 'currency', 'status', 'receipt_ref'], permissions: ['artifact:exchange'] }
    ];
    const resource_boundaries = Object.fromEntries(['identity', 'memory', 'signals', 'budgets', 'proposals', 'actions', 'outcomes'].map(resource => [resource, { mode: resource === 'memory' ? 'deny' : 'minimal_projection', projected_fields: resource === 'identity' ? ['agent_id', 'tenant_id'] : [] }]));
    const agreements = agreementInputs.map(input => this.saveAgreement({ ...input, resource_boundaries, source, actor }).agreement);
    const artifacts = [
      this.exchangeArtifact({ id: 'federated-artifact-brand-guardrail', agreement_id: agreements[2].id, artifact_type: 'brand_guardrail', issuer_agent_id: 'agent-demo-summit', recipient_agent_id: 'agent-demo-atlas', scope_key: 'brand:northstar-summit-track', payload: { brand_id: 'summit-track', claim_policy: 'evidence_required', channel_policy: 'premium_positioning' }, source_refs: ['market-thesis-demo-cascadia-v1'], truth_class: 'fixture_proof', actor }).artifact,
      this.exchangeArtifact({ id: 'federated-artifact-purchase-request', agreement_id: agreements[0].id, artifact_type: 'purchase_request', issuer_agent_id: 'agent-demo-atlas', recipient_agent_id: 'agent-demo-trail', scope_key: 'product_line:northstar-outdoor-tech', payload: { item_ids: ['NST-GPS-100'], quantity: 180, need_by: '2026-08-15', max_amount: 12000, currency: 'USD' }, source_refs: ['proposal-pack-demo-inventory-west-v1'], truth_class: 'fixture_proof', actor }).artifact,
      this.exchangeArtifact({ id: 'federated-artifact-rfq', agreement_id: agreements[1].id, artifact_type: 'rfq', issuer_agent_id: 'agent-demo-trail', recipient_agent_id: 'agent-demo-pulse', scope_key: 'product_line:northstar-outdoor-tech', payload: { item_ids: ['NST-GPS-100'], annual_units: 1200, service_target: 0.95 }, source_refs: ['sourcing-demo-navigation-v1'], truth_class: 'fixture_proof', actor }).artifact
    ];
    const delegatedBudget = this.delegateBudget({ id: 'federated-budget-retailer-distributor-q3', agreement_id: agreements[0].id, parent_account_id: 'budget-demo-atlas-inventory_otb', delegate_tenant_id: tenants[1].id, delegate_agent_id: 'agent-demo-trail', amount: 20000, currency: 'USD', allowed_action_types: ['purchase.propose'], allowed_scope_keys: ['product_line:northstar-outdoor-tech'], source, actor }).budget;
    const action = this.executeDelegatedAction({ id: 'federated-action-distributor-purchase-v1', delegated_budget_id: delegatedBudget.id, parent_authority_action_type: 'capital.allocate', parent_scope_key: 'portfolio:northstar-all', action_type: 'purchase.propose', skill_id: 'purchase.propose', client_agent_id: 'agent-demo-atlas', scope_key: 'product_line:northstar-outdoor-tech', amount: 8000, approved_by: 'fixture-operator', idempotency_key: 'demo:federation:purchase:v1', payload: { item_ids: ['NST-GPS-100'], quantity: 120, supplier_shortlist: ['supplier-boreal'] }, truth_class: 'fixture_proof', source, actor }).action;
    const postActionArtifact = this.exchangeArtifact({ id: 'federated-artifact-allocation-receipt', agreement_id: agreements[3].id, artifact_type: 'allocation_receipt', issuer_agent_id: 'agent-demo-trail', recipient_agent_id: 'agent-demo-atlas', scope_key: 'product_line:northstar-outdoor-tech', payload: { status: 'acknowledged', receipt_ref: action.receipt.signature.digest, item_ids: ['NST-GPS-100'], quantity: 120, currency: 'USD' }, source_refs: [action.id], truth_class: 'fixture_proof', actor }).artifact;
    artifacts.push(postActionArtifact);
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, tenants, agreements, artifacts, delegated_budget: this.getBudget(delegatedBudget.id).budget, action: this.getAction(action.id).action, external_writes: 0, tenant_boundary_classes: this.contract().tenant_boundaries };
  }
}

export function createFederationDomain(store, authorityCapital, a2aDelegation) {
  return new FederationDomain(store, authorityCapital, a2aDelegation);
}
