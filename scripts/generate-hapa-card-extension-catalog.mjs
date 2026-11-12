#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { combinedSourceSummary } from '../src/domains/hapa-card-source-adapters.mjs';
import {
  readAvatarBuilderSongCardCatalog,
  readAvatarBuilderTarotCardCatalog,
  SONG_SOURCE_FAMILY,
  TAROT_SOURCE_FAMILY
} from '../src/domains/hapa-tarot-song-source-adapter.mjs';
import {
  buildFixtureOffers,
  buildHapaProtocolEntityGraph,
  buildProductGroups,
  REQUIRED_OFFER_ROLES,
  THE_HAPA_PROTOCOL_ENTITY_ID
} from '../src/domains/hapa-card-commerce.mjs';
import { validateCatalog, writeCatalogAtomically } from './generate-hapa-card-catalog.mjs';

export const TAROT_SONG_EXTENSION_ID = 'avatar-builder-tarot-song';
export const TAROT_SONG_EXTENSION_DIR = 'data/generated/hapa-card-catalog-tarot-song';
export const PLATOS_PRAWN_SHOP_COLLECTION_ID = 'collection:platos-prawn-shop';
const PLATOS_PRAWN_SHOP_DECISION = 'calder-decision-2026-11-11:platos-prawn-shop:stock-echo-song-and-tarot-cards';

function flag(name, fallback = null) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || true : fallback;
}

function json(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

/** The shop stocks every Tarot and song Card that has at least one registered media record. */
function platosPrawnShopCollection(products, inventory) {
  const unitsByProduct = new Map(inventory.map(record => [record.pool.product_id, record.pool.total_units]));
  return {
    schema_version: 'hapa.card-product-group.v1',
    group_id: PLATOS_PRAWN_SHOP_COLLECTION_ID,
    label: "Plato's Prawn Shop",
    group_type: 'collection',
    status: 'active',
    memberships: products
      .map(record => record.product.product_id)
      .filter(productId => Number(unitsByProduct.get(productId) || 0) > 0)
      .sort()
      .map(productId => ({
        product_id: productId,
        reason: "Stocked by Plato's Prawn Shop: Echo song Cards and Tarot Cards with registered media",
        provenance: { truth_status: 'curated', source: PLATOS_PRAWN_SHOP_DECISION }
      })),
    provenance: { truth_status: 'curated', source: PLATOS_PRAWN_SHOP_DECISION }
  };
}

/**
 * Generate the Tarot and song extension catalog.
 *
 * It adds products to the base catalog; it never restates or replaces base products. Its census is
 * reconciled against the sum of its own source summaries, because these sources are live libraries
 * with no accepted fixed census.
 */
export function generateTarotSongExtensionCatalog(options = {}) {
  const tarot = readAvatarBuilderTarotCardCatalog(options);
  const song = readAvatarBuilderSongCardCatalog(options);
  const products = [...tarot.products, ...song.products].sort((a, b) => a.product.product_id.localeCompare(b.product.product_id));
  const inventory = [...tarot.inventory, ...song.inventory].sort((a, b) => a.pool.product_id.localeCompare(b.pool.product_id));
  const quarantine = [...tarot.quarantine, ...song.quarantine].sort((a, b) => a.quarantine_id.localeCompare(b.quarantine_id));
  const offers = buildFixtureOffers(products, inventory);
  const parties = buildHapaProtocolEntityGraph(products, offers);
  const collection = platosPrawnShopCollection(products, inventory);
  const groups = [...buildProductGroups(products, inventory), collection].sort((a, b) => a.group_id.localeCompare(b.group_id));
  const sourceSummary = combinedSourceSummary(tarot, song);
  const catalog = { products, inventory, quarantine, offers, parties, groups };
  const { total: mediaUnits, ...buckets } = sourceSummary.accepted_media;
  const validation = validateCatalog(catalog, { products: sourceSummary.products, media_units: mediaUnits, buckets, quarantine: sourceSummary.quarantined_media });
  const foreign = products.filter(record => ![TAROT_SOURCE_FAMILY, SONG_SOURCE_FAMILY].includes(record.product.source_family));
  if (foreign.length) validation.errors.push('Extension catalog contains a product outside its Tarot and song source families.');
  validation.ok = validation.errors.length === 0;
  if (!validation.ok) throw new Error(`Extension catalog validation failed: ${validation.errors.join(' | ')}`);

  const summary = {
    schema_version: 'hapa.card-commerce-catalog-summary.v1',
    catalog_profile: 'extension',
    extension_id: TAROT_SONG_EXTENSION_ID,
    extends_catalog: 'hapa-card-catalog',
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
    curated_collections: [{ group_id: collection.group_id, label: collection.label, product_count: collection.memberships.length, decision_ref: PLATOS_PRAWN_SHOP_DECISION }],
    source_summaries: {
      [TAROT_SOURCE_FAMILY]: tarot.summary,
      [SONG_SOURCE_FAMILY]: song.summary
    }
  };
  return { ...catalog, summary, validation };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const outputDir = flag('--out-dir', TAROT_SONG_EXTENSION_DIR);
  try {
    const catalog = generateTarotSongExtensionCatalog();
    const write = writeCatalogAtomically(catalog, outputDir);
    const persistedManifest = JSON.parse(readFileSync(join(write.output_dir, 'manifest.json'), 'utf8'));
    process.stdout.write(json({ ok: true, output_dir: write.output_dir, summary: catalog.summary, manifest: persistedManifest }));
  } catch (error) {
    process.stderr.write(json({ ok: false, error: error.message, output_dir: resolve(String(outputDir)), accepted_artifact_replaced: false }));
    process.exitCode = 1;
  }
}
