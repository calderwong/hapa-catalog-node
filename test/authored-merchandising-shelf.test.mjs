import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { computeAuthoredShelf, createAuthoredShelfManifest } from '../src/domains/authored-merchandising-shelf.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/authored-merchandising-shelf.json', 'utf8'));

test('authored manifest carries durable identity, deterministic selection, scope, balance, curator, explanation, truth, schedule, and fallback', () => {
  const manifest = createAuthoredShelfManifest(fixture.manifest);
  assert.equal(manifest.shelf_id, 'shelf:multiverse-field-notes');
  assert.equal(manifest.version, '3.1.0');
  assert.equal(manifest.selection.mode, 'deterministic_query');
  assert.equal(manifest.portfolio_scope.source_families.length, 3);
  assert.equal(manifest.source_balance.strategy, 'round_robin');
  assert.equal(manifest.curator.actor_id, 'agent:merchandising-orbit');
  assert.equal(manifest.curator.actor_type, 'agent');
  assert.ok(manifest.curator.evidence[0].observed_at);
  assert.ok(manifest.explanation);
  assert.equal(manifest.truth_class, 'curated_source_backed');
  assert.ok(manifest.schedule.expires_at);
  assert.equal(manifest.fallback.strategy, 'explicit_membership');
  assert.match(manifest.manifest_checksum, /^[a-f0-9]{64}$/);
});

test('query shelves compute over the full qualified portfolio and ignore current-page slicing', () => {
  const page = fixture.portfolio.slice(0, 2);
  const full = computeAuthoredShelf(fixture.manifest, { portfolio: fixture.portfolio, current_page: page, as_of: '2026-07-15T00:00:00.000Z' });
  const anotherPage = computeAuthoredShelf(fixture.manifest, { portfolio: fixture.portfolio, current_page: fixture.portfolio.slice(5, 8), as_of: '2026-07-15T00:00:00.000Z' });
  assert.deepEqual(full.product_ids, anotherPage.product_ids);
  assert.equal(full.portfolio_records_examined, 8);
  assert.equal(full.current_page_records_ignored, 2);
  assert.equal(full.product_ids.length, 6);
  assert.ok(full.product_ids.some(id => !page.some(record => record.product_id === id)));
  assert.equal(full.source_balance.satisfied, true);
  assert.deepEqual(full.source_balance.source_counts, { avatar_builder: 2, dev_proto: 2, tarot_library: 2 });
  assert.deepEqual(full.inferred_rankings_used, []);
});

test('media count and fixture price changes cannot affect shelf membership or order', () => {
  const first = computeAuthoredShelf(fixture.manifest, { portfolio: fixture.portfolio, as_of: '2026-07-15T00:00:00.000Z' });
  const distorted = structuredClone(fixture.portfolio).map((record, index) => ({ ...record, media_count: index % 2 ? 999999 : 0, fixture_price: index % 2 ? 0 : 999999 }));
  const second = computeAuthoredShelf(fixture.manifest, { portfolio: distorted, as_of: '2026-07-15T00:00:00.000Z' });
  assert.deepEqual(second.product_ids, first.product_ids);
  assert.deepEqual(second.member_reasons, first.member_reasons);
});

test('query and authored-claim validation forbid popularity, rarity, scarcity, value, or recency inference from media count or fixture price', () => {
  for (const field of ['media_count', 'fixture_price', 'popularity', 'rarity', 'scarcity', 'value', 'recency', 'created_at']) {
    const manifest = structuredClone(fixture.manifest);
    manifest.selection.query.all.push({ field, operator: 'eq', value: 1 });
    assert.throws(() => createAuthoredShelfManifest(manifest), /non_deterministic_or_forbidden_query_field/);
  }
  for (const field of ['media_count', 'fixture_price', 'recency']) {
    const manifest = structuredClone(fixture.manifest);
    manifest.selection.query.order_by = [{ field, direction: 'desc' }];
    assert.throws(() => createAuthoredShelfManifest(manifest), /non_deterministic_or_forbidden_order_field/);
  }
  const forbiddenClaims = [
    ['popularity', 'media count'], ['rarity', 'media_count'], ['scarcity', 'fixture.price'], ['value', 'fixture_price'], ['recency', 'fixture price']
  ];
  for (const [claim_type, basis] of forbiddenClaims) {
    const manifest = structuredClone(fixture.manifest);
    manifest.claims = [{ claim_type, basis, evidence: fixture.manifest.claims[0].evidence }];
    assert.throws(() => createAuthoredShelfManifest(manifest), /forbidden_merchandising_inference/);
  }
});

test('explicit membership preserves authored order and still reports source balance', () => {
  const manifest = structuredClone(fixture.manifest);
  manifest.shelf_id = 'shelf:explicit-curator-picks';
  manifest.selection = { mode: 'explicit_membership', product_ids: ['product:tarot-b', 'product:avatar-a', 'product:item-b'] };
  manifest.source_balance = { strategy: 'round_robin', enforcement: 'advisory', min_distinct_sources: 3, max_items_per_source: 1, required_source_families: ['avatar_builder', 'dev_proto', 'tarot_library'] };
  const result = computeAuthoredShelf(manifest, { portfolio: fixture.portfolio, as_of: '2026-07-15T00:00:00.000Z' });
  assert.deepEqual(result.product_ids, manifest.selection.product_ids);
  assert.equal(result.source_balance.satisfied, true);
  assert.ok(result.member_reasons.every(item => item.reason === 'explicit_membership'));
});

test('schedule expiry and hard source imbalance select the authored fallback', () => {
  const expired = computeAuthoredShelf(fixture.manifest, { portfolio: fixture.portfolio, as_of: '2026-08-02T00:00:00.000Z' });
  assert.equal(expired.disposition, 'scheduled_fallback');
  assert.deepEqual(expired.product_ids, ['product:fallback-orientation']);

  const imbalancedManifest = structuredClone(fixture.manifest);
  imbalancedManifest.source_balance.required_source_families.push('missing-source');
  const imbalanced = computeAuthoredShelf(imbalancedManifest, { portfolio: fixture.portfolio, as_of: '2026-07-15T00:00:00.000Z' });
  assert.equal(imbalanced.disposition, 'source_balance_fallback');
  assert.deepEqual(imbalanced.product_ids, ['product:fallback-orientation']);
  assert.ok(imbalanced.source_balance.missing_required_sources.includes('missing-source'));
});

test('replay is deterministic, inputs remain immutable, and no writes occur', () => {
  const manifest = structuredClone(fixture.manifest);
  const portfolio = structuredClone(fixture.portfolio);
  const beforeManifest = JSON.stringify(manifest);
  const beforePortfolio = JSON.stringify(portfolio);
  const first = computeAuthoredShelf(manifest, { portfolio, current_page: portfolio.slice(0, 2), as_of: '2026-07-15T00:00:00.000Z' });
  const second = computeAuthoredShelf(manifest, { portfolio, current_page: portfolio.slice(0, 2), as_of: '2026-07-15T00:00:00.000Z' });
  assert.deepEqual(first, second);
  assert.equal(first.computation_checksum, second.computation_checksum);
  assert.equal(JSON.stringify(manifest), beforeManifest);
  assert.equal(JSON.stringify(portfolio), beforePortfolio);
  assert.equal(first.source_mutated, false);
  assert.equal(first.external_writes, 0);
});

test('schema and fixture are valid isolated contracts', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.authored-merchandising-shelf.v1.schema.json', 'utf8'));
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.selection.oneOf.length, 2);
  assert.equal(schema.properties.external_writes.const, 0);
  assert.ok(fixture.portfolio.length > fixture.manifest.selection.query.limit);
});
