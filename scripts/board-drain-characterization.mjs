#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const requiredScripts = [
  'test', 'self-test', 'web:e2e', 'desktop:smoke', 'pages:build', 'pages:smoke',
  'performance:smoke', 'migration:restore:smoke', 'cards:source-census',
  'storefront:acceptance', 'storefront:v2:acceptance', 'board-drain:smoke',
  'board-drain:characterize'
];
for (const name of requiredScripts) assert.ok(packageJson.scripts?.[name], `missing package script ${name}`);

const surfaces = {
  api_core: 'src/catalog-core.mjs',
  api_server: 'src/server.mjs',
  persistence: 'src/store.mjs',
  cli: 'bin/hapa-catalog.mjs',
  browser: 'web/app.js',
  browser_shell: 'web/index.html',
  browser_style: 'web/styles.css',
  electron: 'electron/main.cjs',
  static_builder: 'scripts/build-pages-demo.mjs',
  browser_smoke: 'scripts/web-e2e-smoke.mjs',
  electron_smoke: 'scripts/desktop-smoke.mjs',
  static_smoke: 'scripts/pages-smoke.mjs',
  storefront_contract_tests: 'test/storefront.test.mjs',
  card_adapter_tests: 'test/hapa-card-source-adapters.test.mjs',
  management_contract_tests: 'test/management-constellation-contracts.test.mjs',
  converged_architecture: 'docs/audits/2026-07-10-card-multiverse-analytic-constellation-architecture.md',
  converged_roadmap: 'docs/audits/2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json'
};

const fingerprints = {};
for (const [key, relativePath] of Object.entries(surfaces)) {
  const path = join(root, relativePath);
  const data = readFileSync(path);
  fingerprints[key] = { path: relativePath, bytes: statSync(path).size, sha256: createHash('sha256').update(data).digest('hex') };
}

const commands = [
  ['node', ['--test', 'test/storefront.test.mjs', 'test/hapa-card-source-adapters.test.mjs', 'test/management-constellation-contracts.test.mjs'], 'targeted_contract_tests'],
  ['node', ['scripts/migration-restore-smoke.mjs'], 'isolated_migration_restore']
];
const beforeStatus = gitStatus();
const checks = [];
for (const [command, args, name] of commands) {
  const started = Date.now();
  const run = spawnSync(command, args, { cwd: root, env: { ...process.env, NODE_NO_WARNINGS: '1' }, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const output = `${run.stdout || ''}${run.stderr || ''}`;
  checks.push({ name, command: [command, ...args].join(' '), ok: run.status === 0, exit_code: run.status, duration_ms: Date.now() - started, output_tail: redact(output).split(/\r?\n/).filter(Boolean).slice(-12) });
  assert.equal(run.status, 0, `${name} failed`);
}
const afterStatus = gitStatus();
assert.equal(afterStatus, beforeStatus, 'characterization commands must not mutate the shared worktree');

const report = {
  ok: true,
  truth_class: 'verified_local_characterization',
  production_credit: false,
  surfaces: fingerprints,
  checks,
  worktree_preserved: true,
  worktree_entries: beforeStatus.split(/\r?\n/).filter(Boolean).length,
  state_isolation: 'temporary SQLite/database/artifact/board paths only',
  reset_restore: 'deterministic fixture snapshot plus integrity-checked backup restore',
  external_writes: 0,
  source_mutation: false
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

function gitStatus() {
  const run = spawnSync('git', ['status', '--porcelain=v1', '-uall'], { cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  assert.equal(run.status, 0, 'git status must succeed');
  return run.stdout;
}

function redact(value) {
  return String(value || '')
    .replace(/\/Users\/[^\s"']+/g, '[local-path]')
    .replace(/\/var\/folders\/[^\s"']+/g, '[temp-path]')
    .replace(/(?:Bearer\s+)[A-Za-z0-9._~-]+/gi, 'Bearer [REDACTED]')
    .replace(/((?:token|password|api[_-]?key)["'=:\s]+)[^\s,"'}]+/gi, '$1[REDACTED]');
}
