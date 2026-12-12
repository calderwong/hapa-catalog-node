#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs';
import { buildCardMultiverseCensus } from '../src/domains/hapa-card-multiverse-census.mjs';

let baseline;
const args = process.argv.slice(2);
if (args.length) {
  if (args.length !== 2 || args[0] !== '--baseline') throw new Error('Usage: hapa-card-source-census.mjs [--baseline FILE]');
  const file = statSync(args[1]);
  if (!file.isFile() || file.size > 64 * 1024) throw new Error('Expected a small, explicitly supplied baseline file.');
  baseline = JSON.parse(readFileSync(args[1], 'utf8'));
}
const report = buildCardMultiverseCensus(undefined, { baseline });
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!report.ok) process.exitCode = 1;
