const DENSITIES=new Set(['single','compact']);

export function buildMobileBuyerBuilderUtility({screen='home',density='single',selection=null,filters={},scroll_y=0}={}){
  const safeDensity=DENSITIES.has(density)?density:'single';
  const selectedId=selection?.product_id||null;
  const activeFilters=Object.entries(filters).filter(([key,value])=>value&&!(key==='stockState'&&value==='in_stock')).map(([key,value])=>({key,value:String(value)}));
  return {
    contract_id:'hapa.storefront.mobile-buyer-builder-utility.v1',
    screen,
    selected_product_id:selectedId,
    context:{result_density:safeDensity,active_filters:activeFilters,selected_label:selection?.name||'No resident Card'},
    sequence:['compact_context_header','result_grid','full_screen_filter_sheet','selected_detail','sticky_utility_dock'],
    density_modes:[{id:'single',columns:1,purpose:'read Card identity and art'},{id:'compact',columns:2,purpose:'scan the catalog quickly'}],
    actions:['save','compare','deck','equip','cart'].map(id=>({id,thumb_reachable:true,min_target_px:44,requires_selection:id!=='cart'})),
    return_memory:{filters:{...filters},density:safeDensity,scroll_y:Math.max(0,Math.round(Number(scroll_y)||0)),selected_product_id:selectedId},
    motion:{filter_sheet_ms:400,dock_ack_ms:220,route_return_replays:false,reduced_motion:'direct'},
    representations:['visual','narrative','table','json','explain'],
    operational_states:['loading','empty','partial','stale','offline','error','mixed_truth','privacy','reduced_data','reduced_motion'],
    effects:{source_mutated:false,commerce_created:false,external_writes:0}
  };
}

export function restoreMobileBuyerBuilderMemory(memory={}){
  return {filters:{...(memory.filters||{})},density:DENSITIES.has(memory.density)?memory.density:'single',scroll_y:Math.max(0,Math.round(Number(memory.scroll_y)||0)),selected_product_id:memory.selected_product_id||null};
}
