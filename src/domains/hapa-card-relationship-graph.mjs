import { createHash } from 'node:crypto';

export const CARD_RELATIONSHIP_TYPES = Object.freeze(['parent_of','child_of','derived_from','variation_of','forged_from','asset_of','media_branch_of','member_of','contains','equips','compatible_with','appears_in','linked_avatar','linked_scene','linked_song','source_of','projection_of']);
const ACYCLIC_TYPES = new Set(['parent_of','derived_from','variation_of','forged_from','asset_of','media_branch_of','source_of','projection_of']);
const INCOMPATIBLE = new Set(['parent_of|child_of','child_of|parent_of','projection_of|variation_of','variation_of|projection_of','same_as|variation_of']);
const stable = value => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
const digest = value => createHash('sha256').update(JSON.stringify(stable(value))).digest('hex');

export function createCardRelationshipEdge(input) {
  const edge = {
    contract_id: 'hapa.card-relationship.v1',
    edge_id: String(input.edge_id || `card-edge:${digest(input).slice(0, 40)}`),
    edge_type: String(input.edge_type),
    source_id: String(input.source_id),
    target_id: String(input.target_id),
    source: { provider_id: String(input.source?.provider_id || 'provider:unknown'), record_ref: String(input.source?.record_ref || input.source_id), version: String(input.source?.version || 'unknown') },
    truth_status: input.truth_status || 'source_backed',
    observed_at: input.observed_at || '2026-07-10T00:00:00.000Z',
    confidence: Number(input.confidence ?? 1),
    authority: input.authority || 'provider_assertion',
    resolution_state: input.resolution_state || 'resolved',
    recommendation_only: false,
    source_mutated: false
  };
  const validation = validateCardRelationshipEdge(edge); if (!validation.ok) throw new Error(validation.errors.join('; ')); return edge;
}

export function validateCardRelationshipEdge(edge) {
  const errors = [];
  if (edge?.contract_id !== 'hapa.card-relationship.v1') errors.push('unsupported contract_id');
  if (!String(edge?.edge_id || '').startsWith('card-edge:')) errors.push('edge_id must be stable');
  if (!CARD_RELATIONSHIP_TYPES.includes(edge?.edge_type)) errors.push('unsupported edge_type');
  if (!edge?.source_id || !edge?.target_id || edge.source_id === edge.target_id) errors.push('distinct source and target are required');
  if (!edge?.source?.provider_id || !edge?.source?.record_ref || !edge?.source?.version) errors.push('source provider, record, and version are required');
  if (!['source_backed','derived','human_review','fixture_reference','unknown'].includes(edge?.truth_status)) errors.push('unsupported truth_status');
  if (!Number.isFinite(edge?.confidence) || edge.confidence < 0 || edge.confidence > 1) errors.push('confidence must be between 0 and 1');
  if (!['provider_assertion','catalog_derivation','curator_decision','system_reconciliation'].includes(edge?.authority)) errors.push('unsupported authority');
  if (!['resolved','unresolved_target','orphan_source','conflict','quarantined'].includes(edge?.resolution_state)) errors.push('unsupported resolution_state');
  if (edge?.recommendation_only !== false || edge?.source_mutated !== false) errors.push('lineage edges cannot be recommendations or source mutations');
  return { ok: errors.length === 0, errors };
}

export class CardRelationshipGraph {
  constructor({ nodes = [], edges = [], recommendations = [] } = {}) { this.nodes = new Set(nodes.map(String)); this.edges = edges.map(edge => createCardRelationshipEdge(edge)); this.recommendations = recommendations.map(item => ({ ...item, recommendation_only: true, lineage_effect: 'none' })); this.report = this.analyze(); }
  analyze() {
    const issues = []; const byPair = new Map();
    for (const edge of this.edges) {
      const sourceKnown = this.nodes.has(edge.source_id); const targetKnown = this.nodes.has(edge.target_id);
      if (!sourceKnown) issues.push({ issue_type:'orphan_source',edge_id:edge.edge_id,node_id:edge.source_id });
      if (!targetKnown) issues.push({ issue_type:'unresolved_target',edge_id:edge.edge_id,node_id:edge.target_id });
      const pair = `${edge.source_id}|${edge.target_id}`; if (!byPair.has(pair)) byPair.set(pair,[]); byPair.get(pair).push(edge);
    }
    for (const edges of byPair.values()) for (const left of edges) for (const right of edges) if (left.edge_id < right.edge_id && INCOMPATIBLE.has(`${left.edge_type}|${right.edge_type}`)) issues.push({ issue_type:'conflicting_edges',edge_ids:[left.edge_id,right.edge_id],source_id:left.source_id,target_id:left.target_id });
    const adjacency = new Map([...this.nodes].map(id=>[id,[]])); for (const edge of this.edges.filter(edge=>ACYCLIC_TYPES.has(edge.edge_type)&&this.nodes.has(edge.source_id)&&this.nodes.has(edge.target_id))) adjacency.get(edge.source_id).push({id:edge.target_id,edge_id:edge.edge_id});
    const visiting=new Set(),visited=new Set(),stack=[]; const cycles=[];
    const visit=id=>{if(visiting.has(id)){const start=stack.indexOf(id);cycles.push([...stack.slice(start),id]);return}if(visited.has(id))return;visiting.add(id);stack.push(id);for(const next of adjacency.get(id)||[])visit(next.id);stack.pop();visiting.delete(id);visited.add(id)}; for(const id of this.nodes)visit(id);
    for(const cycle of cycles)issues.push({issue_type:'cycle',node_ids:cycle});
    const counts=Object.fromEntries(CARD_RELATIONSHIP_TYPES.map(type=>[type,this.edges.filter(edge=>edge.edge_type===type).length]));
    return { ok:issues.length===0,counts,issues,cycles:cycles.length,orphans:issues.filter(item=>item.issue_type==='orphan_source').length,unresolved_targets:issues.filter(item=>item.issue_type==='unresolved_target').length,conflicts:issues.filter(item=>item.issue_type==='conflicting_edges').length,recommendations:this.recommendations.length,typed_lineage_edges:this.edges.length,similarity_edges_in_lineage:0,source_mutated:false };
  }
  snapshot(){const value={contract_id:'hapa.card-relationship-graph.v1',nodes:[...this.nodes].sort(),edges:[...this.edges].sort((a,b)=>a.edge_id.localeCompare(b.edge_id)),recommendations:[...this.recommendations].sort((a,b)=>String(a.recommendation_id).localeCompare(String(b.recommendation_id))),report:this.report};return{...value,graph_digest:digest(value)}}
}

function mappedSceneType(type){if(type.includes('avatar'))return'linked_avatar';if(type.includes('song')||type.includes('playlist'))return'linked_song';if(type.includes('scene')&&type.includes('contains'))return'contains';if(type.includes('contains'))return'contains';if(type.includes('asset'))return'asset_of';if(type.includes('scene'))return'linked_scene';return'appears_in'}
function edgeInput(edgeType,sourceId,targetId,provider,recordRef,version='v1',resolution='resolved',confidence=1,authority='provider_assertion'){return{edge_type:edgeType,source_id:sourceId,target_id:targetId,source:{provider_id:provider,record_ref:recordRef,version},truth_status:'source_backed',confidence,authority,resolution_state:resolution}}

export function buildSourceBackedCardRelationshipGraph({ avatarItem, tarotSong, sceneWorld, hellWeek, identity } = {}) {
  const nodes=new Set(),edges=[],recommendations=[]; const add=edge=>{nodes.add(edge.source_id);if(edge.resolution_state==='resolved')nodes.add(edge.target_id);edges.push(edge)};
  for(const record of avatarItem?.avatars||[]){nodes.add(record.envelope.identity.product_id);for(const asset of record.buyer.assets||[])if(asset.asset_id)add(edgeInput('asset_of',asset.asset_id,record.envelope.identity.product_id,'provider:avatar-builder',asset.asset_id,record.operator_evidence.raw_schema));}
  for(const record of avatarItem?.items||[]){nodes.add(record.envelope.identity.product_id);for(const asset of record.buyer.assets||[])if(asset.asset_id)add(edgeInput(asset.derived_from_asset_id?'derived_from':'asset_of',asset.asset_id,asset.derived_from_asset_id||record.envelope.identity.product_id,'provider:avatar-builder-item',asset.asset_id,record.operator_evidence.raw_schema));}
  for(const edge of tarotSong?.projection_edges||[])add(edgeInput('projection_of',edge.from_product_id,edge.to_product_id,'provider:avatar-builder-tarot',edge.from_product_id,tarotSong.providers?.[0]?.fingerprint));
  for(const record of tarotSong?.tarot_cards||[])for(const avatar of record.buyer.avatar_links||[])if(avatar.avatar_id)add(edgeInput('linked_avatar',record.envelope.identity.product_id,`hapa-card:avatar-builder:${avatar.avatar_id}`,'provider:avatar-builder-tarot',record.envelope.identity.source_record_id,record.operator_evidence.raw_schema));
  for(const edge of sceneWorld?.edges||[])add(edgeInput(mappedSceneType(edge.edge_type),edge.from_node_id||edge.source_node_id||edge.source_id,edge.to_node_id||edge.target_node_id||edge.target_id,'provider:scene-world',edge.edge_id,edge.provenance?.source_contract,edge.resolution_state==='unresolved'?'unresolved_target':'resolved'));
  for(const edge of hellWeek?.relationships?.wiki_media||[])add(edgeInput(edge.relationship==='loop_asset'?'media_branch_of':'asset_of',`dev-media:${edge.media_id}`,`hapa-card:dev-proto:${edge.parent_card_id}`,'provider:dev-proto-wiki',edge.media_id,hellWeek.providers?.[0]?.fingerprint,edge.resolved?'resolved':'unresolved_target'));
  for(const edge of hellWeek?.relationships?.projection_parents||[])add(edgeInput(edge.relationship==='loop_asset'?'media_branch_of':edge.relationship==='image_asset'?'asset_of':'parent_of',`dev-projection:${edge.child_id}`,`dev-projection:${edge.parent_id}`,'provider:dev-proto-live-sqlite',edge.child_id,hellWeek.providers?.[1]?.fingerprint,edge.resolved?'resolved':'unresolved_target'));
  for(const edge of hellWeek?.relationships?.projection_extractions||[])if(edge.parent_id)add(edgeInput('derived_from',`dev-projection:${edge.child_id}`,`dev-projection:${edge.parent_id}`,'provider:dev-proto-live-sqlite',edge.child_id,hellWeek.providers?.[1]?.fingerprint,edge.resolved?'resolved':'unresolved_target'));
  for(const edge of hellWeek?.relationships?.source_sets||[])add(edgeInput('member_of',`dev-projection:${edge.card_id}`,`source-set:${edge.set_id}`,'provider:dev-proto-live-sqlite',edge.card_id,hellWeek.providers?.[1]?.fingerprint));
  for(const group of hellWeek?.relationships?.edition_candidates||[])recommendations.push({recommendation_id:group.edition_group_id,recommendation_type:'similarity_edition_candidate',product_ids:group.product_ids,evidence:{kind:'normalized_title_only'},confidence:0.4});
  for(const edge of identity?.result?.relationships||[])add(edgeInput(edge.edge_type,edge.from_product_id,edge.to_product_id,'provider:catalog-identity',edge.decision_id,'hapa.card-identity-resolution.v1','resolved',edge.confidence,edge.authority==='curator_override'?'curator_decision':'system_reconciliation'));
  return new CardRelationshipGraph({nodes:[...nodes],edges,recommendations});
}
