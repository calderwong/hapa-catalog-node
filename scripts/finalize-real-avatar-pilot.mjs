#!/usr/bin/env node
import assert from 'node:assert/strict';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';

const pilotId = valueFor('--pilot-id');
const decision = String(valueFor('--decision')).trim().toLowerCase();
const note = String(valueFor('--note')).trim();
assert.ok(pilotId, '--pilot-id is required.');
assert.ok(['accept', 'revise', 'defer'].includes(decision), '--decision must be accept, revise, or defer.');
assert.ok(note, '--note is required so the human outcome is auditable.');

const pilotRoot = resolve(valueFor('--state-root') || join(homedir(), 'Library', 'Application Support', 'HapaCatalog', 'pilots', pilotId));
const readoutPath = join(pilotRoot, 'readout.json');
assert.ok(existsSync(readoutPath), `Pilot readout not found: ${pilotId}`);
const readout = JSON.parse(readFileSync(readoutPath, 'utf8'));
assert.equal(readout.pilot_id, pilotId);
assert.equal(readout.status, 'awaiting_human_review', 'Pilot already has a final human outcome.');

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
  const status = { accept: 'accepted', revise: 'revision_requested', defer: 'deferred' }[decision];
  const review = core.createReviewDecisionRecord({
    record_type: 'pilot_outcome',
    status,
    subject: pilotId,
    owner: 'Calder/CJ',
    actor: 'local_operator',
    payload: { truth_class: 'human_review', decision, note, recommendation: readout.recommendation },
    evidence: { truth_class: 'human_review', board_task: 'HCAT-352', readout_schema: readout.schemaVersion }
  });

  let completedOperation = null;
  if (decision === 'accept') {
    completedOperation = core.createPilotOperationRecord({
      operation_type: 'avatar_metadata_catalog_to_decision',
      status: 'completed',
      tenant_id: 'hapa-internal',
      actor: 'local_operator',
      payload: { truth_class: 'real_pilot', pilot_id: pilotId, outcome: 'accepted', recommendation: readout.recommendation },
      evidence: { truth_class: 'human_review', review_record_id: review.record.id, downstream: readout.verified.downstream }
    }).operation;
  }

  const truthMetrics = core.truthMetrics().primary;
  const finalized = {
    ...readout,
    status,
    production_credit: decision === 'accept',
    human_outcome: {
      decision,
      note,
      owner: 'Calder/CJ',
      truth_class: 'human_review',
      review_record_id: review.record.id,
      completed_operation_id: completedOperation?.id || null,
      recorded_at: new Date().toISOString()
    },
    verified: { ...readout.verified, truth_metrics: truthMetrics },
    manual_steps: decision === 'accept' ? [] : ['Resolve the recorded human revision or deferral before promotion.']
  };
  writeFileSync(readoutPath, `${JSON.stringify(finalized, null, 2)}\n`, { mode: 0o600 });

  console.log(JSON.stringify({
    ok: true,
    pilot_id: pilotId,
    status,
    recommendation: readout.recommendation,
    truth_metrics: truthMetrics,
    review_record_id: review.record.id
  }, null, 2));
} finally {
  core.close();
  for (const relative of ['data/hapa-catalog.db', 'data/hapa-catalog.db-wal', 'data/hapa-catalog.db-shm', '.node_token', 'readout.json']) {
    const path = join(pilotRoot, relative);
    if (existsSync(path)) chmodSync(path, 0o600);
  }
}

function valueFor(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : '';
}
