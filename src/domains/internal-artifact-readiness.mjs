const INVENTORY_TYPES = ['images', 'videos', 'models', 'documents'];

export function sanitizeAvatarMetadata(avatar = {}) {
  const inventory = Object.fromEntries(INVENTORY_TYPES.map(type => [
    type,
    Array.isArray(avatar[type]) ? avatar[type].length : 0
  ]));
  const missing = ['images', 'videos', 'models'].filter(type => inventory[type] === 0);
  const imageScarcity = Math.round(Math.max(0, 1 - Math.min(1, inventory.images / 5)) * 20);
  const riskScore = Math.min(100, imageScarcity + (inventory.videos === 0 ? 30 : 0) + (inventory.models === 0 ? 50 : 0));

  return {
    id: String(avatar.id),
    name: String(avatar.name || avatar.id),
    latestModifiedAt: String(avatar.latestModifiedAt || ''),
    inventory_counts: inventory,
    readiness: {
      state: missing.length === 0 ? 'complete_media' : 'supply_risk',
      missing_required_types: missing,
      risk_score: riskScore,
      latest_modified_at: String(avatar.latestModifiedAt || '')
    }
  };
}

export function aggregateAvatarInventory(cohort = []) {
  return cohort.reduce((counts, avatar) => {
    counts.avatars += 1;
    for (const type of INVENTORY_TYPES) counts[type] += avatar.inventory_counts[type];
    return counts;
  }, { avatars: 0, images: 0, videos: 0, models: 0, documents: 0 });
}

export function rankAvatarSupplyRisks(cohort = []) {
  return cohort.map(avatar => ({
    avatar_id: avatar.id,
    sku: `HAPA-AVATAR-${avatar.id.toUpperCase()}`,
    ...avatar.readiness,
    inventory_counts: avatar.inventory_counts
  })).sort((left, right) =>
    right.risk_score - left.risk_score
    || left.latest_modified_at.localeCompare(right.latest_modified_at)
    || left.avatar_id.localeCompare(right.avatar_id)
  );
}

export function buildAvatarReadinessRecommendation(riskRows = []) {
  if (riskRows.length === 0) throw new Error('At least one risk row is required.');
  const highest = riskRows[0];
  return {
    action: 'prioritize_next_embodiment_package',
    avatar_id: highest.avatar_id,
    sku: highest.sku,
    rationale: `${highest.avatar_id} has the highest approved cohort completeness risk (${highest.risk_score}) and the oldest modification timestamp among tied records.`,
    demand_forecast_claimed: false
  };
}
