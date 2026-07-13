import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CardProviderRegistry, CARD_PROVIDER_ROLES, validateCardProviderManifest } from '../src/domains/hapa-card-provider-registry.mjs';

const fixtures = JSON.parse(readFileSync('data/fixtures/hapa_card_provider_manifests.json', 'utf8'));

function manifest(seed, changes = {}) {
  return {
    schema_version: 'hapa.card-provider.v1',
    provider_id: seed.provider_id,
    owner: seed.owner,
    source_role: seed.source_role,
    authority_scopes: seed.source_role === 'authority' ? ['native_identity', 'native_content'] : [],
    mutation_mode: seed.source_role === 'authority' ? 'action_contract' : 'read_only',
    commerce_eligibility: 'none',
    entities: [seed.entity],
    adapter: { id: `adapter:${seed.provider_id.slice(9)}`, version: '1.0.0', compatibility_range: '^1', lifecycle: 'active' },
    interfaces: { snapshot: true, events: false, cursor_kind: 'none', watermark_kind: 'fingerprint', fingerprint_algorithm: 'sha256', freshness_seconds: 3600, tombstone_behavior: 'soft', replay_semantics: 'idempotent_snapshot' },
    privacy: { classes: ['public_catalog'], prohibited_buyer_fields: ['email', 'contact_info', 'payment_data'], credential_refs: [] },
    relationships: ['parent', 'asset'],
    capabilities: { offered: ['snapshot.read'], enabled: ['snapshot.read'], kill_switch: true, failure_mode: 'last_known_good' },
    conformance: { status: 'conformant', checked_at: '2026-07-10T00:00:00.000Z', evidence_refs: ['fixture:provider-conformance'] },
    ...changes
  };
}

test('hapa.card-provider.v1 covers every provider role and validates fixture manifests', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.card-provider.v1.schema.json', 'utf8'));
  assert.equal(schema.$id, 'https://hapa.local/contracts/hapa.card-provider.v1.schema.json');
  assert.deepEqual(new Set(fixtures.providers.map(item => item.source_role)), new Set(CARD_PROVIDER_ROLES));
  for (const seed of fixtures.providers) {
    assert.deepEqual(validateCardProviderManifest(manifest(seed), { supportedEntitySchemas: fixtures.supported_entity_schemas }), { ok: true, errors: [] });
  }
});

test('registry accepts supported providers and records immutable lifecycle receipts', () => {
  const registry = new CardProviderRegistry({ supportedEntitySchemas: fixtures.supported_entity_schemas, clock: () => '2026-07-10T01:00:00.000Z' });
  for (const seed of fixtures.providers) assert.equal(registry.register(manifest(seed), { actor: 'test-operator' }).ok, true);
  assert.equal(registry.events().length, 5);
  assert.ok(registry.events().every(event => event.outcome === 'accepted' && event.source_mutated === false && event.external_writes === 0));
  const disabled = registry.disable('provider:avatar-builder', { actor: 'test-operator', reason: 'conformance drift' });
  assert.equal(disabled.ok, true);
  assert.equal(disabled.provider.adapter.lifecycle, 'disabled');
  assert.deepEqual(disabled.provider.capabilities.enabled, []);
  assert.equal(registry.events().at(-1).action, 'provider_kill_switch');
});

test('unsupported native schemas fail closed and do not enter the registry', () => {
  const registry = new CardProviderRegistry({ supportedEntitySchemas: fixtures.supported_entity_schemas });
  const bad = manifest(fixtures.providers[0], { entities: [{ kind: 'avatar', schema: 'hapa.avatar-card', version: '9.0.0' }] });
  const result = registry.register(bad, { actor: 'test-operator' });
  assert.equal(result.ok, false);
  assert.ok(result.validation.errors.some(error => error.includes('unsupported entity schema')));
  assert.equal(registry.get(bad.provider_id), null);
  assert.equal(result.audit_event.outcome, 'rejected');
});

test('role and commerce-candidate escalation require separate explicit approvals', () => {
  const registry = new CardProviderRegistry({ supportedEntitySchemas: fixtures.supported_entity_schemas });
  const seed = fixtures.providers[1];
  assert.equal(registry.register(manifest(seed), { actor: 'test-operator' }).ok, true);
  const escalated = manifest(seed, { source_role: 'authority', authority_scopes: ['native_identity'], commerce_eligibility: 'candidate_only' });
  const denied = registry.register(escalated, { actor: 'test-operator' });
  assert.equal(denied.ok, false);
  assert.equal(registry.get(seed.provider_id).source_role, 'mirror');
  assert.ok(denied.validation.errors.some(error => error.includes('source_role change')));
  assert.ok(denied.validation.errors.some(error => error.includes('commerce_eligibility change')));
  const accepted = registry.register(escalated, { actor: 'test-operator', approvals: { source_role: 'approval:role-1', commerce_eligibility: 'approval:commerce-1' } });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.provider.source_role, 'authority');
  assert.equal(accepted.provider.commerce_eligibility, 'candidate_only');
  assert.equal(accepted.provider.commerce_eligibility === 'candidate_only', true);
});

test('provider manifests reject embedded credential material', () => {
  const bad = { ...manifest(fixtures.providers[0]), secret: 'do-not-embed' };
  const result = validateCardProviderManifest(bad, { supportedEntitySchemas: fixtures.supported_entity_schemas });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes('credential references')));
});
