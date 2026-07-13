import { randomUUID } from 'node:crypto';

const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const TYPES = Object.freeze(['geography', 'product', 'brand', 'portfolio']);

function required(value, field) { const normalized = String(value || '').trim(); if (!normalized) throw new Error(`${field} is required`); return normalized; }
function decodeCouncil(row) { return row ? { ...row, member_shell_ids: decode(row.member_shell_ids, []), scope_keys: decode(row.scope_keys, []), policies: decode(row.policies, {}), source: decode(row.source, {}) } : null; }
function decodeSession(row) { return row ? { ...row, proposal_pack_ids: decode(row.proposal_pack_ids, []), child_proposals: decode(row.child_proposals, []), conflicts: decode(row.conflicts, []), consensus: decode(row.consensus, {}), dissent: decode(row.dissent, []), unresolved_tradeoffs: decode(row.unresolved_tradeoffs, []), selected_actions: decode(row.selected_actions, []), rejected_alternatives: decode(row.rejected_alternatives, []), assumptions: decode(row.assumptions, []), source: decode(row.source, {}) } : null; }

export class CouncilDomain {
  constructor(store, operatorShells, proposalPacks, authorityCapital) {
    this.store = store; this.db = store.db; this.operatorShells = operatorShells; this.proposalPacks = proposalPacks; this.authorityCapital = authorityCapital; this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_councils (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, council_type TEXT NOT NULL, chair_shell_id TEXT NOT NULL,
        member_shell_ids TEXT NOT NULL, scope_keys TEXT NOT NULL, policies TEXT NOT NULL, status TEXT NOT NULL,
        truth_class TEXT NOT NULL, source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS council_sessions (
        id TEXT PRIMARY KEY, council_id TEXT NOT NULL REFERENCES agent_councils(id), as_of TEXT NOT NULL,
        proposal_pack_ids TEXT NOT NULL, child_proposals TEXT NOT NULL, conflicts TEXT NOT NULL, consensus TEXT NOT NULL,
        dissent TEXT NOT NULL, unresolved_tradeoffs TEXT NOT NULL, selected_actions TEXT NOT NULL,
        rejected_alternatives TEXT NOT NULL, assumptions TEXT NOT NULL, truth_class TEXT NOT NULL,
        source TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_council_sessions_council ON council_sessions(council_id, as_of DESC);
    `);
  }

  contract() {
    return { ok: true, contract: 'hapa.agent-council.v1', council_types: [...TYPES], conflict_types: ['double_counted_demand', 'competing_inventory_claim', 'brand_vs_local_policy', 'supplier_constraint', 'budget_collision'], outputs: ['consensus', 'dissent', 'unresolved_tradeoffs', 'selected_actions', 'rejected_alternatives'], child_records_preserved: true };
  }

  saveCouncil(input = {}) {
    const id = required(input.id, 'council.id'); const type = required(input.council_type || input.councilType, 'council_type');
    if (!TYPES.includes(type)) throw new Error(`unsupported council_type: ${type}`);
    const chair = required(input.chair_shell_id || input.chairShellId, 'chair_shell_id');
    if (!this.operatorShells.getShell(chair).ok) throw new Error('chair Shell was not found');
    const members = [...new Set(input.member_shell_ids || input.memberShellIds || [])];
    if (members.length < 2) throw new Error('council requires at least two member Shells');
    for (const member of members) if (!this.operatorShells.getShell(member).ok) throw new Error(`member Shell was not found: ${member}`);
    const timestamp = nowIso();
    this.db.prepare(`INSERT INTO agent_councils (id, name, council_type, chair_shell_id, member_shell_ids, scope_keys, policies, status, truth_class, source, actor, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,council_type=excluded.council_type,chair_shell_id=excluded.chair_shell_id,member_shell_ids=excluded.member_shell_ids,scope_keys=excluded.scope_keys,policies=excluded.policies,status=excluded.status,truth_class=excluded.truth_class,source=excluded.source,actor=excluded.actor,updated_at=excluded.updated_at`)
      .run(id, required(input.name, 'council.name'), type, chair, encode(members), encode(input.scope_keys || input.scopeKeys || []), encode(input.policies || {}), input.status || 'active', input.truth_class || input.truthClass || 'scaffold', encode(input.source || {}), input.actor || 'local_operator', timestamp, timestamp);
    this.store.audit({ actor: input.actor || 'local_operator', action: 'agent_council.saved', objectType: 'agent_council', objectId: id, summary: `${type} / ${members.length} members`, payload: { chair_shell_id: chair, member_shell_ids: members } });
    return { ok: true, council: this.getCouncil(id).council };
  }

  runSession(input = {}) {
    const id = String(input.id || '').trim() || makeId('council_session');
    const existing = decodeSession(this.db.prepare('SELECT * FROM council_sessions WHERE id = ?').get(id));
    if (existing) return { ok: true, created: false, replayed: true, session: existing };
    const councilId = required(input.council_id || input.councilId, 'council_id'); const councilResult = this.getCouncil(councilId);
    if (!councilResult.ok) return councilResult;
    const ids = [...new Set(input.proposal_pack_ids || input.proposalPackIds || [])];
    if (ids.length < 2) throw new Error('council session requires at least two proposal packs');
    const packs = ids.map(packId => this.proposalPacks.get(packId).pack);
    if (packs.some(pack => !pack)) throw new Error('one or more proposal packs were not found');
    const allowedShells = new Set([councilResult.council.chair_shell_id, ...councilResult.council.member_shell_ids]);
    if (packs.some(pack => !allowedShells.has(pack.shell_id))) throw new Error('proposal pack Shell is not a council member');
    const conflicts = detectConflicts(packs, input.constraints || {}, this.authorityCapital);
    const votes = input.votes || {};
    const dissent = Object.entries(votes).filter(([, vote]) => vote.position && vote.position !== 'support').map(([shell_id, vote]) => ({ shell_id, ...vote }));
    const selectedIds = input.selected_proposal_pack_ids || input.selectedProposalPackIds || [...packs].sort((a, b) => b.expected_value.net_expected_value - a.expected_value.net_expected_value).slice(0, 1).map(pack => pack.id);
    const selected = packs.filter(pack => selectedIds.includes(pack.id));
    const rejected = packs.filter(pack => !selectedIds.includes(pack.id));
    const truthClasses = [...new Set(packs.map(pack => pack.truth_class))];
    const truthClass = input.truth_class || input.truthClass || (truthClasses.length === 1 ? truthClasses[0] : 'scaffold');
    const session = {
      id, council_id: councilId, as_of: input.as_of || input.asOf || nowIso(), proposal_pack_ids: ids,
      child_proposals: packs.map(pack => ({ id: pack.id, shell_id: pack.shell_id, scope_key: pack.scope_key, proposal_type: pack.proposal_type, commercial_record_id: pack.commercial_record_id, expected_value: pack.expected_value, authority: pack.authority, budget: pack.budget, constraints: pack.constraints, operating_factors: pack.operating_factors, evidence: pack.evidence, truth_class: pack.truth_class })),
      conflicts,
      consensus: { status: dissent.length ? 'consensus_with_dissent' : 'consensus', selected_proposal_pack_ids: selectedIds, supporting_shell_ids: Object.entries(votes).filter(([, vote]) => vote.position === 'support').map(([shell]) => shell), rationale: input.consensus_rationale || input.consensusRationale || 'Selected highest governed net expected value after declared constraints.' },
      dissent, unresolved_tradeoffs: input.unresolved_tradeoffs || input.unresolvedTradeoffs || conflicts.filter(conflict => conflict.severity === 'high').map(conflict => ({ conflict_id: conflict.id, question: conflict.summary })),
      selected_actions: selected.map(pack => ({ proposal_pack_id: pack.id, action_type: pack.authority.action_type, disposition: pack.authority.disposition, expected_value: pack.expected_value, budget: pack.budget })),
      rejected_alternatives: rejected.map(pack => ({ proposal_pack_id: pack.id, reason: input.rejection_reasons?.[pack.id] || 'Lower governed value or binding conflict; child record retained.', expected_value: pack.expected_value })),
      assumptions: input.assumptions || [], truth_class: truthClass, source: input.source || {}, actor: input.actor || 'local_operator', created_at: nowIso()
    };
    this.db.prepare(`INSERT INTO council_sessions (id,council_id,as_of,proposal_pack_ids,child_proposals,conflicts,consensus,dissent,unresolved_tradeoffs,selected_actions,rejected_alternatives,assumptions,truth_class,source,actor,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(session.id,session.council_id,session.as_of,encode(session.proposal_pack_ids),encode(session.child_proposals),encode(session.conflicts),encode(session.consensus),encode(session.dissent),encode(session.unresolved_tradeoffs),encode(session.selected_actions),encode(session.rejected_alternatives),encode(session.assumptions),session.truth_class,encode(session.source),session.actor,session.created_at);
    this.store.audit({ actor: session.actor, action: 'agent_council.session_completed', objectType: 'council_session', objectId: id, summary: `${councilId} / ${packs.length} proposals / ${conflicts.length} conflicts`, payload: { consensus: session.consensus, dissent: session.dissent, conflicts, child_records_preserved: true, truth_class: truthClass } });
    return { ok: true, created: true, replayed: false, session: this.getSession(id).session };
  }

  councils({ council_type = '', councilType = '', status = '', limit = 500 } = {}) { const filters=[];const values=[];const type=council_type||councilType;if(type){filters.push('council_type=?');values.push(type);}if(status){filters.push('status=?');values.push(status);}values.push(Number(limit));return{ok:true,councils:this.db.prepare(`SELECT * FROM agent_councils${filters.length?` WHERE ${filters.join(' AND ')}`:''} ORDER BY name LIMIT ?`).all(...values).map(decodeCouncil)}; }
  getCouncil(id) { const council=decodeCouncil(this.db.prepare('SELECT * FROM agent_councils WHERE id=?').get(id));return council?{ok:true,council}:{ok:false,error_code:'agent_council_not_found',message:id}; }
  sessions({ council_id = '', councilId = '', limit = 500 } = {}) { const id=council_id||councilId;return{ok:true,sessions:id?this.db.prepare('SELECT * FROM council_sessions WHERE council_id=? ORDER BY as_of DESC LIMIT ?').all(id,Number(limit)).map(decodeSession):this.db.prepare('SELECT * FROM council_sessions ORDER BY as_of DESC LIMIT ?').all(Number(limit)).map(decodeSession)}; }
  getSession(id) { const session=decodeSession(this.db.prepare('SELECT * FROM council_sessions WHERE id=?').get(id));return session?{ok:true,session}:{ok:false,error_code:'council_session_not_found',message:id}; }
}

function detectConflicts(packs, constraints, authorityCapital) {
  const conflicts=[];let sequence=0;const push=(type,severity,summary,evidence)=>conflicts.push({id:`conflict-${++sequence}`,type,severity,summary,evidence});
  const duplicates=(keyFn)=>{const groups=new Map();for(const pack of packs){const key=keyFn(pack);if(!key)continue;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(pack);}return[...groups].filter(([,rows])=>rows.length>1);};
  for(const [key,rows] of duplicates(pack=>pack.operating_factors.demand_claim_key)) push('double_counted_demand','high',`Demand claim ${key} appears in ${rows.length} proposals.`,rows.map(row=>row.id));
  const claims=new Map();for(const pack of packs)for(const claim of pack.operating_factors.inventory_claims||[]){const key=`${claim.sku}:${claim.location||'*'}`;if(!claims.has(key))claims.set(key,[]);claims.get(key).push({pack_id:pack.id,...claim});}for(const[key,rows]of claims)if(rows.length>1)push('competing_inventory_claim','high',`Inventory ${key} is claimed by multiple proposals.`,rows);
  const brandPolicies=packs.flatMap(pack=>(pack.constraints.brand_policy||[]).map(value=>({pack_id:pack.id,value})));const localPolicies=packs.flatMap(pack=>(pack.constraints.local_policy||[]).map(value=>({pack_id:pack.id,value})));if(brandPolicies.length&&localPolicies.length&&brandPolicies.some(b=>localPolicies.some(l=>b.value!==l.value)))push('brand_vs_local_policy','medium','Brand and local policies conflict.',[...brandPolicies,...localPolicies]);
  const suppliers=new Map();for(const pack of packs){const claim=pack.operating_factors.supplier_claim;if(!claim)continue;if(!suppliers.has(claim.supplier_id))suppliers.set(claim.supplier_id,{units:0,capacity:Number(claim.capacity||0),packs:[]});const group=suppliers.get(claim.supplier_id);group.units+=Number(claim.units||0);group.capacity=Math.min(group.capacity||Infinity,Number(claim.capacity||Infinity));group.packs.push(pack.id);}for(const[supplier,group]of suppliers)if(group.units>group.capacity)push('supplier_constraint','high',`${supplier} claims ${group.units} units against ${group.capacity} capacity.`,group.packs);
  const totalSpend=packs.reduce((total,pack)=>total+Number(pack.budget.required_spend||0),0);const budgetLimit=Number(constraints.budget_limit??Infinity);if(totalSpend>budgetLimit)push('budget_collision','high',`Combined spend ${totalSpend} exceeds council limit ${budgetLimit}.`,packs.map(pack=>({pack_id:pack.id,required_spend:pack.budget.required_spend})));
  return conflicts;
}

export function createCouncilDomain(store, operatorShells, proposalPacks, authorityCapital) { return new CouncilDomain(store,operatorShells,proposalPacks,authorityCapital); }
