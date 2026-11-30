#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

assert.equal(git('rev-parse', '--show-toplevel'), root, 'not running at the repository root');
assert.match(git('remote', 'get-url', 'origin'), /github\.com[/:]calderwong\/hapa-catalog-node(?:\.git)?$/);

for (const path of ['LICENSE', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'CHANGELOG.md', '.editorconfig', '.gitattributes', '.github/workflows/ci.yml']) {
  assert.ok(existsSync(resolve(root, path)), `missing repository metadata: ${path}`);
}

const packageRaw = read('package.json');
const packageJson = JSON.parse(packageRaw);
assert.equal(packageJson.license, 'MIT');
assert.equal(packageJson.repository?.url, 'git+https://github.com/calderwong/hapa-catalog-node.git');
assert.equal(packageJson.homepage, 'https://calderwong.github.io/hapa-catalog-node/');
assert.ok(packageJson.scripts?.['docs:check']);
assert.ok(packageJson.scripts?.['repo:check']);

const scriptsBody = packageRaw.match(/"scripts"\s*:\s*\{([\s\S]*?)\n\s*\},\n\s*"engines"/)?.[1] || '';
const scriptNames = [...scriptsBody.matchAll(/^\s*"([^"]+)"\s*:/gm)].map(match => match[1]);
const duplicateScripts = [...new Set(scriptNames.filter((name, index) => scriptNames.indexOf(name) !== index))];
assert.deepEqual(duplicateScripts, [], `duplicate package scripts: ${duplicateScripts.join(', ')}`);

const candidates = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root })
  .toString('utf8').split('\0').filter(Boolean).sort();
const forbiddenRuntime = candidates.filter(path =>
  /(^|\/)(?:\.node_token|\.env(?:\.|$)|node_modules|data\/generated|docs\/audits\/assets)(?:\/|$)/.test(path)
  || /\.(?:db|db-wal|db-shm|sqlite|sqlite3|log)$/i.test(path)
);
assert.deepEqual(forbiddenRuntime, [], `runtime/generated files visible to Git: ${forbiddenRuntime.join(', ')}`);

for (const ignoredPath of ['data/generated', 'docs/audits/assets', 'docs/audits/assets/2026-07-11/analytics-card-cartridge/.data/hapa-catalog.db']) {
  if (!existsSync(resolve(root, ignoredPath))) continue;
  const ignored = execFileSync('git', ['check-ignore', '-q', ignoredPath], { cwd: root, stdio: 'ignore' });
  void ignored;
}

const publicText = candidates.filter(path => path.startsWith('docs/') && /\.(?:md|json|html|js|css)$/i.test(path));
const publicationAllowlist = new Set(['docs/contracts/examples/hapa.buyer-safe-lore-claims.v1.example.json']);
const localPathLeaks = [];
for (const path of publicText) {
  if (publicationAllowlist.has(path)) continue;
  const content = read(path);
  if (/\/Users\/[^\s"')]+|\/(?:private\/)?var\/folders\/|file:\/\//.test(content)) localPathLeaks.push(path);
}
assert.deepEqual(localPathLeaks, [], `machine-local paths in public docs: ${localPathLeaks.join(', ')}`);

const sourceSafePaths = ['README.md', 'AGENTS.md', 'SECURITY.md', 'hapa-node.json', 'manifest.json'];
const ownerOnlyPaths = ['board/BOARD.md', 'ops/ai.hapa.catalog.plist'];
if (existsSync(resolve(root, 'SOURCE_PACKAGE.md'))) {
  const retainedPaths = candidates.filter(path => /^(?:board\/|ops\/|docs\/audits\/|docs\/assets\/|docs\/demo-data\.json$)/.test(path));
  assert.deepEqual(retainedPaths, [], 'owner-retained artifacts must stay outside the source package');
} else {
  sourceSafePaths.push(...ownerOnlyPaths);
}
for (const path of sourceSafePaths) {
  assert.doesNotMatch(read(path), /\/Users\/[^\s"')]+|\/(?:private\/)?var\/folders\//, `machine-local path in ${path}`);
}

const privateKeyLeaks = [];
const secretFixtureAllowlist = new Set(['test/buyer-projection-safety.test.mjs']);
for (const path of candidates.filter(path => !/\.(?:png|jpe?g|gif|webp|woff2?)$/i.test(path))) {
  const absolute = resolve(root, path);
  if (!existsSync(absolute) || statSync(absolute).size > 25 * 1024 * 1024) continue;
  const content = readFileSync(absolute, 'utf8');
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(content) && !secretFixtureAllowlist.has(path)) privateKeyLeaks.push(path);
}
assert.deepEqual(privateKeyLeaks, [], `private key material detected: ${privateKeyLeaks.join(', ')}`);

const sizes = candidates.map(path => ({ path, bytes: statSync(resolve(root, path)).size }));
const oversized = sizes.filter(row => row.bytes > 25 * 1024 * 1024);
assert.deepEqual(oversized, [], `files exceed 25 MiB source limit: ${JSON.stringify(oversized)}`);
const totalBytes = sizes.reduce((sum, row) => sum + row.bytes, 0);
assert.ok(totalBytes < 60 * 1024 * 1024, `Git-visible source set is unexpectedly large: ${totalBytes} bytes`);

console.log(JSON.stringify({
  ok: true,
  git_root: root,
  origin: git('remote', 'get-url', 'origin'),
  candidate_files: candidates.length,
  candidate_mebibytes: Number((totalBytes / 1024 / 1024).toFixed(2)),
  largest_file: sizes.sort((a, b) => b.bytes - a.bytes)[0],
  duplicate_scripts: 0,
  runtime_files_visible_to_git: 0,
  public_local_path_leaks: 0,
  private_key_leaks: 0,
  commit_or_push_performed: false
}, null, 2));
