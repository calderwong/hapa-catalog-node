import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BUYER_SAFE_LORE_CLAIM_CONTRACT_ID,
  LORE_CLAIM_STATES,
  validateBuyerSafeLoreProjection
} from '../src/domains/lore-canon-projection/schema.mjs';
import { projectBuyerSafeLoreClaim, sanitizeLoreText } from '../src/domains/lore-canon-projection/projector.mjs';

const schema = JSON.parse(readFileSync(new URL('../docs/contracts/hapa.buyer-safe-lore-claim.v1.schema.json', import.meta.url)));
const fixture = JSON.parse(readFileSync(new URL('../docs/contracts/examples/hapa.buyer-safe-lore-claims.v1.example.json', import.meta.url)));
const documentation = readFileSync(new URL('../docs/BUYER_SAFE_LORE_CANON_PROJECTION.md', import.meta.url), 'utf8');

test('HCAT-688 schema is closed and keeps every required epistemic state distinct', () => {
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.contract_id.const, BUYER_SAFE_LORE_CLAIM_CONTRACT_ID);
  assert.deepEqual(schema.properties.claim_state.enum, LORE_CLAIM_STATES);
  assert.deepEqual(fixture.claims.map(claim => claim.claim_state), LORE_CLAIM_STATES);
});

test('missing, disputed, provider-specific, superseded, and unreviewed claims retain source, time, actor, and evidence', () => {
  const outputs = fixture.claims.map(projectBuyerSafeLoreClaim);
  assert.deepEqual(outputs.map(output => output.claim_state), LORE_CLAIM_STATES);
  assert.equal(new Set(outputs.map(output => output.presentation.state_label)).size, LORE_CLAIM_STATES.length);
  for (const output of outputs) {
    assert.deepEqual(validateBuyerSafeLoreProjection(output), { ok: true, errors: [] });
    assert.ok(output.attribution.provider_id);
    assert.ok(output.attribution.source_ref);
    assert.ok(output.attribution.actor_ref);
    assert.ok(output.attribution.actor_role);
    assert.ok(output.time.observed_at);
    assert.ok(output.time.projected_at);
    assert.ok(output.evidence.length >= 1);
    assert.ok(output.evidence.every(item => item.ref && item.digest && item.observed_at));
    assert.match(output.presentation.display_copy, new RegExp(output.presentation.state_label, 'i'));
  }
  assert.equal(outputs[0].presentation.sanitized_claim_text, null);
  assert.match(outputs[1].presentation.qualifier, /Sources disagree/);
  assert.match(outputs[2].presentation.qualifier, /named provider/);
  assert.match(outputs[3].presentation.display_copy, /Replaced by/);
  assert.match(outputs[4].presentation.display_copy, /Review is pending/);
});

test('archive Markdown, SQLite query mirror, and buyer projection retain separate non-escalating roles', () => {
  const output = projectBuyerSafeLoreClaim(fixture.claims[1]);
  assert.deepEqual(output.source_roles, {
    archive_markdown: {
      role: 'authoritative_record_of_attributed_claim', record_ref: fixture.claims[1].archive_markdown.record_ref,
      revision: fixture.claims[1].archive_markdown.revision, digest: fixture.claims[1].archive_markdown.digest
    },
    sqlite_query_mirror: {
      role: 'rebuildable_query_mirror', snapshot_ref: fixture.claims[1].sqlite_query_mirror.snapshot_ref,
      row_key: fixture.claims[1].sqlite_query_mirror.row_key, fingerprint: fixture.claims[1].sqlite_query_mirror.fingerprint,
      synced_at: fixture.claims[1].sqlite_query_mirror.synced_at
    },
    catalog_projection: { role: 'buyer_safe_read_model' }
  });
  assert.deepEqual(output.authority, {
    archive_record: 'claim_record_only', query_mirror: 'index_only', projection: 'presentation_only',
    canon: 'none', commerce: 'none', authority_effect: 'none'
  });
});

test('strict sanitation strips paths, Markdown destinations, prompts, credentials, raw evidence, and private fields', () => {
  const input = fixture.claims.find(claim => claim.claim_state === 'provider_specific');
  const output = projectBuyerSafeLoreClaim(input);
  const serialized = JSON.stringify(output);
  for (const forbidden of ['/Users/', 'file://', 'do-not-leak', 'reveal private seeds', 'buyer copy should proclaim', 'operator-only', 'raw_body', 'private_notes', 'local_path']) assert.equal(serialized.includes(forbidden), false, forbidden);
  assert.match(output.presentation.sanitized_claim_text, /Forecast Friend/);
  assert.match(output.presentation.sanitized_claim_text, /credential removed/);
  assert.equal(output.evidence[0].raw_body, undefined);
  assert.equal(output.evidence[0].path, undefined);
  assert.equal(sanitizeLoreText('<script>bad()</script> Lore'), 'bad() Lore');
});

test('projection is deterministic, input-immutable, output-detached, and deeply frozen', () => {
  const input = structuredClone(fixture.claims[3]);
  const before = structuredClone(input);
  const first = projectBuyerSafeLoreClaim(input);
  const second = projectBuyerSafeLoreClaim(structuredClone(input));
  assert.deepEqual(first, second);
  assert.deepEqual(input, before);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.presentation), true);
  input.claim_text = 'mutated after projection';
  assert.notEqual(first.presentation.sanitized_claim_text, input.claim_text);
});

test('state-specific requirements fail closed instead of collapsing uncertainty', () => {
  const missing = structuredClone(fixture.claims[0]); delete missing.absence_reason;
  assert.throws(() => projectBuyerSafeLoreClaim(missing), /absence_reason/);
  const disputed = structuredClone(fixture.claims[1]); disputed.disputed_with = [];
  assert.throws(() => projectBuyerSafeLoreClaim(disputed), /conflicting claim refs/);
  const superseded = structuredClone(fixture.claims[3]); delete superseded.superseded_by;
  assert.throws(() => projectBuyerSafeLoreClaim(superseded), /successor ref/);
  const unreviewed = structuredClone(fixture.claims[4]); unreviewed.review_status = 'approved';
  assert.throws(() => projectBuyerSafeLoreClaim(unreviewed), /pending review status/);
});

test('fluent copy and query projection can never gain canon, commerce, or write authority', () => {
  for (const input of fixture.claims) {
    const output = projectBuyerSafeLoreClaim(input);
    assert.equal(output.authority.authority_effect, 'none');
    assert.equal(output.authority.canon, 'none');
    assert.equal(output.authority.commerce, 'none');
    assert.deepEqual(output.effects, { archive_writes: 0, query_writes: 0, canon_writes: 0, commerce_writes: 0, source_writes: 0, external_writes: 0 });
  }
  const escalated = structuredClone(projectBuyerSafeLoreClaim(fixture.claims[2]));
  escalated.authority.canon = 'universal';
  assert.match(validateBuyerSafeLoreProjection(escalated).errors.join(' '), /no canon or commerce authority/);
});

test('documentation preserves archive/query authority boundaries and zero-write replay', () => {
  assert.match(documentation, /authoritative record that a particular actor or provider made a particular claim/);
  assert.match(documentation, /SQLite\/query mirror is a rebuildable search index/);
  assert.match(documentation, /fluency does not increase its canon or commerce authority/);
  assert.match(documentation, /zero writes/);
});
