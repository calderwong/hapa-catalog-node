import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');

test('generated documentation census includes dynamic, alternate, and array-method routes', () => {
  execFileSync(process.execPath, [resolve(root, 'scripts/generate-documentation-surfaces.mjs'), '--check'], {
    cwd: root,
    env: { ...process.env, NODE_NO_WARNINGS: '1' },
    stdio: 'pipe'
  });

  const census = JSON.parse(readFileSync(resolve(root, 'docs/SURFACE_CENSUS.json'), 'utf8'));
  const routeKeys = census.api.routes.map(route => `${route.method} ${route.path}`);
  const routes = new Set(routeKeys);

  assert.equal(routes.size, routeKeys.length, 'route inventory must not contain duplicate method/path pairs');
  assert.equal(census.counts.api_routes, routes.size, 'declared route count must match the unique inventory');
  assert.ok(census.counts.api_routes >= 487, 'current source must expose the complete route baseline');

  for (const resource of ['saved-queries', 'dashboards', 'watches']) {
    for (const method of ['GET', 'POST']) assert.ok(routes.has(`${method} /v1/analytics/${resource}`));
    for (const method of ['GET', 'PUT', 'DELETE']) assert.ok(routes.has(`${method} /v1/analytics/${resource}/:id`));
  }

  for (const route of [
    'GET /v1/overwind/cards/:id',
    'GET /v1/overwind/cards/:id/history',
    'GET /v1/overwind/cards/:id/comments',
    'POST /v1/overwind/cards/:id/comments',
    'GET /v1/overwind/cards/:id/lineage',
    'GET /v1/storefront/media/:id',
    'HEAD /v1/storefront/media/:id',
    'POST /v1/storefront/compare',
    'POST /v1/storefront/wishlist'
  ]) assert.ok(routes.has(route), `missing generated route: ${route}`);
  for (const route of [
    'POST /v1/overwind/cards/:id',
    'POST /v1/overwind/cards/:id/history',
    'POST /v1/overwind/cards/:id/lineage'
  ]) assert.equal(routes.has(route), false, `dynamic method restriction was over-expanded: ${route}`);

  for (const action of ['clone', 'pause', 'resume', 'run', 'missed', 'authorize-adapter']) {
    assert.ok(routes.has(`POST /v1/analytics/local-reports/schedules/:id/${action}`));
  }

  assert.equal(
    census.api.routes.some(route => ['(', ')', '[', ']', '|', '?'].some(token => route.path.includes(token))),
    false,
    'expanded route inventory must not leak raw regular-expression syntax'
  );
});

test('canonical CLI help includes every implemented summary and Storefront composition read/command', () => {
  const help = JSON.parse(execFileSync(process.execPath, [resolve(root, 'bin/hapa-catalog.mjs'), 'help'], {
    cwd: root,
    env: { ...process.env, NODE_NO_WARNINGS: '1' },
    encoding: 'utf8'
  }));
  const commands = new Set(help.commands);

  for (const command of [
    'summary',
    'storefront decks [--session-key <key>]',
    'storefront deck-command --file <json>',
    'storefront deck-compare --file <json>',
    'storefront owned [--session-key <key>] [--equipped-proposal-ids <ids>] [--source-equipped-ids <ids>]',
    'storefront source-reveals'
  ]) assert.ok(commands.has(command), `missing canonical help entry: ${command}`);
});
