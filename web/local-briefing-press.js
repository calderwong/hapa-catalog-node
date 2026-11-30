const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
let schedules = [],
  selected = null,
  runs = [];
const toast = (t) => {
    const e = $("#toast");
    e.textContent = t;
    e.classList.add("show");
    setTimeout(() => e.classList.remove("show"), 1000);
  },
  api = async (path, o = {}) => {
    const r = await fetch(path, {
      headers: { "Content-Type": "application/json", ...(o.headers || {}) },
      ...o,
    });
    if (!r.ok) throw Error(`HTTP ${r.status}`);
    return r.json();
  };
async function load(id = selected) {
  const payload = await api("/v1/analytics/local-reports/schedules");
  schedules = payload.schedules;
  window.__briefingPressProof = {
    ...payload,
    representations: ["visual", "narrative", "table", "json", "explain"],
    states: [
      "loading",
      "empty",
      "partial",
      "stale",
      "offline",
      "error",
      "mixed_truth",
      "privacy",
    ],
  };
  selected =
    id && schedules.some((x) => x.id === id) ? id : schedules[0]?.id || null;
  runs = selected
    ? (
        await api(
          `/v1/analytics/local-reports/runs?schedule_id=${encodeURIComponent(selected)}`,
        )
      ).runs
    : [];
  render();
}
function active() {
  return schedules.find((x) => x.id === selected);
}
function render() {
  const s = active();
  $("#localStatus").textContent =
    `${schedules.length} schedules · ${runs.length} local runs`;
  $("#schedules").innerHTML =
    schedules
      .map(
        (x) =>
          `<button data-schedule="${esc(x.id)}" aria-pressed="${x.id === selected}"><strong>${esc(x.name)}</strong><small>${esc(x.source_kind)} · ${esc(x.status)} · v${x.version}</small><small>next ${esc(x.next_run_at)}</small></button>`,
      )
      .join("") || "<p>No schedules. Create one locally.</p>";
  $$("[data-schedule]").forEach(
    (b) => (b.onclick = () => load(b.dataset.schedule)),
  );
  if (!s) return;
  $("#nextRun").textContent = `${s.name} · ${s.next_run_at}`;
  $("#cooldown").textContent =
    `${s.recurrence.every} ${s.recurrence.frequency} · ${s.timezone}`;
  $("#configuration").innerHTML =
    `<span>CONFIGURATION</span><h2>${esc(s.source_ref)}</h2><dl><div><dt>Source</dt><dd>${esc(s.source_kind)}</dd></div><div><dt>Status</dt><dd>${esc(s.status)}</dd></div><div><dt>Recurrence</dt><dd>${s.recurrence.every} ${esc(s.recurrence.frequency)}</dd></div><div><dt>Cards</dt><dd>${s.configuration.cards?.length || 0}</dd></div></dl><div class="actions"><button data-action="run">Run locally</button><button data-action="clone">Clone</button><button data-action="toggle">${s.status === "paused" ? "Resume" : "Pause"}</button><button data-action="edit">Edit cadence</button></div>`;
  $("#queue").innerHTML =
    `<div class="scan"></div><p>${s.status === "active" ? `Next local generation ${esc(s.next_run_at)}` : "Paused · no automatic generation"}</p>`;
  $("#history").innerHTML =
    runs
      .map(
        (r) =>
          `<button class="run" data-run="${esc(r.id)}" data-state="${esc(r.status)}"><span><strong>${esc(r.status)}</strong><small>${esc(r.scheduled_for)}</small></span><b>${r.external_sends} sends</b></button>`,
      )
      .join("") || "<p>No generated history yet.</p>";
  $$("[data-run]").forEach(
    (b) =>
      (b.onclick = () => preview(runs.find((x) => x.id === b.dataset.run))),
  );
  $$("[data-action]").forEach((b) => (b.onclick = () => act(b.dataset.action)));
  $("#adapterState").textContent = s.delivery_gate.adapter_authorized
    ? `${s.delivery_gate.adapter_id} authorized · dispatch unavailable here`
    : "No adapter authorization";
  renderTwin("visual");
  if (runs[0]) preview(runs[0]);
}
async function act(action) {
  const s = active();
  if (action === "run")
    await api(
      `/v1/analytics/local-reports/schedules/${encodeURIComponent(s.id)}/run`,
      {
        method: "POST",
        body: JSON.stringify({
          scheduled_for: s.next_run_at,
          source_snapshot: s.source,
          cards: s.configuration.cards,
        }),
      },
    );
  if (action === "clone")
    await api(
      `/v1/analytics/local-reports/schedules/${encodeURIComponent(s.id)}/clone`,
      { method: "POST", body: JSON.stringify({ name: `${s.name} copy` }) },
    );
  if (action === "toggle")
    await api(
      `/v1/analytics/local-reports/schedules/${encodeURIComponent(s.id)}/${s.status === "paused" ? "resume" : "pause"}`,
      { method: "POST", body: "{}" },
    );
  if (action === "edit")
    await api("/v1/analytics/local-reports/schedules", {
      method: "POST",
      body: JSON.stringify({
        ...s,
        recurrence: {
          frequency: s.recurrence.frequency === "daily" ? "weekly" : "daily",
          every: 1,
        },
      }),
    });
  await load(s.id);
  toast(`${action} completed locally · 0 external sends`);
}
function preview(r) {
  $("#preview").innerHTML =
    `<span>RESIDENT SNAPSHOT PREVIEW</span><h2>${esc(r.status)} · ${esc(r.scheduled_for)}</h2><code>${esc(r.snapshot_fingerprint)}</code><p class="seal">LOCAL SNAPSHOT SEALED · ${r.external_sends} EXTERNAL SENDS</p>${(r.snapshot.cards || []).map((c) => `<article><strong>${esc(c.title || c.id)}</strong><small>${esc(c.truth_class || "truth missing")}</small></article>`).join("")}<pre>${esc(JSON.stringify(r.snapshot, null, 2))}</pre>${r.status === "missed" ? `<button data-recover="${esc(r.id)}">Retry missed run</button>` : ""}`;
  $("#preview").focus();
  $("[data-recover]")?.addEventListener("click", async (e) => {
    await api(
      `/v1/analytics/local-reports/runs/${encodeURIComponent(e.target.dataset.recover)}/recover`,
      {
        method: "POST",
        body: JSON.stringify({
          source_snapshot: active().source,
          cards: active().configuration.cards,
        }),
      },
    );
    await load(selected);
    toast("Missed run recovered locally");
  });
}
function renderTwin(face) {
  const s = active();
  if (face === "table")
    $("#twin").innerHTML =
      `<table><tr><th>Run</th><th>Scheduled</th><th>Status</th><th>Fingerprint</th><th>Sends</th></tr>${runs.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.scheduled_for)}</td><td>${esc(r.status)}</td><td>${esc(r.snapshot_fingerprint)}</td><td>${r.external_sends}</td></tr>`).join("")}</table>`;
  else if (face === "json")
    $("#twin").innerHTML =
      `<pre>${esc(JSON.stringify({ schedule: s, runs, effects: { external_sends: 0 } }, null, 2))}</pre>`;
  else if (face === "narrative")
    $("#twin").innerHTML =
      `<p>${esc(s?.name || "No schedule")} has ${runs.length} local snapshots. ${runs.filter((r) => r.status === "recovered").length} missed runs were recovered. External sends remain zero.</p>`;
  else if (face === "explain")
    $("#twin").innerHTML =
      "<p><b>Explain.</b> Each run freezes its schedule version, dashboard/query input, cards, truth classes, generation time, and deterministic fingerprint. Adapter authorization is a separate local gate; this press cannot dispatch externally.</p>";
  else
    $("#twin").innerHTML =
      "<p><b>Visual press active.</b> Schedule, next run, configuration, queue, history, preview, adapter gate, and zero-send shield share the same local records.</p>";
}
$("#create").onclick = async () => {
  await api("/v1/analytics/local-reports/schedules", {
    method: "POST",
    body: JSON.stringify({
      name: "New local briefing",
      source_kind: "query",
      source_ref: "query:new",
      source: { query_fingerprint: "sha256:new-local" },
      recurrence: { frequency: "daily", every: 1 },
      timezone: "UTC",
      configuration: { cards: [] },
    }),
  });
  await load();
  toast("Schedule created locally");
};
$("#authorize").onclick = async () => {
  if (!selected) return;
  await api(
    `/v1/analytics/local-reports/schedules/${encodeURIComponent(selected)}/authorize-adapter`,
    {
      method: "POST",
      body: JSON.stringify({
        adapter_id: "adapter:local-file-export",
        approval_ref: "approval:human-local",
        authorized_by: "human:local-operator",
      }),
    },
  );
  await load(selected);
  toast("Adapter gate authorized · no delivery attempted");
};
$$("[data-face]").forEach(
  (b) =>
    (b.onclick = () => {
      $$("[data-face]").forEach((x) =>
        x.setAttribute("aria-selected", "false"),
      );
      b.setAttribute("aria-selected", "true");
      renderTwin(b.dataset.face);
    }),
);
$("#states").onclick = () => $("#stateDialog").showModal();
$("#closeStates").onclick = () => {
  $("#stateDialog").close();
  $("#states").focus();
};
(async () => {
  const b = await fetch("/auth/bootstrap", {
    method: "POST",
    headers: { "X-Hapa-Bootstrap": "first-party-ui-v1" },
  });
  if (!b.ok) throw Error(`bootstrap ${b.status}`);
  await load();
})().catch((e) => ($("#localStatus").textContent = `Error · ${e.message}`));
