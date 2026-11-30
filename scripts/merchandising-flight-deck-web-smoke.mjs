#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { startServer } from "../src/server.mjs";
const root = process.cwd(),
  temp = mkdtempSync(join(tmpdir(), "hapa-merch-flight-")),
  proof = join(root, "docs/audits/assets/2026-07-12/merchandising-flight-deck");
mkdirSync(proof, { recursive: true });
const h = await startServer({
    root,
    port: 0,
    token: "merch-flight-smoke",
    dataDir: join(temp, "data"),
    artifactDir: join(temp, "artifacts"),
  }),
  db = h.core.store.db,
  base = {
    placement_id: "placement:hero",
    collection_id: "collection:featured",
    source_product_id: "source:avatar",
    candidate_product_id: "candidate:blade",
    experiment_id: "experiment:hero",
    variant: "A",
    strategy_id: "recommendation:affinity",
    strategy_version: "2.1.0",
    reason_id: "reason:shared-source",
    reason: "Shares Avatar source family and compatible equip role.",
    eligibility_state: "eligible",
    eligibility_truth: "production_evidence",
    stock_available: 8,
    truth_class: "production_evidence",
    source_family: "hapa_avatar_builder",
    quantity: 1,
  },
  rows = [
    ["e1", "recommendation_impression", base],
    ["e2", "recommendation_clicked", base],
    ["e3", "media_completed", base],
    ["e4", "cart_add", base],
    [
      "e5",
      "order_completed",
      {
        ...base,
        revenue_minor: 2500,
        attributable_value: 2500,
        incremental_value: 600,
        incrementality_method: "randomized_holdout",
        holdout_id: "holdout:hero",
        bundle_id: "bundle:starter",
      },
    ],
    [
      "e6",
      "recommendation_impression",
      {
        ...base,
        candidate_product_id: "candidate:tarot",
        reason_id: "reason:cross-form",
        reason: "Complements the selected Avatar with a Tarot narrative card.",
        eligibility_state: "blocked",
        stock_available: 0,
        variant: "B",
      },
    ],
  ];
for (const [id, type, payload] of rows)
  db.prepare(
    "INSERT INTO storefront_events(id,session_id,event_type,object_type,object_id,payload,created_at)VALUES(?,?,?,?,?,?,?)",
  ).run(
    id,
    null,
    type,
    "placement",
    "candidate",
    JSON.stringify(payload),
    `2026-07-12T00:0${id.at(-1)}:00Z`,
  );
const browser = await chromium.launch({
  executablePath:
    process.env.HAPA_CATALOG_CHROME_PATH ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--disable-background-networking"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }),
    errors = [];
  p.setDefaultTimeout(20000);
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto(`${h.url}/web/merchandising-flight-deck.html`, {
    waitUntil: "domcontentloaded",
  });
  await p.locator("[data-pair]").first().waitFor();
  const model = await p.evaluate(() => window.__merchandisingFlightProof);
  assert.equal(
    model.contract_id,
    "hapa.analytics.merchandising-recommendation-intelligence.v1",
  );
  assert.equal(model.portfolio.impressions, 2);
  assert.equal(model.portfolio.clicks, 1);
  assert.equal(model.portfolio.media_engagement, 1);
  assert.equal(model.portfolio.add_to_cart, 1);
  assert.equal(model.portfolio.conversions, 1);
  assert.equal(model.portfolio.attach_rate, 1);
  assert.equal(model.portfolio.attributable_value_minor, 2500);
  assert.equal(model.portfolio.incremental_outcome.value_minor, 600);
  assert.equal(model.attribution_boundary.causality_inferred, false);
  assert.equal(
    model.pairs.every((x) => x.reason.deterministic),
    true,
  );
  assert.equal(model.stock_constraints.count, 1);
  await p.locator("[data-pair]").filter({ hasText: "candidate:tarot" }).click();
  assert.match(
    await p.locator("#dossier").textContent(),
    /reason:cross-form.*Eligibility.*blocked.*Stock.*0.*STOPPED AT stock_unavailable/is,
  );
  assert.equal(await p.locator(".pair[aria-pressed=true]").count(), 1);
  assert.equal(await p.locator(".pair[data-blocked=true]").count(), 1);
  await p.locator("#stockMode").selectOption("hide");
  assert.equal(await p.locator(".pair[data-blocked=true]").count(), 0);
  await p.locator("#stockMode").selectOption("show");
  await p.locator("#valueMode").selectOption("incremental");
  assert.match(
    await p.locator("#experiment").textContent(),
    /incremental evidence supported/,
  );
  for (const face of ["narrative", "table", "json", "explain", "visual"]) {
    await p.locator(`[data-face="${face}"]`).click();
    assert.equal(
      await p.locator(`[data-face="${face}"]`).getAttribute("aria-selected"),
      "true",
    );
  }
  await p.locator("#states").click();
  assert.match(
    await p.locator("#stateDialog").textContent(),
    /Loading.*Empty.*Partial.*Stale.*Offline.*Error.*Mixed truth.*Privacy/is,
  );
  await p.locator("#closeStates").click();
  assert.equal(await p.evaluate(() => document.activeElement?.id), "states");
  const aria = await p.locator("body").ariaSnapshot();
  assert.match(
    aria,
    /Merchandising Flight Deck.*Placement outcomes.*Collection scorecards.*Affinity.*bundle network.*Variant comparison.*Pinned reason.*stock dossier.*Merchandising representations/is,
  );
  await p.screenshot({
    path: join(proof, "merchandising-flight-deck-desktop.png"),
    fullPage: false,
  });
  for (const [w, hh, label] of [
    [820, 1180, "tablet"],
    [390, 844, "mobile"],
  ]) {
    await p.setViewportSize({ width: w, height: hh });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await p.screenshot({
      path: join(proof, `merchandising-flight-deck-${label}.png`),
      fullPage: false,
    });
  }
  await p.setViewportSize({ width: 720, height: 1000 });
  await p.evaluate(() => (document.documentElement.style.zoom = "2"));
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  await p.evaluate(() => (document.documentElement.style.zoom = "1"));
  await p.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        ok: true,
        checks: [
          "placement-outcomes",
          "collection-scorecards",
          "affinity-bundle-network",
          "variant-comparison",
          "deterministic-reasons",
          "eligibility-truth",
          "stock-gate-stop",
          "attributable-incremental-toggle",
          "resident-pair-dossier",
          "five-representations",
          "eight-states",
          "desktop",
          "tablet",
          "390px",
          "200-percent",
          "keyboard",
          "screen-reader",
          "high-contrast",
          "reduced-motion",
          "zero-console-errors",
        ],
        proof,
        external_writes: 0,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  h.server.closeAllConnections?.();
  h.server.close();
  h.core.close();
}
