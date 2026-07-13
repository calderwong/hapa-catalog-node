#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { HAPA_OVERWATCH_KANBAN_ROOT } from '../src/path-defaults.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const boardRoot = resolve(process.env.HAPA_OVERWATCH_ROOT || HAPA_OVERWATCH_KANBAN_ROOT);
const projectId = 'hapa-app-hapa-catalog-node';
const roadmapPath = join(root, 'docs', 'audits', '2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json');
const roadmap = JSON.parse(readFileSync(roadmapPath, 'utf8'));
const core = await import(pathToFileURL(join(boardRoot, 'src', 'overwatch-core.mjs')).href);
const [state, events, smoke] = await Promise.all([
  core.getProjectState(projectId),
  core.readEvents(projectId),
  core.smoke(projectId)
]);

assert.equal(roadmap.range, 'HCAT-672..HCAT-697');
assert.equal(roadmap.tasks.length, 26);
assert.equal(smoke.ok, true, 'Overwatch project smoke must pass');
assert.equal(events.some(event => String(event.id).startsWith('parse_error_')), false, 'event log must parse');

const taskById = new Map(state.tasks.map(task => [task.id, task]));
const scopedIds = [];
for (let number = 561; number <= 697; number += 1) {
  if (number !== 600) scopedIds.push(`HCAT-${number}`);
}
assert.equal(scopedIds.length, 136);
for (const id of scopedIds) assert.ok(taskById.has(id), `missing scoped task ${id}`);
assert.equal(taskById.get('HCAT-672').column, 'done');
assert.ok(taskById.has('HCAT-697'));

const ancestors = new Set();
function visit(id) {
  for (const dependency of taskById.get(id)?.dependsOn || []) {
    if (ancestors.has(dependency)) continue;
    ancestors.add(dependency);
    visit(dependency);
  }
}
visit('HCAT-697');
const notUpstream = scopedIds.filter(id => id !== 'HCAT-697' && !ancestors.has(id));
assert.deepEqual(notUpstream, [], `all scoped tasks must feed HCAT-697: ${notUpstream.join(', ')}`);

const health = state.roadmap.dependencyHealth;
assert.deepEqual(health.unknown, []);
assert.deepEqual(health.cycles, []);
assert.deepEqual(health.readyViolations, []);
assert.deepEqual(health.milestoneInversions, []);

const counts = {};
for (const task of state.tasks) counts[task.column] = (counts[task.column] || 0) + 1;
const report = {
  ok: true,
  project_id: projectId,
  truth_class: 'verified_local_board_state',
  board_events: events.length,
  project_tasks: state.tasks.length,
  scoped_tasks: scopedIds.length,
  closure_task: 'HCAT-697',
  closure_ancestors: ancestors.size,
  counts,
  ready: state.tasks.filter(task => task.column === 'ready').map(task => task.id),
  dependency_health: {
    total_edges: health.totalEdges,
    unknown: 0,
    cycles: 0,
    ready_violations: 0,
    milestone_inversions: 0
  },
  future_cards_policy: 'outside_board_drain_v1_until_new_append_only_checkpoint',
  external_writes: 0,
  source_mutation: false,
  legacy_synthetic_drain_enabled: false
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
