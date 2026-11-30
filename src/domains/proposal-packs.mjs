import { randomUUID } from 'node:crypto';

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const TYPES = Object.freeze(['inventory', 'assortment', 'media', 'promotion', 'content']);

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function decodePack(row) {
  if (!row) return null;
  return {
    ...row, expected_value: decode(row.expected_value, {}), operating_factors: decode(row.operating_factors, {}),
    constraints: decode(row.constraints, {}), authority: decode(row.authority, {}), budget: decode(row.budget, {}),
    alternatives: decode(row.alternatives, []), outcome_linkage: decode(row.outcome_linkage, {}),
    evidence: decode(row.evidence, []), source: decode(row.source, {})
  };
}

export class ProposalPackDomain {
  constructor(store, commercialDecisions, authorityCapital, inventoryPurchasing, shellForecasting) {
    this.store = store; this.db = store.db; this.commercialDecisions = commercialDecisions;
    this.authorityCapital = authorityCapital; this.inventoryPurchasing = inventoryPurchasing; this.shellForecasting = shellForecasting;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS commercial_proposal_packs (
        id TEXT PRIMARY KEY, commercial_record_id TEXT NOT NULL, proposal_type TEXT NOT NULL,
        shell_id TEXT NOT NULL, scope_key TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL,
        expected_value TEXT NOT NULL, operating_factors TEXT NOT NULL, constraints TEXT NOT NULL,
        authority TEXT NOT NULL, budget TEXT NOT NULL, alternatives TEXT NOT NULL, outcome_linkage TEXT NOT NULL,
        evidence TEXT NOT NULL, truth_class TEXT NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_proposal_packs_shell ON commercial_proposal_packs(shell_id, proposal_type, status, created_at DESC);
    `);
  }

  contract() {
    return {
      ok: true, contract: 'hapa.commercial-proposal-pack.v1', proposal_types: [...TYPES],
      common_lifecycle: 'hapa.commercial-decision.v1',
      common_fields: ['authority', 'budget', 'expected_value', 'outcome_linkage', 'alternatives', 'evidence'],
      assortment_actions: ['add', 'keep', 'delist', 'localize'], external_writes: 0
    };
  }

  create(input = {}) {
    const id = String(input.id || '').trim() || makeId('proposal_pack');
    const existing = decodePack(this.db.prepare('SELECT * FROM commercial_proposal_packs WHERE id = ?').get(id));
    if (existing) return { ok: true, created: false, replayed: true, pack: existing };
    const proposalType = required(input.proposal_type || input.proposalType, 'proposal_type');
    if (!TYPES.includes(proposalType)) throw new Error(`unsupported proposal_type: ${proposalType}`);
    const recordId = required(input.commercial_record_id || input.commercialRecordId, 'commercial_record_id');
    const recordResult = this.commercialDecisions.get(recordId);
    if (!recordResult.ok) return recordResult;
    if (recordResult.record.record_type !== 'proposal') throw new Error('commercial_record_id must identify a proposal record');
    const record = recordResult.record;
    const factors = input.operating_factors || input.operatingFactors || {};
    validateType(proposalType, factors, input.constraints || {});
    const expectedValue = input.expected_value || input.expectedValue || record.expected_effects || {};
    const amount = Number(expectedValue.amount || expectedValue.expected_contribution || 0);
    const spend = Number(input.required_spend ?? input.requiredSpend ?? 0);
    const actionType = input.action_type || input.actionType || ({ inventory: 'inventory.purchase', assortment: 'assortment.change', media: 'marketing.spend', promotion: 'promotion.spend', content: 'content.publish' }[proposalType]);
    const authority = this.authorityCapital.evaluate({ shell_id: record.shell_id, action_type: actionType, scope_key: record.scope_key, amount: spend, units: Number(factors.units || 0), margin: factors.margin == null ? undefined : Number(factors.margin), risk_score: Number(factors.risk_score || 0), account_id: input.budget_account_id || input.budgetAccountId || undefined, actor: input.actor || 'local_operator' });
    let budget = { account_id: input.budget_account_id || input.budgetAccountId || null, required_spend: spend, reserved: false, external_writes: 0 };
    if (input.reserve_budget || input.reserveBudget) {
      if (!budget.account_id) throw new Error('budget_account_id is required to reserve proposal spend');
      const transaction = this.authorityCapital.transact({ account_id: budget.account_id, entry_type: 'reservation', amount: spend, reference_type: 'commercial_proposal_pack', reference_id: id, idempotency_key: `proposal-pack:${id}:reservation`, metadata: { proposal_type: proposalType, commercial_record_id: recordId }, evidence: input.evidence || [], actor: input.actor || 'local_operator' });
      budget = { ...budget, reserved: true, entry_id: transaction.entry.id, remaining: transaction.account.balances.remaining };
    }
    const timestamp = nowIso();
    const pack = {
      id, commercial_record_id: recordId, proposal_type: proposalType, shell_id: record.shell_id, scope_key: record.scope_key,
      title: input.title || record.title, status: input.status || record.status,
      expected_value: { ...expectedValue, amount, required_spend: spend, net_expected_value: amount - spend },
      operating_factors: factors, constraints: input.constraints || {},
      authority: { disposition: authority.disposition, execute_allowed: authority.execute_allowed, violations: authority.violations, action_type: actionType, project_blocker: false },
      budget, alternatives: input.alternatives || record.alternatives || [],
      outcome_linkage: { expected_outcome_type: input.expected_outcome_type || input.expectedOutcomeType || 'incremental_contribution', baseline_ref: input.baseline_ref || input.baselineRef || null, comparison_ref: input.comparison_ref || input.comparisonRef || null, action_run_id: null, acknowledgement_id: null, outcome_id: null },
      evidence: input.evidence || record.evidence || [], truth_class: input.truth_class || input.truthClass || record.source?.truth_class || 'scaffold', source: input.source || record.source || {}, actor: input.actor || 'local_operator', created_at: timestamp, updated_at: timestamp
    };
    this.db.prepare(`INSERT INTO commercial_proposal_packs (id, commercial_record_id, proposal_type, shell_id, scope_key, title, status, expected_value, operating_factors, constraints, authority, budget, alternatives, outcome_linkage, evidence, truth_class, source, actor, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(pack.id, pack.commercial_record_id, pack.proposal_type, pack.shell_id, pack.scope_key, pack.title, pack.status, encode(pack.expected_value), encode(pack.operating_factors), encode(pack.constraints), encode(pack.authority), encode(pack.budget), encode(pack.alternatives), encode(pack.outcome_linkage), encode(pack.evidence), pack.truth_class, encode(pack.source), pack.actor, pack.created_at, pack.updated_at);
    this.store.audit({ actor: pack.actor, action: 'commercial_proposal_pack.created', objectType: 'commercial_proposal_pack', objectId: id, summary: `${proposalType} / ${pack.title}`, payload: { commercial_record_id: recordId, authority: pack.authority, budget: pack.budget, expected_value: pack.expected_value, truth_class: pack.truth_class, external_writes: 0 } });
    return { ok: true, created: true, replayed: false, pack: this.get(id).pack };
  }

  packs({ shell_id = '', shellId = '', proposal_type = '', proposalType = '', status = '', limit = 500 } = {}) {
    const filters = []; const values = []; const shell = shell_id || shellId; const type = proposal_type || proposalType;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (type) { filters.push('proposal_type = ?'); values.push(type); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, packs: this.db.prepare(`SELECT * FROM commercial_proposal_packs${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`).all(...values).map(decodePack) };
  }

  get(id) {
    const pack = decodePack(this.db.prepare('SELECT * FROM commercial_proposal_packs WHERE id = ?').get(id));
    return pack ? { ok: true, pack } : { ok: false, error_code: 'commercial_proposal_pack_not_found', message: id };
  }
}

function validateType(type, factors, constraints) {
  if (type === 'inventory' && !factors.inventory_plan_id) throw new Error('inventory proposal requires operating_factors.inventory_plan_id');
  if (type === 'assortment') {
    const actions = factors.assortment_actions || [];
    if (!actions.length || actions.some(row => !['add', 'keep', 'delist', 'localize'].includes(row.action))) throw new Error('assortment proposal requires valid add, keep, delist, or localize actions');
    if (!factors.demand_transfer_assumptions?.length) throw new Error('assortment proposal requires demand_transfer_assumptions');
  }
  if (['media', 'promotion'].includes(type)) for (const key of ['inventory_readiness', 'margin', 'incrementality', 'share_gap', 'saturation']) if (factors[key] == null) throw new Error(`${type} proposal requires operating_factors.${key}`);
  if (type === 'content') for (const key of ['brand', 'legal', 'locale', 'channel', 'product_truth']) if (constraints[key] == null) throw new Error(`content proposal requires constraints.${key}`);
}

export function createProposalPackDomain(store, commercialDecisions, authorityCapital, inventoryPurchasing, shellForecasting) {
  return new ProposalPackDomain(store, commercialDecisions, authorityCapital, inventoryPurchasing, shellForecasting);
}
