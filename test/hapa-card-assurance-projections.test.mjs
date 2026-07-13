import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ASSURANCE_EFFECT_BOUNDARY,
  CARD_ASSURANCE_PROJECTION_CONTRACT,
  projectAssuranceRecord,
  projectAssuranceRecords
} from '../src/domains/hapa-card-assurance-projections.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/hapa_card_assurance_projection_cases.json', 'utf8'));
const options = { as_of: fixture.as_of, compatibility: fixture.compatibility };

test('HCAT-689 publishes a closed immutable evidence-only schema and documentation boundary', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.card-assurance-projection.v1.schema.json', 'utf8'));
  const document = readFileSync('docs/HAPA_CARD_ASSURANCE_PROJECTIONS.md', 'utf8');
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.card-assurance-projection.v1.schema.json');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.external_writes.const, 0);
  assert.equal(schema.properties.upstream_mutations.const, 0);
  assert.equal(schema.properties.authority_effect.const, 'evidence_only');
  for (const field of ['identity', 'canon', 'rarity', 'quality', 'eligibility', 'price', 'ownership']) assert.equal(schema.$defs.effectBoundary.properties[field].const, false);
  for (const term of ['Anvil evaluation', 'Consul proof receipt', 'source provider', 'subject.*fingerprint', 'issuer', 'expiry', 'revocation', 'compatibility', 'separate_decision_required', 'external_writes: 0']) assert.match(document, new RegExp(term, 'i'));
});

test('projections retain source contract/version, subject fingerprint, issuer, result, evidence, and compatibility', () => {
  const source = fixture.records[0];
  const projection = projectAssuranceRecord(source, options);
  assert.equal(projection.contract, CARD_ASSURANCE_PROJECTION_CONTRACT);
  assert.deepEqual(projection.source, {
    provider_id: source.provider_id,
    record_id: source.source_record_id,
    contract: source.source_contract.id,
    version: source.source_contract.version,
    snapshot_digest: projection.source.snapshot_digest,
    immutable: true
  });
  assert.equal(projection.subject.fingerprint, source.subject.fingerprint);
  assert.deepEqual(projection.issuer, source.issuer);
  assert.deepEqual(projection.result, source.result);
  assert.deepEqual(projection.evidence, source.evidence);
  assert.equal(projection.compatibility.compatible, true);
  assert.deepEqual(projection.compatibility.source_contract, source.source_contract);
  assert.deepEqual(projection.compatibility.adapter, { id: source.compatibility.adapter_id, version: source.compatibility.adapter_version });
  assert.deepEqual(projection.truth, source.truth);
  assert.equal(projection.lineage.source_snapshot_digest, projection.source.snapshot_digest);
});

test('current, stale, revoked, and incompatible records remain explicit and precedence is deterministic', () => {
  const projections = fixture.records.map(record => projectAssuranceRecord(record, options));
  assert.deepEqual(projections.map(row => row.state), fixture.records.map(record => record.expected_state));
  assert.deepEqual(projections[0].state_reasons, []);
  assert.deepEqual(projections[1].state_reasons, ['source_record_expired']);
  assert.deepEqual(projections[2].state_reasons, ['source_record_revoked']);
  assert.ok(projections[3].state_reasons.includes('source_contract_major_unsupported'));
  assert.ok(projections[3].state_reasons.includes('subject_major_unsupported'));
  assert.equal(projections[2].revocation.reason, 'issuer_key_rotation');

  const collection = projectAssuranceRecords([...fixture.records].reverse(), options);
  assert.deepEqual(collection.summary, { total: 4, current: 1, stale: 1, revoked: 1, incompatible: 1 });
  assert.deepEqual(collection.projections.map(row => row.projection_id), [...collection.projections.map(row => row.projection_id)].sort());
});

test('no evaluation or attestation changes identity, canon, rarity, quality, eligibility, price, or ownership', () => {
  for (const source of fixture.records) {
    const projection = projectAssuranceRecord(source, options);
    assert.deepEqual(projection.effect_boundary, ASSURANCE_EFFECT_BOUNDARY);
    assert.deepEqual(projection.effect_boundary, {
      identity: false,
      canon: false,
      rarity: false,
      quality: false,
      eligibility: false,
      price: false,
      ownership: false
    });
    assert.equal(projection.commerce_acceptance, 'separate_decision_required');
    assert.equal(projection.authority_effect, 'evidence_only');
    assert.equal(projection.upstream_mutations, 0);
    assert.equal(projection.external_writes, 0);
    assert.equal(Object.hasOwn(projection, 'product_patch'), false);
    assert.equal(Object.hasOwn(projection, 'commerce_patch'), false);
  }
});

test('replay is deterministic across input order and JSON object-key order', () => {
  const source = fixture.records[0];
  const reordered = reverseObjectKeys(source);
  const first = projectAssuranceRecord(source, options);
  const second = projectAssuranceRecord(reordered, options);
  assert.deepEqual(first, second);
  const normalCollection = projectAssuranceRecords(fixture.records, options);
  const reversedCollection = projectAssuranceRecords([...fixture.records].reverse(), options);
  assert.deepEqual(normalCollection, reversedCollection);
});

test('projection never mutates inputs and returns deeply immutable records', () => {
  const input = structuredClone(fixture.records[0]);
  const before = structuredClone(input);
  const compatibility = structuredClone(fixture.compatibility);
  const compatibilityBefore = structuredClone(compatibility);
  const projection = projectAssuranceRecord(input, { as_of: fixture.as_of, compatibility });
  assert.deepEqual(input, before);
  assert.deepEqual(compatibility, compatibilityBefore);
  assert.equal(Object.isFrozen(projection), true);
  assert.equal(Object.isFrozen(projection.result), true);
  assert.equal(Object.isFrozen(projection.effect_boundary), true);
  assert.throws(() => { projection.state = 'current'; }, TypeError);
  assert.throws(() => { projection.result.status = 'reinterpreted'; }, TypeError);
});

test('unsupported or unverifiable source evidence fails closed without a projection', () => {
  const source = fixture.records[0];
  assert.throws(() => projectAssuranceRecord({ ...source, subject: { ...source.subject, fingerprint: 'sha256:bad' } }, options), /subject fingerprint/);
  assert.throws(() => projectAssuranceRecord({ ...source, issuer: { ...source.issuer, verification_ref: '' } }, options), /issuer verification_ref/);
  assert.throws(() => projectAssuranceRecord({ ...source, evidence: [] }, options), /at least one evidence/);
  assert.throws(() => projectAssuranceRecord({ ...source, source_contract: { ...source.source_contract, version: 'latest' } }, options), /semantic version/);
});

test('the isolated module has no provider, network, filesystem, database, or mutation surface', async () => {
  const source = readFileSync('src/domains/hapa-card-assurance-projections.mjs', 'utf8');
  assert.match(source, /node:crypto/);
  assert.doesNotMatch(source, /node:(fs|http|https|net)|fetch\s*\(|sqlite|writeFile|appendFile|spawn\s*\(|exec\s*\(/);
  assert.deepEqual(Object.keys(await import('../src/domains/hapa-card-assurance-projections.mjs')).sort(), [
    'ASSURANCE_EFFECT_BOUNDARY',
    'CARD_ASSURANCE_PROJECTION_CONTRACT',
    'projectAssuranceRecord',
    'projectAssuranceRecords'
  ]);
});

function reverseObjectKeys(value) {
  if (Array.isArray(value)) return value.map(reverseObjectKeys);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).reverse().map(key => [key, reverseObjectKeys(value[key])]));
}
