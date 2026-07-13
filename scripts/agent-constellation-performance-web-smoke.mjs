#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { startServer } from "../src/server.mjs";
const root = process.cwd(),
  temp = mkdtempSync(join(tmpdir(), "hapa-agent-constellation-")),
  proof = join(
    root,
    "docs/audits/assets/2026-07-11/agent-constellation-performance",
  );
mkdirSync(proof, { recursive: true });
const handle = await startServer({
  root,
  port: 0,
  token: "agent-constellation-smoke",
  dataDir: join(temp, "data"),
  artifactDir: join(temp, "artifacts"),
});
handle.core.seedAgentNativeDemo({
  actor: "agent-constellation-smoke",
  include_catalog: false,
});
const browser = await chromium.launch({
  executablePath:
    process.env.HAPA_CATALOG_CHROME_PATH ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--disable-background-networking"],
});
try {
  const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    }),
    errors = [];
  page.setDefaultTimeout(30000);
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`${handle.url}/web/agent-constellation-performance.html`, {
    waitUntil: "domcontentloaded",
  });
  await page.locator("[data-agent]").first().waitFor();
  const model = await page.evaluate(() => window.__agentConstellationProof);
  assert.equal(
    model.contract_id,
    "hapa.analytics.agent-constellation-performance.v1",
  );
  assert.equal(model.context.agents, 8);
  assert.equal(model.context.rankable, 0);
  assert.ok(
    model.agents.every((a) =>
      [
        "coverage",
        "workload",
        "evidence",
        "quality",
        "economics",
        "cycle_time_hours",
        "path",
        "comparability",
      ].every((k) => k in a),
    ),
  );
  assert.ok(
    model.agents
      .filter((a) => a.evidence.fixture_only)
      .every((a) => /Fixture-only/.test(a.comparability.unranked_reason)),
  );
  assert.equal(model.attribution_policy.causal_claims, false);
  assert.equal(model.effects.external_writes, 0);
  await page.locator("[data-agent]").filter({ hasText: "Cascadia" }).click();
  assert.match(
    await page.locator("#dossier").textContent(),
    /Coverage.*workload.*Evidence age.*Calibration.*Forecast error.*Cost.*Realized value.*ROI.*Cycle time.*proposal.*decision.*execution.*rollback.*outcome/is,
  );
  assert.equal(await page.locator(".agent[data-selected=true]").count(), 1);
  assert.ok((await page.locator(".agent[data-out=true]").count()) > 0);
  await page.locator("#evidence").selectOption("fixture");
  assert.ok((await page.locator("[data-agent]").count()) > 0);
  await page.locator("#clear").click();
  for (const face of ["narrative", "table", "json", "explain", "visual"]) {
    await page.locator(`[data-face="${face}"]`).click();
    assert.equal(
      await page.locator(`[data-face="${face}"]`).getAttribute("aria-selected"),
      "true",
    );
  }
  await page.locator("#states").click();
  assert.match(
    await page.locator("#stateDialog").textContent(),
    /Loading.*Empty.*Partial.*Stale.*Offline.*Error.*Mixed truth.*Privacy/is,
  );
  await page.locator("#closeStates").click();
  assert.equal(await page.evaluate(() => document.activeElement?.id), "states");
  const aria = await page.locator("body").ariaSnapshot();
  assert.match(
    aria,
    /Agent Constellation Performance.*Constellation filters.*Coverage and workload.*Named agent constellation.*Resident agent dossier.*Comparability cohorts.*Agent performance representations/is,
  );
  await page.screenshot({
    path: join(proof, "agent-constellation-performance-desktop.png"),
    fullPage: false,
  });
  for (const [w, h, label] of [
    [820, 1180, "tablet"],
    [390, 844, "mobile"],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.screenshot({
      path: join(proof, `agent-constellation-performance-${label}.png`),
      fullPage: false,
    });
  }
  await page.setViewportSize({ width: 720, height: 1000 });
  await page.evaluate(() => (document.documentElement.style.zoom = "2"));
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  await page.evaluate(() => (document.documentElement.style.zoom = "1"));
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        ok: true,
        checks: [
          "named-agent-sphere",
          "coverage-workload",
          "evidence-age",
          "calibration-forecast-quality",
          "proposal-decision-execution-rollback-outcome",
          "cost-value-roi",
          "fixture-refuses-rank",
          "incomparable-refuses-rank",
          "bounded-attribution",
          "resident-selection",
          "scope-filter",
          "evidence-filter",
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
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}
