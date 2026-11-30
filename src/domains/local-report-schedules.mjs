import { createHash, randomUUID } from "node:crypto";
const enc = (v) => JSON.stringify(v ?? null),
  dec = (v, f) => {
    try {
      return v == null ? f : JSON.parse(v);
    } catch {
      return f;
    }
  },
  now = () => new Date().toISOString(),
  req = (v, f) => {
    const s = String(v || "").trim();
    if (!s) throw new Error(`${f} is required`);
    return s;
  },
  hash = (v) =>
    `sha256:${createHash("sha256")
      .update(JSON.stringify(stable(v)))
      .digest("hex")}`,
  stable = (v) =>
    Array.isArray(v)
      ? v.map(stable)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, stable(v[k])]),
          )
        : v;
const intervals = { hourly: 3600000, daily: 86400000, weekly: 604800000 };
const scheduleRow = (r) =>
  r
    ? {
        ...r,
        source: dec(r.source, {}),
        recurrence: dec(r.recurrence, {}),
        configuration: dec(r.configuration, {}),
        delivery_gate: dec(r.delivery_gate, {}),
        version: Number(r.version),
      }
    : null;
const runRow = (r) =>
  r
    ? {
        ...r,
        snapshot: dec(r.snapshot, {}),
        history: dec(r.history, []),
        external_sends: Number(r.external_sends),
        attempt: Number(r.attempt),
      }
    : null;
function nextRun(from, recurrence) {
  const interval = intervals[recurrence.frequency];
  if (!interval)
    throw new Error("recurrence.frequency must be hourly, daily, or weekly");
  return new Date(
    Date.parse(from) + interval * Number(recurrence.every || 1),
  ).toISOString();
}
export class LocalReportScheduleDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }
  migrate() {
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS local_report_schedules(id TEXT PRIMARY KEY,name TEXT NOT NULL,source_kind TEXT NOT NULL,source_ref TEXT NOT NULL,source TEXT NOT NULL,recurrence TEXT NOT NULL,timezone TEXT NOT NULL,next_run_at TEXT NOT NULL,status TEXT NOT NULL,configuration TEXT NOT NULL,delivery_gate TEXT NOT NULL,version INTEGER NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS idx_local_report_schedules_next ON local_report_schedules(status,next_run_at);CREATE TABLE IF NOT EXISTS local_report_runs(id TEXT PRIMARY KEY,schedule_id TEXT NOT NULL,scheduled_for TEXT NOT NULL,run_key TEXT NOT NULL UNIQUE,status TEXT NOT NULL,attempt INTEGER NOT NULL,snapshot TEXT NOT NULL,snapshot_fingerprint TEXT NOT NULL,history TEXT NOT NULL,external_sends INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL,completed_at TEXT);CREATE INDEX IF NOT EXISTS idx_local_report_runs_schedule ON local_report_runs(schedule_id,scheduled_for DESC);CREATE TABLE IF NOT EXISTS local_report_adapter_authorizations(schedule_id TEXT PRIMARY KEY,adapter_id TEXT NOT NULL,approval_ref TEXT NOT NULL,authorized_by TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);`,
    );
  }
  contract() {
    return {
      ok: true,
      contract_id: "hapa.analytics.local-report-schedule.v1",
      source_kinds: ["dashboard", "query"],
      frequencies: Object.keys(intervals),
      schedule_states: ["active", "paused"],
      run_states: ["generated", "missed", "failed", "recovered"],
      default_delivery: "local_only",
      adapter_gate: "separate_explicit_authorization_required",
      implicit_external_delivery: false,
    };
  }
  save(input = {}) {
    const id = input.id || `report_schedule_${randomUUID()}`,
      old = this.getSchedule(id).schedule,
      stamp = input.updated_at || now(),
      kind = req(input.source_kind || old?.source_kind, "source_kind");
    if (!this.contract().source_kinds.includes(kind))
      throw new Error("source_kind must be dashboard or query");
    const recurrence = input.recurrence ||
      old?.recurrence || { frequency: "daily", every: 1 };
    nextRun(stamp, recurrence);
    const row = {
      id,
      name: req(input.name || old?.name, "name"),
      source_kind: kind,
      source_ref: req(input.source_ref || old?.source_ref, "source_ref"),
      source: input.source || old?.source || {},
      recurrence,
      timezone: req(input.timezone || old?.timezone || "UTC", "timezone"),
      next_run_at:
        input.next_run_at || old?.next_run_at || nextRun(stamp, recurrence),
      status: input.status || old?.status || "active",
      configuration: input.configuration || old?.configuration || { cards: [] },
      delivery_gate: old?.delivery_gate || {
        mode: "local_only",
        adapter_authorized: false,
        external_sends: 0,
      },
      version: (old?.version || 0) + 1,
      created_at: old?.created_at || stamp,
      updated_at: stamp,
    };
    if (!["active", "paused"].includes(row.status))
      throw new Error("invalid schedule status");
    this.db
      .prepare(
        `INSERT INTO local_report_schedules(id,name,source_kind,source_ref,source,recurrence,timezone,next_run_at,status,configuration,delivery_gate,version,created_at,updated_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,source_kind=excluded.source_kind,source_ref=excluded.source_ref,source=excluded.source,recurrence=excluded.recurrence,timezone=excluded.timezone,next_run_at=excluded.next_run_at,status=excluded.status,configuration=excluded.configuration,delivery_gate=excluded.delivery_gate,version=excluded.version,updated_at=excluded.updated_at`,
      )
      .run(
        row.id,
        row.name,
        row.source_kind,
        row.source_ref,
        enc(row.source),
        enc(row.recurrence),
        row.timezone,
        row.next_run_at,
        row.status,
        enc(row.configuration),
        enc(row.delivery_gate),
        row.version,
        row.created_at,
        row.updated_at,
      );
    this.store.audit({
      actor: input.actor || "local_operator",
      action: old
        ? "local_report.schedule_updated"
        : "local_report.schedule_created",
      objectType: "local_report_schedule",
      objectId: id,
      summary: row.name,
      payload: {
        source_kind: kind,
        source_ref: row.source_ref,
        status: row.status,
        version: row.version,
        external_sends: 0,
      },
    });
    return { ok: true, created: !old, schedule: this.getSchedule(id).schedule };
  }
  clone(id, input = {}) {
    const source = this.getSchedule(id);
    if (!source.ok) return source;
    return this.save({
      ...source.schedule,
      ...input,
      id: input.id || `report_schedule_${randomUUID()}`,
      name: input.name || `${source.schedule.name} copy`,
      next_run_at: input.next_run_at || source.schedule.next_run_at,
      status: "paused",
      source: { ...source.schedule.source, cloned_from: id },
      version: undefined,
      created_at: undefined,
      updated_at: undefined,
    });
  }
  pause(id, input = {}) {
    return this.save({
      ...this.getSchedule(id).schedule,
      id,
      status: "paused",
      actor: input.actor,
    });
  }
  resume(id, input = {}) {
    const s = this.getSchedule(id);
    if (!s.ok) return s;
    return this.save({
      ...s.schedule,
      id,
      status: "active",
      next_run_at:
        input.next_run_at ||
        nextRun(input.as_of || now(), s.schedule.recurrence),
      actor: input.actor,
    });
  }
  runLocal(id, input = {}) {
    const found = this.getSchedule(id);
    if (!found.ok) return found;
    const s = found.schedule,
      scheduledFor = input.scheduled_for || input.scheduledFor || s.next_run_at,
      key = `${id}|${scheduledFor}`,
      existing = runRow(
        this.db
          .prepare("SELECT * FROM local_report_runs WHERE run_key=?")
          .get(key),
      );
    if (existing)
      return { ok: true, replayed: true, run: existing, schedule: s };
    const content = {
        contract_id: "hapa.analytics.local-report-snapshot.v1",
        schedule_id: id,
        schedule_version: s.version,
        source_kind: s.source_kind,
        source_ref: s.source_ref,
        query_or_dashboard_snapshot: structuredClone(
          input.source_snapshot || input.sourceSnapshot || s.source,
        ),
        configuration: structuredClone(s.configuration),
        cards: structuredClone(input.cards || s.configuration.cards || []),
        generated_for: scheduledFor,
        truth_classes: [
          ...new Set(
            (input.cards || s.configuration.cards || [])
              .map((x) => x.truth_class)
              .filter(Boolean),
          ),
        ],
        delivery: { mode: "local_only", external_sends: 0 },
      },
      fingerprint = hash(content),
      stamp = input.created_at || now(),
      status = input.recovery_of ? "recovered" : "generated",
      run = {
        id: input.id || `report_run_${randomUUID()}`,
        schedule_id: id,
        scheduled_for: scheduledFor,
        run_key: key,
        status,
        attempt: Number(input.attempt || 1),
        snapshot: content,
        snapshot_fingerprint: fingerprint,
        history: [
          {
            state: status,
            at: stamp,
            reason: input.recovery_of
              ? "missed_run_recovery"
              : "scheduled_or_manual_local_run",
            recovery_of: input.recovery_of || null,
          },
        ],
        external_sends: 0,
        created_at: stamp,
        completed_at: stamp,
      };
    this.db
      .prepare(
        "INSERT INTO local_report_runs(id,schedule_id,scheduled_for,run_key,status,attempt,snapshot,snapshot_fingerprint,history,external_sends,created_at,completed_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        run.id,
        id,
        scheduledFor,
        key,
        status,
        run.attempt,
        enc(content),
        fingerprint,
        enc(run.history),
        0,
        stamp,
        stamp,
      );
    const next = nextRun(scheduledFor, s.recurrence);
    this.db
      .prepare(
        "UPDATE local_report_schedules SET next_run_at=?,updated_at=? WHERE id=?",
      )
      .run(next, stamp, id);
    this.store.audit({
      actor: input.actor || "local_operator",
      action: "local_report.snapshot_generated",
      objectType: "local_report_run",
      objectId: run.id,
      summary: `${s.name} / ${scheduledFor}`,
      payload: { snapshot_fingerprint: fingerprint, status, external_sends: 0 },
    });
    return {
      ok: true,
      replayed: false,
      run: this.getRun(run.id).run,
      schedule: this.getSchedule(id).schedule,
    };
  }
  markMissed(id, input = {}) {
    const s = this.getSchedule(id);
    if (!s.ok) return s;
    const scheduledFor = input.scheduled_for || s.schedule.next_run_at,
      key = `${id}|${scheduledFor}`,
      old = runRow(
        this.db
          .prepare("SELECT * FROM local_report_runs WHERE run_key=?")
          .get(key),
      );
    if (old) return { ok: true, replayed: true, run: old };
    const stamp = input.created_at || now(),
      run = {
        id: input.id || `report_run_${randomUUID()}`,
        schedule_id: id,
        scheduled_for: scheduledFor,
        run_key: key,
        status: "missed",
        attempt: 0,
        snapshot: {},
        snapshot_fingerprint: hash({
          schedule_id: id,
          scheduled_for: scheduledFor,
          status: "missed",
        }),
        history: [
          {
            state: "missed",
            at: stamp,
            reason: input.reason || "scheduler_unavailable",
          },
        ],
        external_sends: 0,
        created_at: stamp,
        completed_at: null,
      };
    this.db
      .prepare(
        "INSERT INTO local_report_runs(id,schedule_id,scheduled_for,run_key,status,attempt,snapshot,snapshot_fingerprint,history,external_sends,created_at,completed_at)VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        run.id,
        id,
        scheduledFor,
        key,
        run.status,
        0,
        enc({}),
        run.snapshot_fingerprint,
        enc(run.history),
        0,
        stamp,
        null,
      );
    return { ok: true, run: this.getRun(run.id).run };
  }
  recover(runId, input = {}) {
    const missed = this.getRun(runId);
    if (!missed.ok) return missed;
    if (missed.run.status !== "missed")
      throw new Error("only missed runs can be recovered");
    this.db
      .prepare("UPDATE local_report_runs SET run_key=? WHERE id=?")
      .run(`${missed.run.run_key}|missed`, runId);
    return this.runLocal(missed.run.schedule_id, {
      ...input,
      scheduled_for: missed.run.scheduled_for,
      recovery_of: runId,
      attempt: 1,
    });
  }
  authorizeAdapter(id, input = {}) {
    const s = this.getSchedule(id);
    if (!s.ok) return s;
    const stamp = input.created_at || now(),
      row = {
        schedule_id: id,
        adapter_id: req(input.adapter_id, "adapter_id"),
        approval_ref: req(input.approval_ref, "approval_ref"),
        authorized_by: req(input.authorized_by, "authorized_by"),
        status: "authorized",
        created_at: stamp,
        updated_at: stamp,
      };
    this.db
      .prepare(
        `INSERT INTO local_report_adapter_authorizations(schedule_id,adapter_id,approval_ref,authorized_by,status,created_at,updated_at)VALUES(?,?,?,?,?,?,?) ON CONFLICT(schedule_id) DO UPDATE SET adapter_id=excluded.adapter_id,approval_ref=excluded.approval_ref,authorized_by=excluded.authorized_by,status=excluded.status,updated_at=excluded.updated_at`,
      )
      .run(
        row.schedule_id,
        row.adapter_id,
        row.approval_ref,
        row.authorized_by,
        row.status,
        row.created_at,
        row.updated_at,
      );
    const gate = {
      mode: "adapter_gated",
      adapter_authorized: true,
      adapter_id: row.adapter_id,
      approval_ref: row.approval_ref,
      external_sends: 0,
    };
    this.db
      .prepare(
        "UPDATE local_report_schedules SET delivery_gate=?,updated_at=? WHERE id=?",
      )
      .run(enc(gate), stamp, id);
    return {
      ok: true,
      authorization: row,
      schedule: this.getSchedule(id).schedule,
      effects: { delivery_attempted: false, external_sends: 0 },
    };
  }
  getSchedule(id) {
    const schedule = scheduleRow(
      this.db
        .prepare("SELECT * FROM local_report_schedules WHERE id=?")
        .get(id),
    );
    return schedule
      ? { ok: true, schedule, runs: this.runs({ schedule_id: id }).runs }
      : {
          ok: false,
          error_code: "local_report_schedule_not_found",
          message: id,
        };
  }
  schedules({ status = "", limit = 200 } = {}) {
    const rows = status
      ? this.db
          .prepare(
            "SELECT * FROM local_report_schedules WHERE status=? ORDER BY next_run_at LIMIT ?",
          )
          .all(status, Number(limit))
      : this.db
          .prepare(
            "SELECT * FROM local_report_schedules ORDER BY next_run_at LIMIT ?",
          )
          .all(Number(limit));
    return {
      ok: true,
      contract_id: this.contract().contract_id,
      schedules: rows.map(scheduleRow),
      effects: { local_state_writes_only: true, external_sends: 0 },
    };
  }
  getRun(id) {
    const run = runRow(
      this.db.prepare("SELECT * FROM local_report_runs WHERE id=?").get(id),
    );
    return run
      ? { ok: true, run }
      : { ok: false, error_code: "local_report_run_not_found", message: id };
  }
  runs({ schedule_id = "", limit = 500 } = {}) {
    const rows = schedule_id
      ? this.db
          .prepare(
            "SELECT * FROM local_report_runs WHERE schedule_id=? ORDER BY scheduled_for DESC LIMIT ?",
          )
          .all(schedule_id, Number(limit))
      : this.db
          .prepare(
            "SELECT * FROM local_report_runs ORDER BY scheduled_for DESC LIMIT ?",
          )
          .all(Number(limit));
    return {
      ok: true,
      runs: rows.map(runRow),
      external_sends: rows.reduce(
        (sum, row) => sum + Number(row.external_sends || 0),
        0,
      ),
    };
  }
  due({ as_of = now() } = {}) {
    return {
      ok: true,
      as_of,
      schedules: this.db
        .prepare(
          "SELECT * FROM local_report_schedules WHERE status='active' AND next_run_at<=? ORDER BY next_run_at",
        )
        .all(as_of)
        .map(scheduleRow),
    };
  }
}
export const createLocalReportScheduleDomain = (store) =>
  new LocalReportScheduleDomain(store);
