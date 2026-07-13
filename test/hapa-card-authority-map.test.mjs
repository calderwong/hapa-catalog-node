import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const map = JSON.parse(readFileSync(new URL('../data/fixtures/hapa_card_authority_map.json', import.meta.url), 'utf8'));
const schema = JSON.parse(readFileSync(new URL('../docs/contracts/hapa.card-authority-map.v1.schema.json', import.meta.url), 'utf8'));

test('Card authority map assigns contexts without making proposed nodes blockers', () => {
  assert.equal(map.schema_version, 'hapa.card-authority-map.v1');
  assert.equal(schema.properties.schema_version.const, map.schema_version);
  assert.deepEqual(map.contexts.map(context => context.id), ['native_providers','provider_registry_ingestion','identity_lineage','catalog_commerce','composition','experience_merchandising','analytics','governance_operations']);
  assert.equal(new Set(map.contexts.map(context => context.id)).size, map.contexts.length);
  assert.equal(map.contexts.every(context => context.system_of_record && context.transaction_boundary && context.write_policy), true);
  assert.equal(map.proposed_nodes.length, 3);
  assert.equal(map.proposed_nodes.every(node => node.status === 'proposed_scaffold' && node.blocking === false && node.extraction_gate.length >= 3), true);
});

test('datum authority preserves identity, commerce, evidence, and analytics separation', () => {
  const datumNames = map.datum_authorities.map(record => record.datum);
  assert.equal(new Set(datumNames).size, datumNames.length);
  assert.ok(map.datum_authorities.some(record => record.datum === 'cross_source_catalog_identity' && record.authority === 'hapa-catalog-node'));
  assert.ok(map.datum_authorities.some(record => record.datum === 'standard_evaluation_and_attestation' && record.source_role === 'evidence'));
  assert.ok(map.datum_authorities.some(record => record.datum === 'dev_proto_sqlite' && record.source_role === 'rebuildable_projection'));
  assert.ok(map.invariants.includes('analytics_has_no_action_authority'));
  assert.ok(map.invariants.includes('external_sources_are_read_only_by_default'));
});
