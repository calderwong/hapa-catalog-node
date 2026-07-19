import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildStargateConvergencePortal } from '../src/domains/stargate-convergence-portal.mjs';
import { startServer } from '../src/server.mjs';

const globalId = `hapa-card:v1:${Buffer.from('hapa-avatar-builder').toString('base64url')}:${Buffer.from('tarot-stargate-context:demo').toString('base64url')}`;

function fixture() {
  const context = {
    schemaVersion: 'hapa.stargate-context-card.v1', revisionId: 'r2', truthStatus: 'origin_staged', contextDigest: 'a'.repeat(64), connectionPolicy: 'requires-fresh-gate-pass',
    origin: { nodeId: 'hapa-avatar-builder', actorId: 'calder', sourceSceneCardId: 'scene:return-demo' },
    scene: { snapshotId: 'scene-snapshot:demo', snapshotDigest: 'b'.repeat(64), formationId: 'formation:demo', formationRevision: 3, omittedLocalReferences: 1 },
    formation: { purposeCode: 'build-week-convergence', members: [
      { position: 0, cardId: 'card:red', role: 'creator', cardRevisionId: 'r4', cardRecordDigest: '1'.repeat(64) },
      { position: 1, cardId: 'card:blue', role: 'protocol', cardRevisionId: 'r2', cardRecordDigest: '2'.repeat(64) },
      { position: 2, cardId: 'card:green', role: 'wisdom', cardRevisionId: 'r7', cardRecordDigest: '3'.repeat(64) }
    ] },
    gate: { purposeCode: 'build-week-convergence', semanticFormationDigest: 'c'.repeat(64), gateCommitment: 'd'.repeat(64), invitationCommitment: 'e'.repeat(64), privacyScope: 'invite_only', addressRedacted: 'hapa-gate:v1:withheld' },
    lineage: { parentCardIds: ['card:red','card:blue','card:green'], relationship: 'ordered-formation-context' }
  };
  const authoritative = { id: 'tarot-stargate-context:demo', title: 'Build Week Return Gate', status: 'origin_staged', imageUri: 'data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E', stargateContext: context };
  return { card_id: globalId, card_type: 'stargate_context', title: authoritative.title, status: 'active', revision: 2, event_id: 'evt-stargate-2', event_digest: 'sha256:event', ledger_position: 42, envelope: { content: { authoritative } } };
}

test('Convergence Portal presents ordered Card custody and refuses commerce or connection inference', () => {
  const document=fixture(),projection={...document,state:'catalog_indexed',truth_state:'overwind-acknowledged',indexed_revision:2,subscriber_cursor:42,freshness:{status:'overwind-acknowledged',synced_at:'2026-07-18T12:00:00.000Z'}};
  const portal=buildStargateConvergencePortal({document,projection,history:{items:[{revision:1},{revision:2}]},lineage:{items:[{type:'parent'}]},comments:{items:[{id:'comment:1'}]},observedAt:'2026-07-18T12:01:00.000Z'});
  assert.equal(portal.contract_id,'hapa.catalog.stargate-convergence-portal.v1');
  assert.deepEqual(portal.dossier.formation.members.map(row=>row.card_id),['card:red','card:blue','card:green']);
  assert.equal(portal.steps.length,8);
  assert.equal(portal.actions.find(row=>row.id==='preview_context').effect,'restore_disconnected');
  assert.equal(portal.actions.find(row=>row.id==='open_avatar_builder').enabled,true);
  assert.equal(portal.actions.find(row=>row.id==='request_gate_pass').enabled,true);
  assert.equal(portal.actions.find(row=>row.id==='join_gate').enabled,false);
  assert.equal(portal.actions.find(row=>row.id==='compare_revisions').enabled,true);
  assert.deepEqual(portal.availability,{discoverable:true,deckable:true,owned:false,joinable:false,entitled:false,commerce_eligible:false,source_only:true,sellable:false});
  assert.equal(portal.result_card.canonical,false);
  assert.equal(portal.effects.external_writes,0);
  assert.equal(portal.source_resolver.identity.globalCardId,globalId);
  assert.equal(portal.source_resolver.identity.pinnedRevision,2);
  assert.equal(portal.source_resolver.includesPass,false);
  assert.equal(JSON.stringify(portal).includes('rendezvousTopic'),false);
});

test('Convergence Portal fails closed on embedded Gate authority or local paths', () => {
  const unsafe=fixture();unsafe.envelope.content.authoritative.stargateContext.gate.gatePass='secret';
  assert.throws(()=>buildStargateConvergencePortal({document:unsafe,projection:{state:'catalog_indexed'}}),/unsafe field/);
  const local=fixture();local.envelope.content.authoritative.imageUri='/Users/example/private.png';
  assert.throws(()=>buildStargateConvergencePortal({document:local,projection:{state:'catalog_indexed'}}),/unsafe value/);
});

test('Convergence Portal API serves local projection with unavailable live providers explicit', async () => {
  const root=new URL('..',import.meta.url).pathname,temp=mkdtempSync(join(tmpdir(),'hapa-convergence-api-')),token='convergence-test-token';
  const handle=await startServer({root,dataDir:join(temp,'data'),artifactDir:join(temp,'artifacts'),dbPath:join(temp,'data','catalog.db'),token,port:0,overwind:{baseUrl:'http://127.0.0.1:1',token:'fixture-token'}});
  try{
    handle.core.overwindCards.rememberDocuments([fixture()],42);
    const response=await fetch(`${handle.url}/v1/overwind/cards/${encodeURIComponent(globalId)}/convergence-portal?expected_revision=2`,{headers:{Authorization:`Bearer ${token}`}});
    const portal=await response.json();
    assert.equal(response.status,200,JSON.stringify(portal));
    assert.equal(portal.identity.id,globalId);
    assert.deepEqual(portal.provider_states,{history:'unavailable',lineage:'unavailable',comments:'unavailable'});
    assert.equal(portal.dossier.freshness.subscriber_cursor,42);
    assert.equal(portal.effects.p2p_joined,false);
  }finally{handle.server.closeAllConnections?.();handle.server.close();handle.core.close();}
});
