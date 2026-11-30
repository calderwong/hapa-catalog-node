import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateAvatarInventory,
  buildAvatarReadinessRecommendation,
  rankAvatarSupplyRisks,
  sanitizeAvatarMetadata
} from '../src/domains/internal-artifact-readiness.mjs';

test('avatar pilot sanitization exposes counts, identity, and readiness only', () => {
  const sanitized = sanitizeAvatarMetadata({
    id: 'cj',
    name: 'CJ',
    latestModifiedAt: '2026-01-01T00:00:00.000Z',
    images: [{ path: '/Users/private/image.png', imageText: 'secret' }],
    videos: [],
    models: [],
    documents: [{ dossierText: 'private' }],
    prompt: 'excluded'
  });

  assert.deepEqual(Object.keys(sanitized), ['id', 'name', 'latestModifiedAt', 'inventory_counts', 'readiness']);
  assert.deepEqual(sanitized.inventory_counts, { images: 1, videos: 0, models: 0, documents: 1 });
  assert.equal(sanitized.readiness.risk_score, 96);
  assert.equal(JSON.stringify(sanitized).includes('/Users/'), false);
  assert.equal(JSON.stringify(sanitized).includes('secret'), false);
  assert.equal(JSON.stringify(sanitized).includes('prompt'), false);
});

test('avatar readiness ranking is deterministic and never claims demand evidence', () => {
  const cohort = [
    sanitizeAvatarMetadata({ id: 'newer', images: [{}], latestModifiedAt: '2026-02-01T00:00:00.000Z' }),
    sanitizeAvatarMetadata({ id: 'older', images: [{}], latestModifiedAt: '2026-01-01T00:00:00.000Z' })
  ];
  const risks = rankAvatarSupplyRisks(cohort);
  const recommendation = buildAvatarReadinessRecommendation(risks);

  assert.equal(risks[0].avatar_id, 'older');
  assert.equal(recommendation.avatar_id, 'older');
  assert.equal(recommendation.demand_forecast_claimed, false);
  assert.deepEqual(aggregateAvatarInventory(cohort), { avatars: 2, images: 2, videos: 0, models: 0, documents: 0 });
});
