import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  AVATAR_NODE_MEDIA_PROVIDER_ID,
  projectAvatarNodeMediaLineage,
  sanitizeAvatarMediaProjection,
  scanAvatarMediaProjectionPrivacy
} from '../src/domains/hapa-avatar-node-media-lineage.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/avatar-node-media-lineage-export.json', 'utf8'));

test('read-only adapter projects only explicit provider and Card identities', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  assert.equal(result.provider.provider_id, AVATAR_NODE_MEDIA_PROVIDER_ID);
  assert.equal(result.provider.mutation_mode, 'read_only');
  assert.equal(result.report.input_records, 5);
  assert.equal(result.report.projected_records, 3);
  assert.equal(result.report.quarantined_records, 2);
  assert.deepEqual(result.buyer.map(item => item.media_id), [
    'media:red-reaper:loop',
    'media:red-reaper:portrait',
    'media:signal-lantern:orphan-preview'
  ]);
  assert.ok(result.buyer.every(item => item.card_ref.provider_id && item.card_ref.source_id && item.evidence.length));
});

test('variant, parent, and export provenance survive both buyer and analytics projections', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  for (const audience of [result.buyer, result.analytics]) {
    const loop = audience.find(item => item.media_id === 'media:red-reaper:loop');
    assert.equal(loop.lineage.variant, 'animated-loop');
    assert.equal(loop.lineage.parent_media_id, 'media:red-reaper:portrait');
    assert.equal(loop.lineage.variant_of_media_id, 'media:red-reaper:portrait');
    assert.equal(loop.lineage.parent_state, 'resolved');
    assert.equal(loop.lineage.variant_state, 'resolved');
    assert.equal(loop.export_provenance.export_id, fixture.export_id);
    assert.equal(loop.export_provenance.export_version, fixture.export_version);
    assert.equal(loop.export_provenance.artifact_checksum, 'sha256:red-reaper-loop');
    assert.ok(loop.export_provenance.evidence.length);
  }
  assert.equal(result.analytics.find(item => item.media_id === 'media:red-reaper:loop').analytic_attributes.media_role, 'hero_loop');
});

test('unknown parent and variant IDs remain explicit unresolved evidence', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  const orphan = result.buyer.find(item => item.media_id === 'media:signal-lantern:orphan-preview');
  assert.equal(orphan.lineage.parent_media_id, 'media:missing:parent');
  assert.equal(orphan.lineage.parent_state, 'unresolved');
  assert.equal(orphan.lineage.variant_of_media_id, 'media:missing:master');
  assert.equal(orphan.lineage.variant_state, 'unresolved');
  assert.equal(result.report.unresolved_parent_links, 1);
  assert.equal(result.report.unresolved_variant_links, 1);
});

test('unknown Card IDs, mismatched record providers, and missing evidence quarantine without guessing', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  assert.equal(result.quarantine.find(item => item.media_id === 'media:unknown-card').disposition, 'unknown_card_source_id');
  assert.equal(result.quarantine.find(item => item.media_id === 'media:mismatched-provider').disposition, 'provider_id_mismatch');
  const missingEvidence = structuredClone(fixture);
  missingEvidence.records[0].evidence = [];
  const missingResult = projectAvatarNodeMediaLineage(missingEvidence);
  assert.equal(missingResult.quarantine.find(item => item.media_id === 'media:red-reaper:portrait').disposition, 'missing_explicit_evidence');
  assert.ok(!missingResult.buyer.some(item => item.media_id === 'media:red-reaper:portrait'));
});

test('bundle provider mismatch and duplicate media IDs fail closed', () => {
  assert.throws(() => projectAvatarNodeMediaLineage({ ...fixture, provider_id: 'provider:impostor' }), /provider_identity_mismatch/);
  const duplicate = structuredClone(fixture);
  duplicate.records.push(structuredClone(duplicate.records[0]));
  assert.throws(() => projectAvatarNodeMediaLineage(duplicate), /duplicate_media_id/);
});

test('buyer and analytics projections recursively strip private generation material', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  assert.deepEqual(scanAvatarMediaProjectionPrivacy({ buyer: result.buyer, analytics: result.analytics }), []);
  assert.equal(result.report.privacy_findings, 0);
  const bytes = JSON.stringify({ buyer: result.buyer, analytics: result.analytics });
  for (const forbidden of ['private prompt', '987654', '/Users/private', 'secret-token', 'generation command', 'private-sampler', 'sk-private']) {
    assert.ok(!bytes.includes(forbidden), `projection leaked ${forbidden}`);
  }
  const arbitrary = sanitizeAvatarMediaProjection({ safe: 'yes', nested: { notes: 'sk-abcdefghijklmnop', harmless: 'public' }, custom_path: '/Users/private/file.png' });
  assert.deepEqual(arbitrary, { safe: 'yes', nested: { harmless: 'public' } });
});

test('replay is deterministic and input remains byte-identical', () => {
  const input = structuredClone(fixture);
  const before = JSON.stringify(input);
  const first = projectAvatarNodeMediaLineage(input);
  const second = projectAvatarNodeMediaLineage(input);
  assert.deepEqual(first, second);
  assert.equal(first.result_digest, second.result_digest);
  assert.equal(JSON.stringify(input), before);
});

test('adapter never invokes generation, mutates media, or writes externally', () => {
  const result = projectAvatarNodeMediaLineage(fixture);
  assert.equal(result.report.generation_invocations, 0);
  assert.equal(result.report.media_mutations, 0);
  assert.equal(result.report.external_writes, 0);
  assert.equal(result.report.source_mutated, false);
  for (const projection of [...result.buyer, ...result.analytics]) {
    assert.equal(projection.generation_invocations, 0);
    assert.equal(projection.media_mutations, 0);
    assert.equal(projection.external_writes, 0);
    assert.equal(projection.source_mutated, false);
  }
});

test('projection schema and fixture are valid isolated contracts', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.avatar-node-media-lineage-projection.v1.schema.json', 'utf8'));
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.provider_id.const, AVATAR_NODE_MEDIA_PROVIDER_ID);
  assert.equal(schema.properties.generation_invocations.const, 0);
  assert.equal(fixture.provider_id, AVATAR_NODE_MEDIA_PROVIDER_ID);
});
