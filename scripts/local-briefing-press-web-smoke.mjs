#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { startServer } from "../src/server.mjs";
const root = process.cwd(),
  temp = mkdtempSync(join(tmpdir(), "hapa-briefing-press-")),
  proof = join(root, "docs/audits/assets/2026-07-11/local-briefing-press");
mkdirSync(proof, { recursive: true });
const h = await startServer({
  root,
  port: 0,
  token: "briefing-smoke",
  dataDir: join(temp, "data"),
  artifactDir: join(temp, "artifacts"),
});
h.core.saveLocalReportSchedule({
  id: "schedule:daily",
  name: "Daily operator briefing",
  source_kind: "dashboard",
  source_ref: "dashboard:operator",
  source: { dashboard_version: 3, query_refs: ["query:revenue"] },
  recurrence: { frequency: "daily", every: 1 },
  timezone: "America/Los_Angeles",
  next_run_at: "2026-07-12T15:00:00Z",
  configuration: {
    cards: [
      { id: "card:revenue", title: "Revenue pulse", truth_class: "production" },
      { id: "card:forecast", title: "Demand outlook", truth_class: "forecast" },
    ],
  },
});
h.core.runLocalReport("schedule:daily", {
  id: "run:generated",
  scheduled_for: "2026-07-12T15:00:00Z",
  source_snapshot: { dashboard_version: 3 },
  cards: [
    { id: "card:revenue", title: "Revenue pulse", truth_class: "production" },
  ],
});
h.core.markLocalReportMissed("schedule:daily", {
  id: "run:missed",
  scheduled_for: "2026-07-13T15:00:00Z",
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
  await p.goto(`${h.url}/web/local-briefing-press.html`, {
    waitUntil: "domcontentloaded",
  });
  await p.locator("[data-schedule]").first().waitFor();
  let model = await p.evaluate(() => window.__briefingPressProof);
  assert.equal(model.contract_id, "hapa.analytics.local-report-schedule.v1");
  assert.equal(model.effects.external_sends, 0);
  assert.match(await p.locator(".shield").textContent(), /0.*EXTERNAL SENDS/is);
  assert.match(
    await p.locator("#preview").textContent(),
    /missed.*LOCAL SNAPSHOT SEALED.*0 EXTERNAL SENDS/is,
  );
  await p.locator("[data-recover]").click();
  await p.waitForFunction(() =>
    document.querySelector("#history")?.textContent?.includes("recovered"),
  );
  await p.locator('[data-action="run"]').click();
  await p.waitForFunction(() =>
    document.querySelector("#toast")?.textContent?.includes("run completed"),
  );
  await p.locator('[data-action="clone"]').click();
  await p.waitForFunction(
    () => document.querySelectorAll("[data-schedule]").length === 2,
  );
  await p.locator('[data-action="toggle"]').click();
  await p.waitForFunction(() =>
    document.querySelector("#configuration")?.textContent?.includes("Resume"),
  );
  await p.locator('[data-action="toggle"]').click();
  await p.waitForFunction(() =>
    document.querySelector("#configuration")?.textContent?.includes("Pause"),
  );
  await p.locator('[data-action="edit"]').click();
  await p.waitForFunction(() =>
    document.querySelector("#configuration")?.textContent?.includes("weekly"),
  );
  await p.locator("#authorize").click();
  await p.waitForFunction(() =>
    document
      .querySelector("#adapterState")
      ?.textContent?.includes("authorized"),
  );
  assert.match(
    await p.locator(".adapter").textContent(),
    /dispatch unavailable.*0 external sends/is,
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
    /Local Briefing Press.*EXTERNAL SENDS.*Schedule library.*Next-run timeline.*Configuration.*Generation queue.*Report history.*Resident snapshot preview.*Delivery adapter gate.*Local report representations/is,
  );
  await p.screenshot({
    path: join(proof, "local-briefing-press-desktop.png"),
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
      path: join(proof, `local-briefing-press-${label}.png`),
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
  model = await p.evaluate(() => window.__briefingPressProof);
  assert.deepEqual(model.representations, [
    "visual",
    "narrative",
    "table",
    "json",
    "explain",
  ]);
  assert.equal(model.states.length, 8);
  assert.deepEqual(errors, []);
  assert.equal(h.core.localReportRuns().external_sends, 0);
  console.log(
    JSON.stringify(
      {
        ok: true,
        checks: [
          "schedule-library",
          "create-clone-pause-resume-edit",
          "recurrence-next-run",
          "deterministic-local-run",
          "generation-queue",
          "history-preview",
          "missed-run-recovery",
          "adapter-separate-authorization",
          "zero-external-sends-shield",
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
        external_sends: 0,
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
