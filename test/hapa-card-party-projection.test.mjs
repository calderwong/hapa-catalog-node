import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  PARTY_ROLES,
  PARTY_SURFACES,
  buildPartyCompareProjection,
  createSelectedOfferPartyTruth,
  exportDeckQuotePartyTruth,
  projectSelectedOfferPartyTruth,
  renderPartyProvenanceStatic,
  replacePartyRole
} from '../src/domains/hapa-card-party-projection.mjs';

const fixture = JSON.parse(readFileSync('data/fixtures/hapa_card_party_projection_cases.json', 'utf8'));

test('selected offer truth preserves five independent party facts, eligibility, evidence time, and source authorship', () => {
  const truth = createSelectedOfferPartyTruth(fixture.known_offer);
  assert.deepEqual(Object.keys(truth.roles), PARTY_ROLES);
  assert.equal(truth.roles.brand.display_name, 'Hapa Cards');
  assert.equal(truth.roles.manufacturer.display_name, 'Card Forge Works');
  assert.equal(truth.roles.distributor.display_name, 'Cascadia Distribution');
  assert.equal(truth.roles.seller.display_name, 'Neon Card Shop');
  assert.equal(truth.rights_owner.display_name, 'The Hapa Protocol');
  assert.equal(truth.eligibility.state, 'eligible');
  assert.equal(truth.source_authorship.authors[0].display_name, 'Hapa Avatar Builder');
  assert.notEqual(truth.source_authorship.authors[0].author_id, truth.rights_owner.entity_id);
  for (const role of PARTY_ROLES) assert.ok(Number.isFinite(Date.parse(truth.roles[role].evidence[0].observed_at)));
  assert.equal(truth.source_mutated, false);
  assert.equal(truth.external_writes, 0);
});

test('changing Seller changes no other role, rights, eligibility, authorship, or input source', () => {
  const input = structuredClone(fixture.known_offer);
  const beforeInput = structuredClone(input);
  const truth = createSelectedOfferPartyTruth(input);
  const changed = replacePartyRole(truth, 'seller', {
    state: 'known', entity_id: 'entity:moonlit-market', display_name: 'Moonlit Market',
    evidence: [{ ref: 'seller-offer:moonlit', truth_status: 'source_backed', observed_at: '2026-07-10T18:00:00.000Z' }]
  });
  assert.notDeepEqual(changed.roles.seller, truth.roles.seller);
  for (const role of PARTY_ROLES.filter(role => role !== 'seller')) assert.deepEqual(changed.roles[role], truth.roles[role]);
  assert.deepEqual(changed.rights_owner, truth.rights_owner);
  assert.deepEqual(changed.eligibility, truth.eligibility);
  assert.deepEqual(changed.source_authorship, truth.source_authorship);
  assert.deepEqual(input, beforeInput);
});

test('unknown and divergent roles remain explicit and cannot imply a selected party', () => {
  const truth = createSelectedOfferPartyTruth(fixture.divergent_offer);
  assert.deepEqual(truth.roles.manufacturer, {
    state: 'unknown', entity_id: null, display_name: null, candidates: [],
    evidence: [{ ref: 'archive-gap:manufacturer', truth_status: 'human_review', observed_at: '2026-07-10T17:05:00.000Z' }]
  });
  assert.equal(truth.roles.distributor.state, 'divergent');
  assert.equal(truth.roles.distributor.entity_id, null);
  assert.equal(truth.roles.distributor.candidates.length, 2);
  assert.equal(truth.rights_owner.state, 'divergent');
  assert.equal(truth.eligibility.state, 'unknown');
  assert.throws(() => createSelectedOfferPartyTruth({ ...fixture.known_offer, roles: { ...fixture.known_offer.roles, brand: { state: 'unknown', entity_id: 'entity:guessed', display_name: 'Guessed', evidence: fixture.known_offer.roles.brand.evidence } } }), /unknown state cannot imply an entity/);
});

test('compare, cart, checkout, receipt, entitlement, static showcase, and Deck quote receive the selected offer truth', () => {
  for (const surface of PARTY_SURFACES) {
    const projection = projectSelectedOfferPartyTruth(fixture.known_offer, { surface, projected_at: '2026-07-10T20:00:00.000Z' });
    assert.equal(projection.surface, surface);
    assert.equal(projection.selected_offer.offer_id, fixture.known_offer.offer_id);
    assert.equal(projection.roles.seller.display_name, 'Neon Card Shop');
    assert.equal(projection.rights_owner.display_name, 'The Hapa Protocol');
    assert.equal(projection.eligibility.state, 'eligible');
    assert.equal(projection.source_authorship.authors[0].display_name, 'Hapa Avatar Builder');
    assert.match(projection.truth_checksum, /^[a-f0-9]{64}$/);
    assert.equal(projection.immutable_snapshot, ['receipt', 'entitlement', 'deck_quote'].includes(surface));
    assert.equal(projection.external_writes, 0);
  }
});

test('compare projection calls out role-level differences without collapsing facts', () => {
  const comparison = buildPartyCompareProjection([fixture.known_offer, fixture.divergent_offer], { projected_at: '2026-07-10T20:00:00.000Z' });
  assert.equal(comparison.offers.length, 2);
  assert.equal(comparison.rows.length, 7);
  assert.equal(comparison.rows.find(row => row.facet === 'brand').differs, false);
  assert.equal(comparison.rows.find(row => row.facet === 'manufacturer').differs, true);
  assert.equal(comparison.rows.find(row => row.facet === 'distributor').values[1].state, 'divergent');
  assert.equal(comparison.rows.find(row => row.facet === 'rights_owner').differs, true);
  assert.equal(comparison.rows.find(row => row.facet === 'source_authorship').differs, false);
});

test('static showcase renders actual selected-offer roles, states, eligibility, authorship, and timestamps', () => {
  const known = renderPartyProvenanceStatic(fixture.known_offer, { projected_at: '2026-07-10T20:00:00.000Z' });
  assert.match(known, /Neon Card Shop/);
  assert.match(known, /Card Forge Works/);
  assert.match(known, /The Hapa Protocol/);
  assert.match(known, /Hapa Avatar Builder/);
  assert.match(known, /2026-07-10T17:03:00.000Z/);
  assert.match(known, /data-eligibility="eligible"/);
  const divergent = renderPartyProvenanceStatic(fixture.divergent_offer);
  assert.match(divergent, /Unknown/);
  assert.match(divergent, /Divergent: Cascadia Distribution \/ North Distribution|Divergent: North Distribution \/ Cascadia Distribution/);
  assert.match(divergent, /Archive Market/);
});

test('exported Deck quote embeds immutable selected-offer party snapshots without source writes', () => {
  const quote = exportDeckQuotePartyTruth({
    quote_id: 'deck-quote:summer-1', deck_id: 'deck:summer-build', exported_at: '2026-07-10T21:00:00.000Z',
    selections: [
      { quantity: 2, party_truth: fixture.known_offer },
      { quantity: 1, party_truth: fixture.divergent_offer }
    ]
  });
  assert.equal(quote.offers.length, 2);
  assert.ok(quote.offers.every(item => item.party_truth.surface === 'deck_quote' && item.party_truth.immutable_snapshot));
  assert.equal(quote.offers[0].party_truth.roles.seller.display_name, 'Neon Card Shop');
  assert.equal(quote.offers[1].party_truth.roles.seller.display_name, 'Archive Market');
  assert.match(quote.quote_checksum, /^[a-f0-9]{64}$/);
  assert.equal(quote.external_writes, 0);
});

test('projection schema is closed and fixtures remain read-only', () => {
  const schema = JSON.parse(readFileSync('docs/contracts/hapa.card-selected-offer-party-projection.v1.schema.json', 'utf8'));
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.properties.surface.enum, PARTY_SURFACES);
  const input = structuredClone(fixture.known_offer);
  const before = structuredClone(input);
  const projection = projectSelectedOfferPartyTruth(input, { surface: 'cart' });
  projection.roles.brand.display_name = 'Attempted mutation';
  assert.deepEqual(input, before);
  assert.equal(projectSelectedOfferPartyTruth(input, { surface: 'cart' }).roles.brand.display_name, 'Hapa Cards');
});
