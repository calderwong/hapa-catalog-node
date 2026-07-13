import { randomUUID } from 'node:crypto';

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const round = value => Math.round(Number(value || 0) * 10000) / 10000;

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function decodePlan(row) {
  if (!row) return null;
  return {
    ...row, constraints: decode(row.constraints, {}), assumptions: decode(row.assumptions, []),
    options: decode(row.options, []), selected_option: decode(row.selected_option, {}),
    explanation: decode(row.explanation, {}), reservation: decode(row.reservation, {}),
    lineage: decode(row.lineage, {}), source: decode(row.source, {})
  };
}

export class InventoryPurchasingDomain {
  constructor(store, shellForecasting, authorityCapital) {
    this.store = store;
    this.db = store.db;
    this.shellForecasting = shellForecasting;
    this.authorityCapital = authorityCapital;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS inventory_purchase_plans (
        id TEXT PRIMARY KEY, forecast_run_id TEXT NOT NULL, shell_id TEXT NOT NULL, scope_key TEXT NOT NULL,
        status TEXT NOT NULL, constraints TEXT NOT NULL, assumptions TEXT NOT NULL, options TEXT NOT NULL,
        selected_option TEXT NOT NULL, explanation TEXT NOT NULL, reservation TEXT NOT NULL,
        lineage TEXT NOT NULL, truth_class TEXT NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_inventory_purchase_plans_shell ON inventory_purchase_plans(shell_id, status, created_at DESC);
    `);
  }

  contract() {
    return {
      ok: true, contract: 'hapa.inventory-purchasing-plan.v1',
      outcomes: ['buy', 'transfer', 'hold', 'cancel'],
      required_factors: ['service_level', 'margin', 'carrying_cost', 'lead_time', 'moq', 'case_pack', 'shelf_life', 'supplier_risk', 'on_order_supply', 'available_budget'],
      reservations_are_external_writes: false,
      fixtures_receive_production_credit: false
    };
  }

  generate(input = {}) {
    const id = String(input.id || '').trim() || makeId('inventory_plan');
    const existing = decodePlan(this.db.prepare('SELECT * FROM inventory_purchase_plans WHERE id = ?').get(id));
    if (existing) return { ok: true, created: false, replayed: true, plan: existing };
    const forecastId = required(input.forecast_run_id || input.forecastRunId, 'forecast_run_id');
    const forecastResult = this.shellForecasting.getRun(forecastId);
    if (!forecastResult.ok) return forecastResult;
    const forecast = forecastResult.run;
    const accountId = input.budget_account_id || input.budgetAccountId || '';
    const accountResult = accountId ? this.authorityCapital.account(accountId) : null;
    if (accountResult && !accountResult.ok) return accountResult;
    if (accountResult?.account.shell_id !== forecast.shell_id) throw new Error('budget account belongs to a different Shell');
    const c = normalizeConstraints(input.constraints || {}, forecast, accountResult?.account);
    const options = rankOptions(buildOptions(forecast, c));
    const selected = options[0];
    const truthClass = input.truth_class || input.truthClass || forecast.truth_class;
    const timestamp = nowIso();
    let reservation = { reserved: false, external_writes: 0, reason: 'preview_only' };
    if (input.reserve_budget || input.reserveBudget) {
      if (!accountId) throw new Error('budget_account_id is required to reserve budget');
      if (selected.outcome !== 'buy' || selected.required_spend <= 0) reservation = { reserved: false, external_writes: 0, reason: 'selected option does not require buy spend' };
      else {
        const transaction = this.authorityCapital.transact({
          account_id: accountId, entry_type: 'reservation', amount: selected.required_spend,
          reference_type: 'inventory_purchase_plan', reference_id: id,
          idempotency_key: `inventory-plan:${id}:reservation`,
          metadata: { selected_outcome: selected.outcome, shell_id: forecast.shell_id, scope_key: forecast.scope_key },
          evidence: [{ kind: 'forecast_run', ref: forecastId }], actor: input.actor || 'local_operator'
        });
        reservation = { reserved: true, external_writes: 0, account_id: accountId, entry_id: transaction.entry.id, amount: transaction.entry.amount, remaining: transaction.account.balances.remaining };
      }
    }
    const plan = {
      id, forecast_run_id: forecastId, shell_id: forecast.shell_id, scope_key: forecast.scope_key,
      status: input.status || 'proposed', constraints: c, assumptions: input.assumptions || [], options,
      selected_option: selected,
      explanation: {
        winner: selected.outcome,
        why: selected.reasons,
        rejected: options.slice(1).map(option => ({ outcome: option.outcome, score: option.score, reason: option.reasons[0] })),
        factors_considered: this.contract().required_factors,
        external_system_mutated: false
      },
      reservation,
      lineage: { forecast_run_id: forecastId, opportunity_ids: forecastResult.opportunities.map(opportunity => opportunity.id), budget_account_id: accountId || null, action_contract_id: null },
      truth_class: truthClass, source: input.source || forecast.source || {}, actor: input.actor || 'local_operator',
      created_at: timestamp, updated_at: timestamp
    };
    this.db.prepare(`INSERT INTO inventory_purchase_plans (id, forecast_run_id, shell_id, scope_key, status, constraints, assumptions, options, selected_option, explanation, reservation, lineage, truth_class, source, actor, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(plan.id, plan.forecast_run_id, plan.shell_id, plan.scope_key, plan.status, encode(plan.constraints), encode(plan.assumptions), encode(plan.options), encode(plan.selected_option), encode(plan.explanation), encode(plan.reservation), encode(plan.lineage), plan.truth_class, encode(plan.source), plan.actor, plan.created_at, plan.updated_at);
    this.store.audit({ actor: plan.actor, action: 'inventory_purchase_plan.generated', objectType: 'inventory_purchase_plan', objectId: id, summary: `${plan.shell_id} / ${selected.outcome} / ${selected.units} units`, payload: { constraints: c, selected, reservation, truth_class: truthClass, external_writes: 0 } });
    return { ok: true, created: true, replayed: false, plan: this.get(id).plan };
  }

  plans({ shell_id = '', shellId = '', forecast_run_id = '', forecastRunId = '', status = '', limit = 500 } = {}) {
    const filters = []; const values = []; const shell = shell_id || shellId; const forecast = forecast_run_id || forecastRunId;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (forecast) { filters.push('forecast_run_id = ?'); values.push(forecast); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, plans: this.db.prepare(`SELECT * FROM inventory_purchase_plans${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`).all(...values).map(decodePlan) };
  }

  get(id) {
    const plan = decodePlan(this.db.prepare('SELECT * FROM inventory_purchase_plans WHERE id = ?').get(id));
    return plan ? { ok: true, plan } : { ok: false, error_code: 'inventory_purchase_plan_not_found', message: id };
  }
}

function normalizeConstraints(input, forecast, account) {
  const value = (key, fallback) => Number(input[key] ?? fallback);
  const availableBudget = value('available_budget', account?.balances?.remaining ?? Number.MAX_SAFE_INTEGER);
  return {
    target_service_level: value('target_service_level', 0.95),
    margin_rate: value('margin_rate', forecast.exposure.at_risk_margin / Math.max(1, forecast.exposure.demand_p50 * Number(input.price || 1))),
    carrying_cost_rate: value('carrying_cost_rate', 0.22),
    lead_time_days: value('lead_time_days', 42),
    moq: Math.max(1, value('moq', 1)), case_pack: Math.max(1, value('case_pack', 1)),
    shelf_life_days: value('shelf_life_days', 365), supplier_risk: value('supplier_risk', 0.25),
    on_order_supply: value('on_order_supply', forecast.exposure.on_order), available_budget: availableBudget,
    unit_cost: value('unit_cost', forecast.exposure.inventory_cash / Math.max(1, forecast.exposure.supply_units)),
    price: value('price', 0), available_transfer_units: value('available_transfer_units', 0),
    transfer_cost_per_unit: value('transfer_cost_per_unit', 5), cancellation_fee_rate: value('cancellation_fee_rate', 0.08)
  };
}

function buildOptions(forecast, c) {
  const shortage = Math.max(0, forecast.exposure.shortage_p50);
  const roundedBuyUnits = shortage ? Math.ceil(Math.max(shortage, c.moq) / c.case_pack) * c.case_pack : 0;
  const buySpend = roundedBuyUnits * c.unit_cost;
  const marginPerUnit = Math.max(0, c.price - c.unit_cost);
  const leadPenalty = Math.min(1, c.lead_time_days / 180);
  const shelfPenalty = c.shelf_life_days < c.lead_time_days * 2 ? 0.35 : 0;
  const buyFeasible = buySpend <= c.available_budget;
  const buy = {
    outcome: 'buy', units: roundedBuyUnits, required_spend: round(buySpend), feasible: buyFeasible,
    expected_contribution: round(Math.min(shortage, roundedBuyUnits) * marginPerUnit - buySpend * c.carrying_cost_rate * (c.lead_time_days / 365)),
    service_level: round(Math.min(1, (forecast.exposure.supply_units + roundedBuyUnits) / Math.max(1, forecast.exposure.demand_p50))),
    risk: round(Math.min(1, c.supplier_risk + leadPenalty * 0.3 + shelfPenalty)),
    reasons: [buyFeasible ? 'Buy fits the available OTB envelope.' : 'Buy exceeds available OTB.', `MOQ ${c.moq} and case pack ${c.case_pack} produce ${roundedBuyUnits} units.`, `Lead time ${c.lead_time_days} days and supplier risk ${round(c.supplier_risk)} are priced into rank.`]
  };
  const transferUnits = Math.min(shortage, c.available_transfer_units);
  const transfer = {
    outcome: 'transfer', units: round(transferUnits), required_spend: round(transferUnits * c.transfer_cost_per_unit), feasible: transferUnits > 0,
    expected_contribution: round(transferUnits * Math.max(0, marginPerUnit - c.transfer_cost_per_unit)),
    service_level: round(Math.min(1, (forecast.exposure.supply_units + transferUnits) / Math.max(1, forecast.exposure.demand_p50))),
    risk: round(Math.min(1, 0.12 + transferUnits / Math.max(1, c.available_transfer_units) * 0.15)),
    reasons: [transferUnits ? `${round(transferUnits)} units are available for a lower-lead-time internal transfer.` : 'No transferable units were declared.', 'Transfer avoids supplier MOQ but consumes network inventory.']
  };
  const hold = {
    outcome: 'hold', units: 0, required_spend: 0, feasible: true,
    expected_contribution: round(-forecast.exposure.at_risk_margin),
    service_level: round(Math.min(1, forecast.exposure.supply_units / Math.max(1, forecast.exposure.demand_p50))), risk: shortage ? 0.7 : 0.1,
    reasons: [shortage ? `Holding accepts ${round(shortage)} units of p50 shortage exposure.` : 'Current supply covers p50 demand.', 'No cash or external commitment is created.']
  };
  const cancellableUnits = Math.max(0, c.on_order_supply - forecast.exposure.shortage_p90);
  const cancel = {
    outcome: 'cancel', units: round(cancellableUnits), required_spend: round(cancellableUnits * c.unit_cost * c.cancellation_fee_rate), feasible: cancellableUnits > 0,
    expected_contribution: round(cancellableUnits * c.unit_cost * (1 - c.cancellation_fee_rate)),
    service_level: round(Math.min(1, (forecast.exposure.supply_units - cancellableUnits) / Math.max(1, forecast.exposure.demand_p50))), risk: cancellableUnits ? 0.35 : 0.8,
    reasons: [cancellableUnits ? 'On-order supply exceeds the p90 shortage requirement.' : 'No on-order excess is available to cancel.', `Cancellation fee rate ${round(c.cancellation_fee_rate)} is included.`]
  };
  return [buy, transfer, hold, cancel];
}

function rankOptions(options) {
  return options.map(option => ({
    ...option,
    score: round((option.feasible ? 100 : -100) + option.expected_contribution / 1000 + option.service_level * 35 - option.risk * 25 - option.required_spend / 100000)
  })).sort((a, b) => b.score - a.score).map((option, index) => ({ ...option, rank: index + 1 }));
}

export function createInventoryPurchasingDomain(store, shellForecasting, authorityCapital) {
  return new InventoryPurchasingDomain(store, shellForecasting, authorityCapital);
}
