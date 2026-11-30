#!/usr/bin/env node
import {
  combinedSourceSummary,
  readAvatarBuilderCardCatalog,
  readDevProtoCardCatalog
} from '../src/domains/hapa-card-source-adapters.mjs';

const devProto = readDevProtoCardCatalog();
const avatarBuilder = readAvatarBuilderCardCatalog();
const sources = [devProto, avatarBuilder];
const errors = [];
const unitIds = new Set();

for (const source of sources) {
  const productIds = new Set(source.products.map(record => record.product.product_id));
  const poolIds = new Set();
  for (const record of source.inventory) {
    const pool = record.pool;
    if (poolIds.has(pool.pool_id)) errors.push(`duplicate pool_id ${pool.pool_id}`);
    poolIds.add(pool.pool_id);
    if (!productIds.has(pool.product_id)) errors.push(`pool ${pool.pool_id} has unknown product ${pool.product_id}`);
    const bucketTotal = Object.values(pool.buckets).reduce((sum, value) => sum + value, 0);
    if (bucketTotal !== pool.total_units) errors.push(`pool ${pool.pool_id} bucket total ${bucketTotal} != ${pool.total_units}`);
    if (record.units.length !== pool.total_units) errors.push(`pool ${pool.pool_id} unit length ${record.units.length} != ${pool.total_units}`);
    const assignments = new Set();
    const observedBuckets = { image: 0, video: 0, model: 0, audio: 0, document: 0, other: 0 };
    for (const unit of record.units) {
      if (unitIds.has(unit.media_unit_id)) errors.push(`duplicate media_unit_id ${unit.media_unit_id}`);
      unitIds.add(unit.media_unit_id);
      if (assignments.has(unit.assignment_key)) errors.push(`duplicate assignment_key in ${pool.pool_id}: ${unit.assignment_key}`);
      assignments.add(unit.assignment_key);
      if (unit.pool_id !== pool.pool_id || unit.product_id !== pool.product_id) errors.push(`unit ${unit.media_unit_id} does not resolve its containing pool`);
      observedBuckets[unit.media_type] += 1;
    }
    if (JSON.stringify(observedBuckets) !== JSON.stringify(pool.buckets)) errors.push(`pool ${pool.pool_id} typed unit counts do not match buckets`);
  }
  for (const item of source.quarantine) {
    for (const field of ['quarantine_id', 'source_media_id', 'reason_code', 'reason', 'source_record_path', 'suggested_remediation', 'status']) {
      if (!item[field]) errors.push(`quarantine ${item.quarantine_id || '<unknown>'} missing ${field}`);
    }
  }
}

const summary = combinedSourceSummary(devProto, avatarBuilder);
const completeness = {
  hapa_dev_proto: {
    source_media_records: devProto.summary.accepted_media.total + devProto.summary.quarantined_media,
    accepted: devProto.summary.accepted_media.total,
    quarantined: devProto.summary.quarantined_media
  },
  hapa_avatar_builder: {
    source_media_records: avatarBuilder.summary.accepted_media.total + avatarBuilder.summary.quarantined_media,
    accepted: avatarBuilder.summary.accepted_media.total,
    quarantined: avatarBuilder.summary.quarantined_media
  }
};

if (completeness.hapa_dev_proto.source_media_records !== 1765) errors.push('Dev Proto media completeness does not reconcile to 1,765 source records.');
if (completeness.hapa_avatar_builder.source_media_records !== 6152) errors.push('Avatar Builder media completeness does not reconcile to 6,152 direct assets.');
if (summary.accepted_media.total !== unitIds.size) errors.push(`portfolio total ${summary.accepted_media.total} != unique unit IDs ${unitIds.size}`);

const report = {
  ok: errors.length === 0,
  contract: 'hapa.card-media-inventory.v1',
  inventory_semantics: 'one_assignable_media_record_one_unit',
  completeness,
  portfolio: summary,
  unique_media_unit_ids: unitIds.size,
  quarantine: [...devProto.quarantine, ...avatarBuilder.quarantine],
  errors
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!report.ok) process.exitCode = 1;
