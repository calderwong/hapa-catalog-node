import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CatalogStore } from '../src/store.mjs';
import { createCore } from '../src/catalog-core.mjs';
import { importGeneratedHapaCardCatalog, isExtensionCatalog, loadGeneratedHapaCardCatalog, validateGeneratedHapaCardCatalog } from '../src/domains/hapa-card-catalog-import.mjs';
import { searchHapaCardCatalog } from '../src/domains/hapa-card-catalog-query.mjs';
import { createStorefrontDomain } from '../src/domains/storefront.mjs';
import { readAvatarBuilderSongCardCatalog, readAvatarBuilderTarotCardCatalog } from '../src/domains/hapa-tarot-song-source-adapter.mjs';
import { writeCatalogAtomically } from '../scripts/generate-hapa-card-catalog.mjs';
import { generateTarotSongExtensionCatalog, PLATOS_PRAWN_SHOP_COLLECTION_ID } from '../scripts/generate-hapa-card-extension-catalog.mjs';

const PRIVATE_LYRIC = 'never-emit-this-lyric-line';
const PRIVATE_NOTE = 'never-emit-this-prompt-note';

/** A small Tarot and song library on disk, shaped like Hapa Avatar Builder's stores. */
function fixtureLibrary() {
  const root = mkdtempSync(join(tmpdir(), 'hcat-tarot-song-'));
  const data = join(root, 'data');
  const songDir = join(root, 'library', '001 - River Song - abc123');
  mkdirSync(join(data, 'media'), { recursive: true });
  mkdirSync(songDir, { recursive: true });
  const facePath = join(data, 'media', 'tower-face.png');
  writeFileSync(facePath, 'png-bytes');
  writeFileSync(join(data, 'media', 'river-art.png'), 'png-bytes');
  writeFileSync(join(songDir, 'song.mp3'), 'mp3-bytes');
  writeFileSync(join(songDir, 'cover.jpeg'), 'jpeg-bytes');

  const asset = (id, uri, extra = {}) => ({ id, name: `${id} face`, uri, type: 'image', requirementId: 'tarot_card', tags: ['tarot-card'], metadata: { tarotMediaRole: 'primary_image', ...extra } });
  const tarotStorePath = join(data, 'tarot-store.json');
  writeFileSync(tarotStorePath, JSON.stringify({
    schemaVersion: 'hapa.tarot-library.v1',
    decks: [{ id: 'hapa-tarot', title: 'Hapa Tarot Deck' }],
    sets: [{ id: 'hapa-core-set', title: 'Hapa Core Set' }],
    cards: [
      { schemaVersion: 'hapa.tarot-card.v1', id: 'the-tower', title: 'The Tower', slug: 'the-tower', cardType: 'oracle_card', status: 'draft', keywords: ['Upheaval'], meaning: 'What was built on sand comes down.', promptNotes: PRIVATE_NOTE, deckIds: ['hapa-tarot'], setIds: ['hapa-core-set'], primaryAssetId: 'the-tower-face', asset: asset('the-tower-face', facePath), assets: [asset('the-tower-face', facePath), asset('the-tower-alt', '/media/tower-alt.png')], enrichment: { status: 'enriched', ocrText: PRIVATE_NOTE }, createdAt: '2026-07-21T04:55:37.581Z' },
      { schemaVersion: 'hapa.tarot-card.v1', id: 'the-gate', title: 'The Gate', cardType: 'reference_card', status: 'intake', meaning: `Stored at /Users/someone/private/gate.md`, enrichment: { symbolicSummary: 'A door that remembers.' }, assets: [asset('the-gate-face', 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E')] },
      { schemaVersion: 'hapa.tarot-card.v1', id: 'the-blank', title: 'The Blank', cardType: 'oracle_card', status: 'draft', assets: [] }
    ]
  }));

  const songStorePath = join(data, 'hapa-songs-store.json');
  writeFileSync(songStorePath, JSON.stringify({
    schemaVersion: 'hapa.songs.store.v1',
    songs: [
      {
        schemaVersion: 'hapa.song-card.v1', id: 'song-river', cardId: 'song-river', songId: 'river', albumId: 'dear-papa-album', albumTitle: 'Dear Papa', trackNumber: 1, title: 'River Song',
        authorship: { author: 'Calder', rightsStatus: 'operator_authored_hapa_creative_commons' }, status: 'active', lyrics: PRIVATE_LYRIC, lyricTimings: [{ text: PRIVATE_LYRIC }],
        lore: { summary: 'A river teaches patience.', mood: 'calm', mediaPrompts: [{ prompt: PRIVATE_NOTE }] },
        performancePerspective: { teamId: 'blue-team', avatarId: 'avatar-2', avatarName: 'Blue' },
        audio: { mp3Path: join(songDir, 'song.mp3'), localPath: join(songDir, 'song.mp3'), mp3Uri: '/api/song-registry/audio/track-1', coverUri: '/api/song-registry/covers/track-1', registryTrackId: 'track-1', duration: 200 },
        media: [
          { id: 'river-art', name: 'River art', type: 'image', uri: '/media/river-art.png', mimeType: 'image/png', role: 'creative-visual-anchor', metadata: { storage: { path: '/moved/away/river-art.png' }, width: 1024, height: 1536 } },
          { id: 'river-notes', name: 'River notes', type: 'doc', uri: '/media/river-notes.md' },
          { id: 'river-art', name: 'River art again', type: 'image', uri: '/media/river-art.png' }
        ],
        tags: ['dear-papa'], createdAt: '2026-08-20T23:38:54.873Z'
      },
      { schemaVersion: 'hapa.song-card.v1', id: 'song-quiet', cardId: 'song-quiet', albumId: 'dear-papa-album', albumTitle: 'Dear Papa', trackNumber: 2, title: 'Quiet', author: 'Calder', status: 'active', audio: { registryTrackId: 'track-2' }, media: [] }
    ]
  }));
  return { root, tarotStorePath, songStorePath, facePath, songDir };
}

test('Tarot and song adapters project sellable products without private source fields', () => {
  const library = fixtureLibrary();
  const tarot = readAvatarBuilderTarotCardCatalog(library);
  const song = readAvatarBuilderSongCardCatalog(library);

  assert.deepEqual(tarot.products.map(record => record.product.product_id), ['hapa-card:avatar-builder-tarot:the-blank', 'hapa-card:avatar-builder-tarot:the-gate', 'hapa-card:avatar-builder-tarot:the-tower']);
  assert.deepEqual(tarot.summary.accepted_media, { image: 3, video: 0, model: 0, audio: 0, document: 0, other: 0, total: 3 });
  assert.equal(tarot.summary.zero_inventory_products, 1);
  const tower = tarot.products.find(record => record.product.source_card_id === 'the-tower');
  assert.equal(tower.sku.sku, 'HCARD-TAROT-THE-TOWER');
  assert.equal(tower.product.product_class, 'tarot_card');
  assert.equal(tower.product.taxonomy.primary_category, 'tarot');
  assert.deepEqual(tower.product.taxonomy.topics, ['hapa-core-set', 'hapa-tarot-deck']);
  assert.equal(tower.product.attributes.source_status, 'draft');
  assert.equal(tower.provenance.source_contract, 'hapa.tarot-card.v1');
  const towerUnits = tarot.inventory.find(record => record.pool.product_id === tower.product.product_id).units;
  assert.deepEqual(towerUnits.map(unit => unit.source_media_id), ['the-tower-alt', 'the-tower-face'], 'the primary asset repeated in `asset` and `assets` is one unit');
  assert.equal(towerUnits[0].source_path, '/media/tower-alt.png');
  assert.equal(towerUnits[1].attributes.primary, true);

  const gate = tarot.products.find(record => record.product.source_card_id === 'the-gate');
  assert.equal(gate.product.description, 'A door that remembers.', 'a description holding a workstation path is skipped');
  const gateUnit = tarot.inventory.find(record => record.pool.product_id === gate.product.product_id).units[0];
  assert.equal(gateUnit.uri, null);
  assert.equal(gateUnit.source_path, null);
  assert.equal(gateUnit.mime_type, 'image/svg+xml');
  assert.equal(gateUnit.attributes.inline_media, 'data_uri_payload_not_registered');

  const river = song.products.find(record => record.product.source_card_id === 'song-river');
  assert.equal(river.sku.sku, 'HCARD-SONG-SONG-RIVER');
  assert.equal(river.product.description, 'A river teaches patience.');
  assert.equal(river.product.attributes.author, 'Calder');
  assert.equal(river.product.taxonomy.facets.team, undefined, 'a performance perspective is not Avatar team membership');
  const riverUnits = song.inventory.find(record => record.pool.product_id === river.product.product_id).units;
  assert.deepEqual(riverUnits.map(unit => [unit.source_media_id, unit.media_type, unit.source_authority]), [
    ['registry-audio-track-1', 'audio', 'song_card_primary_audio'],
    ['registry-cover-track-1', 'image', 'song_card_registry_cover'],
    ['river-art', 'image', 'song_card_media_link'],
    ['river-notes', 'document', 'song_card_media_link']
  ]);
  assert.equal(riverUnits.find(unit => unit.source_media_id === 'river-art').source_path, '/media/river-art.png', 'a /media URI wins over a moved storage path');
  assert.equal(riverUnits.find(unit => unit.source_media_id === 'registry-cover-track-1').source_path, join(library.songDir, 'cover.jpeg'));
  assert.deepEqual(song.quarantine.map(item => [item.reason_code, item.source_media_id]), [['duplicate_within_product', 'river-art']]);
  const quiet = song.products.find(record => record.product.source_card_id === 'song-quiet');
  assert.equal(quiet.product.description, 'Quiet, track 2 on Dear Papa, by Calder');
  assert.equal(song.summary.zero_inventory_products, 1);

  const emitted = JSON.stringify([tarot.products, tarot.inventory, song.products, song.inventory]);
  assert.doesNotMatch(emitted, new RegExp(`${PRIVATE_LYRIC}|${PRIVATE_NOTE}`));
  for (const record of [...tarot.products, ...song.products]) assert.doesNotMatch(JSON.stringify([record.product, record.sku]), /\/Users\/|file:\/\//);
});

test('extension catalog reconciles against its sources and carries the shop collection', () => {
  const catalog = generateTarotSongExtensionCatalog(fixtureLibrary());
  assert.equal(catalog.validation.ok, true);
  assert.equal(catalog.summary.catalog_profile, 'extension');
  assert.equal(catalog.summary.product_count, 5);
  assert.equal(catalog.offers.length, 10);
  assert.equal(catalog.summary.accepted_media_inventory.total, 7);
  assert.deepEqual(Object.keys(catalog.summary.source_summaries), ['hapa_avatar_builder_tarot', 'hapa_avatar_builder_song']);
  const shop = catalog.groups.find(group => group.group_id === PLATOS_PRAWN_SHOP_COLLECTION_ID);
  assert.deepEqual(shop.memberships.map(item => item.product_id), ['hapa-card:avatar-builder-song:song-river', 'hapa-card:avatar-builder-tarot:the-gate', 'hapa-card:avatar-builder-tarot:the-tower'], 'only Cards with registered media are stocked');
  assert.equal(shop.provenance.truth_status, 'curated');
  assert.deepEqual(catalog.groups.filter(group => group.group_type === 'source_family').map(group => group.label), ['Hapa Song Cards', 'Hapa Tarot Cards']);
  const towerOffer = catalog.offers.find(offer => offer.offer_id === 'offer:hapa-card:avatar-builder-tarot:the-tower:individual');
  assert.equal(towerOffer.price.amount_minor, 950);
  assert.equal(towerOffer.price.truth_status, 'fixture_reference');
  assert.equal(catalog.offers.find(offer => offer.offer_id === 'offer:hapa-card:avatar-builder-song:song-river:individual').price.amount_minor, 800);
});

test('extension import adds beside existing products and is idempotent', () => {
  const library = fixtureLibrary();
  const artifact = join(library.root, 'generated');
  writeCatalogAtomically(generateTarotSongExtensionCatalog(library), artifact);
  const catalog = loadGeneratedHapaCardCatalog(artifact);
  assert.equal(isExtensionCatalog(catalog), true);
  assert.equal(validateGeneratedHapaCardCatalog(catalog).ok, true);

  const store = new CatalogStore(join(library.root, 'catalog.db'));
  try {
    const stamp = '2026-07-10T00:00:00.000Z';
    store.db.prepare('INSERT INTO products (id, name, brand, category, lifecycle, taxonomy, attributes, provenance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run('hapa-card:avatar-builder:existing', 'Existing Avatar', 'The Hapa Protocol', 'avatars', 'active', '{}', '{}', '{}', stamp, stamp);
    assert.equal(importGeneratedHapaCardCatalog(store, catalog, { dryRun: true }).committed, false);
    const first = importGeneratedHapaCardCatalog(store, catalog);
    const second = importGeneratedHapaCardCatalog(store, catalog);
    assert.equal(first.ok, true);
    assert.equal(first.expected.source_snapshots, 2);
    assert.deepEqual(second.counts, first.counts);
    assert.equal(first.counts.card_media_units, 7);
    assert.equal(store.db.prepare(`SELECT COUNT(*) count FROM products WHERE id='hapa-card:avatar-builder:existing'`).get().count, 1, 'an extension import never removes other products');
    assert.deepEqual(store.db.prepare('SELECT source_family FROM card_source_snapshots ORDER BY source_family').all().map(row => row.source_family), ['hapa_avatar_builder_song', 'hapa_avatar_builder_tarot']);

    const shelf = searchHapaCardCatalog(store, { group_id: PLATOS_PRAWN_SHOP_COLLECTION_ID, limit: 50 });
    assert.equal(shelf.total, 3);
    assert.deepEqual(shelf.facets.source_family, { hapa_avatar_builder_song: 1, hapa_avatar_builder_tarot: 2 });
    const stock = Object.fromEntries(shelf.items.map(item => [item.product_id, item.stock_state]));
    assert.equal(stock['hapa-card:avatar-builder-tarot:the-tower'], 'in_stock');
    assert.equal(stock['hapa-card:avatar-builder-song:song-river'], 'in_stock');
    assert.equal(stock['hapa-card:avatar-builder-tarot:the-gate'], 'out_of_stock', 'inline media cannot back a license unit');

    const storefront = createStorefrontDomain(store);
    const page = storefront.catalog({ group_id: PLATOS_PRAWN_SHOP_COLLECTION_ID, stock_state: 'in_stock' });
    assert.equal(page.total, 2);
    const tower = page.products.find(product => product.product_id === 'hapa-card:avatar-builder-tarot:the-tower');
    assert.equal(tower.offers.length, 2);
    assert.match(tower.primary_media.url, /^\/v1\/storefront\/media\/.+\?variant=preview$/);
    assert.equal(storefront.mediaRecord(tower.primary_media.media_id).media.source_path.endsWith('tower-face.png'), true);
    assert.doesNotMatch(JSON.stringify(page.products), /"source_record_path"/);
    assert.doesNotMatch(JSON.stringify(page.products), /\/Users\/|\/private\/|tmp\//);
  } finally { store.close(); }
});

test('an extension catalog may not restate a base source family', () => {
  const catalog = generateTarotSongExtensionCatalog(fixtureLibrary());
  const restated = { ...catalog, summary: { ...catalog.summary, source_summaries: { hapa_avatar_builder: catalog.summary.source_summaries.hapa_avatar_builder_tarot } } };
  const validation = validateGeneratedHapaCardCatalog(restated);
  assert.equal(validation.ok, false);
  assert.ok(validation.errors.some(error => error.includes('may not restate base source family hapa_avatar_builder')));
});

test('core selects an extension by id and rejects an unknown one', () => {
  const temp = mkdtempSync(join(tmpdir(), 'hcat-extension-core-'));
  const core = createCore({ root: new URL('..', import.meta.url).pathname, dataDir: join(temp, 'data'), artifactDir: join(temp, 'artifacts'), dbPath: join(temp, 'data', 'catalog.db'), token: 'token-extension' });
  try {
    assert.deepEqual(core.generateHapaCardCatalog({ extension: 'nope' }), { ok: false, error: 'unknown_card_catalog_extension', extension: 'nope', known_extensions: ['avatar-builder-tarot-song'] });
    assert.equal(core.importHapaCardCatalog({ extension: 'nope', dry_run: true }).error, 'unknown_card_catalog_extension');
    assert.equal(core.hapaCardCatalogExtension(''), null);
    assert.match(core.hapaCardCatalogExtension('avatar-builder-tarot-song').artifactRoot, /data\/generated\/hapa-card-catalog-tarot-song$/);
  } finally { core.close?.(); }
});
