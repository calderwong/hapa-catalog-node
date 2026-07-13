export const STOREFRONT_PERFORMANCE_BUDGETS=Object.freeze({
  local_projection_ms:5000,first_result_ms:1500,filter_ms:2500,detail_ms:1200,relation_expansion_ms:2000,compare_ms:1200,builder_ms:1500,memory_restore_ms:8,
  rendered_dom_nodes:3500,rendered_focusables:320,active_media_decoders:1,hydration_ids:200,catalog_page_desktop:24,catalog_page_mobile:12,media_page:72,graph_lod_nodes:160,
  static_app_bytes:600000,static_css_bytes:260000,static_projection_bytes:16000000
});

export const STOREFRONT_SCALE_STRATEGIES=Object.freeze({
  queries:['indexed product/SKU exact lookup','indexed media/readiness/offer/group joins','complete facet pass before bounded page hydration'],
  hydration:'deduplicated and bounded to 200 identities; expensive buyer media hydration follows deterministic page slicing',
  rendering:'12 mobile or 24 desktop results per page; manifests page at 72; no hidden terminal records',
  media:'lazy images, preload-none video, one intentional decoder, reduced-data poster path, off-card playback cancellation',
  graph:'three-level typed Atlas with bounded layout nodes and explicit total/edge truth outside visual level of detail',
  static:'separate bounded application, stylesheet, and read-only projection payload budgets'
});

export function auditStorefrontPerformance(input={}){
  const budgets={...STOREFRONT_PERFORMANCE_BUDGETS,...(input.budgets||{})},failures=[],timings=input.timings||{};
  for(const key of['local_projection_ms','first_result_ms','filter_ms','detail_ms','relation_expansion_ms','compare_ms','builder_ms','memory_restore_ms'])if(Number(timings[key])>budgets[key])failures.push({code:'timing_budget_exceeded',metric:key,actual:Number(timings[key]),budget:budgets[key]});
  const expected=[...(input.population?.expected_ids||[])],observed=[...(input.population?.observed_ids||[])],unique=new Set(observed);
  if(unique.size!==observed.length)failures.push({code:'duplicate_identity',count:observed.length-unique.size});
  const missing=expected.filter(id=>!unique.has(id));if(missing.length)failures.push({code:'population_gap',count:missing.length,sample:missing.slice(0,5)});
  const pages=input.population?.pages||[],flattened=pages.flat();if(expected.length&&flattened.at(-1)!==expected.at(-1))failures.push({code:'hidden_last_record',expected:expected.at(-1),actual:flattened.at(-1)||null});
  if(flattened.length!==new Set(flattened).size)failures.push({code:'duplicate_page_record'});
  const dom=input.dom||{};if(Number(dom.nodes)>budgets.rendered_dom_nodes)failures.push({code:'dom_budget_exceeded',actual:dom.nodes,budget:budgets.rendered_dom_nodes});if(Number(dom.focusables)>budgets.rendered_focusables)failures.push({code:'focusable_budget_exceeded',actual:dom.focusables,budget:budgets.rendered_focusables});
  const media=input.media||{};if(Number(media.active_decoders)>budgets.active_media_decoders)failures.push({code:'decoder_budget_exceeded',actual:media.active_decoders,budget:budgets.active_media_decoders});if(Number(media.uncancelled_offscreen||0)>0)failures.push({code:'media_cancellation_leak',actual:media.uncancelled_offscreen});
  const graph=input.graph||{};if(Number(graph.rendered_nodes)>budgets.graph_lod_nodes)failures.push({code:'graph_lod_exceeded',actual:graph.rendered_nodes,budget:budgets.graph_lod_nodes});if(Number(graph.reported_total||0)<Number(graph.source_total||0))failures.push({code:'graph_truth_truncated'});
  const sizes=input.static_assets||{};for(const [key,budgetKey]of[['app_bytes','static_app_bytes'],['css_bytes','static_css_bytes'],['projection_bytes','static_projection_bytes']])if(Number(sizes[key])>budgets[budgetKey])failures.push({code:'static_size_exceeded',metric:key,actual:sizes[key],budget:budgets[budgetKey]});
  return Object.freeze({ok:failures.length===0,contract_id:'hapa.storefront.expanded-catalog-performance.v1',budgets,strategies:STOREFRONT_SCALE_STRATEGIES,population:{expected:expected.length,observed:observed.length,paged:flattened.length,last_record:flattened.at(-1)||null},failures,effects:{source_mutated:false,truth_truncated:false,external_writes:0}});
}
