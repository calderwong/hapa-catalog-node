#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const commands = [
  ['npm', ['test'], 'unit_and_api'],
  ['npm', ['run', 'self-test'], 'repeat_self_test'],
  ['npm', ['run', 'golden:verify'], 'golden_path'],
  ['npm', ['run', 'web:e2e'], 'rendered_chrome'],
  ['npm', ['run', 'desktop:smoke'], 'electron_browser_window'],
  ['npm', ['run', 'pages:build'], 'static_demo_build'],
  ['npm', ['run', 'pages:smoke'], 'static_demo_smoke'],
  ['npm', ['run', 'screenshots:lovable'], 'design_screenshots'],
  ['npm', ['run', 'performance:smoke'], 'performance'],
  ['npm', ['run', 'migration:restore:smoke'], 'migration_and_restore'],
  ['npm', ['audit', '--omit=dev', '--audit-level=high'], 'dependency_security']
];

const results = [];
for (const [command, args, check] of commands) {
  const started = Date.now();
  const run = spawnSync(command, args, { cwd: root, env: { ...process.env, NODE_NO_WARNINGS: '1' }, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const output = redact(`${run.stdout || ''}${run.stderr || ''}`);
  results.push({ check, command: [command, ...args].join(' '), ok: run.status === 0, exit_code: run.status, duration_ms: Date.now() - started, output_tail: output.split(/\r?\n/).filter(Boolean).slice(-24) });
  if (run.status !== 0) break;
}

const packet = {
  ok: results.length === commands.length && results.every(result => result.ok),
  release: '.hapaCatalog agent-native lovable v0.1.0',
  generated_at: new Date().toISOString(),
  truth_status: 'verified_implementation_and_fixture_proof',
  production_credit: false,
  external_writes: 0,
  human_gate_project_blockers: 0,
  checks: results,
  acceptance: {
    complete_local_signal_to_learning_loop: results.find(result => result.check === 'golden_path')?.ok === true,
    core_api_cli_web_desktop_static: ['unit_and_api', 'golden_path', 'rendered_chrome', 'electron_browser_window', 'static_demo_smoke'].every(check => results.find(result => result.check === check)?.ok === true),
    performance_smoke: results.find(result => result.check === 'performance')?.ok === true,
    migration_restore: results.find(result => result.check === 'migration_and_restore')?.ok === true,
    dependency_security: results.find(result => result.check === 'dependency_security')?.ok === true
  },
  maturity_limit: 'Reference adapters, fixture outcomes, and the Northstar company prove product behavior only. Production evidence requires an approved real pilot and acknowledged live integrations.'
};

mkdirSync(join(root, 'docs'), { recursive: true });
writeFileSync(join(root, 'docs', 'release-acceptance.json'), `${JSON.stringify(packet, null, 2)}\n`);
console.log(JSON.stringify(packet, null, 2));
if (!packet.ok) process.exitCode = 1;

function redact(value) {
  return String(value || '')
    .replace(/\/Users\/[^\s"']+/g, '[local-path]')
    .replace(/\/var\/folders\/[^\s"']+/g, '[temp-path]')
    .replace(/(?:Bearer\s+)[A-Za-z0-9._~-]+/gi, 'Bearer [REDACTED]')
    .replace(/((?:token|password|api[_-]?key)["'=:\s]+)[^\s,"'}]+/gi, '$1[REDACTED]');
}
