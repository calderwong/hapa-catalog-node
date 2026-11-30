import { readFileSync } from 'node:fs';
import { GovernedMetricRegistry } from './registry.mjs';
import { GOVERNED_METRIC_CONTRACT_ID } from './schema.mjs';

const fixture=JSON.parse(readFileSync(new URL('../../../docs/contracts/examples/hapa.governed-metric-registry.v1.example.json',import.meta.url),'utf8'));
const DIMENSION_UNIVERSE=Object.freeze(['hapa://analytics/dimension/product','hapa://analytics/dimension/channel','hapa://analytics/dimension/customer-cohort','hapa://analytics/dimension/location','hapa://analytics/dimension/time','hapa://analytics/dimension/supplier']);

const metricFromSeed=seed=>({contract_id:GOVERNED_METRIC_CONTRACT_ID,...structuredClone(seed),truth:structuredClone(fixture.common.truth),freshness:structuredClone(fixture.common.freshness),lineage:structuredClone(fixture.common.lineage),created_at:fixture.common.created_at,updated_at:fixture.common.updated_at});

export function createGovernedMetricRegistry(){const registry=new GovernedMetricRegistry();for(const seed of fixture.metric_seeds)registry.register(metricFromSeed(seed));return registry;}

export function governedMetricRegistryEnvelope(params={}){
  const registry=createGovernedMetricRegistry();
  const all=registry.search({latest_only:true});
  const search={q:params.q||'',domain:params.domain||null,owner:params.owner||null,lifecycle:params.lifecycle||null,sensitivity:params.sensitivity||null,certification:params.certification||null,latest_only:params.latest_only!=='false'};
  const metrics=registry.search(search);const selected=registry.get(params.metric_id||metrics[0]?.id,params.version||null)||metrics[0]||null;
  const versions=selected?registry.listVersions(selected.id):[];
  return {
    ok:true,contract_id:'hapa.metric-codex-read-model.v1',summary:registry.summary(),search,metrics,selected,
    facets:{domain:[...new Set(all.map(item=>item.domain))].sort(),owner:[...new Set(all.map(item=>item.owner.team))].sort(),lifecycle:[...new Set(all.map(item=>item.lifecycle.state))].sort(),sensitivity:[...new Set(all.map(item=>item.sensitivity.class))].sort(),certification:[...new Set(all.map(item=>item.certification.status))].sort()},
    versions,
    compatibility:selected?registry.compatibility(selected.id,selected.version,DIMENSION_UNIVERSE):null,
    comparison:versions.length>1?registry.compareVersions(selected.id,versions.at(-2).version,versions.at(-1).version):null,
    audit:selected?registry.auditLog({metric_id:selected.id}):[],
    representations:['visual','narrative','table','json','explain'],
    operational_states:{loading:'Loading governed definitions without computing browser metrics.',empty:'No registered metrics match this governed scope.',partial:'Missing lineage or certification constrains interpretation.',stale:'Last-known-good definitions remain labeled with freshness.',offline:'Fixture-backed local registry remains readable; lifecycle preview is unavailable.',error:'Context and selection remain resident while the registry recovers.',mixed_truth:'Truth classes remain labeled per metric version.',privacy_suppressed:'Suppressed values never enter the payload or accessibility tree.'},
    authority_effect:'none',registry_mutations:0,external_writes:0
  };
}

export function governedMetricLifecyclePreview(params={}){
  const registry=createGovernedMetricRegistry();
  return registry.previewLifecycleTransition({id:params.metric_id,version:params.version,to_state:params.to_state||'deprecated',successor_ref:params.successor_ref||null,actor_ref:'hapa://actor/local-operator',authorization:{actor_ref:'hapa://actor/local-operator',capability:'analytics.metric.lifecycle.preview',decision:params.authorized==='true'?'allow':'deny'}});
}
