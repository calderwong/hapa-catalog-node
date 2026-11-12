#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import {
  combinedSourceSummary,
  readAvatarBuilderCardCatalog,
  readDevProtoCardCatalog
} from '../src/domains/hapa-card-source-adapters.mjs';
import {
  buildFixtureOffers,
  buildHapaProtocolEntityGraph,
  buildProductGroups,
  REQUIRED_OFFER_ROLES,
  THE_HAPA_PROTOCOL_ENTITY_ID
} from '../src/domains/hapa-card-commerce.mjs';

function flag(name, fallback = null) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || true : fallback;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function uniqueCount(values) {
  return new Set(values).size;
}

/** The media and product census accepted for the base catalog on 2026-07-10. */
export const ACCEPTED_BASE_CENSUS = Object.freeze({
  products: 2021,
  media_units: 7915,
  buckets: Object.freeze({ image: 4506, video: 3408, model: 1, audio: 0, document: 0, other: 0 }),
  quarantine: 2
});

const count = value => Number(value).toLocaleString('en-US');

/**
 * Check a generated catalog's internal contracts and reconcile it against an expected census.
 * The base catalog reconciles against the accepted census; an extension catalog passes the census
 * summed from its own source summaries.
 */
export function validateCatalog(catalog, expected = ACCEPTED_BASE_CENSUS) {
  const errors = [];
  const products = catalog.products;
  const inventory = catalog.inventory;
  const offers = catalog.offers;
  const parties = catalog.parties;
  const groups = catalog.groups;
  const productIds = new Set(products.map(record => record.product.product_id));
  const skuIds = new Set(products.map(record => record.sku.sku_id));
  const poolByProduct = new Map(inventory.map(record => [record.pool.product_id, record.pool]));

  if (products.length !== expected.products || productIds.size !== expected.products || skuIds.size !== expected.products) errors.push(`Expected ${count(expected.products)} unique products and SKUs.`);
  if (inventory.length !== products.length) errors.push('Every product must have one inventory pool.');
  if (offers.length !== products.length * 2) errors.push('Every product must have exactly two seed offers.');
  if (uniqueCount(offers.map(offer => offer.offer_id)) !== offers.length) errors.push('Offer IDs must be unique.');
  if (parties.entities.length !== 1 || parties.entities[0]?.entity_id !== THE_HAPA_PROTOCOL_ENTITY_ID) errors.push('The seed entity graph must contain The Hapa Protocol exactly once.');
  if (parties.product_rights.length !== products.length) errors.push('Every product must have one seed rights-owner record.');
  if (parties.offer_party_assignments.length !== offers.length * REQUIRED_OFFER_ROLES.length) errors.push('Every offer must have four commercial party assignments.');

  const offerCountByProduct = new Map();
  for (const offer of offers) {
    offerCountByProduct.set(offer.product_id, (offerCountByProduct.get(offer.product_id) || 0) + 1);
    if (!productIds.has(offer.product_id) || !skuIds.has(offer.sku_id)) errors.push(`Offer ${offer.offer_id} has an unresolved product or SKU.`);
    const pool = poolByProduct.get(offer.product_id);
    if (!pool || pool.pool_id !== offer.inventory.pool_id) errors.push(`Offer ${offer.offer_id} has an unresolved inventory pool.`);
    if (pool && pool.total_units !== offer.inventory.available_units) errors.push(`Offer ${offer.offer_id} inventory cache does not match its product pool.`);
    if (offer.price.truth_status !== 'fixture_reference' || !Number.isInteger(offer.price.amount_minor)) errors.push(`Offer ${offer.offer_id} has invalid fixture money.`);
  }
  if ([...productIds].some(id => offerCountByProduct.get(id) !== 2)) errors.push('At least one product does not have exactly two offers.');

  const assignmentById = new Map(parties.offer_party_assignments.map(item => [item.assignment_id, item]));
  for (const offer of offers) {
    for (const role of REQUIRED_OFFER_ROLES) {
      const assignment = assignmentById.get(offer.party_assignment_ids[role]);
      if (!assignment || assignment.offer_id !== offer.offer_id || assignment.role !== role || assignment.entity_id !== THE_HAPA_PROTOCOL_ENTITY_ID) {
        errors.push(`Offer ${offer.offer_id} does not resolve default ${role}.`);
      }
    }
  }

  const portfolioBuckets = { image: 0, video: 0, model: 0, audio: 0, document: 0, other: 0 };
  let portfolioTotal = 0;
  const mediaUnitIds = new Set();
  for (const record of inventory) {
    if (!productIds.has(record.pool.product_id)) errors.push(`Pool ${record.pool.pool_id} has an unresolved product.`);
    const bucketTotal = Object.values(record.pool.buckets).reduce((sum, value) => sum + value, 0);
    if (bucketTotal !== record.pool.total_units || record.units.length !== record.pool.total_units) errors.push(`Pool ${record.pool.pool_id} does not reconcile.`);
    for (const [type, count] of Object.entries(record.pool.buckets)) portfolioBuckets[type] += count;
    portfolioTotal += record.pool.total_units;
    for (const unit of record.units) {
      if (mediaUnitIds.has(unit.media_unit_id)) errors.push(`Duplicate media unit ${unit.media_unit_id}.`);
      mediaUnitIds.add(unit.media_unit_id);
    }
  }
  if (portfolioTotal !== expected.media_units || mediaUnitIds.size !== expected.media_units) errors.push(`Expected ${count(expected.media_units)} accepted and unique media units.`);
  if (Object.keys(portfolioBuckets).some(type => portfolioBuckets[type] !== Number(expected.buckets[type] || 0))) errors.push('Portfolio media buckets do not match the accepted census.');
  if (catalog.quarantine.length !== expected.quarantine) errors.push(expected.quarantine === 2 ? 'Expected two preserved source quarantine records.' : `Expected ${count(expected.quarantine)} preserved source quarantine records.`);

  const groupIds = new Set();
  const groupedProducts = new Set();
  for (const group of groups) {
    if (groupIds.has(group.group_id)) errors.push(`Duplicate group ${group.group_id}.`);
    groupIds.add(group.group_id);
    for (const membership of group.memberships) {
      if (!productIds.has(membership.product_id)) errors.push(`Group ${group.group_id} has an unresolved product.`);
      groupedProducts.add(membership.product_id);
    }
  }
  if (groupedProducts.size !== products.length) errors.push('Every product must belong to at least one group.');

  return { ok: errors.length === 0, errors, portfolioBuckets, portfolioTotal, uniqueMediaUnits: mediaUnitIds.size };
}

export function generateCatalog() {
  const devProto = readDevProtoCardCatalog();
  const avatarBuilder = readAvatarBuilderCardCatalog();
  const products = [...devProto.products, ...avatarBuilder.products].sort((a, b) => a.product.product_id.localeCompare(b.product.product_id));
  const inventory = [...devProto.inventory, ...avatarBuilder.inventory].sort((a, b) => a.pool.product_id.localeCompare(b.pool.product_id));
  const quarantine = [...devProto.quarantine, ...avatarBuilder.quarantine].sort((a, b) => a.quarantine_id.localeCompare(b.quarantine_id));
  const offers = buildFixtureOffers(products, inventory);
  const parties = buildHapaProtocolEntityGraph(products, offers);
  const groups = buildProductGroups(products, inventory);
  const sourceSummary = combinedSourceSummary(devProto, avatarBuilder);
  const catalog = { products, inventory, quarantine, offers, parties, groups };
  const validation = validateCatalog(catalog);
  if (!validation.ok) throw new Error(`Catalog validation failed: ${validation.errors.join(' | ')}`);

  const summary = {
    schema_version: 'hapa.card-commerce-catalog-summary.v1',
    truth_status: 'source_backed_products_with_fixture_reference_offers',
    product_count: products.length,
    sku_count: products.length,
    offer_count: offers.length,
    offers_per_product: 2,
    entity_count: parties.entities.length,
    product_right_count: parties.product_rights.length,
    offer_party_assignment_count: parties.offer_party_assignments.length,
    group_count: groups.length,
    products_with_inventory: sourceSummary.products_with_inventory,
    zero_inventory_products: sourceSummary.zero_inventory_products,
    accepted_media_inventory: sourceSummary.accepted_media,
    quarantined_media_count: quarantine.length,
    default_entity_id: THE_HAPA_PROTOCOL_ENTITY_ID,
    required_offer_roles: [...REQUIRED_OFFER_ROLES],
    price_truth_status: 'fixture_reference',
    source_mutations: 0,
    human_gate_project_blockers: 0,
    source_summaries: {
      hapa_dev_proto: devProto.summary,
      hapa_avatar_builder: avatarBuilder.summary
    }
  };
  return { ...catalog, summary, validation };
}

export function writeCatalogAtomically(catalog, outputDir) {
  const finalDir = resolve(outputDir);
  const parentDir = dirname(finalDir);
  const tempDir = join(parentDir, `.${basename(finalDir)}.tmp-${process.pid}-${randomUUID()}`);
  const backupDir = join(parentDir, `.${basename(finalDir)}.backup-${process.pid}-${randomUUID()}`);
  mkdirSync(parentDir, { recursive: true });
  mkdirSync(tempDir, { recursive: false });
  let backedUp = false;
  try {
    const artifacts = {
      'products.json': { schema_version: 'hapa.card-catalog-products.v1', products: catalog.products },
      'offers.json': { schema_version: 'hapa.card-commerce-offers.v1', offers: catalog.offers },
      'parties.json': catalog.parties,
      'inventory.json': { schema_version: 'hapa.card-media-inventory-portfolio.v1', inventory: catalog.inventory },
      'groups.json': { schema_version: 'hapa.card-product-groups.v1', groups: catalog.groups },
      'quarantine.json': { schema_version: 'hapa.card-media-quarantine.v1', quarantine: catalog.quarantine },
      'summary.json': catalog.summary,
      'validation.json': catalog.validation
    };
    const manifestEntries = [];
    for (const name of Object.keys(artifacts).sort()) {
      const content = json(artifacts[name]);
      writeFileSync(join(tempDir, name), content, 'utf8');
      manifestEntries.push({ file: name, bytes: Buffer.byteLength(content), sha256: sha256(content) });
    }
    const manifest = {
      schema_version: 'hapa.card-commerce-catalog-manifest.v1',
      truth_status: catalog.summary.truth_status,
      deterministic_content: true,
      artifacts: manifestEntries
    };
    writeFileSync(join(tempDir, 'manifest.json'), json(manifest), 'utf8');

    if (existsSync(finalDir)) {
      renameSync(finalDir, backupDir);
      backedUp = true;
    }
    renameSync(tempDir, finalDir);
    if (backedUp) rmSync(backupDir, { recursive: true, force: true });
    return { output_dir: finalDir, manifest };
  } catch (error) {
    rmSync(tempDir, { recursive: true, force: true });
    if (backedUp && !existsSync(finalDir) && existsSync(backupDir)) renameSync(backupDir, finalDir);
    throw error;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const outputDir = flag('--out-dir', 'data/generated/hapa-card-catalog');
  try {
    const catalog = generateCatalog();
    const write = writeCatalogAtomically(catalog, outputDir);
    const persistedManifest = JSON.parse(readFileSync(join(write.output_dir, 'manifest.json'), 'utf8'));
    process.stdout.write(json({ ok: true, output_dir: write.output_dir, summary: catalog.summary, manifest: persistedManifest }));
  } catch (error) {
    process.stderr.write(json({
      ok: false,
      error: error.message,
      output_dir: resolve(String(outputDir)),
      accepted_artifact_replaced: false
    }));
    process.exitCode = 1;
  }
}
