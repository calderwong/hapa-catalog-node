#!/usr/bin/env node
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(process.env.HAPA_CATALOG_ROOT || process.cwd());
const stateRoot = resolve(process.env.HAPA_CATALOG_STATE_ROOT || join(homedir(), 'Library', 'Application Support', 'HapaCatalog'));
const target = resolve(process.env.HAPA_CATALOG_LAUNCH_AGENT_PATH || join(homedir(), 'Library', 'LaunchAgents', 'ai.hapa.catalog.plist'));
const template = readFileSync(join(root, 'ops', 'ai.hapa.catalog.plist'), 'utf8');
const xmlEscape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const rendered = template
  .replaceAll('__NODE_BINARY__', xmlEscape(process.execPath))
  .replaceAll('__HAPA_CATALOG_ROOT__', xmlEscape(root))
  .replaceAll('__HAPA_CATALOG_STATE_ROOT__', xmlEscape(stateRoot));

mkdirSync(dirname(target), { recursive: true });
mkdirSync(join(stateRoot, 'artifacts', 'runtime'), { recursive: true });
writeFileSync(target, rendered, { mode: 0o600 });
chmodSync(target, 0o600);
process.stdout.write(`${JSON.stringify({ ok: true, target, source_template: 'ops/ai.hapa.catalog.plist' }, null, 2)}\n`);
