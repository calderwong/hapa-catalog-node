import { createHash, randomUUID } from 'node:crypto';

const STAGES = Object.freeze(['shadow', 'recommend', 'approval_required', 'execute_bounded']);
const TRUTH_CLASSES = Object.freeze(['fixture_proof', 'scaffold', 'live_integration', 'human_review', 'production_evidence']);
const nowIso = () => new Date().toISOString();
const makeId = prefix => `${prefix}_${randomUUID()}`;
const encode = value => JSON.stringify(value ?? null);
const decode = (value, fallback) => {
  try { return value == null ? fallback : JSON.parse(value); } catch { return fallback; }
};

function required(value, field) {
  const normalized = String(value || '').trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}

function snapshotHash(snapshot) {
  return createHash('sha256').update(JSON.stringify(canonical(snapshot))).digest('hex');
}

function decodeProgram(row) {
  if (!row) return null;
  return {
    ...row,
    scope_keys: decode(row.scope_keys, []),
    thresholds: decode(row.thresholds, {}),
    evidence_gate: decode(row.evidence_gate, {}),
    source: decode(row.source, {})
  };
}

function decodeRun(row) {
  if (!row) return null;
  return {
    ...row,
    snapshot: decode(row.snapshot, {}),
    recommendation: decode(row.recommendation, {}),
    expected_value: decode(row.expected_value, {}),
    policy_checks: decode(row.policy_checks, []),
    actual_outcome: decode(row.actual_outcome, {}),
    counterfactual_limitations: decode(row.counterfactual_limitations, []),
    comparison: decode(row.comparison, {})
  };
}

export class AutonomyStageDomain {
  constructor(store, authorityCapital) {
    this.store = store;
    this.db = store.db;
    this.authorityCapital = authorityCapital;
    this.migrate();
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS autonomy_programs (
        id TEXT PRIMARY KEY,
        shell_id TEXT NOT NULL,
        action_type TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'shadow',
        scope_keys TEXT NOT NULL DEFAULT '[]',
        thresholds TEXT NOT NULL DEFAULT '{}',
        evidence_gate TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'active',
        version INTEGER NOT NULL DEFAULT 1,
        source TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(shell_id, action_type)
      );
      CREATE INDEX IF NOT EXISTS idx_autonomy_programs_shell ON autonomy_programs(shell_id, stage, status);

      CREATE TABLE IF NOT EXISTS autonomy_replay_runs (
        id TEXT PRIMARY KEY,
        program_id TEXT NOT NULL REFERENCES autonomy_programs(id),
        as_of TEXT NOT NULL,
        snapshot_hash TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        recommendation TEXT NOT NULL,
        expected_value TEXT NOT NULL,
        policy_checks TEXT NOT NULL,
        actual_outcome TEXT NOT NULL,
        counterfactual_limitations TEXT NOT NULL,
        comparison TEXT NOT NULL,
        external_writes INTEGER NOT NULL DEFAULT 0,
        truth_class TEXT NOT NULL,
        idempotency_key TEXT UNIQUE,
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_autonomy_replay_program ON autonomy_replay_runs(program_id, as_of, created_at);

      CREATE TABLE IF NOT EXISTS autonomy_stage_events (
        id TEXT PRIMARY KEY,
        program_id TEXT NOT NULL REFERENCES autonomy_programs(id),
        event_type TEXT NOT NULL,
        from_stage TEXT NOT NULL,
        to_stage TEXT NOT NULL,
        evidence TEXT NOT NULL DEFAULT '{}',
        reason TEXT NOT NULL DEFAULT '',
        actor TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_autonomy_stage_events_program ON autonomy_stage_events(program_id, created_at);
    `);
  }

  contract() {
    return {
      ok: true,
      contract: 'hapa.staged-autonomy.v1',
      stages: [...STAGES],
      promotion_order: [...STAGES],
      replay_external_writes: false,
      bounded_execution_truth_classes: ['live_integration', 'human_review', 'production_evidence'],
      fixture_can_earn_bounded_execution: false,
      reversible: true
    };
  }

  saveProgram(input = {}) {
    const id = String(input.id || '').trim() || makeId('autonomy');
    const shellId = required(input.shell_id || input.shellId, 'shell_id');
    const actionType = required(input.action_type || input.actionType, 'action_type');
    const scopeKeys = [...new Set((input.scope_keys || input.scopeKeys || []).map(value => String(value).trim()).filter(Boolean))];
    if (!scopeKeys.length) throw new Error('autonomy program requires explicit scope_keys');
    const existing = decodeProgram(this.db.prepare('SELECT * FROM autonomy_programs WHERE id = ? OR (shell_id = ? AND action_type = ?)').get(id, shellId, actionType));
    const requestedStage = input.stage || existing?.stage || 'shadow';
    if (!STAGES.includes(requestedStage)) throw new Error(`unsupported autonomy stage: ${requestedStage}`);
    if (!existing && requestedStage !== 'shadow') throw new Error('new autonomy programs must start in shadow');
    if (existing && requestedStage !== existing.stage) throw new Error('use promotion or rollback to change autonomy stage');
    const timestamp = nowIso();
    this.db.prepare(`
      INSERT INTO autonomy_programs (id, shell_id, action_type, stage, scope_keys, thresholds, evidence_gate, status, version, source, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(shell_id, action_type) DO UPDATE SET
        scope_keys = excluded.scope_keys, thresholds = excluded.thresholds, evidence_gate = excluded.evidence_gate,
        status = excluded.status, source = excluded.source, updated_at = excluded.updated_at
    `).run(
      id, shellId, actionType, existing?.stage || 'shadow', encode(scopeKeys), encode(input.thresholds || {}),
      encode(input.evidence_gate || input.evidenceGate || {}), input.status || 'active', existing?.version || 1,
      encode(input.source || {}), existing?.created_at || timestamp, timestamp
    );
    const program = decodeProgram(this.db.prepare('SELECT * FROM autonomy_programs WHERE shell_id = ? AND action_type = ?').get(shellId, actionType));
    this.syncAuthority(program, input.actor || 'local_operator');
    this.store.audit({ actor: input.actor || 'local_operator', action: existing ? 'autonomy.program.updated' : 'autonomy.program.created', objectType: 'autonomy_program', objectId: program.id, summary: `${shellId} / ${actionType} / ${program.stage}`, payload: { scope_keys: scopeKeys, evidence_gate: program.evidence_gate } });
    return { ok: true, program };
  }

  programs({ shell_id = '', shellId = '', action_type = '', actionType = '', stage = '', status = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const shell = shell_id || shellId;
    const action = action_type || actionType;
    if (shell) { filters.push('shell_id = ?'); values.push(shell); }
    if (action) { filters.push('action_type = ?'); values.push(action); }
    if (stage) { filters.push('stage = ?'); values.push(stage); }
    if (status) { filters.push('status = ?'); values.push(status); }
    values.push(Number(limit));
    return { ok: true, programs: this.db.prepare(`SELECT * FROM autonomy_programs${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY shell_id, action_type LIMIT ?`).all(...values).map(decodeProgram) };
  }

  replay(input = {}) {
    const programId = required(input.program_id || input.programId, 'program_id');
    const program = decodeProgram(this.db.prepare('SELECT * FROM autonomy_programs WHERE id = ?').get(programId));
    if (!program) return { ok: false, error_code: 'autonomy_program_not_found', message: programId };
    if (input.external_writes === true || input.externalWrites === true) throw new Error('replay runs forbid external writes');
    const truthClass = required(input.truth_class || input.truthClass, 'truth_class');
    if (!TRUTH_CLASSES.includes(truthClass)) throw new Error(`unsupported replay truth class: ${truthClass}`);
    const idempotencyKey = String(input.idempotency_key || input.idempotencyKey || '').trim() || null;
    if (idempotencyKey) {
      const replayed = decodeRun(this.db.prepare('SELECT * FROM autonomy_replay_runs WHERE idempotency_key = ?').get(idempotencyKey));
      if (replayed) return { ok: true, created: false, replayed: true, run: replayed };
    }
    const snapshot = input.snapshot || {};
    const policyChecks = input.policy_checks || input.policyChecks || [];
    const expectedValue = input.expected_value || input.expectedValue || {};
    const actualOutcome = input.actual_outcome || input.actualOutcome || {};
    const limitations = input.counterfactual_limitations || input.counterfactualLimitations || [];
    if (!limitations.length) throw new Error('replay requires explicit counterfactual_limitations');
    const expectedAmount = Number(expectedValue.amount ?? expectedValue.value ?? 0);
    const actualAmount = Number(actualOutcome.amount ?? actualOutcome.value ?? 0);
    const comparison = {
      policy_passed: policyChecks.every(check => check.passed === true),
      expected_amount: expectedAmount,
      actual_amount: actualAmount,
      value_error: actualAmount - expectedAmount,
      absolute_value_error: Math.abs(actualAmount - expectedAmount),
      recommendation_matched_actual_direction: Math.sign(expectedAmount) === Math.sign(actualAmount),
      limitation_count: limitations.length
    };
    const run = {
      id: String(input.id || '').trim() || makeId('replay'),
      program_id: programId,
      as_of: required(input.as_of || input.asOf, 'as_of'),
      snapshot_hash: snapshotHash(snapshot),
      snapshot,
      recommendation: input.recommendation || {},
      expected_value: expectedValue,
      policy_checks: policyChecks,
      actual_outcome: actualOutcome,
      counterfactual_limitations: limitations,
      comparison,
      external_writes: 0,
      truth_class: truthClass,
      idempotency_key: idempotencyKey,
      actor: input.actor || 'local_operator',
      created_at: nowIso()
    };
    this.db.prepare(`
      INSERT INTO autonomy_replay_runs (id, program_id, as_of, snapshot_hash, snapshot, recommendation, expected_value, policy_checks, actual_outcome, counterfactual_limitations, comparison, external_writes, truth_class, idempotency_key, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(run.id, run.program_id, run.as_of, run.snapshot_hash, encode(run.snapshot), encode(run.recommendation), encode(run.expected_value), encode(run.policy_checks), encode(run.actual_outcome), encode(run.counterfactual_limitations), encode(run.comparison), 0, run.truth_class, run.idempotency_key, run.actor, run.created_at);
    this.store.audit({ actor: run.actor, action: 'autonomy.replay.completed', objectType: 'autonomy_replay_run', objectId: run.id, summary: `${program.action_type} replay as of ${run.as_of}`, payload: { program_id: programId, snapshot_hash: run.snapshot_hash, comparison, external_writes: false, truth_class: truthClass } });
    return { ok: true, created: true, replayed: false, run: decodeRun(this.db.prepare('SELECT * FROM autonomy_replay_runs WHERE id = ?').get(run.id)) };
  }

  runs({ program_id = '', programId = '', truth_class = '', truthClass = '', limit = 500 } = {}) {
    const filters = [];
    const values = [];
    const program = program_id || programId;
    const truth = truth_class || truthClass;
    if (program) { filters.push('program_id = ?'); values.push(program); }
    if (truth) { filters.push('truth_class = ?'); values.push(truth); }
    values.push(Number(limit));
    return { ok: true, runs: this.db.prepare(`SELECT * FROM autonomy_replay_runs${filters.length ? ` WHERE ${filters.join(' AND ')}` : ''} ORDER BY as_of DESC, created_at DESC LIMIT ?`).all(...values).map(decodeRun) };
  }

  changeStage(programId, input = {}) {
    const program = decodeProgram(this.db.prepare('SELECT * FROM autonomy_programs WHERE id = ?').get(programId));
    if (!program) return { ok: false, error_code: 'autonomy_program_not_found', message: programId };
    const target = required(input.stage || input.to_stage || input.toStage, 'stage');
    if (!STAGES.includes(target)) throw new Error(`unsupported autonomy stage: ${target}`);
    const fromIndex = STAGES.indexOf(program.stage);
    const toIndex = STAGES.indexOf(target);
    if (fromIndex === toIndex) return { ok: true, program, changed: false, evidence: this.evidence(program, target) };
    const eventType = toIndex < fromIndex ? 'rollback' : 'promotion';
    if (eventType === 'promotion' && toIndex !== fromIndex + 1) throw new Error('autonomy promotion must advance exactly one stage');
    const evidence = this.evidence(program, target);
    if (eventType === 'promotion' && !evidence.passed) return { ok: false, error_code: 'autonomy_evidence_gate_failed', message: 'Evidence gate has not been met.', evidence };
    const version = Number(program.version || 1) + 1;
    this.db.prepare('UPDATE autonomy_programs SET stage = ?, version = ?, updated_at = ? WHERE id = ?').run(target, version, nowIso(), programId);
    this.db.prepare(`
      INSERT INTO autonomy_stage_events (id, program_id, event_type, from_stage, to_stage, evidence, reason, actor, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(makeId('autonomy_event'), programId, eventType, program.stage, target, encode(evidence), input.reason || '', input.actor || 'local_operator', nowIso());
    const updated = decodeProgram(this.db.prepare('SELECT * FROM autonomy_programs WHERE id = ?').get(programId));
    this.syncAuthority(updated, input.actor || 'local_operator');
    this.store.audit({ actor: input.actor || 'local_operator', action: `autonomy.${eventType}`, objectType: 'autonomy_program', objectId: programId, summary: `${program.stage} -> ${target}`, payload: { evidence, reason: input.reason || '', reversible: true } });
    return { ok: true, changed: true, event_type: eventType, program: updated, evidence };
  }

  evidence(program, targetStage) {
    const runs = this.runs({ program_id: program.id, limit: 500 }).runs;
    const gate = program.evidence_gate?.[targetStage] || {};
    const minReplays = Number(gate.min_replays ?? 1);
    const minPolicyPassRate = Number(gate.min_policy_pass_rate ?? 1);
    const minDirectionAccuracy = Number(gate.min_direction_accuracy ?? 0);
    const eligibleTruth = gate.allowed_truth_classes || (targetStage === 'execute_bounded'
      ? ['live_integration', 'human_review', 'production_evidence']
      : [...TRUTH_CLASSES]);
    const eligible = runs.filter(run => eligibleTruth.includes(run.truth_class));
    const policyPassRate = eligible.length ? eligible.filter(run => run.comparison.policy_passed).length / eligible.length : 0;
    const directionAccuracy = eligible.length ? eligible.filter(run => run.comparison.recommendation_matched_actual_direction).length / eligible.length : 0;
    const checks = {
      replay_count: { actual: eligible.length, required: minReplays, passed: eligible.length >= minReplays },
      policy_pass_rate: { actual: policyPassRate, required: minPolicyPassRate, passed: policyPassRate >= minPolicyPassRate },
      direction_accuracy: { actual: directionAccuracy, required: minDirectionAccuracy, passed: directionAccuracy >= minDirectionAccuracy },
      truth_classes: { actual: [...new Set(eligible.map(run => run.truth_class))], allowed: eligibleTruth, passed: eligible.length > 0 }
    };
    return { target_stage: targetStage, eligible_runs: eligible.length, total_runs: runs.length, checks, passed: Object.values(checks).every(check => check.passed) };
  }

  events({ program_id = '', programId = '', limit = 500 } = {}) {
    const program = program_id || programId;
    const rows = program
      ? this.db.prepare('SELECT * FROM autonomy_stage_events WHERE program_id = ? ORDER BY created_at DESC LIMIT ?').all(program, Number(limit))
      : this.db.prepare('SELECT * FROM autonomy_stage_events ORDER BY created_at DESC LIMIT ?').all(Number(limit));
    return { ok: true, events: rows.map(row => ({ ...row, evidence: decode(row.evidence, {}) })) };
  }

  syncAuthority(program, actor) {
    const mode = { shadow: 'observe', recommend: 'recommend', approval_required: 'approval_required', execute_bounded: 'execute_bounded' }[program.stage];
    this.authorityCapital.saveRule({
      id: `authority-autonomy-${program.id}`,
      shell_id: program.shell_id,
      action_type: program.action_type,
      mode,
      scope_keys: program.scope_keys,
      thresholds: program.thresholds,
      status: program.status,
      source: { ...program.source, autonomy_program_id: program.id, autonomy_stage: program.stage },
      actor
    });
  }
}

export function createAutonomyStageDomain(store, authorityCapital) {
  return new AutonomyStageDomain(store, authorityCapital);
}
