import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const hash = value => createHash('sha256').update(value).digest('hex');

test('vendored NeonBlade modules match their recorded immutable hashes', () => {
  const manifest = JSON.parse(readFileSync('web/design-system/vendor-manifest.json', 'utf8'));
  assert.equal(manifest.contract, 'hapa.neonblade-vendor.v1');
  assert.equal(manifest.canonical_standard_version, '1.3');
  assert.deepEqual(manifest.modules.map(module => module.name), ['tokens', 'transitions', 'cards', 'controls', 'panels']);
  for (const module of manifest.modules) {
    const source = readFileSync(module.vendor_path);
    assert.equal(hash(source), module.vendor_sha256, `${module.name} vendor hash drifted`);
  }
});

test('NeonBlade tokens and semantic component grammar remain present', () => {
  const tokens = readFileSync('web/design-system/hapa-neon.css', 'utf8');
  const transitions = readFileSync('web/design-system/hapa-transitions.css', 'utf8');
  const cards = readFileSync('web/design-system/hapa-card.css', 'utf8');
  const controls = readFileSync('web/design-system/hapa-controls.css', 'utf8');
  const panels = readFileSync('web/design-system/hapa-panels.css', 'utf8');
  for (const required of ['--hapa-bg-deep: #02040a', '--hapa-neon-cyan: #00f3ff', '--hapa-neon-magenta: #ff00ff', '--hapa-neon-green: #39ff14', '--hapa-neon-gold: #f6c96d', '--hapa-neon-violet: #9d74ff']) assert.match(tokens, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const state of ['hapa-materialize', 'hapa-derez', 'hapa-ping', 'hapa-slot-receive']) assert.match(transitions, new RegExp(state));
  for (const grammar of ['.hapa-card', 'data-card-type', 'data-granularity', 'data-state', 'data-priority']) assert.match(cards, new RegExp(grammar.replace('.', '\\.')));
  for (const grammar of ['.hapa-btn', '.hapa-input', '.hapa-select', '.hapa-segmented', '.hapa-badge']) assert.match(controls, new RegExp(grammar.replace('.', '\\.')));
  for (const grammar of ['.hapa-panel', '.hapa-readout', '.hapa-tabs', '.hapa-table', '.hapa-progress']) assert.match(panels, new RegExp(grammar.replace('.', '\\.')));
});
