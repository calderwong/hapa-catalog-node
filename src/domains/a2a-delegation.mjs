import { randomUUID } from 'node:crypto';

const A2A_VERSION = '1.0';
const STATES = Object.freeze({
  submitted: 'TASK_STATE_SUBMITTED',
  working: 'TASK_STATE_WORKING',
  completed: 'TASK_STATE_COMPLETED',
  failed: 'TASK_STATE_FAILED',
  canceled: 'TASK_STATE_CANCELED',
  input_required: 'TASK_STATE_INPUT_REQUIRED',
  rejected: 'TASK_STATE_REJECTED',
  auth_required: 'TASK_STATE_AUTH_REQUIRED'
});
const TERMINAL = new Set([STATES.completed, STATES.failed, STATES.canceled, STATES.rejected]);
const TRANSITIONS = {
  [STATES.submitted]: [STATES.working, STATES.completed, STATES.failed, STATES.canceled, STATES.input_required, STATES.rejected, STATES.auth_required],
  [STATES.working]: [STATES.completed, STATES.failed, STATES.canceled, STATES.input_required, STATES.auth_required],
  [STATES.input_required]: [STATES.working, STATES.canceled, STATES.failed],
  [STATES.auth_required]: [STATES.working, STATES.canceled, STATES.failed]
};

const now = () => new Date().toISOString();
const id = prefix => `${prefix}_${randomUUID()}`;
const enc = value => JSON.stringify(value ?? null);
const dec = (value, fallback) => { try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; } };
const required = (value, field) => { const text = String(value || '').trim(); if (!text) throw new Error(`${field} is required`); return text; };

function assertNoPrivateMaterial(value, path = 'a2a') {
  const forbidden = /(secret|password|token_value|api_key|private_key|credential_value|private_memory|memory_content)/i;
  if (Array.isArray(value)) return value.forEach((entry, index) => assertNoPrivateMaterial(entry, `${path}[${index}]`));
  if (!value || typeof value !== 'object') return;
  for (const [key, entry] of Object.entries(value)) {
    if (forbidden.test(key)) throw new Error(`${path}.${key} is outside the A2A projection boundary`);
    assertNoPrivateMaterial(entry, `${path}.${key}`);
  }
}

function validateParts(parts, field = 'parts') {
  if (!Array.isArray(parts) || !parts.length) throw new Error(`${field} must contain at least one Part`);
  for (const [index, part] of parts.entries()) {
    const variants = ['text', 'raw', 'url', 'data'].filter(key => part?.[key] !== undefined);
    if (variants.length !== 1) throw new Error(`${field}[${index}] must contain exactly one of text, raw, url, or data`);
  }
}

function decodeTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    contextId: row.context_id,
    status: dec(row.status, {}),
    artifacts: dec(row.artifacts, []),
    history: dec(row.history, []),
    metadata: dec(row.metadata, {}),
    delegation: {
      clientAgentId: row.client_agent_id,
      targetAgentId: row.target_agent_id,
      skillId: row.skill_id,
      scopeGrant: dec(row.scope_grant, []),
      auth: dec(row.auth_projection, {}),
      costLimit: row.cost_limit,
      costUsed: row.cost_used,
      timeoutMs: row.timeout_ms,
      deadline: row.deadline,
      idempotencyKey: row.idempotency_key
    },
    updates: dec(row.updates, []),
    source: dec(row.source, {}),
    actor: row.actor,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class A2ADelegationDomain {
  constructor(store, operatorShells) {
    this.store = store;
    this.db = store.db;
    this.operatorShells = operatorShells;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS a2a_tasks (
        id TEXT PRIMARY KEY,
        context_id TEXT NOT NULL,
        client_agent_id TEXT NOT NULL,
        target_agent_id TEXT NOT NULL,
        skill_id TEXT NOT NULL,
        status TEXT NOT NULL,
        artifacts TEXT NOT NULL,
        history TEXT NOT NULL,
        metadata TEXT NOT NULL,
        scope_grant TEXT NOT NULL,
        auth_projection TEXT NOT NULL,
        cost_limit REAL NOT NULL,
        cost_used REAL NOT NULL,
        timeout_ms INTEGER NOT NULL,
        deadline TEXT NOT NULL,
        idempotency_key TEXT NOT NULL UNIQUE,
        updates TEXT NOT NULL,
        source TEXT NOT NULL,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_a2a_tasks_context ON a2a_tasks(context_id, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_a2a_tasks_target ON a2a_tasks(target_agent_id, updated_at DESC);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.a2a-delegation.v1',
      a2a_protocol_version: A2A_VERSION,
      binding: 'HTTP+JSON',
      official_operations: ['message:send', 'tasks.get', 'tasks.list', 'tasks.cancel'],
      task_states: Object.values(STATES),
      projection_boundary: {
        allowed: ['agent_card', 'messages', 'task_status', 'artifacts', 'scope_grant', 'cost_timeout_policy', 'provenance'],
        excluded: ['private_memory', 'credential_values', 'implementation_details', 'unprojected_tenant_state']
      },
      streaming: false,
      long_running_updates: 'durable polling projection',
      content_type: 'application/a2a+json'
    };
  }

  agentCard(agentId, { base_url = 'http://127.0.0.1:8770/v1/a2a' } = {}) {
    const projection = this.operatorShells.registryProjection(agentId);
    if (!projection.ok) return projection;
    const agent = projection.projection;
    const shellIds = new Set(agent.shell_refs.map(ref => ref.shell_id));
    const shells = this.operatorShells.listShells({ registry_agent_id: agentId, limit: 100 }).shells.filter(shell => shellIds.has(shell.id));
    const card = {
      name: agent.name,
      description: shells.map(shell => shell.mission).join(' '),
      supportedInterfaces: [{ url: `${String(base_url).replace(/\/$/, '')}/agents/${encodeURIComponent(agentId)}`, protocolBinding: 'HTTP+JSON', protocolVersion: A2A_VERSION }],
      provider: { url: 'https://hapa.ai', organization: 'Hapa' },
      version: '1.0.0',
      documentationUrl: 'https://hapa.ai',
      capabilities: { streaming: false, pushNotifications: false, extendedAgentCard: true, extensions: [{ uri: 'https://hapa.ai/extensions/shell-scope/v1', description: 'Scope-minimized Hapa Operator Shell delegation.', required: true, params: { canonicalAgentId: agent.agent_id, shellRefs: agent.shell_refs.map(ref => ({ shellId: ref.shell_id, scopeKey: ref.scope_key })) } }] },
      securitySchemes: { bearerAuth: { httpAuthSecurityScheme: { scheme: 'Bearer', bearerFormat: 'opaque local credential' } } },
      securityRequirements: [{ bearerAuth: [] }],
      defaultInputModes: ['application/json', 'text/plain'],
      defaultOutputModes: ['application/json', 'text/plain'],
      skills: agent.capabilities.map(capability => ({
        id: capability.id,
        name: capability.id,
        description: capability.description || `Execute ${capability.id} within the projected Shell scope.`,
        tags: [...new Set([capability.id.split('.')[0], ...shells.map(shell => shell.archetype)])],
        inputModes: ['application/json', 'text/plain'],
        outputModes: ['application/json']
      }))
    };
    assertNoPrivateMaterial(card);
    return { ok: true, agentCard: card };
  }

  sendMessage(input = {}) {
    assertNoPrivateMaterial(input);
    const message = input.message || {};
    const messageId = required(message.messageId, 'message.messageId');
    validateParts(message.parts, 'message.parts');
    if (message.role !== 'ROLE_USER') throw new Error('client message role must be ROLE_USER');
    const clientAgentId = required(input.clientAgentId || input.client_agent_id, 'clientAgentId');
    const targetAgentId = required(input.targetAgentId || input.target_agent_id, 'targetAgentId');
    const skillId = required(input.skillId || input.skill_id, 'skillId');
    const card = this.agentCard(targetAgentId, input);
    if (!card.ok) return card;
    if (!card.agentCard.skills.some(skill => skill.id === skillId)) {
      return { ok: false, error_code: 'a2a_skill_not_supported', message: skillId };
    }
    const idempotencyKey = required(input.idempotencyKey || input.idempotency_key || messageId, 'idempotencyKey');
    const replay = decodeTask(this.db.prepare('SELECT * FROM a2a_tasks WHERE idempotency_key = ?').get(idempotencyKey));
    if (replay) return { ok: true, replayed: true, task: replay };
    const authorizedScopes = new Set((input.authorization?.scopeKeys || input.authorization?.scope_keys || []).map(String));
    const requestedScopes = (input.requestedScopeKeys || input.requested_scope_keys || []).map(String);
    const targetScopes = new Set(card.agentCard.capabilities.extensions[0].params.shellRefs.map(ref => ref.scopeKey));
    const scopeGrant = requestedScopes.filter(scope => authorizedScopes.has('*') || authorizedScopes.has(scope)).filter(scope => targetScopes.has(scope));
    if (!scopeGrant.length) return { ok: false, error_code: 'a2a_scope_denied', message: 'No requested scope is both authorized and advertised.' };
    const permissions = new Set(input.authorization?.permissions || []);
    if (!permissions.has('a2a:delegate') && !permissions.has('*')) return { ok: false, error_code: 'a2a_authorization_denied', message: 'a2a:delegate is required.' };
    const costLimit = Number(input.costLimit ?? input.cost_limit ?? 0);
    const estimatedCost = Number(input.estimatedCost ?? input.estimated_cost ?? 0);
    if (!Number.isFinite(costLimit) || costLimit < 0 || estimatedCost > costLimit) return { ok: false, error_code: 'a2a_cost_limit_exceeded', message: `${estimatedCost} > ${costLimit}` };
    const timeoutMs = Math.min(300000, Math.max(100, Number(input.timeoutMs ?? input.timeout_ms ?? 30000)));
    const createdAt = now();
    const deadline = new Date(Date.now() + timeoutMs).toISOString();
    const contextId = message.contextId || input.contextId || id('a2a_context');
    const taskId = input.id || id('a2a_task');
    const clientMessage = { ...message, contextId, taskId, metadata: { ...(message.metadata || {}), projected: true } };
    const status = { state: STATES.submitted, timestamp: createdAt };
    const updates = [{ taskId, contextId, status, metadata: { sequence: 1, eventType: 'TaskStatusUpdateEvent' } }];
    const row = {
      id: taskId,
      context_id: contextId,
      client_agent_id: clientAgentId,
      target_agent_id: targetAgentId,
      skill_id: skillId,
      status,
      artifacts: [],
      history: [clientMessage],
      metadata: { projected: true, estimatedCost, truthClass: input.truthClass || input.truth_class || 'unclassified' },
      scope_grant: scopeGrant,
      auth_projection: { principal: input.authorization?.principal || clientAgentId, permissions: [...permissions].sort(), authentication: input.authorization?.authentication || 'bearer', credentialValuesPersisted: false },
      cost_limit: costLimit,
      cost_used: 0,
      timeout_ms: timeoutMs,
      deadline,
      idempotency_key: idempotencyKey,
      updates,
      source: input.source || {},
      actor: input.actor || clientAgentId,
      created_at: createdAt,
      updated_at: createdAt
    };
    this.db.prepare(`INSERT INTO a2a_tasks(id,context_id,client_agent_id,target_agent_id,skill_id,status,artifacts,history,metadata,scope_grant,auth_projection,cost_limit,cost_used,timeout_ms,deadline,idempotency_key,updates,source,actor,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(row.id, row.context_id, row.client_agent_id, row.target_agent_id, row.skill_id, enc(row.status), enc(row.artifacts), enc(row.history), enc(row.metadata), enc(row.scope_grant), enc(row.auth_projection), row.cost_limit, row.cost_used, row.timeout_ms, row.deadline, row.idempotency_key, enc(row.updates), enc(row.source), row.actor, row.created_at, row.updated_at);
    this.store.audit({ actor: row.actor, action: 'a2a.task.submitted', objectType: 'a2a_task', objectId: taskId, summary: `${clientAgentId} -> ${targetAgentId} / ${skillId}`, payload: { scope_grant: scopeGrant, cost_limit: costLimit, timeout_ms: timeoutMs, auth: row.auth_projection, private_state_projected: false } });
    return { ok: true, replayed: false, task: this.getTask(taskId).task };
  }

  transition(taskId, input = {}) {
    assertNoPrivateMaterial(input);
    const current = this.getTask(taskId);
    if (!current.ok) return current;
    const task = current.task;
    const nextState = STATES[input.state] || input.state;
    if (!Object.values(STATES).includes(nextState)) throw new Error(`unsupported A2A task state: ${nextState}`);
    if (TERMINAL.has(task.status.state)) return { ok: false, error_code: 'a2a_task_terminal', message: task.status.state };
    if (!(TRANSITIONS[task.status.state] || []).includes(nextState)) throw new Error(`invalid A2A transition: ${task.status.state} -> ${nextState}`);
    const timestamp = now();
    const agentMessage = input.message ? {
      messageId: input.message.messageId || id('a2a_message'), contextId: task.contextId, taskId,
      role: 'ROLE_AGENT', parts: input.message.parts || [{ text: String(input.message.text || '') }],
      metadata: { ...(input.message.metadata || {}), projected: true }
    } : null;
    if (agentMessage) validateParts(agentMessage.parts, 'message.parts');
    const artifacts = [...task.artifacts];
    const updates = [...task.updates];
    for (const artifactInput of input.artifacts || []) {
      validateParts(artifactInput.parts, 'artifact.parts');
      const artifact = {
        artifactId: artifactInput.artifactId || id('a2a_artifact'),
        name: artifactInput.name || '', description: artifactInput.description || '', parts: artifactInput.parts,
        metadata: { ...(artifactInput.metadata || {}), provenance: { taskId, targetAgentId: task.delegation.targetAgentId, skillId: task.delegation.skillId, createdAt: timestamp, ...(artifactInput.metadata?.provenance || {}) } }
      };
      artifacts.push(artifact);
      updates.push({ taskId, contextId: task.contextId, artifact, append: false, lastChunk: true, metadata: { sequence: updates.length + 1, eventType: 'TaskArtifactUpdateEvent' } });
    }
    const costUsed = task.delegation.costUsed + Number(input.costUsed ?? input.cost_used ?? 0);
    const effectiveState = costUsed > task.delegation.costLimit ? STATES.failed : nextState;
    const status = { state: effectiveState, timestamp, ...(agentMessage ? { message: agentMessage } : {}) };
    updates.push({ taskId, contextId: task.contextId, status, metadata: { sequence: updates.length + 1, eventType: 'TaskStatusUpdateEvent', final: TERMINAL.has(effectiveState) } });
    const history = agentMessage ? [...task.history, agentMessage] : task.history;
    const metadata = { ...task.metadata, ...(input.metadata || {}), costLimitExceeded: costUsed > task.delegation.costLimit };
    this.db.prepare('UPDATE a2a_tasks SET status=?,artifacts=?,history=?,metadata=?,cost_used=?,updates=?,updated_at=? WHERE id=?')
      .run(enc(status), enc(artifacts), enc(history), enc(metadata), costUsed, enc(updates), timestamp, taskId);
    this.store.audit({ actor: input.actor || task.delegation.targetAgentId, action: `a2a.task.${effectiveState.replace('TASK_STATE_', '').toLowerCase()}`, objectType: 'a2a_task', objectId: taskId, summary: `${task.status.state} -> ${effectiveState}`, payload: { artifacts: artifacts.map(item => item.artifactId), cost_used: costUsed, terminal: TERMINAL.has(effectiveState), private_state_projected: false } });
    return { ok: true, task: this.getTask(taskId).task };
  }

  cancel(taskId, input = {}) {
    return this.transition(taskId, { ...input, state: 'canceled', message: input.message || { text: input.reason || 'Canceled by delegating agent.' } });
  }

  getTask(taskId) {
    const task = decodeTask(this.db.prepare('SELECT * FROM a2a_tasks WHERE id = ?').get(taskId));
    return task ? { ok: true, task } : { ok: false, error_code: 'a2a_task_not_found', message: taskId };
  }

  tasks({ contextId = '', context_id = '', status = '', targetAgentId = '', target_agent_id = '', pageSize = 100 } = {}) {
    const filters = []; const values = [];
    const context = contextId || context_id; const target = targetAgentId || target_agent_id;
    if (context) { filters.push('context_id = ?'); values.push(context); }
    if (target) { filters.push('target_agent_id = ?'); values.push(target); }
    values.push(Math.max(1, Math.min(500, Number(pageSize || 100))));
    let rows = this.db.prepare(`SELECT * FROM a2a_tasks${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY updated_at DESC,id LIMIT ?`).all(...values).map(decodeTask);
    if (status) rows = rows.filter(task => task.status.state === status);
    return { ok: true, tasks: rows, nextPageToken: '' };
  }

  updates(taskId, { afterSequence = 0 } = {}) {
    const task = this.getTask(taskId);
    if (!task.ok) return task;
    return { ok: true, taskId, updates: task.task.updates.filter(update => Number(update.metadata?.sequence || 0) > Number(afterSequence || 0)), terminal: TERMINAL.has(task.task.status.state) };
  }

  seedConformanceDemo({ actor = 'demo-seed' } = {}) {
    const source = { fixture: 'northstar-outfitters-v1', truth_class: 'fixture_proof', a2a_protocol: A2A_VERSION };
    const base = {
      clientAgentId: 'agent-demo-atlas', targetAgentId: 'agent-demo-cascadia', skillId: 'forecast.run',
      requestedScopeKeys: ['geography:northstar-us|geography:northstar-us-west|product_line:northstar-outdoor-tech'],
      authorization: { principal: 'agent-demo-atlas', authentication: 'bearer', permissions: ['a2a:delegate'], scopeKeys: ['*'] },
      costLimit: 10, estimatedCost: 1, timeoutMs: 30000, truthClass: 'fixture_proof', source, actor
    };
    const make = (key, text) => this.sendMessage({ ...base, idempotencyKey: `demo:a2a:${key}:v1`, message: { messageId: `message-demo-a2a-${key}`, role: 'ROLE_USER', parts: [{ text }] } }).task;
    let completed = make('completed', 'Produce the scoped demand forecast artifact.');
    if (completed.status.state === STATES.submitted) completed = this.transition(completed.id, { state: 'working', costUsed: 0.2, message: { text: 'Forecast computation started.' }, actor }).task;
    if (completed.status.state === STATES.working) completed = this.transition(completed.id, { state: 'completed', costUsed: 0.8, artifacts: [{ artifactId: 'artifact-demo-a2a-forecast', name: 'Scoped forecast', parts: [{ data: { p10: 420, p50: 510, p90: 630 } }], metadata: { provenance: { sourceRefs: ['shell-forecast-demo-cascadia-v1'], truthClass: 'fixture_proof' } } }], actor }).task;
    let failed = make('failed', 'Exercise an agent failure.');
    if (failed.status.state === STATES.submitted) failed = this.transition(failed.id, { state: 'failed', costUsed: 0.3, message: { text: 'Reference failure injected.' }, actor }).task;
    let canceled = make('canceled', 'Exercise task cancellation.');
    if (canceled.status.state === STATES.submitted) canceled = this.cancel(canceled.id, { reason: 'Reference cancellation test.', actor }).task;
    let longRunning = make('long-running', 'Exercise durable progress updates.');
    if (longRunning.status.state === STATES.submitted) longRunning = this.transition(longRunning.id, { state: 'working', costUsed: 0.1, message: { text: '25% complete.' }, metadata: { progress: 0.25 }, actor }).task;
    return { ok: true, truth_class: 'fixture_proof', production_credit: false, tasks: { completed, failed, canceled, long_running: longRunning }, private_state_projected: false, credentials_projected: false };
  }
}

export function createA2ADelegationDomain(store, operatorShells) {
  return new A2ADelegationDomain(store, operatorShells);
}
