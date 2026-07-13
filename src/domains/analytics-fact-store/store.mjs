import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { ANALYTICS_FACT_STORE_MIGRATION_001 } from "./migrations/001-initial.mjs";
import { validateAnalyticFact, validateDimensionVersion } from "./schema.mjs";

const canonicalize = (value) => {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  return value;
};
const json = (value) => JSON.stringify(canonicalize(value));
const digest = (value) =>
  `sha256:${createHash("sha256").update(json(value)).digest("hex")}`;
const parse = (value) => JSON.parse(value);

function hydrateFact(row) {
  if (!row) return null;
  return {
    fact_id: row.fact_id,
    fact_type: row.fact_type,
    grain: parse(row.grain_json),
    event_time: row.event_time,
    as_of: row.as_of,
    recorded_at: row.recorded_at,
    truth: parse(row.truth_json),
    freshness: parse(row.freshness_json),
    lineage: parse(row.lineage_json),
    dimension_refs: parse(row.dimension_refs_json),
    measures: parse(row.measures_json),
    source_event_id: row.source_event_id,
    idempotency_key: row.idempotency_key,
  };
}

function hydrateDimension(row) {
  if (!row) return null;
  return {
    dimension_version_id: row.dimension_version_id,
    dimension_type: row.dimension_type,
    natural_key: row.natural_key,
    valid_from: row.valid_from,
    valid_to: row.valid_to,
    is_current: row.is_current === 1,
    attributes: parse(row.attributes_json),
    truth: parse(row.truth_json),
    freshness: parse(row.freshness_json),
    lineage: parse(row.lineage_json),
  };
}

export class IsolatedAnalyticsFactStore {
  constructor(db = null) {
    this.ownsDatabase = !db;
    this.db = db || new DatabaseSync(":memory:");
    if (this.ownsDatabase)
      this.db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = MEMORY;");
    this.migrate();
  }

  migrate() {
    const migration = ANALYTICS_FACT_STORE_MIGRATION_001;
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.exec(migration.sql);
      this.db
        .prepare(
          "INSERT OR IGNORE INTO analytics_fact_store_migrations(id, version, description, applied_at) VALUES(?, ?, ?, ?)",
        )
        .run(
          migration.id,
          migration.version,
          migration.description,
          "2026-07-10T00:00:00.000Z",
        );
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  putFact(record) {
    const validation = validateAnalyticFact(record);
    if (!validation.ok) throw new Error(validation.errors.join("; "));
    const payloadDigest = digest(record);
    const existing = this.db
      .prepare(
        "SELECT * FROM analytics_facts WHERE idempotency_key = ? OR fact_id = ?",
      )
      .get(record.idempotency_key, record.fact_id);
    if (existing) {
      if (existing.payload_digest !== payloadDigest)
        throw new Error(
          `analytic fact idempotency collision: ${record.idempotency_key}`,
        );
      return { inserted: false, deduped: true, record: hydrateFact(existing) };
    }
    const grainKey = digest({
      fact_type: record.fact_type,
      grain: record.grain,
    });
    const grainCollision = this.db
      .prepare(
        "SELECT * FROM analytics_facts WHERE fact_type = ? AND grain_key = ?",
      )
      .get(record.fact_type, grainKey);
    if (grainCollision)
      throw new Error(
        `analytic fact grain collision: ${record.fact_type}/${grainKey}`,
      );
    this.db
      .prepare(
        `INSERT INTO analytics_facts(
      fact_id,fact_type,grain_key,grain_json,event_time,as_of,recorded_at,truth_json,freshness_json,lineage_json,
      dimension_refs_json,measures_json,source_event_id,idempotency_key,payload_digest
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        record.fact_id,
        record.fact_type,
        grainKey,
        json(record.grain),
        record.event_time,
        record.as_of,
        record.recorded_at,
        json(record.truth),
        json(record.freshness),
        json(record.lineage),
        json(record.dimension_refs),
        json(record.measures),
        record.source_event_id,
        record.idempotency_key,
        payloadDigest,
      );
    return { inserted: true, deduped: false, record: structuredClone(record) };
  }

  putDimensionVersion(record) {
    const validation = validateDimensionVersion(record);
    if (!validation.ok) throw new Error(validation.errors.join("; "));
    const payloadDigest = digest(record);
    const exact = this.db
      .prepare(
        `SELECT * FROM analytics_dimension_versions
      WHERE dimension_type = ? AND natural_key = ? AND valid_from = ?`,
      )
      .get(record.dimension_type, record.natural_key, record.valid_from);
    if (exact) {
      if (exact.payload_digest !== payloadDigest)
        throw new Error(
          `dimension version collision: ${record.dimension_type}/${record.natural_key}/${record.valid_from}`,
        );
      return {
        inserted: false,
        deduped: true,
        record: hydrateDimension(exact),
      };
    }
    const idCollision = this.db
      .prepare(
        "SELECT * FROM analytics_dimension_versions WHERE dimension_version_id = ?",
      )
      .get(record.dimension_version_id);
    if (idCollision)
      throw new Error(
        `dimension version id collision: ${record.dimension_version_id}`,
      );
    const previous = this.db
      .prepare(
        `SELECT * FROM analytics_dimension_versions
      WHERE dimension_type = ? AND natural_key = ? AND valid_from < ? ORDER BY valid_from DESC LIMIT 1`,
      )
      .get(record.dimension_type, record.natural_key, record.valid_from);
    const next = this.db
      .prepare(
        `SELECT * FROM analytics_dimension_versions
      WHERE dimension_type = ? AND natural_key = ? AND valid_from > ? ORDER BY valid_from ASC LIMIT 1`,
      )
      .get(record.dimension_type, record.natural_key, record.valid_from);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      if (previous)
        this.db
          .prepare(
            "UPDATE analytics_dimension_versions SET valid_to = ?, is_current = 0 WHERE dimension_version_id = ?",
          )
          .run(record.valid_from, previous.dimension_version_id);
      this.db
        .prepare(
          `INSERT INTO analytics_dimension_versions(
        dimension_version_id,dimension_type,natural_key,valid_from,valid_to,is_current,attributes_json,truth_json,freshness_json,lineage_json,payload_digest
      ) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
        )
        .run(
          record.dimension_version_id,
          record.dimension_type,
          record.natural_key,
          record.valid_from,
          next?.valid_from || null,
          next ? 0 : 1,
          json(record.attributes),
          json(record.truth),
          json(record.freshness),
          json(record.lineage),
          payloadDigest,
        );
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    return {
      inserted: true,
      deduped: false,
      record: this.dimensionAsOf(
        record.dimension_type,
        record.natural_key,
        record.valid_from,
      ),
    };
  }

  dimensionAsOf(dimensionType, naturalKey, at) {
    return hydrateDimension(
      this.db
        .prepare(
          `SELECT * FROM analytics_dimension_versions
      WHERE dimension_type = ? AND natural_key = ? AND valid_from <= ? AND (valid_to IS NULL OR valid_to > ?)
      ORDER BY valid_from DESC LIMIT 1`,
        )
        .get(dimensionType, naturalKey, at, at),
    );
  }

  dimensionHistory(dimensionType, naturalKey) {
    return this.db
      .prepare(
        `SELECT * FROM analytics_dimension_versions WHERE dimension_type = ? AND natural_key = ? ORDER BY valid_from`,
      )
      .all(dimensionType, naturalKey)
      .map(hydrateDimension);
  }

  facts({ factType = null, asOf = null } = {}) {
    const clauses = [];
    const params = [];
    if (factType) {
      clauses.push("fact_type = ?");
      params.push(factType);
    }
    if (asOf) {
      clauses.push("as_of <= ?");
      params.push(asOf);
    }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    return this.db
      .prepare(`SELECT * FROM analytics_facts ${where} ORDER BY as_of, fact_id`)
      .all(...params)
      .map(hydrateFact);
  }

  schemaObjects(type) {
    return this.db
      .prepare(
        `SELECT name, type FROM sqlite_master WHERE type = ? ORDER BY name`,
      )
      .all(type);
  }

  close() {
    if (this.ownsDatabase) this.db.close();
  }
}
