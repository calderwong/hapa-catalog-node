import { createHash } from 'node:crypto';

export const STARGATE_CONVERGENCE_PORTAL_CONTRACT = 'hapa.catalog.stargate-convergence-portal.v1';
export const STARGATE_CONVERGENCE_RESULT_CARD_CONTRACT = 'hapa.catalog-convergence-portal-result.v1';

const text = value => String(value ?? '').trim();
const list = value => Array.isArray(value) ? value : [];
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const short = value => text(value).replace(/^sha256:/, '').slice(0, 16) || 'unavailable';
const FULL_GATE_ADDRESS = /hapa-gate:v[1-9][0-9]*:[a-z2-7]{52}/i;
const LOCAL_PATH = /^(?:file:\/\/|\/Users\/|\/var\/folders\/|[A-Za-z]:\\)/;
const FORBIDDEN_KEY = /(?:cohort.?secret|rendezvous.?topic|raw.?invite|invitation.?token|gate.?pass|private.?key|bearer|credential|profile.?path)/i;

function authoritative(document = {}) {
  return document.envelope?.content?.authoritative || document.content?.authoritative || document.authoritative || {};
}

function contextFrom(document = {}) {
  const source = authoritative(document);
  return source.stargateContext || source.enrichment?.media?.stargateContext || null;
}

function assertSafe(value, trail = '$') {
  if (Array.isArray(value)) return value.forEach((entry, index) => assertSafe(entry, `${trail}[${index}]`));
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(key) && child !== null && child !== '' && child !== false) throw new TypeError(`Stargate portal unsafe field: ${trail}.${key}`);
      assertSafe(child, `${trail}.${key}`);
    }
    return;
  }
  if (typeof value === 'string' && (FULL_GATE_ADDRESS.test(value) || LOCAL_PATH.test(value))) throw new TypeError(`Stargate portal unsafe value: ${trail}`);
}

function observedRows(value = {}) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return list(value.items || value.events || value.comments || value.relationships || value.history);
}

function evidenceState(value, fallback = 'unavailable') {
  return value === null || value === undefined || value === '' ? fallback : 'observed';
}

export function buildStargateConvergencePortal({ document = {}, projection = {}, history = null, lineage = null, comments = null, observedAt = null } = {}) {
  const card = authoritative(document);
  const context = contextFrom(document);
  if (!context || context.schemaVersion !== 'hapa.stargate-context-card.v1') throw new TypeError('A projected hapa.stargate-context-card.v1 document is required');
  if (context.connectionPolicy !== 'requires-fresh-gate-pass') throw new TypeError('Stargate portal requires the fresh Gate Pass connection policy');
  if (!list(context.formation?.members).length) throw new TypeError('Stargate portal requires an ordered Formation');
  assertSafe(card);

  const members = list(context.formation.members).map((member, index) => ({
    position: Number(member.position ?? index),
    card_id: text(member.cardId),
    card_revision_id: text(member.cardRevisionId) || null,
    role: text(member.role) || 'member',
    record_fingerprint: short(member.cardRecordDigest)
  })).sort((a, b) => a.position - b.position);
  const historyRows = observedRows(history);
  const commentRows = observedRows(comments);
  const lineageRows = observedRows(lineage);
  const cardId = text(document.card_id || projection.card_id);
  const revision = Number(document.revision || projection.indexed_revision || text(context.revisionId).replace(/^r/, '') || 0);
  const title = text(card.title || document.title) || 'Stargate Context Card';
  const image = text(card.imageUri || card.posterUri || card.highResImageUri);
  const sourceScene = {
    card_id: text(context.origin?.sourceSceneCardId) || null,
    snapshot_id: text(context.scene?.snapshotId) || null,
    snapshot_fingerprint: short(context.scene?.snapshotDigest),
    formation_id: text(context.scene?.formationId) || null,
    formation_revision: Number(context.scene?.formationRevision || 0) || null,
    omitted_local_references: Number(context.scene?.omittedLocalReferences || 0)
  };
  const commitments = {
    context: short(context.contextDigest),
    scene: short(context.scene?.snapshotDigest),
    formation: short(context.gate?.semanticFormationDigest),
    gate: short(context.gate?.gateCommitment),
    invitation: context.gate?.invitationCommitment ? short(context.gate.invitationCommitment) : null
  };
  const truthState = text(projection.state || projection.truth_state) || 'local-stale';
  const sourceHeadRevision = Number(projection.source_head_revision || revision || 0);
  const newerRevisionAvailable = Boolean(projection.newer_revision_available || sourceHeadRevision > revision);
  const freshness = {
    state: text(projection.freshness?.status || projection.truth_state) || 'not_observed',
    observed_at: observedAt || projection.freshness?.synced_at || null,
    subscriber_cursor: Number(projection.subscriber_cursor || 0),
    ledger_position: Number(projection.ledger_position || document.ledger_position || 0),
    event_id: text(projection.event_id || document.event_id) || null,
    event_digest: text(projection.event_digest || document.event_digest) || null
  };
  const dossier = {
    identity: { card_id: cardId, local_id: text(document.origin_local_id || card.id), title, card_type: 'stargate_context', revision, truth_state: truthState, status: text(document.status || card.status) || 'active' },
    media: { primary_image: image || null, availability: image ? 'source_observed' : 'source_art_unavailable' },
    formation: { count: members.length, purpose_code: text(context.formation?.purposeCode || context.gate?.purposeCode) || 'unspecified', members },
    source_scene: sourceScene,
    privacy: { scope: text(context.gate?.privacyScope) || 'invite_only', address: text(context.gate?.addressRedacted) || 'withheld', connection_policy: context.connectionPolicy, auto_connect: false, durable_join_authority: false },
    commitments,
    lineage: { parent_card_ids: list(context.lineage?.parentCardIds).map(text), relationship: text(context.lineage?.relationship) || 'ordered-formation-context', observed_records: lineageRows.length, state: lineage === null ? 'unavailable' : 'observed' },
    history: { observed_revisions: historyRows.length, pinned_revision: revision, source_head_revision: sourceHeadRevision, newer_revision_available: newerRevisionAvailable, state: history === null ? 'unavailable' : 'observed' },
    comments: { observed_comments: commentRows.length, state: comments === null ? 'unavailable' : 'observed' },
    freshness
  };
  const steps = [
    { label: 'Return Card identity', value: title, evidence: `${cardId} · revision ${revision}`, state: evidenceState(cardId) },
    { label: 'Source scene sealed', value: sourceScene.snapshot_id || 'Snapshot identity unavailable', evidence: `scene ${sourceScene.snapshot_fingerprint} · ${sourceScene.omitted_local_references} local references omitted`, state: evidenceState(sourceScene.snapshot_id) },
    { label: 'Ordered Formation', value: `${members.length} Cards dial this namespace`, evidence: members.map(member => `${member.position + 1}:${member.role}`).join(' · '), state: 'observed' },
    { label: 'Purpose and privacy', value: `${dossier.formation.purpose_code} · ${dossier.privacy.scope}`, evidence: `${dossier.privacy.connection_policy} · auto-connect false`, state: 'observed' },
    { label: 'Commitments verified', value: `Formation ${commitments.formation}`, evidence: `context ${commitments.context} · scene ${commitments.scene} · gate ${commitments.gate}`, state: 'observed' },
    { label: 'Append-only activity', value: `${historyRows.length} history · ${commentRows.length} comments · ${lineageRows.length} lineage`, evidence: 'Observed records only; unavailable providers stay explicit', state: history === null && comments === null && lineage === null ? 'partial' : 'observed' },
    { label: 'Catalog custody', value: truthState.replaceAll('_', ' '), evidence: `cursor ${freshness.subscriber_cursor || 'unavailable'} · ledger ${freshness.ledger_position || 'unavailable'}`, state: truthState },
    { label: 'Convergence boundary', value: 'Preview restores context; it never joins', evidence: 'A fresh verified Gate Pass plus local consent is required for connection', state: 'policy_verified' }
  ].map((step, index) => ({ step_id: `stargate-convergence:step:${index + 1}`, ordinal: index + 1, duration_ms: 620, ...step }));
  const actions = [
    { id: 'preview_context', label: 'Preview sealed context', enabled: true, authority: 'read_only', effect: 'restore_disconnected' },
    { id: 'add_to_deck', label: 'Add to Deck', enabled: true, authority: 'buyer_local', effect: 'new_local_deck_revision' },
    { id: 'add_to_shared_hand', label: 'Add to Shared Hand', enabled: true, authority: 'buyer_local', effect: 'local_composition_only' },
    { id: 'inspect_lineage', label: 'Open Live Lineage', enabled: true, authority: 'read_only', effect: 'none' },
    { id: 'compare_revisions', label: 'Compare revisions', enabled: historyRows.length > 1, authority: 'read_only', effect: 'none', reason: historyRows.length > 1 ? null : 'A second observed revision is required.' },
    { id: 'view_source_head', label: newerRevisionAvailable ? `View newer revision ${sourceHeadRevision}` : 'No newer revision', enabled: newerRevisionAvailable, authority: 'explicit_revision_choice', effect: 'reload_exact_revision', target_revision: newerRevisionAvailable ? sourceHeadRevision : null, reason: newerRevisionAvailable ? 'The pinned revision stays unchanged until this explicit choice.' : 'The pinned revision is the observed source head.' },
    { id: 'open_avatar_builder', label: 'Open in Avatar Builder', enabled: true, authority: 'source_exact_revision_resolver', effect: 'restore_disconnected', handoff_intent: 'restore_disconnected' },
    { id: 'request_gate_pass', label: 'Request Gate Pass', enabled: true, authority: 'explicit_local_consent', effect: 'open_source_pass_request', handoff_intent: 'request_pass', reason: 'Opens the source node at the pinned Card revision; it does not transport or mint a Pass.' },
    { id: 'join_gate', label: 'Join Stargate', enabled: false, authority: 'fresh_verified_pass_and_local_consent', effect: 'p2p_connect', reason: 'No fresh verified Gate Pass is present.' }
  ];
  const resultCardBody = {
    schemaVersion: STARGATE_CONVERGENCE_RESULT_CARD_CONTRACT,
    sourceCardId: cardId,
    sourceRevision: revision,
    projectionState: truthState,
    formationFingerprint: commitments.formation,
    sourceSceneFingerprint: sourceScene.snapshot_fingerprint,
    renderedSteps: steps.length,
    observedActivity: { history: historyRows.length, comments: commentRows.length, lineage: lineageRows.length },
    effects: { source_mutated: false, offer_created: false, entitlement_created: false, p2p_joined: false, external_writes: 0 }
  };
  const resultCard = { ...resultCardBody, id: `catalog-convergence-result:${sha(resultCardBody).slice(0, 24)}`, digest: sha(resultCardBody), title: `${title} · Convergence Portal Result`, card_type: 'catalog_convergence_portal_result', source_only: true, canonical: false };
  const output = {
    ok: true,
    contract_id: STARGATE_CONVERGENCE_PORTAL_CONTRACT,
    reveal_id: 'stargate-convergence',
    title: 'Stargate Convergence Portal',
    source: { label: 'Hapa Avatar Builder / Overwind', contract: context.schemaVersion, role: 'authority', mutation_mode: 'read_only' },
    identity: { id: cardId, title, kind: 'stargate_context', truth: truthState, revision },
    dossier,
    pin: { requested_revision: revision, exact_projection_available: projection.exact_revision_available !== false, source_head_revision: sourceHeadRevision, newer_revision_available: newerRevisionAvailable, automatic_upgrade: false },
    source_resolver: {
      schemaVersion: 'hapa.stargate-source-resolver-handoff.v1',
      sourceNode: 'hapa-avatar-builder',
      route: { view: 'tarot', cardParam: 'stargate_card', revisionParam: 'stargate_revision', sourceParam: 'stargate_source', intentParam: 'stargate_intent' },
      identity: { globalCardId: cardId, pinnedRevision: revision },
      allowedIntents: ['restore_disconnected','request_pass'],
      defaultIntent: 'restore_disconnected',
      includesJoinAuthority: false,
      includesPass: false,
      includesLocalPath: false
    },
    steps,
    actions,
    result_card: resultCard,
    availability: { discoverable: true, deckable: true, owned: false, joinable: false, entitled: false, commerce_eligible: false, source_only: true, sellable: false },
    motion: { bounded: true, step_duration_ms: 620, infinite_loops: 0, reduced_motion: 'immediate_final_state', reduced_data: 'static_identity_and_evidence' },
    effects: { source_mutated: false, commerce_created: false, offer_created: false, entitlement_created: false, p2p_joined: false, external_writes: 0 }
  };
  assertSafe(output);
  return output;
}
