import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';
import { startServer } from '../src/server.mjs';

const root = new URL('..', import.meta.url).pathname;

function fixtureOptions(label) {
  const temp = mkdtempSync(join(tmpdir(), `hapa-listing-${label}-`));
  return { root: process.env.HAPA_CATALOG_TEST_ROOT || root, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), dbPath: join(temp, 'data', 'catalog.db'), token: `token-${label}` };
}

const buyer = { display_name: 'Test Collector', email: 'collector@example.test', region: 'US-CA', accepted_test_terms: true };

/** Import the fixture Cards and have `sessionKey` buy one in test mode. */
function coreWithOwnedCard(label, sessionKey) {
  const core = createCore(fixtureOptions(label));
  assert.equal(core.importHapaCardCatalog({ actor: 'listing-test' }).ok, true);
  const product = core.storefrontCatalog({ stock_state: 'in_stock', limit: 24 }).products.find(item => item.inventory.available > 0 && item.offers.some(offer => offer.offer_type === 'individual_license'));
  const offer = product.offers.find(item => item.offer_type === 'individual_license');
  assert.equal(core.storefrontCart(sessionKey, { action: 'add', product_id: product.product_id, offer_id: offer.offer_id, quantity: 1 }).ok, true);
  const placed = core.storefrontPlaceOrder(sessionKey, { idempotency_key: `order-${label}`, buyer, payment_scenario: 'success' });
  assert.equal(placed.ok, true);
  return { core, product, placed };
}

/** Everything a sale would change, so a proposal can be shown to change none of it. */
function commerceSnapshot(core, sessionKey, productId) {
  const count = table => core.store.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  return JSON.stringify({
    orders: core.storefrontOrders(sessionKey).orders,
    owned: core.storefrontOwnedVault(sessionKey).items.map(item => [item.product_id, item.states, item.entitlement.id, item.entitlement.status]),
    inventory: core.storefrontProduct(productId).product.inventory,
    // offers without their evaluation timestamps, which move on every read
    offers: core.storefrontProduct(productId).product.offers.map(offer => [offer.offer_id, offer.offer_type, offer.price, offer.availability, offer.eligibility.eligible, offer.license_terms]),
    rows: ['storefront_orders', 'storefront_entitlements', 'storefront_reservations', 'storefront_holds', 'card_offers'].map(count)
  });
}

test('An owner can propose a Card for listing; nothing is sold, moved or published', () => {
  const { core, product, placed } = coreWithOwnedCard('core', 'seller');
  try {
    const before = commerceSnapshot(core, 'seller', product.product_id);
    const input = { product_id: product.product_id, asking_price_minor: 2500, seller: { display_name: 'Cave Visitor', email: 'ignored@example.test' }, idempotency_key: 'listing-core-0001' };

    const made = core.storefrontProposeListing('seller', input);
    assert.equal(made.ok, true);
    assert.equal(made.idempotent_replay, false);
    assert.equal(made.external_writes, 0);
    const proposal = made.proposal;
    assert.match(proposal.proposal_number, /^LIST-[0-9A-Z]+-[0-9A-F]{4}$/);
    assert.equal(proposal.status, 'proposed');
    assert.equal(proposal.product_id, product.product_id);
    assert.equal(proposal.name, product.name);
    assert.equal(proposal.entitlement_id, placed.entitlements[0].id);
    assert.deepEqual(proposal.seller, { display_name: 'Cave Visitor' }, 'only the seller name is kept');
    assert.deepEqual(proposal.asking_price, { amount_minor: 2500, currency: 'USD', truth_status: 'seller_asking_price_unverified' });
    assert.deepEqual(proposal.truth, { sale: 'none', settlement: 'none', money_moved: false, ownership_changed: false, published: false, price: 'seller_asking_price_unverified', review: 'awaiting_operator_review' });
    // the fixture individual licence is not transferable: the proposal says so instead of hiding it
    assert.equal(proposal.license.transferable, false);
    assert.deepEqual(proposal.requires, ['license_transfer_permission', 'operator_review']);

    assert.equal(commerceSnapshot(core, 'seller', product.product_id), before, 'a proposal changes no order, entitlement, reservation, hold, offer or inventory');
    assert.equal(core.storefrontCatalog({ query: product.name, limit: 24 }).products.find(item => item.product_id === product.product_id).offers.length, product.offers.length, 'no buyer-facing offer appears');

    const replay = core.storefrontProposeListing('seller', { ...input, asking_price_minor: 9999 });
    assert.equal(replay.idempotent_replay, true);
    assert.equal(replay.proposal.id, proposal.id);
    assert.equal(replay.proposal.asking_price.amount_minor, 2500, 'a replay returns the first proposal unchanged');
    assert.equal(core.storefrontProposeListing('stranger', input).error_code, 'listing_idempotency_conflict');

    const second = core.storefrontProposeListing('seller', { ...input, idempotency_key: 'listing-core-0002' });
    assert.equal(second.error_code, 'listing_conflict_already_proposed');
    assert.equal(second.proposal.id, proposal.id);

    assert.deepEqual(core.storefrontListingProposals('seller').proposals.map(item => item.id), [proposal.id]);
    assert.deepEqual(core.storefrontListingProposals('stranger').proposals, [], 'proposals are private to their session');

    assert.equal(core.storefrontWithdrawListing('stranger', proposal.id).error_code, 'listing_proposal_not_found');
    const withdrawn = core.storefrontWithdrawListing('seller', proposal.id);
    assert.equal(withdrawn.ok, true);
    assert.equal(withdrawn.already_withdrawn, false);
    assert.equal(withdrawn.proposal.status, 'withdrawn');
    assert.equal(core.storefrontWithdrawListing('seller', proposal.id).already_withdrawn, true);
    const again = core.storefrontProposeListing('seller', { ...input, idempotency_key: 'listing-core-0003', asking_price_minor: 1800 });
    assert.equal(again.ok, true, 'after withdrawing, the Card can be proposed again');
    assert.equal(core.storefrontListingProposals('seller').proposals.length, 2);

    assert.equal(commerceSnapshot(core, 'seller', product.product_id), before);
    const events = core.storefrontEvents({ limit: 200 }).events.filter(event => event.event_type.startsWith('listing_'));
    assert.deepEqual(events.map(event => event.event_type).sort(), ['listing_proposed', 'listing_proposed', 'listing_withdrawn']);
    assert.ok(core.storefrontContract().event_types.includes('listing_proposed'));
  } finally { core.close(); }
});

test('A listing proposal is refused without ownership, a sane price, a seller or a key', () => {
  const { core, product } = coreWithOwnedCard('refusals', 'seller');
  try {
    const other = core.storefrontCatalog({ stock_state: 'in_stock', limit: 24 }).products.find(item => item.product_id !== product.product_id);
    const good = { product_id: product.product_id, asking_price_minor: 2500, seller: { display_name: 'Cave Visitor' }, idempotency_key: 'listing-refusal-0001' };
    assert.equal(core.storefrontProposeListing('seller', { ...good, product_id: other.product_id }).error_code, 'listing_requires_ownership');
    assert.equal(core.storefrontProposeListing('stranger', good).error_code, 'listing_requires_ownership');
    assert.equal(core.storefrontProposeListing('seller', { ...good, product_id: 'hapa-card:missing' }).error_code, 'listing_requires_ownership');
    for (const asking_price_minor of [0, 99, -5, 10_000_001, 12.5, '2500', null, undefined]) assert.equal(core.storefrontProposeListing('seller', { ...good, asking_price_minor }).error_code, 'listing_price_invalid');
    assert.equal(core.storefrontProposeListing('seller', { ...good, currency: 'EUR' }).error_code, 'listing_currency_invalid');
    assert.equal(core.storefrontProposeListing('seller', { ...good, seller: { display_name: '  ' } }).error_code, 'listing_seller_required');
    assert.equal(core.storefrontProposeListing('seller', { ...good, seller: undefined }).error_code, 'listing_seller_required');
    assert.equal(core.storefrontProposeListing('seller', { ...good, idempotency_key: 'short' }).error_code, 'listing_idempotency_key_required');
    assert.deepEqual(core.storefrontListingProposals('seller').proposals, [], 'a refusal records nothing');
    assert.equal(core.storefrontProposeListing('seller', good).ok, true);
  } finally { core.close(); }
});

test('Listing proposals are served over the authenticated loopback API', async () => {
  const options = fixtureOptions('http');
  const sessionKey = 'seller-http';
  const handle = await startServer({ ...options, port: 0 });
  try {
    const core = handle.core;
    assert.equal(core.importHapaCardCatalog({ actor: 'listing-test' }).ok, true);
    const product = core.storefrontCatalog({ stock_state: 'in_stock', limit: 24 }).products.find(item => item.inventory.available > 0 && item.offers.some(offer => offer.offer_type === 'individual_license'));
    const offer = product.offers.find(item => item.offer_type === 'individual_license');
    core.storefrontCart(sessionKey, { action: 'add', product_id: product.product_id, offer_id: offer.offer_id, quantity: 1 });
    assert.equal(core.storefrontPlaceOrder(sessionKey, { idempotency_key: 'order-http', buyer, payment_scenario: 'success' }).ok, true);
    const call = async (route, body, token = options.token) => {
      const response = await fetch(handle.url + route, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: response.status, body: await response.json() };
    };
    assert.equal((await call('/v1/storefront/listing-proposals?session_key=' + sessionKey, undefined, 'wrong')).status, 401);
    const made = await call('/v1/storefront/listing-proposals', { session_key: sessionKey, product_id: product.product_id, asking_price_minor: 1500, seller: { display_name: 'Cave Visitor' }, idempotency_key: 'listing-http-0001' });
    assert.equal(made.status, 200);
    assert.equal(made.body.proposal.status, 'proposed');
    assert.equal((await call('/v1/storefront/listing-proposals', { session_key: sessionKey, product_id: product.product_id, asking_price_minor: 1500, seller: { display_name: 'Cave Visitor' }, idempotency_key: 'listing-http-0002' })).status, 409);
    assert.equal((await call('/v1/storefront/listing-proposals', { session_key: 'nobody', product_id: product.product_id, asking_price_minor: 1500, seller: { display_name: 'X' }, idempotency_key: 'listing-http-0003' })).status, 422);
    const listed = await call('/v1/storefront/listing-proposals?session_key=' + sessionKey);
    assert.equal(listed.body.proposals.length, 1);
    assert.equal((await call(`/v1/storefront/listing-proposals/${encodeURIComponent('storefront_listing_proposal_missing')}/withdraw`, { session_key: sessionKey })).status, 404);
    const withdrawn = await call(`/v1/storefront/listing-proposals/${encodeURIComponent(made.body.proposal.id)}/withdraw`, { session_key: sessionKey });
    assert.equal(withdrawn.status, 200);
    assert.equal(withdrawn.body.proposal.status, 'withdrawn');
    assert.equal((await call('/v1/storefront/owned?session_key=' + sessionKey)).body.items.length, 1, 'the seller still owns the Card');
  } finally { handle.server.closeAllConnections?.(); handle.server.close(); handle.core.close(); }
});
