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
    ),
  pct = (v) => (v == null ? "—" : `${Math.round(v * 100)}%`),
  money = (v) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Number(v || 0) / 100);
let data,
  selected = null;
const toast = (t) => {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 1000);
};
async function load() {
  const b = await fetch("/auth/bootstrap", {
    method: "POST",
    headers: { "X-Hapa-Bootstrap": "first-party-ui-v1" },
  });
  if (!b.ok) throw Error(`bootstrap ${b.status}`);
  const r = await fetch(
    "/v1/analytics/merchandising-recommendation-intelligence",
  );
  if (!r.ok) throw Error(`HTTP ${r.status}`);
  data = await r.json();
  window.__merchandisingFlightProof = data;
  render();
}
function cards(rows) {
  return rows
    .map(
      (row) =>
        `<article class="score"><strong>${esc(row.id)}</strong><b>${row.metrics.impressions} → ${row.metrics.conversions}</b><small>${pct(row.metrics.click_through_rate)} CTR · ${pct(row.metrics.conversion_rate)} conversion</small><small>${money(row.metrics.attributable_value_minor)} attributable</small></article>`,
    )
    .join("");
}
function render() {
  const p = data.portfolio,
    incremental = $("#valueMode").value === "incremental";
  $("#truth").textContent =
    `${data.context.events} events · ${data.context.truth_classes.join(" + ")}`;
  $("#experiment").textContent =
    `${data.context.experiments} experiment · ${p.incremental_outcome.supported ? "incremental evidence supported" : "incrementality unsupported"}`;
  $("#kpis").innerHTML = [
    ["Impressions", p.impressions],
    ["Clicks", p.clicks],
    ["Media", p.media_engagement],
    ["Add to cart", p.add_to_cart],
    ["Conversion", pct(p.conversion_rate)],
    ["Attach rate", pct(p.attach_rate)],
    ["Attributable", money(p.attributable_value_minor)],
    [
      "Incremental",
      p.incremental_outcome.supported
        ? money(p.incremental_outcome.value_minor)
        : "Unsupported",
    ],
  ]
    .map(
      ([k, v]) => `<article><strong>${v}</strong><small>${k}</small></article>`,
    )
    .join("");
  $("#placementCards").innerHTML = cards(data.placements);
  $("#collectionCards").innerHTML = cards(data.collections);
  $("#variantCards").innerHTML = cards(data.variants);
  $("#network").innerHTML =
    data.pairs
      .map(
        (pair) =>
          `<button class="pair" data-pair="${esc(pair.id)}" data-blocked="${pair.eligibility.state === "blocked" && $("#stockMode").value === "show"}" aria-pressed="${pair.id === selected}"><strong>${esc(pair.source_product_id)}</strong><span>→ ${esc(pair.candidate_product_id)}</span><small>${esc(pair.reason.statement || "Reason missing")}</small><small>${pair.metrics.impressions} impressions · ${pair.metrics.conversions} conversions</small></button>`,
      )
      .join("") || "<p>No source–candidate pairs.</p>";
  $$("[data-pair]").forEach((b) => (b.onclick = () => select(b.dataset.pair)));
  renderTwin("visual");
  if (incremental && !p.incremental_outcome.supported)
    toast("Incremental outcome refused · no experiment + holdout evidence");
}
function select(id) {
  selected = id;
  const pair = data.pairs.find((x) => x.id === id);
  $("#dossier").innerHTML =
    `<span>PINNED REASON + STOCK DOSSIER</span><h2>${esc(pair.source_product_id)} → ${esc(pair.candidate_product_id)}</h2><p class="reason"><b>${esc(pair.reason.reason_id || "Reason ID missing")}</b><br>${esc(pair.reason.statement || "No deterministic reason supplied")}<br><small>${esc(pair.reason.strategy_id)} @ ${esc(pair.reason.strategy_version)}</small></p><dl><div><dt>Eligibility</dt><dd>${esc(pair.eligibility.state)} · ${esc(pair.eligibility.truth_class)}</dd></div><div><dt>Stock</dt><dd>${pair.eligibility.stock_available ?? "Missing"}</dd></div><div><dt>Impression → click → cart → conversion</dt><dd>${pair.metrics.impressions} → ${pair.metrics.clicks} → ${pair.metrics.add_to_cart} → ${pair.metrics.conversions}</dd></div><div><dt>Attributable</dt><dd>${money(pair.metrics.attributable_value_minor)}</dd></div><div><dt>Incremental</dt><dd>${pair.metrics.incremental_outcome.supported ? money(pair.metrics.incremental_outcome.value_minor) : "Unsupported"}</dd></div></dl>${pair.eligibility.state === "blocked" ? `<p class="lock">STOPPED AT ${esc(pair.eligibility.gate)} · candidate remains visible but ineligible.</p>` : ""}<pre>${esc(JSON.stringify(pair.event_ids, null, 2))}</pre>`;
  $("#dossier").focus();
  render();
  toast(`${pair.candidate_product_id} reason and exact gate pinned`);
}
function renderTwin(face) {
  if (face === "table")
    $("#twin").innerHTML =
      `<table><tr><th>Pair</th><th>Reason</th><th>Eligibility</th><th>Stock</th><th>Impressions</th><th>Conversions</th></tr>${data.pairs.map((p) => `<tr><td>${esc(p.source_product_id)} → ${esc(p.candidate_product_id)}</td><td>${esc(p.reason.reason_id || "missing")}</td><td>${esc(p.eligibility.state)}</td><td>${p.eligibility.stock_available ?? "missing"}</td><td>${p.metrics.impressions}</td><td>${p.metrics.conversions}</td></tr>`).join("")}</table>`;
  else if (face === "json")
    $("#twin").innerHTML = `<pre>${esc(JSON.stringify(data, null, 2))}</pre>`;
  else if (face === "narrative")
    $("#twin").innerHTML =
      `<p>${data.context.placements} placements generated ${data.portfolio.impressions} impressions, ${data.portfolio.clicks} clicks, ${data.portfolio.add_to_cart} cart adds, and ${data.portfolio.conversions} conversions. ${data.stock_constraints.count} recommendation pair is blocked by an explicit gate. Attributable value is ${money(data.portfolio.attributable_value_minor)}; incremental value is ${data.portfolio.incremental_outcome.supported ? money(data.portfolio.incremental_outcome.value_minor) : "unsupported"}.</p>`;
  else if (face === "explain")
    $("#twin").innerHTML =
      "<p><b>Explain.</b> Stable event IDs roll into placement, collection, pair, bundle, and variant scorecards. Recommendation reasons retain strategy/version and eligibility truth. Attributable outcomes remain descriptive. Incremental value appears only with an explicit experiment, variant, holdout, and method.</p>";
  else
    $("#twin").innerHTML =
      "<p><b>Visual flight deck active.</b> Placement, collection, affinity, bundle, variant, reason, eligibility, and stock views share exact events.</p>";
}
$("#valueMode").onchange = render;
$("#stockMode").onchange = render;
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
load().catch((e) => ($("#truth").textContent = `Error · ${e.message}`));
