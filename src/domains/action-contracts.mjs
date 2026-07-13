import { randomUUID } from 'node:crypto';

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};
const TERMINAL = new Set(['simulated', 'acknowledged', 'denied', 'partial', 'timed_out', 'rolled_back']);

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function assertNoSecrets(value, path = 'input') {
  const forbidden = /^(?:secret|password|token|token_value|api_key|private_key|raw_secret)$/i;
  if (Array.isArray(value)) return value.forEach((entry, index) => assertNoSecrets(entry, `${path}[${index}]`));
  if (!value || typeof value !== 'object') return;
  for (const [key, entry] of Object.entries(value)) {
    if (forbidden.test(key)) throw new Error(`${path}.${key} may not contain secret material; use credential_ref`);
    assertNoSecrets(entry, `${path}.${key}`);
  }
}

function decodeContract(row) {
  if (!row) return null;
  return {
    ...row,
    input_schema: decode(row.input_schema, {}), output_schema: decode(row.output_schema, {}),
    permissions: decode(row.permissions, {}), risk: decode(row.risk, {}),
    idempotency: decode(row.idempotency, {}), preconditions: decode(row.preconditions, []),
    rollback: decode(row.rollback, {}), source: decode(row.source, {}),
    dry_run_supported: Boolean(row.dry_run_supported), reversible: Boolean(row.reversible)
  };
}

function decodeRun(row) {
  if (!row) return null;
  return {
    ...row,
    input: decode(row.input, {}), permission_context: decode(row.permission_context, {}),
    precondition_results: decode(row.precondition_results, []), result: decode(row.result, {}),
    source: decode(row.source, {}), external_writes: Number(row.external_writes || 0)
  };
}

function decodeReceipt(row) {
  if (!row) return null;
  return { ...row, amount: decode(row.amount, {}), quantity: decode(row.quantity, {}), detail: decode(row.detail, {}) };
}

export class ActionContractDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS action_contracts (
        id TEXT NOT NULL, version INTEGER NOT NULL, action_type TEXT NOT NULL, provider_family TEXT NOT NULL,
        input_schema TEXT NOT NULL, output_schema TEXT NOT NULL, permissions TEXT NOT NULL, risk TEXT NOT NULL,
        idempotency TEXT NOT NULL, timeout_ms INTEGER NOT NULL, preconditions TEXT NOT NULL, dry_run_supported INTEGER NOT NULL,
        reversible INTEGER NOT NULL, rollback TEXT NOT NULL, status TEXT NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL,
        created_at TEXT NOT NULL, PRIMARY KEY(id, version)
      );
      CREATE INDEX IF NOT EXISTS idx_action_contracts_type ON action_contracts(action_type, status, version DESC);
      CREATE TABLE IF NOT EXISTS action_runs (
        id TEXT PRIMARY KEY, contract_id TEXT NOT NULL, contract_version INTEGER NOT NULL, shell_id TEXT NOT NULL,
        scope_key TEXT NOT NULL, mode TEXT NOT NULL, idempotency_key TEXT NOT NULL, credential_ref TEXT,
        input TEXT NOT NULL, permission_context TEXT NOT NULL, precondition_results TEXT NOT NULL,
        status TEXT NOT NULL, attempt INTEGER NOT NULL, retry_of_run_id TEXT, result TEXT NOT NULL, external_writes INTEGER NOT NULL,
        source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(contract_id, contract_version, idempotency_key)
      );
      CREATE INDEX IF NOT EXISTS idx_action_runs_shell ON action_runs(shell_id, status, created_at DESC);
      CREATE TABLE IF NOT EXISTS action_receipts (
        id TEXT PRIMARY KEY, run_id TEXT NOT NULL REFERENCES action_runs(id), receipt_type TEXT NOT NULL,
        provider_identity TEXT, provider_reference TEXT, provider_timestamp TEXT, status TEXT NOT NULL,
        amount TEXT NOT NULL, quantity TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_action_receipts_run ON action_receipts(run_id, created_at);
    `);
  }

  sdkContract() {
    return {
      ok: true,
      contract: 'hapa.action-contract-sdk.v1',
      execution_modes: ['dry_run', 'reference_execute'],
      reference_scenarios: ['success', 'denial', 'partial', 'timeout', 'retryable'],
      required_semantics: ['versioned_input_output', 'permission', 'risk', 'idempotency', 'timeout', 'precondition', 'credential_reference', 'receipt', 'reconciliation', 'rollback'],
      secret_policy: 'references_only', external_writes_in_reference_sandbox: 0
    };
  }

  saveContract(input = {}) {
    assertNoSecrets(input);
    const id = required(input.id, 'contract.id');
    const version = Math.max(1, Number(input.version || 1));
    const existing = decodeContract(this.db.prepare('SELECT * FROM action_contracts WHERE id = ? AND version = ?').get(id, version));
    if (existing) return { ok: true, created: false, replayed: true, contract: existing };
    const timeoutMs = Number(input.timeout_ms ?? input.timeoutMs ?? 30000);
    if (!Number.isFinite(timeoutMs) || timeoutMs < 1) throw new Error('timeout_ms must be positive');
    const contract = {
      id, version, action_type: required(input.action_type || input.actionType, 'action_type'),
      provider_family: required(input.provider_family || input.providerFamily || 'reference', 'provider_family'),
      input_schema: input.input_schema || input.inputSchema || { type: 'object' },
      output_schema: input.output_schema || input.outputSchema || { type: 'object' },
      permissions: input.permissions || { required_scopes: ['catalog:write'] },
      risk: input.risk || { level: 'medium', human_gate_is_project_blocker: false },
      idempotency: input.idempotency || { required: true, scope: 'contract_version' },
      timeout_ms: timeoutMs, preconditions: input.preconditions || [],
      dry_run_supported: input.dry_run_supported === false ? 0 : 1,
      reversible: input.reversible ? 1 : 0,
      rollback: input.rollback || {}, status: input.status || 'active', source: input.source || {},
      actor: input.actor || 'local_operator', created_at: nowIso()
    };
    this.db.prepare(`INSERT INTO action_contracts (id, version, action_type, provider_family, input_schema, output_schema, permissions, risk, idempotency, timeout_ms, preconditions, dry_run_supported, reversible, rollback, status, source, actor, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(contract.id, contract.version, contract.action_type, contract.provider_family, encode(contract.input_schema), encode(contract.output_schema), encode(contract.permissions), encode(contract.risk), encode(contract.idempotency), contract.timeout_ms, encode(contract.preconditions), contract.dry_run_supported, contract.reversible, encode(contract.rollback), contract.status, encode(contract.source), contract.actor, contract.created_at);
    this.store.audit({ actor: contract.actor, action: 'action_contract.saved', objectType: 'action_contract', objectId: `${id}@${version}`, summary: `${contract.action_type} / ${contract.provider_family}`, payload: { permissions: contract.permissions, risk: contract.risk, reversible: Boolean(contract.reversible) } });
    return { ok: true, created: true, replayed: false, contract: this.getContract(id, version).contract };
  }

  contracts({ action_type = '', actionType = '', provider_family = '', providerFamily = '', status = '', limit = 500 } = {}) {
    const filters = []; const values = [];
    const action = action_type || actionType; const provider = provider_family || providerFamily;
    if (action) { filters.push('action_type = ?'); values.push(action); }
    if (provider) { filters.push('provider_family = ?'); values.push(provider); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, contracts: this.db.prepare(`SELECT * FROM action_contracts${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY id, version DESC LIMIT ?`).all(...values).map(decodeContract) };
  }

  getContract(id, version = 0) {
    const row = version
      ? this.db.prepare('SELECT * FROM action_contracts WHERE id = ? AND version = ?').get(id, Number(version))
      : this.db.prepare('SELECT * FROM action_contracts WHERE id = ? ORDER BY version DESC LIMIT 1').get(id);
    const contract = decodeContract(row);
    return contract ? { ok: true, contract } : { ok: false, error_code: 'action_contract_not_found', message: id };
  }

  execute(input = {}) {
    assertNoSecrets(input);
    const contractId = required(input.contract_id || input.contractId, 'contract_id');
    const contractResult = this.getContract(contractId, Number(input.contract_version || input.contractVersion || 0));
    if (!contractResult.ok) return contractResult;
    const contract = contractResult.contract;
    const key = required(input.idempotency_key || input.idempotencyKey, 'idempotency_key');
    const duplicate = decodeRun(this.db.prepare('SELECT * FROM action_runs WHERE contract_id = ? AND contract_version = ? AND idempotency_key = ?').get(contract.id, contract.version, key));
    if (duplicate) return { ok: true, created: false, duplicate: true, run: duplicate, receipts: this.receipts({ run_id: duplicate.id }).receipts };
    const mode = input.mode || 'dry_run';
    if (!['dry_run', 'reference_execute'].includes(mode)) throw new Error(`unsupported action mode: ${mode}`);
    if (mode === 'dry_run' && !contract.dry_run_supported) throw new Error('contract does not support dry_run');
    const credentialRef = input.credential_ref || input.credentialRef || null;
    if (credentialRef && !/^(?:hapa-keys|provider-config|credential):/i.test(credentialRef)) throw new Error('credential_ref must point to Hapa Keys or provider configuration');
    const payload = input.input || {};
    validateRequiredFields(contract.input_schema, payload);
    const permissionContext = input.permission_context || input.permissionContext || {};
    const granted = new Set(permissionContext.scopes || []);
    const missingPermissions = (contract.permissions.required_scopes || []).filter(scope => !granted.has('*') && !granted.has(scope));
    const preconditionResults = contract.preconditions.map(precondition => evaluatePrecondition(precondition, payload));
    const failedPreconditions = preconditionResults.filter(result => !result.passed);
    const scenario = input.reference_scenario || input.referenceScenario || 'success';
    const status = missingPermissions.length || failedPreconditions.length || scenario === 'denial'
      ? 'denied'
      : mode === 'dry_run' ? 'simulated'
        : ({ success: 'acknowledged', partial: 'partial', timeout: 'timed_out', retryable: 'retryable' }[scenario] || 'acknowledged');
    const retryOf = input.retry_of_run_id || input.retryOfRunId || null;
    const prior = retryOf ? decodeRun(this.db.prepare('SELECT * FROM action_runs WHERE id = ?').get(retryOf)) : null;
    if (retryOf && !prior) throw new Error('retry_of_run_id was not found');
    const createdAt = nowIso();
    const run = {
      id: input.id || makeId('action_run'), contract_id: contract.id, contract_version: contract.version,
      shell_id: required(input.shell_id || input.shellId, 'shell_id'), scope_key: required(input.scope_key || input.scopeKey, 'scope_key'),
      mode, idempotency_key: key, credential_ref: credentialRef, input: payload, permission_context: permissionContext,
      precondition_results: preconditionResults, status, attempt: prior ? prior.attempt + 1 : 1, retry_of_run_id: retryOf,
      result: { scenario, missing_permissions: missingPermissions, failed_preconditions: failedPreconditions, terminal: TERMINAL.has(status), provider_neutral: true },
      external_writes: 0, source: input.source || {}, actor: input.actor || 'local_operator', created_at: createdAt, updated_at: createdAt
    };
    this.db.prepare(`INSERT INTO action_runs (id, contract_id, contract_version, shell_id, scope_key, mode, idempotency_key, credential_ref, input, permission_context, precondition_results, status, attempt, retry_of_run_id, result, external_writes, source, actor, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(run.id, run.contract_id, run.contract_version, run.shell_id, run.scope_key, run.mode, run.idempotency_key, run.credential_ref, encode(run.input), encode(run.permission_context), encode(run.precondition_results), run.status, run.attempt, run.retry_of_run_id, encode(run.result), 0, encode(run.source), run.actor, run.created_at, run.updated_at);
    const receipt = this.addReceipt(run.id, {
      receipt_type: mode === 'dry_run' ? 'simulation' : 'reference_execution', status,
      provider_identity: input.provider_identity || input.providerIdentity || contract.provider_family,
      provider_reference: input.provider_reference || input.providerReference || `reference:${run.id}`,
      provider_timestamp: input.provider_timestamp || input.providerTimestamp || createdAt,
      amount: input.amount || {}, quantity: input.quantity || {},
      detail: { zero_write_reference_sandbox: true, scenario, missing_permissions: missingPermissions, failed_preconditions: failedPreconditions }
    });
    this.store.audit({ actor: run.actor, action: 'action_contract.executed_reference', objectType: 'action_run', objectId: run.id, summary: `${contract.action_type} / ${status} / zero writes`, payload: { contract: `${contract.id}@${contract.version}`, shell_id: run.shell_id, scope_key: run.scope_key, status, external_writes: 0, credential_ref: credentialRef ? '[reference]' : null } });
    return { ok: true, created: true, duplicate: false, run: this.getRun(run.id).run, receipts: [receipt] };
  }

  reconcile(runId, input = {}) {
    assertNoSecrets(input);
    const current = this.getRun(runId);
    if (!current.ok) return current;
    const status = required(input.status, 'status');
    const updatedAt = nowIso();
    const result = { ...current.run.result, reconciled: true, reconciliation_status: status };
    this.db.prepare('UPDATE action_runs SET status = ?, result = ?, updated_at = ? WHERE id = ?').run(status, encode(result), updatedAt, runId);
    const receipt = this.addReceipt(runId, { receipt_type: 'reconciliation', status, provider_identity: input.provider_identity, provider_reference: input.provider_reference, provider_timestamp: input.provider_timestamp || updatedAt, amount: input.amount || {}, quantity: input.quantity || {}, detail: input.detail || {} });
    return { ok: true, run: this.getRun(runId).run, receipt };
  }

  rollback(runId, input = {}) {
    const current = this.getRun(runId);
    if (!current.ok) return current;
    const contract = this.getContract(current.run.contract_id, current.run.contract_version).contract;
    if (!contract.reversible) return { ok: false, error_code: 'action_not_reversible', message: runId, rollback: contract.rollback };
    if (!['acknowledged', 'partial'].includes(current.run.status)) return { ok: false, error_code: 'action_not_rollback_eligible', message: current.run.status };
    const updatedAt = nowIso();
    const result = { ...current.run.result, rolled_back: true, rollback_reason: input.reason || 'operator requested', rollback_instructions: contract.rollback };
    this.db.prepare('UPDATE action_runs SET status = ?, result = ?, updated_at = ? WHERE id = ?').run('rolled_back', encode(result), updatedAt, runId);
    const receipt = this.addReceipt(runId, { receipt_type: 'rollback', status: 'rolled_back', provider_identity: input.provider_identity || contract.provider_family, provider_reference: input.provider_reference || `reference:rollback:${runId}`, provider_timestamp: updatedAt, detail: { zero_write_reference_sandbox: true, instructions: contract.rollback, reason: input.reason || '' } });
    this.store.audit({ actor: input.actor || 'local_operator', action: 'action_contract.rolled_back_reference', objectType: 'action_run', objectId: runId, summary: 'Reference sandbox rollback / zero writes', payload: { rollback: contract.rollback, external_writes: 0 } });
    return { ok: true, run: this.getRun(runId).run, receipt };
  }

  addReceipt(runId, input = {}) {
    const receipt = { id: input.id || makeId('action_receipt'), run_id: runId, receipt_type: input.receipt_type || 'execution', provider_identity: input.provider_identity || null, provider_reference: input.provider_reference || null, provider_timestamp: input.provider_timestamp || nowIso(), status: required(input.status, 'receipt.status'), amount: input.amount || {}, quantity: input.quantity || {}, detail: input.detail || {}, created_at: nowIso() };
    this.db.prepare('INSERT INTO action_receipts (id, run_id, receipt_type, provider_identity, provider_reference, provider_timestamp, status, amount, quantity, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(receipt.id, runId, receipt.receipt_type, receipt.provider_identity, receipt.provider_reference, receipt.provider_timestamp, receipt.status, encode(receipt.amount), encode(receipt.quantity), encode(receipt.detail), receipt.created_at);
    return receipt;
  }

  runs({ shell_id = '', shellId = '', contract_id = '', contractId = '', status = '', limit = 500 } = {}) {
    const filters = []; const values = []; const shell = shell_id || shellId; const contract = contract_id || contractId;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (contract) { filters.push('contract_id = ?'); values.push(contract); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, runs: this.db.prepare(`SELECT * FROM action_runs${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`).all(...values).map(decodeRun) };
  }

  getRun(id) {
    const run = decodeRun(this.db.prepare('SELECT * FROM action_runs WHERE id = ?').get(id));
    return run ? { ok: true, run, receipts: this.receipts({ run_id: id }).receipts } : { ok: false, error_code: 'action_run_not_found', message: id };
  }

  receipts({ run_id = '', runId = '', limit = 500 } = {}) {
    const id = run_id || runId;
    return { ok: true, receipts: id
      ? this.db.prepare('SELECT * FROM action_receipts WHERE run_id = ? ORDER BY created_at LIMIT ?').all(id, Number(limit)).map(decodeReceipt)
      : this.db.prepare('SELECT * FROM action_receipts ORDER BY created_at DESC LIMIT ?').all(Number(limit)).map(decodeReceipt) };
  }
}

function validateRequiredFields(schema, input) {
  for (const field of schema?.required || []) if (input[field] === undefined || input[field] === null) throw new Error(`action input.${field} is required by contract`);
}

function evaluatePrecondition(precondition, input) {
  const actual = String(precondition.path || '').split('.').filter(Boolean).reduce((value, key) => value?.[key], input);
  const operator = precondition.operator || 'equals';
  const expected = precondition.expected;
  const passed = operator === 'exists' ? actual !== undefined && actual !== null
    : operator === 'gte' ? Number(actual) >= Number(expected)
      : operator === 'lte' ? Number(actual) <= Number(expected)
        : actual === expected;
  return { key: precondition.key || precondition.path, path: precondition.path, operator, expected, actual, passed };
}

export function createActionContractDomain(store) {
  return new ActionContractDomain(store);
}
