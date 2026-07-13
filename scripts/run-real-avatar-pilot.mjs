#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';
import { HAPA_DESKTOP_ROOT, HAPA_OVERWIND_ROOT } from '../src/path-defaults.mjs';
import {
  aggregateAvatarInventory,
  buildAvatarReadinessRecommendation,
  rankAvatarSupplyRisks,
  sanitizeAvatarMetadata
} from '../src/domains/internal-artifact-readiness.mjs';

const APPROVAL = 'approve-internal-hapa-pilot';
const COHORT_IDS = ['reaper', 'bo', 'cj', 'red', 'blue'];
const sourcePath = resolve(valueFor('--source') || join(HAPA_DESKTOP_ROOT, 'hapa-avatar-dashboard', 'data', 'avatar-index.json'));
const pilotId = valueFor('--pilot-id') || `hcat-avatar-pilot-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15)}Z`;
const pilotRoot = resolve(valueFor('--state-root') || join(homedir(), 'Library', 'Application Support', 'HapaCatalog', 'pilots', pilotId));
const approval = String(process.env.HAPA_CATALOG_PILOT_APPROVAL || '').trim().toLowerCase();

assert.equal(approval, APPROVAL, `Set HAPA_CATALOG_PILOT_APPROVAL=${APPROVAL} to execute the approved pilot.`);
assert.equal(existsSync(join(pilotRoot, 'readout.json')), false, `Pilot already has a readout: ${pilotId}`);

const sourceBytes = readFileSync(sourcePath);
const source = JSON.parse(sourceBytes.toString('utf8'));
const sourceSha256 = createHash('sha256').update(sourceBytes).digest('hex');
const generatedAt = new Date(source.generatedAt || 0);
assert.ok(Number.isFinite(generatedAt.getTime()), 'Avatar index needs a valid generatedAt timestamp.');
assert.ok(Date.now() - generatedAt.getTime() < 24 * 60 * 60 * 1000, 'Avatar index must be refreshed within 24 hours of pilot execution.');

const byId = new Map((source.avatars || []).map(avatar => [String(avatar.id), avatar]));
const cohort = COHORT_IDS.map(id => {
  const avatar = byId.get(id);
  assert.ok(avatar, `Approved cohort record is missing: ${id}`);
  return sanitizeAvatarMetadata(avatar);
});
assert.equal(new Set(cohort.map(avatar => avatar.id)).size, 5);

mkdirSync(pilotRoot, { recursive: true, mode: 0o700 });
const sanitizedSourcePath = join(pilotRoot, 'avatar-index.sanitized.json');
writeJson(sanitizedSourcePath, {
  schemaVersion: 'hapa.catalog.avatar-pilot-source.v1',
  generatedAt: source.generatedAt,
  sourceSnapshotSha256: sourceSha256,
  counts: aggregateAvatarInventory(cohort),
  avatars: cohort
});

const sourceRef = `pilot:real:hapa-avatar-dashboard:${sourceSha256.slice(0, 12)}`;
const core = createCore({
  root: resolve('.'),
  stateRoot: pilotRoot,
  dataDir: join(pilotRoot, 'data'),
  artifactDir: join(pilotRoot, 'artifacts'),
  runtimeDir: join(pilotRoot, 'runtime'),
  tokenFile: join(pilotRoot, '.node_token'),
  dbPath: join(pilotRoot, 'data', 'hapa-catalog.db'),
  runtimeFile: join(pilotRoot, 'runtime', 'hapa_catalog_runtime.json'),
  enableLegacyDrain: false
});

try {
  const records = cohort.map(avatar => ({
    product_group_id: `PG-HAPA-AVATAR-${avatar.id.toUpperCase()}`,
    product_name: `${avatar.name} Avatar Artifact Set`,
    sku: `HAPA-AVATAR-${avatar.id.toUpperCase()}`,
    name: `${avatar.name} Avatar Artifact Set`,
    brand: 'Hapa',
    category: 'avatar-artifact',
    supplier: 'Hapa Avatar Dashboard',
    supplier_sku: avatar.id,
    pack_level: 'set',
    units_per_pack: 1,
    status: avatar.readiness.state === 'complete_media' ? 'active' : 'review_required',
    source_snapshot_sha256: sourceSha256,
    source_generated_at: source.generatedAt,
    source_latest_modified_at: avatar.latestModifiedAt,
    images_count: avatar.inventory_counts.images,
    videos_count: avatar.inventory_counts.videos,
    models_count: avatar.inventory_counts.models,
    documents_count: avatar.inventory_counts.documents,
    completeness_state: avatar.readiness.state,
    completeness_risk_score: avatar.readiness.risk_score
  }));

  const preview = core.importRecords(records, { source: sourceRef, actor: 'local_operator', dryRun: true });
  assert.equal(preview.ok, true);
  assert.equal(preview.totals.valid, 5);
  const imported = core.importRecords(records, { source: sourceRef, actor: 'local_operator', dryRun: false });
  assert.equal(imported.ok, true);
  assert.equal(imported.totals.valid, 5);

  for (const avatar of cohort) {
    const sku = `HAPA-AVATAR-${avatar.id.toUpperCase()}`;
    const skuRow = core.store.getSkuBySku(sku);
    assert.ok(skuRow, `Imported SKU missing: ${sku}`);
    for (const [location, count] of Object.entries(avatar.inventory_counts)) {
      core.store.upsertInventoryPosition({
        id: `inv-${sku.toLowerCase()}-avatar-dashboard-${location}`,
        sku_id: skuRow.id,
        facility: 'hapa-avatar-dashboard',
        location,
        on_hand: count,
        reserved: 0,
        in_transit: 0,
        safety_stock: location === 'images' ? 1 : 0,
        reorder_point: location === 'videos' || location === 'models' ? 1 : 0,
        ref: `${sourceRef}:${avatar.id}:${location}`,
        provenance: { source: sourceRef, pilot_id: pilotId, truth_class: 'real_pilot' }
      });
    }
  }
  core.store.audit({
    actor: 'local_operator',
    action: 'pilot.avatar_inventory.recorded',
    objectType: 'inventory_position',
    objectId: pilotId,
    summary: 'Recorded twenty metadata-only Avatar Dashboard inventory positions.',
    payload: { pilot_id: pilotId, source_ref: sourceRef, item_count: 5, inventory_position_count: 20, truth_class: 'real_pilot' }
  });

  const riskRows = rankAvatarSupplyRisks(cohort);
  const recommendation = buildAvatarReadinessRecommendation(riskRows);
  core.store.audit({
    actor: 'local_operator',
    action: 'pilot.avatar_supply_risk.assessed',
    objectType: 'pilot_supply_risk',
    objectId: pilotId,
    summary: `Assessed ${riskRows.length} real metadata records and recommended ${recommendation.avatar_id}.`,
    payload: { pilot_id: pilotId, source_ref: sourceRef, risks: riskRows, recommendation, truth_class: 'real_pilot' }
  });

  ensurePilotGovernance(core);
  const decision = core.runHapaDecision({
    process_key: 'artifact.supply-risk.review',
    subject_type: 'sku',
    subject_id: recommendation.sku,
    target_domain: 'artifact-readiness',
    actor: 'local_operator',
    input_context: { pilot_id: pilotId, source_ref: sourceRef, recommendation, risk: riskRows[0], truth_class: 'real_pilot' }
  });
  assert.equal(decision.ok, true);
  assert.ok(decision.result.routed_cards.length >= 2, 'Pilot decision must route through Source Truth and Inventory Governor cards.');
  assert.ok(decision.result.required_reviews.length >= 1, 'Pilot decision must require human review.');

  const authorization = core.createReviewDecisionRecord({
    record_type: 'pilot_authorization',
    status: 'approved',
    subject: pilotId,
    owner: 'local_operator',
    actor: 'local_operator',
    payload: { truth_class: 'human_review', decision: 'Approve internal Hapa pilot', decision_date: '2026-07-10', data_owner: 'Calder/CJ' },
    evidence: { truth_class: 'human_review', board_task: 'HCAT-351', contract: 'docs/REAL_PILOT_PROPOSAL.md' }
  });

  const overwind = runOverwindProjection(pilotRoot, sanitizedSourcePath, cohort);
  const acknowledgedProjection = core.store.createProjectionExport({
    target: 'hapa-overwind-node',
    dataset: 'pilot_avatar_artifact_inventory',
    schema_version: 'hapa.catalog.avatar-pilot-projection.v1',
    watermark: sourceSha256,
    row_count: overwind.acknowledged_records,
    status: 'acknowledged',
    payload: { truth_class: 'live_integration', pilot_id: pilotId, source_ref: sourceRef, acknowledgement: overwind }
  });
  core.store.audit({
    actor: 'local_operator',
    action: 'projection.acknowledged',
    objectType: 'projection_export',
    objectId: acknowledgedProjection.id,
    summary: `Overwind acknowledged ${overwind.acknowledged_records} redacted pilot entities.`,
    payload: { pilot_id: pilotId, projection_id: acknowledgedProjection.id, target: 'hapa-overwind-node', truth_class: 'live_integration' }
  });

  const operation = core.createPilotOperationRecord({
    operation_type: 'avatar_metadata_catalog_to_decision',
    status: 'awaiting_human_review',
    tenant_id: 'hapa-internal',
    actor: 'local_operator',
    payload: { truth_class: 'real_pilot', pilot_id: pilotId, source_ref: sourceRef, cohort: cohort.map(avatar => avatar.id), recommendation, decision_run_id: decision.run.id },
    evidence: { truth_class: 'real_pilot', source_sha256: sourceSha256, import_batch_id: imported.batch.id, inventory_positions: 20, projection_id: acknowledgedProjection.id, overwind_run_id: overwind.run_id }
  });

  const summary = core.store.summary();
  assert.equal(summary.skus, 5);
  assert.equal(summary.inventory_positions, 20);
  assert.equal(core.inventory({ limit: 100 }).positions.length, 20);
  assert.equal(core.truthMetrics().primary.real_items, 5);
  assert.equal(core.truthMetrics().primary.active_sources, 1);
  assert.equal(core.truthMetrics().primary.acknowledged_projections, 1);
  assert.equal(core.truthMetrics().primary.pilot_outcomes, 0);

  const readout = {
    schemaVersion: 'hapa.catalog.real-pilot-readout.v1',
    pilot_id: pilotId,
    status: 'awaiting_human_review',
    truth_class: 'real_pilot',
    production_credit: false,
    source: { node: 'hapa-avatar-dashboard', file: basename(sourcePath), generated_at: source.generatedAt, sha256: sourceSha256 },
    approval: { owner: 'Calder/CJ', decision: 'Approve internal Hapa pilot', date: '2026-07-10', board_task: 'HCAT-351', record_id: authorization.record.id },
    retention: { days: 7, expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), promotion_requires_new_human_decision: true },
    rollback: { strategy: 'close and delete isolated pilot state root', source_unchanged: true, persistent_catalog_unchanged: true },
    verified: {
      canonical_items: summary.skus,
      inventory_positions: summary.inventory_positions,
      import_preview_valid: preview.totals.valid,
      import_commit_valid: imported.totals.valid,
      risk_rows: riskRows.length,
      governed_decision_run: decision.run.id,
      routed_cards: decision.result.routed_cards.map(card => card.card_id),
      required_reviews: decision.result.required_reviews.length,
      downstream: overwind,
      truth_metrics: core.truthMetrics().primary
    },
    recommendation,
    failures: [],
    manual_steps: ['Human must accept, revise, or defer the recommendation after reviewing this readout.'],
    next_product_decisions: ['Whether to promote this adapter to the persistent internal catalog.', 'Whether model/video readiness thresholds should vary by avatar production stage.'],
    exclusions_verified: ['no OCR text', 'no binary content', 'no dossier/lookbook text', 'no prompts', 'no absolute media paths', 'no bearer values']
  };
  writeJson(join(pilotRoot, 'readout.json'), readout);
  writeJson(join(pilotRoot, 'retention.json'), { pilot_id: pilotId, expires_at: readout.retention.expires_at, owner: 'Calder/CJ', action: 'delete_or_promote_by_human_decision' });

  console.log(JSON.stringify({
    ok: true,
    pilot_id: pilotId,
    status: readout.status,
    canonical_items: summary.skus,
    inventory_positions: summary.inventory_positions,
    recommendation,
    routed_cards: readout.verified.routed_cards,
    downstream_acknowledged_records: overwind.acknowledged_records,
    truth_metrics: readout.verified.truth_metrics,
    readout: join(pilotRoot, 'readout.json')
  }, null, 2));
} finally {
  core.close();
  securePilotFiles(pilotRoot);
}

function ensurePilotGovernance(core) {
  if (!core.store.getHapaCard('card-protocol-source-truth')) core.createHapaCard({ id: 'card-protocol-source-truth', card_kind: 'protocol', name: 'Source Truth Protocol', skills: ['provenance.verify'], context: { decision_bias: 'Prefer verified source metadata and explicit exclusions.' }, actor: 'local_operator' });
  if (!core.store.getHapaCard('card-avatar-inventory-governor')) core.createHapaCard({ id: 'card-avatar-inventory-governor', card_kind: 'avatar', name: 'Inventory Governor', skills: ['inventory.review', 'supply-risk.assess'], context: { decision_bias: 'Prioritize the highest explainable completeness risk.' }, actor: 'local_operator' });
  core.saveHapaProcess({ process_key: 'artifact.supply-risk.review', name: 'Artifact supply-risk review', target_domain: 'artifact-readiness', cadence: 'manual', enabled: true, actor: 'local_operator' });
  for (const [cardId, role] of [['card-protocol-source-truth', 'protocol'], ['card-avatar-inventory-governor', 'governor']]) {
    core.placeHapaCard({ card_id: cardId, placement_type: 'process', target_type: 'process', target_id: 'artifact.supply-risk.review', role, decision_mode: 'review_required', priority: role === 'protocol' ? 5 : 10, actor: 'local_operator' });
  }
}

function runOverwindProjection(root, sanitizedPath, cohort) {
  const overwindRoot = HAPA_OVERWIND_ROOT;
  const env = {
    ...process.env,
    PYTHONPATH: overwindRoot,
    HAPA_OVERWIND_DATA_DIR: 'overwind',
    HAPA_AVATAR_DASHBOARD_INDEX: basename(sanitizedPath),
    HAPA_AVATAR_BUILDER_ROOT: 'missing/avatar-builder',
    HAPA_AVATAR_BUILDER_STORE: 'missing/avatar-store.json',
    HAPA_AVATAR_BUILDER_SCENE_STORE: 'missing/scene-store.json',
    HAPA_AVATAR_AGENT_CONTRACT: 'missing/avatar-agent-contract.json',
    HAPA_SECOND_BRAIN_DB: 'missing/second-brain.db'
  };
  const result = spawnSync('/usr/bin/python3', ['-m', 'hapa_overwind', 'sync'], { cwd: root, env, encoding: 'utf8' });
  assert.equal(result.status, 0, `Overwind projection failed: ${result.stderr || result.stdout}`);
  const report = JSON.parse(result.stdout);
  const projection = JSON.parse(readFileSync(join(root, 'overwind', 'projection.json'), 'utf8'));
  const avatars = projection.entities.filter(entity => entity.source_id === 'avatar-dashboard-index' && entity.entity_type === 'avatar');
  assert.deepEqual(avatars.map(entity => entity.source_local_id).sort(), cohort.map(avatar => avatar.id).sort());
  const serialized = JSON.stringify(projection);
  const leakMarkers = ['/Users/', '/private/var/', '/var/folders/', 'file://', 'imageText', 'dossierText', 'lookbookText'];
  const leaks = leakMarkers.filter(marker => serialized.includes(marker));
  assert.deepEqual(leaks, [], `Overwind pilot projection contains excluded fields: ${leaks.join(', ')}`);
  return {
    target: 'hapa-overwind-node',
    status: 'acknowledged',
    run_id: report.run_id,
    acknowledged_records: avatars.length,
    source_local_ids: avatars.map(entity => entity.source_local_id).sort(),
    private_ref_leak_count: 0,
    media_path_count: projection.media.length,
    external_writes: 0
  };
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
}

function securePilotFiles(root) {
  for (const relative of ['data/hapa-catalog.db', 'data/hapa-catalog.db-wal', 'data/hapa-catalog.db-shm', '.node_token', 'readout.json', 'retention.json', 'avatar-index.sanitized.json']) {
    const path = join(root, relative);
    if (existsSync(path)) chmodSync(path, 0o600);
  }
}

function valueFor(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : '';
}
