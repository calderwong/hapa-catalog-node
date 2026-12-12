import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCore } from '../src/catalog-core.mjs';
import { startServer } from '../src/server.mjs';

const root = new URL('..', import.meta.url).pathname;

function fixtureOptions(label) {
  const temp = mkdtempSync(join(tmpdir(), `hapa-storefront-${label}-`));
  return { root: process.env.HAPA_CATALOG_TEST_ROOT || root, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), dbPath: join(temp, 'data', 'catalog.db'), token: `token-${label}` };
}

test('Storefront projects source-backed Cards and completes an idempotent zero-write test order', () => {
  const options = fixtureOptions('core');
  const core = createCore(options);
  try {
    const imported = core.importHapaCardCatalog({ actor: 'storefront-test' });
    assert.equal(imported.ok, true);
    const contract = core.storefrontContract();
    assert.equal(contract.ok, true);
    assert.equal(contract.schema_version, 'hapa.storefront.v2');
    assert.equal(contract.payment_mode, 'deterministic_test_provider');
    assert.equal(contract.external_writes, 0);
    assert.equal(contract.limits.cart_lines, 24);
    assert.equal(contract.limits.compare_items, 4);
    assert.equal(contract.limits.recent_items, 20);
    assert.ok(contract.event_types.includes('recommendation_impression'));
    assert.ok(contract.event_types.includes('receipt_viewed'));
    assert.equal(imported.media_readiness.totals.unresolved, 0);
    assert.equal(imported.media_readiness.totals.accessible, imported.media_readiness.totals.registered);

    const catalogStarted = performance.now();
    const catalog = core.storefrontCatalog({ stock_state: 'in_stock', limit: 24 });
    assert.ok(performance.now() - catalogStarted < 1500, 'Storefront catalog projection exceeded the local 1.5s budget.');
    assert.ok(catalog.products.length > 4);
    const product = catalog.products.find(item => item.inventory.available > 0 && item.offers.length > 0);
    assert.ok(product);
    assert.equal(JSON.stringify(product).includes('source_path'), false);
    assert.match(product.primary_media?.url || '', /^\/v1\/storefront\/media\//);
    const finalPage = core.storefrontCatalog({ stock_state: 'in_stock', offset: 500, limit: 24 });
    assert.ok(finalPage.products.length > 0, 'Full-catalog discovery must not stop at the first 500 products.');
    const predictive = core.storefrontPredictiveSearch({ query: product.name.slice(0,-1), limit: 5 });
    assert.ok(predictive.products.some(item => item.product_id === product.product_id));
    assert.equal(core.storefrontHydrateProducts([product.product_id]).products[0].product_id, product.product_id);
    assert.ok(core.storefrontConstellation(product.product_id, 'buyer-core').nodes.length > 1);

    const detail = core.storefrontProduct(product.product_id, 'buyer-core');
    assert.equal(detail.ok, true);
    assert.equal(detail.product.product_id, product.product_id);
    assert.ok(detail.recommendations.length > 0);
    assert.equal(detail.recommendations.some(item => item.product_id === product.product_id), false);
    assert.ok(detail.recommendations.every(item => item.recommendation.reasons.length > 0));

    for (const candidate of catalog.products.slice(0, 5)) core.storefrontCollection('buyer-core', 'compare_items', { action: 'add', product_id: candidate.product_id });
    assert.equal(core.storefrontSession('buyer-core').session.compare_items.length, 4);

    const offer = detail.product.offers[0];
    assert.deepEqual(Object.keys(offer.party_truth.roles), ['brand','manufacturer','distributor','seller']);
    assert.equal(offer.party_truth.roles.seller.state, 'known');
    assert.equal(offer.party_truth.rights_owner.state, 'known');
    assert.equal(offer.party_truth.source_authorship.state, 'known');
    assert.equal(offer.party_truth.eligibility.state, 'eligible');
    const cart = core.storefrontCart('buyer-core', { action: 'add', product_id: product.product_id, offer_id: offer.offer_id, quantity: 1 });
    assert.equal(cart.ok, true);
    assert.equal(cart.quote.ok, true);
    assert.equal(cart.quote.lines.length, 1);
    assert.equal(cart.quote.external_writes, 0);
    assert.deepEqual(cart.quote.lines[0].party_truth.roles, offer.party_truth.roles);
    assert.equal(core.storefrontSession('buyer-core').session.holds.length, 1);

    const invalidCheckout = core.storefrontCheckout('buyer-core', { display_name: '', email: 'bad', accepted_test_terms: false });
    assert.equal(invalidCheckout.ok, false);
    assert.equal(invalidCheckout.checkout.errors.length, 3);

    const buyer = { display_name: 'Test Collector', email: 'collector@example.test', region: 'US-CA', accepted_test_terms: true };
    const decline = core.storefrontPlaceOrder('buyer-core', { idempotency_key: 'order-core-decline', buyer, payment_scenario: 'declined' });
    assert.equal(decline.ok, false);
    assert.equal(decline.external_writes, 0);
    assert.equal(core.storefrontSession('buyer-core').session.cart.length, 1);

    const placed = core.storefrontPlaceOrder('buyer-core', { idempotency_key: 'order-core-success', buyer, payment_scenario: 'success' });
    assert.equal(placed.ok, true);
    assert.equal(placed.order.status, 'completed');
    assert.equal(placed.order.payment.mode, 'test');
    assert.equal(placed.order.payment.external_writes, 0);
    assert.equal(placed.order.lines[0].party_truth.immutable_snapshot, true);
    assert.deepEqual(placed.entitlements[0].party_truth, placed.order.lines[0].party_truth);
    assert.ok(placed.entitlements.length > 0);
    assert.ok(placed.entitlements[0].media_manifest.length > 0);
    assert.equal(placed.entitlements[0].media_manifest.length, detail.product.inventory.licenseable);
    const entitledMedia = placed.entitlements[0].media_manifest[0];
    assert.equal(core.storefrontMedia(entitledMedia.media_id, { variant: 'original', session_key: 'buyer-core' }).ok, true);
    assert.equal(core.storefrontMedia(entitledMedia.media_id, { variant: 'original', session_key: 'buyer-stranger' }).error_code, 'storefront_media_entitlement_required');
    assert.equal(core.storefrontSession('buyer-core').session.cart.length, 0);

    const replay = core.storefrontPlaceOrder('buyer-core', { idempotency_key: 'order-core-success', buyer, payment_scenario: 'success' });
    assert.equal(replay.ok, true);
    assert.equal(replay.idempotent_replay, true);
    assert.equal(replay.order.id, placed.order.id);
    const collision = core.storefrontPlaceOrder('buyer-stranger', { idempotency_key: 'order-core-success', buyer, payment_scenario: 'success' });
    assert.equal(collision.error_code, 'idempotency_key_owner_conflict');
    assert.equal(core.storefrontOrders('buyer-core').orders.length, 1);
    assert.equal(core.storefrontOrder(placed.order.id, 'buyer-core').entitlements.length, placed.entitlements.length);
    const eventTypes = new Set(core.storefrontEvents({ limit: 100 }).events.map(event => event.event_type));
    assert.ok(eventTypes.has('recommendation_impression'));
    assert.ok(eventTypes.has('order_completed'));
    assert.ok(eventTypes.has('receipt_viewed'));
  } finally {
    core.close();
  }
});

test('Storefront API exposes catalog, session, cart, checkout, order, and receipt parity', async () => {
  const options = fixtureOptions('api');
  const handle = await startServer({ ...options, port: 0 });
  const headers = { Authorization: `Bearer ${options.token}`, 'Content-Type': 'application/json' };
  try {
    assert.equal(handle.core.importHapaCardCatalog({ actor: 'storefront-api-test' }).ok, true);
    const contract = await fetch(`${handle.url}/v1/storefront/contract`, { headers }).then(response => response.json());
    assert.equal(contract.external_writes, 0);
    const catalog = await fetch(`${handle.url}/v1/storefront/catalog?stock_state=in_stock&limit=8`, { headers }).then(response => response.json());
    assert.ok(catalog.products.length > 0);
    const product = catalog.products[0];
    const detail = await fetch(`${handle.url}/v1/storefront/products/${encodeURIComponent(product.product_id)}?session_key=buyer-api`, { headers }).then(response => response.json());
    assert.ok(detail.product.primary_media);
    const mediaResponse = await fetch(`${handle.url}${detail.product.primary_media.url}`, { headers });
    assert.equal(mediaResponse.status, 200);
    assert.match(mediaResponse.headers.get('content-type') || '', /image|video|model/);
    const headResponse = await fetch(`${handle.url}${detail.product.primary_media.url}`, { method: 'HEAD', headers });
    assert.equal(headResponse.status, 200);
    assert.ok(Number(headResponse.headers.get('content-length')) > 0);
    const rangeResponse = await fetch(`${handle.url}${detail.product.primary_media.url}`, { headers: { ...headers, Range: 'bytes=0-31' } });
    assert.equal(rangeResponse.status, 206);
    assert.equal((await rangeResponse.arrayBuffer()).byteLength, 32);
    const originalBeforePurchase = await fetch(`${handle.url}/v1/storefront/media/${encodeURIComponent(detail.product.primary_media.media_id)}?variant=original&session_key=buyer-api`, { headers });
    assert.equal(originalBeforePurchase.status, 403);
    const offer = detail.product.offers[0];
    const cart = await fetch(`${handle.url}/v1/storefront/cart`, { method: 'POST', headers, body: JSON.stringify({ session_key: 'buyer-api', action: 'add', product_id: product.product_id, offer_id: offer.offer_id, quantity: 1 }) }).then(response => response.json());
    assert.equal(cart.quote.ok, true);
    const buyer = { display_name: 'API Collector', email: 'api@example.test', region: 'OTHER', accepted_test_terms: true };
    const checkout = await fetch(`${handle.url}/v1/storefront/checkout`, { method: 'POST', headers, body: JSON.stringify({ session_key: 'buyer-api', buyer }) }).then(response => response.json());
    assert.equal(checkout.ok, true);
    const order = await fetch(`${handle.url}/v1/storefront/orders`, { method: 'POST', headers, body: JSON.stringify({ session_key: 'buyer-api', idempotency_key: 'api-order-1', buyer, payment_scenario: 'success' }) }).then(response => response.json());
    assert.equal(order.ok, true);
    assert.equal(order.order.totals.tax_minor, 0);
    const receipt = await fetch(`${handle.url}/v1/storefront/orders/${encodeURIComponent(order.order.id)}?session_key=buyer-api`, { headers }).then(response => response.json());
    assert.equal(receipt.order.id, order.order.id);
    assert.ok(receipt.entitlements.length > 0);
    assert.equal(receipt.order.lines[0].party_truth.immutable_snapshot, true);
    assert.deepEqual(receipt.entitlements[0].party_truth, receipt.order.lines[0].party_truth);
    const originalAfterPurchase = await fetch(`${handle.url}/v1/storefront/media/${encodeURIComponent(receipt.entitlements[0].media_manifest[0].media_id)}?variant=original&session_key=buyer-api`, { headers });
    assert.equal(originalAfterPurchase.status, 200);
    const session = await fetch(`${handle.url}/v1/storefront/session?session_key=buyer-api`, { headers }).then(response => response.json());
    assert.equal(session.session.cart.length, 0);
  } finally {
    handle.server.closeAllConnections?.();
    handle.server.close();
    handle.core.close();
  }
});

test('Storefront CLI and static showcase preserve the same zero-write truth boundary', () => {
  const temp = mkdtempSync(join(tmpdir(), 'hapa-storefront-cli-'));
  const cli = spawnSync(process.execPath, ['bin/hapa-catalog.mjs', 'storefront', 'contract'], {
    cwd: root,
    env: { ...process.env, HAPA_CATALOG_STATE_ROOT: temp, NODE_NO_WARNINGS: '1' },
    encoding: 'utf8'
  });
  assert.equal(cli.status, 0, cli.stderr);
  const contract = JSON.parse(cli.stdout);
  assert.equal(contract.payment_mode, 'deterministic_test_provider');
  assert.equal(contract.external_writes, 0);
  const staticShowcase = readFileSync(join(root, 'docs', 'storefront.html'), 'utf8');
  assert.match(staticShowcase, /STATIC ATELIER/i);
  assert.match(staticShowcase, /read-only showcase/i);
  assert.match(staticShowcase, /zero writes/i);
  assert.doesNotMatch(staticShowcase, /data-sf-action|\/v1\/storefront\/orders/);
});
