import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { buildHellWeekV2Projection } from '../src/domains/hapa-hell-week-v2-adapter.mjs';

const contract = JSON.parse(readFileSync('docs/contracts/hapa.storefront-cross-source-regression.v1.json', 'utf8'));
const fixture = JSON.parse(readFileSync('data/fixtures/hapa_card_envelope_v2_cases.json', 'utf8'));
const sourcePackage = existsSync('SOURCE_PACKAGE.md') && process.env.HAPA_CATALOG_REQUIRE_OWNER !== '1';
const ownerEvidence = { skip: sourcePackage && 'Historical audit evidence is retained in the owning checkout' };
const readCensus = () => JSON.parse(readFileSync('docs/audits/2026-07-10-card-multiverse-source-census.json', 'utf8'));

test('HCAT-598 contract closes every required source form and exceptional identity case', () => {
  assert.equal(contract.$schema, 'https://json-schema.org/draft/2020-12/schema');
  const fixtureKinds = new Set(fixture.cases.map((row) => row.schema_kind));
  for (const kind of ['avatar', 'item', 'scene', 'place', 'episode', 'volume', 'tarot_card', 'song', 'set', 'media_derivative', 'pointer', 'unknown']) assert.ok(fixtureKinds.has(kind), kind);
  const hellWeek = buildHellWeekV2Projection();
  const semanticTypes = new Set(hellWeek.cards.map((row) => row.buyer.semantic_type));
  for (const kind of ['Rule', 'Concept', 'Entity', 'Quest']) assert.ok(semanticTypes.has(kind), `Hell Week ${kind}`);
  assert.equal(hellWeek.reconciliation.relationship_counts.set_rows, 4);
  assert.equal(hellWeek.reconciliation.relationship_counts.wiki_orphans, 2);
  assert.equal(hellWeek.reconciliation.relationship_counts.edition_groups, 34);
  assert.equal(hellWeek.pointers.length, 6);
  assert.deepEqual(new Set(contract.required_identity_cases), new Set(['exact_item_tarot_projection', 'duplicate_place_claim', 'distinct_hell_week_edition', 'orphan_media', 'unresolved_parent', 'unknown_form']));
});

test('HCAT-598 golden journey matrix is complete', () => {
  const required = ['browse', 'search', 'dossier', 'full_media', 'lineage', 'mixed_compare', 'deck', 'recipe', 'equip', 'cart_diff', 'checkout', 'owned_equip', 'mobile', 'reduced_motion_data', 'static_boundary', 'electron'];
  assert.deepEqual(new Set(contract.journeys.map((row) => row.id)), new Set(required));
});

test('HCAT-598 golden journey evidence exists', ownerEvidence, () => {
  for (const journey of contract.journeys) {
    assert.ok(existsSync(journey.evidence), `${journey.id} evidence missing`);
    assert.ok(existsSync(journey.visual), `${journey.id} visual missing`);
    assert.ok(statSync(journey.visual).size > (journey.visual.endsWith('.png') ? 15_000 : 100), `${journey.id} visual is not substantive`);
  }
});

test('HCAT-598 declares read, write, and checkout authority boundaries', () => {
  assert.deepEqual(contract.authority, { provider_sources: 'read_only', catalog_projection: 'local_append_only', buyer_composition: 'local_proposal_only', test_checkout: 'deterministic_local_test', external_network: 'forbidden' });
});

test('HCAT-598 retained census and safety evidence verify privacy and drift', ownerEvidence, () => {
  const census = readCensus();
  assert.equal(census.identity.item_tarot_shared.count, 176);
  assert.equal(census.identity.duplicate_place_card_ids.groups, 5);
  assert.equal(census.ok, true);
  assert.equal(census.drift.count_drifts, 0);
  assert.equal(census.drift.fingerprint_drifts, 0);
  assert.deepEqual(census.privacy, { raw_records: false, local_paths: false, prompts_notes_minds_lore: false, issue_lists_use_digests: true });
  assert.equal(census.identity.matching_rule, 'exact_ids_only_no_title_guessing');
  assert.equal(census.source_mutation, false);
  assert.equal(census.external_writes, 0);
  for (const path of contract.safety_evidence) assert.ok(existsSync(path), `${path} missing`);
});
