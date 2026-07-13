import { randomUUID } from 'node:crypto';

const now = () => new Date().toISOString();
const enc = value => JSON.stringify(value ?? null);
const dec = (value, fallback = {}) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const id = prefix => `${prefix}_${randomUUID()}`;
const required = (value, field) => { const text = String(value || '').trim(); if (!text) throw new Error(`${field} is required`); return text; };

const SPECS = [
  ['inventory', 'po.draft', 'purchase_order.draft', 'inventory.purchase', ['supplier_id', 'items', 'total_amount'], true, []],
  ['inventory', 'po.submit', 'purchase_order.submit', 'inventory.purchase', ['supplier_id', 'items', 'total_amount'], false, []],
  ['inventory', 'transfer.request', 'inventory.transfer.request', 'inventory.transfer', ['from_location', 'to_location', 'items'], true, []],
  ['inventory', 'reorder.update', 'inventory.reorder.update', 'inventory.purchase', ['item_id', 'location_id', 'reorder_point', 'safety_stock'], true, []],
  ['inventory', 'purchase.cancel', 'purchase_order.cancel', 'inventory.purchase', ['purchase_order_ref', 'reason'], true, []],
  ['commerce', 'content.draft', 'commerce.content.draft', 'catalog.publish', ['canonical_product_id', 'channel', 'content'], true, []],
  ['commerce', 'content.validate', 'commerce.content.validate', 'catalog.publish', ['canonical_product_id', 'channel', 'content'], false, []],
  ['commerce', 'content.localize', 'commerce.content.localize', 'catalog.publish', ['canonical_product_id', 'channel', 'locale', 'content'], true, []],
  ['commerce', 'catalog.syndicate', 'commerce.catalog.syndicate', 'catalog.publish', ['canonical_product_id', 'channel', 'canonical_fields'], true, []],
  ['commerce', 'promotion.draft', 'commerce.promotion.draft', 'promotion.manage', ['canonical_product_id', 'channel', 'offer'], true, []],
  ['commerce', 'retailer.case', 'commerce.retailer.case', 'catalog.publish', ['canonical_product_id', 'channel', 'issue'], false, []],
  ['commerce', 'digital_shelf.correct', 'commerce.digital_shelf.correct', 'catalog.publish', ['canonical_product_id', 'channel', 'corrections'], true, []],
  ['media', 'campaign.draft', 'media.campaign.draft', 'marketing.spend', ['product_scope', 'audience', 'budget'], true, []],
  ['media', 'budget.change', 'media.budget.change', 'marketing.spend', ['product_scope', 'amount', 'inventory_ready', 'margin'], true, [
    { key: 'inventory_readiness', path: 'inventory_ready', operator: 'equals', expected: true },
    { key: 'margin_floor', path: 'margin', operator: 'gte', expected: 0.3 }
  ]],
  ['media', 'campaign.pause', 'media.campaign.pause', 'marketing.spend', ['campaign_ref', 'reason'], true, []],
  ['media', 'spend.reallocate', 'media.spend.reallocate', 'marketing.spend', ['from_campaign_ref', 'to_campaign_ref', 'amount', 'inventory_ready', 'margin'], true, [
    { key: 'inventory_readiness', path: 'inventory_ready', operator: 'equals', expected: true },
    { key: 'margin_floor', path: 'margin', operator: 'gte', expected: 0.3 }
  ]],
  ['media', 'audience.activate', 'media.audience.activate', 'marketing.spend', ['audience_ref', 'product_scope', 'consent_basis'], true, []],
  ['media', 'spend.reconcile', 'media.spend.reconcile', 'marketing.spend', ['provider_receipt_ref', 'actual_spend', 'budget_account_id'], false, []],
  ['logistics', 'expedite.request', 'logistics.expedite', 'logistics.expedite', ['exception_id', 'shipment_id', 'cost', 'service_effect', 'evaluated'], true, [{ key: 'effects_evaluated', path: 'evaluated', operator: 'equals', expected: true }]],
  ['logistics', 'reroute.request', 'logistics.reroute', 'logistics.expedite', ['exception_id', 'shipment_id', 'from_location', 'to_location', 'cost', 'evaluated'], true, [{ key: 'effects_evaluated', path: 'evaluated', operator: 'equals', expected: true }]],
  ['logistics', 'substitute.request', 'logistics.substitute', 'logistics.expedite', ['exception_id', 'order_id', 'item_id', 'substitute_item_id', 'evaluated'], true, [{ key: 'effects_evaluated', path: 'evaluated', operator: 'equals', expected: true }]],
  ['logistics', 'inventory.reallocate', 'logistics.inventory.reallocate', 'logistics.expedite', ['exception_id', 'item_id', 'from_location', 'to_location', 'quantity', 'evaluated'], true, [{ key: 'effects_evaluated', path: 'evaluated', operator: 'equals', expected: true }]],
  ['logistics', 'customer.communicate', 'logistics.customer.communicate', 'logistics.expedite', ['exception_id', 'order_id', 'message_template', 'evaluated'], false, [{ key: 'effects_evaluated', path: 'evaluated', operator: 'equals', expected: true }]]
];

function profile(row) { return row ? { ...row, operations: dec(row.operations, []), schema: dec(row.schema, {}), constraints: dec(row.constraints, {}), source: dec(row.source, {}) } : null; }
function exception(row) { return row ? { ...row, item_ids: dec(row.item_ids, []), locations: dec(row.locations, {}), facts: dec(row.facts, {}), evaluated_effects: dec(row.evaluated_effects, {}), proposed_actions: dec(row.proposed_actions, []), source: dec(row.source, {}) } : null; }

export class RetailActionAdapterDomain {
  constructor(store, actionContracts, authorityCapital) { this.store = store; this.db = store.db; this.actionContracts = actionContracts; this.authority = authorityCapital; this.migrate(); }
  migrate() { this.db.exec(`
    CREATE TABLE IF NOT EXISTS retail_adapter_profiles(id TEXT PRIMARY KEY,family TEXT NOT NULL,version INTEGER NOT NULL,operations TEXT NOT NULL,schema TEXT NOT NULL,constraints TEXT NOT NULL,source TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS logistics_exceptions(id TEXT PRIMARY KEY,event_type TEXT NOT NULL,shipment_id TEXT,order_id TEXT,item_ids TEXT NOT NULL,locations TEXT NOT NULL,urgency TEXT NOT NULL,facts TEXT NOT NULL,evaluated_effects TEXT NOT NULL,proposed_actions TEXT NOT NULL,truth_class TEXT NOT NULL,source TEXT NOT NULL,actor TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_logistics_exceptions_type ON logistics_exceptions(event_type,urgency,created_at DESC);
  `); }
  contract() { return { ok:true, contract:'hapa.retail-action-adapters.v1', families:['inventory','commerce','media','logistics'], provider_neutral:true, execution:'hapa.action-contract-sdk.v1', external_writes_in_reference_sandbox:0, requirements:['authority','idempotency','acknowledgement','reconciliation','audit','rollback_or_supersession','credential_reference_only'] }; }
  installReferenceContracts({actor='local_operator'}={}) {
    const byFamily = new Map();
    for (const [family, operation, actionType, authorityType, requiredFields, reversible, preconditions] of SPECS) {
      const contractId = `adapter.${family}.${operation}`;
      const saved = this.actionContracts.saveContract({ id:contractId, version:1, action_type:actionType, provider_family:`reference_${family}`, input_schema:{type:'object',required:requiredFields,additionalProperties:true}, output_schema:{type:'object',required:['status','provider_reference']}, permissions:{required_scopes:[`${family}:write`]}, risk:{level:family==='media'?'high':'medium',authority_action_type:authorityType,project_blocker:false}, idempotency:{required:true,scope:'contract_version'}, timeout_ms:30000, preconditions, dry_run_supported:true, reversible, rollback:reversible?{strategy:'provider_neutral_compensating_action',supersession_supported:true}:{strategy:'reconcile_only'}, source:{truth_class:'fixture_proof',reference_sandbox:true}, actor }).contract;
      const list=byFamily.get(family)||[]; list.push({operation,contract_id:saved.id,action_type:actionType,authority_action_type:authorityType,reversible:Boolean(saved.reversible)}); byFamily.set(family,list);
    }
    for (const [family,operations] of byFamily) {
      const row={id:`adapter-profile-${family}-v1`,family,version:1,operations,schema:{canonical_fields_preserved:true,provider_mapping:'adapter-owned',errors:'structured_no_silent_loss'},constraints:{credentials:'references_only',brand_legal_locale_channel:family==='commerce',inventory_margin_budget_authority:family==='media'},source:{truth_class:'fixture_proof',reference_sandbox:true},created_at:now()};
      this.db.prepare('INSERT OR IGNORE INTO retail_adapter_profiles(id,family,version,operations,schema,constraints,source,created_at)VALUES(?,?,?,?,?,?,?,?)').run(row.id,row.family,row.version,enc(row.operations),enc(row.schema),enc(row.constraints),enc(row.source),row.created_at);
    }
    return {ok:true,contract:this.contract().contract,profiles:this.profiles().profiles,contracts:SPECS.length};
  }
  profiles({family=''}={}) { const rows=family?this.db.prepare('SELECT * FROM retail_adapter_profiles WHERE family=? ORDER BY version DESC').all(family):this.db.prepare('SELECT * FROM retail_adapter_profiles ORDER BY family,version DESC').all(); return{ok:true,profiles:rows.map(profile)}; }
  execute(input={}) {
    const family=required(input.family,'family'), operation=required(input.operation,'operation');
    const spec=SPECS.find(row=>row[0]===family&&row[1]===operation); if(!spec)throw new Error(`unknown adapter operation: ${family}.${operation}`);
    const [, , , authorityType]=spec; const mode=input.mode||'dry_run';
    const authority=this.authority.evaluate({shell_id:input.shell_id,action_type:authorityType,scope_key:input.scope_key,amount:Number(input.amount??input.input?.amount??input.input?.budget??input.input?.total_amount??input.input?.cost??0),units:Number(input.units??input.input?.quantity??0),margin:input.margin??input.input?.margin,risk_score:input.risk_score??input.input?.risk_score,account_id:input.account_id||input.input?.budget_account_id,truth_class:input.truth_class||'fixture_proof',create_review:false});
    const approved=Boolean(input.approved_by||input.approvedBy);
    const governed=mode==='dry_run'||authority.execute_allowed||(approved&&authority.violations.length===0&&['review_required','draft_only','recommend_only'].includes(authority.disposition));
    const result=this.actionContracts.execute({contract_id:`adapter.${family}.${operation}`,shell_id:input.shell_id,scope_key:input.scope_key,mode,idempotency_key:required(input.idempotency_key||input.idempotencyKey,'idempotency_key'),credential_ref:input.credential_ref,permission_context:{scopes:[`${family}:write`]},input:input.input||{},reference_scenario:governed?(input.reference_scenario||'success'):'denial',source:{...(input.source||{}),adapter_family:family,authority_disposition:authority.disposition,approved_by:approved?'[recorded]':null},actor:input.actor||'local_operator',amount:input.amount?{amount:Number(input.amount),currency:input.currency||'USD'}:{},quantity:input.units?{units:Number(input.units)}:{}});
    return{...result,adapter:{family,operation,provider_neutral:true},governance:{...authority,approved,governed},project_blocker:false};
  }
  reconcileSpend(runId,input={}) {
    const run=this.actionContracts.getRun(runId); if(!run.ok)return run; if(!run.run.contract_id.startsWith('adapter.media.'))throw new Error('run is not a media adapter action');
    const accountId=required(input.budget_account_id||input.budgetAccountId,'budget_account_id'), amount=Number(input.actual_spend??input.actualSpend);
    if(!Number.isFinite(amount)||amount<0)throw new Error('actual_spend must be non-negative');
    const commitment=this.authority.transact({account_id:accountId,entry_type:'commitment',amount,reference_type:'action_run',reference_id:runId,idempotency_key:`media:${runId}:commitment`,actor:input.actor||'local_operator'});
    const actual=this.authority.transact({account_id:accountId,entry_type:'actual',amount,reference_type:'provider_receipt',reference_id:input.provider_receipt_ref||runId,idempotency_key:`media:${runId}:actual`,evidence:[{kind:'provider_receipt',ref:input.provider_receipt_ref||runId}],actor:input.actor||'local_operator'});
    const providerReference=input.provider_receipt_ref||`reference:media:${runId}`;
    const priorReceipt=run.receipts.find(receipt=>receipt.receipt_type==='reconciliation'&&receipt.provider_reference===providerReference);
    const reconciliation=priorReceipt?{ok:true,replayed:true,run:this.actionContracts.getRun(runId).run,receipt:priorReceipt}:this.actionContracts.reconcile(runId,{status:'acknowledged',provider_identity:input.provider_identity||'reference_media',provider_reference:providerReference,amount:{amount,currency:input.currency||'USD'},detail:{budget_account_id:accountId,ledger_actual_entry_id:actual.entry.id},actor:input.actor||'local_operator'});
    return{ok:true,reconciliation,commitment:commitment.entry,actual:actual.entry,account:actual.account};
  }
  saveLogisticsException(input={}) {
    if(input.id){const existing=this.getLogisticsException(input.id);if(existing.ok&&input.source?.fixture)return{...existing,replayed:true};}
    const row={id:input.id||id('logistics_exception'),event_type:required(input.event_type||input.eventType,'event_type'),shipment_id:input.shipment_id||null,order_id:input.order_id||null,item_ids:input.item_ids||[],locations:input.locations||{},urgency:input.urgency||'medium',facts:input.facts||{},evaluated_effects:input.evaluated_effects||input.evaluatedEffects||{},proposed_actions:input.proposed_actions||input.proposedActions||[],truth_class:input.truth_class||'unclassified',source:input.source||{},actor:input.actor||'local_operator',created_at:now()};
    for(const effect of ['cost','service','inventory','customer','downstream'])if(row.evaluated_effects[effect]==null)throw new Error(`evaluated_effects.${effect} is required`);
    this.db.prepare('INSERT OR REPLACE INTO logistics_exceptions(id,event_type,shipment_id,order_id,item_ids,locations,urgency,facts,evaluated_effects,proposed_actions,truth_class,source,actor,created_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(row.id,row.event_type,row.shipment_id,row.order_id,enc(row.item_ids),enc(row.locations),row.urgency,enc(row.facts),enc(row.evaluated_effects),enc(row.proposed_actions),row.truth_class,enc(row.source),row.actor,row.created_at);
    this.store.audit({actor:row.actor,action:'logistics.exception.evaluated',objectType:'logistics_exception',objectId:row.id,summary:`${row.event_type} / ${row.urgency}`,payload:{shipment_id:row.shipment_id,order_id:row.order_id,item_ids:row.item_ids,proposed_actions:row.proposed_actions,truth_class:row.truth_class}}); return{ok:true,exception:this.getLogisticsException(row.id).exception};
  }
  logisticsExceptions({event_type='',urgency=''}={}) { const filters=[],values=[];if(event_type){filters.push('event_type=?');values.push(event_type);}if(urgency){filters.push('urgency=?');values.push(urgency);}return{ok:true,exceptions:this.db.prepare(`SELECT * FROM logistics_exceptions${filters.length?` WHERE ${filters.join(' AND ')}`:''} ORDER BY created_at DESC,id`).all(...values).map(exception)}; }
  getLogisticsException(exceptionId){const row=exception(this.db.prepare('SELECT * FROM logistics_exceptions WHERE id=?').get(exceptionId));return row?{ok:true,exception:row}:{ok:false,error_code:'logistics_exception_not_found',message:exceptionId};}
  seedReferenceDemo({actor='demo-seed'}={}) {
    this.installReferenceContracts({actor});
    const source={fixture:'northstar-outfitters-v1',truth_class:'fixture_proof'};
    const cases=[
      ['logistics-demo-late','late_shipment','shipment-west-42','order-west-42',['NST-GPS-100'],{from:'apex-factory',to:'west-dc'},'high',{delay_days:9},{cost:4200,service:-0.12,inventory:-180,customer:'stockout_risk',downstream:'media_pause_candidate'},['expedite.request','reroute.request']],
      ['logistics-demo-capacity','capacity_loss','shipment-ne-18','order-ne-18',['NST-WEAR-210'],{from:'northeast-dc',to:'stores'},'high',{capacity_loss:0.4},{cost:2800,service:-0.08,inventory:-90,customer:'delay_risk',downstream:'allocation_conflict'},['inventory.reallocate']],
      ['logistics-demo-damage','damaged_inventory','shipment-west-51','order-west-51',['TWL-NAV-330'],{at:'west-dc'},'critical',{damaged_units:64},{cost:5600,service:-0.16,inventory:-64,customer:'backorder_risk',downstream:'supplier_claim'},['substitute.request','customer.communicate']],
      ['logistics-demo-stockout','stockout','shipment-pending','order-store-91',['NST-GPS-100'],{at:'store-12'},'critical',{available_units:0},{cost:1900,service:-0.25,inventory:-32,customer:'lost_sale_risk',downstream:'promotion_stop'},['inventory.reallocate','customer.communicate']],
      ['logistics-demo-substitute','substitute_available','shipment-pending','order-web-77',['TWL-NAV-330'],{at:'ecommerce'},'medium',{substitute_item_id:'NST-GPS-100'},{cost:300,service:0.04,inventory:12,customer:'choice_required',downstream:'catalog_message'},['substitute.request']]
    ];
    const exceptions=cases.map(([eventId,event_type,shipment_id,order_id,item_ids,locations,urgency,facts,evaluated_effects,proposed_actions])=>this.saveLogisticsException({id:eventId,event_type,shipment_id,order_id,item_ids,locations,urgency,facts,evaluated_effects,proposed_actions,truth_class:'fixture_proof',source,actor}).exception);
    const common={scope_key:'geography:northstar-us-west|product_line:northstar-outdoor-tech',actor,source,truth_class:'fixture_proof'};
    const runs=[
      this.execute({...common,family:'inventory',operation:'transfer.request',shell_id:'shell-demo-cascadia',mode:'reference_execute',approved_by:'fixture-operator',idempotency_key:'demo:adapter:inventory-transfer:v1',input:{from_location:'northeast-dc',to_location:'west-dc',items:[{item_id:'NST-GPS-100',quantity:180}]},amount:21000,units:180,margin:0.34,risk_score:0.2}),
      this.execute({...common,family:'commerce',operation:'digital_shelf.correct',shell_id:'shell-demo-summit',scope_key:'brand:northstar-summit-track',mode:'reference_execute',approved_by:'fixture-operator',idempotency_key:'demo:adapter:digital-shelf:v1',input:{canonical_product_id:'NST-GPS-100',channel:'northstar-ecommerce',corrections:{title:'Summit Track Ridge GPS',claims:['weather resistant']},brand_constraints:['premium_positioning'],legal_constraints:['claims_evidence_required'],locale:'en-US'}}),
      this.execute({...common,family:'media',operation:'budget.change',shell_id:'shell-demo-cascadia',scope_key:'geography:northstar-us|geography:northstar-us-west|product_line:northstar-outdoor-tech',mode:'reference_execute',approved_by:'fixture-operator',idempotency_key:'demo:adapter:media-budget:v1',input:{product_scope:['NST-GPS-100'],amount:5000,inventory_ready:true,margin:0.34,expected_incrementality:{revenue:17500,confidence:0.72}},amount:5000,margin:0.34,risk_score:0.25,account_id:'budget-demo-cascadia-media'}),
      this.execute({...common,family:'logistics',operation:'expedite.request',shell_id:'shell-demo-beacon',scope_key:'geography:northstar-us|geography:northstar-us-northeast|product_line:northstar-outdoor-tech',mode:'reference_execute',approved_by:'fixture-operator',idempotency_key:'demo:adapter:logistics-expedite:v1',input:{exception_id:'logistics-demo-late',shipment_id:'shipment-west-42',cost:4200,service_effect:0.12,evaluated:true,inventory_effect:180,customer_effect:'stockout_avoided',downstream_effect:'media_can_continue'},amount:4200,units:180,margin:0.31,risk_score:0.3})
    ];
    const media=this.reconcileSpend(runs[2].run.id,{budget_account_id:'budget-demo-cascadia-media',actual_spend:5000,provider_receipt_ref:'reference-media-receipt-5000',actor});
    return{ok:true,truth_class:'fixture_proof',production_credit:false,profiles:this.profiles().profiles,exceptions,runs:runs.map(row=>row.run),media_reconciliation:media,external_writes:runs.reduce((sum,row)=>sum+Number(row.run.external_writes||0),0)};
  }
}

export const createRetailActionAdapterDomain=(store,actionContracts,authorityCapital)=>new RetailActionAdapterDomain(store,actionContracts,authorityCapital);
