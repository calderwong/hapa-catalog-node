import { randomUUID } from 'node:crypto';

const SCOPE_DIMENSIONS = Object.freeze([
  'geography',
  'product_line',
  'product_type',
  'brand',
  'portfolio',
  'channel',
  'customer',
  'supplier'
]);

const AUTONOMY_MODES = Object.freeze(['observe', 'recommend', 'simulate', 'execute_bounded']);
const SHELL_ARCHETYPES = Object.freeze(['geography', 'product_line', 'product_type', 'brand', 'portfolio', 'cross_functional']);

function nowIso() {
  return new Date().toISOString();
}

function makeId(prefix) {
  return `${prefix}_${randomUUID()}`;
}

function encode(value) {
  return JSON.stringify(value ?? null);
}

function decode(value, fallback) {
  if (value == null || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function uniqueStrings(values = []) {
  return [...new Set((Array.isArray(values) ? values : [values]).map(value => String(value || '').trim()).filter(Boolean))];
}

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function hasNegativeNumber(value) {
  if (typeof value === 'number') return value < 0;
  if (Array.isArray(value)) return value.some(hasNegativeNumber);
  if (value && typeof value === 'object') return Object.values(value).some(hasNegativeNumber);
  return false;
}

function decodeScope(row) {
  if (!row) return null;
  return {
    ...row,
    attributes: decode(row.attributes, {}),
    active: isEffective(row)
  };
}

function decodeShell(row) {
  if (!row) return null;
  return {
    ...row,
    scope_selectors: decode(row.scope_selectors, {}),
    capabilities: decode(row.capabilities, []),
    policies: decode(row.policies, {}),
    budget_envelope: decode(row.budget_envelope, {}),
    memory_refs: decode(row.memory_refs, []),
    success_metrics: decode(row.success_metrics, []),
    source: decode(row.source, {}),
    cadence: decode(row.cadence, {}),
    decision_rights: decode(row.decision_rights, {})
  };
}

function isEffective(scope, at = nowIso()) {
  const timestamp = new Date(at).getTime();
  const starts = scope.effective_from ? new Date(scope.effective_from).getTime() : Number.NEGATIVE_INFINITY;
  const ends = scope.effective_to ? new Date(scope.effective_to).getTime() : Number.POSITIVE_INFINITY;
  return timestamp >= starts && timestamp < ends;
}

export class OperatorShellDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS business_scopes (
        id TEXT PRIMARY KEY,
        dimension TEXT NOT NULL,
        scope_key TEXT NOT NULL,
        name TEXT NOT NULL,
        parent_scope_id TEXT REFERENCES business_scopes(id),
        effective_from TEXT NOT NULL,
        effective_to TEXT,
        attributes TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(dimension, scope_key, effective_from)
      );
      CREATE INDEX IF NOT EXISTS idx_business_scopes_dimension ON business_scopes(dimension, scope_key, effective_from, effective_to);

      CREATE TABLE IF NOT EXISTS operator_shells (
        id TEXT PRIMARY KEY,
        registry_agent_id TEXT NOT NULL,
        name TEXT NOT NULL,
        archetype TEXT NOT NULL,
        mission TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        autonomy_mode TEXT NOT NULL DEFAULT 'recommend',
        scope_selectors TEXT NOT NULL DEFAULT '{}',
        capabilities TEXT NOT NULL DEFAULT '[]',
        policies TEXT NOT NULL DEFAULT '{}',
        budget_envelope TEXT NOT NULL DEFAULT '{}',
        memory_refs TEXT NOT NULL DEFAULT '[]',
        success_metrics TEXT NOT NULL DEFAULT '[]',
        source TEXT NOT NULL DEFAULT '{}',
        cadence TEXT NOT NULL DEFAULT '{}',
        decision_rights TEXT NOT NULL DEFAULT '{}',
        version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_operator_shells_agent ON operator_shells(registry_agent_id, status);
      CREATE INDEX IF NOT EXISTS idx_operator_shells_archetype ON operator_shells(archetype, status);
      CREATE TABLE IF NOT EXISTS operator_shell_history (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL REFERENCES operator_shells(id),
        version INTEGER NOT NULL,
        event_type TEXT NOT NULL,
        actor TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        created_at TEXT NOT NULL,
        UNIQUE(shell_id, version, event_type)
      );
      CREATE INDEX IF NOT EXISTS idx_operator_shell_history_shell ON operator_shell_history(shell_id, version DESC);
    `);
    this.ensureColumn('operator_shells', 'source', "TEXT NOT NULL DEFAULT '{}'");
    this.ensureColumn('operator_shells', 'cadence', "TEXT NOT NULL DEFAULT '{}'");
    this.ensureColumn('operator_shells', 'decision_rights', "TEXT NOT NULL DEFAULT '{}'");
    this.ensureColumn('operator_shells', 'version', 'INTEGER NOT NULL DEFAULT 1');
  }

  ensureColumn(table, column, definition) {
    const columns = this.db.prepare(`PRAGMA table_info(${table})`).all().map(entry => entry.name);
    if (!columns.includes(column)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.operator-shell.v1',
      north_star: 'A network of accountable agent-identities that understands local retail markets from the bottom up and turns that understanding into governed commercial action and learning.',
      identity_boundary: {
        registry_owner: 'hapa-agent-registry-node',
        registry_fields: ['stable_agent_id', 'display_identity', 'runtime_presence', 'capability_discovery'],
        catalog_owner: 'hapa-catalog-node',
        catalog_fields: ['business_scope', 'mission', 'memory', 'policies', 'capital', 'decision_rights', 'actions', 'outcomes']
      },
      shell_archetypes: [...SHELL_ARCHETYPES],
      scope_dimensions: [...SCOPE_DIMENSIONS],
      autonomy_modes: [...AUTONOMY_MODES],
      operating_loop: ['sense', 'remember', 'forecast', 'propose', 'council', 'allocate', 'simulate', 'act', 'acknowledge', 'measure', 'learn'],
      required_fields: ['registry_agent_id', 'name', 'archetype', 'mission', 'scope_selectors'],
      truth_policy: {
        fixtures_are_proof_of_shape_only: true,
        external_actions_default_to_simulation: true,
        outcomes_require_acknowledged_evidence: true
      }
    };
  }

  listScopes({ dimension = '', active = null, at = nowIso(), limit = 500 } = {}) {
    const effectiveAt = at || nowIso();
    const rows = dimension
      ? this.db.prepare('SELECT * FROM business_scopes WHERE dimension = ? ORDER BY name, effective_from DESC LIMIT ?').all(dimension, Number(limit))
      : this.db.prepare('SELECT * FROM business_scopes ORDER BY dimension, name, effective_from DESC LIMIT ?').all(Number(limit));
    const scopes = rows.map(decodeScope).filter(scope => active == null || isEffective(scope, effectiveAt) === Boolean(active));
    return { ok: true, at: effectiveAt, scopes: scopes.map(scope => ({ ...scope, active: isEffective(scope, effectiveAt) })) };
  }

  upsertScope(input = {}) {
    const id = String(input.id || '').trim() || makeId('scope');
    const dimension = required(input.dimension, 'dimension');
    if (!SCOPE_DIMENSIONS.includes(dimension)) throw new Error(`unsupported scope dimension: ${dimension}`);
    const scopeKey = required(input.scope_key || input.scopeKey, 'scope_key');
    const name = required(input.name, 'name');
    const effectiveFrom = input.effective_from || input.effectiveFrom || nowIso();
    const effectiveTo = input.effective_to || input.effectiveTo || null;
    const parentScopeId = input.parent_scope_id || input.parentScopeId || null;
    if (parentScopeId && !this.db.prepare('SELECT id FROM business_scopes WHERE id = ?').get(parentScopeId)) {
      throw new Error(`parent business scope not found: ${parentScopeId}`);
    }
    if (effectiveTo && new Date(effectiveTo).getTime() <= new Date(effectiveFrom).getTime()) {
      throw new Error('effective_to must be later than effective_from');
    }
    const existing = this.db.prepare('SELECT created_at FROM business_scopes WHERE id = ?').get(id);
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO business_scopes (
        id, dimension, scope_key, name, parent_scope_id, effective_from, effective_to, attributes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        dimension = excluded.dimension,
        scope_key = excluded.scope_key,
        name = excluded.name,
        parent_scope_id = excluded.parent_scope_id,
        effective_from = excluded.effective_from,
        effective_to = excluded.effective_to,
        attributes = excluded.attributes,
        updated_at = excluded.updated_at
    `).run(
      id,
      dimension,
      scopeKey,
      name,
      parentScopeId,
      effectiveFrom,
      effectiveTo,
      encode(input.attributes || {}),
      existing?.created_at || timestamp,
      timestamp
    );
    const scope = decodeScope(this.db.prepare('SELECT * FROM business_scopes WHERE id = ?').get(id));
    this.store.audit({
      actor: input.actor || 'local_operator',
      action: existing ? 'business_scope.updated' : 'business_scope.created',
      objectType: 'business_scope',
      objectId: id,
      summary: `${dimension} scope ${name}`,
      payload: { dimension, scope_key: scopeKey, parent_scope_id: parentScopeId, effective_from: effectiveFrom, effective_to: effectiveTo }
    });
    return { ok: true, scope };
  }

  listShells({ status = '', archetype = '', registry_agent_id = '', registryAgentId = '', limit = 200 } = {}) {
    const filters = [];
    const values = [];
    if (status) { filters.push('status = ?'); values.push(status); }
    if (archetype) { filters.push('archetype = ?'); values.push(archetype); }
    const agentId = registry_agent_id || registryAgentId;
    if (agentId) { filters.push('registry_agent_id = ?'); values.push(agentId); }
    values.push(Number(limit));
    const sql = `SELECT * FROM operator_shells${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY name LIMIT ?`;
    return { ok: true, shells: this.db.prepare(sql).all(...values).map(decodeShell) };
  }

  getShell(id) {
    const shell = decodeShell(this.db.prepare('SELECT * FROM operator_shells WHERE id = ?').get(id));
    if (!shell) return { ok: false, error_code: 'operator_shell_not_found', message: id };
    return { ok: true, shell, resolved_scope: this.resolveScope(id).resolved_scope };
  }

  upsertShell(input = {}) {
    const id = String(input.id || '').trim() || makeId('shell');
    const registryAgentId = required(input.registry_agent_id || input.registryAgentId, 'registry_agent_id');
    const name = required(input.name, 'name');
    const archetype = required(input.archetype, 'archetype');
    if (!SHELL_ARCHETYPES.includes(archetype)) throw new Error(`unsupported shell archetype: ${archetype}`);
    const mission = required(input.mission, 'mission');
    const autonomyMode = input.autonomy_mode || input.autonomyMode || 'recommend';
    if (!AUTONOMY_MODES.includes(autonomyMode)) throw new Error(`unsupported autonomy mode: ${autonomyMode}`);
    const scopeSelectors = input.scope_selectors || input.scopeSelectors || {};
    const selectedScopeIds = uniqueStrings([
      ...(scopeSelectors.scope_ids || scopeSelectors.scopeIds || []),
      ...(scopeSelectors.include_scope_ids || scopeSelectors.includeScopeIds || [])
    ]);
    const excludedScopeIds = uniqueStrings(scopeSelectors.exclude_scope_ids || scopeSelectors.excludeScopeIds || []);
    const savedSetIds = uniqueStrings(scopeSelectors.saved_set_ids || scopeSelectors.savedSetIds || []);
    if (!selectedScopeIds.length && scopeSelectors.scope_all !== true && scopeSelectors.scopeAll !== true) {
      throw new Error('scope_selectors must name at least one business scope or explicitly set scope_all');
    }
    const unknownScopeIds = [...selectedScopeIds, ...excludedScopeIds, ...savedSetIds]
      .filter(scopeId => !this.db.prepare('SELECT id FROM business_scopes WHERE id = ?').get(scopeId));
    if (unknownScopeIds.length) throw new Error(`business scopes not found: ${unknownScopeIds.join(', ')}`);
    if (selectedScopeIds.some(scopeId => excludedScopeIds.includes(scopeId))) throw new Error('a business scope cannot be both included and excluded');
    const budgetEnvelope = input.budget_envelope || input.budgetEnvelope || {};
    if (hasNegativeNumber(budgetEnvelope)) throw new Error('budget envelope values cannot be negative');
    const policies = input.policies || {};
    if (autonomyMode === 'execute_bounded' && !uniqueStrings(policies.allowed_actions || policies.allowedActions || []).length) {
      throw new Error('execute_bounded requires at least one explicitly allowed action');
    }
    const existing = this.db.prepare('SELECT * FROM operator_shells WHERE id = ?').get(id);
    const version = Number(existing?.version || 0) + 1;
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO operator_shells (
        id, registry_agent_id, name, archetype, mission, status, autonomy_mode, scope_selectors,
        capabilities, policies, budget_envelope, memory_refs, success_metrics, source, cadence, decision_rights,
        version, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        registry_agent_id = excluded.registry_agent_id,
        name = excluded.name,
        archetype = excluded.archetype,
        mission = excluded.mission,
        status = excluded.status,
        autonomy_mode = excluded.autonomy_mode,
        scope_selectors = excluded.scope_selectors,
        capabilities = excluded.capabilities,
        policies = excluded.policies,
        budget_envelope = excluded.budget_envelope,
        memory_refs = excluded.memory_refs,
        success_metrics = excluded.success_metrics,
        source = excluded.source,
        cadence = excluded.cadence,
        decision_rights = excluded.decision_rights,
        version = excluded.version,
        updated_at = excluded.updated_at
    `).run(
      id,
      registryAgentId,
      name,
      archetype,
      mission,
      input.status || existing?.status || 'active',
      autonomyMode,
      encode({ ...scopeSelectors, scope_ids: selectedScopeIds, exclude_scope_ids: excludedScopeIds, saved_set_ids: savedSetIds }),
      encode(uniqueStrings(input.capabilities || [])),
      encode(policies),
      encode(budgetEnvelope),
      encode(uniqueStrings(input.memory_refs || input.memoryRefs || [])),
      encode(input.success_metrics || input.successMetrics || []),
      encode(input.source || {}),
      encode(input.cadence || {}),
      encode(input.decision_rights || input.decisionRights || {}),
      version,
      existing?.created_at || timestamp,
      timestamp
    );
    this.store.audit({
      actor: input.actor || 'local_operator',
      action: existing ? 'operator_shell.updated' : 'operator_shell.created',
      objectType: 'operator_shell',
      objectId: id,
      summary: `${name} / ${archetype}`,
      payload: { registry_agent_id: registryAgentId, autonomy_mode: autonomyMode, scope_ids: selectedScopeIds, version }
    });
    const result = this.getShell(id);
    this.recordHistory(result.shell, existing ? 'updated' : 'created', input.actor || 'local_operator');
    return { ...result, history_event: existing ? 'updated' : 'created' };
  }

  recordHistory(shell, eventType, actor = 'local_operator') {
    this.db.prepare(`
      INSERT INTO operator_shell_history (id, shell_id, version, event_type, actor, snapshot, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(makeId('shell_history'), shell.id, shell.version, eventType, actor, encode(shell), nowIso());
  }

  shellHistory(shellId, { limit = 100 } = {}) {
    const rows = this.db.prepare(`
      SELECT * FROM operator_shell_history WHERE shell_id = ? ORDER BY version DESC, created_at DESC LIMIT ?
    `).all(shellId, Number(limit)).map(row => ({ ...row, snapshot: decode(row.snapshot, {}) }));
    return { ok: true, shell_id: shellId, history: rows };
  }

  cloneShell(shellId, input = {}) {
    const source = this.getShell(shellId);
    if (!source.ok) return source;
    const clonedId = String(input.id || '').trim() || makeId('shell');
    return this.upsertShell({
      ...source.shell,
      ...input,
      id: clonedId,
      registry_agent_id: input.registry_agent_id || input.registryAgentId || source.shell.registry_agent_id,
      name: input.name || `${source.shell.name} Copy`,
      status: input.status || 'draft',
      source: { ...(source.shell.source || {}), cloned_from_shell_id: shellId, cloned_from_version: source.shell.version },
      actor: input.actor || 'local_operator'
    });
  }

  changeShellStatus(shellId, status, { actor = 'local_operator', reason = '' } = {}) {
    const allowedStatuses = ['draft', 'active', 'paused', 'retired'];
    if (!allowedStatuses.includes(status)) throw new Error(`unsupported shell status: ${status}`);
    const row = this.db.prepare('SELECT * FROM operator_shells WHERE id = ?').get(shellId);
    if (!row) return { ok: false, error_code: 'operator_shell_not_found', message: shellId };
    const transitions = {
      draft: ['active', 'retired'],
      active: ['paused', 'retired'],
      paused: ['active', 'retired'],
      retired: []
    };
    if (row.status !== status && !transitions[row.status]?.includes(status)) throw new Error(`invalid shell lifecycle transition: ${row.status} -> ${status}`);
    if (row.status === status) return this.getShell(shellId);
    const version = Number(row.version || 1) + 1;
    this.db.prepare('UPDATE operator_shells SET status = ?, version = ?, updated_at = ? WHERE id = ?').run(status, version, nowIso(), shellId);
    const result = this.getShell(shellId);
    this.recordHistory(result.shell, status, actor);
    this.store.audit({
      actor,
      action: `operator_shell.${status}`,
      objectType: 'operator_shell',
      objectId: shellId,
      summary: `${row.status} -> ${status}`,
      payload: { from: row.status, to: status, reason, version }
    });
    return { ...result, transition: { from: row.status, to: status, reason } };
  }

  resolveScope(shellId, { at = nowIso() } = {}) {
    const effectiveAt = at || nowIso();
    const shell = decodeShell(this.db.prepare('SELECT * FROM operator_shells WHERE id = ?').get(shellId));
    if (!shell) return { ok: false, error_code: 'operator_shell_not_found', message: shellId };
    const allScopes = this.db.prepare('SELECT * FROM business_scopes ORDER BY dimension, name').all().map(decodeScope);
    const byId = new Map(allScopes.map(scope => [scope.id, scope]));
    const selectedIds = shell.scope_selectors.scope_all === true || shell.scope_selectors.scopeAll === true
      ? allScopes.map(scope => scope.id)
      : uniqueStrings([
        ...(shell.scope_selectors.scope_ids || shell.scope_selectors.scopeIds || []),
        ...(shell.scope_selectors.saved_set_ids || shell.scope_selectors.savedSetIds || [])
      ]);
    const excludedIds = new Set(uniqueStrings(shell.scope_selectors.exclude_scope_ids || shell.scope_selectors.excludeScopeIds || []));
    const resolved = [];
    const seen = new Set();
    const addWithAncestors = scope => {
      if (!scope || seen.has(scope.id) || !isEffective(scope, effectiveAt)) return;
      if (scope.parent_scope_id) addWithAncestors(byId.get(scope.parent_scope_id));
      seen.add(scope.id);
      resolved.push(scope);
    };
    selectedIds.forEach(id => addWithAncestors(byId.get(id)));
    const included = resolved.filter(scope => !excludedIds.has(scope.id));
    const dimensions = Object.fromEntries(SCOPE_DIMENSIONS.map(dimension => [dimension, included.filter(scope => scope.dimension === dimension)]));
    return {
      ok: true,
      shell_id: shellId,
      at: effectiveAt,
      resolved_scope: {
        selectors: shell.scope_selectors,
        scopes: included,
        dimensions,
        intersection_key: SCOPE_DIMENSIONS.flatMap(dimension => dimensions[dimension].map(scope => `${dimension}:${scope.scope_key}`)).join('|') || 'portfolio:*'
      }
    };
  }

  validateLattice({ at = nowIso() } = {}) {
    const effectiveAt = at || nowIso();
    const shells = this.listShells({ status: 'active', limit: 1000 }).shells;
    const assignments = shells.map(shell => ({ shell, resolved: this.resolveScope(shell.id, { at: effectiveAt }).resolved_scope }));
    const byIntersection = new Map();
    for (const assignment of assignments) {
      const list = byIntersection.get(assignment.resolved.intersection_key) || [];
      list.push(assignment.shell.id);
      byIntersection.set(assignment.resolved.intersection_key, list);
    }
    const duplicateOwnership = [...byIntersection.entries()]
      .filter(([, shellIds]) => shellIds.length > 1)
      .map(([intersection_key, shell_ids]) => ({ intersection_key, shell_ids }));
    const coveredScopeIds = new Set(assignments.flatMap(assignment => assignment.resolved.scopes.map(scope => scope.id)));
    const activeScopes = this.listScopes({ active: true, at: effectiveAt, limit: 5000 }).scopes;
    const gaps = activeScopes.filter(scope => !coveredScopeIds.has(scope.id)).map(scope => ({ scope_id: scope.id, dimension: scope.dimension, name: scope.name }));
    const authorityConflicts = [];
    for (let leftIndex = 0; leftIndex < assignments.length; leftIndex += 1) {
      for (let rightIndex = leftIndex + 1; rightIndex < assignments.length; rightIndex += 1) {
        const left = assignments[leftIndex];
        const right = assignments[rightIndex];
        if (left.shell.autonomy_mode !== 'execute_bounded' || right.shell.autonomy_mode !== 'execute_bounded') continue;
        const overlap = left.resolved.scopes.map(scope => scope.id).filter(id => right.resolved.scopes.some(scope => scope.id === id));
        const sharedActions = uniqueStrings(left.shell.policies?.allowed_actions || []).filter(action => uniqueStrings(right.shell.policies?.allowed_actions || []).includes(action));
        if (overlap.length && sharedActions.length) authorityConflicts.push({ shell_ids: [left.shell.id, right.shell.id], overlapping_scope_ids: overlap, shared_actions: sharedActions });
      }
    }
    return {
      ok: duplicateOwnership.length === 0 && authorityConflicts.length === 0,
      at: effectiveAt,
      summary: {
        active_shells: shells.length,
        active_scopes: activeScopes.length,
        duplicate_ownership: duplicateOwnership.length,
        gaps: gaps.length,
        authority_conflicts: authorityConflicts.length
      },
      duplicate_ownership: duplicateOwnership,
      gaps,
      authority_conflicts: authorityConflicts,
      assignments: assignments.map(assignment => ({ shell_id: assignment.shell.id, intersection_key: assignment.resolved.intersection_key }))
    };
  }

  registryCapabilityContract() {
    return {
      ok: true,
      contract: 'hapa.registry-business-capability.v1',
      projection: 'hapa.catalog-registry-projection.v1',
      canonical_identity: 'operator_shell.registry_agent_id',
      registry_owner: 'hapa-agent-registry-node',
      catalog_owner: 'hapa-catalog-node',
      advertised_fields: ['capabilities', 'endpoints', 'supported_action_types', 'supported_artifact_types', 'shell_refs', 'owner', 'lifecycle'],
      excluded_fields: ['memory_refs', 'policies', 'budget_envelope', 'decision_rights', 'credentials', 'private_memory'],
      offline_behavior: 'Catalog projections remain searchable when the registry is unavailable; registry records remain independently durable when the catalog is unavailable.'
    };
  }

  registryProjections({ agent_id = '', agentId = '', q = '', capability = '', action_type = '', actionType = '', artifact_type = '', artifactType = '' } = {}) {
    const requestedAgentId = agent_id || agentId;
    const rows = this.listShells({ registry_agent_id: requestedAgentId, limit: 5000 }).shells;
    const grouped = new Map();
    for (const shell of rows) {
      const group = grouped.get(shell.registry_agent_id) || [];
      group.push(shell);
      grouped.set(shell.registry_agent_id, group);
    }
    const artifactForCapability = capabilityId => {
      if (capabilityId.includes('forecast')) return 'forecast';
      if (capabilityId.includes('inventory') || capabilityId.includes('purchase')) return 'inventory_purchase_plan';
      if (capabilityId.includes('marketing') || capabilityId.includes('media')) return 'commercial_proposal_pack';
      if (capabilityId.includes('catalog') || capabilityId.includes('assortment')) return 'catalog_change';
      if (capabilityId.includes('capital')) return 'capital_allocation_scenario';
      if (capabilityId.includes('council')) return 'council_session';
      if (capabilityId.includes('logistics') || capabilityId.includes('fulfillment')) return 'logistics_plan';
      return 'market_intelligence_brief';
    };
    const projections = [...grouped.entries()].map(([canonicalAgentId, shells]) => {
      shells.sort((a, b) => a.id.localeCompare(b.id));
      const capabilityIds = uniqueStrings(shells.flatMap(shell => shell.capabilities)).sort();
      const shellRefs = shells.map(shell => ({
        shell_id: shell.id,
        node_id: 'hapa-catalog-node',
        scope_key: this.resolveScope(shell.id).resolved_scope?.intersection_key || '',
        lifecycle: shell.status,
        required_permissions: []
      }));
      return {
        contract: 'hapa.registry-business-capability.v1',
        projection: 'hapa.catalog-registry-projection.v1',
        agent_id: canonicalAgentId,
        name: shells[0].name,
        owner: 'hapa-catalog-node',
        lifecycle: shells.some(shell => shell.status === 'active') ? 'active' : shells[0].status,
        capabilities: capabilityIds.map(id => ({ id, version: '1.0.0', description: '', required_permissions: [] })),
        endpoints: [{ id: 'catalog-agent-capabilities', url: `/v1/agent-registry-projections/${encodeURIComponent(canonicalAgentId)}`, method: 'GET', protocol: 'local_http', required_permissions: [] }],
        supported_action_types: capabilityIds,
        supported_artifact_types: uniqueStrings(capabilityIds.map(artifactForCapability)).sort(),
        shell_refs: shellRefs,
        source_node: 'hapa-catalog-node',
        registry_status: 'not_contacted',
        truth_class: shells.every(shell => shell.source?.truth_class === 'fixture_proof') ? 'fixture_proof' : 'catalog_projection'
      };
    }).filter(row => {
      const requestedCapability = String(capability || '').trim();
      const requestedAction = String(action_type || actionType || '').trim();
      const requestedArtifact = String(artifact_type || artifactType || '').trim();
      const needle = String(q || '').trim().toLowerCase();
      if (requestedCapability && !row.capabilities.some(item => item.id === requestedCapability)) return false;
      if (requestedAction && !row.supported_action_types.includes(requestedAction)) return false;
      if (requestedArtifact && !row.supported_artifact_types.includes(requestedArtifact)) return false;
      if (!needle) return true;
      return [row.agent_id, row.name, ...row.capabilities.map(item => item.id), ...row.shell_refs.map(item => item.shell_id)]
        .some(value => String(value).toLowerCase().includes(needle));
    }).sort((a, b) => a.agent_id.localeCompare(b.agent_id));
    return { ok: true, contract: 'hapa.catalog-registry-projection-search.v1', projections, count: projections.length };
  }

  registryProjection(agentId) {
    const result = this.registryProjections({ agent_id: agentId });
    const projection = result.projections[0] || null;
    return projection ? { ok: true, projection } : { ok: false, error_code: 'registry_agent_projection_not_found', message: agentId };
  }

  async discoverRegistryCapabilities(options = {}) {
    const local = this.registryProjections(options).projections;
    const registryUrl = String(options.registry_url || options.registryUrl || process.env.HAPA_AGENT_REGISTRY_URL || '').replace(/\/$/, '');
    if (!registryUrl) {
      return {
        ok: true, contract: 'hapa.registry-catalog-discovery.v1', registry_status: 'offline',
        degraded_mode: 'catalog_projection', results: local.map(row => ({ ...row, registry_status: 'offline', identity_status: 'catalog_only' })),
        canonical_agent_id_agreement: true
      };
    }
    const search = new URL(`${registryUrl}/v1/agents/search/capabilities`);
    for (const [source, target] of [['q', 'q'], ['capability', 'capability'], ['action_type', 'action_type'], ['artifact_type', 'artifact_type']]) {
      const value = options[source] || options[source.replace('_type', 'Type')];
      if (value) search.searchParams.set(target, value);
    }
    const headers = {};
    const token = String(options.registry_token || options.registryToken || process.env.HAPA_AGENT_REGISTRY_TOKEN || '');
    if (token) headers.authorization = `Bearer ${token}`;
    const permissions = uniqueStrings(options.permissions || []);
    if (permissions.length) headers['x-hapa-permissions'] = permissions.join(',');
    try {
      const response = await fetch(search, { headers, signal: AbortSignal.timeout(Number(options.timeout_ms || options.timeoutMs || 1500)) });
      if (!response.ok) throw new Error(`registry_http_${response.status}`);
      const payload = await response.json();
      const registryRows = Array.isArray(payload.results) ? payload.results : [];
      const localById = new Map(local.map(row => [row.agent_id, row]));
      const registryById = new Map(registryRows.map(row => [row.agent_id, row]));
      const ids = [...new Set([...localById.keys(), ...registryById.keys()])].sort();
      const results = ids.map(agentId => {
        const catalog = localById.get(agentId) || null;
        const registry = registryById.get(agentId) || null;
        return {
          ...(registry || catalog),
          agent_id: agentId,
          registry_status: 'online',
          identity_status: registry && catalog ? 'registry_and_catalog' : registry ? 'registry_only' : 'catalog_only',
          catalog_shell_refs: catalog?.shell_refs || [],
          canonical_agent_id_agreement: !registry || !catalog || registry.agent_id === catalog.agent_id
        };
      });
      return {
        ok: true, contract: 'hapa.registry-catalog-discovery.v1', registry_status: 'online', degraded_mode: null,
        results, canonical_agent_id_agreement: results.every(row => row.canonical_agent_id_agreement !== false)
      };
    } catch (error) {
      return {
        ok: true, contract: 'hapa.registry-catalog-discovery.v1', registry_status: 'offline', degraded_mode: 'catalog_projection',
        registry_error: String(error.message || error),
        results: local.map(row => ({ ...row, registry_status: 'offline', identity_status: 'catalog_only' })),
        canonical_agent_id_agreement: true
      };
    }
  }

  seedLovableDemo({ actor = 'demo-seed', reset = false } = {}) {
    const company = {
      id: 'org-northstar-outfitters-demo',
      name: 'Northstar Outfitters',
      kind: 'retail_distribution_demo',
      external_keys: { fixture: 'northstar-outfitters-v1' },
      metadata: { truth_class: 'fixture_proof', story: 'Omnichannel outdoor technology retailer and regional distributor.' }
    };
    const scopes = [
      { id: 'scope-demo-portfolio', dimension: 'portfolio', scope_key: 'northstar-all', name: 'Northstar Portfolio', attributes: { fixture: true } },
      { id: 'scope-demo-us', dimension: 'geography', scope_key: 'northstar-us', name: 'United States', attributes: { kind: 'country', external_keys: { iso: 'US' } } },
      { id: 'scope-demo-west', dimension: 'geography', scope_key: 'northstar-us-west', name: 'US West', parent_scope_id: 'scope-demo-us', attributes: { store_clusters: ['coastal-flagship', 'mountain-outpost'], trade_area_refs: ['seattle', 'portland', 'denver'], demand_character: 'early-adopter-outdoor' } },
      { id: 'scope-demo-northeast', dimension: 'geography', scope_key: 'northstar-us-northeast', name: 'US Northeast', parent_scope_id: 'scope-demo-us', attributes: { store_clusters: ['urban-commuter', 'seasonal-resort'], trade_area_refs: ['boston', 'new-york', 'burlington'], demand_character: 'commuter-and-seasonal' } },
      { id: 'scope-demo-outdoor-tech', dimension: 'product_line', scope_key: 'northstar-outdoor-tech', name: 'Outdoor Technology', attributes: { margin_band: 'premium', seasonality: 'spring-holiday' } },
      { id: 'scope-demo-wearables', dimension: 'product_type', scope_key: 'northstar-wearables', name: 'Trail Wearables', parent_scope_id: 'scope-demo-outdoor-tech', attributes: { replenishment: 'fast' } },
      { id: 'scope-demo-navigation', dimension: 'product_type', scope_key: 'northstar-navigation', name: 'Navigation and Safety', parent_scope_id: 'scope-demo-outdoor-tech', attributes: { replenishment: 'constrained' } },
      { id: 'scope-demo-summit-track', dimension: 'brand', scope_key: 'northstar-summit-track', name: 'Summit Track', attributes: { positioning: 'premium-performance', co_op_rate: 0.04 } },
      { id: 'scope-demo-tidewater', dimension: 'brand', scope_key: 'northstar-tidewater', name: 'Tidewater Labs', attributes: { positioning: 'accessible-innovation', co_op_rate: 0.02 } },
      { id: 'scope-demo-ecommerce', dimension: 'channel', scope_key: 'northstar-ecommerce', name: 'Direct Ecommerce', attributes: { service_level: 'two-day' } },
      { id: 'scope-demo-stores', dimension: 'channel', scope_key: 'northstar-stores', name: 'Northstar Stores', attributes: { count: 18 } },
      { id: 'scope-demo-supplier-apex', dimension: 'supplier', scope_key: 'northstar-apex-electronics', name: 'Apex Electronics', attributes: { lead_time_days: 42, constraint: 'semiconductor-allocation' } }
    ].map(scope => ({ ...scope, effective_from: '2026-01-01T00:00:00.000Z', attributes: { ...(scope.attributes || {}), fixture: true, truth_class: 'fixture_proof' } }));
    const shells = [
      { id: 'shell-demo-atlas', registry_agent_id: 'agent-demo-atlas', name: 'Atlas', archetype: 'portfolio', demo_role: 'portfolio_council', mission: 'Balance growth, margin, cash, and service across Northstar Outfitters.', autonomy_mode: 'recommend', scope_ids: ['scope-demo-portfolio'], budget: 450000, capabilities: ['portfolio.sense', 'capital.allocate', 'council.convene'] },
      { id: 'shell-demo-cascadia', registry_agent_id: 'agent-demo-cascadia', name: 'Cascadia', archetype: 'geography', demo_role: 'leaf_operator', mission: 'Own profitable outdoor-tech growth and availability in the US West.', autonomy_mode: 'simulate', scope_ids: ['scope-demo-west', 'scope-demo-outdoor-tech'], budget: 125000, capabilities: ['market.sense', 'forecast.run', 'inventory.propose', 'marketing.propose'] },
      { id: 'shell-demo-beacon', registry_agent_id: 'agent-demo-beacon', name: 'Beacon', archetype: 'geography', demo_role: 'leaf_operator', mission: 'Adapt assortment, inventory, and campaigns to Northeast commuter and seasonal demand.', autonomy_mode: 'simulate', scope_ids: ['scope-demo-northeast', 'scope-demo-outdoor-tech'], budget: 95000, capabilities: ['market.sense', 'forecast.run', 'inventory.propose', 'logistics.propose'] },
      { id: 'shell-demo-summit', registry_agent_id: 'agent-demo-summit', name: 'Summit', archetype: 'brand', demo_role: 'leaf_operator', mission: 'Grow Summit Track while protecting premium positioning and co-op economics.', autonomy_mode: 'recommend', scope_ids: ['scope-demo-summit-track'], budget: 80000, capabilities: ['brand.sense', 'catalog.govern', 'media.propose', 'supplier.negotiate'] },
      { id: 'shell-demo-trail', registry_agent_id: 'agent-demo-trail', name: 'Trail', archetype: 'product_line', demo_role: 'category_council', mission: 'Optimize the outdoor technology line across lifecycle, demand, supply, and margin.', autonomy_mode: 'simulate', scope_ids: ['scope-demo-outdoor-tech'], budget: 160000, capabilities: ['category.sense', 'forecast.run', 'purchase.propose', 'pricing.propose', 'council.convene'] },
      { id: 'shell-demo-pulse', registry_agent_id: 'agent-demo-pulse', name: 'Pulse', archetype: 'product_type', demo_role: 'leaf_operator', mission: 'Keep trail wearables in stock without trapping cash in slow variants.', autonomy_mode: 'simulate', scope_ids: ['scope-demo-wearables'], budget: 70000, capabilities: ['demand.sense', 'forecast.run', 'inventory.propose', 'purchase.propose'] },
      { id: 'shell-demo-current', registry_agent_id: 'agent-demo-current', name: 'Current', archetype: 'brand', demo_role: 'leaf_operator', mission: 'Build Tidewater Labs through accessible innovation and disciplined channel execution.', autonomy_mode: 'recommend', scope_ids: ['scope-demo-tidewater'], budget: 55000, capabilities: ['brand.sense', 'assortment.propose', 'media.propose'] },
      { id: 'shell-demo-mercator', registry_agent_id: 'agent-demo-mercator', name: 'Mercator', archetype: 'cross_functional', demo_role: 'channel_council', mission: 'Turn digital shelf, conversion, and fulfillment signals into coordinated ecommerce action.', autonomy_mode: 'simulate', scope_ids: ['scope-demo-ecommerce'], budget: 90000, capabilities: ['commerce.sense', 'catalog.govern', 'media.propose', 'fulfillment.propose', 'council.convene'] }
    ];
    const ids = { scopes: scopes.map(scope => scope.id), shells: shells.map(shell => shell.id) };
    if (reset) {
      for (const shellId of ids.shells) {
        this.db.prepare('DELETE FROM operator_shell_history WHERE shell_id = ?').run(shellId);
        this.db.prepare('DELETE FROM operator_shells WHERE id = ?').run(shellId);
      }
      for (const scopeId of [...ids.scopes].reverse()) this.db.prepare('DELETE FROM business_scopes WHERE id = ?').run(scopeId);
    }
    this.store.upsertOrganization(company);
    const created = { scopes: 0, shells: 0, cards: 0 };
    for (const scope of scopes) {
      if (this.db.prepare('SELECT id FROM business_scopes WHERE id = ?').get(scope.id)) continue;
      this.upsertScope({ ...scope, actor });
      created.scopes += 1;
    }
    for (const shell of shells) {
      if (this.db.prepare('SELECT id FROM operator_shells WHERE id = ?').get(shell.id)) continue;
      this.upsertShell({
        ...shell,
        scope_selectors: { scope_ids: shell.scope_ids },
        budget_envelope: { currency: 'USD', period: 'quarter', limit: shell.budget, committed: 0 },
        policies: { external_writes: 'simulation_only', allowed_actions: [] },
        cadence: { daily_brief: true, council: 'weekly', forecast: 'weekly' },
        success_metrics: ['revenue', 'gross_margin', 'in_stock_rate', 'working_capital_turns'],
        source: { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof', demo_role: shell.demo_role },
        actor
      });
      this.store.upsertHapaCard({
        id: `card-${shell.id}`,
        card_kind: 'avatar',
        name: `${shell.name} Operator`,
        owner_identity_id: 'local_operator',
        organization_id: company.id,
        source_node: 'hapa-agent-registry-node',
        card_ref: shell.registry_agent_id,
        skills: shell.capabilities,
        context: { shell_id: shell.id, mission: shell.mission, truth_class: 'fixture_proof' },
        tags: ['operator-shell', shell.archetype, 'fixture'],
        status: 'active'
      });
      created.shells += 1;
      created.cards += 1;
    }
    return {
      ok: true,
      truth_class: 'fixture_proof',
      production_credit: false,
      reset,
      company,
      created,
      scopes: this.listScopes({ active: true, limit: 500 }).scopes.filter(scope => ids.scopes.includes(scope.id)),
      shells: this.listShells({ limit: 200 }).shells.filter(shell => ids.shells.includes(shell.id)),
      lattice: this.validateLattice()
    };
  }
}

export function createOperatorShellDomain(store) {
  return new OperatorShellDomain(store);
}
