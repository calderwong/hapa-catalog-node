import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';

const cli = new URL('../bin/hapa-catalog.mjs', import.meta.url).pathname;
for (const flag of ['help', '--help', '-h']) {
  test(`CLI ${flag} exposes the canonical help surface`, () => {
    const result = JSON.parse(execFileSync(process.execPath, [cli, flag], { encoding: 'utf8' }));
    assert.equal(result.ok, true);
    assert.ok(result.commands.includes('health'));
    assert.ok(result.commands.includes('capabilities'));
    assert.ok(result.commands.some((command) => command.startsWith('analytics context')));
  });
}
