#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startServer } from '../src/server.mjs';

const token = 'web-e2e-token';
const temp = mkdtempSync(join(tmpdir(), 'hapa-catalog-browser-e2e-'));
const failureDir = join(temp, 'failure');
const boardLogPath = join(temp, 'events.ndjson');
const browserExecutable = process.env.HAPA_CATALOG_CHROME_PATH
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browserLog = [];
let authBootstrapRequests = 0;
let browser;
let context;
let page;

writeFileSync(boardLogPath, `${JSON.stringify({
  project_id: 'hapa-app-hapa-catalog-node',
  id: 'browser-e2e-created-1',
  ts: new Date().toISOString(),
  actor: 'browser-e2e',
  type: 'task_created',
  task_id: 'HCAT-E2E',
  links: [],
  payload: {
    taskId: 'HCAT-E2E',
    title: 'Verify rendered catalog workflows',
    column: 'ready',
    lane: 'Testing',
    owner: 'Codex',
    priority: 'P0',
    tags: ['test'],
    acceptance: ['Rendered browser workflow passes']
  }
})}\n`);

const handle = await startServer({
  root: process.cwd(),
  dataDir: join(temp, 'data'),
  artifactDir: join(temp, 'artifacts'),
  token,
  port: 0,
  boardLogPath
});

try {
  browser = await chromium.launch({
    executablePath: browserExecutable,
    headless: true,
    args: ['--disable-background-networking']
  });
  context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  page = await context.newPage();
  page.on('console', message => browserLog.push({ type: 'console', level: message.type(), text: redact(message.text()) }));
  page.on('pageerror', error => browserLog.push({ type: 'pageerror', text: redact(error.message) }));
  page.on('requestfailed', request => browserLog.push({
    type: 'requestfailed',
    method: request.method(),
    path: new URL(request.url()).pathname,
    error: request.failure()?.errorText || 'unknown'
  }));
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/auth/bootstrap') authBootstrapRequests += 1;
  });

  await page.goto(handle.url, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: '.hapaCatalog' }).waitFor();
  assert.equal(await page.title(), '.hapaCatalog');
  assert.match(await page.locator('#healthText').textContent(), /healthy/i);
  await page.locator('.mission-bar').waitFor();
  await page.locator('.context-bar').waitFor();
  await page.locator('.attention-bar').waitFor();
  assert.match(await page.locator('#contextNode').textContent(), /Catalog · Products/i);
  assert.equal(await page.locator('.inspector').isVisible(), true);
  assert.equal(await page.locator('.node-group .nav').count(), 22);
  assert.equal(await page.locator('.nav[data-view="ops"] [data-nav-status="healthy"]').textContent(), 'Healthy');
  assert.match(await page.locator('#contextTime').textContent(), /Live/i);
  assert.equal(await page.locator('#contextTime').getAttribute('data-freshness'), 'live');
  assert.match(await page.locator('#contextTruth').textContent(), /Mixed truth.*inspect labels/i);
  assert.match(await page.locator('#attentionSeverity').textContent(), /Severity:/i);
  assert.match(await page.locator('#attentionOwner').textContent(), /Owner:/i);
  assert.match(await page.locator('#attentionNext').textContent(), /Next:/i);
  await page.locator('#refresh').click();
  assert.equal(await page.locator('#refresh').getAttribute('aria-busy'), 'true');
  assert.equal(await page.locator('#refresh').getAttribute('data-state'), 'channeling');
  await expectText(page.locator('#asyncStatus'), /queued.*working/i);
  await page.waitForFunction(() => document.querySelector('#refresh')?.dataset.state === 'triumphant');
  await expectText(page.locator('#asyncStatus'), /success/i);

  // The Catalog reads the owned productivity artifact; it does not duplicate or mutate those metrics.
  await page.locator('.nav[data-view="hapa-productivity"]').click();
  await expectText(page.locator('#listTitle'), /^Hapa Productivity$/i);
  await expectText(page.locator('#list'), /Delivery history, not a catalog forecast/i);
  await expectText(page.locator('#list'), /Tasks created.*Tasks closed.*Completed points/is);
  await expectText(page.locator('#inspectorBody'), /source_backed_local_artifact/i);
  await page.locator('.nav[data-view="items"]').click();

  // The palette reaches heterogeneous management abstractions, not only routes.
  await page.keyboard.press('Meta+K');
  await page.locator('#commandPalette[open]').waitFor();
  for (const [query, pattern] of [
    ['Northstar', /agent/i],
    ['Geographic', /scope/i],
    ['Signal', /flow/i],
    ['Synchronize', /action/i],
    ['Quality exceptions', /evidence/i],
    ['Executive perspective', /command/i]
  ]) {
    await page.locator('#commandInput').fill(query);
    await expectText(page.locator('#commandResults'), pattern);
  }
  await page.keyboard.press('Escape');

  // Perspective is presentation-only, persistent, keyboard accessible, and URL-addressable.
  await page.getByRole('button', { name: 'Use Evidence perspective' }).click();
  assert.match(page.url(), /perspective=evidence/);
  assert.equal(await page.locator('html').getAttribute('data-perspective'), 'evidence');
  await page.getByRole('button', { name: 'Use Operator perspective' }).focus();
  await page.keyboard.press('Enter');
  assert.match(page.url(), /perspective=operator/);
  await page.locator('#workspaceMenu summary').click();
  await page.locator('[data-density="compact"]').click();
  assert.equal(await page.locator('html').getAttribute('data-density'), 'compact');
  assert.equal(await page.locator('.nav small').first().isVisible(), false);
  assert.ok(parseFloat(await page.locator('#saveWorkspace').evaluate(node => getComputedStyle(node).fontSize)) >= 12);
  await page.locator('#saveWorkspace').click();
  const savedWorkspaceId = await page.locator('#savedWorkspaceSelect').inputValue();
  const savedWorkspace = await page.evaluate(id => JSON.parse(localStorage.getItem('hapaCatalogWorkspaces.v1')).find(item => item.id === id), savedWorkspaceId);
  for (const key of ['context', 'filters', 'layout', 'time_context', 'address']) assert.ok(Object.hasOwn(savedWorkspace, key));
  await page.locator('#workspaceMenu summary').click();
  await page.locator('.nav[data-view="board"]').click();
  await page.getByRole('button', { name: 'Use Executive perspective' }).click();
  await page.locator('#workspaceMenu summary').click();
  await page.locator('[data-density="comfortable"]').click();
  await page.locator('#savedWorkspaceSelect').selectOption(savedWorkspaceId);
  assert.equal(await page.locator('html').getAttribute('data-perspective'), 'operator');
  assert.equal(await page.locator('html').getAttribute('data-density'), 'compact');
  assert.match(await page.locator('#contextNode').textContent(), /Catalog · Products/i);
  assert.match(page.url(), new RegExp(`workspace=${savedWorkspaceId}`));
  await page.locator('#workspaceMenu summary').click();

  // Mission, operating context, attention, and the resident inspector survive node changes and reloads.
  await page.locator('.nav[data-view="board"]').click();
  assert.match(await page.locator('#contextNode').textContent(), /Now · Board/i);
  assert.equal(await page.locator('.attention-bar').isVisible(), true);
  assert.equal(await page.locator('.inspector').isVisible(), true);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('hapaCatalogManagementContext.v1')).activeView), 'board');
  await page.reload({ waitUntil: 'networkidle' });
  await expectText(page.locator('#authState'), /signed in/i);
  assert.match(await page.locator('#contextNode').textContent(), /Now · Board/i);
  assert.equal(await page.locator('.nav[data-view="board"]').getAttribute('aria-current'), 'page');
  await page.locator('.nav[data-view="items"]').click();

  // Exercise automatic same-origin bootstrap, explicit sign-out, and recovery.
  await expectText(page.locator('#authState'), /signed in/i);
  await expectText(page.locator('#identityText'), /local_operator \/ same-origin session/i);
  const mutationRecoveryBootstrapBefore = authBootstrapRequests;
  await page.evaluate(() => fetch('/auth/session', { method: 'DELETE' }).then(response => response.json()));
  await page.locator('#setupMenu summary').click();
  await page.getByRole('button', { name: 'Dry-run sample catalog import' }).click();
  await expectText(page.locator('#inspectorBody'), /Sample import dry-run/i);
  assert.equal(authBootstrapRequests - mutationRecoveryBootstrapBefore, 1);
  await expectText(page.locator('#authState'), /signed in/i);
  await page.locator('#setupMenu summary').click();
  await page.locator('#accountMenu summary').click();
  await page.getByRole('button', { name: 'Sign out local session' }).click();
  await expectText(page.locator('#authState'), /signed out/i);
  await expectText(page.locator('#list'), /Signed out.*Reconnect/i);
  const explicitSignOutBootstrapBefore = authBootstrapRequests;
  await page.reload({ waitUntil: 'networkidle' });
  await expectText(page.locator('#authState'), /signed out/i);
  await page.locator('.connection-state').waitFor();
  assert.equal(authBootstrapRequests, explicitSignOutBootstrapBefore);
  await page.locator('#accountMenu summary').click();
  await page.getByRole('button', { name: 'Reconnect local session' }).click();
  await expectText(page.locator('#authState'), /signed in/i);
  await expectText(page.locator('#listMeta'), /0 of 0 rows/i);
  await page.locator('#accountMenu summary').click();

  // A dry-run must render its payload without committing the sample item.
  await page.locator('#setupMenu summary').click();
  await page.getByRole('button', { name: 'Dry-run sample catalog import' }).click();
  await expectText(page.locator('#inspectorBody'), /Sample import dry-run/i);
  await expectText(page.locator('#inspectorBody'), /"dry_run": true/i);
  assert.equal(await page.locator('[data-sku="UI-SAMPLE-1"]').count(), 0);

  // Commit through the rendered import button, browse the item, and run forecast.
  await page.getByRole('button', { name: 'Load sample catalog' }).click();
  await page.locator('[data-sku="UI-SAMPLE-1"]').waitFor();
  await page.locator('#setupMenu summary').click();
  await expectText(page.locator('#skuCount'), /^1$/i);
  await page.locator('[data-sku="UI-SAMPLE-1"]').click();
  await expectText(page.locator('#inspectorBody'), /UI Sample Item/i);
  const presentationBoundaryBefore = await page.evaluate(async () => ({
    audit: await fetch('/v1/audit-events?limit=1000').then(response => response.json()),
    roles: await fetch('/v1/roles').then(response => response.json())
  }));
  await page.getByRole('button', { name: 'Use Executive perspective' }).click();
  await expectText(page.locator('#inspectorBody'), /UI Sample Item/i);
  const presentationBoundaryAfter = await page.evaluate(async () => ({
    audit: await fetch('/v1/audit-events?limit=1000').then(response => response.json()),
    roles: await fetch('/v1/roles').then(response => response.json())
  }));
  assert.deepEqual(presentationBoundaryAfter, presentationBoundaryBefore);
  await page.getByRole('button', { name: 'Use Operator perspective' }).click();
  await page.getByRole('button', { name: 'Run forecast' }).click();
  await expectText(page.locator('#inspectorBody'), /Confidence/i);
  await expectText(page.locator('#forecastCount'), /^1$/i);

  // Verify agent, forecast, and governance surfaces are driven by rendered navigation.
  await page.locator('.nav[data-view="agents"]').click();
  await expectText(page.locator('#listTitle'), /^Agent Network$/i);
  await expectText(page.locator('#list'), /Build the first agent team/i);
  await expectText(page.locator('#inspectorBody'), /bottom-up/i);
  await page.getByRole('button', { name: 'Meet the Northstar demo team' }).click();
  await page.locator('.lovable-workspace').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('.agent-identity-card').length === 8);
  assert.equal(await page.locator('.agent-identity-card').count(), 8);
  assert.equal(await page.locator('.agent-identity-card[data-card-type="avatar"][data-state][data-priority][data-granularity="standard"]').count(), 8);
  await page.locator('.agent-register summary').click();
  assert.equal(await page.locator('.agent-register tbody tr').count(), 8);
  assert.match(await page.locator('.agent-register caption').textContent(), /state.*priority.*load.*authority.*confidence.*capital.*current action/i);
  await page.locator('.agent-register summary').click();
  const selectiveCluster = await page.locator('[data-agent-cluster]').evaluate(select => [...select.options].map(option => option.value).find(value => value && [...document.querySelectorAll('.agent-identity-card')].filter(card => card.dataset.agentClusters.split(' ').includes(value)).length < 8));
  assert.ok(selectiveCluster);
  await page.locator('[data-agent-cluster]').selectOption(selectiveCluster);
  assert.ok(await page.locator('.agent-identity-card:visible').count() > 0);
  assert.ok(await page.locator('.agent-identity-card:visible').count() < 8);
  await page.locator('[data-agent-cluster]').selectOption('');
  await expectText(page.locator('.lovable-hero'), /One business, understood from the bottom up.*0 implicit writes/is);
  await expectText(page.locator('.agent-card-grid'), /confidence.*remaining/is);
  await page.locator('[data-shell-id="shell-demo-cascadia"]').waitFor();
  await page.locator('[data-shell-id="shell-demo-cascadia"]').focus();
  await page.keyboard.press('Enter');
  await expectText(page.locator('#inspectorBody'), /Operating-room controls.*Fact.*Assumption.*Measured outcome/is);
  await page.locator('[data-room-control="compare"]').click();
  await expectText(page.locator('#inspectorBody'), /comparison.*shell-demo-beacon/is);
  await page.locator('[data-shell-id="shell-demo-cascadia"]').click();
  await expectText(page.locator('#inspectorBody'), /Provider-neutral action packs/i);
  await expectText(page.locator('#inspectorBody'), /Portable Shell packages.*package-cascadia-market-operator/is);
  await expectText(page.locator('#inspectorBody'), /A2A delegation and artifacts.*completed/is);
  await expectText(page.locator('#inspectorBody'), /Governed action receipts.*external writes.*Outcome scorecard and earned autonomy/is);
  await page.locator('[data-shell-id="shell-demo-summit"]').click();
  await page.locator('[data-room-control="approve"]:not([disabled])').click();
  await page.waitForFunction(async () => (await fetch('/v1/action-inbox?shell_id=shell-demo-summit').then(response => response.json())).items?.some(item => item.status === 'approved'));
  await page.locator('[data-shell-id="shell-demo-trail"]').click();
  await expectText(page.locator('#inspectorBody'), /Supplier sourcing.*supplier-boreal/is);
  await expectText(page.locator('#inspectorBody'), /Federated partner proof.*signed.*remaining/is);
  await page.locator('[data-shell-id="shell-demo-current"]').click();
  await expectText(page.locator('#inspectorBody'), /Agent economics and retirement.*uneconomic.*Retired to.*new work frozen/is);
  await page.locator('[data-shell-id="shell-demo-summit"]').click();
  await expectText(page.locator('#inspectorBody'), /Assignment received from.*lineage preserved/is);
  await page.locator('[data-workspace-tab="inbox"]').click();
  await expectText(page.locator('[data-workspace-panel="inbox"]'), /Review.*evaluation.*authority.*safe policies progress work.*review history remains explicit/is);
  for (const kind of ['required_review', 'optional_evaluation', 'exception', 'dissent', 'information']) {
    assert.equal(await page.locator(`[data-inbox-filter="${kind}"]`).count(), 1);
  }
  assert.ok(await page.locator('[data-authority-item]').count() >= 5);
  await page.locator('[data-inbox-filter="required_review"]').click();
  await page.locator('[data-authority-item]:visible').first().click();
  await expectText(page.locator('#inspectorBody'), /subject.*assignee.*deadline.*evidence.*authority.*consequence.*project_blocker.*false.*safe_automation.*review_record_preserved.*true/is);
  await page.locator('[data-workspace-tab="scope"]').click();
  await expectText(page.locator('[data-workspace-panel="scope"]'), /Identity \+ scope lattice.*Handoff/is);
  await expectText(page.locator('.sphere-studio'), /Assignment studio.*draft only.*0 external writes/is);
  assert.equal(await page.locator('.coverage-table tbody tr').count(), 8);
  assert.match(await page.locator('.coverage-table caption').textContent(), /coverage.*load.*overlap.*gaps.*escalation/i);
  const coverageFilter = await page.locator('[data-coverage-filter]').evaluate(() => ['active', 'monitoring', 'overlap'].find(value => [...document.querySelectorAll('[data-coverage-state]')].filter(row => row.dataset.coverageState.split(' ').includes(value)).length > 0 && [...document.querySelectorAll('[data-coverage-state]')].filter(row => row.dataset.coverageState.split(' ').includes(value)).length < 8));
  assert.ok(coverageFilter);
  await page.locator('[data-coverage-filter]').selectOption(coverageFilter);
  assert.ok(await page.locator('.coverage-table tbody tr:visible').count() > 0);
  assert.ok(await page.locator('.coverage-table tbody tr:visible').count() < 8);
  await page.locator('[data-coverage-filter]').selectOption('');
  const assignmentAuditBefore = await page.evaluate(() => fetch('/v1/audit-events?limit=1000').then(response => response.json()));
  await page.locator('[data-sphere-actor-type]').selectOption('human');
  await page.locator('[data-sphere-assignee]').selectOption('local_operator');
  await page.locator('[data-sphere-dimension]').selectOption('brand');
  await page.locator('[data-sphere-selector]').fill('The Hapa Protocol');
  await page.locator('[data-sphere-role]').selectOption('review');
  await page.locator('[data-preview-sphere-diff]').click();
  await expectText(page.locator('#inspectorBody'), /draft_only.*before.*after.*provenance.*operator_draft.*reversible_action_contract.*external_writes.*0.*authority_changes.*0.*discard this draft/is);
  const assignmentAuditAfter = await page.evaluate(() => fetch('/v1/audit-events?limit=1000').then(response => response.json()));
  assert.deepEqual(assignmentAuditAfter, assignmentAuditBefore);
  await page.locator('[data-workspace-tab="flow"]').click();
  await expectText(page.locator('[data-workspace-panel="flow"]'), /Signal-to-outcome constellation.*owner.*state.*deadline.*exception.*evidence/is);
  assert.equal(await page.locator('[data-flow-stage]').count(), 9);
  assert.equal(await page.locator('[data-flow-stage][aria-current="step"]').count(), 1);
  const actionFlowNode = page.locator('[data-flow-stage="action"]');
  await actionFlowNode.focus();
  await page.keyboard.press('Enter');
  await expectText(page.locator('#inspectorBody'), /action flow stage.*state_label.*owner.*deadline.*exception.*prior_transitions.*allocation.*next_transitions.*receipt.*evidence_count.*provenance/is);
  assert.equal(await actionFlowNode.getAttribute('aria-current'), 'step');
  await page.locator('[data-flow-density="summary"]').click();
  assert.equal(await page.locator('.flow-constellation').getAttribute('data-flow-view'), 'summary');
  assert.equal(await actionFlowNode.getAttribute('aria-current'), 'step');
  await page.locator('.flow-list-twin summary').click();
  assert.equal(await page.locator('.flow-list-twin tbody tr').count(), 9);
  assert.match(await page.locator('.flow-list-twin caption').textContent(), /every management flow node and transition/i);
  for (const selector of ['.forecast-graph', '.scope-map', '.flow-constellation', '.performance-panorama', '.capital-flow', '.scenario-results']) {
    const visualization = page.locator(selector);
    if (await visualization.count()) {
      assert.ok(await visualization.getAttribute('aria-label'));
      assert.equal(await visualization.getAttribute('data-text-alternative'), 'visible readout plus adjacent table or list');
      for (const attribute of ['data-units', 'data-grain', 'data-source', 'data-freshness', 'data-selected-context']) assert.ok(await visualization.getAttribute(attribute));
    }
  }
  await page.locator('[data-workspace-tab="timeline"]').click();
  await expectText(page.locator('[data-workspace-panel="timeline"]'), /State.*provenance.*receipts.*canonical verbs.*explicit truth.*append-only lineage/is);
  assert.ok(await page.locator('[data-timeline-event]').count() > 10);
  assert.ok(await page.locator('[data-truth-class]').count() > 0);
  const timelineObject = await page.locator('[data-timeline-object] option').nth(1).getAttribute('value');
  await page.locator('[data-timeline-object]').selectOption(timelineObject);
  assert.ok(await page.locator('[data-timeline-object-ref]:visible').count() > 0);
  assert.ok(await page.locator('[data-timeline-object-ref]:visible').count() < await page.locator('[data-timeline-object-ref]').count());
  await page.locator('#inspectorBody').evaluate(node => { node.scrollTop = 500; });
  await page.locator('[data-timeline-object-ref]:visible [data-timeline-event]').first().click();
  await expectText(page.locator('#inspectorBody'), /canonical_state_verb.*state_label.*truth_class.*occurred_at.*object_ref.*receipt_ref.*provenance.*detail/is);
  assert.equal(await page.locator('#inspectorBody').evaluate(node => node.scrollTop), 0);
  await page.locator('[data-workspace-tab="panorama"]').click();
  await expectText(page.locator('[data-workspace-panel="panorama"]'), /Unified performance command panorama.*Outcome pulse.*domain.*sphere.*agent.*action.*evidence.*never merge silently/is);
  assert.equal(await page.locator('.performance-card').count(), 6);
  for (const kind of ['fixture', 'scenario', 'production', 'missing']) assert.equal(await page.locator(`.panorama-legend [data-value-kind="${kind}"]`).count(), 1);
  await expectText(page.locator('.performance-panorama'), /Target.*Forecast.*Variance.*Freshness/is);
  for (let index = 0; index < 6; index += 1) {
    await page.locator(`[data-panorama-metric="${index}"]`).click();
    await expectText(page.locator('#inspectorBody'), /metric_id.*domain.*grain.*target.*actual.*value_kind.*forecast.*scenario.*variance.*freshness.*attention.*cohort.*object_ref.*owner.*proposed_action.*evidence_refs.*truth_boundary/is);
  }
  await expectText(page.locator('#inspectorBody'), /Production forecast accuracy.*Unavailable.*missing.*Fixture, scenario, and production evidence remain separate value kinds/is);
  await page.locator('[data-workspace-tab="scorecards"]').click();
  await expectText(page.locator('[data-workspace-panel="scorecards"]'), /Agent.*team.*operations scorecards.*Six dimensions stay separate.*no composite ranking.*Human\/AI comparison contract.*Comparable now.*Not comparable/is);
  assert.equal(await page.locator('.management-scorecard').count(), 9);
  await expectText(page.locator('.management-scorecards'), /Outcome.*Quality.*Cost.*Reliability.*Load.*Governance/is);
  await page.locator('[data-scorecard-type="human"]').click();
  assert.equal(await page.locator('.management-scorecard:visible').count(), 1);
  await page.locator('.management-scorecard:visible').click();
  await expectText(page.locator('#inspectorBody'), /Local operator explainable scorecard.*actor_type.*human.*period.*truth_class.*dimensions.*comparable.*comparison_basis.*non_comparison_reason.*evidence_refs.*composite_rank.*null.*remain separate/is);
  await page.locator('[data-scorecard-type="agent"]').click();
  assert.equal(await page.locator('.management-scorecard:visible').count(), 8);
  await page.locator('.management-scorecard:visible').first().click();
  await expectText(page.locator('#inspectorBody'), /explainable scorecard.*actor_type.*agent.*evidence_refs.*source.*composite_rank.*null/is);
  await page.locator('[data-workspace-tab="council"]').click();
  await expectText(page.locator('[data-workspace-panel="council"]'), /Council decision.*spend allocation room.*conflicts.*dissent preserved.*Capital.*Receipts.*Outcomes.*expected.*realized.*learned.*alternative.*lineage retained.*Dissent and alternatives/is);
  await page.locator('[data-room-jump="spend"]').click();
  await expectText(page.locator('[data-workspace-panel="spend"]'), /allocated.*reserved.*committed.*actual.*released.*remaining/is);
  await page.locator('[data-workspace-tab="council"]').click();
  await page.locator('[data-room-jump="story"]').click();
  await expectText(page.locator('[data-workspace-panel="story"]'), /expected.*realized.*learned/is);
  await page.locator('[data-workspace-tab="council"]').click();
  await page.locator('[data-council-branch]').click();
  await expectText(page.locator('#inspectorBody'), /scenario_id.*summary_delta/is);
  await page.locator('[data-workspace-tab="spend"]').click();
  await expectText(page.locator('[data-workspace-panel="spend"]'), /allocated.*reserved.*committed.*actual.*released.*remaining/is);
  await page.locator('[data-workspace-tab="scenario"]').click();
  await expectText(page.locator('[data-workspace-panel="scenario"]'), /Multi-lever sandbox.*demand.*media/is);
  await page.locator('[data-scenario-branch]').click();
  await expectText(page.locator('#inspectorBody'), /comparison.*delta.*external_writes/is);
  await page.locator('[data-workspace-tab="story"]').click();
  await expectText(page.locator('[data-workspace-panel="story"]'), /expected.*realized.*SYNTHETIC DEMO/is);
  await page.locator('[data-story-id]').first().click();
  await expectText(page.locator('#inspectorBody'), /synthetic_demo.*timeline.*learning/is);
  await page.locator('[data-workspace-tab="room"]').click();
  await page.locator('[data-onboarding-mode="demo"]').click();
  await expectText(page.locator('#inspectorBody'), /Guided setup.*External credentials required: no/is);
  await page.locator('[data-commit-onboarding]').click();
  await expectText(page.locator('#inspectorBody'), /daily brief|child_summary|proposed_actions/i);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const animationName = await page.locator('[data-shell-id="shell-demo-cascadia"] .agent-orbit').evaluate(node => getComputedStyle(node).animationName);
  assert.equal(animationName, 'none');
  await page.waitForTimeout(20);
  assert.equal(await page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().iterations === Infinity).length), 0);
  const contrast = await page.evaluate(() => {
    const rgb = value => (value.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const luminance = color => {
      const values = rgb(color).map(value => value / 255).map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
    };
    const ratio = (a, b) => { const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (high + 0.05) / (low + 0.05); };
    const body = getComputedStyle(document.body);
    const heroText = getComputedStyle(document.querySelector('.lovable-hero p'));
    return { primary: ratio(body.color, body.backgroundColor), muted: ratio(heroText.color, body.backgroundColor) };
  });
  assert.ok(contrast.primary >= 7);
  assert.ok(contrast.muted >= 4.5);
  await page.setViewportSize({ width: 760, height: 900 });
  assert.equal(await page.locator('.lovable-workspace').isVisible(), true);
  const mobileOrder = await page.evaluate(() => ({ content: document.querySelector('.content').getBoundingClientRect().top, sidebar: document.querySelector('.sidebar').getBoundingClientRect().top }));
  assert.ok(mobileOrder.content < mobileOrder.sidebar);
  await page.locator('.agent-identity-card').first().click();
  await page.waitForTimeout(250);
  assert.ok((await page.locator('.inspector').boundingBox()).y < 900);
  await page.evaluate(() => { document.body.style.zoom = '200%'; });
  assert.equal(await page.locator('#openCommandPalette').isVisible(), true);
  assert.equal(await page.locator('.nav[aria-current="page"]').isVisible(), true);
  assert.equal(await page.locator('#inspectorBody').isVisible(), true);
  await page.evaluate(() => { document.body.style.zoom = ''; });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('#setupMenu summary').click();
  await page.getByRole('button', { name: 'Import 100 SKU demo catalog' }).click();
  await page.locator('#setupMenu summary').click();
  await expectText(page.locator('#skuCount'), /10\d/i);
  await page.locator('.nav[data-view="inventory"]').click();
  await page.locator('.cockpit-metrics').waitFor();
  await expectText(page.locator('#listTitle'), /SKU.*Sales.*Inventory.*Logistics/i);
  await expectText(page.locator('.cockpit-context'), /As of.*Units.*USD.*Source.*Scenario.*Truth.*fixture actual.*scenario forecast/is);
  await expectText(page.locator('.cockpit-metrics'), /Actual sales.*Projected demand.*Available.*on hand.*Supply risk.*Logistics/is);
  assert.match(await page.locator('.cockpit-table caption').textContent(), /same time, unit, source, and scenario context/i);
  assert.equal(await page.locator('.cockpit-table thead th').count(), 9);
  await page.locator('[data-cockpit-filter="reorder"]').click();
  assert.ok(await page.locator('[data-cockpit-sku]').count() > 0);
  await page.locator('[data-cockpit-sku]').first().click();
  await expectText(page.locator('#inspectorBody'), /operating dossier.*context.*as_of.*units.*USD.*scenario.*source_lineage.*item.*sales_and_forecast.*inventory_positions.*logistics_exceptions.*on_demand_actions/is);
  await page.locator('.nav[data-view="forecasts"]').click();
  await page.locator('.forecast-dashboard').waitFor();
  await expectText(page.locator('#listMeta'), /rows \/ 1 runs/i);
  assert.ok(await page.locator('.forecast-table tbody tr:not(.yoy-row)').count() <= 40);
  await expectText(page.locator('.result-window'), /Bounded result window.*of/i);
  assert.ok(await page.locator('#list button, #list input, #list select').count() < 700);
  await page.locator('.nav[data-view="governance"]').click();
  await expectText(page.locator('#listTitle'), /^Governance$/i);
  await expectText(page.locator('#listMeta'), /roles \/ .* identities/i);

  // Hapa Cards are specialized products: preserve Card identity, media truth,
  // placement context, and command navigation anywhere their names appear.
  const hapaCardPayload = await page.evaluate(async () => {
    const [cardResponse, placementResponse] = await Promise.all([
      fetch('/v1/hapa-cards?limit=200'),
      fetch('/v1/hapa-card-placements?limit=300')
    ]);
    if (!cardResponse.ok || !placementResponse.ok) throw new Error('Hapa Card identity fixtures were unavailable.');
    const [cards, placements] = await Promise.all([cardResponse.json(), placementResponse.json()]);
    return { cards: cards.cards || [], placements: placements.placements || [] };
  });
  assert.ok(hapaCardPayload.cards.length >= 3);
  assert.ok(hapaCardPayload.placements.length > 0);
  for (const card of hapaCardPayload.cards) {
    assert.equal(card.product_identity?.contract_id, 'hapa.specialized-card-product-identity.v1');
    assert.equal(card.product_identity?.identity_class, 'specialized_hapa_card_product');
    assert.equal(card.product_identity?.governance_identity?.local_id, `governance-card/${card.id}`);
    assert.equal(card.product_identity?.governance_identity?.distinct_from_commerce_product, true);
    assert.equal(card.product_identity?.commerce?.link_state, 'unlinked');
    assert.equal(card.product_identity?.commerce?.projection_state, 'not_projected');
    assert.equal(card.product_identity?.commerce?.product_id, null);
    assert.equal(card.product_identity?.commerce?.sku, null);
  }

  await page.locator('.nav[data-view="cards"]').click();
  await page.locator('#searchInput').fill('');
  await expectText(page.locator('#listTitle'), /^Hapa Cards$/i);
  await page.waitForFunction(expected => document.querySelectorAll('.card-rack .hapa-card-row').length === expected, hapaCardPayload.cards.length);
  const cardTruthById = Object.fromEntries(hapaCardPayload.cards.map(card => [card.id, {
    name: card.name,
    kind: card.card_kind,
    governanceId: card.product_identity?.governance_identity?.local_id,
    hasMedia: Boolean(card.product_identity?.primary_media)
  }]));
  const rackIdentityTruth = await page.evaluate(expectedById => [...document.querySelectorAll('.card-rack .hapa-card-row')].map(row => {
    const wrappers = [...row.querySelectorAll('.hapa-card-product-identity')];
    const thumbs = [...row.querySelectorAll('.product-identity-thumb[data-product-kind="specialized_hapa_card"]')];
    const thumb = thumbs[0];
    const marks = [...row.querySelectorAll('.hapa-card-thumb-mark[data-card-mark]')];
    const images = [...row.querySelectorAll('.hapa-card-product-identity img')];
    return {
      cardId: row.dataset.cardId,
      expected: expectedById[row.dataset.cardId] || null,
      wrapperCount: wrappers.length,
      thumbCount: thumbs.length,
      wrapperCardId: wrappers[0]?.dataset.hapaCardId || '',
      wrapperKind: wrappers[0]?.dataset.cardKind || '',
      wrapperIdentityClass: wrappers[0]?.dataset.productIdentityClass || '',
      hasSyntheticProductId: wrappers[0]?.hasAttribute('data-card-product-id') || false,
      identityKey: thumb?.dataset.identityKey || '',
      state: thumb?.dataset.state || '',
      title: thumb?.getAttribute('title') || '',
      markerStyle: thumb?.getAttribute('style') || '',
      ariaHidden: thumb?.getAttribute('aria-hidden') || '',
      markCount: marks.length,
      markKind: marks[0]?.dataset.cardMark || '',
      markMonogram: marks[0]?.querySelector('b')?.textContent?.trim() || '',
      markGlyphFocusable: marks[0]?.querySelector('svg')?.getAttribute('focusable') || '',
      visibleName: row.querySelector('.product-identity-copy strong')?.textContent?.trim() || '',
      imageSemantics: images.every(image => image.alt === '' && image.draggable === false)
    };
  }), cardTruthById);
  assert.equal(rackIdentityTruth.length, hapaCardPayload.cards.length);
  assert.equal(new Set(rackIdentityTruth.map(item => item.identityKey)).size, rackIdentityTruth.length);
  assert.equal(new Set(rackIdentityTruth.map(item => item.markerStyle)).size, rackIdentityTruth.length);
  for (const identity of rackIdentityTruth) {
    assert.ok(identity.expected, `Unexpected Hapa Card rack identity ${identity.cardId}`);
    assert.equal(identity.wrapperCount, 1);
    assert.equal(identity.thumbCount, 1);
    assert.equal(identity.wrapperCardId, identity.cardId);
    assert.equal(identity.wrapperKind, identity.expected.kind);
    assert.equal(identity.wrapperIdentityClass, 'specialized_hapa_card_product');
    assert.equal(identity.hasSyntheticProductId, false);
    assert.equal(identity.identityKey, identity.expected.governanceId);
    assert.equal(identity.state, identity.expected.hasMedia ? 'ready' : 'unavailable');
    assert.equal(identity.visibleName, identity.expected.name);
    assert.equal(identity.ariaHidden, 'true');
    assert.equal(identity.markCount, 1);
    assert.equal(identity.markKind, identity.expected.kind);
    assert.ok(identity.markMonogram);
    assert.equal(identity.markGlyphFocusable, 'false');
    assert.match(identity.markerStyle, /--identity-hue:.*--identity-hue-2:.*--identity-angle:/i);
    assert.equal(identity.imageSemantics, true);
    if (!identity.expected.hasMedia) assert.match(identity.title, /source art unavailable.*not source art/i);
  }

  const selectedHapaCard = hapaCardPayload.cards.find(card => card.id === 'card-protocol-source-truth') || hapaCardPayload.cards[0];
  await page.locator('.hapa-card-row').evaluateAll((rows, cardId) => rows.find(row => row.dataset.cardId === cardId)?.focus(), selectedHapaCard.id);
  await page.keyboard.press('Enter');
  await page.waitForFunction(({ id, name }) => {
    const selected = [...document.querySelectorAll('.hapa-card-row')].find(row => row.dataset.cardId === id);
    const inspector = document.querySelector('#inspectorBody');
    return selected?.classList.contains('selected')
      && inspector?.querySelector('.hapa-card-identity-hero .hapa-card-product-identity')?.dataset.hapaCardId === id
      && (inspector.textContent || '').includes(name)
      && /Specialized Hapa Card/i.test(inspector.textContent || '');
  }, { id: selectedHapaCard.id, name: selectedHapaCard.name });
  const inspectorIdentity = page.locator('#inspectorBody .hapa-card-identity-hero .hapa-card-product-identity');
  assert.equal(await inspectorIdentity.getAttribute('data-hapa-card-id'), selectedHapaCard.id);
  assert.equal(await inspectorIdentity.getAttribute('data-product-identity-class'), 'specialized_hapa_card_product');
  assert.equal(await inspectorIdentity.locator('.product-identity-thumb').getAttribute('data-identity-key'), selectedHapaCard.product_identity.governance_identity.local_id);

  const placementIdentityTruth = await page.locator('.placement-pill .hapa-card-product-identity').evaluateAll(wrappers => wrappers.map(wrapper => ({
    cardId: wrapper.dataset.hapaCardId || '',
    name: wrapper.querySelector('.product-identity-copy strong')?.textContent?.trim() || '',
    thumbs: wrapper.querySelectorAll('.product-identity-thumb[data-product-kind="specialized_hapa_card"]').length
  })));
  assert.ok(placementIdentityTruth.length > 0);
  const placementCardIds = new Set(hapaCardPayload.placements.map(placement => placement.card_id));
  for (const placement of placementIdentityTruth) {
    assert.equal(placementCardIds.has(placement.cardId), true);
    assert.equal(placement.name, cardTruthById[placement.cardId]?.name);
    assert.equal(placement.thumbs, 1);
  }

  const keyboardPlacement = await page.locator('[data-drop-zone]').evaluateAll((zones, { cardId, placements }) => {
    const zone = zones.find(candidate => !placements.some(placement => placement.card_id === cardId
      && placement.placement_type === candidate.dataset.placementType
      && placement.target_type === candidate.dataset.targetType
      && placement.target_id === candidate.dataset.targetId));
    const button = zone?.querySelector('[data-place-selected]');
    if (!zone || !button) return null;
    button.focus();
    return {
      placementType: zone.dataset.placementType,
      targetType: zone.dataset.targetType,
      targetId: zone.dataset.targetId
    };
  }, { cardId: selectedHapaCard.id, placements: hapaCardPayload.placements });
  assert.ok(keyboardPlacement);
  await page.keyboard.press('Enter');
  await page.waitForFunction(({ cardId, zone }) => [...document.querySelectorAll('[data-drop-zone]')].some(candidate => (
    candidate.dataset.placementType === zone.placementType
      && candidate.dataset.targetType === zone.targetType
      && candidate.dataset.targetId === zone.targetId
      && [...candidate.querySelectorAll('.placement-pill .hapa-card-product-identity')].some(identity => identity.dataset.hapaCardId === cardId)
  )), { cardId: selectedHapaCard.id, zone: keyboardPlacement });
  await page.waitForFunction(({ cardId, targetId }) => {
    const inspector = document.querySelector('#inspectorBody');
    return inspector?.querySelector('.hapa-card-identity-hero .hapa-card-product-identity')?.dataset.hapaCardId === cardId
      && (inspector.textContent || '').includes(targetId);
  }, { cardId: selectedHapaCard.id, targetId: keyboardPlacement.targetId });

  const routedProcess = hapaCardPayload.placements.find(placement => placement.target_type === 'process')?.target_id;
  assert.ok(routedProcess);
  const processButton = page.locator('[data-run-process]').filter({ hasText: 'Run' }).evaluateAll((buttons, processKey) => {
    const button = buttons.find(item => item.dataset.runProcess === processKey);
    button?.click();
    return Boolean(button);
  }, routedProcess);
  assert.equal(await processButton, true);
  await page.waitForFunction(() => document.querySelectorAll('#inspectorBody .card-identity-kv .hapa-card-product-identity').length > 0);
  const routedIdentityTruth = await page.locator('#inspectorBody .card-identity-kv .hapa-card-product-identity').evaluateAll(wrappers => wrappers.map(wrapper => ({
    cardId: wrapper.dataset.hapaCardId || '',
    name: wrapper.querySelector('.product-identity-copy strong')?.textContent?.trim() || ''
  })));
  assert.ok(routedIdentityTruth.length > 0);
  for (const routed of routedIdentityTruth) assert.equal(routed.name, cardTruthById[routed.cardId]?.name);

  await page.keyboard.press('Meta+K');
  await page.locator('#commandPalette[open]').waitFor();
  await page.locator('#commandInput').fill(selectedHapaCard.id);
  const hapaCardCommand = page.locator('.command-result[data-command-kind="card"]').first();
  await hapaCardCommand.waitFor();
  assert.equal(await hapaCardCommand.getAttribute('data-command-value'), selectedHapaCard.id);
  assert.equal(await hapaCardCommand.locator('.hapa-card-product-identity').getAttribute('data-hapa-card-id'), selectedHapaCard.id);
  assert.equal(await hapaCardCommand.locator('.product-identity-thumb').getAttribute('data-product-kind'), 'specialized_hapa_card');
  await hapaCardCommand.click();
  await page.waitForFunction(id => document.querySelector('.nav[data-view="cards"]')?.getAttribute('aria-current') === 'page'
    && [...document.querySelectorAll('.hapa-card-row')].some(row => row.dataset.cardId === id && row.classList.contains('selected'))
    && document.querySelector('.hapa-card-identity-hero .hapa-card-product-identity')?.dataset.hapaCardId === id, selectedHapaCard.id);
  assert.match(page.url(), /view=cards/i);

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true);
  assert.equal(await page.locator('.card-rack').evaluate(node => node.scrollWidth <= node.clientWidth + 1), true);
  await page.locator('.hapa-card-row').nth(1).click();
  await page.waitForTimeout(250);
  assert.ok((await page.locator('.inspector').boundingBox()).y < 844);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true);
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.locator('.nav[data-view="ops"]').click();
  await expectText(page.locator('#list'), /Synthetic roadmap frozen/i);
  await expectText(page.locator('#inspectorBody'), /Real items/i);
  await expectText(page.locator('#inspectorBody'), /Truth labels/i);
  assert.equal(await page.locator('[data-ops-action^="next-"]').count(), 0);
  assert.equal(handle.core.importHapaCardCatalog({ actor: 'browser-e2e-storefront' }).ok, true);
  await page.locator('.nav[data-view="storefront"]').click();
  await page.locator('.sf-hero').waitFor();
  await expectText(page.locator('.sf-hero'), /Cards awaken/i);
  assert.ok(await page.locator('.sf-product-card').count() >= 12);
  await expectText(page.locator('.sf-truthbar'), /Source-backed Cards.*Fixture-reference prices.*zero external charges/is);
  await page.locator('[data-sf-action="motion"]').first().click();
  await page.locator('.sf-motion-wall').waitFor();
  await expectText(page.locator('.sf-motion-page'), /Watch the Cards breathe.*story beat/is);
  await page.locator('[data-sf-action="atlas"]').first().click();
  await page.locator('.sf-atlas').waitFor();
  await expectText(page.locator('.sf-atlas'), /Follow one truthful beam.*Parent, forge.*Graph.*Tree.*Table.*JSON.*Explain/is);
  await page.locator('[data-sf-action="home"]').first().click();
  await page.locator('.sf-product-card .sf-card-open').first().click();
  await page.locator('.sf-pdp-grid').waitFor();
  await expectText(page.locator('.sf-pdp-copy'), /Choose your license.*Stock Lens/is);
  await page.locator('[data-sf-action="theater"]').first().click();
  await page.locator('.sf-theater').waitFor();
  await page.locator('[data-sf-action="close-theater"]').click();
  await page.locator('.sf-pdp-copy [data-sf-add]').click();
  await expectText(page.locator('#sfStatus'), /added to cart.*revalidated/i);
  await page.locator('[data-sf-action="cart"]').first().click();
  await page.locator('.sf-cart-layout').waitFor();
  await expectText(page.locator('.sf-totals'), /Subtotal.*Fixture tax.*Total.*External financial writes.*0/is);
  await page.locator('[data-sf-action="checkout"]').click();
  await page.locator('[data-sf-form="checkout"]').waitFor();
  await page.locator('[name="display_name"]').fill('Browser Collector');
  await page.locator('[name="email"]').fill('browser@example.test');
  await page.locator('[name="accepted_test_terms"]').check();
  await page.locator('[data-sf-form="checkout"] button[type="submit"], [data-sf-form="checkout"] button:not([type])').last().click();
  await expectText(page.locator('.sf-checkout'), /STEP 2 OF 2.*Confirm your Card licenses.*No external charge/is);
  await page.locator('#sfPaymentScenario').selectOption('declined');
  await page.locator('[data-sf-action="place-order"]').click();
  await expectText(page.locator('#sfStatus'), /declined.*No charge occurred/i);
  assert.equal(await page.locator('#sfStatus').getAttribute('data-state'), 'error');
  await page.locator('#sfPaymentScenario').selectOption('success');
  await page.locator('[data-sf-action="place-order"]').click();
  await page.locator('.sf-success').waitFor();
  await expectText(page.locator('.sf-success'), /Cards joined the constellation.*No external charge.*Entitlement library/is);
  await expectText(page.locator('.sf-receipt'), /Deterministic test.*0 external writes.*The Hapa Protocol/is);
  await page.locator('[data-sf-action="home"]').last().click();
  await page.locator('.sf-product-grid').first().waitFor();
  await page.locator('.sf-product-card [data-sf-compare]').nth(0).click();
  await page.locator('.sf-product-card [data-sf-compare]').nth(1).click();
  await page.locator('[data-sf-action="compare"]').first().click();
  await page.locator('.sf-compare-table').waitFor();
  await expectText(page.locator('.sf-compare-table'), /Decision field.*Source.*Schema kind.*Semantic type.*Media library.*Parties.*Offer.*Rights/is);
  await page.locator('[data-sf-action="home"]').last().click();
  await page.locator('.sf-product-card [data-sf-wishlist]').first().click();
  await page.locator('[data-sf-action="wishlist"]').click();
  await expectText(page.locator('.sf-page'), /PRIVATE.*LOCAL.*Saved Hapa Cards/is);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-sf-action="home"]').last().click();
  assert.equal(await page.locator('.sf-header').isVisible(), true);
  assert.equal(await page.locator('.sf-product-card').first().isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('.sf-product-card .sf-card-open').first().click();
  await page.locator('.sf-pdp-grid').waitFor();
  assert.match(page.url(), /view=storefront/);
  assert.match(page.url(), /product=hapa-card(?:%3A|:)/i);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.sf-pdp-grid').waitFor();
  const storefrontA11y = await page.evaluate(() => ({
    unnamedButtons: [...document.querySelectorAll('#storefrontRoot button')].filter(button => !(button.getAttribute('aria-label') || button.textContent.trim())).length,
    missingAlt: [...document.querySelectorAll('#storefrontRoot img')].filter(image => !image.hasAttribute('alt')).length,
    nestedButtons: document.querySelectorAll('#storefrontRoot button button').length,
    productTitleVisible: Boolean(document.querySelector('.sf-product-title')?.getBoundingClientRect().height)
  }));
  assert.deepEqual(storefrontA11y, { unnamedButtons: 0, missingAlt: 0, nestedButtons: 0, productTitleVisible: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reducedStorefront = await page.evaluate(() => [...document.querySelectorAll('#storefrontRoot *')].every(element => {
    const style = getComputedStyle(element);
    return style.animationName === 'none' || style.animationDuration === '0s' || parseFloat(style.animationDuration) <= 0.001;
  }));
  assert.equal(reducedStorefront, true);
  await page.evaluate(() => { document.body.style.zoom = '200%'; });
  assert.equal(await page.locator('.sf-header').isVisible(), true);
  assert.equal(await page.locator('.sf-product-title').isVisible(), true);
  await page.evaluate(() => { document.body.style.zoom = ''; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-sf-action="exit"]').click();
  await page.locator('.nav[data-view="board"]').click();
  await expectText(page.locator('#listTitle'), /Kanban|Board/i);
  await expectText(page.locator('#list'), /HCAT-E2E.*Verify rendered catalog workflows/is);
  await page.evaluate(() => { setTimeout(() => Promise.reject(new Error('Synthetic recovery proof')), 0); });
  await page.locator('.danger-state').waitFor();
  await expectText(page.locator('.danger-state'), /Persistent danger.*Synthetic recovery proof.*does not imply a successful write.*Acknowledge danger/is);
  await page.locator('[data-retry-view]').click();
  assert.match(await page.locator('#attentionTitle').textContent(), /Persistent application danger/i);
  await page.locator('[data-ack-danger]').click();
  await page.waitForFunction(() => !document.querySelector('.danger-state'));

  const tracePath = join(temp, 'browser-e2e-trace.zip');
  await context.tracing.stop({ path: tracePath });
  console.log(JSON.stringify({
    ok: true,
    runner: 'playwright-core',
    browser: browserExecutable,
    url: handle.url,
    rendered_workflows: ['persistent-mission-control', 'grouped-node-launcher', 'universal-command-search', 'four-perspective-url-state', 'truth-freshness-semantics', 'context-reload', 'resident-attention-inspector', 'secondary-setup-account', 'auth-error-recovery', 'agent-onboarding-first-brief', 'agent-identity-keyboard', 'agent-operating-room-controls', 'governed-action-approval', 'reference-receipt-outcome-learning', 'scope-map-handoff', 'council-scenario-diff', 'budget-spend-cockpit', 'multi-lever-sandbox', 'business-outcome-story', 'wcag-contrast', 'reduced-motion', 'responsive-layout', 'large-data-100-sku', 'agent-network', 'reference-adapters', 'supplier-sourcing', 'portable-marketplace', 'a2a-delegation', 'federated-enterprise', 'agent-economics-retirement', 'import-dry-run', 'item-browse', 'import-commit', 'forecast-run', 'forecast-dashboard', 'governance', 'specialized-hapa-card-identities', 'hapa-card-placement-routing', 'hapa-card-keyboard-placement', 'hapa-card-command-navigation', 'hapa-card-mobile', 'truth-weighted-ops-freeze', 'storefront-discovery', 'storefront-pdp-offer', 'storefront-cart-revalidation', 'storefront-test-checkout', 'storefront-order-entitlement', 'storefront-compare', 'storefront-wishlist', 'storefront-mobile', 'kanban-evidence'],
    trace: tracePath
  }, null, 2));
} catch (error) {
  mkdirSync(failureDir, { recursive: true });
  const safeMessage = redact(error?.stack || error?.message || String(error));
  if (page) {
    await page.screenshot({ path: join(failureDir, 'page.png'), fullPage: true }).catch(() => {});
    const html = await page.content().catch(() => '');
    writeFileSync(join(failureDir, 'page.html'), redact(html));
  }
  writeFileSync(join(failureDir, 'browser-log.json'), JSON.stringify(browserLog, null, 2));
  writeFileSync(join(failureDir, 'error.txt'), safeMessage);
  await context?.tracing.stop({ path: join(failureDir, 'trace.zip') }).catch(() => {});
  console.error(JSON.stringify({ ok: false, error_code: 'browser_e2e_failed', message: safeMessage.split('\n')[0], artifacts: failureDir }, null, 2));
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  handle.server.closeAllConnections?.();
  handle.server.close();
  handle.core.close();
}

async function expectText(locator, pattern) {
  await locator.waitFor();
  await locator.page().waitForFunction(
    ({ selector, source, flags }) => new RegExp(source, flags).test(document.querySelector(selector)?.textContent || ''),
    { selector: await stableSelector(locator), source: pattern.source, flags: pattern.flags }
  );
}

async function stableSelector(locator) {
  const id = await locator.getAttribute('id');
  if (id) return `#${id}`;
  const workspacePanel = await locator.getAttribute('data-workspace-panel');
  if (workspacePanel) return `[data-workspace-panel="${workspacePanel}"]`;
  const className = await locator.getAttribute('class');
  if (className) return `.${className.trim().split(/\s+/).join('.')}`;
  throw new Error('E2E assertion locator needs an id or class.');
}

function redact(value) {
  return String(value || '').split(token).join('[REDACTED]');
}
