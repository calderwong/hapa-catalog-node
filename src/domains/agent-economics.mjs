import { randomUUID } from 'node:crypto';

const COST_TYPES = ['compute', 'model', 'data', 'tool', 'adapter', 'human_review'];
const now = () => new Date().toISOString();
const id = prefix => `${prefix}_${randomUUID()}`;
const enc = value => JSON.stringify(value ?? null);
const dec = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const required = (value, field) => { const text = String(value || '').trim(); if (!text) throw new Error(`${field} is required`); return text; };
const round = value => Math.round(Number(value || 0) * 10000) / 10000;

function assertReferenceOnly(value, path = 'retirement') {
  const forbidden = /(secret|password|token_value|api_key|private_key|credential_value|raw_memory|memory_content)/i;
  if (Array.isArray(value)) return value.forEach((entry, index) => assertReferenceOnly(entry, `${path}[${index}]`));
  if (!value || typeof value !== 'object') return;
  for (const [key, entry] of Object.entries(value)) {
    if (forbidden.test(key)) throw new Error(`${path}.${key} must be an opaque reference, not material`);
    assertReferenceOnly(entry, `${path}.${key}`);
  }
}

function cost(row) { return row ? { ...row, amount: Number(row.amount), evidence: dec(row.evidence, []), source: dec(row.source, {}) } : null; }
function scorecard(row) { return row ? { ...row, realized_value: Number(row.realized_value), operating_cost: Number(row.operating_cost), net_value: Number(row.net_value), cost_breakdown: dec(row.cost_breakdown, {}), activity: dec(row.activity, {}), flags: dec(row.flags, []), comparisons: dec(row.comparisons, []), evidence: dec(row.evidence, []), source: dec(row.source, {}) } : null; }
function retirement(row) { return row ? { ...row, assignment_transfer: dec(row.assignment_transfer, {}), memory_transfer: dec(row.memory_transfer, {}), budget_release: dec(row.budget_release, {}), credential_release: dec(row.credential_release, {}), lineage: dec(row.lineage, {}), history: dec(row.history, []), source: dec(row.source, {}) } : null; }

export class AgentEconomicsDomain {
  constructor(store, operatorShells, authorityCapital, outcomeScorecards) {
    this.store = store;
    this.db = store.db;
    this.operatorShells = operatorShells;
    this.authority = authorityCapital;
    this.outcomes = outcomeScorecards;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_cost_entries (
        id TEXT PRIMARY KEY, shell_id TEXT NOT NULL, agent_id TEXT NOT NULL, cost_type TEXT NOT NULL,
        amount REAL NOT NULL, currency TEXT NOT NULL, provider TEXT NOT NULL, scope_key TEXT NOT NULL,
        period_start TEXT NOT NULL, period_end TEXT NOT NULL, occurred_at TEXT NOT NULL,
        run_id TEXT, decision_id TEXT, proposal_id TEXT, action_id TEXT,
        idempotency_key TEXT NOT NULL UNIQUE, evidence TEXT NOT NULL, truth_class TEXT NOT NULL,
        source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_agent_cost_shell_period ON agent_cost_entries(shell_id,period_start,period_end,cost_type);
      CREATE TABLE IF NOT EXISTS agent_economic_scorecards (
        id TEXT PRIMARY KEY, shell_id TEXT NOT NULL, agent_id TEXT NOT NULL,
        period_start TEXT NOT NULL, period_end TEXT NOT NULL, currency TEXT NOT NULL,
        realized_value REAL NOT NULL, operating_cost REAL NOT NULL, net_value REAL NOT NULL,
        cost_breakdown TEXT NOT NULL, activity TEXT NOT NULL, flags TEXT NOT NULL, comparisons TEXT NOT NULL,
        evidence TEXT NOT NULL, truth_class TEXT NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_agent_economic_scorecards_shell ON agent_economic_scorecards(shell_id,period_end DESC);
      CREATE TABLE IF NOT EXISTS agent_retirements (
        id TEXT PRIMARY KEY, shell_id TEXT NOT NULL UNIQUE, agent_id TEXT NOT NULL,
        successor_shell_id TEXT NOT NULL, status TEXT NOT NULL, reason TEXT NOT NULL,
        assignment_transfer TEXT NOT NULL, memory_transfer TEXT NOT NULL,
        budget_release TEXT NOT NULL, credential_release TEXT NOT NULL,
        lineage TEXT NOT NULL, history TEXT NOT NULL, source TEXT NOT NULL,
        actor TEXT NOT NULL, created_at TEXT NOT NULL, completed_at TEXT NOT NULL
      );
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.agent-economic-governance.v1',
      cost_types: COST_TYPES,
      allocation_dimensions: ['agent', 'run', 'decision', 'proposal', 'action', 'scope', 'provider', 'period'],
      flags: ['potentially_duplicative', 'idle', 'uneconomic'],
      retirement: ['freeze_new_work', 'preserve_lineage', 'transfer_assignments', 'transfer_memory_references', 'close_and_release_budgets', 'release_credential_references'],
      private_material_policy: 'references_only'
    };
  }

  recordCost(input = {}) {
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const shell = this.operatorShells.getShell(shellId);
    if (!shell.ok) return shell;
    const type = required(input.cost_type || input.costType, 'cost_type');
    if (!COST_TYPES.includes(type)) throw new Error(`unsupported cost_type: ${type}`);
    const amount = Number(input.amount); if (!Number.isFinite(amount) || amount < 0) throw new Error('cost amount must be non-negative');
    const key = required(input.idempotency_key || input.idempotencyKey, 'idempotency_key');
    const replay = cost(this.db.prepare('SELECT * FROM agent_cost_entries WHERE idempotency_key=?').get(key));
    if (replay) return { ok: true, created: false, replayed: true, cost: replay };
    const row = {
      id: input.id || id('agent_cost'), shell_id: shellId, agent_id: shell.shell.registry_agent_id,
      cost_type: type, amount, currency: input.currency || 'USD', provider: input.provider || 'local',
      scope_key: required(input.scope_key || input.scopeKey || shell.resolved_scope.intersection_key, 'scope_key'),
      period_start: required(input.period_start || input.periodStart, 'period_start'),
      period_end: required(input.period_end || input.periodEnd, 'period_end'),
      occurred_at: input.occurred_at || input.occurredAt || now(),
      run_id: input.run_id || null, decision_id: input.decision_id || null,
      proposal_id: input.proposal_id || null, action_id: input.action_id || null,
      idempotency_key: key, evidence: input.evidence || [], truth_class: input.truth_class || 'unclassified',
      source: input.source || {}, actor: input.actor || 'local_operator', created_at: now()
    };
    this.db.prepare('INSERT INTO agent_cost_entries(id,shell_id,agent_id,cost_type,amount,currency,provider,scope_key,period_start,period_end,occurred_at,run_id,decision_id,proposal_id,action_id,idempotency_key,evidence,truth_class,source,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(row.id,row.shell_id,row.agent_id,row.cost_type,row.amount,row.currency,row.provider,row.scope_key,row.period_start,row.period_end,row.occurred_at,row.run_id,row.decision_id,row.proposal_id,row.action_id,row.idempotency_key,enc(row.evidence),row.truth_class,enc(row.source),row.actor,row.created_at);
    this.store.audit({ actor: row.actor, action: 'agent_economics.cost_recorded', objectType: 'agent_cost_entry', objectId: row.id, summary: `${shellId} / ${type} / ${row.currency} ${amount}`, payload: { agent_id: row.agent_id, scope_key: row.scope_key, provider: row.provider, period: [row.period_start,row.period_end], run_id:row.run_id,decision_id:row.decision_id,proposal_id:row.proposal_id,action_id:row.action_id,truth_class:row.truth_class } });
    return { ok: true, created: true, replayed: false, cost: this.getCost(row.id).cost };
  }

  getCost(costId) { const row = cost(this.db.prepare('SELECT * FROM agent_cost_entries WHERE id=?').get(costId)); return row ? { ok: true, cost: row } : { ok: false, error_code: 'agent_cost_not_found', message: costId }; }
  costs({ shell_id = '', cost_type = '', provider = '', period_start = '', period_end = '' } = {}) {
    const filters=[]; const values=[];
    if(shell_id){filters.push('shell_id=?');values.push(shell_id);} if(cost_type){filters.push('cost_type=?');values.push(cost_type);} if(provider){filters.push('provider=?');values.push(provider);}
    if(period_start){filters.push('period_end>?');values.push(period_start);} if(period_end){filters.push('period_start<?');values.push(period_end);}
    return { ok:true, costs:this.db.prepare(`SELECT * FROM agent_cost_entries${filters.length?` WHERE ${filters.join(' AND ')}`:''} ORDER BY occurred_at,id`).all(...values).map(cost) };
  }

  buildScorecard(input = {}) {
    const scorecardId = input.id || id('agent_economic_scorecard');
    const existing = this.getScorecard(scorecardId); if(existing.ok)return{...existing,replayed:true};
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const shellResult = this.operatorShells.getShell(shellId); if(!shellResult.ok)return shellResult;
    const periodStart = required(input.period_start || input.periodStart, 'period_start');
    const periodEnd = required(input.period_end || input.periodEnd, 'period_end');
    const entries = this.costs({shell_id:shellId,period_start:periodStart,period_end:periodEnd}).costs;
    const costBreakdown = Object.fromEntries(COST_TYPES.map(type=>[type,round(entries.filter(entry=>entry.cost_type===type).reduce((sum,entry)=>sum+entry.amount,0))]));
    const operatingCost = round(Object.values(costBreakdown).reduce((sum,value)=>sum+value,0));
    const outcomes = this.outcomes.outcomes({shell_id:shellId}).outcomes.filter(outcome=>outcome.observed_at>=periodStart&&outcome.observed_at<periodEnd);
    const realizedValue = round(outcomes.reduce((sum,outcome)=>sum+Number(outcome.realized.margin??outcome.realized.value??outcome.realized.amount??0),0));
    const activity = this.activity(shellId, periodStart, periodEnd);
    const comparisons = this.overlapComparisons(shellResult.shell);
    const flags=[];
    if(comparisons.some(row=>row.capability_similarity>=0.6&&row.shared_scope_ids.length))flags.push({code:'potentially_duplicative',severity:'medium',evidence:comparisons.filter(row=>row.capability_similarity>=0.6&&row.shared_scope_ids.length)});
    if(activity.total===0)flags.push({code:'idle',severity:'medium',evidence:activity});
    if(realizedValue-operatingCost<0)flags.push({code:'uneconomic',severity:'high',evidence:{realized_value:realizedValue,operating_cost:operatingCost}});
    const createdAt=now();
    const row={id:scorecardId,shell_id:shellId,agent_id:shellResult.shell.registry_agent_id,period_start:periodStart,period_end:periodEnd,currency:input.currency||'USD',realized_value:realizedValue,operating_cost:operatingCost,net_value:round(realizedValue-operatingCost),cost_breakdown:costBreakdown,activity,flags,comparisons,evidence:[...entries.map(entry=>({kind:'cost_entry',ref:entry.id})),...outcomes.map(outcome=>({kind:'outcome',ref:outcome.id}))],truth_class:input.truth_class||'fixture_proof',source:input.source||{},actor:input.actor||'local_operator',created_at:createdAt};
    this.db.prepare('INSERT INTO agent_economic_scorecards(id,shell_id,agent_id,period_start,period_end,currency,realized_value,operating_cost,net_value,cost_breakdown,activity,flags,comparisons,evidence,truth_class,source,actor,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(row.id,row.shell_id,row.agent_id,row.period_start,row.period_end,row.currency,row.realized_value,row.operating_cost,row.net_value,enc(row.cost_breakdown),enc(row.activity),enc(row.flags),enc(row.comparisons),enc(row.evidence),row.truth_class,enc(row.source),row.actor,row.created_at);
    return{ok:true,replayed:false,scorecard:this.getScorecard(row.id).scorecard};
  }

  activity(shellId, start, end) {
    const count=(table,column='shell_id')=>{try{return Number(this.db.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE ${column}=? AND created_at>=? AND created_at<?`).get(shellId,start,end)?.count||0);}catch{return 0;}};
    const detail={forecasts:count('shell_forecast_runs'),proposals:count('commercial_proposal_packs'),actions:count('action_runs'),decisions:count('commercial_records'),sourcing:count('sourcing_events'),outcomes:Number(this.outcomes.outcomes({shell_id:shellId}).outcomes.filter(outcome=>outcome.observed_at>=start&&outcome.observed_at<end).length)};
    return{...detail,total:Object.values(detail).reduce((sum,value)=>sum+value,0)};
  }

  overlapComparisons(shell) {
    const ownScopes=new Set(this.operatorShells.resolveScope(shell.id).resolved_scope.scopes.map(scope=>scope.id));
    const ownCapabilities=new Set(shell.capabilities||[]);
    return this.operatorShells.listShells({status:'active',limit:1000}).shells.filter(other=>other.id!==shell.id).map(other=>{
      const otherScopes=this.operatorShells.resolveScope(other.id).resolved_scope.scopes.map(scope=>scope.id);
      const sharedScopes=otherScopes.filter(scopeId=>ownScopes.has(scopeId));
      const union=new Set([...ownCapabilities,...(other.capabilities||[])]);
      const intersection=[...ownCapabilities].filter(capability=>(other.capabilities||[]).includes(capability));
      return{shell_id:other.id,shared_scope_ids:sharedScopes,capability_similarity:round(intersection.length/Math.max(1,union.size))};
    }).filter(row=>row.shared_scope_ids.length||row.capability_similarity>0).sort((a,b)=>b.capability_similarity-a.capability_similarity||a.shell_id.localeCompare(b.shell_id));
  }

  getScorecard(scorecardId){const row=scorecard(this.db.prepare('SELECT * FROM agent_economic_scorecards WHERE id=?').get(scorecardId));return row?{ok:true,scorecard:row}:{ok:false,error_code:'agent_economic_scorecard_not_found',message:scorecardId};}
  scorecards({shell_id=''}={}){const rows=shell_id?this.db.prepare('SELECT * FROM agent_economic_scorecards WHERE shell_id=? ORDER BY period_end DESC').all(shell_id):this.db.prepare('SELECT * FROM agent_economic_scorecards ORDER BY period_end DESC,shell_id').all();return{ok:true,scorecards:rows.map(scorecard)};}

  assertShellCanStart(shellId, operation='work') {
    if(!shellId)return{ok:true};
    const record=retirement(this.db.prepare('SELECT * FROM agent_retirements WHERE shell_id=? AND status=?').get(shellId,'completed'));
    if(record)throw new Error(`shell_retired_new_work_frozen: ${shellId} cannot start ${operation}; successor=${record.successor_shell_id}`);
    const shell=this.operatorShells.getShell(shellId);
    if(shell.ok&&shell.shell.status==='retired')throw new Error(`shell_retired_new_work_frozen: ${shellId} cannot start ${operation}`);
    return{ok:true};
  }

  assertAgentCanStart(agentId, operation='work') {
    if(!agentId)return{ok:true};
    for(const shell of this.operatorShells.listShells({registry_agent_id:agentId,limit:100}).shells)this.assertShellCanStart(shell.id,operation);
    return{ok:true};
  }

  retire(input = {}) {
    assertReferenceOnly(input);
    const shellId=required(input.shell_id||input.shellId,'shell_id');
    const old=this.getRetirementByShell(shellId);if(old.ok)return{...old,replayed:true};
    const sourceResult=this.operatorShells.getShell(shellId);if(!sourceResult.ok)return sourceResult;
    const successorId=required(input.successor_shell_id||input.successorShellId,'successor_shell_id');
    if(successorId===shellId)throw new Error('successor_shell_id must differ from retiring shell');
    const successorResult=this.operatorShells.getShell(successorId);if(!successorResult.ok)return successorResult;
    if(successorResult.shell.status==='retired')throw new Error('successor Shell must be active or paused');
    const sourceShell=sourceResult.shell,successor=successorResult.shell;
    const sourceScopeIds=sourceShell.scope_selectors.scope_ids||[];
    const successorScopeIds=successor.scope_selectors.scope_ids||[];
    const memoryRefs=[...new Set([...(successor.memory_refs||[]),...(sourceShell.memory_refs||[]),...(input.memory_refs||[])])];
    const updatedSuccessor=this.operatorShells.upsertShell({...successor,scope_selectors:{...successor.scope_selectors,scope_ids:[...new Set([...successorScopeIds,...sourceScopeIds])]},capabilities:[...new Set([...(successor.capabilities||[]),...(sourceShell.capabilities||[])])],memory_refs:memoryRefs,source:{...(successor.source||{}),retirement_transfer_from:shellId,retirement_transfer_at:now()},actor:input.actor||'local_operator'}).shell;
    const budgetAccounts=this.authority.accounts({shell_id:shellId,limit:500}).accounts;
    const budgetRelease=[];
    for(const account of budgetAccounts){let releaseEntry=null;if(account.balances.reserved>0)releaseEntry=this.authority.transact({account_id:account.id,entry_type:'release',amount:account.balances.reserved,reference_type:'agent_retirement',reference_id:shellId,idempotency_key:`retirement:${shellId}:${account.id}:reserved-release`,actor:input.actor||'local_operator'}).entry;const current=this.authority.account(account.id).account;this.db.prepare('UPDATE agent_budget_accounts SET status=? WHERE id=?').run('closed',account.id);budgetRelease.push({account_id:account.id,currency:account.currency,reserved_released:releaseEntry?.amount||0,uncommitted_released:current.balances.remaining,committed_preserved:current.balances.committed,actual_preserved:current.balances.actual,status:'closed'});}
    const credentialRefs=[...new Set(input.credential_refs||input.credentialRefs||[])];
    for(const ref of credentialRefs)if(!/^(hapa-keys|credential|provider-config):/.test(String(ref)))throw new Error('credential_refs must be opaque references');
    const transition=this.operatorShells.changeShellStatus(shellId,'retired',{actor:input.actor||'local_operator',reason:input.reason||'economic governance'});
    const timestamp=now();
    const assignmentTransfer={from_shell_id:shellId,to_shell_id:successorId,scope_ids:sourceScopeIds,capabilities:sourceShell.capabilities,successor_version:updatedSuccessor.version,status:'completed'};
    const memoryTransfer={from_shell_id:shellId,to_shell_id:successorId,reference_count:memoryRefs.length,references:memoryRefs,raw_memory_transferred:false,status:'completed'};
    const credentialRelease={references:credentialRefs.map(ref=>({credential_ref:ref,status:'released'})),credential_values_exposed:false};
    const lineage={source_shell_snapshot:sourceShell,source_history_refs:this.operatorShells.shellHistory(shellId).history.map(event=>event.id),successor_shell_id:successorId,successor_version:updatedSuccessor.version,retirement_transition:transition.transition};
    const history=[{at:timestamp,action:'new_work_frozen',actor:input.actor||'local_operator'},{at:timestamp,action:'assignments_and_memory_refs_transferred',actor:input.actor||'local_operator'},{at:timestamp,action:'budgets_and_credentials_released',actor:input.actor||'local_operator'},{at:timestamp,action:'retirement_completed',actor:input.actor||'local_operator'}];
    const row={id:input.id||id('agent_retirement'),shell_id:shellId,agent_id:sourceShell.registry_agent_id,successor_shell_id:successorId,status:'completed',reason:input.reason||'uneconomic_or_redundant',assignment_transfer:assignmentTransfer,memory_transfer:memoryTransfer,budget_release:{accounts:budgetRelease,total_uncommitted_released:round(budgetRelease.reduce((sum,item)=>sum+item.uncommitted_released,0)),lineage_preserved:true},credential_release:credentialRelease,lineage,history,source:input.source||{},actor:input.actor||'local_operator',created_at:timestamp,completed_at:timestamp};
    this.db.prepare('INSERT INTO agent_retirements(id,shell_id,agent_id,successor_shell_id,status,reason,assignment_transfer,memory_transfer,budget_release,credential_release,lineage,history,source,actor,created_at,completed_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(row.id,row.shell_id,row.agent_id,row.successor_shell_id,row.status,row.reason,enc(row.assignment_transfer),enc(row.memory_transfer),enc(row.budget_release),enc(row.credential_release),enc(row.lineage),enc(row.history),enc(row.source),row.actor,row.created_at,row.completed_at);
    this.store.audit({actor:row.actor,action:'agent_economics.shell_retired',objectType:'agent_retirement',objectId:row.id,summary:`${shellId} -> ${successorId}`,payload:{assignment_transfer:row.assignment_transfer,memory_transfer:row.memory_transfer,budget_release:row.budget_release,credential_release:row.credential_release,new_work_frozen:true,lineage_preserved:true}});
    return{ok:true,replayed:false,retirement:this.getRetirement(row.id).retirement};
  }

  getRetirement(retirementId){const row=retirement(this.db.prepare('SELECT * FROM agent_retirements WHERE id=?').get(retirementId));return row?{ok:true,retirement:row}:{ok:false,error_code:'agent_retirement_not_found',message:retirementId};}
  getRetirementByShell(shellId){const row=retirement(this.db.prepare('SELECT * FROM agent_retirements WHERE shell_id=?').get(shellId));return row?{ok:true,retirement:row}:{ok:false,error_code:'agent_retirement_not_found',message:shellId};}
  retirements(){return{ok:true,retirements:this.db.prepare('SELECT * FROM agent_retirements ORDER BY completed_at DESC').all().map(retirement)};}

  seedDemo({actor='demo-seed'}={}) {
    const source={fixture:'northstar-outfitters-v1',truth_class:'fixture_proof'};
    const period={period_start:'2026-07-01T00:00:00.000Z',period_end:'2026-10-01T00:00:00.000Z'};
    const cascadiaCosts=[['compute',120,'local-mlx','shell-forecast-demo-cascadia-v1',null,null,null],['model',80,'forecast-reference','shell-forecast-demo-cascadia-v1',null,null,null],['data',250,'demo-search-trends',null,'market-thesis-demo-cascadia-v1',null,null],['tool',40,'catalog-tools',null,null,'proposal-pack-demo-inventory-west-v1',null],['adapter',30,'reference-inventory',null,null,null,'action-run-demo-success'],['human_review',100,'local-operator',null,'action-inbox-demo-west-transfer',null,null]];
    const costs=cascadiaCosts.map(([cost_type,amount,provider,run_id,decision_id,proposal_id,action_id])=>this.recordCost({id:`cost-demo-cascadia-${cost_type}`,shell_id:'shell-demo-cascadia',cost_type,amount,currency:'USD',provider,scope_key:'geography:northstar-us|geography:northstar-us-west|product_line:northstar-outdoor-tech',...period,run_id,decision_id,proposal_id,action_id,idempotency_key:`demo:economics:cascadia:${cost_type}:q3`,evidence:[{kind:'fixture_proof',ref:run_id||decision_id||proposal_id||action_id||cost_type}],truth_class:'fixture_proof',source,actor}).cost);
    const currentCosts=[this.recordCost({id:'cost-demo-current-data',shell_id:'shell-demo-current',cost_type:'data',amount:180,currency:'USD',provider:'demo-market-feed',scope_key:'brand:northstar-tidewater',...period,idempotency_key:'demo:economics:current:data:q3',truth_class:'fixture_proof',source,actor}).cost,this.recordCost({id:'cost-demo-current-model',shell_id:'shell-demo-current',cost_type:'model',amount:120,currency:'USD',provider:'brand-model-reference',scope_key:'brand:northstar-tidewater',...period,idempotency_key:'demo:economics:current:model:q3',truth_class:'fixture_proof',source,actor}).cost];
    const cascadia=this.buildScorecard({id:'economic-scorecard-demo-cascadia-q3',shell_id:'shell-demo-cascadia',...period,currency:'USD',truth_class:'fixture_proof',source,actor}).scorecard;
    const current=this.buildScorecard({id:'economic-scorecard-demo-current-q3',shell_id:'shell-demo-current',...period,currency:'USD',truth_class:'fixture_proof',source,actor}).scorecard;
    const retirement=this.retire({id:'retirement-demo-current-to-summit',shell_id:'shell-demo-current',successor_shell_id:'shell-demo-summit',reason:'Fixture economics show an idle uneconomic standalone brand Shell; consolidate under Summit while preserving Tidewater scope and memory references.',memory_refs:['memory-ref:market-thesis:tidewater-v1'],credential_refs:['provider-config:tidewater-media'],source,actor}).retirement;
    return{ok:true,truth_class:'fixture_proof',production_credit:false,costs:[...costs,...currentCosts],scorecards:[cascadia,current],retirement,retirements:this.retirements().retirements};
  }
}

export function createAgentEconomicsDomain(store, operatorShells, authorityCapital, outcomeScorecards) {
  return new AgentEconomicsDomain(store, operatorShells, authorityCapital, outcomeScorecards);
}
