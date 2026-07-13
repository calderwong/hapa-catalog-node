import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const CATALOG_ORIGIN_NODE = 'hapa-catalog-node';
const FALLBACK_AT = '2026-07-10T00:00:00.000Z';

export function canonicalJson(value) {
  if (value === undefined) return 'null';
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
}

export function sha256(value) {
  return `sha256:${createHash('sha256').update(typeof value === 'string' ? value : canonicalJson(value)).digest('hex')}`;
}

function b64(value) { return Buffer.from(String(value), 'utf8').toString('base64url'); }
export function canonicalCardId(localId, originNode = CATALOG_ORIGIN_NODE) {
  return `hapa-card:v1:${b64(originNode)}:${b64(localId)}`;
}
function nativeAlias(localId, originNode) { return `hapa-native:v1:${b64(originNode)}:${b64(localId)}`; }
function now() { return new Date().toISOString(); }
function decode(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function eventDigest(event) {
  const unsigned = structuredClone(event);
  delete unsigned.digests.event;
  return sha256(unsigned);
}

function makeEnvelope({ originNode, localId, cardType, title, summary = '', owner, actor, revision, authoritative, createdAt, updatedAt, sourceRef }) {
  const cardId = canonicalCardId(localId, originNode);
  return {
    schema: 'hapa.card.envelope.v1',
    card_id: cardId,
    identity: { global_id: cardId, origin_node: originNode, origin_local_id: localId, aliases: [nativeAlias(localId, originNode)] },
    card_type: cardType,
    title: title || localId,
    summary,
    owner: owner || originNode,
    actor: actor || originNode,
    truth: { state: 'origin-acknowledged', record_owner: originNode },
    visibility: 'fleet',
    revision: { number: revision, event_id: null },
    provenance: { created_by_node: originNode, source_schema: 'hapa.catalog.overwind-origin.v1', source_ref: sourceRef },
    timestamps: { origin_created_at: createdAt || FALLBACK_AT, origin_updated_at: updatedAt || createdAt || FALLBACK_AT, acknowledged_at: updatedAt || createdAt || FALLBACK_AT },
    content: { authoritative, digest: sha256(authoritative) },
    projections: {},
    derived: {}
  };
}

function makeEvent({ originNode, sequence, head, kind, envelope, occurredAt, payload, actor = originNode }) {
  const cardId = envelope?.card_id || head.card_id;
  const expected = Number(head?.revision || 0);
  const resulting = expected + 1;
  const body = payload || { card: envelope };
  const bodyDigest = sha256(body);
  const suffix = createHash('sha256').update(canonicalJson([originNode, sequence, cardId, kind, bodyDigest])).digest('hex').slice(0, 24);
  const eventId = `hapa-card-event:v1:${b64(originNode)}:${String(sequence).padStart(20, '0')}:${suffix}`;
  const packet = {
    schema: 'hapa.card.event.v1',
    event_id: eventId,
    event_type: kind,
    card_id: cardId,
    origin: { node: originNode, sequence },
    causality: { correlation_id: `hapa-catalog-reconcile:${cardId}`, causation_id: head?.event_id || null, lamport: sequence },
    actor: { id: actor, type: 'service' },
    revision: { expected, resulting },
    digests: { previous_event: head?.event_digest || null, content: bodyDigest, event: null },
    occurred_at: occurredAt || now(),
    received_at: now(),
    visibility: 'fleet',
    payload: body
  };
  packet.digests.event = eventDigest(packet);
  return packet;
}

export function buildCatalogSource(catalog, governanceRows = []) {
  const offers = new Map();
  for (const offer of catalog.offers || []) {
    const bucket = offers.get(offer.product_id) || [];
    bucket.push(offer); offers.set(offer.product_id, bucket);
  }
  const inventory = new Map((catalog.inventory || []).map(record => [record.pool.product_id, record]));
  const rights = new Map();
  for (const right of catalog.parties?.product_rights || []) {
    const bucket = rights.get(right.product_id) || [];
    bucket.push(right); rights.set(right.product_id, bucket);
  }
  const assignmentsByOffer = new Map();
  for (const assignment of catalog.parties?.offer_party_assignments || []) {
    const bucket = assignmentsByOffer.get(assignment.offer_id) || [];
    bucket.push(assignment); assignmentsByOffer.set(assignment.offer_id, bucket);
  }
  const groups = new Map();
  for (const group of catalog.groups || []) {
    for (const membership of group.memberships || []) {
      const bucket = groups.get(membership.product_id) || [];
      bucket.push({ group_id: group.group_id, label: group.label, group_type: group.group_type, status: group.status, reason: membership.reason, provenance: membership.provenance });
      groups.set(membership.product_id, bucket);
    }
  }
  const snapshots = (catalog.manifest?.artifacts || []).map(item => ({ ...item, manifest_schema: catalog.manifest.schema_version }));
  const cards = [];
  for (const record of catalog.products || []) {
    const productId = record.product?.product_id;
    if (!productId) { cards.push({ invalid: true, reason: 'missing_product_id', source: record }); continue; }
    const productOffers = (offers.get(productId) || []).sort((a, b) => a.offer_id.localeCompare(b.offer_id));
    const poolRecord = inventory.get(productId);
    const relationships = (groups.get(productId) || []).sort((a, b) => a.group_id.localeCompare(b.group_id));
    const authoritative = {
      schema: 'hapa.catalog.commerce-card-origin.v1',
      product: record,
      offers: productOffers.map(offer => ({ ...offer, party_assignments: (assignmentsByOffer.get(offer.offer_id) || []).sort((a, b) => a.assignment_id.localeCompare(b.assignment_id)) })),
      inventory_pool: poolRecord?.pool || null,
      media_inventory_digest: sha256(poolRecord?.units || []),
      media_inventory_count: poolRecord?.units?.length || 0,
      product_rights: (rights.get(productId) || []).sort((a, b) => a.right_id.localeCompare(b.right_id)),
      relationships,
      source_snapshots: snapshots,
      catalog_truth_status: catalog.summary?.truth_status || catalog.manifest?.truth_status || 'unknown'
    };
    cards.push({
      localId: `commerce-product/${productId}`,
      kind: 'catalog_commerce_product',
      title: record.product.name || productId,
      summary: record.product.description || '',
      owner: record.product.rights_owner_entity_id || CATALOG_ORIGIN_NODE,
      createdAt: record.product.created_at || record.provenance?.source_created_at || FALLBACK_AT,
      updatedAt: record.product.updated_at || record.provenance?.source_updated_at || FALLBACK_AT,
      sourceRef: `hapa-catalog://commerce-products/${encodeURIComponent(productId)}`,
      authoritative,
      relationships,
      facet: { offers: productOffers, pool: poolRecord?.pool || null, snapshots, relationships }
    });
  }
  for (const row of governanceRows) {
    if (!row?.id) { cards.push({ invalid: true, reason: 'missing_governance_id', source: row }); continue; }
    const authoritative = {
      schema: 'hapa.catalog.governance-card-origin.v1',
      ...row,
      skills: typeof row.skills === 'string' ? decode(row.skills, []) : row.skills,
      context: typeof row.context === 'string' ? decode(row.context, {}) : row.context,
      tags: typeof row.tags === 'string' ? decode(row.tags, []) : row.tags
    };
    cards.push({
      localId: `governance-card/${row.id}`,
      kind: `catalog_governance_${row.card_kind || 'card'}`,
      title: row.name || row.id,
      summary: authoritative.context?.voice || '',
      owner: row.owner_identity_id || CATALOG_ORIGIN_NODE,
      createdAt: row.created_at || FALLBACK_AT,
      updatedAt: row.updated_at || row.created_at || FALLBACK_AT,
      sourceRef: `hapa-catalog://governance-cards/${encodeURIComponent(row.id)}`,
      authoritative,
      relationships: [],
      facet: { governance: authoritative, relationships: [] }
    });
  }
  return cards;
}

export class HapaCatalogOverwindOrigin {
  constructor(path, { originNode = CATALOG_ORIGIN_NODE } = {}) {
    this.path = path; this.originNode = originNode;
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_heads(
        card_id TEXT PRIMARY KEY, local_id TEXT NOT NULL UNIQUE, card_kind TEXT NOT NULL,
        revision INTEGER NOT NULL, source_digest TEXT NOT NULL, event_id TEXT NOT NULL,
        event_digest TEXT NOT NULL, tombstoned INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_events(
        event_id TEXT PRIMARY KEY, origin_sequence INTEGER NOT NULL UNIQUE, card_id TEXT NOT NULL,
        revision INTEGER NOT NULL, event_type TEXT NOT NULL, event_digest TEXT NOT NULL,
        event_json TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS card_outbox(
        event_id TEXT PRIMARY KEY REFERENCES card_events(event_id), origin_sequence INTEGER NOT NULL UNIQUE,
        state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT,
        receipt_json TEXT, overwind_cursor INTEGER, acknowledged_at TEXT
      );
      CREATE TABLE IF NOT EXISTS card_revision_facets(
        event_id TEXT PRIMARY KEY REFERENCES card_events(event_id), card_id TEXT NOT NULL, revision INTEGER NOT NULL,
        source_digest TEXT NOT NULL, facet_json TEXT NOT NULL, created_at TEXT NOT NULL,
        UNIQUE(card_id, revision)
      );
      CREATE TABLE IF NOT EXISTS relationship_history(
        history_id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES card_events(event_id), card_id TEXT NOT NULL,
        revision INTEGER NOT NULL, relationship_key TEXT NOT NULL, operation TEXT NOT NULL,
        relationship_json TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS source_snapshot_history(
        snapshot_digest TEXT PRIMARY KEY, snapshot_json TEXT NOT NULL, first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reconciliation_quarantine(
        quarantine_id INTEGER PRIMARY KEY AUTOINCREMENT, reason_code TEXT NOT NULL, source_ref TEXT,
        evidence_json TEXT NOT NULL, created_at TEXT NOT NULL, resolved_at TEXT
      );
      CREATE TABLE IF NOT EXISTS reconciliation_runs(
        run_id TEXT PRIMARY KEY, source_count INTEGER NOT NULL, product_count INTEGER NOT NULL,
        governance_count INTEGER NOT NULL, created_count INTEGER NOT NULL, revised_count INTEGER NOT NULL,
        tombstoned_count INTEGER NOT NULL, unchanged_count INTEGER NOT NULL, quarantined_count INTEGER NOT NULL,
        source_digest TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL
      );
    `);
  }

  close() { this.db.close(); }
  _nextSequence() { return Number(this.db.prepare('SELECT coalesce(max(origin_sequence),0) n FROM card_events').get().n) + 1; }

  _append(card, kind, sourceDigest) {
    const cardId = canonicalCardId(card.localId, this.originNode);
    const head = this.db.prepare('SELECT * FROM card_heads WHERE card_id=?').get(cardId);
    const revision = Number(head?.revision || 0) + 1;
    const envelope = kind === 'card.tombstoned' ? null : makeEnvelope({
      originNode: this.originNode, localId: card.localId, cardType: card.kind, title: card.title,
      summary: card.summary, owner: card.owner, actor: this.originNode, revision,
      authoritative: card.authoritative, createdAt: card.createdAt, updatedAt: card.updatedAt, sourceRef: card.sourceRef
    });
    const event = makeEvent({ originNode: this.originNode, sequence: this._nextSequence(), head, kind, envelope,
      occurredAt: card.updatedAt || now(), payload: kind === 'card.tombstoned' ? { reason: 'absent from authoritative Catalog reconciliation set' } : null });
    const at = now();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.prepare('INSERT INTO card_events(event_id,origin_sequence,card_id,revision,event_type,event_digest,event_json,created_at) VALUES(?,?,?,?,?,?,?,?)')
        .run(event.event_id, event.origin.sequence, event.card_id, revision, event.event_type, event.digests.event, canonicalJson(event), at);
      this.db.prepare('INSERT INTO card_outbox(event_id,origin_sequence) VALUES(?,?)').run(event.event_id, event.origin.sequence);
      this.db.prepare(`INSERT INTO card_heads(card_id,local_id,card_kind,revision,source_digest,event_id,event_digest,tombstoned,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(card_id) DO UPDATE SET card_kind=excluded.card_kind,revision=excluded.revision,
        source_digest=excluded.source_digest,event_id=excluded.event_id,event_digest=excluded.event_digest,
        tombstoned=excluded.tombstoned,updated_at=excluded.updated_at`)
        .run(cardId, card.localId, card.kind, revision, sourceDigest, event.event_id, event.digests.event, kind === 'card.tombstoned' ? 1 : 0, at);
      if (kind !== 'card.tombstoned') {
        this.db.prepare('INSERT INTO card_revision_facets(event_id,card_id,revision,source_digest,facet_json,created_at) VALUES(?,?,?,?,?,?)')
          .run(event.event_id, cardId, revision, sourceDigest, canonicalJson(card.facet || {}), at);
        for (const relationship of card.relationships || []) {
          const key = relationship.group_id || relationship.relationship_id || sha256(relationship);
          this.db.prepare('INSERT INTO relationship_history(history_id,event_id,card_id,revision,relationship_key,operation,relationship_json,created_at) VALUES(?,?,?,?,?,?,?,?)')
            .run(sha256([event.event_id, key]), event.event_id, cardId, revision, key, 'observe', canonicalJson(relationship), at);
        }
        for (const snapshot of card.facet?.snapshots || []) {
          const digest = snapshot.sha256 ? `sha256:${snapshot.sha256}` : sha256(snapshot);
          this.db.prepare(`INSERT INTO source_snapshot_history(snapshot_digest,snapshot_json,first_seen_at,last_seen_at) VALUES(?,?,?,?)
            ON CONFLICT(snapshot_digest) DO UPDATE SET last_seen_at=excluded.last_seen_at`)
            .run(digest, canonicalJson(snapshot), at, at);
        }
      }
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return event;
  }

  reconcile(cards) {
    const at = now();
    const seen = new Set();
    let created = 0; let revised = 0; let unchanged = 0; let tombstoned = 0; let quarantined = 0;
    const duplicates = new Map();
    for (const card of cards) {
      if (card.invalid || !card.localId) {
        this.db.prepare('INSERT INTO reconciliation_quarantine(reason_code,source_ref,evidence_json,created_at) VALUES(?,?,?,?)')
          .run(card.reason || 'invalid_source_card', null, canonicalJson(card.source || card), at);
        quarantined += 1; continue;
      }
      if (duplicates.has(card.localId)) {
        this.db.prepare('INSERT INTO reconciliation_quarantine(reason_code,source_ref,evidence_json,created_at) VALUES(?,?,?,?)')
          .run('qualified_id_collision', card.sourceRef, canonicalJson({ first: duplicates.get(card.localId), duplicate: card }), at);
        quarantined += 1; continue;
      }
      duplicates.set(card.localId, card.sourceRef); seen.add(card.localId);
      const sourceDigest = sha256(card.authoritative);
      const cardId = canonicalCardId(card.localId, this.originNode);
      const head = this.db.prepare('SELECT * FROM card_heads WHERE card_id=?').get(cardId);
      if (!head) { this._append(card, 'card.created', sourceDigest); created += 1; }
      else if (head.source_digest !== sourceDigest || Number(head.tombstoned)) { this._append(card, 'card.revised', sourceDigest); revised += 1; }
      else unchanged += 1;
    }
    const active = this.db.prepare('SELECT * FROM card_heads WHERE tombstoned=0 ORDER BY local_id').all();
    for (const head of active) {
      if (seen.has(head.local_id)) continue;
      this._append({ localId: head.local_id, kind: head.card_kind, updatedAt: at }, 'card.tombstoned', head.source_digest);
      tombstoned += 1;
    }
    const productCount = cards.filter(card => card.kind === 'catalog_commerce_product').length;
    const governanceCount = cards.filter(card => card.kind?.startsWith('catalog_governance_')).length;
    const result = { ok: quarantined === 0, source_count: cards.length, product_count: productCount, governance_count: governanceCount,
      created, revised, tombstoned, unchanged, quarantined, source_digest: sha256(cards.map(card => [card.localId, card.authoritative ? sha256(card.authoritative) : card.reason])) };
    const runId = `catalog-reconcile:${at}:${result.source_digest.slice(-16)}`;
    this.db.prepare(`INSERT INTO reconciliation_runs(run_id,source_count,product_count,governance_count,created_count,revised_count,
      tombstoned_count,unchanged_count,quarantined_count,source_digest,result_json,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(runId, cards.length, productCount, governanceCount, created, revised, tombstoned, unchanged, quarantined, result.source_digest, canonicalJson(result), at);
    return { ...result, run_id: runId, outbox: this.health() };
  }

  pending(limit = 25) {
    return this.db.prepare(`SELECT e.event_json FROM card_outbox o JOIN card_events e USING(event_id)
      WHERE o.state='pending' ORDER BY o.origin_sequence LIMIT ?`).all(limit).map(row => JSON.parse(row.event_json));
  }

  async upload(baseUrl, token, limit = 25) {
    const events = this.pending(limit);
    if (!events.length) return { ok: true, sent: 0, acknowledged: 0, pending: 0 };
    let response; let payload;
    try {
      response = await fetch(`${baseUrl.replace(/\/$/, '')}/v1/cards/events/batch`, { method: 'POST', headers: {
        authorization: `Bearer ${token}`, 'content-type': 'application/json', 'x-hapa-origin-node': this.originNode
      }, body: JSON.stringify({ events }) });
      payload = await response.json();
    } catch (error) {
      for (const event of events) this.db.prepare('UPDATE card_outbox SET attempts=attempts+1,last_error=? WHERE event_id=?').run(error.message, event.event_id);
      return { ok: false, sent: events.length, acknowledged: 0, error: error.message };
    }
    const results = new Map((payload.results || []).map(item => [item.event_id, item]));
    let acknowledged = 0;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const event of events) {
        const result = results.get(event.event_id);
        const cursor = Number(result?.overwind_watermark ?? result?.ledger_position);
        if (result?.durable === true && ['accepted', 'idempotent_duplicate'].includes(result.outcome) && Number.isInteger(cursor) && cursor > 0) {
          this.db.prepare("UPDATE card_outbox SET state='acknowledged',receipt_json=?,overwind_cursor=?,acknowledged_at=?,last_error=NULL WHERE event_id=?")
            .run(canonicalJson(result), cursor, now(), event.event_id); acknowledged += 1;
        } else {
          this.db.prepare('UPDATE card_outbox SET attempts=attempts+1,last_error=? WHERE event_id=?')
            .run(result?.outcome || `missing_durable_ack_and_cursor:http_${response.status}`, event.event_id);
        }
      }
      this.db.exec('COMMIT');
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    return { ok: acknowledged === events.length, sent: events.length, acknowledged, pending: this.health().pending_count, response: payload };
  }

  health() {
    const sourceHead = Number(this.db.prepare('SELECT coalesce(max(origin_sequence),0) n FROM card_events').get().n);
    const acknowledgedHead = Number(this.db.prepare("SELECT coalesce(max(origin_sequence),0) n FROM card_outbox WHERE state='acknowledged'").get().n);
    const pending = this.db.prepare("SELECT origin_sequence FROM card_outbox WHERE state='pending' ORDER BY origin_sequence").all().map(row => Number(row.origin_sequence));
    const ranges = [];
    for (const sequence of pending) {
      if (!ranges.length || sequence !== ranges.at(-1)[1] + 1) ranges.push([sequence, sequence]); else ranges.at(-1)[1] = sequence;
    }
    return {
      ok: Number(this.db.prepare('SELECT count(*) n FROM reconciliation_quarantine WHERE resolved_at IS NULL').get().n) === 0,
      schema: 'hapa.catalog.overwind-origin-health.v1', origin_node: this.originNode,
      source_head: sourceHead, acknowledged_head: acknowledgedHead, pending_count: pending.length, pending_ranges: ranges,
      acknowledged_count: Number(this.db.prepare("SELECT count(*) n FROM card_outbox WHERE state='acknowledged'").get().n),
      failed_count: Number(this.db.prepare("SELECT count(*) n FROM card_outbox WHERE last_error IS NOT NULL").get().n),
      quarantined_count: Number(this.db.prepare('SELECT count(*) n FROM reconciliation_quarantine WHERE resolved_at IS NULL').get().n),
      card_heads: Number(this.db.prepare('SELECT count(*) n FROM card_heads').get().n),
      product_heads: Number(this.db.prepare("SELECT count(*) n FROM card_heads WHERE card_kind='catalog_commerce_product'").get().n),
      governance_heads: Number(this.db.prepare("SELECT count(*) n FROM card_heads WHERE card_kind LIKE 'catalog_governance_%'").get().n),
      replicated: sourceHead > 0 && sourceHead === acknowledgedHead && pending.length === 0
    };
  }
}
