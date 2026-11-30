const state = {
  view: window.location.hash?.replace('#', '') || 'items',
  query: '',
  category: '',
  brand: '',
  status: '',
  selectedSku: '',
  selectedCardId: '',
  selectedCommerceSku: 'HCARD-AVATAR-RED-REAPER',
  selectedShellId: '',
  forecastMetric: 'demand_units',
  forecastGrain: 'category',
  forecastIncrement: 'weeks',
  forecastOverrideReason: 'planning adjustment',
  forecastOverrides: []
};

const ASSET_VERSION = '20260607-item-master-v8';
const VIEWS = ['agents', 'items', 'cardshop', 'board', 'cards', 'forecast', 'ops', 'docs'];
const FORECAST_OVERRIDE_STORAGE_KEY = 'hapaCatalogForecastOverrides:v1';
const FORECAST_INCREMENTS = [
  { key: 'days', label: 'Day' },
  { key: 'weeks', label: 'Week' },
  { key: 'months', label: 'Month' },
  { key: 'quarters', label: 'Quarter' },
  { key: 'years', label: 'Year' }
];
const FORECAST_METRICS = [
  { key: 'demand_units', label: 'Units', actual: 'Units sold', forecast: 'Projected units', format: 'number' },
  { key: 'revenue', label: 'Revenue', actual: 'Revenue sold', forecast: 'Projected revenue', format: 'money' },
  { key: 'cost', label: 'Cost / COGS', actual: 'Total cost', forecast: 'COGS', format: 'money' },
  { key: 'inventory', label: 'Inventory', actual: 'On hand', forecast: 'Projected on hand', format: 'number' },
  { key: 'supply', label: 'Supply', actual: 'Time-unit supply', forecast: 'Time-unit supply', format: 'decimal' },
  { key: 'on_order', label: 'On order', actual: 'On-order units', forecast: 'On-order units', format: 'number' }
];

const els = {
  skuChip: document.querySelector('#skuChip'),
  boardChip: document.querySelector('#boardChip'),
  forecastChip: document.querySelector('#forecastChip'),
  generatedAt: document.querySelector('#generatedAt'),
  githubLink: document.querySelector('#githubLink'),
  searchInput: document.querySelector('#searchInput'),
  categoryFilter: document.querySelector('#categoryFilter'),
  brandFilter: document.querySelector('#brandFilter'),
  statusFilter: document.querySelector('#statusFilter'),
  fixtureStats: document.querySelector('#fixtureStats'),
  listTitle: document.querySelector('#listTitle'),
  listMeta: document.querySelector('#listMeta'),
  list: document.querySelector('#list'),
  inspectorBadge: document.querySelector('#inspectorBadge'),
  inspectorBody: document.querySelector('#inspectorBody')
};

let demo = null;
let memoryForecastOverrides = [];

async function init() {
  if (!VIEWS.includes(state.view)) state.view = 'items';
  demo = await fetch(`demo-data.json?v=${ASSET_VERSION}`).then(response => response.json());
  state.forecastOverrides = loadForecastOverrides();
  state.selectedSku = demo.selected_item?.sku || displayItems().find(itemHasMarketFidelity)?.sku || demo.items[0]?.sku || '';
  state.selectedCardId = demo.hapa.cards[0]?.id || '';
  state.selectedShellId = demo.agent_network?.shells?.[0]?.id || '';
  els.githubLink.href = demo.repo.github_url;
  els.generatedAt.textContent = `Generated ${new Date(demo.generated_at).toLocaleString()}`;
  els.skuChip.textContent = `${demo.summary.skus} SKUs`;
  els.boardChip.textContent = `${demo.board.summary.done}/${demo.board.summary.total_tasks} cards`;
  els.forecastChip.textContent = `${demo.summary.forecast_runs} forecasts`;
  setOptions();
  renderFixtureStats();
  bindEvents();
  render();
}

function bindEvents() {
  els.searchInput.addEventListener('input', () => {
    state.query = els.searchInput.value.trim().toLowerCase();
    render();
  });
  [
    ['category', els.categoryFilter],
    ['brand', els.brandFilter],
    ['status', els.statusFilter]
  ].forEach(([key, element]) => {
    element.addEventListener('change', () => {
      state[key] = element.value;
      render();
    });
  });
  document.querySelectorAll('[data-view]').forEach(button => {
    button.classList.toggle('active', button.dataset.view === state.view);
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-view]').forEach(item => item.classList.remove('active'));
      button.classList.add('active');
      state.view = button.dataset.view;
      window.history.replaceState(null, '', `#${state.view}`);
      render();
    });
  });
}

function setOptions() {
  const optionSet = key => [...new Set(demo.items.map(item => item[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  setSelect(els.categoryFilter, 'All categories', optionSet('category'));
  setSelect(els.brandFilter, 'All brands', optionSet('brand'));
  setSelect(els.statusFilter, 'All states', optionSet('status'));
}

function setSelect(select, label, options) {
  select.innerHTML = [`<option value="">${escapeHtml(label)}</option>`, ...options.map(option => `<option value="${escapeAttribute(option)}">${escapeHtml(option)}</option>`)].join('');
}

function renderFixtureStats() {
  const diversity = demo.demo_fixture.diversity;
  els.fixtureStats.innerHTML = [
    metric('SKUs', diversity.count),
    metric('Categories', diversity.categories.length),
    metric('Brands', diversity.brands.length),
    metric('Suppliers', diversity.suppliers.length)
  ].join('');
}

function render() {
  if (state.view === 'agents') renderAgents();
  if (state.view === 'items') renderItems();
  if (state.view === 'cardshop') renderStaticCardShop();
  if (state.view === 'board') renderBoard();
  if (state.view === 'cards') renderCards();
  if (state.view === 'forecast') renderForecast();
  if (state.view === 'ops') renderOps();
  if (state.view === 'docs') renderDocs();
}

function renderAgents() {
  const network = demo.agent_network;
  const shells = network?.shells || [];
  const scopes = network?.scopes || [];
  const lattice = network?.lattice || { summary: {} };
  els.listTitle.textContent = 'Agent Network';
  els.listMeta.textContent = `${shells.length} Shells / ${scopes.length} scopes / fixture story`;
  els.list.className = 'list';
  els.list.innerHTML = [
    telemetry([
      ['Operators', shells.length],
      ['Active scopes', scopes.length],
      ['Coverage gaps', lattice.summary?.gaps || 0],
      ['Ranked opportunities', (network?.shell_opportunities || []).length]
    ]),
    renderStaticLovableDeck(network),
    ...shells.map(shell => `
      <article class="row ${shell.id === state.selectedShellId ? 'selected' : ''}" data-shell-id="${escapeAttribute(shell.id)}" role="button" tabindex="0">
        <div><strong>${escapeHtml(shell.name)}</strong><small>${escapeHtml(shell.archetype)} / ${escapeHtml(shell.mission)}</small></div>
        <span class="badge">${escapeHtml(shell.autonomy_mode)}</span>
      </article>
    `)
  ].join('');
  els.list.querySelectorAll('[data-shell-id]').forEach(row => row.addEventListener('click', () => {
    state.selectedShellId = row.dataset.shellId;
    renderAgents();
  }));
  els.list.querySelectorAll('[data-identity-shell-id]').forEach(card => card.addEventListener('click', () => {
    state.selectedShellId = card.dataset.identityShellId;
    renderAgents();
  }));
  const shell = shells.find(entry => entry.id === state.selectedShellId) || shells[0];
  const resolved = shell ? resolveStaticShellScope(shell, scopes) : { scopes: [], intersection_key: 'portfolio:*' };
  const commercial = (network?.commercial_records || []).filter(record => record.shell_id === shell?.id && ['opportunity', 'proposal'].includes(record.record_type));
  const inventory = shell ? staticInventoryForShell(shell, network) : [];
  const authorityRules = (network?.authority_rules || []).filter(rule => rule.shell_id === shell?.id);
  const budgetAccounts = (network?.budget_accounts || []).filter(account => account.shell_id === shell?.id);
  const signalDeliveries = (network?.signal_deliveries || []).filter(delivery => delivery.subscription.shell_id === shell?.id);
  const autonomyPrograms = (network?.autonomy_programs || []).filter(program => program.shell_id === shell?.id);
  const autonomyRuns = network?.autonomy_replays || [];
  const marketBriefing = (network?.market_briefings || []).find(briefing => briefing.shell_id === shell?.id);
  const shellForecasts = (network?.shell_forecasts || []).filter(run => run.shell_id === shell?.id);
  const latestForecast = shellForecasts[0];
  const forecastOpportunities = (network?.shell_opportunities || []).filter(opportunity => opportunity.shell_id === shell?.id);
  const forecastBacktests = (network?.shell_forecast_backtests || []).filter(backtest => shellForecasts.some(run => run.id === backtest.forecast_run_id));
  const actionRuns = (network?.action_runs || []).filter(run => run.shell_id === shell?.id);
  const actionReceipts = network?.action_receipts || [];
  const inventoryPlans = (network?.inventory_purchase_plans || []).filter(plan => plan.shell_id === shell?.id);
  const proposalPacks = (network?.commercial_proposal_packs || []).filter(pack => pack.shell_id === shell?.id);
  const councils = (network?.councils || []).filter(council => council.chair_shell_id === shell?.id || council.member_shell_ids.includes(shell?.id));
  const councilSessions = (network?.council_sessions || []).filter(session => councils.some(council => council.id === session.council_id));
  const allocationScenarios = (network?.capital_allocation_scenarios || []).filter(scenario => councilSessions.some(session => session.id === scenario.council_session_id));
  const scorecards = (network?.agent_scorecards || []).filter(scorecard => scorecard.shell_id === shell?.id);
  const autonomyEvaluations = network?.earned_autonomy_evaluations || [];
  const dailyBrief = (network?.daily_briefs || []).find(brief => brief.shell_id === shell?.id);
  const inboxItems = (network?.action_inbox || []).filter(item => item.shell_id === shell?.id);
  const digests = (network?.digests || []).filter(digest => digest.shell_id === shell?.id);
  const adapterProfiles = network?.retail_adapter_profiles || [];
  const logisticsExceptions = network?.logistics_exceptions || [];
  const sourcingEvents = (network?.sourcing_events || []).filter(event => event.shell_id === shell?.id);
  const marketplaceInstalls = (network?.marketplace_installs || []).filter(install => install.shell_id === shell?.id);
  const a2aTasks = (network?.a2a_tasks || []).filter(task => task.delegation.targetAgentId === shell?.registry_agent_id || task.delegation.clientAgentId === shell?.registry_agent_id);
  const federationArtifacts = (network?.federation_artifacts || []).filter(artifact => artifact.issuer_agent_id === shell?.registry_agent_id || artifact.recipient_agent_id === shell?.registry_agent_id);
  const federationBudgets = (network?.federation_budgets || []).filter(budget => budget.delegate_agent_id === shell?.registry_agent_id || budget.parent_shell_id === shell?.id);
  const federationActions = (network?.federation_actions || []).filter(action => action.delegate_agent_id === shell?.registry_agent_id || action.shell_id === shell?.id);
  const agentCosts = (network?.agent_costs || []).filter(cost => cost.shell_id === shell?.id);
  const economicScorecard = (network?.agent_economic_scorecards || []).find(card => card.shell_id === shell?.id);
  const retirement = (network?.agent_retirements || []).find(item => item.shell_id === shell?.id || item.successor_shell_id === shell?.id);
  const onHand = inventory.reduce((total, position) => total + Number(position.on_hand || 0), 0);
  const inTransit = inventory.reduce((total, position) => total + Number(position.in_transit || 0), 0);
  els.inspectorBadge.textContent = 'fixture proof';
  els.inspectorBody.innerHTML = shell ? `
    ${kv('Operator', shell.name)}
    ${kv('Registry identity', shell.registry_agent_id)}
    ${kv('Autonomy', shell.autonomy_mode)}
    <div class="section"><h3>Mission</h3><p>${escapeHtml(shell.mission)}</p></div>
    <div class="section"><h3>Daily brief and next best action</h3>${dailyBrief ? `<p>${escapeHtml(dailyBrief.changes.map(change => change.text).join(' '))}</p>${kv(`Warnings · ${dailyBrief.truth_class}`, dailyBrief.warnings.length)}${kv('Opportunities / actions', `${dailyBrief.opportunities.length} / ${dailyBrief.proposed_actions.length}`)}${kv('Deadlines / child dissent', `${dailyBrief.deadlines.length} / ${dailyBrief.child_summary.dissent.length}`)}` : '<p class="empty">No daily brief generated.</p>'}</div>
    <div class="section"><h3>Action inbox</h3>${inboxItems.map(item => `<div class="kv"><span>${escapeHtml(item.urgency)} · ${escapeHtml(item.action_type)} · ${escapeHtml(item.review_mode)}</span><strong>${escapeHtml(item.status)} · ${formatMoney(item.budget.required_spend)} spend</strong></div><p class="empty">${item.history.map(event => event.action).join(' → ')}</p>`).join('') || '<p class="empty">No action-inbox items.</p>'}</div>
    <div class="section"><h3>Digest and exception ritual</h3>${digests.map(digest => `<div class="kv"><span>${digest.items.length} linked notifications · ${escapeHtml(digest.delivery.channel)}</span><strong>${escapeHtml(digest.status)}</strong></div>`).join('') || '<p class="empty">No digest.</p>'}</div>
    <div class="section"><h3>Bounded pilot golden path</h3><p>${escapeHtml((network?.golden_path?.steps || []).map(step => step.step).join(' → '))}</p>${kv('External writes', network?.golden_path?.external_writes ?? 0)}</div>
    <div class="section"><h3>Scope</h3><p>${escapeHtml(resolved.intersection_key)}</p></div>
    <div class="section"><h3>Capital</h3><p>$${formatMoney(shell.budget_envelope?.limit)} per ${escapeHtml(shell.budget_envelope?.period || 'period')}</p></div>
    <div class="section"><h3>Inventory pulse</h3>${kv('Scoped positions', inventory.length)}${kv('On hand', onHand)}${kv('In transit', inTransit)}</div>
    <div class="section"><h3>Authority by action</h3>${authorityRules.map(rule => `<div class="kv"><span>${escapeHtml(rule.action_type)}</span><strong>${escapeHtml(rule.mode)}</strong></div>`).join('') || '<p class="empty">No authority rules.</p>'}</div>
    <div class="section"><h3>Spend ledgers</h3>${budgetAccounts.map(account => `<div class="kv"><span>${escapeHtml(account.budget_type)}</span><strong>${escapeHtml(account.currency)} ${formatMoney(account.balances?.remaining || 0)} remaining</strong></div>`).join('') || '<p class="empty">No spend ledgers.</p>'}</div>
    <div class="section"><h3>Signal subscriptions</h3>${signalDeliveries.map(delivery => `<div class="kv"><span>${escapeHtml(delivery.signal.name)} · ${escapeHtml(delivery.truth_class)}</span><strong>${delivery.warning_count ? `${delivery.warning_count} warning${delivery.warning_count === 1 ? '' : 's'}` : 'fresh'}</strong></div>`).join('') || '<p class="empty">No signal subscriptions.</p>'}</div>
    <div class="section"><h3>Staged autonomy</h3>${autonomyPrograms.map(program => `<div class="kv"><span>${escapeHtml(program.action_type)} · ${autonomyRuns.filter(run => run.program_id === program.id).length} replays</span><strong>${escapeHtml(program.stage)}</strong></div>`).join('') || '<p class="empty">No autonomy program.</p>'}</div>
    <div class="section"><h3>Local market thesis</h3>${marketBriefing ? `<p>${escapeHtml(marketBriefing.latest_thesis?.thesis?.summary || 'No active thesis summary.')}</p>${kv('Facts', marketBriefing.facts.length)}${kv('Source providers', marketBriefing.source_providers.length)}${kv('Contradictions', marketBriefing.contradiction_count)}` : '<p class="empty">No geography briefing.</p>'}</div>
    <div class="section"><h3>Scoped probabilistic forecast</h3>${latestForecast ? `${kv('P10 / P50 / P90', `${formatMoney(latestForecast.forecast.totals.p10)} / ${formatMoney(latestForecast.forecast.totals.p50)} / ${formatMoney(latestForecast.forecast.totals.p90)} units`)}${kv(`Method · ${latestForecast.truth_class}`, latestForecast.methodology.key || 'declared')}${kv('Freshness warnings', latestForecast.freshness.warning_count ?? 0)}<p class="empty">${escapeHtml(latestForecast.scope_key)} · assumptions, drivers, uncertainty, inventory and cash exposure retained</p>` : '<p class="empty">No scoped Shell forecast.</p>'}</div>
    <div class="section"><h3>Prioritized execution and spend</h3>${forecastOpportunities.map(opportunity => `<div class="kv"><span>${escapeHtml(opportunity.title)} · ${escapeHtml(opportunity.urgency)}</span><strong>${escapeHtml(opportunity.expected_contribution.currency || 'USD')} ${formatMoney(opportunity.expected_contribution.amount || 0)} @ ${Math.round(Number(opportunity.confidence || 0) * 100)}%</strong></div>`).join('') || '<p class="empty">No ranked forecast opportunities.</p>'}</div>
    <div class="section"><h3>Backtest evidence</h3>${forecastBacktests.map(backtest => `<div class="kv"><span>${escapeHtml(backtest.truth_class)} · MAE ${formatMoney(backtest.metrics.mae)}</span><strong>${backtest.truth_class === 'production_evidence' ? 'production accuracy evidence' : 'workflow proof only'}</strong></div>`).join('') || '<p class="empty">No backtests. Fixture proof never counts as production accuracy.</p>'}</div>
    <div class="section"><h3>Governed action receipts</h3>${actionRuns.map(run => `<div class="kv"><span>${escapeHtml(run.contract_id)} · attempt ${run.attempt} · ${actionReceipts.filter(receipt => receipt.run_id === run.id).length} receipt(s)</span><strong>${escapeHtml(run.status)} · ${run.external_writes} external writes</strong></div>`).join('') || '<p class="empty">No reference action receipts. Credentials are references only.</p>'}</div>
    <div class="section"><h3>Inventory and purchasing plan</h3>${inventoryPlans.map(plan => `<div class="kv"><span>${escapeHtml(plan.selected_option.outcome)} · ${formatMoney(plan.selected_option.units)} units · ${plan.options.length} ranked paths</span><strong>${escapeHtml(plan.truth_class)} · ${plan.reservation.reserved ? `${formatMoney(plan.reservation.amount)} reserved` : 'preview'}</strong></div><p class="empty">${escapeHtml(plan.explanation.why.join(' '))}</p>`).join('') || '<p class="empty">No buy, transfer, hold, or cancel plan.</p>'}</div>
    <div class="section"><h3>Cross-functional proposal packs</h3>${proposalPacks.map(pack => `<div class="kv"><span>${escapeHtml(pack.proposal_type)} · ${escapeHtml(pack.authority.disposition)} · ${pack.budget.reserved ? 'spend reserved' : 'spend preview'}</span><strong>${escapeHtml(pack.expected_value.currency || 'USD')} ${formatMoney(pack.expected_value.net_expected_value)} net expected</strong></div>`).join('') || '<p class="empty">No unified commercial proposal packs.</p>'}</div>
    <div class="section"><h3>Council consensus and dissent</h3>${councilSessions.map(session => `<div class="kv"><span>${escapeHtml(session.consensus.status)} · ${session.child_proposals.length} preserved proposals</span><strong>${session.conflicts.length} conflicts · ${session.dissent.length} dissent</strong></div><p class="empty">${escapeHtml(session.unresolved_tradeoffs.map(tradeoff => tradeoff.question).join(' '))}</p>`).join('') || '<p class="empty">No geography, product, brand, or portfolio council session.</p>'}</div>
    <div class="section"><h3>Capital allocation scenarios</h3>${allocationScenarios.map(scenario => `<div class="kv"><span>${escapeHtml(scenario.name)} · ${scenario.selected_proposals.length} selected / ${scenario.rejected_proposals.length} rejected</span><strong>${formatMoney(scenario.summary.expected_contribution)} contribution · ${formatMoney(scenario.summary.unused_budget)} unused</strong></div>`).join('') || '<p class="empty">No governed portfolio allocation scenario.</p>'}</div>
    <div class="section"><h3>Outcome scorecard and earned autonomy</h3>${scorecards.map(scorecard => `<div class="kv"><span>${escapeHtml(scorecard.action_type)} · ${scorecard.metrics.outcomes} outcomes · ${escapeHtml(scorecard.truth_class)}</span><strong>${formatMoney(scorecard.metrics.net_value)} net value · ${Math.round(scorecard.metrics.reversal_rate * 100)}% reversed</strong></div><p class="empty">${autonomyEvaluations.filter(evaluation => evaluation.scorecard_id === scorecard.id).map(evaluation => `${evaluation.decision.passed ? 'passed' : 'held'} policy → ${evaluation.decision.target_stage}`).join(' · ')}</p>`).join('') || '<p class="empty">No attributable outcomes or scorecard.</p>'}</div>
    <div class="section"><h3>Provider-neutral action packs</h3>${adapterProfiles.map(profile => `<div class="kv"><span>${escapeHtml(profile.family)} · ${profile.operations.length} operations</span><strong>zero-write reference</strong></div>`).join('')}</div>
    <div class="section"><h3>Logistics exception network</h3>${logisticsExceptions.map(item => `<div class="kv"><span>${escapeHtml(item.event_type)} · ${escapeHtml(item.urgency)}</span><strong>${escapeHtml(item.proposed_actions.join(' / '))}</strong></div>`).join('')}</div>
    <div class="section"><h3>Supplier sourcing</h3>${sourcingEvents.map(event => `<div class="kv"><span>${escapeHtml(event.status)} · ${event.bids.length} bids</span><strong>${escapeHtml(event.award.supplier_id)}</strong></div>`).join('') || '<p class="empty">No sourcing event.</p>'}</div>
    <div class="section"><h3>Portable Shell packages</h3>${marketplaceInstalls.map(install => `<div class="kv"><span>${escapeHtml(install.package_id)} @ ${escapeHtml(install.package_version)}</span><strong>${escapeHtml(install.status)} · authority ${escapeHtml(install.action_authority)}</strong></div>`).join('') || '<p class="empty">No portable packages.</p>'}</div>
    <div class="section"><h3>A2A delegation and artifacts</h3>${a2aTasks.map(task => `<div class="kv"><span>${escapeHtml(task.delegation.skillId)} · ${task.artifacts.length} artifact(s)</span><strong>${escapeHtml(task.status.state.replace('TASK_STATE_', '').toLowerCase())}</strong></div><p class="empty">${escapeHtml(task.delegation.scopeGrant.join(' / '))} · cost ${formatMoney(task.delegation.costUsed)} / ${formatMoney(task.delegation.costLimit)}</p>`).join('') || '<p class="empty">No minimized A2A delegation.</p>'}</div>
    <div class="section"><h3>Federated partner proof</h3>${federationArtifacts.map(artifact => `<div class="kv"><span>${escapeHtml(artifact.artifact_type)} · ${escapeHtml(artifact.source_tenant_id)} → ${escapeHtml(artifact.target_tenant_id)}</span><strong>${artifact.signature.verified ? 'signed' : 'unverified'}</strong></div>`).join('') || '<p class="empty">No cross-tenant artifact.</p>'}${federationBudgets.map(budget => `<div class="kv"><span>Delegated budget · ${escapeHtml(budget.currency)}</span><strong>${formatMoney(budget.remaining)} / ${formatMoney(budget.amount)} remaining</strong></div>`).join('')}${federationActions.map(action => `<div class="kv"><span>${escapeHtml(action.action_type)} · parent authority retained</span><strong>${escapeHtml(action.status)} · ${action.external_writes} writes</strong></div>`).join('')}</div>
    <div class="section"><h3>Agent economics and retirement</h3>${economicScorecard ? `<div class="kv"><span>Realized / operating cost</span><strong>${formatMoney(economicScorecard.realized_value)} / ${formatMoney(economicScorecard.operating_cost)} ${escapeHtml(economicScorecard.currency)}</strong></div><div class="kv"><span>Net value · ${agentCosts.length} cost entries</span><strong>${formatMoney(economicScorecard.net_value)}</strong></div><p class="empty">${escapeHtml(economicScorecard.flags.map(flag=>flag.code).join(' / ') || 'economically healthy')}</p>` : '<p class="empty">No economic scorecard.</p>'}${retirement ? `<div class="kv"><span>${retirement.shell_id === shell.id ? 'Retired to' : 'Assignment received from'} ${escapeHtml(retirement.shell_id === shell.id ? retirement.successor_shell_id : retirement.shell_id)}</span><strong>${escapeHtml(retirement.status)} · new work ${retirement.shell_id === shell.id ? 'frozen' : 'active'}</strong></div><p class="empty">${formatMoney(retirement.budget_release.total_uncommitted_released)} released · ${retirement.memory_transfer.reference_count} memory ref(s) transferred · lineage preserved</p>` : ''}</div>
    <div class="section"><h3>Explain-why evidence classes</h3>${(network?.evidence_examples || []).map(example => `<div class="kv"><span>${escapeHtml(example.entity_type)} · ${escapeHtml(example.truth_class)}</span><strong>${escapeHtml(example.claim_class)}</strong></div>`).join('')}</div>
    <div class="section"><h3>Capabilities</h3><p>${escapeHtml((shell.capabilities || []).join(' / '))}</p></div>
    <div class="section"><h3>Commercial work</h3>${commercial.map(record => `<div class="kv"><span>${escapeHtml(record.record_type)}</span><strong>${escapeHtml(record.title)}</strong></div>`).join('') || '<p class="empty">No current opportunity.</p>'}</div>
    <div class="section"><h3>Truth boundary</h3><p class="empty">Northstar Outfitters demonstrates product shape. It does not count as live integration, human review, or production outcome evidence.</p></div>
  ` : '<p class="empty">No Operator Shell fixture.</p>';
}

function renderStaticLovableDeck(network) {
  const map = network?.identity_scope_map || { cards: [], handoffs: [], gaps: [] };
  const decision = network?.council_decision_rooms?.[0];
  const spend = network?.budget_spend_cockpit || { portfolio: {}, alerts: [] };
  const scenario = network?.scenario_sandbox?.[0];
  const stories = network?.outcome_stories || [];
  return `
    <section class="lovable-static-deck">
      <header><div><span class="micro-label">Agent-native retail command</span><h3>One business, understood from the bottom up.</h3><p>Identity, scope, councils, governed spend, scenarios, actions, receipts, outcomes, and learning in one local-first workspace.</p></div><div class="truth-lockup"><strong>0 implicit writes</strong><span>fixture proof · production credit false</span></div></header>
      <div class="lovable-static-summary">
        <article><span>Onboarding</span><strong>${network.onboarding_plans?.length || 0} committed plan</strong><small>demo · empty · import preview · no credentials</small></article>
        <article><span>Scope lattice</span><strong>${map.cards.length} identities · ${map.handoffs.length} handoff</strong><small>${map.gaps.length} intentional coverage gaps remain visible</small></article>
        <article><span>Council decision</span><strong>${decision?.comparison?.length || 0} proposals compared</strong><small>${decision?.session?.conflicts?.length || 0} conflicts · ${decision?.session?.dissent?.length || 0} dissent · alternatives retained</small></article>
        <article><span>Capital</span><strong>${formatMoney(spend.portfolio?.remaining || 0)} remaining</strong><small>${formatMoney(spend.portfolio?.expected_return || 0)} expected return · authority unchanged</small></article>
        <article><span>Scenario</span><strong>${escapeHtml(scenario?.name || 'No branch')}</strong><small>${scenario?.affected_agents?.length || 0} agents · ${escapeHtml(scenario?.status || 'empty')}</small></article>
        <article><span>Outcome story</span><strong>${stories.length} traceable stories</strong><small>expected → realized → memory / scorecard / authority</small></article>
      </div>
      <div class="static-agent-cards">${map.cards.map(card => `<button data-identity-shell-id="${escapeAttribute(card.id)}" style="--agent-hue:${card.visual.hue}" aria-label="${escapeAttribute(card.visual.accessible_label)}"><i></i><strong>${escapeHtml(card.name)}</strong><span>${escapeHtml(card.archetype)} · ${escapeHtml(card.status)}</span><small>${Math.round(card.confidence * 100)}% confidence · ${escapeHtml(card.priority)} priority</small></button>`).join('')}</div>
      <div class="static-claim-legend"><span>Fact</span><span>Assumption</span><span>Recommendation</span><span>Committed action</span><span>Acknowledged write</span><span>Measured outcome</span></div>
      <p class="static-scenario-line">${scenario ? Object.entries(scenario.levers).filter(([, value]) => Number(value) !== 0).map(([key, value]) => `${key} ${Number(value) > 0 ? '+' : ''}${Math.round(Number(value) * 100)}%`).join(' · ') : 'No changed levers'} · proposal set ${escapeHtml(scenario?.proposal_set?.status || 'not created')} · external writes 0</p>
    </section>
  `;
}

function staticInventoryForShell(shell, network) {
  const items = network?.items || [];
  const itemBySku = new Map(items.map(item => [item.sku, item]));
  return (network?.inventory || []).filter(position => {
    const item = itemBySku.get(position.sku) || {};
    if (shell.id === 'shell-demo-cascadia') return position.facility === 'west-dc';
    if (shell.id === 'shell-demo-beacon') return position.facility === 'northeast-dc';
    if (shell.id === 'shell-demo-summit') return item.brand === 'Summit Track';
    if (shell.id === 'shell-demo-current') return item.brand === 'Tidewater Labs';
    if (shell.id === 'shell-demo-pulse') return item.category === 'wearables';
    return true;
  });
}

function resolveStaticShellScope(shell, scopes) {
  const ids = new Set(shell.scope_selectors?.scope_ids || []);
  const selected = scopes.filter(scope => ids.has(scope.id));
  return {
    scopes: selected,
    intersection_key: selected.map(scope => `${scope.dimension}:${scope.scope_key}`).join('|') || 'portfolio:*'
  };
}

function renderItems() {
  const rows = filteredItems();
  const allItems = displayItems();
  const enrichedItems = allItems.filter(itemHasMarketFidelity);
  els.listTitle.textContent = 'Item Master';
  els.listMeta.textContent = `${rows.length} of ${allItems.length} rows / ${enrichedItems.length} enriched`;
  els.list.className = 'list item-master';
  els.list.innerHTML = [
    telemetry([
      ['Rows', rows.length],
      ['Categories', new Set(rows.map(item => item.category).filter(Boolean)).size],
      ['Brands', new Set(rows.map(item => item.brand).filter(Boolean)).size],
      ['Enriched', enrichedItems.length]
    ]),
    renderEnrichedItemCallout(enrichedItems[0]),
    ...rows.map(item => renderItemRow(item))
  ].join('') || '<p class="empty">No matching items.</p>';
  els.list.querySelectorAll('[data-sku]').forEach(row => {
    row.addEventListener('click', () => {
      state.selectedSku = row.dataset.sku;
      renderItems();
    });
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        state.selectedSku = row.dataset.sku;
        renderItems();
      }
    });
  });
  const selected = displayItems().find(item => item.sku === state.selectedSku) || rows[0] || allItems[0];
  renderItemInspector(selected);
}

function displayItems() {
  return demo?.item_master?.length ? demo.item_master : demo.items || [];
}

function filteredItems() {
  return displayItems().filter(item => (
    (!state.category || item.category === state.category)
    && (!state.brand || item.brand === state.brand)
    && (!state.status || item.status === state.status)
    && itemSearchText(item).includes(state.query)
  ));
}

function renderEnrichedItemCallout(item) {
  if (!item) return '';
  const media = mediaForItem(item);
  const listing = latestListingForItem(item);
  const primary = primaryMediaForItem(item);
  return `
    <article class="item-enrichment-callout" data-sku="${escapeAttribute(item.sku)}" role="button" tabindex="0">
      ${primary ? `<img src="${escapeAttribute(primary.url)}" alt="${escapeAttribute(primary.alt || item.sku_name)}" loading="lazy" referrerpolicy="no-referrer" />` : '<div class="item-thumb-placeholder">ASIN</div>'}
      <div>
        <span class="micro-label">High Fidelity Item Master Record</span>
        <h3>${escapeHtml(item.sku_name)}</h3>
        <p>${escapeHtml(item.sku)} / ASIN ${escapeHtml(item.identifiers?.asin || 'n/a')} / UPC ${escapeHtml(item.identifiers?.upc || item.identifiers?.gtin || 'n/a')}</p>
        <div class="item-row-meta">
          <span>${escapeHtml(media.length)} media assets</span>
          <span>${escapeHtml(identifierPairs(item).length)} identifiers</span>
          <span>${escapeHtml(listing?.availability || 'listing snapshot')}</span>
          <span>${formatCurrency(listing?.price || item.price, listing?.currency)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderItemRow(item) {
  const primary = primaryMediaForItem(item);
  const mediaCount = mediaForItem(item).length;
  const listing = latestListingForItem(item);
  const identifierSummary = identifierPairs(item).slice(0, 4);
  return `
    <article class="row item-row ${item.sku === state.selectedSku ? 'selected' : ''}" data-sku="${escapeAttribute(item.sku)}" role="button" tabindex="0">
      ${primary ? `<img class="item-row-thumb" src="${escapeAttribute(primary.url)}" alt="${escapeAttribute(primary.alt || item.sku_name)}" loading="lazy" referrerpolicy="no-referrer" />` : '<div class="item-row-thumb item-thumb-placeholder">SKU</div>'}
      <div class="item-row-main">
        <strong>${escapeHtml(item.sku)}</strong>
        <small>${escapeHtml(item.sku_name)} / ${escapeHtml(item.brand || '')} / ${escapeHtml(item.category || '')}</small>
        <div class="identifier-chip-row">
          ${identifierSummary.map(([key, value]) => `<span>${escapeHtml(key)}: ${escapeHtml(value)}</span>`).join('') || '<span>No identifiers</span>'}
        </div>
      </div>
      <div class="item-row-side">
        <span class="badge">${escapeHtml(item.status)}</span>
        <small>${mediaCount ? `${mediaCount} media` : 'no media'} / ${listing ? 'listing' : 'catalog'}</small>
      </div>
    </article>
  `;
}

function renderItemInspector(item) {
  if (!item) {
    els.inspectorBody.innerHTML = '<p class="empty">No item selected.</p>';
    return;
  }
  const positions = (item.inventory?.length ? item.inventory : demo.inventory.filter(position => position.sku === item.sku)).slice(0, 4);
  const media = mediaForItem(item);
  const primary = primaryMediaForItem(item);
  const documents = media.filter(asset => asset.media_type === 'document' || /\.pdf(?:$|\?)/i.test(asset.url || ''));
  const listing = latestListingForItem(item);
  const identifiers = identifierPairs(item);
  const normalizedIdentifiers = item.normalized_identifiers || [];
  const marketSnapshots = marketSnapshotsForItem(item);
  const pricePoints = marketPointsForItem(item);
  const amazonListing = item.product_attributes?.amazon_listing || {};
  const listingDetails = amazonListing.details || {};
  els.inspectorBadge.textContent = item.status;
  els.inspectorBody.innerHTML = `
    <div class="item-inspector-hero">
      ${primary ? `<img src="${escapeAttribute(primary.url)}" alt="${escapeAttribute(primary.alt || item.sku_name)}" loading="lazy" referrerpolicy="no-referrer" />` : '<div class="item-hero-placeholder">No media</div>'}
      <div>
        <span class="type-pill">${escapeHtml(item.identifiers?.asin ? 'Amazon ASIN Item' : 'Catalog Item')}</span>
        <h3>${escapeHtml(item.sku_name)}</h3>
        <p>${escapeHtml(item.product_name || item.sku)}</p>
      </div>
    </div>
    ${kv('SKU', item.sku)}
    ${kv('Name', item.sku_name)}
    ${kv('Brand', item.brand || 'unknown')}
    ${kv('Category', item.category || 'unknown')}
    ${kv('Supplier', item.supplier_name || 'unknown')}
    ${kv('Price', formatCurrency(item.price, listing?.currency))}
    ${kv('Cost', formatCurrency(item.cost))}
    ${kv('Sales 30d', item.sales_30d ?? 0)}
    ${kv('Lead time', `${item.lead_time_days ?? 0} days`)}
    <section class="item-signal-grid">
      ${metric('Identifiers', identifiers.length)}
      ${metric('ID sources', new Set(normalizedIdentifiers.map(id => id.source)).size)}
      ${metric('Media', media.length)}
      ${metric('Market snapshots', marketSnapshots.length)}
    </section>
    <div class="section">
      <h3>Identifier Registry</h3>
      <div class="identifier-grid">
        ${identifiers.map(([key, value]) => `<div><span>${escapeHtml(key)}</span><strong>${escapeHtml(value)}</strong></div>`).join('') || '<p class="empty">No identifiers recorded.</p>'}
      </div>
      <div class="identifier-source-list">
        ${normalizedIdentifiers.slice(0, 18).map(identifier => `<span>${escapeHtml(identifier.scheme)} / ${escapeHtml(identifier.source)} / ${escapeHtml(identifier.value)}</span>`).join('')}
      </div>
    </div>
    <div class="section">
      <h3>Amazon Listing</h3>
      ${listing ? `
        <article class="market-card">
          <strong>${escapeHtml(listing.title || item.sku_name)}</strong>
          <p>${formatCurrency(listing.price, listing.currency)} current / ${formatCurrency(listing.list_price, listing.currency)} list / ${escapeHtml(listing.availability || 'availability unknown')}</p>
          <small>${escapeHtml(listing.rating || amazonListing.rating || 'n/a')} rating / ${escapeHtml(listing.review_count || amazonListing.review_count || 0)} reviews / ${escapeHtml(listing.bought_in_last_month || amazonListing.bought_in_last_month || '')}</small>
        </article>
        ${renderBulletList(listing.feature_bullets || amazonListing.feature_bullets || [])}
      ` : '<p class="empty">No listing snapshot for this item.</p>'}
    </div>
    <div class="section">
      <h3>Media Gallery</h3>
      ${renderMediaGallery(media)}
      ${documents.length ? `<div class="document-list">${documents.map(doc => `<a class="doc-link" href="${escapeAttribute(doc.url)}">${escapeHtml(doc.variant || doc.alt || 'Document')}</a>`).join('')}</div>` : ''}
    </div>
    <div class="section">
      <h3>Market Provenance</h3>
      ${marketSnapshots.map(snapshot => `
        <article class="market-card">
          <strong>${escapeHtml(snapshot.source)} / ${escapeHtml(snapshot.status)}</strong>
          <p>${escapeHtml(snapshot.asin || item.identifiers?.asin || '')} / ${escapeHtml(snapshot.retrieved_at || snapshot.created_at || '')}</p>
          ${(snapshot.warnings || []).map(warning => `<small>${escapeHtml(warning)}</small>`).join('')}
        </article>
      `).join('') || '<p class="empty">No market snapshots recorded.</p>'}
      <p class="empty">${pricePoints.length ? `${pricePoints.length} append-only price points available.` : 'No fabricated price points: provider challenge snapshots are retained without inventing history.'}</p>
    </div>
    <div class="section">
      <h3>Inventory</h3>
      ${positions.map(pos => `<article class="checkpoint"><strong>${escapeHtml(pos.facility)} / ${escapeHtml(pos.location)}</strong><p>${pos.available} available, ${pos.on_hand} on hand, reorder at ${pos.reorder_point}</p></article>`).join('') || '<p class="empty">No inventory positions in snapshot.</p>'}
    </div>
    <div class="section">
      <h3>Schema Payload</h3>
      <div class="schema-payload-grid">
        ${renderJsonBlock('SKU attributes', item.sku_attributes)}
        ${renderJsonBlock('Taxonomy', item.taxonomy)}
        ${renderJsonBlock('Listing details', listingDetails)}
        ${renderJsonBlock('Provenance', item.provenance)}
      </div>
    </div>
  `;
}

function itemHasMarketFidelity(item) {
  return Boolean(
    item?.identifiers?.asin
    || item?.market_listing?.media?.length
    || item?.market_listing?.snapshots?.length
    || marketSnapshotsForItem(item).length
  );
}

function itemSearchText(item) {
  return [
    item.sku,
    item.sku_name,
    item.product_name,
    item.brand,
    item.category,
    item.status,
    item.supplier_name,
    ...identifierPairs(item).flat(),
    ...(item.normalized_identifiers || []).flatMap(identifier => [identifier.scheme, identifier.value, identifier.source]),
    latestListingForItem(item)?.title,
    latestListingForItem(item)?.availability
  ].join(' ').toLowerCase();
}

function identifierPairs(item) {
  return Object.entries(item?.identifiers || {})
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
    .map(([key, value]) => [key, String(value)]);
}

function mediaForItem(item) {
  const localMedia = item?.market_listing?.media || [];
  const globalMedia = (demo.market?.media || []).filter(asset => asset.sku === item?.sku || asset.sku_id === item?.sku_id);
  return dedupeBy([...localMedia, ...globalMedia], asset => `${asset.media_type}:${asset.variant}:${asset.url}`);
}

function primaryMediaForItem(item) {
  return mediaForItem(item).find(asset => asset.media_type === 'image' && asset.variant === 'hiRes')
    || mediaForItem(item).find(asset => asset.media_type === 'image')
    || null;
}

function latestListingForItem(item) {
  return listingSnapshotsForItem(item)[0] || null;
}

function listingSnapshotsForItem(item) {
  const localListings = item?.market_listing?.snapshots || item?.market_listing?.listings || [];
  const globalListings = (demo.market?.listings || []).filter(listing => listing.sku === item?.sku || listing.sku_id === item?.sku_id);
  return dedupeBy([...localListings, ...globalListings], listing => listing.id || `${listing.source}:${listing.asin}:${listing.created_at}`)
    .sort((a, b) => String(b.created_at || b.retrieved_at || '').localeCompare(String(a.created_at || a.retrieved_at || '')));
}

function marketSnapshotsForItem(item) {
  return (demo.market?.snapshots || [])
    .filter(snapshot => snapshot.sku === item?.sku || snapshot.sku_id === item?.sku_id || snapshot.asin === item?.identifiers?.asin)
    .sort((a, b) => String(b.retrieved_at || b.created_at || '').localeCompare(String(a.retrieved_at || a.created_at || '')));
}

function marketPointsForItem(item) {
  return (demo.market?.points || [])
    .filter(point => point.sku === item?.sku || point.sku_id === item?.sku_id || point.asin === item?.identifiers?.asin);
}

function renderMediaGallery(media = []) {
  const gallery = media.filter(asset => asset.media_type === 'image').slice(0, 12);
  if (!gallery.length) return '<p class="empty">No image media recorded.</p>';
  return `
    <div class="media-gallery">
      ${gallery.map(asset => `
        <a class="media-tile" href="${escapeAttribute(asset.url)}" title="${escapeAttribute(asset.alt || asset.variant || 'media')}">
          <img src="${escapeAttribute(asset.url)}" alt="${escapeAttribute(asset.alt || 'Product media')}" loading="lazy" referrerpolicy="no-referrer" />
          <span>${escapeHtml(asset.variant || asset.media_type)}</span>
        </a>
      `).join('')}
    </div>
  `;
}

function renderBulletList(bullets = []) {
  if (!bullets.length) return '';
  return `
    <ul class="feature-bullets">
      ${bullets.slice(0, 6).map(bullet => `<li>${escapeHtml(bullet)}</li>`).join('')}
    </ul>
  `;
}

function renderJsonBlock(label, value) {
  const json = JSON.stringify(value || {}, null, 2);
  return `
    <details class="json-block">
      <summary>${escapeHtml(label)}</summary>
      <pre>${escapeHtml(json)}</pre>
    </details>
  `;
}

function formatCurrency(value, currency = 'USD') {
  if (value === null || value === undefined || value === '') return 'n/a';
  const number = Number(value || 0);
  if (!Number.isFinite(number)) return 'n/a';
  return `${currency || 'USD'} ${number.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function dedupeBy(items, keyFn) {
  const seen = new Set();
  return items.filter(item => {
    const key = keyFn(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function renderBoard() {
  const board = demo.board;
  els.listTitle.textContent = 'Kanban Board';
  els.listMeta.textContent = `${board.summary.done} done / ${board.summary.total_tasks} cards / ${board.event_count} events`;
  els.inspectorBadge.textContent = 'drained';
  els.list.className = 'list board-grid';
  els.list.innerHTML = board.columns.map(column => {
    const tasks = column.tasks.filter(task => [task.id, task.title, task.description, task.lane].join(' ').toLowerCase().includes(state.query));
    const sample = boardColumnPreview(column.id, tasks);
    return `
      <section class="kanban-column">
        <header><span>${escapeHtml(column.title)}</span><strong>${tasks.length}</strong></header>
        ${sample.map(task => taskCard(task)).join('') || '<p class="empty">No cards.</p>'}
      </section>
    `;
  }).join('');
  els.inspectorBody.innerHTML = `
    ${kv('Cards', `${board.summary.done} done / ${board.summary.total_tasks} total`)}
    ${kv('Backlog', board.summary.backlog)}
    ${kv('Events', board.event_count)}
    <div class="surface-status"><span class="dot ok"></span><div><strong>Board drained</strong><p>HCAT-260 through HCAT-284 are done in the append-only board log.</p></div></div>
    <div class="section">
      <h3>Latest Checkpoints</h3>
      ${board.checkpoints.map(checkpoint => `<article class="checkpoint"><strong>${escapeHtml(checkpoint.title)}</strong><p>${escapeHtml(checkpoint.summary)}</p><small>${escapeHtml(checkpoint.created_at || '')}</small></article>`).join('')}
    </div>
    ${demo.screenshot ? `<img class="hero-image" src="${escapeAttribute(demo.screenshot)}" alt="Drained .hapaCatalog board screenshot" />` : ''}
  `;
}

function boardColumnPreview(columnId, tasks) {
  if (state.query) return tasks.slice(0, 24);
  if (columnId === 'done') return tasks.slice(-10).reverse();
  if (tasks.length <= 20) return tasks;
  return [...tasks.slice(0, 5), ...tasks.slice(-15)];
}

function taskCard(task) {
  return `
    <article class="task-card">
      <strong>${escapeHtml(task.id)} <span class="badge">${escapeHtml(task.priority)}</span></strong>
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.description)}</p>
    </article>
  `;
}

function renderStaticCardShop() {
  const catalog=demo.card_commerce;
  const query=state.query;
  const products=catalog.products.filter(record=>[record.product.name,record.sku.sku,record.product.taxonomy.primary_category,...(record.product.taxonomy.topics||[])].join(' ').toLowerCase().includes(query));
  const selected=products.find(record=>record.sku.sku===state.selectedCommerceSku)||products[0]||catalog.products[0];
  if(selected)state.selectedCommerceSku=selected.sku.sku;
  els.listTitle.textContent='Hapa Card Catalog';
  els.listMeta.textContent=`${products.length} sampled / ${catalog.total_product_count.toLocaleString()} total · ${catalog.summary.offer_count.toLocaleString()} offers`;
  els.list.className='list static-card-shop';
  els.list.innerHTML=`<section class="static-card-hero"><span class="micro-label">STATIC FIXTURE SNAPSHOT · WRITES UNSUPPORTED</span><h3>Cards as products. Media as inventory.</h3><p>Source-backed product identities with deterministic reference offers, independent commercial roles, collections, and typed availability.</p></section>
    <section class="static-multiverse-ribbon"><header><span class="micro-label">MULTIVERSE COMMAND RIBBON · READ ONLY</span><strong>Source-aware axes retained in static evidence</strong></header><div>${['source','schema kind','semantic type','canon','formation','run','deck/set','hardpoint','relationship','history','media role','commerce state'].map(axis=>`<span>${escapeHtml(axis)}</span>`).join('')}</div><p>Dynamic behavior: unavailable · source-only: browse evidence only · equip-only: local proposal only · checkout: unsupported · external writes: 0.</p></section>
    <section class="static-universe-portals"><header><span class="micro-label">CARD UNIVERSES · SOURCE VISIBLE</span><strong>Explore · Relationships · Build · Compare · Shop · Own</strong></header><div>${[['Avatars','Avatar Builder'],['Items / Relics','Dev Proto + Item'],['Scenes / Worlds','Scene / World · source-only'],['Tarot','Avatar Builder Tarot · source-only'],['Hell Week','Wiki + SQLite'],['Protocols','Dev Proto'],['Skills','Dev Proto'],['Nodes','Dev Proto'],['Quests','Dev Proto'],['Songs','Avatar Builder Song · source-only'],['Sets / Decks','Source sets + buyer Decks']].map(([label,source])=>`<article><strong>${escapeHtml(label)}</strong><span>${escapeHtml(source)}</span></article>`).join('')}</div><p>Static routes are browse-only; dynamic commerce, composition, and ownership actions are unavailable.</p></section>
    <section class="static-named-deck-vault"><header><div><span class="micro-label">NAMED DECK LIBRARY · STATIC REVISION VAULT</span><strong>Local Market Operator Deck</strong></div><span>Revision 4 · read only</span></header><div class="static-deck-summary">${[['Active','5 / 7'],['Sideboard','2 / 3'],['Library','8'],['Videos','11']].map(([label,value])=>`<article><strong>${value}</strong><span>${label}</span></article>`).join('')}</div><div class="static-deck-zones">${[['Active','Demand sensing · Catalog quality · Local market'],['Sideboard','Seasonality · Media merchandising'],['Library','8 retained Card identities']].map(([zone,members])=>`<article><span>${zone}</span><strong>${members}</strong></article>`).join('')}</div><footer><span>Revision timeline: 1 → 2 → 3 → 4</span><span>Diff/provenance: buyer authored · external writes 0</span></footer><p>Static evidence preserves the distinction between buyer Deck, source-forged set, Tarot deck, Avatar inventory, equipped loadout, cart, and ownership. Create, rename, clone, reorder, restore, import, and purchase actions are unsupported here.</p></section>
    <section class="static-card-metrics">${[['Products',catalog.summary.product_count],['Offers',catalog.summary.offer_count],['Media',catalog.summary.accepted_media_inventory.total],['Quarantine',catalog.summary.quarantined_media_count]].map(([label,value])=>`<article><span>${label}</span><strong>${Number(value).toLocaleString()}</strong></article>`).join('')}</section>
    <section class="static-card-grid">${products.map(record=>`<button data-commerce-sku="${escapeAttribute(record.sku.sku)}" class="${record.sku.sku===state.selectedCommerceSku?'selected':''}"><span>${escapeHtml(record.product.source_family.replaceAll('_',' '))}</span><strong>${escapeHtml(record.product.name)}</strong><small>${escapeHtml(record.sku.sku)}</small><p>${escapeHtml(record.product.description||'Source-backed Hapa Card')}</p><div>◫ ${record.inventory.buckets.image} · ▶ ${record.inventory.buckets.video} · ◇ ${record.inventory.buckets.model}</div><footer>${record.inventory.total_units} media <b>${formatMinorStatic(record.offers[0]?.price?.amount_minor)}</b></footer></button>`).join('')}</section>`;
  els.list.querySelectorAll('[data-commerce-sku]').forEach(button=>button.addEventListener('click',()=>{state.selectedCommerceSku=button.dataset.commerceSku;renderStaticCardShop();}));
  if(!selected){els.inspectorBody.innerHTML='<p class="empty">No sampled Cards match.</p>';return;}
  els.inspectorBadge.textContent='static fixture';
  els.inspectorBody.innerHTML=`<span class="micro-label">${escapeHtml(selected.product.source_family)} · source backed</span><h3>${escapeHtml(selected.product.name)}</h3><p>${escapeHtml(selected.product.description||'')}</p>${kv('SKU',selected.sku.sku)}${kv('Typed media',`${selected.inventory.buckets.image} image · ${selected.inventory.buckets.video} video · ${selected.inventory.buckets.model} model · ${selected.inventory.total_units} total`)}<div class="section"><h3>Reference offers</h3>${selected.offers.map(offer=>`<div class="kv"><span>${escapeHtml(offer.offer_type.replaceAll('_',' '))} · ${offer.license_terms.seat_count} seats</span><strong>${formatMinorStatic(offer.price.amount_minor)}</strong></div>`).join('')}</div>${renderStaticPartyPlate(selected)}<div class="section"><h3>Collections</h3>${selected.groups.map(group=>`<span class="badge">${escapeHtml(group.label)}</span>`).join('')}</div><p class="static-truth">Product/media: source backed · offers/prices: fixture reference · party records: selected-offer projection · production credit false · static writes unsupported</p>`;
}

function renderStaticPartyPlate(selected){
  const offer=selected.offers[0]||{};
  const roles=['brand','manufacturer','distributor','seller'];
  const roleRows=roles.map(role=>{const entity=offer.party_entities?.[role];return `<div class="kv" data-party-role="${role}"><span>${escapeHtml(role.replace(/\b\w/g,letter=>letter.toUpperCase()))}</span><strong>${escapeHtml(entity?.display_name||entity?.entity_id||'Unknown')}</strong></div>`}).join('');
  const right=(selected.rights||[]).find(item=>item.right_type==='rights_owner')||(selected.rights||[])[0];
  return `<div class="section static-party-plate"><h3>Selected-offer party provenance</h3>${roleRows}<div class="kv"><span>Rights owner</span><strong>${escapeHtml(right?.display_name||right?.entity_id||'Unknown')}</strong></div><div class="kv"><span>Source authorship</span><strong>${escapeHtml(selected.product.source_family.replaceAll('_',' '))}</strong></div><div class="kv"><span>Eligibility</span><strong>${offer.status==='active'?'Eligible reference offer':'Unavailable'}</strong></div><small>${escapeHtml(offer.provenance?.truth_status||'unknown')} · ${escapeHtml(offer.provenance?.generated_at||'timestamp unavailable')}</small></div>`;
}

function formatMinorStatic(value){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(value||0)/100);}

function renderCards() {
  const data = demo.hapa;
  const cards = data.cards.filter(card => cardMatchesCardSearch(card, data));
  const selected = cards.find(card => card.id === state.selectedCardId) || cards[0] || data.cards[0];
  if (selected) state.selectedCardId = selected.id;
  els.listTitle.textContent = 'Hapa Cards';
  els.listMeta.textContent = `${cards.length}/${data.cards.length} cards shown / ${data.placements.length} placements / ${data.processes.length} processes`;
  els.list.className = 'list cards-workbench';
  els.list.innerHTML = `
    <section class="cards-hero">
      <div class="cards-hero-copy">
        <span class="micro-label">Card Routing</span>
        <h3>Place expertise and protocol rules onto the work</h3>
        <p>Avatar and Protocol Cards are specialized Hapa products that contribute context and guardrails. Placements decide where that identity enters catalog, inventory, forecast, and review cycles.</p>
        <div class="workflow-steps" aria-label="How Hapa cards work">
          <span><strong>1</strong> Choose a card</span>
          <span><strong>2</strong> Place it on work</span>
          <span><strong>3</strong> Run with context</span>
        </div>
        <p class="cards-truth-note"><strong>Identity boundary:</strong> specialized product status does not imply a commerce SKU, offer, or media pool. Source art requires an explicit exact link; this static view uses deterministic Card-kind glyphs when none exists.</p>
      </div>
      <img src="assets/hapa-cards-console.png?v=${ASSET_VERSION}" alt="Hapa cards operator console artwork" />
    </section>
    <section class="cards-summary">
      ${metric('Cards', data.cards.length)}
      ${metric('Placements', data.placements.length)}
      ${metric('Processes', data.processes.length)}
      ${metric('Decision runs', data.decision_runs.length)}
    </section>
    <section class="card-library-head">
      <div>
        <span class="micro-label">Card Library</span>
        <strong>Select a card to inspect how it changes execution</strong>
      </div>
      <p>Review required means the card is a governor. Context attached means the card's voice, checks, and policy are added to the run.</p>
    </section>
    <section class="hapa-card-grid">
      ${cards.map(card => renderHapaCard(card, data.placements.filter(place => place.card_id === card.id))).join('') || '<p class="empty">No cards match the current search.</p>'}
    </section>
    <section class="process-board">
      <header>
        <div>
          <span class="micro-label">Process Routing</span>
          <strong>Where cards enter execution</strong>
        </div>
        <p>Each process pulls matching global, domain, role, and process placements before it commits work.</p>
      </header>
      <div class="process-route-grid">
        ${data.processes.map(process => renderProcessRoute(process, data.placements)).join('')}
      </div>
    </section>
  `;
  els.list.querySelectorAll('[data-card-id]').forEach(cardButton => {
    cardButton.addEventListener('click', () => {
      state.selectedCardId = cardButton.dataset.cardId;
      renderCards();
    });
    cardButton.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      state.selectedCardId = cardButton.dataset.cardId;
      renderCards();
    });
  });
  els.inspectorBadge.textContent = 'cards';
  renderCardInspector(selected, data);
}

function renderHapaCard(card, placements = []) {
  const profile = cardProfile(card);
  const primaryPlacement = placements[0];
  return `
    <article class="hapa-card ${escapeAttribute(profile.kindClass)} ${card.id === state.selectedCardId ? 'selected' : ''}" data-card-id="${escapeAttribute(card.id)}" tabindex="0" role="button" aria-pressed="${card.id === state.selectedCardId ? 'true' : 'false'}">
      <div class="hapa-card-art" aria-hidden="true">
        ${cardGlyph(card)}
        <span></span>
      </div>
      <div class="hapa-card-body">
        <div class="card-title-row">
          <span class="type-pill">${escapeHtml(profile.typeLabel)}</span>
          <span class="status-pill">${escapeHtml(card.status)}</span>
        </div>
        <h3>${escapeHtml(card.name)}</h3>
        <p>${escapeHtml(profile.purpose)}</p>
        <div class="card-action-line">
          <span>${escapeHtml(placements.length ? `${placements.length} placements` : 'Ready to place')}</span>
          <span>${escapeHtml(primaryPlacement ? decisionModeLabel(primaryPlacement.decision_mode) : 'No route yet')}</span>
        </div>
        <div class="skill-row">
          ${(card.skills || []).slice(0, 3).map(skill => `<span>${escapeHtml(skill)}</span>`).join('')}
        </div>
        <div class="placement-strip">
          ${placements.slice(0, 3).map(place => renderPlacementChip(place)).join('') || '<span>Not placed</span>'}
        </div>
      </div>
    </article>
  `;
}

function renderProcessRoute(process, placements = []) {
  const routed = placements.filter(place => placementMatchesProcess(place, process));
  const requiredReviewCount = routed.filter(place => place.decision_mode === 'review_required').length;
  return `
    <article class="process-route">
      <div>
        <strong>${escapeHtml(process.name)}</strong>
        <p>${escapeHtml(process.process_key)} / ${escapeHtml(process.cadence || 'manual')} / ${escapeHtml(process.target_domain)}</p>
        <div class="process-policy">
          <span>${escapeHtml(requiredReviewCount ? `${requiredReviewCount} reviews` : 'context only')}</span>
          <span>${process.card_policy?.require_governor ? 'governor required' : 'governor optional'}</span>
        </div>
      </div>
      <div class="route-cards">
        ${routed.slice(0, 5).map(place => {
          const card = place.card || { id: place.card_id, name: place.card_id, card_kind: 'unknown', tags: [] };
          const profile = cardProfile(card);
          const modeClass = place.decision_mode === 'review_required' ? 'requires-review' : 'context-only';
          return `
            <span class="${escapeAttribute(`${modeClass} route-card-identity ${profile.kindClass}`)}">
              <i class="route-card-glyph" aria-hidden="true">${cardGlyph(card)}</i>
              <span class="route-card-copy">
                <strong>${escapeHtml(card.name || place.card_id)}</strong>
                <small>${escapeHtml(place.role)} / ${escapeHtml(decisionModeLabel(place.decision_mode))}</small>
              </span>
            </span>
          `;
        }).join('') || '<span>No routed cards</span>'}
      </div>
    </article>
  `;
}

function renderCardInspector(card, data) {
  if (!card) {
    els.inspectorBody.innerHTML = '<p class="empty">No card selected.</p>';
    return;
  }
  const placements = data.placements.filter(place => place.card_id === card.id);
  const profile = cardProfile(card);
  const processes = data.processes.filter(process => placements.some(place => placementMatchesProcess(place, process)));
  const runs = recentRunsForCard(card.id, data.decision_runs);
  els.inspectorBody.innerHTML = `
    <div class="selected-card-mini ${escapeAttribute(profile.kindClass)}">
      <div class="hapa-card-art" aria-hidden="true">${cardGlyph(card)}</div>
      <div>
        <span class="type-pill">${escapeHtml(profile.typeLabel)}</span>
        <h3>${escapeHtml(card.name)}</h3>
        <p>${escapeHtml(profile.purpose)}</p>
      </div>
    </div>
    ${kv('Source', card.source_node)}
    ${kv('Owner', card.owner_identity_id)}
    ${kv('Card ref', card.card_ref)}
    ${kv('Product identity', 'Specialized Hapa Card')}
    ${kv('Commerce link', `${card.product_identity?.commerce?.link_state || 'unlinked'} / ${card.product_identity?.commerce?.projection_state || 'not projected'}`)}
    ${kv('Static identity art', 'Deterministic Card-kind glyph')}
    ${kv('Placements', placements.length)}
    ${kv('Decision mode', placementModes(placements))}
    <div class="section">
      <h3>Voice</h3>
      <p class="context-copy">${escapeHtml(card.context?.voice || 'Context is attached when this card is routed into a process.')}</p>
    </div>
    <div class="section">
      <h3>Decision Bias</h3>
      <p class="context-copy">${escapeHtml(card.context?.decision_bias || 'No decision bias recorded.')}</p>
    </div>
    <div class="section">
      <h3>Checks</h3>
      <div class="check-list">
        ${(card.context?.checks || []).map(check => `<span>${escapeHtml(check)}</span>`).join('') || '<span>No checks recorded</span>'}
      </div>
    </div>
    <div class="section">
      <h3>Placements</h3>
      ${placements.map(place => `
        <article class="placement-card">
          <strong>${escapeHtml(roleLabel(place.role))} / ${escapeHtml(decisionModeLabel(place.decision_mode))}</strong>
          <p>${escapeHtml(place.target_type)}:${escapeHtml(place.target_id)} / ${escapeHtml(place.cadence || 'as-needed')}</p>
          <small>${escapeHtml(place.metadata?.surface || 'Placement')}</small>
        </article>
      `).join('') || '<p class="empty">No placements recorded.</p>'}
    </div>
    <div class="section">
      <h3>Processes</h3>
      ${processes.map(process => `<article class="placement-card"><strong>${escapeHtml(process.name)}</strong><p>${escapeHtml(process.metadata?.description || process.process_key)}</p></article>`).join('') || '<p class="empty">No process routes for this card.</p>'}
    </div>
    <div class="section">
      <h3>Recent Runs</h3>
      ${runs.slice(0, 4).map(run => `
        <article class="placement-card run-card">
          <strong>${escapeHtml(run.process_key)} / ${escapeHtml(run.status)}</strong>
          <p>${escapeHtml(run.subject_type)}:${escapeHtml(run.subject_id)} / ${escapeHtml(run.result?.decision || 'context_attached')}</p>
          <small>${escapeHtml(new Date(run.created_at).toLocaleString())}</small>
        </article>
      `).join('') || '<p class="empty">No decision runs include this card yet.</p>'}
    </div>
  `;
}

function cardMatchesCardSearch(card, data) {
  if (!state.query) return true;
  const placements = data.placements.filter(place => place.card_id === card.id);
  const processes = data.processes.filter(process => placements.some(place => placementMatchesProcess(place, process)));
  const haystack = [
    card.name,
    card.card_kind,
    card.source_node,
    card.card_ref,
    card.context?.voice,
    card.context?.decision_bias,
    ...(card.context?.checks || []),
    ...(card.skills || []),
    ...(card.tags || []),
    ...placements.flatMap(place => [place.role, place.decision_mode, place.target_type, place.target_id, place.cadence]),
    ...processes.flatMap(process => [process.name, process.process_key, process.target_domain])
  ].join(' ').toLowerCase();
  return haystack.includes(state.query);
}

function cardProfile(card) {
  if (card.card_kind === 'protocol') {
    return {
      typeLabel: 'Protocol Guardrail',
      kindClass: 'protocol-card',
      purpose: 'Applies provenance, audit, rollback, and source-truth checks before decisions commit.'
    };
  }
  if ((card.tags || []).includes('inventory')) {
    return {
      typeLabel: 'Inventory Avatar',
      kindClass: 'inventory-card',
      purpose: 'Reviews stock truth, replenishment risk, and in-stock actions before execution.'
    };
  }
  return {
    typeLabel: 'Forecast Avatar',
    kindClass: 'forecast-card',
    purpose: 'Reviews demand assumptions, forecast quality, and promotion deltas in planning cycles.'
  };
}

function cardGlyph(card) {
  const profile = cardProfile(card);
  if (profile.kindClass === 'protocol-card') {
    return '<svg viewBox="0 0 96 96"><path d="M18 50 36 24h24l18 26-30 30Z"/><path d="M30 50h36M48 24v56M36 24l12 26 12-26"/></svg>';
  }
  if (profile.kindClass === 'inventory-card') {
    return '<svg viewBox="0 0 96 96"><path d="M18 34 48 18l30 16v34L48 84 18 68Z"/><path d="M18 34l30 16 30-16M48 50v34"/><path d="M32 62h14M32 70h22"/></svg>';
  }
  return '<svg viewBox="0 0 96 96"><path d="M20 70c8-22 20-34 36-34 10 0 17 5 20 14"/><path d="M22 74h56M30 58l10 8 16-22 12 12 8-18"/><circle cx="36" cy="26" r="10"/></svg>';
}

function shortTarget(place) {
  return `${place.target_type.replace('catalog_domain', 'domain')}:${place.target_id.replace('all-decisions', 'all')}`;
}

function placementModes(placements = []) {
  return [...new Set(placements.map(place => decisionModeLabel(place.decision_mode)).filter(Boolean))].join(', ') || 'Context attached';
}

function decisionModeLabel(mode = '') {
  if (mode === 'review_required') return 'Review required';
  if (mode === 'context') return 'Context attached';
  return mode.replace(/_/g, ' ') || 'Context attached';
}

function roleLabel(role = '') {
  if (role === 'governor') return 'Governor';
  if (role === 'advisor') return 'Advisor';
  if (role === 'protocol') return 'Protocol';
  return role.replace(/_/g, ' ') || 'Placement';
}

function renderPlacementChip(place) {
  const modeClass = place.decision_mode === 'review_required' ? 'requires-review' : 'context-only';
  return `
    <span class="placement-chip ${escapeAttribute(modeClass)}">
      <strong>${escapeHtml(roleLabel(place.role))}</strong>
      <small>${escapeHtml(shortTarget(place))}</small>
    </span>
  `;
}

function recentRunsForCard(cardId, runs = []) {
  return runs
    .filter(run => (run.card_context?.routed_cards || run.result?.routed_cards || []).some(routed => routed.card_id === cardId))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

function placementMatchesProcess(place, process) {
  if (place.target_type === 'process' && place.target_id === process.process_key) return true;
  if (place.target_type === 'catalog_domain' && place.target_id === process.target_domain) return true;
  if (place.target_type === 'governance' && place.target_id === 'all-decisions') return true;
  return false;
}

function renderForecast() {
  const dashboard = selectedForecastDashboard();
  const metricConfig = forecastMetricConfig();
  const rows = forecastFilteredRows(dashboard);
  const demandSeries = demandSeriesFromRows(dashboard.table.buckets || [], rows);
  const activeOverrideCount = activeForecastOverrides().length;
  els.listTitle.textContent = 'Forecast Dashboard';
  els.listMeta.textContent = `${rows.length} ${state.forecastGrain} rows / ${state.forecastIncrement} / ${metricConfig.label} / ${activeOverrideCount} changes`;
  els.list.className = 'list forecast-dashboard';
  els.list.innerHTML = `
    ${forecastControls(dashboard, metricConfig)}
    ${staticDemandLineChart(demandSeries)}
    ${staticForecastTable({ ...dashboard, table: { ...dashboard.table, rows } }, metricConfig)}
  `;
  attachForecastControls();
  els.inspectorBadge.textContent = 'forecast';
  renderForecastInspector(dashboard, metricConfig);
}

function renderForecastInspector(dashboard, metricConfig) {
  const changes = activeForecastOverrides();
  els.inspectorBody.innerHTML = `
    ${kv('Grain', state.forecastGrain)}
    ${kv('Time unit', state.forecastIncrement)}
    ${kv('Metric', metricConfig.label)}
    ${kv('Changes', changes.length)}
    ${kv('Forecasts', demo.summary.forecast_runs)}
    <div class="section">
      <h3>Assumption Set</h3>
      <p class="empty">${escapeHtml(dashboard.assumption_set?.name || 'No assumption set')}</p>
    </div>
    <div class="section">
      <h3>Change Ledger</h3>
      ${changes.length ? changes.slice(0, 8).map(change => `
        <article class="change-card">
          <strong>${escapeHtml(change.scope_label)} / ${escapeHtml(change.bucket_label)}</strong>
          <p>${escapeHtml(change.metric_label)}: ${formatMetricValue(change.original_value, metricConfigForKey(change.metric))} -> ${formatMetricValue(change.override_value, metricConfigForKey(change.metric))}</p>
          <small>${escapeHtml(change.reason)} / ${escapeHtml(new Date(change.created_at).toLocaleString())}</small>
          <button type="button" data-revert-override="${escapeAttribute(change.id)}">Revert</button>
        </article>
      `).join('') : '<p class="empty">No forecast changes for this grain and time unit.</p>'}
      ${changes.length ? '<button type="button" id="clearForecastOverrides">Clear changes</button>' : ''}
    </div>
  `;
  attachForecastLedgerControls();
}

function selectedForecastDashboard() {
  return demo.forecast_dashboards?.[state.forecastIncrement]?.[state.forecastGrain]
    || demo.forecast_dashboards?.[state.forecastGrain]
    || demo.forecast_dashboard;
}

function forecastMetricConfig() {
  return FORECAST_METRICS.find(metric => metric.key === state.forecastMetric) || FORECAST_METRICS[0];
}

function forecastControls(dashboard, metricConfig) {
  const filterLabels = [
    state.query ? `Search: ${state.query}` : '',
    state.category ? `Category: ${state.category}` : '',
    state.brand ? `Brand: ${state.brand}` : '',
    state.status ? `State: ${state.status}` : ''
  ].filter(Boolean);
  return `
    <section class="forecast-toolbar" aria-label="Forecast table controls">
      <label>
        <span>Metric</span>
        <select id="forecastMetric">
          ${FORECAST_METRICS.map(metric => `<option value="${escapeAttribute(metric.key)}" ${metric.key === state.forecastMetric ? 'selected' : ''}>${escapeHtml(metric.label)}</option>`).join('')}
        </select>
      </label>
      <label>
        <span>Grain</span>
        <select id="forecastGrain">
          ${['category', 'brand', 'state', 'sku'].map(grain => `<option value="${escapeAttribute(grain)}" ${grain === state.forecastGrain ? 'selected' : ''}>${escapeHtml(grain)}</option>`).join('')}
        </select>
      </label>
      <label>
        <span>Time unit</span>
        <select id="forecastIncrement">
          ${FORECAST_INCREMENTS.map(increment => `<option value="${escapeAttribute(increment.key)}" ${increment.key === state.forecastIncrement ? 'selected' : ''}>${escapeHtml(increment.label)}</option>`).join('')}
        </select>
      </label>
      <label class="reason-field">
        <span>Reason</span>
        <input id="forecastOverrideReason" value="${escapeAttribute(state.forecastOverrideReason)}" />
      </label>
      <div class="forecast-legend" aria-label="Actual and forecast legend">
        <span class="legend-chip actual">Actual</span>
        <span class="legend-chip forecast">Forecast</span>
        <span class="legend-chip modified">Modified</span>
      </div>
      <p>${escapeHtml(metricConfig.actual)} switches to ${escapeHtml(metricConfig.forecast)} at the forecast boundary. ${filterLabels.length ? `Filters: ${filterLabels.join(' / ')}` : 'Sidebar search and filters apply to this table.'}</p>
    </section>
  `;
}

function attachForecastControls() {
  const metricSelect = els.list.querySelector('#forecastMetric');
  const grainSelect = els.list.querySelector('#forecastGrain');
  const incrementSelect = els.list.querySelector('#forecastIncrement');
  const reasonInput = els.list.querySelector('#forecastOverrideReason');
  metricSelect?.addEventListener('change', () => {
    state.forecastMetric = metricSelect.value;
    renderForecast();
  });
  grainSelect?.addEventListener('change', () => {
    state.forecastGrain = grainSelect.value;
    renderForecast();
  });
  incrementSelect?.addEventListener('change', () => {
    state.forecastIncrement = incrementSelect.value;
    renderForecast();
  });
  reasonInput?.addEventListener('input', () => {
    state.forecastOverrideReason = reasonInput.value.trim() || 'planning adjustment';
  });
  els.list.querySelectorAll('[data-override-apply]').forEach(button => {
    button.addEventListener('click', () => {
      applyForecastOverride(button);
    });
  });
}

function forecastFilteredRows(dashboard) {
  return (dashboard.table.rows || []).filter(row => forecastRowMatches(row));
}

function forecastRowMatches(row) {
  const rowItems = (row.skus || []).map(sku => demo.items.find(item => item.sku === sku)).filter(Boolean);
  const text = [
    row.key,
    row.label,
    row.level,
    row.risk_state,
    ...(row.skus || []),
    ...rowItems.flatMap(item => [item.sku_name, item.brand, item.category, item.status])
  ].join(' ').toLowerCase();
  return (!state.query || text.includes(state.query))
    && (!state.category || rowItems.some(item => item.category === state.category) || row.label === state.category)
    && (!state.brand || rowItems.some(item => item.brand === state.brand) || row.label === state.brand)
    && (!state.status || rowItems.some(item => item.status === state.status) || row.label === state.status);
}

function demandSeriesFromRows(buckets, rows) {
  return buckets.map((bucket, bucketIndex) => {
    const demand = rows.reduce((total, row) => total + Number(effectiveMetricValue(row, row.buckets[bucketIndex], 'demand_units', bucketIndex) || 0), 0);
    const revenue = rows.reduce((total, row) => total + Number(effectiveMetricValue(row, row.buckets[bucketIndex], 'revenue', bucketIndex) || 0), 0);
    return { ...bucket, demand_units: demand, revenue };
  });
}

function staticDemandLineChart(series = []) {
  const maxDemand = Math.max(1, ...series.map(point => Number(point.demand_units || 0)));
  const width = 720;
  const height = 210;
  const padX = 32;
  const padY = 24;
  const innerWidth = width - padX * 2;
  const innerHeight = height - padY * 2;
  const step = series.length > 1 ? innerWidth / (series.length - 1) : innerWidth;
  const points = series.map((point, index) => {
    const x = padX + index * step;
    const y = padY + innerHeight - (Number(point.demand_units || 0) / maxDemand) * innerHeight;
    return `${roundSvg(x)},${roundSvg(y)}`;
  }).join(' ');
  return `
    <section class="forecast-chart" aria-label="Sales and demand line chart">
      <div class="forecast-chart-head">
        <strong>Sales / Demand Trend</strong>
        <span>bars plus line, filtered to the current table</span>
      </div>
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Actual sales and forecast demand by week">
        <line class="axis" x1="${padX}" y1="${height - padY}" x2="${width - padX}" y2="${height - padY}"></line>
        ${series.map((point, index) => {
          const barWidth = Math.max(12, step * 0.42);
          const x = padX + index * step - barWidth / 2;
          const barHeight = Math.max(3, (Number(point.demand_units || 0) / maxDemand) * innerHeight);
          const y = height - padY - barHeight;
          return `<rect class="histogram-bar ${point.kind}" x="${roundSvg(x)}" y="${roundSvg(y)}" width="${roundSvg(barWidth)}" height="${roundSvg(barHeight)}"></rect>`;
        }).join('')}
        <polyline class="demand-line" points="${points}"></polyline>
        ${series.map((point, index) => {
          const [x, y] = points.split(' ')[index].split(',');
          return `<circle class="demand-point ${point.kind}" cx="${x}" cy="${y}" r="4"></circle>`;
        }).join('')}
      </svg>
      <div class="chart-labels">
        ${series.map(point => `<span>${escapeHtml(point.label)}</span>`).join('')}
      </div>
    </section>
    <section class="forecast-mini-bars" aria-label="Demand bucket details">
      ${series.map(point => `
        <article class="forecast-bar ${point.kind}">
          <div class="bar-track"><span style="height:${Math.max(4, Math.round((point.demand_units / maxDemand) * 100))}%"></span></div>
          <strong>${escapeHtml(point.label)}</strong>
          <small>${Math.round(point.demand_units)} units / $${formatMoney(point.revenue)}</small>
        </article>
      `).join('')}
    </section>
  `;
}

function staticForecastTable(dashboard, metricConfig) {
  const buckets = dashboard.table.buckets || [];
  return `
    <section class="forecast-table-wrap">
      <table class="forecast-table">
        <thead><tr><th>Scope</th>${buckets.map(bucket => `<th class="${escapeAttribute(bucket.kind)}-period"><span>${escapeHtml(bucket.label)}</span><small>${bucket.kind === 'actual' ? escapeHtml(metricConfig.actual) : escapeHtml(metricConfig.forecast)}</small></th>`).join('')}</tr></thead>
        <tbody>
          ${(dashboard.table.rows || []).slice(0, 12).map(row => `
            <tr class="metric-row">
              <th><strong>${escapeHtml(row.label)}</strong><small>${escapeHtml(row.level)} / ${row.sku_count} SKU / ${escapeHtml(row.risk_state)}</small></th>
              ${row.buckets.map((bucket, bucketIndex) => renderMetricCell(row, bucket, bucketIndex, metricConfig)).join('')}
            </tr>
            <tr class="yoy-row"><th>YoY demand</th>${row.buckets.map(bucket => `<td>${bucket.yoy.units_variance_percent > 0 ? '+' : ''}${bucket.yoy.units_variance_percent}%</td>`).join('')}</tr>
          `).join('') || `<tr><td colspan="${buckets.length + 1}">No forecast dashboard rows.</td></tr>`}
        </tbody>
      </table>
    </section>
  `;
}

function renderMetricCell(row, bucket, bucketIndex, metricConfig) {
  const base = metricValue(bucket, metricConfig.key);
  const override = forecastOverrideFor(row, bucket, metricConfig.key);
  const effective = bucket.kind === 'forecast' && override ? Number(override.override_value) : base;
  const classes = [
    bucket.kind === 'actual' ? 'actual-cell' : 'forecast-cell',
    override ? 'modified-cell' : ''
  ].filter(Boolean).join(' ');
  if (bucket.kind !== 'forecast') {
    return `<td class="${classes}"><strong>${formatMetricValue(effective, metricConfig)}</strong><small>actual</small></td>`;
  }
  return `
    <td class="${classes}">
      <strong>${formatMetricValue(effective, metricConfig)}</strong>
      <small>${override ? 'modified forecast' : 'forecast'}</small>
      <div class="override-control">
        <input
          type="number"
          min="0"
          step="${escapeAttribute(metricInputStep(metricConfig))}"
          value="${escapeAttribute(formatInputValue(effective, metricConfig))}"
          aria-label="Override ${escapeAttribute(row.label)} ${escapeAttribute(bucket.label)} ${escapeAttribute(metricConfig.label)}"
        />
        <button
          type="button"
          data-override-apply="true"
          data-row-key="${escapeAttribute(row.key)}"
          data-row-label="${escapeAttribute(row.label)}"
          data-bucket-index="${bucketIndex}"
          data-bucket-start="${escapeAttribute(bucket.bucket_start)}"
          data-bucket-label="${escapeAttribute(bucket.label)}"
          data-metric="${escapeAttribute(metricConfig.key)}"
        >Set</button>
      </div>
    </td>
  `;
}

function metricValue(bucket, metricKey) {
  if (!bucket) return 0;
  const effective = bucket.effective || {};
  if (metricKey === 'demand_units') return bucket.kind === 'actual' ? effective.units_sold : effective.projected_units;
  if (metricKey === 'revenue') return bucket.kind === 'actual' ? effective.revenue_sold : effective.projected_revenue;
  if (metricKey === 'cost') return bucket.kind === 'actual' ? effective.total_cost : effective.cost_of_goods_sold;
  if (metricKey === 'inventory') return bucket.kind === 'actual' ? bucket.supply?.on_hand_units : effective.projected_inventory_on_hand;
  if (metricKey === 'supply') return bucket.supply?.on_hand_time_units;
  if (metricKey === 'on_order') return bucket.supply?.on_order_units;
  return bucket.kind === 'actual' ? effective.units_sold : effective.projected_units;
}

function effectiveMetricValue(row, bucket, metricKey, bucketIndex) {
  const base = metricValue(bucket, metricKey);
  if (bucket?.kind !== 'forecast') return base;
  const override = forecastOverrideFor(row, bucket, metricKey, bucketIndex);
  return override ? Number(override.override_value) : base;
}

function formatMetricValue(value, metricConfig) {
  const number = Number(value || 0);
  if (metricConfig.format === 'money') return `$${formatMoney(number)}`;
  if (metricConfig.format === 'decimal') return number.toLocaleString(undefined, { maximumFractionDigits: 2 });
  return Math.round(number).toLocaleString();
}

function metricInputStep(metricConfig) {
  if (metricConfig.format === 'decimal') return '0.1';
  return '1';
}

function formatInputValue(value, metricConfig) {
  const number = Number(value || 0);
  if (metricConfig.format === 'decimal') return number.toFixed(2);
  return String(Math.round(number));
}

function loadForecastOverrides() {
  try {
    if (!globalThis.localStorage) return memoryForecastOverrides;
    const parsed = JSON.parse(localStorage.getItem(FORECAST_OVERRIDE_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return memoryForecastOverrides;
  }
}

function saveForecastOverrides() {
  memoryForecastOverrides = [...state.forecastOverrides];
  try {
    if (globalThis.localStorage) localStorage.setItem(FORECAST_OVERRIDE_STORAGE_KEY, JSON.stringify(state.forecastOverrides));
  } catch {
    // Static demo keeps in-memory changes when browser storage is unavailable.
  }
}

function activeForecastOverrides() {
  return state.forecastOverrides
    .filter(change => change.increment === state.forecastIncrement && change.grain === state.forecastGrain)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

function forecastOverrideKey({ rowKey, bucketStart, metric }) {
  return [state.forecastIncrement, state.forecastGrain, rowKey, bucketStart, metric].join('|');
}

function forecastOverrideFor(row, bucket, metric, bucketIndex = 0) {
  const key = forecastOverrideKey({
    rowKey: row.key,
    bucketStart: bucket?.bucket_start || bucketIndex,
    metric
  });
  return state.forecastOverrides.find(change => change.key === key) || null;
}

function applyForecastOverride(button) {
  const cell = button.closest('td');
  const input = cell?.querySelector('input');
  const overrideValue = Number(input?.value);
  if (!Number.isFinite(overrideValue) || overrideValue < 0) return;
  const dashboard = selectedForecastDashboard();
  const row = (dashboard.table.rows || []).find(item => item.key === button.dataset.rowKey);
  const bucketIndex = Number(button.dataset.bucketIndex || 0);
  const bucket = row?.buckets?.[bucketIndex];
  if (!row || !bucket) return;
  const metric = button.dataset.metric || state.forecastMetric;
  const metricConfig = metricConfigForKey(metric);
  const originalValue = metricValue(bucket, metric);
  const key = forecastOverrideKey({
    rowKey: row.key,
    bucketStart: button.dataset.bucketStart,
    metric
  });
  const change = {
    id: `forecast-change-${Date.now()}`,
    key,
    created_at: new Date().toISOString(),
    increment: state.forecastIncrement,
    grain: state.forecastGrain,
    scope_key: row.key,
    scope_label: button.dataset.rowLabel || row.label,
    bucket_start: button.dataset.bucketStart,
    bucket_label: button.dataset.bucketLabel || bucket.label,
    metric,
    metric_label: metricConfig.label,
    original_value: originalValue,
    override_value: overrideValue,
    reason: state.forecastOverrideReason || 'planning adjustment',
    actor: 'pages-demo-user'
  };
  state.forecastOverrides = [change, ...state.forecastOverrides.filter(item => item.key !== key)];
  saveForecastOverrides();
  renderForecast();
}

function attachForecastLedgerControls() {
  els.inspectorBody.querySelectorAll('[data-revert-override]').forEach(button => {
    button.addEventListener('click', () => {
      state.forecastOverrides = state.forecastOverrides.filter(change => change.id !== button.dataset.revertOverride);
      saveForecastOverrides();
      renderForecast();
    });
  });
  els.inspectorBody.querySelector('#clearForecastOverrides')?.addEventListener('click', () => {
    const activeKeys = new Set(activeForecastOverrides().map(change => change.key));
    state.forecastOverrides = state.forecastOverrides.filter(change => !activeKeys.has(change.key));
    saveForecastOverrides();
    renderForecast();
  });
}

function metricConfigForKey(metric) {
  return FORECAST_METRICS.find(item => item.key === metric) || FORECAST_METRICS[0];
}

function renderOps() {
  const summary = demo.ops.summary;
  els.listTitle.textContent = 'Operations';
  els.listMeta.textContent = `${summary.next_cycle_artifacts} artifacts / ${summary.next_cycle_test_runs} test runs`;
  els.list.className = 'list';
  els.list.innerHTML = telemetry([
    ['Connectors', summary.connector_runs],
    ['Work orders', summary.quality_work_orders],
    ['Backups', summary.backup_runs],
    ['Release gates', summary.release_gate_evaluations]
  ]) + [
    ['Schema migrations', demo.ops.schema],
    ['Connector runs', demo.ops.connector_runs],
    ['Projection exports', demo.ops.projection_exports],
    ['Quality work orders', demo.ops.quality_work_orders],
    ['Commercial readiness', demo.ops.commercial_readiness_records]
  ].map(([title, rows]) => `<article class="checkpoint"><strong>${escapeHtml(title)}</strong><p>${rows.length} rows sampled from the local operations scaffold.</p></article>`).join('');
  els.inspectorBadge.textContent = 'ops';
  els.inspectorBody.innerHTML = `
    ${kv('Artifacts', summary.next_cycle_artifacts)}
    ${kv('Test runs', summary.next_cycle_test_runs)}
    ${kv('Audit events', summary.audit_events)}
    ${kv('Media assets', summary.media_assets)}
    <div class="section">
      <h3>Surface Parity</h3>
      <p class="empty">The live node exposes API, CLI, web, desktop, and docs coverage from the same core feature spine.</p>
    </div>
  `;
}

function renderDocs() {
  els.listTitle.textContent = 'Documentation';
  els.listMeta.textContent = `${demo.docs.length} docs in manifest`;
  els.list.className = 'list';
  els.list.innerHTML = demo.docs.map(doc => `
    <article class="row">
      <div>
        <strong><a class="doc-link" href="${escapeAttribute(doc.path.replace(/^docs\//, ''))}">${escapeHtml(doc.title)}</a></strong>
        <small>${escapeHtml((doc.covers || []).slice(0, 6).join(', '))}</small>
      </div>
      <span class="badge">${escapeHtml(doc.id)}</span>
    </article>
  `).join('');
  els.inspectorBadge.textContent = 'docs';
  els.inspectorBody.innerHTML = `
    ${kv('Docs', demo.docs.length)}
    ${kv('Endpoints', Object.keys(demo.capabilities.endpoints).length)}
    ${kv('CLI commands', demo.capabilities.cli_commands.length)}
    ${kv('Web controls', demo.capabilities.web_controls.length)}
    <div class="section">
      <h3>Hosted Demo Boundary</h3>
      <p class="empty">GitHub Pages is a read-only snapshot. Run the local node for authenticated writes, imports, market retrieval, forecasts, and board drain operations.</p>
    </div>
  `;
}

function telemetry(items) {
  return `<section class="telemetry-grid">${items.map(([label, value]) => metric(label, value)).join('')}</section>`;
}

function metric(label, value) {
  return `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`;
}

function kv(label, value) {
  return `<div class="kv"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value ?? ''))}</strong></div>`;
}

function formatMoney(value = 0) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function roundSvg(value) {
  return Number(value || 0).toFixed(2);
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function escapeAttribute(value = '') {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

init().catch(error => {
  els.listTitle.textContent = 'Demo unavailable';
  els.listMeta.textContent = 'Load failed';
  els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
});
