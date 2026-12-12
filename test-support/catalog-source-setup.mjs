/**
 * Public edition only. Build one temporary, wholly synthetic collection per run.
 * Never use a developer's stores as fallback. Keep the historical owner counts
 * and exercise the same adapters, generator, SQLite, HTTP and checkout paths.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let root;
const rows = (length, fn) => Array.from({ length }, (_, i) => fn(i));
const makeDir = (...parts) => {
  const dir = join(...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function globalSetup() {
  delete process.env.HAPA_TEST_FINGERPRINTS;
  delete process.env.HAPA_CATALOG_TEST_ROOT;
  if (!existsSync('SOURCE_PACKAGE.md') || process.env.HAPA_CATALOG_REQUIRE_OWNER === '1') return;
  root = mkdtempSync(join(tmpdir(), 'hapa-source-proof-'));
  try {
    const avatar = makeDir(root, 'avatar');
    const wiki = makeDir(root, 'wiki');
    const support = makeDir(root, 'support');
    Object.assign(process.env, {
      HAPA_AVATAR_BUILDER_ROOT: avatar, HAPA_WIKI_ROOT: wiki,
      HAPA_APPLICATION_SUPPORT_ROOT: support, HAPA_CATALOG_TEST_ROOT: root,
      TMPDIR: makeDir(root, 'scratch')
    });
    // A single synthetic collection and scratch root are shared across all workers.
    // The local media paths below deliberately reuse three tiny byte fixtures.
    // They test availability and range requests, never media quality.
    const media = makeDir(avatar, 'data', 'media');
    for (const name of ['preview.png', 'clip.mp4', 'object.glb']) {
      writeFileSync(join(media, name), 'Synthetic media range fixture. '.repeat(4));
    }
    const fingerprints = {};
    writeBuilderSources(join(avatar, 'data'), fingerprints);
    writeWikiSources(makeDir(wiki, 'Cards', 'Hapa Dev Proto Cards'), fingerprints);
    writeProjection(join(makeDir(support, 'hapa-ag'), 'persistence.db'), fingerprints);
    process.env.HAPA_TEST_FINGERPRINTS = JSON.stringify(fingerprints);
    makeDir(root, 'data');
    for (const name of ['web', 'docs', 'data/fixtures']) {
      symlinkSync(resolve(name), join(root, name), 'dir');
    }
    // Import after configuring source roots. The production modules bind them at load time.
    const { generateCatalog, writeCatalogAtomically } = await import('../scripts/generate-hapa-card-catalog.mjs');
    writeCatalogAtomically(generateCatalog(), join(root, 'data', 'generated', 'hapa-card-catalog'));
    console.log('Catalog tests use synthetic source fixtures. Owner fingerprints require the owner checkout.');
  } catch (error) {
    globalTeardown();
    throw error;
  }
}

export function globalTeardown() {
  if (root) {
    rmSync(root, { recursive: true, force: true });
    root = undefined;
  }
}

function writeBuilderSources(dir, fingerprints) {
  function save(name, payload, key) {
    const bytes = JSON.stringify(payload);
    writeFileSync(join(dir, name), bytes);
    if (key) fingerprints[key] = sha(bytes);
  }
  // The remaining 1,763 accepted images come from Wiki parents below.
  let nextAsset = 0;
  // Preserve both a many-asset SKU and an empty one for media and stock tests.
  const avatars = rows(74, i => ({
    id: i === 1 ? 'red-reaper' : 'avatar-' + i, primaryName: i === 2 ? 'A retired pilot' : 'Example-' + String(i).padStart(2, '0') + ' Pilot', schemaVersion: 'hapa.avatar-card.v1',
    mind: { note: 'withheld' }, characterSheet: { role: 'Example' }, slots: [],
    assets: rows(i === 1 ? 269 : i === 2 ? 0 : 81 + Number(i < 53), j => {
      const n = nextAsset++;
      const type = n < 2743 ? 'image' : n < 6151 ? 'video' : 'model';
      const file = { image: 'preview.png', video: 'clip.mp4', model: 'object.glb' }[type];
      return { id: 'asset-' + n, type, uri: '/media/' + file,
        ...(j ? { parentAssetId: 'asset-' + (n - j), metadata: { derivedFrom: 'asset-' + (n - j) } } : {}) };
    })
  }));
  save('avatar-store.json', {
    schemaVersion: 'hapa.avatar-store.v1', avatars,
    teams: [{ id: 'team', title: 'Sample', members: [{ avatarId: 'avatar-0' }] }]
  }, 'avatar_builder_avatar');
  const cards = rows(1690, i => ({
    id: 'item-' + i, name: 'Sample item ' + i, schemaVersion: 'hapa.item-card.v1',
    cardType: 'type-' + (i % 33), kind: 'kind-' + (i % 8), canonStatus: 'draft',
    history: rows(5 + Number(i < 894), j => ({ eventId: 'event-' + j })),
    connections: { related: rows(14 + Number(i < 1450), j => 'item-' + (i + 1 + j) % 1690) },
    ...(i ? {} : { quality: { score: 2 }, broadGameMechanics: [{ rule: 'equip' }],
      mediaAssets: [{ id: 'portrait', type: 'image' }], equipment: { slot: 'hand' } })
  }));
  save('item-manager-store.json', { cards }, 'avatar_builder_item');
  save('tarot-store.json', {
    decks: [{ id: 'deck', title: 'Deck', schemaVersion: 'hapa.tarot-deck.v1' }],
    sets: [{ id: 'set', title: 'Set', schemaVersion: 'hapa.tarot-set.v1' }],
    cards: rows(195, i => ({
      id: (i < 176 ? 'item-' : 'tarot-') + i, schemaVersion: 'hapa.tarot-card.v1',
      title: 'Tarot ' + i, deckIds: ['deck'], setIds: ['set'],
      avatarLinks: [{ avatarId: 'avatar-0' }], assets: [{ id: 'face-' + i, type: 'image' }]
    }))
  }, 'avatar_builder_tarot');
  save('hapa-songs-store.json', {
    songs: rows(79, i => ({ id: 'song-' + i, schemaVersion: 'hapa.song-card.v1', title: 'Song ' + i,
      lyrics: 'withheld', audio: { localAvailable: true }, lineage: { sourceCardId: 'item-' + i } }))
  }, 'avatar_builder_song');
  const ids = (name, length) => rows(length, i => ({ id: name + i }));
  const places = ids('place-', 75);
  places.forEach((place, i) => { place.placeCard = { id: 'place-card-' + (i % 70) }; });
  Object.assign(places[0], { sceneIds: ['scene-0'], avatarIds: ['avatar-0'], canonEventIds: ['event-0'] });
  const episodes = ids('episode-', 119);
  Object.assign(episodes[0], { volumeId: 'volume-0', sceneIds: ['scene-0'], placeIds: ['place-0'], avatarIds: ['avatar-0'] });
  const volumes = ids('volume-', 6);
  volumes[0].episodeIds = ['episode-0'];
  const scenes = ids('scene-', 249);
  Object.assign(scenes[0], { placeId: 'place-0', episodeId: 'episode-0', volumeId: 'volume-0', timelineId: 'timeline-0',
    canonEventIds: ['event-0'], placeCardRefs: ['place-card-0'], avatarTags: [{ avatarId: 'avatar-0' }], playlist: [{ songId: 'song-0' }] });
  for (let i = 0; i < 8665; i++) {
    const scene = scenes[i % scenes.length];
    const assetId = i < 5179 ? 'asset-' + i : null;
    if (assetId) (scene.assets ??= []).push({ id: assetId, type: i < 3408 ? 'image' : 'video', requirementId: 'art' });
    (scene.mediaSlots ??= []).push({ id: 'slot-' + i, assetId, required: i < 3735, requirementId: 'art' });
  }
  save('scene-store.json', { schemaVersion: 'hapa.scene-graph.v1', places, scenes,
    episodes, volumes, timelines: ids('timeline-', 3) });
}

function writeWikiSources(dir, fingerprints) {
  function writeTree(name, count, key, record) {
    const folder = makeDir(dir, name);
    const entries = rows(count, i => {
      const path = String(i).padStart(4, '0') + '.md';
      const text = '---\n' + record(i);
      writeFileSync(join(folder, path), text);
      return { path, bytes: Buffer.byteLength(text), sha256: sha(text) };
    });
    fingerprints[key] = sha(JSON.stringify(entries));
  }
  const types = ['Rule', 'Concept', 'Entity', 'Quest', ...rows(30, i => 'Kind-' + i)];
  writeTree('Cards', 1947, 'dev_proto_wiki_cards', i => {
    if (i >= 1941) return 'type: card-pointer\ntitle: Pointer ' + i + '\n---\n';
    // Ten triples and twenty-four pairs exercise 34 independent editions.
    const edition = i < 30 ? Math.floor(i / 3) : 10 + Math.floor((i - 30) / 2);
    const title = i >= 78 ? 'Card ' + i + ' example' : edition === 0 ? 'Continental Heap' : 'Edition ' + edition;
    return 'card_id: wiki-' + i + '\ntitle: ' + title + '\ncard_type: ' + types[i % types.length]
      + '\ntopics: ["topic-' + (i % 14) + '"]\nrun_id: run-' + (i % 6) + '\nparent_artifact: artifact-' + (i % 5)
      + '\n---\n## Lore\nFictional source.\n## Skills / capabilities encoded\n'
      + rows(1 + i % 9, j => '- Skill ' + j + '\n').join('');
  });
  writeTree('Media', 1765, 'dev_proto_wiki_media', i => 'card_id: media-' + i + '\nparent_card_id: '
    + (i < 1763 ? 'wiki-' : 'absent-') + i + '\nmedia_kind: image\nasset: /media/preview.png\n---\n');
  writeTree('Runs', 6, 'dev_proto_wiki_runs', i => 'run_id: run-' + i + '\n---\n');
  writeFileSync(join(makeDir(dir, 'media'), 'preview.png'), 'Synthetic Wiki range fixture. '.repeat(4));
}

function writeProjection(path, fingerprints) {
  const db = new DatabaseSync(path);
  try {
    db.exec('CREATE TABLE cards (id TEXT, type TEXT, media_kind TEXT, parent_id TEXT, is_deleted INTEGER, deleted_at TEXT, metadata_json TEXT); CREATE TABLE projection_meta(key TEXT, value TEXT); BEGIN');
    const insert = db.prepare('INSERT INTO cards VALUES (?, ?, ?, ?, 0, NULL, ?)');
    for (let i = 0; i < 1941; i++) insert.run('wiki-' + i, 'card', null, null, i < 207 ? '{"memberOfSets":["set-0"]}' : '{}');
    for (let i = 0; i < 4; i++) insert.run('set-' + i, 'set', null, null, '{}');
    for (let i = 0; i < 9663; i++) insert.run((i < 9592 ? 'extract-' : 'orphan-') + i, 'asset', i % 2 ? 'image' : 'video', i < 9592 ? 'wiki-' + i % 1941 : 'missing', '{}');
    db.exec('COMMIT');
  } finally { db.close(); }
  fingerprints.dev_proto_live_sqlite = sha(readFileSync(path));
}
