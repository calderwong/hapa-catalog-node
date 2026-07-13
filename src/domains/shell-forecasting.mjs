import { randomUUID } from 'node:crypto';

const TRUTH_CLASSES = Object.freeze(['fixture_proof', 'scaffold', 'live_integration', 'human_review', 'production_evidence']);
const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};
const round = value => Math.round(Number(value || 0) * 10000) / 10000;

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function nonNegative(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${field} must be a non-negative number`);
  return number;
}

function addDays(date, days) {
  return new Date(new Date(date).getTime() + Number(days) * 86400000).toISOString();
}

function decodeRun(row) {
  if (!row) return null;
  return {
    ...row,
    grain: decode(row.grain, {}),
    methodology: decode(row.methodology, {}),
    assumptions: decode(row.assumptions, []),
    freshness: decode(row.freshness, {}),
    drivers: decode(row.drivers, []),
    forecast: decode(row.forecast, {}),
    uncertainty: decode(row.uncertainty, {}),
    exposure: decode(row.exposure, {}),
    share_gap: decode(row.share_gap, {}),
    source: decode(row.source, {})
  };
}

function decodeOpportunity(row) {
  if (!row) return null;
  return {
    ...row,
    expected_contribution: decode(row.expected_contribution, {}),
    required_spend: decode(row.required_spend, {}),
    capacity_requirements: decode(row.capacity_requirements, {}),
    alternatives: decode(row.alternatives, []),
    conflicts: decode(row.conflicts, []),
    evidence: decode(row.evidence, []),
    confidence: Number(row.confidence || 0),
    rank_score: Number(row.rank_score || 0)
  };
}

function decodeBacktest(row) {
  if (!row) return null;
  return {
    ...row,
    actual: decode(row.actual, {}),
    metrics: decode(row.metrics, {}),
    limitations: decode(row.limitations, []),
    source: decode(row.source, {})
  };
}

export class ShellForecastingDomain {
  constructor(store, operatorShells, signalsDomain, marketIntelligenceDomain) {
    this.store = store;
    this.db = store.db;
    this.operatorShells = operatorShells;
    this.signalsDomain = signalsDomain;
    this.marketIntelligenceDomain = marketIntelligenceDomain;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shell_forecast_runs (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        scope_key TEXT NOT NULL,
        parent_run_id TEXT REFERENCES shell_forecast_runs(id),
        horizon_start TEXT NOT NULL,
        horizon_end TEXT NOT NULL,
        grain TEXT NOT NULL,
        methodology TEXT NOT NULL,
        assumptions TEXT NOT NULL DEFAULT '[]',
        freshness TEXT NOT NULL DEFAULT '{}',
        drivers TEXT NOT NULL DEFAULT '[]',
        forecast TEXT NOT NULL,
        uncertainty TEXT NOT NULL,
        exposure TEXT NOT NULL DEFAULT '{}',
        share_gap TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'completed',
        truth_class TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT '{}',
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_shell_forecast_runs_scope ON shell_forecast_runs(shell_id, scope_key, created_at DESC);

      CREATE TABLE IF NOT EXISTS shell_forecast_children (
        aggregate_run_id TEXT NOT NULL REFERENCES shell_forecast_runs(id),
        child_run_id TEXT NOT NULL REFERENCES shell_forecast_runs(id),
        weight REAL NOT NULL,
        dissent TEXT NOT NULL DEFAULT '{}',
        PRIMARY KEY(aggregate_run_id, child_run_id)
      );

      CREATE TABLE IF NOT EXISTS shell_opportunities (
        id TEXT PRIMARY KEY,
        forecast_run_id TEXT NOT NULL REFERENCES shell_forecast_runs(id),
        shell_id TEXT NOT NULL,
        scope_key TEXT NOT NULL,
        opportunity_type TEXT NOT NULL,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        expected_contribution TEXT NOT NULL,
        urgency TEXT NOT NULL,
        confidence REAL NOT NULL,
        required_spend TEXT NOT NULL,
        capacity_requirements TEXT NOT NULL,
        alternatives TEXT NOT NULL DEFAULT '[]',
        conflicts TEXT NOT NULL DEFAULT '[]',
        expires_at TEXT NOT NULL,
        evidence TEXT NOT NULL DEFAULT '[]',
        rank_score REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        truth_class TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_shell_opportunities_rank ON shell_opportunities(shell_id, status, rank_score DESC, expires_at);

      CREATE TABLE IF NOT EXISTS shell_forecast_backtests (
        id TEXT PRIMARY KEY,
        forecast_run_id TEXT NOT NULL REFERENCES shell_forecast_runs(id),
        as_of TEXT NOT NULL,
        actual TEXT NOT NULL,
        metrics TEXT NOT NULL,
        limitations TEXT NOT NULL DEFAULT '[]',
        truth_class TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT '{}',
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(forecast_run_id, as_of)
      );
      CREATE INDEX IF NOT EXISTS idx_shell_forecast_backtests_run ON shell_forecast_backtests(forecast_run_id, as_of DESC);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.shell-forecast-opportunity.v1',
      quantiles: ['p10', 'p50', 'p90'],
      required_run_context: ['shell_id', 'scope_key', 'methodology', 'assumptions', 'drivers', 'freshness', 'truth_class'],
      opportunity_fields: ['expected_contribution', 'urgency', 'confidence', 'required_spend', 'capacity_requirements', 'alternatives', 'conflicts', 'expires_at', 'evidence'],
      aggregation: 'child_preserving_bottom_up',
      fixture_accuracy_credit: false
    };
  }

  run(input = {}) {
    const id = String(input.id || '').trim() || makeId('shell_forecast');
    const existing = decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(id));
    if (existing) return { ok: true, created: false, replayed: true, run: existing, opportunities: this.opportunities({ forecast_run_id: id }).opportunities };
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const shellResult = this.operatorShells.getShell(shellId);
    if (!shellResult.ok) return shellResult;
    const resolvedScope = shellResult.resolved_scope?.intersection_key || '';
    const scopeKey = input.scope_key || input.scopeKey || resolvedScope;
    if (!scopeKey) throw new Error('forecast scope_key is required');
    if (resolvedScope && scopeKey !== resolvedScope && !resolvedScope.includes(scopeKey) && !scopeKey.includes(resolvedScope)) throw new Error('forecast scope_key is outside the Operator Shell assignment');
    const truthClass = required(input.truth_class || input.truthClass, 'truth_class');
    if (!TRUTH_CLASSES.includes(truthClass)) throw new Error(`unsupported forecast truth class: ${truthClass}`);
    const horizonStart = input.horizon_start || input.horizonStart || nowIso();
    const periodDays = Number(input.period_days || input.periodDays || 7);
    const periodCount = Math.max(1, Number(input.period_count || input.periodCount || 8));
    const baseline = nonNegative(input.baseline_units ?? input.baselineUnits ?? 0, 'baseline_units');
    const growthRate = Number(input.growth_rate ?? input.growthRate ?? 0);
    const volatility = nonNegative(input.volatility ?? 0.15, 'volatility');
    if (volatility > 1) throw new Error('volatility must not exceed 1');
    const drivers = (input.drivers || []).map(driver => ({ ...driver, impact_rate: Number(driver.impact_rate ?? driver.impactRate ?? 0) }));
    const driverRate = drivers.reduce((total, driver) => total + driver.impact_rate, 0);
    const series = Array.from({ length: periodCount }, (_, index) => {
      const bucketStart = addDays(horizonStart, index * periodDays);
      const p50 = Math.max(0, baseline * ((1 + growthRate) ** index) * (1 + driverRate));
      return {
        index,
        bucket_start: bucketStart,
        bucket_end: addDays(bucketStart, periodDays),
        p10: round(p50 * (1 - volatility)),
        p50: round(p50),
        p90: round(p50 * (1 + volatility)),
        unit: input.unit || 'units'
      };
    });
    const totals = {
      p10: round(series.reduce((total, bucket) => total + bucket.p10, 0)),
      p50: round(series.reduce((total, bucket) => total + bucket.p50, 0)),
      p90: round(series.reduce((total, bucket) => total + bucket.p90, 0))
    };
    const signalDeliveries = this.signalsDomain.deliveries({ shell_id: shellId });
    const briefing = this.marketIntelligenceDomain.briefings({ shell_id: shellId }).briefings[0] || null;
    const onHand = nonNegative(input.on_hand ?? input.onHand ?? 0, 'on_hand');
    const onOrder = nonNegative(input.on_order ?? input.onOrder ?? 0, 'on_order');
    const unitCost = nonNegative(input.unit_cost ?? input.unitCost ?? 0, 'unit_cost');
    const price = nonNegative(input.price ?? 0, 'price');
    const supply = onHand + onOrder;
    const exposure = {
      on_hand: onHand,
      on_order: onOrder,
      supply_units: supply,
      demand_p50: totals.p50,
      demand_p90: totals.p90,
      shortage_p50: round(Math.max(0, totals.p50 - supply)),
      shortage_p90: round(Math.max(0, totals.p90 - supply)),
      excess_p10: round(Math.max(0, supply - totals.p10)),
      inventory_cash: round(supply * unitCost),
      at_risk_margin: round(Math.max(0, totals.p50 - supply) * Math.max(0, price - unitCost))
    };
    const actualShare = Number(input.actual_share ?? input.actualShare ?? latestFactValue(briefing, 'market_share') ?? 0);
    const targetShare = Number(input.target_share ?? input.targetShare ?? actualShare);
    const marketSize = Number(input.market_size ?? input.marketSize ?? latestMarketAmount(briefing) ?? 0);
    const shareGap = {
      actual_share: actualShare,
      target_share: targetShare,
      gap: round(Math.max(0, targetShare - actualShare)),
      market_size: marketSize,
      revenue_white_space: round(Math.max(0, targetShare - actualShare) * marketSize)
    };
    const freshness = {
      evaluated_at: signalDeliveries.at,
      subscriptions: signalDeliveries.summary.subscriptions,
      warning_count: signalDeliveries.summary.warning_count,
      deliveries: signalDeliveries.deliveries.map(delivery => ({ signal_id: delivery.signal.id, observed_at: delivery.latest_observation?.observed_at || null, warning_count: delivery.warning_count, warnings: delivery.warnings, truth_class: delivery.truth_class }))
    };
    const run = {
      id,
      shell_id: shellId,
      scope_key: scopeKey,
      parent_run_id: input.parent_run_id || input.parentRunId || null,
      horizon_start: horizonStart,
      horizon_end: addDays(horizonStart, periodCount * periodDays),
      grain: input.grain || { time: `${periodDays}d`, scope: scopeKey },
      methodology: input.methodology || { key: 'deterministic-driver-quantile', version: '1.0.0' },
      assumptions: input.assumptions || [],
      freshness,
      drivers,
      forecast: { series, totals, baseline_units: baseline, growth_rate: growthRate, driver_rate: driverRate },
      uncertainty: { method: 'symmetric_relative_band', volatility, quantiles: ['p10', 'p50', 'p90'] },
      exposure,
      share_gap: shareGap,
      status: input.status || 'completed',
      truth_class: truthClass,
      source: input.source || {},
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.insertRun(run);
    const opportunities = this.createRankedOpportunities(run, input.opportunity_templates || input.opportunityTemplates || []);
    this.store.audit({ actor: run.actor, action: 'shell_forecast.completed', objectType: 'shell_forecast_run', objectId: id, summary: `${shellId} / ${scopeKey} / ${totals.p50} p50 units`, payload: { methodology: run.methodology, assumptions: run.assumptions, freshness, uncertainty: run.uncertainty, exposure, share_gap: shareGap, truth_class: truthClass } });
    return { ok: true, created: true, replayed: false, run: decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(id)), opportunities };
  }

  insertRun(run) {
    this.db.prepare(`
      INSERT INTO shell_forecast_runs (id, shell_id, scope_key, parent_run_id, horizon_start, horizon_end, grain, methodology, assumptions, freshness, drivers, forecast, uncertainty, exposure, share_gap, status, truth_class, source, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(run.id, run.shell_id, run.scope_key, run.parent_run_id, run.horizon_start, run.horizon_end, encode(run.grain), encode(run.methodology), encode(run.assumptions), encode(run.freshness), encode(run.drivers), encode(run.forecast), encode(run.uncertainty), encode(run.exposure), encode(run.share_gap), run.status, run.truth_class, encode(run.source), run.actor, run.created_at);
  }

  createRankedOpportunities(run, templates = []) {
    const generated = templates.length ? templates : defaultOpportunityTemplates(run);
    const urgencyWeight = { critical: 4, high: 3, medium: 2, low: 1 };
    const rows = generated.map((template, index) => {
      const contribution = template.expected_contribution || template.expectedContribution || { amount: 0, currency: 'USD', metric: 'contribution' };
      const spend = template.required_spend || template.requiredSpend || { amount: 0, currency: contribution.currency || 'USD' };
      const confidence = Number(template.confidence ?? 0.5);
      const urgency = template.urgency || 'medium';
      const rankScore = round((Number(contribution.amount || 0) * confidence * (urgencyWeight[urgency] || 1)) / Math.max(1, Number(spend.amount || 0)));
      return {
        id: template.id || `${run.id}:opportunity:${index + 1}`,
        forecast_run_id: run.id,
        shell_id: run.shell_id,
        scope_key: run.scope_key,
        opportunity_type: template.opportunity_type || template.opportunityType || 'commercial',
        title: required(template.title, 'opportunity.title'),
        summary: required(template.summary, 'opportunity.summary'),
        expected_contribution: contribution,
        urgency,
        confidence,
        required_spend: spend,
        capacity_requirements: template.capacity_requirements || template.capacityRequirements || {},
        alternatives: template.alternatives || [],
        conflicts: template.conflicts || [],
        expires_at: template.expires_at || template.expiresAt || addDays(run.created_at, 30),
        evidence: template.evidence || [{ kind: 'shell_forecast', ref: run.id }, ...run.drivers.map(driver => ({ kind: 'driver', ref: driver.key || driver.name || 'driver' }))],
        rank_score: rankScore,
        status: template.status || 'open',
        truth_class: run.truth_class,
        created_at: nowIso()
      };
    }).sort((left, right) => right.rank_score - left.rank_score);
    const insert = this.db.prepare(`
      INSERT INTO shell_opportunities (id, forecast_run_id, shell_id, scope_key, opportunity_type, title, summary, expected_contribution, urgency, confidence, required_spend, capacity_requirements, alternatives, conflicts, expires_at, evidence, rank_score, status, truth_class, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const row of rows) insert.run(row.id, row.forecast_run_id, row.shell_id, row.scope_key, row.opportunity_type, row.title, row.summary, encode(row.expected_contribution), row.urgency, row.confidence, encode(row.required_spend), encode(row.capacity_requirements), encode(row.alternatives), encode(row.conflicts), row.expires_at, encode(row.evidence), row.rank_score, row.status, row.truth_class, row.created_at);
    return rows;
  }

  aggregate(input = {}) {
    const id = String(input.id || '').trim() || makeId('shell_forecast_aggregate');
    const existing = decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(id));
    if (existing) return { ok: true, created: false, replayed: true, run: existing, children: this.children(id) };
    const childIds = [...new Set((input.child_run_ids || input.childRunIds || []).map(String))];
    if (childIds.length < 2) throw new Error('bottom-up aggregation requires at least two child runs');
    const children = childIds.map(childId => decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(childId)));
    if (children.some(child => !child)) throw new Error('one or more child forecast runs were not found');
    const bucketCount = Math.min(...children.map(child => child.forecast.series.length));
    const series = Array.from({ length: bucketCount }, (_, index) => {
      const buckets = children.map(child => child.forecast.series[index]);
      return {
        index,
        bucket_start: buckets[0].bucket_start,
        bucket_end: buckets[0].bucket_end,
        p10: round(buckets.reduce((total, bucket) => total + bucket.p10, 0)),
        p50: round(buckets.reduce((total, bucket) => total + bucket.p50, 0)),
        p90: round(buckets.reduce((total, bucket) => total + bucket.p90, 0)),
        unit: buckets[0].unit
      };
    });
    const totals = {
      p10: round(series.reduce((total, bucket) => total + bucket.p10, 0)),
      p50: round(series.reduce((total, bucket) => total + bucket.p50, 0)),
      p90: round(series.reduce((total, bucket) => total + bucket.p90, 0))
    };
    const truthClasses = [...new Set(children.map(child => child.truth_class))];
    const truthClass = truthClasses.length === 1 ? truthClasses[0] : 'scaffold';
    const run = {
      id,
      shell_id: required(input.shell_id || input.shellId, 'shell_id'),
      scope_key: required(input.scope_key || input.scopeKey, 'scope_key'),
      parent_run_id: null,
      horizon_start: children.map(child => child.horizon_start).sort()[0],
      horizon_end: children.map(child => child.horizon_end).sort().at(-1),
      grain: input.grain || { time: children[0].grain.time, scope: input.scope_key || input.scopeKey, aggregation: 'bottom_up' },
      methodology: { key: 'bottom-up-quantile-sum', version: '1.0.0', child_run_ids: childIds },
      assumptions: input.assumptions || ['Child quantile sums preserve ranges but do not model cross-child covariance.'],
      freshness: { child_runs: children.map(child => ({ run_id: child.id, freshness: child.freshness })) },
      drivers: children.flatMap(child => child.drivers.map(driver => ({ ...driver, child_run_id: child.id }))),
      forecast: { series, totals, child_run_ids: childIds, child_forecasts_preserved: true },
      uncertainty: { method: 'child_quantile_sum', p10: totals.p10, p50: totals.p50, p90: totals.p90, covariance_modeled: false },
      exposure: sumObjects(children.map(child => child.exposure), ['on_hand', 'on_order', 'supply_units', 'shortage_p50', 'shortage_p90', 'excess_p10', 'inventory_cash', 'at_risk_margin']),
      share_gap: { child_ranges: children.map(child => ({ run_id: child.id, ...child.share_gap })) },
      status: 'completed',
      truth_class: truthClass,
      source: input.source || { child_truth_classes: truthClasses },
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.insertRun(run);
    const aggregateP50 = Math.max(1, totals.p50);
    const weights = input.weights || {};
    for (const child of children) {
      const expectedWeight = Number(weights[child.id] ?? child.forecast.totals.p50 / aggregateP50);
      const childMidpointShare = child.forecast.totals.p50 / aggregateP50;
      const childRangeWidth = child.forecast.totals.p90 - child.forecast.totals.p10;
      const dissent = {
        child_p10: child.forecast.totals.p10,
        child_p50: child.forecast.totals.p50,
        child_p90: child.forecast.totals.p90,
        child_range_width: childRangeWidth,
        aggregate_share: round(childMidpointShare),
        requested_weight: round(expectedWeight),
        weight_delta: round(expectedWeight - childMidpointShare),
        dissenting: Math.abs(expectedWeight - childMidpointShare) > Number(input.dissent_threshold || input.dissentThreshold || 0.1)
      };
      this.db.prepare('INSERT INTO shell_forecast_children (aggregate_run_id, child_run_id, weight, dissent) VALUES (?, ?, ?, ?)').run(id, child.id, expectedWeight, encode(dissent));
    }
    this.store.audit({ actor: run.actor, action: 'shell_forecast.aggregated', objectType: 'shell_forecast_run', objectId: id, summary: `${childIds.length} child forecasts -> ${run.scope_key}`, payload: { child_run_ids: childIds, child_forecasts_preserved: true, totals, truth_class: truthClass } });
    return { ok: true, created: true, replayed: false, run: decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(id)), children: this.children(id) };
  }

  children(aggregateRunId) {
    return this.db.prepare('SELECT * FROM shell_forecast_children WHERE aggregate_run_id = ? ORDER BY child_run_id').all(aggregateRunId).map(row => ({ ...row, dissent: decode(row.dissent, {}) }));
  }

  backtest(input = {}) {
    const runId = required(input.forecast_run_id || input.forecastRunId, 'forecast_run_id');
    const run = decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(runId));
    if (!run) return { ok: false, error_code: 'shell_forecast_not_found', message: runId };
    const asOf = required(input.as_of || input.asOf, 'as_of');
    const existing = decodeBacktest(this.db.prepare('SELECT * FROM shell_forecast_backtests WHERE forecast_run_id = ? AND as_of = ?').get(runId, asOf));
    if (existing) return { ok: true, created: false, replayed: true, backtest: existing };
    const truthClass = required(input.truth_class || input.truthClass, 'truth_class');
    if (!TRUTH_CLASSES.includes(truthClass)) throw new Error(`unsupported backtest truth class: ${truthClass}`);
    const actualSeries = input.actual?.series || input.actual_series || input.actualSeries || [];
    if (!actualSeries.length) throw new Error('backtest requires actual.series');
    const length = Math.min(actualSeries.length, run.forecast.series.length);
    const errors = Array.from({ length }, (_, index) => Number(actualSeries[index]) - Number(run.forecast.series[index].p50));
    const actualTotal = actualSeries.slice(0, length).reduce((total, value) => total + Number(value), 0);
    const forecastTotal = run.forecast.series.slice(0, length).reduce((total, bucket) => total + Number(bucket.p50), 0);
    const metrics = {
      buckets: length,
      actual_total: round(actualTotal),
      forecast_total: round(forecastTotal),
      bias: round(errors.reduce((total, error) => total + error, 0) / Math.max(1, length)),
      mae: round(errors.reduce((total, error) => total + Math.abs(error), 0) / Math.max(1, length)),
      mape: round(errors.reduce((total, error, index) => total + Math.abs(error) / Math.max(1, Number(actualSeries[index])), 0) / Math.max(1, length)),
      within_p10_p90_rate: round(Array.from({ length }, (_, index) => Number(actualSeries[index]) >= run.forecast.series[index].p10 && Number(actualSeries[index]) <= run.forecast.series[index].p90).filter(Boolean).length / Math.max(1, length))
    };
    const backtest = {
      id: String(input.id || '').trim() || makeId('shell_backtest'),
      forecast_run_id: runId,
      as_of: asOf,
      actual: input.actual || { series: actualSeries },
      metrics,
      limitations: input.limitations || [],
      truth_class: truthClass,
      source: input.source || {},
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.db.prepare('INSERT INTO shell_forecast_backtests (id, forecast_run_id, as_of, actual, metrics, limitations, truth_class, source, actor, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(backtest.id, runId, asOf, encode(backtest.actual), encode(metrics), encode(backtest.limitations), truthClass, encode(backtest.source), backtest.actor, backtest.created_at);
    this.store.audit({ actor: backtest.actor, action: 'shell_forecast.backtested', objectType: 'shell_forecast_backtest', objectId: backtest.id, summary: `${runId} / MAE ${metrics.mae}`, payload: { as_of: asOf, metrics, limitations: backtest.limitations, truth_class: truthClass, production_accuracy_credit: truthClass === 'production_evidence' } });
    return { ok: true, created: true, replayed: false, backtest: decodeBacktest(this.db.prepare('SELECT * FROM shell_forecast_backtests WHERE id = ?').get(backtest.id)), production_accuracy_credit: truthClass === 'production_evidence' };
  }

  runs({ shell_id = '', shellId = '', scope_key = '', scopeKey = '', truth_class = '', truthClass = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const scope = scope_key || scopeKey;
    const truth = truth_class || truthClass;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (scope) { filters.push('scope_key = ?'); values.push(scope); }
    if (truth) { filters.push('truth_class = ?'); values.push(truth); }
    values.push(Number(limit));
    return { ok: true, runs: this.db.prepare(`SELECT * FROM shell_forecast_runs${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`).all(...values).map(decodeRun) };
  }

  getRun(id) {
    const run = decodeRun(this.db.prepare('SELECT * FROM shell_forecast_runs WHERE id = ?').get(id));
    if (!run) return { ok: false, error_code: 'shell_forecast_not_found', message: id };
    return { ok: true, run, children: this.children(id), opportunities: this.opportunities({ forecast_run_id: id }).opportunities, backtests: this.backtests({ forecast_run_id: id }).backtests };
  }

  opportunities({ shell_id = '', shellId = '', forecast_run_id = '', forecastRunId = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const run = forecast_run_id || forecastRunId;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (run) { filters.push('forecast_run_id = ?'); values.push(run); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, opportunities: this.db.prepare(`SELECT * FROM shell_opportunities${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY rank_score DESC, expires_at LIMIT ?`).all(...values).map(decodeOpportunity) };
  }

  backtests({ forecast_run_id = '', forecastRunId = '', truth_class = '', truthClass = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const run = forecast_run_id || forecastRunId;
    const truth = truth_class || truthClass;
    if (run) { filters.push('forecast_run_id = ?'); values.push(run); }
    if (truth) { filters.push('truth_class = ?'); values.push(truth); }
    values.push(Number(limit));
    return { ok: true, backtests: this.db.prepare(`SELECT * FROM shell_forecast_backtests${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY as_of DESC LIMIT ?`).all(...values).map(decodeBacktest) };
  }
}

function latestFactValue(briefing, factType) {
  const fact = briefing?.by_fact_type?.[factType]?.[0];
  const value = fact?.value;
  if (typeof value === 'number') return value;
  return value?.ratio ?? value?.amount ?? null;
}

function latestMarketAmount(briefing) {
  const value = briefing?.by_fact_type?.market_size?.[0]?.value;
  return typeof value === 'number' ? value : value?.amount ?? null;
}

function sumObjects(objects, keys) {
  return Object.fromEntries(keys.map(key => [key, round(objects.reduce((total, object) => total + Number(object?.[key] || 0), 0))]));
}

function defaultOpportunityTemplates(run) {
  const rows = [];
  const marginPerUnit = run.exposure.shortage_p50 > 0 ? run.exposure.at_risk_margin / run.exposure.shortage_p50 : 0;
  const unitCost = run.exposure.supply_units > 0 ? run.exposure.inventory_cash / run.exposure.supply_units : 0;
  if (run.exposure.shortage_p50 > 0) {
    rows.push({
      opportunity_type: 'inventory_replenishment',
      title: 'Protect scoped availability',
      summary: `${round(run.exposure.shortage_p50)} p50 units are uncovered across the forecast horizon.`,
      expected_contribution: { amount: round(run.exposure.shortage_p50 * marginPerUnit), currency: 'USD', metric: 'protected_margin' },
      urgency: run.exposure.shortage_p90 > run.exposure.supply_units ? 'critical' : 'high',
      confidence: 0.72,
      required_spend: { amount: round(run.exposure.shortage_p50 * unitCost), currency: 'USD', budget_type: 'inventory_otb' },
      capacity_requirements: { units: round(run.exposure.shortage_p50), receiving: true, supplier_capacity: true },
      alternatives: [{ key: 'transfer', label: 'Transfer inventory from a lower-velocity scope' }, { key: 'hold', label: 'Hold and accept stockout exposure' }],
      conflicts: run.freshness.warning_count ? [{ type: 'data_freshness', count: run.freshness.warning_count }] : [],
      evidence: [{ kind: 'forecast_run', ref: run.id }, { kind: 'exposure', value: run.exposure }]
    });
  }
  if (run.share_gap.gap > 0) {
    rows.push({
      opportunity_type: 'share_growth',
      title: 'Close the local share gap',
      summary: `${round(run.share_gap.gap * 100)} share points remain between actual and target.`,
      expected_contribution: { amount: round(run.share_gap.revenue_white_space * 0.3), currency: 'USD', metric: 'gross_margin_white_space' },
      urgency: 'medium',
      confidence: 0.64,
      required_spend: { amount: round(run.share_gap.revenue_white_space * 0.08), currency: 'USD', budget_type: 'media' },
      capacity_requirements: { content_slots: 12, campaign_capacity: true },
      alternatives: [{ key: 'assortment', label: 'Close distribution gaps first' }, { key: 'media', label: 'Fund targeted demand generation' }],
      conflicts: [],
      evidence: [{ kind: 'market_share_gap', value: run.share_gap }, { kind: 'forecast_run', ref: run.id }]
    });
  }
  if (!rows.length) {
    rows.push({
      opportunity_type: 'monitor',
      title: 'Maintain the scoped plan',
      summary: 'No material inventory or share gap crosses the current opportunity threshold.',
      expected_contribution: { amount: 0, currency: 'USD', metric: 'incremental_contribution' },
      urgency: 'low', confidence: 0.5,
      required_spend: { amount: 0, currency: 'USD' },
      capacity_requirements: {}, alternatives: [{ key: 'reforecast', label: 'Refresh when new signals arrive' }], conflicts: [],
      evidence: [{ kind: 'forecast_run', ref: run.id }]
    });
  }
  return rows;
}

export function createShellForecastingDomain(store, operatorShells, signalsDomain, marketIntelligenceDomain) {
  return new ShellForecastingDomain(store, operatorShells, signalsDomain, marketIntelligenceDomain);
}
