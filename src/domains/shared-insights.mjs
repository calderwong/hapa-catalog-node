import { createHash, randomUUID } from "node:crypto";

const enc = (value) => JSON.stringify(value ?? null);
const dec = (value, fallback) => {
  try {
    return value == null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};
const now = () => new Date().toISOString();
const required = (value, field) => {
  const text = String(value || "").trim();
  if (!text) throw new Error(`${field} is required`);
  return text;
};
const actor = (value) => {
  const type = required(value?.type, "actor.type");
  if (!["human", "agent"].includes(type))
    throw new Error("actor.type must be human or agent");
  return {
    type,
    id: required(value.id, "actor.id"),
    name: required(value.name || value.id, "actor.name"),
  };
};
const fingerprint = (value) =>
  `sha256:${createHash("sha256").update(JSON.stringify(value)).digest("hex")}`;
const cell = (value, index) => ({
  cell_id: required(value?.cell_id, `selected_cells.${index}.cell_id`),
  label: required(
    value?.label || value?.cell_id,
    `selected_cells.${index}.label`,
  ),
  value: value?.value ?? null,
  formatted_value: String(value?.formatted_value ?? value?.value ?? "Missing"),
  formula_ref: required(
    value?.formula_ref,
    `selected_cells.${index}.formula_ref`,
  ),
  truth_class: required(
    value?.truth_class,
    `selected_cells.${index}.truth_class`,
  ),
  evidence_receipt: required(
    value?.evidence_receipt,
    `selected_cells.${index}.evidence_receipt`,
  ),
  observed_at: value?.observed_at || null,
});
const citation = (value, index, cells) => {
  const cellId = required(value?.cell_id, `citations.${index}.cell_id`);
  if (!cells.some((row) => row.cell_id === cellId))
    throw new Error(`citation cell not selected: ${cellId}`);
  return {
    id: required(value?.id || `citation:${index + 1}`, `citations.${index}.id`),
    cell_id: cellId,
    label: required(value?.label || cellId, `citations.${index}.label`),
    deep_link: value?.deep_link || `#cell=${encodeURIComponent(cellId)}`,
  };
};
const insightRow = (row) =>
  row
    ? {
        ...row,
        actor: dec(row.actor, {}),
        query_snapshot: dec(row.query_snapshot, {}),
        selected_cells: dec(row.selected_cells, []),
        caveats: dec(row.caveats, []),
        assignment: dec(row.assignment, {}),
        citations: dec(row.citations, []),
        source: dec(row.source, {}),
      }
    : null;
const eventRow = (row) =>
  row
    ? {
        ...row,
        actor: dec(row.actor, {}),
        payload: dec(row.payload, {}),
        citations: dec(row.citations, []),
      }
    : null;

export class SharedInsightDomain {
  constructor(store) {
    this.store = store;
    this.db = store.db;
    this.migrate();
  }
  migrate() {
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS shared_insights(id TEXT PRIMARY KEY,title TEXT NOT NULL,actor TEXT NOT NULL,query_snapshot TEXT NOT NULL,query_fingerprint TEXT NOT NULL,selected_cells TEXT NOT NULL,interpretation_class TEXT NOT NULL,interpretation TEXT NOT NULL,caveats TEXT NOT NULL,assignment TEXT NOT NULL,status TEXT NOT NULL,citations TEXT NOT NULL,source TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS idx_shared_insights_status ON shared_insights(status,updated_at DESC);CREATE TABLE IF NOT EXISTS shared_insight_events(id TEXT PRIMARY KEY,insight_id TEXT NOT NULL,event_type TEXT NOT NULL,actor TEXT NOT NULL,payload TEXT NOT NULL,citations TEXT NOT NULL,created_at TEXT NOT NULL);CREATE INDEX IF NOT EXISTS idx_shared_insight_events_insight ON shared_insight_events(insight_id,created_at,id);`,
    );
  }
  contract() {
    return {
      ok: true,
      contract_id: "hapa.analytics.shared-insight.v1",
      actor_types: ["human", "agent"],
      interpretation_classes: [
        "observation",
        "hypothesis",
        "recommendation",
        "question",
        "decision_note",
      ],
      statuses: ["open", "assigned", "acknowledged", "resolved", "reopened"],
      event_types: [
        "annotation",
        "reply",
        "assigned",
        "acknowledged",
        "resolved",
        "reopened",
      ],
      authority: "advisory_only",
      safe_unrelated_work_blocked: false,
    };
  }
  create(input = {}) {
    const id = input.id || `insight_${randomUUID()}`,
      old = this.get(id);
    if (old.ok) return { ...old, replayed: true };
    const selected = (input.selected_cells || []).map(cell);
    if (!selected.length) throw new Error("selected_cells must be non-empty");
    const query = structuredClone(input.query_snapshot || {});
    if (!Object.keys(query).length)
      throw new Error("query_snapshot is required");
    const kind = required(input.interpretation_class, "interpretation_class");
    if (!this.contract().interpretation_classes.includes(kind))
      throw new Error("unsupported interpretation_class");
    const who = actor(input.participant || input.actor),
      citations = (
        input.citations ||
        selected.map((row, index) => ({
          id: `citation:${index + 1}`,
          cell_id: row.cell_id,
          label: row.label,
        }))
      ).map((row, index) => citation(row, index, selected)),
      stamp = input.created_at || now(),
      assignment = input.assignment || { assignee: null, status: "unassigned" };
    const row = {
      id,
      title: required(input.title, "title"),
      actor: who,
      query_snapshot: query,
      query_fingerprint: fingerprint(query),
      selected_cells: selected,
      interpretation_class: kind,
      interpretation: required(input.interpretation, "interpretation"),
      caveats: (input.caveats || []).map(String),
      assignment,
      status: input.status || "open",
      citations,
      source: input.source || {},
      created_at: stamp,
      updated_at: stamp,
    };
    this.db
      .prepare(
        "INSERT INTO shared_insights(id,title,actor,query_snapshot,query_fingerprint,selected_cells,interpretation_class,interpretation,caveats,assignment,status,citations,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        row.id,
        row.title,
        enc(row.actor),
        enc(row.query_snapshot),
        row.query_fingerprint,
        enc(row.selected_cells),
        row.interpretation_class,
        row.interpretation,
        enc(row.caveats),
        enc(row.assignment),
        row.status,
        enc(row.citations),
        enc(row.source),
        row.created_at,
        row.updated_at,
      );
    this.store.audit({
      actor: who.id,
      action: "shared_insight.created",
      objectType: "shared_insight",
      objectId: id,
      summary: row.title,
      payload: {
        actor_type: who.type,
        query_fingerprint: row.query_fingerprint,
        cell_ids: selected.map((x) => x.cell_id),
        status: row.status,
        authority: "advisory_only",
      },
    });
    return { ok: true, replayed: false, insight: this.get(id).insight };
  }
  append(id, input = {}) {
    const current = this.get(id);
    if (!current.ok) return current;
    const type = required(input.event_type, "event_type");
    if (!this.contract().event_types.includes(type))
      throw new Error("unsupported insight event_type");
    const who = actor(input.participant || input.actor),
      payload = structuredClone(input.payload || {}),
      allowed = {
        annotation: null,
        reply: null,
        assigned: "assigned",
        acknowledged: "acknowledged",
        resolved: "resolved",
        reopened: "reopened",
      },
      next = allowed[type],
      citations = (input.citations || []).map((row, index) =>
        citation(row, index, current.insight.selected_cells),
      ),
      event = {
        id: input.id || `insight_event_${randomUUID()}`,
        insight_id: id,
        event_type: type,
        actor: who,
        payload,
        citations,
        created_at: input.created_at || now(),
      };
    this.db
      .prepare(
        "INSERT INTO shared_insight_events(id,insight_id,event_type,actor,payload,citations,created_at) VALUES(?,?,?,?,?,?,?)",
      )
      .run(
        event.id,
        id,
        type,
        enc(who),
        enc(payload),
        enc(citations),
        event.created_at,
      );
    const assignment =
      type === "assigned"
        ? { assignee: payload.assignee || who, status: "assigned" }
        : type === "acknowledged"
          ? {
              ...current.insight.assignment,
              status: "acknowledged",
              acknowledged_by: who,
            }
          : current.insight.assignment;
    this.db
      .prepare(
        "UPDATE shared_insights SET assignment=?,status=?,updated_at=? WHERE id=?",
      )
      .run(
        enc(assignment),
        next || current.insight.status,
        event.created_at,
        id,
      );
    this.store.audit({
      actor: who.id,
      action: `shared_insight.${type}`,
      objectType: "shared_insight",
      objectId: id,
      summary: type,
      payload: {
        actor_type: who.type,
        status: next || current.insight.status,
        citation_ids: citations.map((x) => x.id),
        authority: "advisory_only",
      },
    });
    return {
      ok: true,
      event: this.events(id).events.at(-1),
      insight: this.get(id).insight,
    };
  }
  compare(id, currentCells = []) {
    const result = this.get(id);
    if (!result.ok) return result;
    const current = new Map(currentCells.map((row) => [row.cell_id, row])),
      changes = result.insight.selected_cells.map((frozen) => {
        const live = current.get(frozen.cell_id);
        return {
          cell_id: frozen.cell_id,
          frozen_value: frozen.value,
          current_value: live?.value ?? null,
          state: !live
            ? "missing_current"
            : Object.is(live.value, frozen.value)
              ? "unchanged"
              : "changed",
        };
      });
    return {
      ok: true,
      insight_id: id,
      query_fingerprint: result.insight.query_fingerprint,
      changes,
      changed: changes.filter((x) => x.state === "changed").length,
      missing: changes.filter((x) => x.state === "missing_current").length,
      effects: {
        snapshot_mutated: false,
        current_cells_mutated: false,
        external_writes: 0,
      },
    };
  }
  get(id) {
    const insight = insightRow(
      this.db.prepare("SELECT * FROM shared_insights WHERE id=?").get(id),
    );
    return insight
      ? { ok: true, insight, events: this.events(id).events }
      : { ok: false, error_code: "shared_insight_not_found", message: id };
  }
  list({ status = "", limit = 200 } = {}) {
    const rows = status
      ? this.db
          .prepare(
            "SELECT * FROM shared_insights WHERE status=? ORDER BY updated_at DESC LIMIT ?",
          )
          .all(status, Number(limit))
      : this.db
          .prepare(
            "SELECT * FROM shared_insights ORDER BY updated_at DESC LIMIT ?",
          )
          .all(Number(limit));
    return {
      ok: true,
      contract_id: this.contract().contract_id,
      insights: rows.map(insightRow),
      effects: { business_actions: 0, external_writes: 0 },
    };
  }
  events(id) {
    return {
      ok: true,
      events: this.db
        .prepare(
          "SELECT * FROM shared_insight_events WHERE insight_id=? ORDER BY created_at,rowid",
        )
        .all(id)
        .map(eventRow),
    };
  }
}
export const createSharedInsightDomain = (store) =>
  new SharedInsightDomain(store);
