import { ANALYTIC_FACT_GRAINS } from '../schema.mjs';

const factViews = Object.keys(ANALYTIC_FACT_GRAINS).map(type => `
CREATE VIEW IF NOT EXISTS analytics_fact_${type} AS
SELECT * FROM analytics_facts WHERE fact_type = '${type}';`).join('\n');

export const ANALYTICS_FACT_STORE_MIGRATION_001 = Object.freeze({
  id: 'analytics-fact-store-001',
  version: 1,
  description: 'Immutable separately grained analytic facts and SCD Type 2 dimensions',
  sql: `
CREATE TABLE IF NOT EXISTS analytics_fact_store_migrations (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL UNIQUE,
  description TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_facts (
  fact_id TEXT PRIMARY KEY,
  fact_type TEXT NOT NULL,
  grain_key TEXT NOT NULL,
  grain_json TEXT NOT NULL,
  event_time TEXT NOT NULL,
  as_of TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  truth_json TEXT NOT NULL,
  freshness_json TEXT NOT NULL,
  lineage_json TEXT NOT NULL,
  dimension_refs_json TEXT NOT NULL,
  measures_json TEXT NOT NULL,
  source_event_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  payload_digest TEXT NOT NULL,
  UNIQUE(fact_type, grain_key)
);
CREATE INDEX IF NOT EXISTS idx_analytics_facts_type_as_of ON analytics_facts(fact_type, as_of, fact_id);
CREATE INDEX IF NOT EXISTS idx_analytics_facts_event_time ON analytics_facts(event_time, fact_id);

CREATE TABLE IF NOT EXISTS analytics_dimension_versions (
  dimension_version_id TEXT PRIMARY KEY,
  dimension_type TEXT NOT NULL,
  natural_key TEXT NOT NULL,
  valid_from TEXT NOT NULL,
  valid_to TEXT,
  is_current INTEGER NOT NULL CHECK(is_current IN (0, 1)),
  attributes_json TEXT NOT NULL,
  truth_json TEXT NOT NULL,
  freshness_json TEXT NOT NULL,
  lineage_json TEXT NOT NULL,
  payload_digest TEXT NOT NULL,
  UNIQUE(dimension_type, natural_key, valid_from)
);
CREATE INDEX IF NOT EXISTS idx_analytics_dimensions_as_of
  ON analytics_dimension_versions(dimension_type, natural_key, valid_from, valid_to);
CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_dimensions_current
  ON analytics_dimension_versions(dimension_type, natural_key) WHERE is_current = 1;
${factViews}
`
});
