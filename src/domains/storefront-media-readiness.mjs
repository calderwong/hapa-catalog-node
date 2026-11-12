import { existsSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, resolve, sep } from 'node:path';
import { HAPA_AVATAR_BUILDER_ROOT, HAPA_PINOKIO_ROOT, HAPA_WIKI_ROOT } from '../path-defaults.mjs';

const cache = new WeakMap();
const TYPES = ['image', 'video', 'model', 'audio', 'document', 'other'];
const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.pdf': 'application/pdf', '.md': 'text/markdown', '.txt': 'text/plain'
};

const iso = () => new Date().toISOString();
const decode = (value, fallback = {}) => { try { return JSON.parse(value || ''); } catch { return fallback; } };
const encode = value => JSON.stringify(value ?? null);

function within(root, candidate) {
  return candidate === root || candidate.startsWith(`${root}${sep}`);
}

function candidateRoots(row) {
  const snapshot = String(row.snapshot_path || '');
  const roots = [];
  if (snapshot) {
    let cursor = extname(snapshot) ? dirname(snapshot) : snapshot;
    for (let i = 0; i < 5 && cursor && cursor !== dirname(cursor); i += 1) {
      roots.push(cursor);
      cursor = dirname(cursor);
    }
  }
  if (row.source_family === 'hapa_dev_proto') roots.push(HAPA_WIKI_ROOT);
  if (String(row.source_family || '').startsWith('hapa_avatar_builder')) {
    roots.push(HAPA_AVATAR_BUILDER_ROOT);
    roots.push(join(HAPA_PINOKIO_ROOT, 'api', 'hapa-avatar-builder-desktop', 'app', 'data'));
  }
  return [...new Set(roots.filter(Boolean))];
}

function existingFile(path) {
  try {
    if (!path || !existsSync(path)) return null;
    const canonical = realpathSync(path);
    return statSync(canonical).isFile() ? canonical : null;
  } catch { return null; }
}

export function resolveStorefrontMediaPath(row) {
  const raw = String(row.source_path || row.uri || '').trim();
  const direct = existingFile(raw);
  if (direct) return { path: direct, reason_code: 'direct_source_path' };
  if (!raw) return { path: null, reason_code: 'missing_source_path' };
  const relative = raw.replace(/^[/\\]+/, '');
  for (const root of candidateRoots(row)) {
    const canonicalRoot = existingDirectory(root);
    if (!canonicalRoot) continue;
    const candidate = resolve(canonicalRoot, relative);
    if (!within(canonicalRoot, candidate)) continue;
    const found = existingFile(candidate);
    if (found) return { path: found, reason_code: 'resolved_source_relative' };
    if (raw.startsWith('/media/')) {
      const dataCandidate = join(canonicalRoot, 'data', relative);
      const foundData = existingFile(dataCandidate);
      if (foundData) return { path: foundData, reason_code: 'resolved_source_data_relative' };
    }
  }
  return { path: null, reason_code: isAbsolute(raw) ? 'absolute_path_unavailable' : 'relative_path_unresolved' };
}

function existingDirectory(path) {
  try {
    if (!path || !existsSync(path)) return null;
    const canonical = realpathSync(path);
    return statSync(canonical).isDirectory() ? canonical : null;
  } catch { return null; }
}

function portfolioFromDb(db) {
  const rows = db.prepare(`SELECT media_type, COUNT(*) registered,
    SUM(accessible) accessible, SUM(preview_ready) preview_ready, SUM(licenseable) licenseable,
    SUM(CASE WHEN accessible=0 THEN 1 ELSE 0 END) unresolved
    FROM card_media_readiness GROUP BY media_type ORDER BY media_type`).all();
  const by_type = Object.fromEntries(TYPES.map(type => [type, { registered: 0, accessible: 0, preview_ready: 0, licenseable: 0, unresolved: 0 }]));
  for (const row of rows) by_type[row.media_type] = Object.fromEntries(Object.entries(row).filter(([key]) => key !== 'media_type').map(([key, value]) => [key, Number(value || 0)]));
  const totals = Object.values(by_type).reduce((acc, item) => { for (const key of Object.keys(acc)) acc[key] += Number(item[key] || 0); return acc; }, { registered: 0, accessible: 0, preview_ready: 0, licenseable: 0, unresolved: 0 });
  const observed_at = db.prepare('SELECT MAX(observed_at) observed_at FROM card_media_readiness').get()?.observed_at || null;
  return { by_type, totals, observed_at, reconciliation_state: totals.unresolved ? 'partial' : 'reconciled' };
}

export function reconcileStorefrontMediaReadiness(store, { force = false, maxAgeMs = 86_400_000 } = {}) {
  const current = cache.get(store);
  if (!force && current && Date.now() - current.at < maxAgeMs) return current.summary;
  const db = store.db;
  const unitCount = Number(db.prepare('SELECT COUNT(*) count FROM card_media_units').get()?.count || 0);
  const readiness = db.prepare('SELECT COUNT(*) count, MAX(observed_at) observed_at FROM card_media_readiness').get();
  const age = readiness?.observed_at ? Date.now() - Date.parse(readiness.observed_at) : Infinity;
  if (!force && Number(readiness?.count || 0) === unitCount && age >= 0 && age < maxAgeMs) {
    const summary = portfolioFromDb(db);
    cache.set(store, { at: Date.now(), summary });
    return summary;
  }
  const rows = db.prepare(`SELECT u.*, p.source_family, s.source_path snapshot_path,
    r.preview_path prior_preview_path, r.poster_path prior_poster_path
    FROM card_media_units u
    JOIN card_media_pools p ON p.id=u.pool_id
    LEFT JOIN card_source_snapshots s ON s.id=p.source_snapshot_id
    LEFT JOIN card_media_readiness r ON r.media_id=u.id
    ORDER BY u.id`).all();
  const now = iso();
  const upsert = db.prepare(`INSERT INTO card_media_readiness
    (media_id,pool_id,product_id,media_type,readiness_state,accessible,preview_ready,licenseable,resolved_path,preview_path,poster_path,mime_type,reason_code,attributes,provenance,observed_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(media_id) DO UPDATE SET pool_id=excluded.pool_id,product_id=excluded.product_id,media_type=excluded.media_type,
      readiness_state=excluded.readiness_state,accessible=excluded.accessible,preview_ready=excluded.preview_ready,licenseable=excluded.licenseable,
      resolved_path=excluded.resolved_path,preview_path=COALESCE(card_media_readiness.preview_path,excluded.preview_path),
      poster_path=COALESCE(card_media_readiness.poster_path,excluded.poster_path),mime_type=excluded.mime_type,reason_code=excluded.reason_code,
      attributes=excluded.attributes,provenance=excluded.provenance,observed_at=excluded.observed_at,updated_at=excluded.updated_at`);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const row of rows) {
      const located = resolveStorefrontMediaPath(row);
      const sourceAttributes = decode(row.attributes, {});
      let size = Number(sourceAttributes.size_bytes || 0);
      if (located.path) { try { size = Number(statSync(located.path).size || size); } catch {} }
      const mime = row.mime_type || MIME[extname(located.path || row.source_path || '').toLowerCase()] || null;
      const accessible = Boolean(located.path && row.status === 'assignable');
      const priorPreview = existingFile(row.prior_preview_path);
      const priorPoster = existingFile(row.prior_poster_path);
      const previewReady = accessible && (row.media_type === 'image' || Boolean(priorPreview) || Boolean(priorPoster));
      const attributes = { ...sourceAttributes, size_bytes: size || null, orientation: sourceAttributes.width && sourceAttributes.height ? (sourceAttributes.height > sourceAttributes.width ? 'portrait' : sourceAttributes.height < sourceAttributes.width ? 'landscape' : 'square') : 'unknown', probe_status: accessible ? 'verified_file' : 'unresolved' };
      upsert.run(row.id,row.pool_id,row.product_id,row.media_type,accessible?'ready':'unresolved',accessible?1:0,previewReady?1:0,accessible?1:0,located.path,priorPreview,priorPoster,mime,located.reason_code,encode(attributes),row.provenance||'{}',now,now);
    }
    db.prepare(`UPDATE card_media_pools SET observed_at=?, reconciliation_status=CASE
      WHEN (SELECT COUNT(*) FROM card_media_readiness r WHERE r.pool_id=card_media_pools.id AND r.accessible=0)>0 THEN 'partial'
      ELSE 'reconciled' END, updated_at=?`).run(now, now);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const summary = portfolioFromDb(db);
  cache.set(store, { at: Date.now(), summary });
  return summary;
}

export function storefrontMediaReadinessByProduct(store, options = {}) {
  reconcileStorefrontMediaReadiness(store, options);
  const productIds = Array.isArray(options.productIds) ? [...new Set(options.productIds.map(String).filter(Boolean))] : null;
  const productJson = JSON.stringify(productIds || []);
  const productFilter = productIds === null ? 0 : 1;
  const rows = store.db.prepare(`SELECT u.product_id,u.media_type,COUNT(*) registered,
    SUM(COALESCE(r.accessible,0)) accessible,SUM(COALESCE(r.preview_ready,0)) preview_ready,
    SUM(COALESCE(r.licenseable,0)) licenseable,SUM(CASE WHEN COALESCE(r.accessible,0)=0 THEN 1 ELSE 0 END) unresolved,
    MAX(r.observed_at) observed_at
    FROM card_media_units u LEFT JOIN card_media_readiness r ON r.media_id=u.id
    WHERE (? = 0 OR u.product_id IN (SELECT value FROM json_each(?)))
    GROUP BY u.product_id,u.media_type`).all(productFilter, productJson);
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.product_id)) map.set(row.product_id, { by_type: Object.fromEntries(TYPES.map(type => [type, { registered: 0, accessible: 0, preview_ready: 0, licenseable: 0, unresolved: 0 }])), totals: { registered: 0, accessible: 0, preview_ready: 0, licenseable: 0, unresolved: 0 }, observed_at: row.observed_at || null });
    const product = map.get(row.product_id);
    const values = { registered: Number(row.registered||0), accessible: Number(row.accessible||0), preview_ready: Number(row.preview_ready||0), licenseable: Number(row.licenseable||0), unresolved: Number(row.unresolved||0) };
    product.by_type[row.media_type] = values;
    for (const key of Object.keys(product.totals)) product.totals[key] += values[key];
    if (row.observed_at && (!product.observed_at || row.observed_at > product.observed_at)) product.observed_at = row.observed_at;
  }
  for (const product of map.values()) product.reconciliation_state = product.totals.unresolved ? (product.totals.accessible ? 'partial' : 'unavailable') : 'reconciled';
  return map;
}

export function storefrontReadyMediaRows(store, productId = '') {
  reconcileStorefrontMediaReadiness(store);
  return store.db.prepare(`SELECT u.id,u.pool_id,u.product_id,u.source_media_id,u.media_type,u.source_authority,u.status,
    r.mime_type,r.resolved_path,r.preview_path,r.poster_path,r.preview_ready,r.licenseable,r.reason_code,r.attributes,r.provenance,r.observed_at
    FROM card_media_units u JOIN card_media_readiness r ON r.media_id=u.id
    WHERE u.product_id=? AND r.accessible=1 AND r.licenseable=1 ORDER BY u.id`).all(productId);
}

export function storefrontPrimaryMediaByProduct(store, { productIds = null } = {}) {
  reconcileStorefrontMediaReadiness(store);
  const ids = Array.isArray(productIds) ? [...new Set(productIds.map(String).filter(Boolean))] : null;
  const productJson = JSON.stringify(ids || []);
  const productFilter = ids === null ? 0 : 1;
  const rows = store.db.prepare(`SELECT * FROM (
    SELECT u.id,u.product_id,u.media_type,r.mime_type,r.preview_path,r.poster_path,r.preview_ready,r.attributes,r.observed_at,
      ROW_NUMBER() OVER (
        PARTITION BY u.product_id
        ORDER BY CASE WHEN u.media_type='image' THEN 0 WHEN r.poster_path IS NOT NULL THEN 1 ELSE 2 END,
          CASE WHEN r.preview_ready=1 THEN 0 ELSE 1 END,u.id
      ) media_rank
    FROM card_media_units u JOIN card_media_readiness r ON r.media_id=u.id
    WHERE r.accessible=1 AND r.licenseable=1
      AND (u.media_type='image' OR r.poster_path IS NOT NULL)
      AND (?=0 OR u.product_id IN (SELECT value FROM json_each(?)))
  ) WHERE media_rank=1 ORDER BY product_id`).all(productFilter, productJson);
  return new Map(rows.map(row => {
    const attributes = decode(row.attributes, {});
    const previewVariant = row.media_type === 'image' ? 'preview' : 'poster';
    return [row.product_id, {
    media_id: row.id,
    media_type: row.media_type,
    mime_type: row.mime_type,
    readiness_state: 'ready',
    preview_state: row.preview_ready ? 'ready' : 'source_preview',
    url: `/v1/storefront/media/${encodeURIComponent(row.id)}?variant=${previewVariant}`,
    poster_url: row.poster_path ? `/v1/storefront/media/${encodeURIComponent(row.id)}?variant=poster` : null,
    attributes: {
      orientation: attributes.orientation || 'unknown',
      width: Number(attributes.width || 0) || null,
      height: Number(attributes.height || 0) || null,
      duration_seconds: Number(attributes.duration_seconds || attributes.duration || 0) || null
    },
    observed_at: row.observed_at || null
  }];
  }));
}

export function setStorefrontMediaDerivative(store, mediaId, { previewPath = null, posterPath = null } = {}) {
  const now = iso();
  const row = store.db.prepare('SELECT * FROM card_media_readiness WHERE media_id=?').get(mediaId);
  if (!row) return { ok: false, error_code: 'media_readiness_missing' };
  const preview = existingFile(previewPath || row.preview_path);
  const poster = existingFile(posterPath || row.poster_path);
  store.db.prepare('UPDATE card_media_readiness SET preview_path=?,poster_path=?,preview_ready=?,updated_at=? WHERE media_id=?').run(preview,poster,(preview||poster)?1:0,now,mediaId);
  cache.delete(store);
  return { ok: true, media_id: mediaId, preview_path: preview, poster_path: poster, preview_ready: Boolean(preview || poster) };
}

export function storefrontMediaPortfolio(store, options = {}) {
  reconcileStorefrontMediaReadiness(store, options);
  return portfolioFromDb(store.db);
}
