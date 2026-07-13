#!/usr/bin/env node
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/catalog-core.mjs';

const root = process.cwd();
const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-migration-restore-'));
const primaryData = join(temp, 'primary');
const primaryDb = join(primaryData, 'catalog.sqlite');
const backupDb = join(temp, 'backup.sqlite');
const restoredDb = join(temp, 'restored.sqlite');
const boardLogPath = join(temp, 'events.ndjson');
writeFileSync(boardLogPath, '');

let core = createCore({ root, dataDir: primaryData, dbPath: primaryDb, artifactDir: join(temp, 'artifacts'), boardLogPath, token: 'migration-restore-token' });
let before;
try {
  core.seedAgentNativeDemo({ actor: 'migration-restore-smoke' });
  const migration = core.applySchemaMigration({ version: 'agent-native-lovable-v1', name: 'Additive lovable agent workspace release migration', actor: 'migration-restore-smoke', evidence: ['hapa.lovable-agent-workspaces.v1', '62 unit/API tests', 'zero destructive statements'] }).migration;
  assert.equal(migration.status, 'applied');
  assert.equal(core.store.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  before = snapshot(core);
  core.store.db.exec(`VACUUM INTO '${backupDb.replaceAll("'", "''")}'`);
} finally {
  core.close();
}

copyFileSync(backupDb, restoredDb);
core = createCore({ root, dataDir: join(temp, 'restored'), dbPath: restoredDb, artifactDir: join(temp, 'restored-artifacts'), boardLogPath, token: 'migration-restore-token' });
try {
  assert.equal(core.store.db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  const after = snapshot(core);
  assert.deepEqual(after, before);
  assert.equal(core.schemaMigrations().migrations.some(row => row.version === 'agent-native-lovable-v1' && row.status === 'applied'), true);
  assert.equal(core.agentNativeGoldenPath().steps.length, 10);
  assert.equal(core.agentNativeGoldenPath().external_writes, 0);
  assert.equal(core.businessOutcomeStories().stories.length, 5);
  const digest = createHash('sha256').update(readFileSync(backupDb)).digest('hex');
  console.log(JSON.stringify({ ok: true, migration: 'agent-native-lovable-v1', integrity: 'ok', restored_counts_match: true, backup_sha256: digest, backup_bytes: readFileSync(backupDb).byteLength, snapshot: after, external_writes: 0 }, null, 2));
} finally {
  core.close();
}

function snapshot(instance) {
  return {
    shells: instance.listOperatorShells().shells.length,
    scopes: instance.businessScopes({ active: true, limit: 5000 }).scopes.length,
    action_runs: instance.actionRuns({ limit: 5000 }).runs.length,
    outcomes: instance.outcomes({ limit: 5000 }).outcomes.length,
    stories: instance.businessOutcomeStories().stories.length,
    onboarding_plans: instance.onboardingPlans().plans.length,
    sandbox_scenarios: instance.scenarioSandbox().scenarios.length,
    retirements: instance.agentRetirements().retirements.length
  };
}
