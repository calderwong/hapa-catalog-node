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
let list, current;
const toast = (t) => {
  const e = $("#status");
  e.textContent = t;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 1000);
};
async function api(path, options = {}) {
  const r = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  return r.json();
}
async function load(id = "") {
  list = await api("/v1/analytics/shared-insights");
  $("#insight").innerHTML = list.insights
    .map((x) => `<option value="${esc(x.id)}">${esc(x.title)}</option>`)
    .join("");
  const picked = id || list.insights[0]?.id;
  if (!picked) {
    $("#truth").textContent = "No shared insights";
    return;
  }
  $("#insight").value = picked;
  current = await api(
    `/v1/analytics/shared-insights/${encodeURIComponent(picked)}`,
  );
  window.__sharedInsightProof = {
    ...current,
    contract_id: list.contract_id,
    effects: list.effects,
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
  render();
}
function render() {
  const x = current.insight;
  $("#truth").textContent =
    `${x.status.toUpperCase()} · ${x.selected_cells.length} frozen cells · ${current.events.length} events`;
  $("#identity").innerHTML =
    `<small>${esc(x.interpretation_class)} · ${esc(x.actor.type)} ${esc(x.actor.name)}</small><h2>${esc(x.title)}</h2><p>${esc(x.interpretation)}</p><code>${esc(x.query_fingerprint)}</code>`;
  $("#snapshot").innerHTML = x.selected_cells
    .map(
      (c) =>
        `<button class="cell" data-cell="${esc(c.cell_id)}"><small>${esc(c.label)} · ${esc(c.truth_class)}</small><strong>${esc(c.formatted_value)}</strong><code>${esc(c.cell_id)}</code><small>${esc(c.observed_at || "observation time missing")}</small></button>`,
    )
    .join("");
  $("#timeline").innerHTML = [
    {
      event_type: "created",
      actor: x.actor,
      payload: { text: x.interpretation },
      citations: x.citations,
      created_at: x.created_at,
    },
    ...current.events,
  ]
    .map(
      (e) =>
        `<article data-speaker="${esc(e.actor.type)}"><i>${esc(e.actor.name[0])}</i><div><strong>${esc(e.actor.name)} · ${esc(e.actor.type)}</strong><p>${esc(e.payload.text || e.payload.note || e.payload.resolution || e.payload.reason || e.event_type)}</p><small>${esc(e.event_type)} · ${e.citations?.length || 0} citations · ${esc(e.created_at)}</small></div></article>`,
    )
    .join("");
  $("#assignment").textContent =
    `${x.status} · ${x.assignment?.assignee?.name || x.assignment?.assignee?.id || "unassigned"}`;
  $("#caveats").innerHTML =
    x.caveats.map((c) => `<p>${esc(c)}</p>`).join("") ||
    "<p>No caveats recorded.</p>";
  $("#citations").innerHTML = x.citations
    .map(
      (c) =>
        `<button data-citation="${esc(c.cell_id)}">${esc(c.label)} · ${esc(c.cell_id)}</button>`,
    )
    .join("");
  $$("[data-cell]").forEach(
    (b) => (b.onclick = () => focusCell(b.dataset.cell)),
  );
  $$("[data-citation]").forEach(
    (b) => (b.onclick = () => focusCell(b.dataset.citation)),
  );
  renderTwin("visual");
}
function focusCell(id) {
  const c = current.insight.selected_cells.find((x) => x.cell_id === id);
  $$("[data-cell]").forEach((b) =>
    b.classList.toggle("active", b.dataset.cell === id),
  );
  $("#dossier").innerHTML =
    `<span>RESIDENT CITATION DOSSIER</span><h2>${esc(c.label)}</h2><dl><div><dt>Frozen value</dt><dd>${esc(c.formatted_value)}</dd></div><div><dt>Formula</dt><dd>${esc(c.formula_ref)}</dd></div><div><dt>Truth</dt><dd>${esc(c.truth_class)}</dd></div><div><dt>Evidence receipt</dt><dd>${esc(c.evidence_receipt)}</dd></div><div><dt>Observed</dt><dd>${esc(c.observed_at || "Missing")}</dd></div></dl>`;
  $("#dossier").focus();
  toast(`${c.label} citation grounded`);
}
async function event(event_type, payload = {}) {
  const type = event_type === "assigned" ? "human" : "agent",
    participant =
      type === "human"
        ? { type, id: "human:cj", name: "CJ" }
        : { type, id: "agent:violet", name: "Violet" };
  await api(
    `/v1/analytics/shared-insights/${encodeURIComponent(current.insight.id)}/events`,
    {
      method: "POST",
      body: JSON.stringify({
        event_type,
        participant,
        payload,
        citations: [
          {
            id: `cite:${Date.now()}`,
            cell_id: current.insight.selected_cells[0].cell_id,
            label: current.insight.selected_cells[0].label,
          },
        ],
      }),
    },
  );
  await load(current.insight.id);
  toast(`${event_type} recorded · advisory only`);
}
function renderTwin(face) {
  const x = current.insight;
  if (face === "table")
    $("#twin").innerHTML =
      `<table><tr><th>Cell</th><th>Value</th><th>Truth</th><th>Receipt</th></tr>${x.selected_cells.map((c) => `<tr><td>${esc(c.cell_id)}</td><td>${esc(c.formatted_value)}</td><td>${esc(c.truth_class)}</td><td>${esc(c.evidence_receipt)}</td></tr>`).join("")}</table>`;
  else if (face === "json")
    $("#twin").innerHTML =
      `<pre>${esc(JSON.stringify(current, null, 2))}</pre>`;
  else if (face === "narrative")
    $("#twin").innerHTML =
      `<p>${esc(x.actor.name)} records a ${esc(x.interpretation_class)} grounded in ${x.selected_cells.length} frozen cells: ${esc(x.interpretation)} Status is ${esc(x.status)}; advisory execution count is zero.</p>`;
  else if (face === "explain")
    $("#twin").innerHTML =
      "<p><b>Explain.</b> The query snapshot and selected cells are frozen. Human and agent language uses the same cited event schema. Assignment controls follow-through only; it grants no business authority and blocks no unrelated safe work.</p>";
  else
    $("#twin").innerHTML =
      "<p><b>Visual face active.</b> Snapshot, conversation, assignment, caveats, citations, and resident evidence share one object identity.</p>";
}
$("#insight").onchange = () => load($("#insight").value);
$("#reply").onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target),
    type = f.get("type"),
    participant =
      type === "human"
        ? { type, id: "human:cj", name: "CJ" }
        : { type, id: "agent:violet", name: "Violet" };
  await api(
    `/v1/analytics/shared-insights/${encodeURIComponent(current.insight.id)}/events`,
    {
      method: "POST",
      body: JSON.stringify({
        event_type: "reply",
        participant,
        payload: { text: f.get("text") },
        citations: [
          {
            cell_id: current.insight.selected_cells[0].cell_id,
            label: current.insight.selected_cells[0].label,
          },
        ],
      }),
    },
  );
  e.target.reset();
  await load(current.insight.id);
};
$$("[data-event]").forEach(
  (b) =>
    (b.onclick = () =>
      event(
        b.dataset.event,
        b.dataset.event === "assigned"
          ? { assignee: { type: "agent", id: "agent:violet", name: "Violet" } }
          : {},
      )),
);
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
$("#compare").onclick = async () => {
  const cells = current.insight.selected_cells.map((c, i) => ({
      cell_id: c.cell_id,
      value: i ? c.value : Number(c.value) + 8000,
    })),
    r = await api(
      `/v1/analytics/shared-insights/${encodeURIComponent(current.insight.id)}/compare`,
      { method: "POST", body: JSON.stringify({ current_cells: cells }) },
    );
  toast(`${r.changed} changed · frozen snapshot untouched`);
};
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
})().catch((e) => {
  $("#truth").textContent = `Error · ${e.message}`;
});
