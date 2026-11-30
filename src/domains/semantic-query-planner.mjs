import { createHash } from 'node:crypto';
import { ANALYTIC_DIMENSION_TYPES, ANALYTIC_FACT_GRAINS } from './analytics-fact-store/schema.mjs';
import { ANALYTIC_FUNCTIONS } from './analytics/functions.mjs';

export const SEMANTIC_QUERY_PLAN_CONTRACT_ID='hapa.semantic-query-plan.v1';
export const QUERY_PLANNER_LIMITS=Object.freeze({metrics:4,dimensions:5,filters:12,filter_values:50,rows:10_000,memory_bytes:20_480_000,latency_ms:5_000});
const GRAINS=Object.freeze(['instant','hour','day','week','month','quarter','year']);
const TRUTH=Object.freeze(['production','source_backed','derived','fixture_proof','scenario','forecast','missing','mixed']);
const SORT=Object.freeze(['asc','desc']);
const FILTER_OPS=Object.freeze(['eq','in','gte','lte','between']);
const COMPARISONS=Object.freeze(['none','previous_period','previous_year','plan','scenario']);
const ENTITY_FACT=Object.freeze({commerce_order_line:'commerce_order_line',storefront_session:'commerce_event',customer_period:'commerce_event',marketing_campaign_period:'marketing_event',acquisition_cohort_period:'marketing_event',inventory_snapshot:'inventory_snapshot',product_location_period:'inventory_snapshot',purchase_order_line:'logistics_event',shipment_delivery:'logistics_event',production_order:'production_event',reseller_order_line:'commerce_order_line',reseller_product_period:'commerce_order_line',catalog_product_snapshot:'catalog_product_snapshot',catalog_media_snapshot:'catalog_media_snapshot',forecast_snapshot:'forecast_snapshot',agent_action:'agent_action',agent_outcome:'agent_outcome'});

const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,stable(value[key])])):value;
const digest=value=>`sha256:${createHash('sha256').update(JSON.stringify(stable(value))).digest('hex')}`;
const clone=value=>structuredClone(value);

export class SemanticQueryPlannerError extends Error{
  constructor(code,message,{field=null,alternatives=[],stage='validate'}={}){super(message);this.name='SemanticQueryPlannerError';this.code=code;this.field=field;this.alternatives=alternatives;this.stage=stage;this.typed=true;}
  toJSON(){return {contract_id:'hapa.semantic-query-error.v1',code:this.code,message:this.message,field:this.field,alternatives:this.alternatives,stage:this.stage,retryable:this.code==='query_cancelled',external_writes:0};}
}

export function createSemanticQueryPlanner({metricRegistry,dimensionTypes=ANALYTIC_DIMENSION_TYPES,limits={}}={}){
  if(!metricRegistry?.get)throw new Error('metricRegistry with get(id, version) is required');
  const bounds=Object.freeze({...QUERY_PLANNER_LIMITS,...limits});
  const dimensionSet=new Set(dimensionTypes);
  return Object.freeze({contract_id:SEMANTIC_QUERY_PLAN_CONTRACT_ID,limits:bounds,compile:(query,options={})=>compile(metricRegistry,dimensionSet,bounds,query,options)});
}

function compile(registry,dimensionSet,limits,input={},options={}){
  cancelled(options,'receive');
  rejectUnknown(input,['query_id','metrics','dimensions','filters','functions','grain','period','comparison','sort','limit','scenario_id','truth_classes','authorization']);
  const metrics=array(input.metrics,'metrics');const dimensions=array(input.dimensions,'dimensions');const filters=array(input.filters,'filters');const functions=normalizeFunctions(input.functions);
  bounded(metrics,limits.metrics,'metrics');bounded(dimensions,limits.dimensions,'dimensions');bounded(filters,limits.filters,'filters');
  if(!metrics.length)fail('metric_required','At least one governed metric ID is required.','metrics');
  unique(metrics.map(item=>typeof item==='string'?item:item.id),'metrics');unique(dimensions,'dimensions');
  const authorization=authorize(input.authorization,input.scenario_id);
  cancelled(options,'authorize');
  const resolved=metrics.map((item,index)=>resolveMetric(registry,item,index));
  const factTypes=[...new Set(resolved.map(metric=>ENTITY_FACT[metric.entity_grain]).filter(Boolean))];
  if(factTypes.length!==1)fail('incompatible_fact_grains','Metrics must resolve to one allowlisted fact family.','metrics',resolved.map(metric=>`${metric.id} → ${metric.entity_grain}`));
  const factType=factTypes[0];if(!ANALYTIC_FACT_GRAINS[factType])fail('unsupported_fact_grain',`No fact view is allowlisted for ${resolved[0].entity_grain}.`,'metrics');
  for(const dimension of dimensions)if(!dimensionSet.has(dimension))fail('unknown_dimension',`Unknown dimension ${dimension}.`,'dimensions',[...dimensionSet]);
  for(const metric of resolved){const declared=new Map(metric.dimensions.map(item=>[item.dimension_ref.split('/').at(-1).replaceAll('-','_'),item]));for(const dimension of dimensions){const decision=declared.get(dimension);if(!decision||decision.status==='incompatible')fail('incompatible_dimension',`${dimension} is not compatible with ${metric.id}: ${decision?.reason||'not declared'}.`,'dimensions',metric.dimensions.filter(item=>item.status!=='incompatible').map(item=>item.dimension_ref.split('/').at(-1)));}}
  const grain=input.grain||resolved[0].time_grain;if(!GRAINS.includes(grain))fail('unsupported_grain',`Unsupported grain ${grain}.`,'grain',GRAINS);
  const period=validatePeriod(input.period);
  const comparison=input.comparison||'none';if(!COMPARISONS.includes(comparison))fail('unsupported_comparison',`Unsupported comparison ${comparison}.`,'comparison',COMPARISONS);
  const truth=(input.truth_classes?.length?input.truth_classes:['production','source_backed','derived']);for(const value of truth)if(!TRUTH.includes(value))fail('unknown_truth_class',`Unknown truth class ${value}.`,'truth_classes',TRUTH);
  const sort=normalizeSort(input.sort,dimensions,resolved);
  const rowLimit=integer(input.limit??100,1,limits.rows,'limit');
  const normalizedFilters=filters.map((filter,index)=>validateFilter(filter,index,dimensionSet,limits));
  cancelled(options,'validate');
  const params=[];const where=[];
  if(period){where.push('event_time >= ? AND event_time < ?');params.push(period.start,period.end);}
  where.push(`json_extract(truth_json, '$.class') IN (${truth.map(()=>'?').join(',')})`);params.push(...truth);
  if(input.scenario_id){where.push(`json_extract(dimension_refs_json, '$.scenario') = ?`);params.push(input.scenario_id);}
  where.push(`json_extract(dimension_refs_json, '$.tenant') = ?`);params.push(authorization.tenant_id);
  if(authorization.sphere_ids.length){where.push(`json_extract(dimension_refs_json, '$.sphere') IN (${authorization.sphere_ids.map(()=>'?').join(',')})`);params.push(...authorization.sphere_ids);}
  for(const filter of normalizedFilters)appendFilter(where,params,filter);
  const order=sort.map(item=>`${item.field==='event_time'?'event_time':`json_extract(dimension_refs_json, '$.${item.field}')`} ${item.direction.toUpperCase()}`).join(', ');
  const sql=`SELECT fact_id,event_time,as_of,truth_json,freshness_json,lineage_json,dimension_refs_json,measures_json FROM analytics_fact_${factType}${where.length?` WHERE ${where.join(' AND ')}`:''} ORDER BY ${order||'event_time ASC, fact_id ASC'} LIMIT ?`;
  params.push(rowLimit);
  if(/;|--|\/\*/.test(sql))fail('unsafe_plan','Generated plan failed the SQL safety invariant.',null,[], 'compile');
  const normalized={query_id:String(input.query_id||'hapa://analytics/query/ad-hoc'),metrics:resolved.map(metric=>({id:metric.id,version:metric.version,entity_grain:metric.entity_grain,time_grain:metric.time_grain,aggregation:metric.aggregation,unit:metric.unit})),dimensions,filters:normalizedFilters,functions,grain,period,comparison,sort,limit:rowLimit,scenario_id:input.scenario_id||null,truth_classes:truth,authorization};
  const fingerprint=digest(normalized);
  const stages=[stage('authorize','Permission stamp','request','authorized_scope',1),stage('resolve','Metric and dimension resolution','semantic_tokens',factType,resolved.length+dimensions.length),stage('scan','Bounded fact scan',factType,grain,rowLimit),stage('aggregate','Certified result assembly',grain,'result_cells',rowLimit),stage('present','Representation contract','result_cells','visual+narrative+table+json+explain',rowLimit)];
  cancelled(options,'compile');
  const estimatedMemory=Math.min(limits.memory_bytes,rowLimit*2048);const estimatedLatency=Math.min(limits.latency_ms,50+rowLimit*0.35+normalizedFilters.length*8);
  return deepFreeze({ok:true,contract_id:SEMANTIC_QUERY_PLAN_CONTRACT_ID,query_fingerprint:fingerprint,normalized_query:normalized,permission_stamp:authorization,statement:{dialect:'sqlite',sql,parameters:params,parameter_count:params.length,read_only:true,arbitrary_sql:false},stages,bounds:{row_limit:rowLimit,cardinality_limit:limits.rows,estimated_memory_bytes:estimatedMemory,memory_limit_bytes:limits.memory_bytes,estimated_latency_ms:estimatedLatency,latency_limit_ms:limits.latency_ms,cancellable:true},effects:{business_writes:0,permission_changes:0,external_writes:0},representations:['visual','narrative','table','json','explain']});
}

function authorize(value={},scenarioId){rejectUnknown(value,['actor_ref','tenant_id','allowed_tenants','sphere_ids','allowed_spheres','permissions','policy_version']);const permissions=array(value.permissions,'authorization.permissions');if(!permissions.includes('analytics:read'))fail('permission_denied','analytics:read permission is required.','authorization.permissions');const tenant=String(value.tenant_id||'');if(!tenant||!array(value.allowed_tenants,'authorization.allowed_tenants').includes(tenant))fail('tenant_denied','Requested tenant is not allowlisted.','authorization.tenant_id');const spheres=array(value.sphere_ids,'authorization.sphere_ids');const allowed=new Set(array(value.allowed_spheres,'authorization.allowed_spheres'));if(spheres.some(item=>!allowed.has(item)))fail('sphere_denied','One or more spheres are not allowlisted.','authorization.sphere_ids',[...allowed]);if(scenarioId&&!permissions.includes('analytics:scenario:read'))fail('scenario_denied','analytics:scenario:read permission is required.','scenario_id');return {decision:'allow',actor_ref:String(value.actor_ref||'unknown'),tenant_id:tenant,sphere_ids:spheres,permissions:[...new Set(permissions)].sort(),policy_version:String(value.policy_version||'analytics-read-v1'),authority_effect:'none'};}
function resolveMetric(registry,item,index){const id=typeof item==='string'?item:item?.id;const version=typeof item==='object'?item.version:null;const metric=registry.get(id,version);if(!metric)fail('unknown_metric',`Unknown governed metric ${id}.`,`metrics.${index}`);if(metric.lifecycle?.state!=='certified'||metric.certification?.status!=='certified')fail('metric_not_certified',`${id} is not certified.`,`metrics.${index}`);return metric;}
function validatePeriod(value){if(value==null)return null;rejectUnknown(value,['start','end','timezone','calendar']);const start=String(value.start||''),end=String(value.end||'');if(!Number.isFinite(Date.parse(start))||!Number.isFinite(Date.parse(end))||Date.parse(start)>=Date.parse(end))fail('invalid_period','Period requires valid start before end.','period');return {start:new Date(start).toISOString(),end:new Date(end).toISOString(),timezone:String(value.timezone||'UTC'),calendar:String(value.calendar||'gregorian')};}
function validateFilter(value,index,dimensionSet,limits){rejectUnknown(value,['dimension','op','value','values']);const dimension=String(value.dimension||'');if(!dimensionSet.has(dimension))fail('unknown_filter_dimension',`Unknown filter dimension ${dimension}.`,`filters.${index}.dimension`,[...dimensionSet]);const op=String(value.op||'eq');if(!FILTER_OPS.includes(op))fail('unsupported_filter_operator',`Unsupported filter operator ${op}.`,`filters.${index}.op`,FILTER_OPS);const values=op==='in'||op==='between'?array(value.values,`filters.${index}.values`):[value.value];if(op==='between'&&values.length!==2)fail('invalid_filter_values','between requires exactly two values.',`filters.${index}.values`);bounded(values,limits.filter_values,`filters.${index}.values`);if(values.some(item=>!['string','number','boolean'].includes(typeof item)))fail('invalid_filter_value','Filter values must be scalar.',`filters.${index}`);return {dimension,op,values};}
function normalizeFunctions(value=[]){const rows=array(value,'functions');bounded(rows,8,'functions');return rows.map((item,index)=>{rejectUnknown(item,['operation','window','method','direction','limit','mode','level']);if(!ANALYTIC_FUNCTIONS.includes(item.operation))fail('unsupported_function',`Unsupported analytic function ${item.operation}.`,`functions.${index}.operation`,ANALYTIC_FUNCTIONS);return stable(structuredClone(item));});}
function appendFilter(where,params,filter){const expression=`json_extract(dimension_refs_json, '$.${filter.dimension}')`;if(filter.op==='eq'){where.push(`${expression} = ?`);params.push(filter.values[0]);}else if(filter.op==='in'){where.push(`${expression} IN (${filter.values.map(()=>'?').join(',')})`);params.push(...filter.values);}else if(filter.op==='between'){where.push(`${expression} BETWEEN ? AND ?`);params.push(...filter.values);}else{where.push(`${expression} ${filter.op==='gte'?'>=':'<='} ?`);params.push(filter.values[0]);}}
function normalizeSort(value=[],dimensions,metrics){const rows=array(value,'sort');return rows.map((item,index)=>{rejectUnknown(item,['field','direction']);const field=String(item.field||'');const allowed=['event_time',...dimensions,...metrics.map(metric=>metric.id)];if(!allowed.includes(field))fail('unsupported_sort',`Unsupported sort field ${field}.`,`sort.${index}.field`,allowed);const direction=String(item.direction||'asc').toLowerCase();if(!SORT.includes(direction))fail('unsupported_sort_direction',`Unsupported sort direction ${direction}.`,`sort.${index}.direction`,SORT);if(!['event_time',...dimensions].includes(field))fail('post_aggregate_sort_required',`Metric sort ${field} belongs to the result assembler, not the fact scan.`,`sort.${index}.field`);return {field,direction};});}
function stage(id,label,input,output,rowBound){return {stage_id:id,label,input_grain:input,output_grain:output,row_bound:rowBound,parameterized:true,status:'planned'};}
function rejectUnknown(value,allowed){for(const key of Object.keys(value||{}))if(!allowed.includes(key))fail('unknown_field',`Unknown field ${key}.`,key,allowed);}
function array(value,field){if(value==null)return[];if(!Array.isArray(value))fail('invalid_array',`${field} must be an array.`,field);return clone(value);}
function bounded(value,max,field){if(value.length>max)fail('cardinality_limit_exceeded',`${field} exceeds the limit of ${max}.`,field);}
function unique(values,field){if(new Set(values).size!==values.length)fail('duplicate_semantic_token',`${field} contains duplicates.`,field);}
function integer(value,min,max,field){const number=Number(value);if(!Number.isInteger(number)||number<min||number>max)fail('invalid_limit',`${field} must be an integer from ${min} to ${max}.`,field);return number;}
function cancelled(options,stage){if(options.signal?.aborted||options.isCancelled?.())throw new SemanticQueryPlannerError('query_cancelled',`Query planning cancelled at ${stage}.`,{stage});}
function fail(code,message,field=null,alternatives=[],stage='validate'){throw new SemanticQueryPlannerError(code,message,{field,alternatives,stage});}
function deepFreeze(value){if(!value||typeof value!=='object'||Object.isFrozen(value))return value;Object.freeze(value);for(const item of Object.values(value))deepFreeze(item);return value;}
