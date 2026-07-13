import { createHash, randomUUID } from 'node:crypto';

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const round = value => Math.round(Number(value || 0) * 100) / 100;
const urgencyRank = Object.freeze({ critical: 4, high: 3, medium: 2, low: 1 });

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function hueFor(value) {
  const digest = createHash('sha256').update(String(value)).digest();
  return Math.round((digest.readUInt16BE(0) / 65535) * 330);
}

function delta(after = {}, before = {}) {
  return Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(after)])]
    .map(key => [key, round(Number(after[key] || 0) - Number(before[key] || 0))]));
}

function decodeOnboarding(row) {
  return row ? { ...row, blueprint: decode(row.blueprint, {}), warnings: decode(row.warnings, []), commit_result: decode(row.commit_result, null) } : null;
}

function decodeBudgetScenario(row) {
  return row ? { ...row, preview: decode(row.preview, {}), commit_result: decode(row.commit_result, null) } : null;
}

function decodeSandbox(row) {
  return row ? { ...row, baseline: decode(row.baseline, {}), levers: decode(row.levers, {}), assumptions: decode(row.assumptions, []), results: decode(row.results, {}), affected_agents: decode(row.affected_agents, []), proposal_set: decode(row.proposal_set, null), source: decode(row.source, {}) } : null;
}

export class LovableWorkspacesDomain {
  constructor(store, dependencies) {
    this.store = store;
    this.db = store.db;
    Object.assign(this, dependencies);
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_onboarding_plans (
        id TEXT PRIMARY KEY, mode TEXT NOT NULL, status TEXT NOT NULL, name TEXT NOT NULL,
        blueprint TEXT NOT NULL, warnings TEXT NOT NULL, commit_result TEXT,
        actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS budget_reallocation_scenarios (
        id TEXT PRIMARY KEY, source_account_id TEXT NOT NULL, target_account_id TEXT NOT NULL,
        amount REAL NOT NULL, status TEXT NOT NULL, preview TEXT NOT NULL, commit_result TEXT,
        actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS commercial_sandbox_scenarios (
        id TEXT PRIMARY KEY, parent_scenario_id TEXT, name TEXT NOT NULL, as_of TEXT NOT NULL,
        status TEXT NOT NULL, baseline TEXT NOT NULL, levers TEXT NOT NULL, assumptions TEXT NOT NULL,
        results TEXT NOT NULL, affected_agents TEXT NOT NULL, proposal_set TEXT, truth_class TEXT NOT NULL,
        source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_onboarding_plans_status ON agent_onboarding_plans(status, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_budget_reallocation_status ON budget_reallocation_scenarios(status, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_commercial_sandbox_parent ON commercial_sandbox_scenarios(parent_scenario_id, created_at DESC);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.lovable-agent-workspaces.v1',
      workspaces: ['agent_operating_room', 'guided_onboarding', 'identity_scope_map', 'council_decision_room', 'budget_spend_cockpit', 'scenario_sandbox', 'business_outcome_story'],
      operating_room_controls: ['compare', 'constrain', 'approve', 'pause', 'resume', 'replay', 'clone', 'reassign', 'retire'],
      claim_classes: ['verified_fact', 'assumption', 'agent_recommendation', 'committed_action', 'external_receipt', 'measured_outcome'],
      design_semantics: { hue: 'identity', motion: 'activity', intensity: 'priority' },
      safety: { external_writes_default: 0, authority_bypass: false, budget_reallocation_requires_explicit_commit: true, human_gate_project_blocker: false }
    };
  }

  identityScopeMap() {
    const shells = this.operatorShells.listShells({ limit: 2000 }).shells;
    const rules = this.authorityCapital.rules({ limit: 5000 }).rules;
    const accounts = this.authorityCapital.accounts({ limit: 5000 }).accounts;
    const opportunities = this.shellForecasting.opportunities({ limit: 5000 }).opportunities;
    const inbox = this.actionInbox.items({ limit: 5000 }).items;
    const forecasts = this.shellForecasting.runs({ limit: 5000 }).runs;
    const retirements = this.economics.retirements().retirements;
    const cards = shells.map(shell => {
      const resolved = this.operatorShells.resolveScope(shell.id).resolved_scope || { scopes: [], intersection_key: '' };
      const shellOpportunities = opportunities.filter(row => row.shell_id === shell.id);
      const currentAction = inbox.filter(row => row.shell_id === shell.id && !['rejected', 'cancelled', 'undone', 'superseded'].includes(row.status))
        .sort((a, b) => (urgencyRank[b.urgency] || 0) - (urgencyRank[a.urgency] || 0))[0] || null;
      const latestForecast = forecasts.find(row => row.shell_id === shell.id) || null;
      const highest = Math.max(0, ...shellOpportunities.map(row => Number(row.rank_score || 0)));
      const priority = currentAction?.urgency || (highest > 40000 ? 'high' : highest > 10000 ? 'medium' : 'low');
      const shellAccounts = accounts.filter(row => row.shell_id === shell.id);
      return {
        id: shell.id,
        agent_id: shell.registry_agent_id,
        name: shell.name,
        archetype: shell.archetype,
        mandate: shell.mission,
        status: shell.status,
        autonomy_mode: shell.autonomy_mode,
        authority: rules.filter(row => row.shell_id === shell.id).map(row => ({ action_type: row.action_type, mode: row.mode, thresholds: row.thresholds })),
        confidence: Number(latestForecast?.uncertainty?.confidence ?? shellOpportunities[0]?.confidence ?? 0),
        priority,
        current_action: currentAction ? { id: currentAction.id, action_type: currentAction.action_type, status: currentAction.status, urgency: currentAction.urgency } : null,
        scope: resolved,
        budget: shellAccounts.reduce((summary, account) => ({
          allocated: round(summary.allocated + account.balances.allocated),
          remaining: round(summary.remaining + account.balances.remaining)
        }), { allocated: 0, remaining: 0 }),
        visual: {
          hue: hueFor(shell.registry_agent_id),
          motion: shell.status === 'active' && currentAction ? 'flowing' : shell.status === 'active' ? 'breathing' : shell.status === 'paused' ? 'still' : 'dormant',
          intensity: priority,
          accessible_label: `${shell.name}, ${shell.status}, ${priority} priority${currentAction ? `, working on ${currentAction.action_type}` : ''}`
        }
      };
    });
    const lattice = this.operatorShells.validateLattice();
    const councils = this.councils.councils({ limit: 500 }).councils.map(council => ({
      id: council.id, name: council.name, type: council.council_type, chair_shell_id: council.chair_shell_id,
      member_shell_ids: council.member_shell_ids, scope_keys: council.scope_keys
    }));
    return {
      ok: true,
      cards,
      hierarchy: {
        scopes: this.operatorShells.listScopes({ active: true, limit: 5000 }).scopes,
        councils,
        leaf_shell_ids: cards.filter(card => !councils.some(council => council.chair_shell_id === card.id)).map(card => card.id)
      },
      overlaps: lattice.duplicate_ownership || lattice.duplicateOwnership || [],
      gaps: lattice.uncovered_scope || lattice.uncoveredScope || lattice.gaps || [],
      conflicts: lattice.conflicting_authority || lattice.conflictingAuthority || [],
      handoffs: retirements.map(row => ({ from_shell_id: row.shell_id, to_shell_id: row.successor_shell_id, status: row.status, memory_refs: row.memory_transfer?.reference_count || 0 })),
      legend: this.contract().design_semantics
    };
  }

  operatingRooms() {
    return { ok: true, rooms: this.identityScopeMap().cards.map(card => ({ shell_id: card.id, name: card.name, status: card.status, priority: card.priority, current_action: card.current_action })) };
  }

  operatingRoom(shellId) {
    const shellResult = this.operatorShells.getShell(shellId);
    if (!shellResult.ok) return shellResult;
    const { shell, resolved_scope } = shellResult;
    const market = this.market.briefings({ shell_id: shellId }).briefings[0] || null;
    const forecasts = this.shellForecasting.runs({ shell_id: shellId, limit: 100 }).runs;
    const opportunities = this.shellForecasting.opportunities({ shell_id: shellId, limit: 100 }).opportunities;
    const proposals = this.proposalPacks.packs({ shell_id: shellId, limit: 100 }).packs;
    const inbox = this.actionInbox.items({ shell_id: shellId, limit: 100 }).items;
    const runs = this.actionContracts.runs({ shell_id: shellId, limit: 100 }).runs;
    const outcomes = this.outcomes.outcomes({ shell_id: shellId, limit: 100 }).outcomes;
    const scorecards = this.outcomes.scorecards({ shell_id: shellId, limit: 100 }).scorecards;
    const briefs = this.dailyBriefs.briefs({ shell_id: shellId, limit: 10 }).briefs;
    const budgets = this.authorityCapital.accounts({ shell_id: shellId, limit: 100 }).accounts;
    const authority = this.authorityCapital.rules({ shell_id: shellId, limit: 100 }).rules;
    const economics = this.economics.scorecards({ shell_id: shellId }).scorecards;
    const facts = (market?.facts || []).map(row => ({ claim_class: 'verified_fact', truth_class: row.truth_class, id: row.id, text: `${row.fact_type}: ${row.subject_key}`, evidence: row.provenance }));
    const assumptions = forecasts.flatMap(row => (row.assumptions || []).map((assumption, index) => ({ claim_class: 'assumption', truth_class: row.truth_class, id: `${row.id}:assumption:${index + 1}`, text: typeof assumption === 'string' ? assumption : JSON.stringify(assumption), evidence: [{ kind: 'shell_forecast', ref: row.id }] })));
    const recommendations = [
      ...opportunities.map(row => ({ claim_class: 'agent_recommendation', truth_class: row.truth_class, id: row.id, text: row.title, value: row.expected_contribution, confidence: row.confidence })),
      ...proposals.map(row => ({ claim_class: 'agent_recommendation', truth_class: row.truth_class, id: row.id, text: `${row.proposal_type} proposal`, value: row.expected_value, confidence: 1 - Number(row.operating_factors?.risk_score || 0) }))
    ];
    const committed = inbox.filter(row => ['approved', 'acknowledged', 'partial', 'undone'].includes(row.status)).map(row => ({ claim_class: 'committed_action', truth_class: row.truth_class, id: row.id, text: `${row.action_type}: ${row.status}`, spend: row.budget?.required_spend || 0 }));
    const receipts = runs.flatMap(run => this.actionContracts.receipts({ run_id: run.id, limit: 100 }).receipts.map(receipt => ({ claim_class: 'external_receipt', truth_class: run.truth_class, id: receipt.id, text: `${run.contract_id}: ${receipt.receipt_type}`, acknowledged_write: receipt.acknowledged_write ?? run.external_writes > 0, external_writes: run.external_writes, evidence: receipt.evidence })));
    const measured = outcomes.map(row => ({ claim_class: 'measured_outcome', truth_class: row.truth_class, id: row.id, text: row.attribution?.summary || `${row.scope_key} outcome`, realized: row.realized, caveats: row.caveats }));
    return {
      ok: true,
      shell,
      resolved_scope,
      state: { status: shell.status, authority, budgets, current_brief: briefs[0] || null, forecasts, opportunities, proposals, inbox, scorecards, economics },
      evidence_lanes: { facts, assumptions, recommendations, committed_actions: committed, acknowledged_writes: receipts, measured_outcomes: measured },
      controls: this.contract().operating_room_controls,
      truth_notice: 'Evidence class describes what a claim is; truth_class describes its maturity. Fixture proof is never production evidence.'
    };
  }

  control(shellId, input = {}) {
    const action = required(input.action, 'action');
    const actor = input.actor || 'local_operator';
    if (action === 'compare') {
      const ids = [shellId, ...(input.shell_ids || input.shellIds || [])];
      return { ok: true, action, comparison: [...new Set(ids)].map(id => this.operatingRoom(id)).filter(row => row.ok).map(room => ({ shell_id: room.shell.id, name: room.shell.name, scope: room.resolved_scope.intersection_key, status: room.shell.status, autonomy_mode: room.shell.autonomy_mode, budget_remaining: room.state.budgets.reduce((total, account) => total + account.balances.remaining, 0), recommendations: room.evidence_lanes.recommendations.length, outcomes: room.evidence_lanes.measured_outcomes.length })) };
    }
    if (action === 'constrain') return { ok: true, action, ...this.authorityCapital.saveRule({ ...(input.rule || input), shell_id: shellId, actor }) };
    if (action === 'approve') return { ok: true, action, ...this.actionInbox.act(required(input.item_id || input.itemId, 'item_id'), { action: 'approve', reason: input.reason || 'Approved from agent operating room', actor }) };
    if (action === 'pause') return { ok: true, action, ...this.operatorShells.changeShellStatus(shellId, 'paused', { actor, reason: input.reason || 'Paused from agent operating room' }) };
    if (action === 'resume') return { ok: true, action, ...this.operatorShells.changeShellStatus(shellId, 'active', { actor, reason: input.reason || 'Resumed from agent operating room' }) };
    if (action === 'clone') return { ok: true, action, ...this.operatorShells.cloneShell(shellId, { ...(input.shell || {}), actor }) };
    if (action === 'reassign') {
      const current = this.operatorShells.getShell(shellId);
      if (!current.ok) return current;
      return { ok: true, action, ...this.operatorShells.upsertShell({ ...current.shell, scope_selectors: input.scope_selectors || input.scopeSelectors, source: { ...current.shell.source, reassigned_from_version: current.shell.version, reason: input.reason || '' }, actor }) };
    }
    if (action === 'replay') return { ok: true, action, ...this.autonomyStages.replay({ ...(input.replay || input), actor }) };
    if (action === 'retire') return { ok: true, action, ...this.economics.retire({ ...(input.retirement || input), shell_id: shellId, actor }) };
    throw new Error(`unsupported operating-room action: ${action}`);
  }

  previewOnboarding(input = {}) {
    const mode = required(input.mode || 'demo', 'mode');
    if (!['demo', 'empty', 'import_preview'].includes(mode)) throw new Error(`unsupported onboarding mode: ${mode}`);
    const id = String(input.id || '').trim() || makeId('onboarding');
    const sourceBlueprint = input.blueprint || {};
    const blueprint = mode === 'demo' ? {
      business: { name: input.business_name || 'Northstar Outfitters', type: 'retail_distribution_fixture' },
      scopes: sourceBlueprint.scopes || [{ dimension: 'portfolio', scope_key: 'portfolio:northstar-all', name: 'Northstar portfolio' }, { dimension: 'geography', scope_key: 'geo:west', name: 'West' }, { dimension: 'geography', scope_key: 'geo:northeast', name: 'Northeast' }, { dimension: 'brand', scope_key: 'brand:summit-track', name: 'Summit Track' }],
      agents: sourceBlueprint.agents || [{ name: 'Atlas', archetype: 'portfolio', autonomy_mode: 'recommend' }, { name: 'Cascadia', archetype: 'geography', autonomy_mode: 'recommend' }, { name: 'Beacon', archetype: 'geography', autonomy_mode: 'recommend' }, { name: 'Summit', archetype: 'brand', autonomy_mode: 'recommend' }],
      councils: sourceBlueprint.councils || [{ name: 'Atlas Portfolio Council', type: 'portfolio', members: ['Cascadia', 'Beacon', 'Summit'] }],
      credentials_required: false
    } : mode === 'empty' ? {
      business: { name: input.business_name || 'My retail business', type: input.business_type || 'retail_distribution' },
      scopes: sourceBlueprint.scopes || [{ dimension: 'portfolio', scope_key: 'portfolio:all', name: 'Entire business' }],
      agents: sourceBlueprint.agents || [{ name: 'Portfolio Operator', archetype: 'portfolio', autonomy_mode: 'recommend' }],
      councils: sourceBlueprint.councils || [], credentials_required: false
    } : {
      business: sourceBlueprint.business || { name: input.business_name || 'Imported business preview', type: 'retail_distribution' },
      scopes: sourceBlueprint.scopes || [], agents: sourceBlueprint.agents || [], councils: sourceBlueprint.councils || [], credentials_required: false,
      import_source: { kind: input.import_kind || 'inline_preview', external_connection: false }
    };
    const dimensions = [...new Set(blueprint.scopes.map(scope => scope.dimension))];
    const cartesian = dimensions.reduce((total, dimension) => total * Math.max(1, blueprint.scopes.filter(scope => scope.dimension === dimension).length), 1);
    const selectors = blueprint.agents.map(agent => JSON.stringify(agent.scope_keys || agent.scope_ids || []));
    const warnings = [
      ...(cartesian > Math.max(12, blueprint.agents.length * 3) ? [{ code: 'cartesian_explosion', severity: 'high', message: `${cartesian} possible scope intersections exceed the proposed sparse team.` }] : []),
      ...(selectors.some((selector, index) => selector !== '[]' && selectors.indexOf(selector) !== index) ? [{ code: 'overlap', severity: 'medium', message: 'Two proposed agents own the same explicit scope selector.' }] : []),
      ...(dimensions.filter(dimension => !blueprint.agents.some(agent => agent.archetype === dimension || agent.scope_dimensions?.includes(dimension))).map(dimension => ({ code: 'uncovered_scope', severity: 'medium', message: `${dimension} is present but has no dedicated Shell; the portfolio Shell remains accountable.` }))),
      ...(blueprint.agents.filter(agent => ['execute_bounded', 'approval_required'].includes(agent.autonomy_mode)).map(agent => ({ code: 'unsafe_authority', severity: 'high', message: `${agent.name} requests execution authority during onboarding; preview keeps recommend-only authority.` }))),
      ...(!blueprint.scopes.length || !blueprint.agents.length ? [{ code: 'missing_data', severity: 'high', message: 'At least one business scope and one accountable agent are required before commit.' }] : [])
    ];
    const timestamp = nowIso();
    this.db.prepare(`INSERT INTO agent_onboarding_plans(id,mode,status,name,blueprint,warnings,commit_result,actor,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET mode=excluded.mode,status='preview',name=excluded.name,blueprint=excluded.blueprint,warnings=excluded.warnings,commit_result=NULL,actor=excluded.actor,updated_at=excluded.updated_at`)
      .run(id, mode, 'preview', input.name || `${blueprint.business.name} onboarding`, encode(blueprint), encode(warnings), null, input.actor || 'local_operator', timestamp, timestamp);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'onboarding.previewed', objectType: 'agent_onboarding_plan', objectId: id, summary: `${mode} / ${blueprint.agents.length} agents / ${warnings.length} warnings`, payload: { mode, warnings, external_credentials: false } });
    return { ok: true, plan: this.getOnboarding(id).plan };
  }

  onboardingPlans() { return { ok: true, plans: this.db.prepare('SELECT * FROM agent_onboarding_plans ORDER BY updated_at DESC').all().map(decodeOnboarding) }; }
  getOnboarding(id) { const plan = decodeOnboarding(this.db.prepare('SELECT * FROM agent_onboarding_plans WHERE id=?').get(id)); return plan ? { ok: true, plan } : { ok: false, error_code: 'onboarding_plan_not_found', message: id }; }

  markOnboardingCommitted(id, result, actor = 'local_operator') {
    const current = this.getOnboarding(id);
    if (!current.ok) return current;
    if (current.plan.status === 'committed') return { ok: true, replayed: true, plan: current.plan, first_daily_brief: current.plan.commit_result?.first_daily_brief || null };
    if (!current.plan.blueprint.scopes.length || !current.plan.blueprint.agents.length) throw new Error('onboarding plan cannot commit until scopes and agents exist');
    const commitResult = { ...result, authority_default: 'recommend', external_credentials: false, external_writes: 0, committed_at: nowIso() };
    this.db.prepare('UPDATE agent_onboarding_plans SET status=?,commit_result=?,actor=?,updated_at=? WHERE id=?').run('committed', encode(commitResult), actor, nowIso(), id);
    this.store.audit({ actor, action: 'onboarding.committed', objectType: 'agent_onboarding_plan', objectId: id, summary: `${current.plan.mode} onboarding committed`, payload: commitResult });
    return { ok: true, replayed: false, plan: this.getOnboarding(id).plan, first_daily_brief: commitResult.first_daily_brief || null };
  }

  councilDecisionRooms() {
    return { ok: true, rooms: this.councils.sessions({ limit: 500 }).sessions.map(session => this.councilDecisionRoom(session.id).room) };
  }

  councilDecisionRoom(sessionId) {
    const result = this.councils.getSession(sessionId);
    if (!result.ok) return result;
    const session = result.session;
    const scenarios = this.capitalAllocation.scenarios({ council_session_id: sessionId, limit: 500 }).scenarios;
    const rows = session.child_proposals.map(proposal => ({
      proposal_pack_id: proposal.id, shell_id: proposal.shell_id, proposal_type: proposal.proposal_type,
      expected_value: proposal.expected_value?.net_expected_value || proposal.expected_value?.amount || 0,
      spend: proposal.budget?.required_spend || 0, risk: proposal.operating_factors?.risk_score || 0,
      inventory: proposal.operating_factors?.inventory_claims || [], scope: proposal.scope_key,
      confidence: 1 - Number(proposal.operating_factors?.risk_score || 0),
      conflicts: session.conflicts.filter(conflict => JSON.stringify(conflict.evidence).includes(proposal.id)),
      selected: session.consensus.selected_proposal_pack_ids?.includes(proposal.id) || false,
      rejection: session.rejected_alternatives.find(item => item.proposal_pack_id === proposal.id) || null
    }));
    const diffs = scenarios.filter(scenario => scenario.parent_scenario_id).map(scenario => {
      const parent = scenarios.find(candidate => candidate.id === scenario.parent_scenario_id) || this.capitalAllocation.get(scenario.parent_scenario_id).scenario;
      const before = new Set(parent?.selected_proposals.map(row => row.proposal_pack_id) || []);
      const after = new Set(scenario.selected_proposals.map(row => row.proposal_pack_id));
      return { scenario_id: scenario.id, parent_scenario_id: scenario.parent_scenario_id, added: [...after].filter(id => !before.has(id)), removed: [...before].filter(id => !after.has(id)), summary_delta: delta(scenario.summary, parent?.summary || {}) };
    });
    return { ok: true, room: { session, comparison: rows, scenarios, scenario_diffs: diffs, durable_record: { consensus: session.consensus, dissent: session.dissent, selected_plan: session.selected_actions, rejected_alternatives: session.rejected_alternatives }, export: { media_type: 'application/json', contract: 'hapa.council-decision-room.v1', session_id: session.id } } };
  }

  branchCouncilScenario(sessionId, input = {}) {
    const parentId = required(input.parent_scenario_id || input.parentScenarioId, 'parent_scenario_id');
    const parent = this.capitalAllocation.get(parentId);
    if (!parent.ok) return parent;
    if (parent.scenario.council_session_id !== sessionId) throw new Error('parent scenario does not belong to this council session');
    const scenario = this.capitalAllocation.solve({
      id: input.id || makeId('allocation_scenario'), parent_scenario_id: parentId, council_session_id: sessionId,
      name: input.name || `${parent.scenario.name} constraint branch`,
      hard_constraints: { ...parent.scenario.hard_constraints, ...(input.hard_constraints || input.hardConstraints || {}) },
      soft_goals: { ...parent.scenario.soft_goals, ...(input.soft_goals || input.softGoals || {}) },
      scenario_weights: { ...parent.scenario.scenario_weights, ...(input.scenario_weights || input.scenarioWeights || {}) },
      reserved_commitments: input.reserved_commitments || input.reservedCommitments || parent.scenario.reserved_commitments,
      manual_changes: input.manual_changes || input.manualChanges || {}, truth_class: parent.scenario.truth_class,
      source: { interface: 'council_decision_room', changed_constraints: input.hard_constraints || input.hardConstraints || {} }, actor: input.actor || 'local_operator'
    }).scenario;
    return { ok: true, scenario, diff: this.councilDecisionRoom(sessionId).room.scenario_diffs.find(row => row.scenario_id === scenario.id) };
  }

  budgetCockpit() {
    const accounts = this.authorityCapital.accounts({ limit: 5000 }).accounts;
    const proposals = this.proposalPacks.packs({ limit: 5000 }).packs;
    const byShell = new Map(this.operatorShells.listShells({ limit: 2000 }).shells.map(shell => [shell.id, shell]));
    const rows = accounts.map(account => {
      const related = proposals.filter(proposal => proposal.shell_id === account.shell_id && (!proposal.budget?.account_id || proposal.budget.account_id === account.id));
      return {
        account_id: account.id, shell_id: account.shell_id, agent: byShell.get(account.shell_id)?.name || account.shell_id,
        portfolio: byShell.get(account.shell_id)?.archetype === 'portfolio', budget_type: account.budget_type,
        period: { start: account.period_start, end: account.period_end }, currency: account.currency,
        ...account.balances,
        expected_return: round(related.reduce((total, proposal) => total + Number(proposal.expected_value?.net_expected_value || 0), 0)),
        risk: round(related.reduce((total, proposal) => total + Number(proposal.operating_factors?.risk_score || 0), 0) / Math.max(1, related.length)),
        action_count: related.length
      };
    });
    const total = key => round(rows.reduce((sum, row) => sum + Number(row[key] || 0), 0));
    const alerts = rows.flatMap(row => [
      ...(row.remaining < 0 ? [{ code: 'overspend', severity: 'critical', account_id: row.account_id, action: 'freeze_new_commitments' }] : []),
      ...(row.allocated > 0 && row.remaining / row.allocated < 0.1 ? [{ code: 'low_remaining', severity: 'high', account_id: row.account_id, action: 'preview_reallocation' }] : []),
      ...(row.risk > 0.5 ? [{ code: 'high_expected_risk', severity: 'medium', account_id: row.account_id, action: 'inspect_proposals' }] : [])
    ]);
    return {
      ok: true, as_of: nowIso(), rows,
      portfolio: { allocated: total('allocated'), reserved: total('reserved'), committed: total('committed'), actual: total('actual'), released: total('released'), remaining: total('remaining'), expected_return: total('expected_return'), weighted_risk: round(rows.reduce((sum, row) => sum + row.risk * Math.max(1, row.allocated), 0) / Math.max(1, total('allocated'))) },
      alerts, authority_changed: false,
      reallocation_scenarios: this.db.prepare('SELECT * FROM budget_reallocation_scenarios ORDER BY updated_at DESC').all().map(decodeBudgetScenario)
    };
  }

  previewBudgetReallocation(input = {}) {
    const sourceId = required(input.source_account_id || input.sourceAccountId, 'source_account_id');
    const targetId = required(input.target_account_id || input.targetAccountId, 'target_account_id');
    if (sourceId === targetId) throw new Error('source and target accounts must differ');
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('amount must be greater than zero');
    const source = this.authorityCapital.account(sourceId); const target = this.authorityCapital.account(targetId);
    if (!source.ok || !target.ok) throw new Error('source or target budget account was not found');
    const conflicts = [
      ...(source.account.currency !== target.account.currency ? [{ code: 'currency_mismatch', severity: 'critical' }] : []),
      ...(source.account.period_start !== target.account.period_start || source.account.period_end !== target.account.period_end ? [{ code: 'period_mismatch', severity: 'high' }] : []),
      ...(source.account.balances.remaining < amount ? [{ code: 'insufficient_remaining', severity: 'critical', available: source.account.balances.remaining, requested: amount }] : [])
    ];
    const preview = {
      source_before: source.account.balances, target_before: target.account.balances,
      source_after: { ...source.account.balances, allocated: round(source.account.balances.allocated - amount), remaining: round(source.account.balances.remaining - amount) },
      target_after: { ...target.account.balances, allocated: round(target.account.balances.allocated + amount), remaining: round(target.account.balances.remaining + amount) },
      conflicts, downstream: { affected_shell_ids: [...new Set([source.account.shell_id, target.account.shell_id])], affected_budget_types: [...new Set([source.account.budget_type, target.account.budget_type])] },
      authority_changed: false, commit_allowed: conflicts.length === 0
    };
    const id = String(input.id || '').trim() || makeId('budget_reallocation'); const timestamp = nowIso();
    this.db.prepare('INSERT INTO budget_reallocation_scenarios(id,source_account_id,target_account_id,amount,status,preview,commit_result,actor,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run(id, sourceId, targetId, amount, 'preview', encode(preview), null, input.actor || 'local_operator', timestamp, timestamp);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'agent_budget.reallocation_previewed', objectType: 'budget_reallocation_scenario', objectId: id, summary: `${sourceId} -> ${targetId} / ${amount}`, payload: { conflicts, authority_changed: false } });
    return { ok: true, scenario: decodeBudgetScenario(this.db.prepare('SELECT * FROM budget_reallocation_scenarios WHERE id=?').get(id)) };
  }

  commitBudgetReallocation(id, input = {}) {
    const scenario = decodeBudgetScenario(this.db.prepare('SELECT * FROM budget_reallocation_scenarios WHERE id=?').get(id));
    if (!scenario) return { ok: false, error_code: 'budget_reallocation_not_found', message: id };
    if (scenario.status === 'committed') return { ok: true, replayed: true, scenario };
    if (input.approved !== true) throw new Error('approved=true is required to commit a budget reallocation');
    if (!scenario.preview.commit_allowed) throw new Error('budget reallocation has unresolved conflicts');
    const source = this.authorityCapital.account(scenario.source_account_id).account;
    const target = this.authorityCapital.account(scenario.target_account_id).account;
    if (source.balances.remaining < scenario.amount) throw new Error('source remaining budget changed and is now insufficient');
    const timestamp = nowIso();
    let commitResult;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('UPDATE agent_budget_accounts SET allocated_amount=allocated_amount-?,updated_at=? WHERE id=?').run(scenario.amount, timestamp, source.id);
      this.db.prepare('UPDATE agent_budget_accounts SET allocated_amount=allocated_amount+?,updated_at=? WHERE id=?').run(scenario.amount, timestamp, target.id);
      commitResult = { source: this.authorityCapital.account(source.id).account.balances, target: this.authorityCapital.account(target.id).account.balances, authority_changed: false, external_writes: 0, approved_by: input.actor || 'local_operator', committed_at: timestamp };
      this.db.prepare('UPDATE budget_reallocation_scenarios SET status=?,commit_result=?,actor=?,updated_at=? WHERE id=?').run('committed', encode(commitResult), input.actor || 'local_operator', timestamp, id);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    this.store.audit({ actor: input.actor || 'local_operator', action: 'agent_budget.reallocation_committed', objectType: 'budget_reallocation_scenario', objectId: id, summary: `${scenario.source_account_id} -> ${scenario.target_account_id} / ${scenario.amount}`, payload: commitResult });
    return { ok: true, replayed: false, scenario: decodeBudgetScenario(this.db.prepare('SELECT * FROM budget_reallocation_scenarios WHERE id=?').get(id)) };
  }

  sandboxScenarios() { return { ok: true, scenarios: this.db.prepare('SELECT * FROM commercial_sandbox_scenarios ORDER BY created_at DESC').all().map(decodeSandbox) }; }

  branchSandbox(input = {}) {
    const parentId = input.parent_scenario_id || input.parentScenarioId || null;
    const parent = parentId ? decodeSandbox(this.db.prepare('SELECT * FROM commercial_sandbox_scenarios WHERE id=?').get(parentId)) : null;
    if (parentId && !parent) throw new Error('parent_scenario_id was not found');
    const levers = { demand: 0, price: 0, promotion: 0, media: 0, assortment: 0, inventory: 0, lead_time: 0, budget: 0, ...(input.levers || {}) };
    for (const [key, value] of Object.entries(levers)) if (!Number.isFinite(Number(value)) || Number(value) < -0.95 || Number(value) > 5) throw new Error(`${key} lever must be between -0.95 and 5`);
    const latestForecasts = this.shellForecasting.runs({ limit: 5000 }).runs.filter((row, index, all) => all.findIndex(candidate => candidate.shell_id === row.shell_id) === index);
    const proposals = this.proposalPacks.packs({ limit: 5000 }).packs;
    const baseline = parent?.results || input.baseline || {
      forecast: round(latestForecasts.reduce((sum, row) => sum + Number(row.forecast?.totals?.p50 || 0), 0)),
      contribution: round(proposals.reduce((sum, row) => sum + Number(row.expected_value?.net_expected_value || 0), 0)),
      service: 0.91, inventory: round(latestForecasts.reduce((sum, row) => sum + Number(row.exposure?.inventory_units || 0), 0)),
      cash: round(proposals.reduce((sum, row) => sum - Number(row.budget?.required_spend || 0), 0)),
      spend: round(proposals.reduce((sum, row) => sum + Number(row.budget?.required_spend || 0), 0)), risk: 0.28
    };
    const demandFactor = 1 + Number(levers.demand) + Number(levers.promotion) * 0.18 + Number(levers.media) * 0.12 + Number(levers.assortment) * 0.08;
    const priceFactor = 1 + Number(levers.price); const inventoryFactor = 1 + Number(levers.inventory); const budgetFactor = 1 + Number(levers.budget);
    const results = {
      forecast: round(baseline.forecast * demandFactor),
      contribution: round(baseline.contribution * demandFactor * priceFactor - baseline.spend * Number(levers.media) * 0.25),
      service: round(Math.max(0, Math.min(1, Number(baseline.service || 0) + Number(levers.inventory) * 0.12 - Number(levers.lead_time) * 0.08))),
      inventory: round(baseline.inventory * inventoryFactor - baseline.forecast * Number(levers.demand) * 0.2),
      cash: round(baseline.cash - baseline.spend * Number(levers.budget) - baseline.inventory * Number(levers.inventory)),
      spend: round(baseline.spend * budgetFactor + baseline.spend * Number(levers.media) * 0.25 + baseline.spend * Number(levers.promotion) * 0.2),
      risk: round(Math.max(0, Math.min(1, Number(baseline.risk || 0) + Math.abs(Number(levers.demand)) * 0.08 + Math.abs(Number(levers.price)) * 0.1 + Math.max(0, Number(levers.lead_time)) * 0.12)))
    };
    const affected = input.affected_agents || input.affectedAgents || this.identityScopeMap().cards.filter(card => Object.values(levers).some(value => Number(value) !== 0)).map(card => card.id);
    const id = String(input.id || '').trim() || makeId('sandbox_scenario'); const timestamp = nowIso();
    const row = { id, parent_scenario_id: parentId, name: input.name || `Commercial scenario ${timestamp}`, as_of: input.as_of || input.asOf || timestamp, status: 'modeled', baseline, levers, assumptions: input.assumptions || ['Lever effects are deterministic fixture-model coefficients.', 'No external system is written and no authority is granted.'], results, affected_agents: affected, proposal_set: null, truth_class: input.truth_class || input.truthClass || 'fixture_proof', source: input.source || {}, actor: input.actor || 'local_operator', created_at: timestamp, updated_at: timestamp };
    this.db.prepare('INSERT INTO commercial_sandbox_scenarios(id,parent_scenario_id,name,as_of,status,baseline,levers,assumptions,results,affected_agents,proposal_set,truth_class,source,actor,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(row.id,row.parent_scenario_id,row.name,row.as_of,row.status,encode(row.baseline),encode(row.levers),encode(row.assumptions),encode(row.results),encode(row.affected_agents),null,row.truth_class,encode(row.source),row.actor,row.created_at,row.updated_at);
    this.store.audit({ actor: row.actor, action: 'commercial_sandbox.branched', objectType: 'commercial_sandbox_scenario', objectId: id, summary: `${row.name} / ${row.affected_agents.length} agents`, payload: { parent_scenario_id: parentId, levers, result_delta: delta(results, baseline), external_writes: 0 } });
    return { ok: true, scenario: decodeSandbox(this.db.prepare('SELECT * FROM commercial_sandbox_scenarios WHERE id=?').get(id)), comparison: { baseline, results, delta: delta(results, baseline) }, governance: { authority_bypass: false, action_gate: 'required', external_writes: 0 } };
  }

  promoteSandbox(id, input = {}) {
    const scenario = decodeSandbox(this.db.prepare('SELECT * FROM commercial_sandbox_scenarios WHERE id=?').get(id));
    if (!scenario) return { ok: false, error_code: 'sandbox_scenario_not_found', message: id };
    if (scenario.proposal_set) return { ok: true, replayed: true, scenario };
    const proposalSet = {
      id: input.proposal_set_id || input.proposalSetId || makeId('proposal_set'),
      status: 'draft_pending_authority', source_scenario_id: id,
      affected_shell_ids: scenario.affected_agents,
      proposed_actions: input.proposed_actions || input.proposedActions || Object.entries(scenario.levers).filter(([, value]) => Number(value) !== 0).map(([lever, change]) => ({ lever, change, disposition: 'recommend' })),
      gates: { authority_evaluation: 'required', action_contract: 'required', budget_commitment: 'required', external_write: 'not_permitted' },
      external_writes: 0
    };
    this.db.prepare('UPDATE commercial_sandbox_scenarios SET status=?,proposal_set=?,actor=?,updated_at=? WHERE id=?').run('proposal_set_draft', encode(proposalSet), input.actor || 'local_operator', nowIso(), id);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'commercial_sandbox.proposal_set_created', objectType: 'commercial_sandbox_scenario', objectId: id, summary: `${proposalSet.id} pending governed gates`, payload: proposalSet });
    return { ok: true, replayed: false, scenario: decodeSandbox(this.db.prepare('SELECT * FROM commercial_sandbox_scenarios WHERE id=?').get(id)) };
  }

  businessStories() {
    const proposals = this.proposalPacks.packs({ limit: 5000 }).packs;
    const inbox = this.actionInbox.items({ limit: 5000 }).items;
    const outcomes = this.outcomes.outcomes({ limit: 5000 }).outcomes;
    const scorecards = this.outcomes.scorecards({ limit: 5000 }).scorecards;
    const authorityRules = this.authorityCapital.rules({ limit: 5000 }).rules;
    const stories = proposals.map(proposal => {
      const item = inbox.find(row => row.proposal_pack_id === proposal.id) || null;
      const run = item?.action_run_id ? this.actionContracts.getRun(item.action_run_id) : null;
      const relatedOutcomes = outcomes.filter(row => row.proposal_pack_id === proposal.id || row.action_run_id === item?.action_run_id);
      const shellScorecards = scorecards.filter(row => row.shell_id === proposal.shell_id);
      const timeline = [
        { stage: 'situation', at: proposal.created_at, claim_class: 'verified_fact', ref: proposal.commercial_record_id, label: proposal.scope_key },
        { stage: 'proposal', at: proposal.created_at, claim_class: 'agent_recommendation', ref: proposal.id, label: `${proposal.proposal_type} / ${proposal.expected_value?.net_expected_value || 0} expected value` },
        ...(item ? [{ stage: 'approval', at: item.updated_at, claim_class: 'committed_action', ref: item.id, label: item.status }] : []),
        ...(run?.run ? [{ stage: 'action', at: run.run.updated_at, claim_class: 'committed_action', ref: run.run.id, label: `${run.run.status} / ${run.run.external_writes} external writes` }] : []),
        ...(run?.receipts || []).map(receipt => ({ stage: 'receipt', at: receipt.created_at, claim_class: 'external_receipt', ref: receipt.id, label: receipt.receipt_type })),
        ...relatedOutcomes.map(outcome => ({ stage: 'outcome', at: outcome.observed_at, claim_class: 'measured_outcome', ref: outcome.id, label: `${outcome.realized?.value || outcome.realized?.margin || 0} realized value` })),
        ...shellScorecards.slice(0, 1).map(card => ({ stage: 'postmortem', at: card.created_at, claim_class: 'measured_outcome', ref: card.id, label: `${card.metrics?.net_value || 0} net value` }))
      ];
      const realized = round(relatedOutcomes.reduce((sum, row) => sum + Number(row.realized?.value || row.realized?.margin || 0), 0));
      return {
        id: `story:${proposal.id}`, shell_id: proposal.shell_id, scope_key: proposal.scope_key,
        truth_class: proposal.truth_class, synthetic_demo: proposal.truth_class === 'fixture_proof', timeline,
        value: { expected: Number(proposal.expected_value?.net_expected_value || 0), realized, variance: round(realized - Number(proposal.expected_value?.net_expected_value || 0)), currency: proposal.expected_value?.currency || 'USD' },
        learning: {
          memory_changes: this.economics.retirements().retirements.filter(row => row.shell_id === proposal.shell_id || row.successor_shell_id === proposal.shell_id).map(row => row.memory_transfer),
          scorecard_changes: shellScorecards.map(row => ({ id: row.id, action_type: row.action_type, net_value: row.metrics?.net_value })),
          authority_changes: authorityRules.filter(row => row.shell_id === proposal.shell_id).map(row => ({ id: row.id, action_type: row.action_type, mode: row.mode, updated_at: row.updated_at }))
        }
      };
    });
    return { ok: true, stories, truth_notice: 'synthetic_demo=true means the full story is product-shape proof only; it is not production performance evidence.' };
  }
}

export function createLovableWorkspacesDomain(store, dependencies) {
  return new LovableWorkspacesDomain(store, dependencies);
}
