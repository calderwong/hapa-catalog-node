const $ = (s) => document.querySelector(s),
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
    ),
  money = (v, c = "USD") =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: c,
      maximumFractionDigits: 0,
    }).format(v || 0),
  pct = (v) => (v == null ? "—" : `${Math.round(v * 100)}%`);
let model,
  selected = null;
const visible = () =>
  model.agents.filter(
    (a) =>
      (!$("#sphere").value || a.sphere === $("#sphere").value) &&
      (!$("#evidence").value ||
        ($("#evidence").value === "production"
          ? a.evidence.production_evidence
          : $("#evidence").value === "fixture"
            ? a.evidence.fixture_only
            : !a.evidence.production_evidence && !a.evidence.fixture_only)),
  );
function render() {
  const rows = visible();
  $("#summary").innerHTML = [
    ["Agents in view", rows.length],
    ["Scope coverage", rows.reduce((s, a) => s + a.coverage, 0)],
    ["Open workload", rows.reduce((s, a) => s + a.workload.total, 0)],
    ["Rankable peers", rows.filter((a) => a.comparability.eligible).length],
  ]
    .map(
      ([k, v]) => `<article><small>${k}</small><strong>${v}</strong></article>`,
    )
    .join("");
  $("#constellation").innerHTML = rows.length
    ? rows
        .map(
          (a) =>
            `<button class="agent" data-agent="${esc(a.id)}" data-selected="${a.id === selected}" data-out="${selected && a.id !== selected && !model.agents.find((x) => x.id === selected)?.comparability.peer_ids.includes(a.id)}"><b><i class="pulse"></i>${esc(a.name)}</b><small>${esc(a.sphere)} · ${a.coverage} scopes · ${a.workload.total} events</small><em>${a.evidence.fixture_only ? "FIXTURE · UNRANKED" : a.evidence.production_evidence ? "PRODUCTION EVIDENCE" : "MIXED TRUTH"}</em></button>`,
        )
        .join("")
    : '<div class="loading">No agents match this evidence scope. Clear filters to recover.</div>';
  $("#cohorts").innerHTML = rows
    .map(
      (a) =>
        `<article><b>${esc(a.name)}</b><p>${esc(a.comparability.cohort_id)}</p>${a.comparability.eligible ? `<small>Comparable with ${a.comparability.peer_ids.map((id) => esc(model.agents.find((x) => x.id === id)?.name || id)).join(", ")}</small>` : `<p class="refusal">${esc(a.comparability.unranked_reason)}</p>`}</article>`,
    )
    .join("");
  document
    .querySelectorAll("[data-agent]")
    .forEach((b) => (b.onclick = () => select(b.dataset.agent)));
  renderTwin();
}
function select(id) {
  selected = id;
  const a = model.agents.find((x) => x.id === id);
  $("#dossier").innerHTML =
    `<span>RESIDENT AGENT DOSSIER</span><h2>${esc(a.name)}</h2><p>${esc(a.mission)}</p><div class="metric-grid"><div><small>Coverage / workload</small><b>${a.coverage} / ${a.workload.total}</b></div><div><small>Evidence age</small><b>${a.evidence.age_days ?? "—"} days</b></div><div><small>Calibration</small><b>${pct(a.quality.calibration)}</b></div><div><small>Forecast error</small><b>${a.quality.forecast_error ?? "—"}</b></div><div><small>Cost</small><b>${money(a.economics.cost, a.economics.currency)}</b></div><div><small>Realized value</small><b>${money(a.economics.realized_value, a.economics.currency)}</b></div><div><small>ROI</small><b>${a.economics.roi == null ? "—" : `${a.economics.roi.toFixed(2)}×`}</b></div><div><small>Cycle time</small><b>${a.cycle_time_hours ?? "—"} h</b></div></div><h3>Scope → outcome evidence path</h3>${a.path.length ? `<ol class="path">${a.path.map((x) => `<li><small>${esc(x.kind)} · ${esc(x.truth_class)}</small><b>${esc(x.id)}</b><span>${esc(x.status)}</span>${x.caveats?.length ? `<p>${esc(x.caveats.join(" "))}</p>` : ""}</li>`).join("")}</ol>` : '<p class="refusal">No supported proposal-to-outcome path exists.</p>'}<p class="refusal">${esc(a.comparability.unranked_reason || "Peer comparison is eligible; no global leaderboard is created.")}</p>`;
  $("#dossier").focus();
  $("#status").textContent = `${a.name} evidence path selected`;
  $("#status").classList.add("show");
  setTimeout(() => $("#status").classList.remove("show"), 1000);
  render();
}
function renderTwin() {
  const rows = visible(),
    face = document.querySelector("[role=tab][aria-selected=true]").dataset
      .face;
  if (face === "table")
    $("#twin").innerHTML =
      `<table><thead><tr><th>Agent</th><th>Sphere</th><th>Evidence</th><th>Workload</th><th>Cost</th><th>Value</th><th>Rank</th></tr></thead><tbody>${rows.map((a) => `<tr><td>${esc(a.name)}</td><td>${esc(a.sphere)}</td><td>${esc(a.evidence.truth_classes.join(", ") || "missing")}</td><td>${a.workload.total}</td><td>${money(a.economics.cost, a.economics.currency)}</td><td>${money(a.economics.realized_value, a.economics.currency)}</td><td>${a.comparability.eligible ? "cohort eligible" : "refused"}</td></tr>`).join("")}</tbody></table>`;
  else if (face === "json")
    $("#twin").innerHTML =
      `<pre>${esc(JSON.stringify({ ...model, agents: rows }, null, 2))}</pre>`;
  else if (face === "explain")
    $("#twin").innerHTML =
      `<p><b>Bounded attribution.</b> ${esc(model.attribution_policy.rule)} Agents share a cohort only when sphere and evidence class match; fixture-only, mixed, missing, and peerless evidence refuses rank.</p>`;
  else if (face === "narrative")
    $("#twin").innerHTML =
      `<p>${rows.length} named agents cover ${rows.reduce((s, a) => s + a.coverage, 0)} scopes and ${rows.reduce((s, a) => s + a.workload.total, 0)} traced events. ${rows.filter((a) => a.evidence.fixture_only).length} fixture-only agents remain demonstrations and are not ranked.</p>`;
  else
    $("#twin").innerHTML =
      "<p><b>Visual face active.</b> The constellation above and every alternative share the same filtered agent cells, truth boundary, selection, and refusal policy.</p>";
}
async function init() {
  const bootstrap = await fetch("/auth/bootstrap", {
    method: "POST",
    headers: { "X-Hapa-Bootstrap": "first-party-ui-v1" },
  });
  if (!bootstrap.ok) throw Error(`Session bootstrap HTTP ${bootstrap.status}`);
  const response = await fetch("/v1/analytics/agent-constellation-performance");
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  model = await response.json();
  window.__agentConstellationProof = model;
  $("#truth").textContent =
    `${model.context.agents} agents · ${model.context.fixture_only} fixture-only · ${model.context.rankable} rankable`;
  $("#sphere").innerHTML += [...model.spheres]
    .map(
      (x) =>
        `<option value="${esc(x.id)}">${esc(x.id)} (${x.agent_ids.length})</option>`,
    )
    .join("");
  render();
}
for (const id of ["sphere", "evidence"])
  $(`#${id}`).addEventListener("change", render);
$("#clear").onclick = () => {
  selected = null;
  $("#sphere").value = "";
  $("#evidence").value = "";
  $("#dossier").innerHTML =
    "<span>RESIDENT AGENT DOSSIER</span><h2>Select an agent</h2>";
  render();
};
document.querySelectorAll("[role=tab]").forEach(
  (tab) =>
    (tab.onclick = () => {
      document
        .querySelectorAll("[role=tab]")
        .forEach((x) => x.setAttribute("aria-selected", "false"));
      tab.setAttribute("aria-selected", "true");
      renderTwin();
    }),
);
$("#states").onclick = () => $("#stateDialog").showModal();
$("#closeStates").onclick = () => {
  $("#stateDialog").close();
  $("#states").focus();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#stateDialog").open) $("#stateDialog").close();
});
init().catch((error) => {
  $("#constellation").innerHTML =
    `<div class="loading">Could not load constellation. ${esc(error.message)} Retry when the local service is available.</div>`;
});
