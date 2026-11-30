#!/usr/bin/env node
import { buildCardMultiverseCensus } from '../src/domains/hapa-card-multiverse-census.mjs';

const report = buildCardMultiverseCensus();
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!report.ok) process.exitCode = 1;
