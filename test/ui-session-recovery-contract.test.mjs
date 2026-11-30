import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createCore } from '../src/catalog-core.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));

test('UI session recovery is a closed manifest-declared capability contract', () => {
  const schema = readJson('docs/contracts/hapa.catalog-ui-session-recovery.v1.schema.json');
  const example = readJson('docs/contracts/examples/hapa.catalog-ui-session-recovery.v1.example.json');
  const node = readJson('hapa-node.json');
  const manifest = readJson('manifest.json');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.catalog-ui-session-recovery.v1.schema.json');
  assert.equal(schema.additionalProperties, false);
  assert.equal(node.ui_session_recovery_contract, example.contract);
  assert.equal(manifest.ui_session_recovery_contract, example.contract);
  for (const key of schema.required) assert.ok(Object.hasOwn(example, key), key);
  for (const [key, rule] of Object.entries(schema.properties)) {
    if (Object.hasOwn(rule, 'const')) assert.deepEqual(example[key], rule.const, key);
  }

  const temp = mkdtempSync(join(tmpdir(), 'hcat-ui-session-contract-'));
  const core = createCore({ root: process.cwd(), dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), token: 'session-contract' });
  try {
    const capabilities = core.capabilities();
    assert.deepEqual(capabilities.session_recovery, example);
    assert.ok(capabilities.supported_operations.includes('ui_session.recover'));
  } finally {
    core.close();
  }
});

test('renderer keeps one protected fetch seam and explicit sign-out latch', () => {
  const source = readFileSync('web/app.js', 'utf8');
  assert.match(source, /async function authenticatedFetch\(/);
  assert.match(source, /bootstrap_singleflight|sessionBootstrapPromise/);
  assert.match(source, /EXPLICIT_SIGN_OUT_STORAGE_KEY/);
  assert.match(source, /typedAuthRejection/);
  assert.match(source, /const replay = await fetch\(path, options\)/);
  assert.doesNotMatch(source, /data\.groups\.filter/);
});
