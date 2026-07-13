import { randomUUID } from 'node:crypto';

const AUTHORITY_MODES = Object.freeze(['observe', 'recommend', 'draft', 'approval_required', 'execute_bounded']);
const BUDGET_TYPES = Object.freeze(['inventory_otb', 'media', 'promotion', 'markdown', 'content', 'logistics', 'experiment']);
const ENTRY_TYPES = Object.freeze(['allocation', 'reservation', 'commitment', 'actual', 'release', 'adjustment']);

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function amount(value, field = 'amount') {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${field} must be a non-negative number`);
  return number;
}

function decodeRule(row) {
  if (!row) return null;
  return { ...row, scope_keys: decode(row.scope_keys, []), thresholds: decode(row.thresholds, {}), source: decode(row.source, {}) };
}

function decodeAccount(row) {
  if (!row) return null;
  return { ...row, metadata: decode(row.metadata, {}), allocated_amount: Number(row.allocated_amount || 0) };
}

function decodeEntry(row) {
  if (!row) return null;
  return { ...row, amount: Number(row.amount || 0), metadata: decode(row.metadata, {}), evidence: decode(row.evidence, []) };
}

export class AuthorityCapitalDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_authority_rules (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        action_type TEXT NOT NULL,
        mode TEXT NOT NULL,
        scope_keys TEXT NOT NULL DEFAULT '[]',
        thresholds TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'active',
        source TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(shell_id, action_type)
      );
      CREATE INDEX IF NOT EXISTS idx_agent_authority_rules_shell ON agent_authority_rules(shell_id, status, action_type);

      CREATE TABLE IF NOT EXISTS agent_budget_accounts (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        budget_type TEXT NOT NULL,
        currency TEXT NOT NULL,
        period_start TEXT NOT NULL,
        period_end TEXT NOT NULL,
        allocated_amount REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(shell_id, budget_type, currency, period_start, period_end)
      );
      CREATE INDEX IF NOT EXISTS idx_agent_budget_accounts_shell ON agent_budget_accounts(shell_id, status, budget_type);

      CREATE TABLE IF NOT EXISTS agent_budget_entries (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL REFERENCES agent_budget_accounts(id),
        entry_type TEXT NOT NULL,
        amount REAL NOT NULL,
        reference_type TEXT NOT NULL DEFAULT '',
        reference_id TEXT NOT NULL DEFAULT '',
        idempotency_key TEXT UNIQUE,
        metadata TEXT NOT NULL DEFAULT '{}',
        evidence TEXT NOT NULL DEFAULT '[]',
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_agent_budget_entries_account ON agent_budget_entries(account_id, created_at);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.agent-authority-capital.v1',
      authority_modes: [...AUTHORITY_MODES],
      budget_types: [...BUDGET_TYPES],
      entry_types: [...ENTRY_TYPES],
      violation_route: 'decision_review_queue',
      project_blocker: false,
      invariants: ['default-deny', 'scope-bound', 'threshold-bound', 'no-negative-budget', 'no-overspend', 'idempotent-ledger', 'actor-and-evidence-bound']
    };
  }

  saveRule(input = {}) {
    const id = String(input.id || '').trim() || makeId('authority');
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const actionType = required(input.action_type || input.actionType, 'action_type');
    const mode = required(input.mode, 'mode');
    if (!AUTHORITY_MODES.includes(mode)) throw new Error(`unsupported authority mode: ${mode}`);
    const scopeKeys = [...new Set((input.scope_keys || input.scopeKeys || []).map(value => String(value).trim()).filter(Boolean))];
    if (!scopeKeys.length) throw new Error('authority rule requires at least one explicit scope key');
    const thresholds = input.thresholds || {};
    for (const key of ['max_amount', 'max_units', 'max_risk_score']) {
      if (thresholds[key] != null) amount(thresholds[key], key);
    }
    if (thresholds.min_margin != null && (!Number.isFinite(Number(thresholds.min_margin)) || Number(thresholds.min_margin) < 0 || Number(thresholds.min_margin) > 1)) {
      throw new Error('min_margin must be between 0 and 1');
    }
    const existing = this.db.prepare('SELECT created_at FROM agent_authority_rules WHERE id = ? OR (shell_id = ? AND action_type = ?)').get(id, shellId, actionType);
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO agent_authority_rules (id, shell_id, action_type, mode, scope_keys, thresholds, status, source, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(shell_id, action_type) DO UPDATE SET
        mode = excluded.mode, scope_keys = excluded.scope_keys, thresholds = excluded.thresholds,
        status = excluded.status, source = excluded.source, updated_at = excluded.updated_at
    `).run(id, shellId, actionType, mode, encode(scopeKeys), encode(thresholds), input.status || 'active', encode(input.source || {}), existing?.created_at || timestamp, timestamp);
    const rule = decodeRule(this.db.prepare('SELECT * FROM agent_authority_rules WHERE shell_id = ? AND action_type = ?').get(shellId, actionType));
    this.store.audit({ actor: input.actor || 'local_operator', action: existing ? 'agent_authority.updated' : 'agent_authority.created', objectType: 'agent_authority_rule', objectId: rule.id, summary: `${shellId} / ${actionType} / ${mode}`, payload: { scope_keys: scopeKeys, thresholds } });
    return { ok: true, rule };
  }

  rules({ shell_id = '', shellId = '', action_type = '', actionType = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const action = action_type || actionType;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (action) { filters.push('action_type = ?'); values.push(action); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, rules: this.db.prepare(`SELECT * FROM agent_authority_rules${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY shell_id, action_type LIMIT ?`).all(...values).map(decodeRule) };
  }

  saveAccount(input = {}) {
    const id = String(input.id || '').trim() || makeId('budget');
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const budgetType = required(input.budget_type || input.budgetType, 'budget_type');
    if (!BUDGET_TYPES.includes(budgetType)) throw new Error(`unsupported budget type: ${budgetType}`);
    const currency = required(input.currency || 'USD', 'currency').toUpperCase();
    const periodStart = required(input.period_start || input.periodStart, 'period_start');
    const periodEnd = required(input.period_end || input.periodEnd, 'period_end');
    if (new Date(periodEnd).getTime() <= new Date(periodStart).getTime()) throw new Error('period_end must be later than period_start');
    const allocatedAmount = amount(input.allocated_amount ?? input.allocatedAmount ?? 0, 'allocated_amount');
    const existing = this.db.prepare('SELECT created_at FROM agent_budget_accounts WHERE id = ? OR (shell_id = ? AND budget_type = ? AND currency = ? AND period_start = ? AND period_end = ?)').get(id, shellId, budgetType, currency, periodStart, periodEnd);
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO agent_budget_accounts (id, shell_id, budget_type, currency, period_start, period_end, allocated_amount, status, metadata, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(shell_id, budget_type, currency, period_start, period_end) DO UPDATE SET
        allocated_amount = excluded.allocated_amount, status = excluded.status, metadata = excluded.metadata, updated_at = excluded.updated_at
    `).run(id, shellId, budgetType, currency, periodStart, periodEnd, allocatedAmount, input.status || 'active', encode(input.metadata || {}), existing?.created_at || timestamp, timestamp);
    const account = decodeAccount(this.db.prepare('SELECT * FROM agent_budget_accounts WHERE shell_id = ? AND budget_type = ? AND currency = ? AND period_start = ? AND period_end = ?').get(shellId, budgetType, currency, periodStart, periodEnd));
    this.store.audit({ actor: input.actor || 'local_operator', action: existing ? 'agent_budget.updated' : 'agent_budget.created', objectType: 'agent_budget_account', objectId: account.id, summary: `${shellId} / ${budgetType} / ${currency} ${allocatedAmount}`, payload: { period_start: periodStart, period_end: periodEnd } });
    return { ok: true, account: this.account(account.id).account };
  }

  accounts({ shell_id = '', shellId = '', budget_type = '', budgetType = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const type = budget_type || budgetType;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (type) { filters.push('budget_type = ?'); values.push(type); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    const rows = this.db.prepare(`SELECT * FROM agent_budget_accounts${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY shell_id, budget_type LIMIT ?`).all(...values).map(decodeAccount);
    return { ok: true, accounts: rows.map(row => this.account(row.id).account) };
  }

  account(id) {
    const base = decodeAccount(this.db.prepare('SELECT * FROM agent_budget_accounts WHERE id = ?').get(id));
    if (!base) return { ok: false, error_code: 'agent_budget_not_found', message: id };
    const entries = this.db.prepare('SELECT * FROM agent_budget_entries WHERE account_id = ? ORDER BY created_at, id').all(id).map(decodeEntry);
    const sum = type => entries.filter(entry => entry.entry_type === type).reduce((total, entry) => total + entry.amount, 0);
    const fromReserved = entries.filter(entry => entry.entry_type === 'commitment').reduce((total, entry) => total + Number(entry.metadata?.from_reserved || 0), 0);
    const allocated = base.allocated_amount + sum('allocation') + sum('adjustment');
    const reserved = Math.max(0, sum('reservation') - sum('release') - fromReserved);
    const committed = Math.max(0, sum('commitment') - sum('actual'));
    const actual = sum('actual');
    const released = sum('release');
    const remaining = allocated - reserved - committed - actual;
    return { ok: true, account: { ...base, balances: { allocated, reserved, committed, actual, released, remaining }, entries } };
  }

  transact(input = {}) {
    const accountId = required(input.account_id || input.accountId, 'account_id');
    const entryType = required(input.entry_type || input.entryType, 'entry_type');
    if (!ENTRY_TYPES.includes(entryType)) throw new Error(`unsupported budget entry type: ${entryType}`);
    const value = amount(input.amount, 'amount');
    const idempotencyKey = String(input.idempotency_key || input.idempotencyKey || '').trim() || null;
    if (idempotencyKey) {
      const replay = decodeEntry(this.db.prepare('SELECT * FROM agent_budget_entries WHERE idempotency_key = ?').get(idempotencyKey));
      if (replay) return { ok: true, created: false, replayed: true, entry: replay, account: this.account(replay.account_id).account };
    }
    const before = this.account(accountId);
    if (!before.ok) return before;
    if (before.account.status !== 'active') throw new Error('budget account is not active');
    const balances = before.account.balances;
    const metadata = { ...(input.metadata || {}) };
    if (entryType === 'reservation' && value > balances.remaining) throw new Error('reservation exceeds remaining budget');
    if (entryType === 'commitment') {
      const fromReserved = Math.min(value, balances.reserved);
      const direct = value - fromReserved;
      if (direct > balances.remaining) throw new Error('commitment exceeds remaining budget');
      metadata.from_reserved = fromReserved;
    }
    if (entryType === 'actual' && value > balances.committed) throw new Error('actual exceeds committed budget');
    if (entryType === 'release' && value > balances.reserved) throw new Error('release exceeds reserved budget');
    const entry = {
      id: String(input.id || '').trim() || makeId('budget_entry'),
      account_id: accountId,
      entry_type: entryType,
      amount: value,
      reference_type: input.reference_type || input.referenceType || '',
      reference_id: input.reference_id || input.referenceId || '',
      idempotency_key: idempotencyKey,
      metadata,
      evidence: input.evidence || [],
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.db.prepare(`
      INSERT INTO agent_budget_entries (id, account_id, entry_type, amount, reference_type, reference_id, idempotency_key, metadata, evidence, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(entry.id, entry.account_id, entry.entry_type, entry.amount, entry.reference_type, entry.reference_id, entry.idempotency_key, encode(entry.metadata), encode(entry.evidence), entry.actor, entry.created_at);
    this.store.audit({ actor: entry.actor, action: `agent_budget.${entryType}`, objectType: 'agent_budget_account', objectId: accountId, summary: `${entryType} ${before.account.currency} ${value}`, payload: { reference_type: entry.reference_type, reference_id: entry.reference_id, idempotency_key: idempotencyKey } });
    return { ok: true, created: true, replayed: false, entry: decodeEntry(this.db.prepare('SELECT * FROM agent_budget_entries WHERE id = ?').get(entry.id)), account: this.account(accountId).account };
  }

  evaluate(input = {}) {
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const actionType = required(input.action_type || input.actionType, 'action_type');
    const scopeKey = required(input.scope_key || input.scopeKey, 'scope_key');
    const rule = decodeRule(this.db.prepare("SELECT * FROM agent_authority_rules WHERE shell_id = ? AND action_type = ? AND status = 'active'").get(shellId, actionType));
    const violations = [];
    if (!rule) violations.push({ code: 'missing_authority_rule', message: 'No active authority rule exists for this Shell and action.' });
    if (rule && !rule.scope_keys.some(pattern => pattern === '*' || scopeKey === pattern || scopeKey.startsWith(`${pattern}|`))) violations.push({ code: 'scope_violation', message: 'Action scope is outside the authority rule.' });
    const thresholds = rule?.thresholds || {};
    const requestedAmount = Number(input.amount || 0);
    const requestedUnits = Number(input.units || 0);
    const margin = input.margin == null ? null : Number(input.margin);
    const risk = input.risk_score == null && input.riskScore == null ? null : Number(input.risk_score ?? input.riskScore);
    if (thresholds.max_amount != null && requestedAmount > Number(thresholds.max_amount)) violations.push({ code: 'amount_threshold', message: 'Requested amount exceeds authority threshold.' });
    if (thresholds.max_units != null && requestedUnits > Number(thresholds.max_units)) violations.push({ code: 'volume_threshold', message: 'Requested units exceed authority threshold.' });
    if (thresholds.min_margin != null && margin != null && margin < Number(thresholds.min_margin)) violations.push({ code: 'margin_threshold', message: 'Expected margin is below authority threshold.' });
    if (thresholds.max_risk_score != null && risk != null && risk > Number(thresholds.max_risk_score)) violations.push({ code: 'risk_threshold', message: 'Risk score exceeds authority threshold.' });
    const at = new Date(input.at || nowIso()).getTime();
    if (thresholds.valid_from && at < new Date(thresholds.valid_from).getTime()) violations.push({ code: 'time_window', message: 'Authority window has not started.' });
    if (thresholds.valid_to && at >= new Date(thresholds.valid_to).getTime()) violations.push({ code: 'time_window', message: 'Authority window has ended.' });
    let account = null;
    if (input.account_id || input.accountId) {
      const result = this.account(input.account_id || input.accountId);
      if (!result.ok) violations.push({ code: 'budget_account_missing', message: result.message });
      else {
        account = result.account;
        if (account.shell_id !== shellId) violations.push({ code: 'budget_scope_violation', message: 'Budget account belongs to a different Shell.' });
        if (requestedAmount > account.balances.remaining) violations.push({ code: 'budget_exceeded', message: 'Requested amount exceeds remaining budget.' });
      }
    }
    const baseDisposition = { observe: 'observe_only', recommend: 'recommend_only', draft: 'draft_only', approval_required: 'review_required', execute_bounded: 'execute_allowed' }[rule?.mode || 'observe'];
    const disposition = violations.length ? 'review_required' : baseDisposition;
    const executeAllowed = disposition === 'execute_allowed';
    let review = null;
    if (disposition === 'review_required' && input.create_review !== false && input.createReview !== false) {
      review = this.store.createDecisionQueueItem({
        process_key: `authority.${actionType}`,
        subject_type: 'agent_action',
        subject_id: input.subject_id || input.subjectId || `${shellId}:${actionType}:${scopeKey}`,
        status: 'open',
        owner_identity_id: shellId,
        severity: violations.some(item => ['budget_exceeded', 'scope_violation', 'budget_scope_violation'].includes(item.code)) ? 'high' : 'medium',
        required_review_mode: 'review_required',
        card_context: { shell_id: shellId, action_type: actionType, scope_key: scopeKey, mode: rule?.mode || 'default_deny', project_blocker: false },
        evidence: { violations, amount: requestedAmount, units: requestedUnits, margin, risk_score: risk, truth_class: input.truth_class || input.truthClass || 'unclassified' }
      });
    }
    return {
      ok: true,
      contract: 'hapa.agent-authority-evaluation.v1',
      shell_id: shellId,
      action_type: actionType,
      scope_key: scopeKey,
      mode: rule?.mode || 'default_deny',
      disposition,
      execute_allowed: executeAllowed,
      violations,
      rule,
      budget: account?.balances || null,
      review,
      project_blocker: false
    };
  }
}

export function createAuthorityCapitalDomain(store) {
  return new AuthorityCapitalDomain(store);
}
