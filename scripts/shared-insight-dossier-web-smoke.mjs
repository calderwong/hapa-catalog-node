#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { startServer } from "../src/server.mjs";
const root = process.cwd(),
  temp = mkdtempSync(join(tmpdir(), "hapa-shared-insight-")),
  proof = join(root, "docs/audits/assets/2026-07-11/shared-insight-dossier");
mkdirSync(proof, { recursive: true });
const h = await startServer({
    root,
    port: 0,
    token: "insight-smoke",
    dataDir: join(temp, "data"),
    artifactDir: join(temp, "artifacts"),
  }),
  cells = [
    {
      cell_id: "cell:west",
      label: "West revenue",
      value: 612000,
      formatted_value: "$612k",
      formula_ref: "metric:net-revenue@2.1.0",
      truth_class: "production",
      evidence_receipt: "fact:revenue:west",
      observed_at: "2026-07-10T08:00:00Z",
    },
    {
      cell_id: "cell:prior",
      label: "Prior revenue",
      value: 560000,
      formatted_value: "$560k",
      formula_ref: "metric:net-revenue@2.1.0",
      truth_class: "production",
      evidence_receipt: "fact:revenue:west:prior",
      observed_at: "2026-06-30T08:00:00Z",
    },
  ];
h.core.createSharedInsight({
  id: "insight:west",
  title: "West revenue momentum",
  participant: { type: "agent", id: "agent:violet", name: "Violet" },
  query_snapshot: {
    metric: "net-revenue",
    dimension: "region",
    period: "June",
  },
  selected_cells: cells,
  interpretation_class: "observation",
  interpretation: "West is above prior.",
  caveats: ["Campaign overlap is not controlled."],
});
h.core.appendSharedInsight("insight:west", {
  event_type: "reply",
  participant: { type: "human", id: "human:cj", name: "CJ" },
  payload: { text: "Validate DTC campaign overlap." },
  citations: [{ cell_id: "cell:west", label: "West revenue" }],
});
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
  await p.goto(`${h.url}/web/shared-insight-dossier.html`, {
    waitUntil: "domcontentloaded",
  });
  await p.locator("[data-cell]").first().waitFor();
  let model = await p.evaluate(() => window.__sharedInsightProof);
  assert.equal(model.contract_id, "hapa.analytics.shared-insight.v1");
  assert.equal(model.insight.actor.type, "agent");
  assert.equal(model.events[0].actor.type, "human");
  assert.equal(model.insight.selected_cells.length, 2);
  assert.equal(model.effects.external_writes, 0);
  await p.locator('[data-citation="cell:west"]').click();
  assert.match(
    await p.locator("#dossier").textContent(),
    /Frozen value.*Formula.*Truth.*Evidence receipt.*Observed/is,
  );
  assert.equal(await p.locator(".cell.active").count(), 1);
  await p
    .locator("#reply textarea")
    .fill("Agent and human share this cited object.");
  await p.locator("#reply").evaluate((form) => form.requestSubmit());
  await p.locator("#timeline article").nth(2).waitFor();
  for (const state of ['assigned', 'acknowledged', 'resolved', 'reopened']) {
    await p.locator(`[data-event="${state}"]`).click();
    await p.waitForFunction(expected => document.querySelector('#truth')?.textContent?.includes(expected), state.toUpperCase());
  }
  assert.match(await p.locator("#truth").textContent(), /REOPENED/);
  await p.locator("#compare").click();
  await p.waitForFunction(() =>
    document.querySelector("#status")?.textContent?.includes("1 changed"),
  );
  assert.match(
    await p.locator("#status").textContent(),
    /1 changed.*frozen snapshot untouched/,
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
    /Shared Insight Dossier.*Frozen selected cells.*Conversation braid.*Resident citation dossier.*Assignment rail.*Caveats.*Citations.*Insight representations/is,
  );
  await p.screenshot({
    path: join(proof, "shared-insight-dossier-desktop.png"),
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
      path: join(proof, `shared-insight-dossier-${label}.png`),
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
  model = await p.evaluate(() => window.__sharedInsightProof);
  assert.deepEqual(model.representations, [
    "visual",
    "narrative",
    "table",
    "json",
    "explain",
  ]);
  assert.equal(model.states.length, 8);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        ok: true,
        checks: [
          "frozen-query-and-cells",
          "human-agent-schema",
          "conversation-braid",
          "assignment-lifecycle",
          "citation-focus",
          "formula-truth-receipt",
          "snapshot-current-compare",
          "advisory-zero-business-actions",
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
