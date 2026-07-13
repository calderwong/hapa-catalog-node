import test from 'node:test';
import assert from 'node:assert/strict';
import { createTemporalVisualSpec, TemporalVisualSpecError, TEMPORAL_PRIMITIVES } from '../src/domains/analytics/temporal-primitives.mjs';

const day=(day,hour=0)=>`2026-07-${String(day).padStart(2,'0')}T${String(hour).padStart(2,'0')}:00:00.000Z`;
const observed=(dayNumber,value,extra={})=>({cell_id:`cell:${extra.facet||'all'}:${dayNumber}`,period:day(dayNumber),observed_at:day(dayNumber,8),ingested_at:day(dayNumber,9),value,truth:'production',...extra});
const forecast=(dayNumber,value,extra={})=>({cell_id:`cell:${extra.facet||'all'}:${dayNumber}`,period:day(dayNumber),observed_at:day(10,9),ingested_at:day(10,9),value,truth:'forecast',p10:value-10,p50:value,p90:value+10,...extra});

function input(overrides={}){return{id:'revenue-chronoscope',title:'Revenue Chronoscope',question:'How is revenue tracking across observed and forecast time?',primitive:'actual_forecast',metric:{id:'commerce.net_revenue',label:'Net revenue',unit:'USD',grain:'day'},points:[observed(8,90),observed(9,100),forecast(10,110),forecast(11,120)],forecast_boundary:day(10),target:{value:115,label:'Daily target',unit:'USD'},annotations:[{id:'campaign',period:day(9),label:'Campaign launched',source_ref:'hapa://campaign/launch',truth:'production'}],axis:{timezone:'America/Los_Angeles',tick_limit:6,late_arrival_threshold_seconds:3600},context:{role:'ecommerce',region:'North America'},state:{kind:'mixed_truth',label:'Observed + forecast',detail:'Forecast begins Jul 10.'},provenance:{source_refs:['hapa://commerce/orders','hapa://forecast/revenue'],transform_refs:['hapa://metric/commerce.net_revenue@2.1.0'],metric_versions:{'commerce.net_revenue':'2.1.0'},compiled_at:day(11,10)},selection:{selected_cell_ids:['cell:all:9']},actions:[{id:'inspect',label:'Inspect orders',hook:'orders.inspect',authority:'read',confirmation:'none',enabled:true}],...overrides};}

test('all temporal primitives compile into one sealed zero-write Analytics Card grammar',()=>{
  const variants={
    sparkline:{primitive:'sparkline',forecast_boundary:null},line:{primitive:'line',forecast_boundary:null},area:{primitive:'area',forecast_boundary:null},
    stepped_inventory:{primitive:'stepped_inventory',metric:{id:'inventory.available_units',label:'Available units',unit:'units',grain:'day'},points:[observed(8,90),observed(9,80),observed(10,82)],forecast_boundary:null,target:null},
    actual_forecast:{primitive:'actual_forecast'},confidence_band:{primitive:'confidence_band'},target_line:{primitive:'target_line',forecast_boundary:null},
    annotated_timeline:{primitive:'annotated_timeline',forecast_boundary:null},
    small_multiples:{primitive:'small_multiples',forecast_boundary:null,points:[observed(8,90,{facet:'North'}),observed(9,100,{facet:'North'}),observed(8,75,{facet:'South'}),observed(9,78,{facet:'South'})],facet:{field:'region',label:'Region',shared_y_scale:true},target:null,selection:{selected_cell_ids:['cell:North:9']}}
  };
  assert.deepEqual(Object.keys(variants),TEMPORAL_PRIMITIVES);
  for(const [primitive,override] of Object.entries(variants)){
    const spec=createTemporalVisualSpec(input(override));
    assert.equal(spec.primitive,primitive);assert.equal(spec.contract_id,'hapa.analytics-temporal-visual.v1');assert.equal(spec.card.contract_id,'hapa.analytics-card.v1');assert.equal(spec.card.result_ref,spec.query_fingerprint);assert.deepEqual(spec.card.cell_ids,spec.cell_ids);assert.equal(spec.calculation_layer,'none');assert.equal(spec.operational_writes,0);assert.equal(spec.external_writes,0);assert.equal(Object.isFrozen(spec),true);
  }
});

test('actual versus forecast and confidence bands preserve explicit truth boundary and ordered P10/P50/P90',()=>{
  const spec=createTemporalVisualSpec(input());
  assert.equal(spec.forecast_boundary,day(10));assert.deepEqual(spec.truth_classes,['forecast','production']);assert.equal(spec.points[2].p10,100);assert.equal(spec.points[2].p50,110);assert.equal(spec.points[2].p90,120);assert.equal(spec.card.series.find(series=>series.id==='forecast').pattern,'diagonal');assert.match(spec.card.accessible.narrative,/Forecast begins 2026-07-10/);
});

test('missing periods remain null gaps and force an explicit partial state',()=>{
  const points=[observed(8,90),{cell_id:'cell:all:9',period:day(9),observed_at:day(9),ingested_at:day(9),value:null,truth:'missing'},observed(10,110)];
  const spec=createTemporalVisualSpec(input({primitive:'line',points,forecast_boundary:null,target:null,state:{kind:'partial',label:'Partial',detail:'Jul 9 is missing.'}}));
  assert.deepEqual(spec.missing_periods,[day(9)]);assert.equal(spec.points[1].value,null);assert.equal(spec.card.state.kind,'partial');assert.deepEqual(spec.card.state.missing_refs,['cell:all:9']);assert.throws(()=>createTemporalVisualSpec(input({primitive:'line',points,forecast_boundary:null,target:null,state:{kind:'ready',label:'Ready',detail:'Complete'}})),/cannot claim ready/);
});

test('dual observed and ingested time identifies late-arriving evidence without changing the value series',()=>{
  const points=[observed(8,90),{...observed(9,100),ingested_at:day(9,12)},forecast(10,110)];
  const spec=createTemporalVisualSpec(input({points,forecast_boundary:day(10)}));
  assert.deepEqual(spec.dual_time.late_cell_ids,['cell:all:9']);assert.equal(spec.points[1].lag_seconds,14400);assert.equal(spec.points[1].value,100);assert.match(spec.card.accessible.table.columns.join(' '),/Observed at.*Ingested at.*Lag seconds/);
});

test('zoom-safe axis, units, target, annotations, and small-multiple facets are explicit',()=>{
  const facets=createTemporalVisualSpec(input({primitive:'small_multiples',forecast_boundary:null,points:[observed(8,90,{facet:'North'}),observed(9,100,{facet:'North'}),observed(8,75,{facet:'South'}),observed(9,78,{facet:'South'})],facet:{field:'region',label:'Region',shared_y_scale:true},target:null,selection:{selected_cell_ids:['cell:North:9']}}));
  assert.equal(facets.axis.tick_limit,6);assert.equal(facets.axis.minimum_label_gap_px,48);assert.equal(facets.metric.unit,'USD');assert.deepEqual(facets.facet.values,['North','South']);assert.equal(facets.facet.layout,'small_multiples');
  const annotated=createTemporalVisualSpec(input());assert.equal(annotated.annotations[0].source_ref,'hapa://campaign/launch');assert.equal(annotated.target.unit,'USD');
});

test('incompatible grains, units, confidence, boundaries, dual time, and unsafe axes fail closed with typed errors',()=>{
  const cases=[
    ()=>createTemporalVisualSpec(input({metric:{id:'x',label:'X',unit:'USD',grain:'event'}})),
    ()=>createTemporalVisualSpec(input({target:{value:10,label:'Bad',unit:'units'}})),
    ()=>createTemporalVisualSpec(input({points:[observed(8,90),forecast(10,110,{p10:120,p50:110,p90:100})]})),
    ()=>createTemporalVisualSpec(input({forecast_boundary:day(7)})),
    ()=>createTemporalVisualSpec(input({points:[observed(8,90),{...observed(9,100),ingested_at:day(9,7)},forecast(10,110)]})),
    ()=>createTemporalVisualSpec(input({axis:{timezone:'UTC',tick_limit:30}}))
  ];
  for(const run of cases)assert.throws(run,error=>error instanceof TemporalVisualSpecError&&error.typed===true);
});

test('input order normalizes deterministically and caller data remains unchanged',()=>{
  const source=input(),before=structuredClone(source),first=createTemporalVisualSpec(source),second=createTemporalVisualSpec({...source,points:[...source.points].reverse()});assert.deepEqual(source,before);assert.equal(first.spec_fingerprint,second.spec_fingerprint);assert.deepEqual(first,second);
});
