import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  CARD_COMMERCE_MODES,
  CARD_SCHEMA_KINDS,
  createCardEnvelopeV2,
  projectV1ProductToCardEnvelopeV2,
  validateCardEnvelopeV2
} from '../src/domains/hapa-card-envelope-v2.mjs';
import { loadGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/hapa_card_envelope_v2_cases.json', 'utf8'));

test('v2 schema and fixture cover every accepted Card form and commerce mode', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.card-catalog-product.v2.schema.json', 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(new Set(fixture.cases.map(item => item.schema_kind)), new Set(CARD_SCHEMA_KINDS));
  assert.deepEqual(new Set(fixture.cases.map(item => item.commerce_mode)), new Set(CARD_COMMERCE_MODES));
  fixture.cases.forEach((item, index) => {
    const envelope = createCardEnvelopeV2({
      product_id: `hapa-card:fixture:${item.schema_kind}`,
      source_record_id: `fixture-${index}`,
      name: item.semantic_type,
      provider_id: 'provider:fixture',
      source_family: 'fixture',
      native_schema: `fixture.${item.schema_kind}`,
      truth_status: fixture.truth_status,
      ...item
    });
    assert.deepEqual(validateCardEnvelopeV2(envelope), { ok: true, errors: [] });
  });
});

const ownerCatalog = {
  skip: existsSync('SOURCE_PACKAGE.md') && !existsSync('data/generated/hapa-card-catalog/manifest.json')
    && 'Requires the generated catalog from the owning checkout',
};

test('every existing v1 product projects without changing product, SKU, or SKU-code identity', ownerCatalog, () => {
  const catalog = loadGeneratedHapaCardCatalog();
  assert.equal(catalog.products.length, 2021);
  for (const record of catalog.products) {
    const envelope = projectV1ProductToCardEnvelopeV2(record);
    assert.equal(envelope.identity.product_id, record.product.product_id);
    assert.deepEqual(envelope.identity.legacy_v1, {
      product_id: record.product.product_id,
      sku_id: record.sku.sku_id,
      sku: record.sku.sku
    });
    assert.equal(validateCardEnvelopeV2(envelope).ok, true);
  }
});

test('rarity, formation, source set, buyer Deck, equip, and offer axes remain independent', () => {
  const envelope = createCardEnvelopeV2({
    product_id: 'hapa-card:fixture:orthogonal-axes',
    source_record_id: 'orthogonal-axes',
    name: 'Orthogonal Axes',
    provider_id: 'provider:fixture',
    source_family: 'fixture',
    native_schema: 'fixture.orthogonal',
    schema_kind: 'item',
    semantic_type: 'Wearable Relic',
    declared_rarity: 'Legendary',
    rarity_declared_by: 'fixture-author',
    formation_grade: 'raw',
    formation_evidence: ['evidence:incomplete-media'],
    source_sets: ['source-set:hell-week'],
    buyer_decks: ['buyer-deck:calder-starter'],
    commerce_mode: 'equip_only'
  });
  assert.equal(envelope.truth.declared_rarity.label, 'Legendary');
  assert.equal(envelope.truth.formation.grade, 'raw');
  assert.deepEqual(envelope.collections.source_sets, ['source-set:hell-week']);
  assert.deepEqual(envelope.collections.buyer_decks, ['buyer-deck:calder-starter']);
  assert.equal(envelope.commerce.equip_eligible, true);
  assert.equal(envelope.commerce.separately_offerable, false);
  assert.equal(validateCardEnvelopeV2(envelope).ok, true);
});

test('declared rarity and evidence-derived formation cannot substitute for their sources', () => {
  const base = {
    product_id: 'hapa-card:fixture:truth-evidence',
    source_record_id: 'truth-evidence',
    name: 'Truth Evidence',
    provider_id: 'provider:fixture',
    source_family: 'fixture',
    native_schema: 'fixture.truth-evidence',
    schema_kind: 'item'
  };
  const rarityWithoutSource = createCardEnvelopeV2({ ...base, declared_rarity: 'Legendary' });
  assert.equal(validateCardEnvelopeV2(rarityWithoutSource).ok, false);
  assert.match(validateCardEnvelopeV2(rarityWithoutSource).errors.join(' '), /declaration source/);
  const formationWithoutEvidence = createCardEnvelopeV2({ ...base, formation_grade: 'formed' });
  assert.equal(validateCardEnvelopeV2(formationWithoutEvidence).ok, false);
  assert.match(validateCardEnvelopeV2(formationWithoutEvidence).errors.join(' '), /require evidence/);
});

test('unrecognized forms fail safe as visible unknown records', () => {
  const envelope = createCardEnvelopeV2({
    product_id: 'hapa-card:fixture:future-form',
    source_record_id: 'future-form',
    name: 'Future Form',
    provider_id: 'provider:future',
    source_family: 'future',
    native_schema: 'future.card',
    schema_kind: 'quantum_familiar',
    semantic_type: 'Quantum Familiar',
    commerce_mode: 'not-yet-known'
  });
  assert.equal(envelope.classification.schema_kind, 'unknown');
  assert.equal(envelope.classification.semantic_type, 'Quantum Familiar');
  assert.equal(envelope.commerce.mode, 'browse_only');
  assert.equal(validateCardEnvelopeV2(envelope).ok, true);
});
