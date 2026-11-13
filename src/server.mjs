import { createReadStream, existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createCore } from './catalog-core.mjs';
import { analyticsContextEnvelope } from './domains/analytics/context.mjs';
import { ANALYTICS_NAVIGATION_MANIFEST } from './domains/analytics-navigation.mjs';
import { governedMetricLifecyclePreview, governedMetricRegistryEnvelope } from './domains/metric-registry/api.mjs';
import { AnalyticsApiError } from './domains/analytics/api-surface.mjs';
import { GroundedQuestionError } from './domains/analytics/natural-language-query.mjs';
import { CatalogOverwindSubscriber } from './overwind-card-subscriber.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json'
};

const HAPA_PRODUCTIVITY_DASHBOARD_PATH = process.env.HAPA_PRODUCTIVITY_DASHBOARD_PATH
  || '/Users/calderwong/Documents/Codex/2026-07-10/i-want-you-to-consolidate-metrics-2/outputs/hapa-kanban-productivity-dashboard/public/data/dashboard-data.json';

export async function startServer(options = {}) {
  const core = createCore(options);
  core.overwindCards = new CatalogOverwindSubscriber(core.store, options.overwind || {});
  let subscriberSyncTimer = null;
  const closeCore = core.close.bind(core);
  core.close = () => { if (subscriberSyncTimer) clearTimeout(subscriberSyncTimer); subscriberSyncTimer = null; closeCore(); };
  const config = core.config;
  const sessions = createSessionManager(config);
  const server = createServer(async (req, res) => {
    try {
      await route(req, res, core, sessions);
    } catch (error) {
      if(error instanceof AnalyticsApiError){sendJson(res,error.status,{ok:false,error:error.toJSON()});return;}
      if(error instanceof GroundedQuestionError){sendJson(res,400,{ok:false,error:error.toJSON()});return;}
      sendJson(res, 500, {
        ok: false,
        error_code: 'internal_error',
        message: error.message,
        stage: 'server.route',
        correlation_id: req.headers['x-correlation-id'] || null
      });
    }
  });
  await new Promise(resolve => server.listen(config.port, config.host, resolve));
  if (process.env.HAPA_CATALOG_OVERWIND_SUBSCRIBER_SYNC !== '0' && !process.env.NODE_TEST_CONTEXT) {
    const intervalMs = Math.max(1000, Number(process.env.HAPA_CATALOG_OVERWIND_SUBSCRIBER_INTERVAL_MS || 5000));
    const scheduleSubscriberSync = delay => {
      subscriberSyncTimer = setTimeout(async () => {
        try {
          await core.overwindCards.sync();
        } catch (error) {
          console.warn(`.hapaCatalog Overwind subscriber sync deferred: ${error.message}`);
        } finally {
          if (subscriberSyncTimer) scheduleSubscriberSync(intervalMs);
        }
      }, delay);
      subscriberSyncTimer.unref?.();
    };
    scheduleSubscriberSync(5000);
  }
  const address = server.address();
  const runtime = {
    node_id: 'hapa-catalog-node',
    display_name: '.hapaCatalog',
    host: config.host,
    port: address.port,
    pid: process.pid,
    token_source: process.env.HAPA_CATALOG_TOKEN ? 'env' : config.tokenFile,
    db_path: config.dbPath,
    started_at: new Date().toISOString()
  };
  writeFileSync(config.runtimeFile, JSON.stringify(runtime, null, 2));
  return { server, core, sessions, url: `http://${config.host}:${address.port}`, runtime };
}

async function route(req, res, core, sessions) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = decodeURIComponent(url.pathname);

  if (req.method === 'GET' && path === '/') {
    return serveFileWithin(res, join(core.config.root, 'web'), 'index.html');
  }
  if (req.method === 'GET' && path.startsWith('/web/')) {
    return serveFileWithin(res, join(core.config.root, 'web'), path.slice('/web/'.length));
  }
  if (req.method === 'GET' && path.startsWith('/docs/')) {
    return serveFileWithin(res, join(core.config.root, 'docs'), path.slice('/docs/'.length));
  }
  if (req.method === 'GET' && path === '/health') {
    return sendJson(res, 200, core.health());
  }

  if (req.method === 'POST' && path === '/auth/bootstrap') {
    if (!isAllowedBootstrapRequest(req, core.config)) {
      return sendJson(res, 403, {
        ok: false,
        error_code: 'bootstrap_unavailable',
        message: 'Same-origin auth bootstrap is available only to the loopback first-party UI.'
      }, { 'Cache-Control': 'no-store' });
    }
    const session = sessions.issue(req, core.config.identityId || 'local_operator');
    return sendJson(res, 200, {
      ok: true,
      auth_method: 'same_origin_session',
      identity: session.identityId,
      expires_at: new Date(session.expiresAt).toISOString(),
      session_scoped: true
    }, {
      'Cache-Control': 'no-store',
      'Set-Cookie': sessions.cookie(session)
    });
  }

  if (req.method === 'GET' && path === '/auth/session') {
    const auth = authenticate(req, core.config, sessions);
    if (!auth.ok) return authRequired(res, req);
    return sendJson(res, 200, {
      ok: true,
      auth_method: auth.method,
      identity: auth.identityId,
      expires_at: auth.expiresAt ? new Date(auth.expiresAt).toISOString() : null
    }, { 'Cache-Control': 'no-store' });
  }

  if (req.method === 'DELETE' && path === '/auth/session') {
    sessions.revoke(req);
    return sendJson(res, 200, { ok: true, signed_out: true }, {
      'Cache-Control': 'no-store',
      'Set-Cookie': sessions.expiredCookie()
    });
  }

  if (path === '/capabilities' || path.startsWith('/v1/') || path.startsWith('/v2/')) {
    const auth = authenticate(req, core.config, sessions);
    if (!auth.ok) {
      return authRequired(res, req);
    }
    req.hapaAuth = auth;
  }

  if (req.method === 'GET' && (path === '/capabilities' || path === '/v1/capabilities')) return sendJson(res, 200, core.capabilities());
  if (req.method === 'GET' && path === '/v1/telemetry') return sendJson(res, 200, core.telemetry());
  if (req.method === 'POST' && path === '/v1/telemetry/ping') return sendJson(res, 200, { ok: true, received_at: new Date().toISOString() });
  if (req.method === 'GET' && path === '/v1/summary') return sendJson(res, 200, core.summary());
  if (req.method === 'GET' && path === '/v1/analytics/hapa-productivity') return sendJson(res, 200, readHapaProductivityDashboard());
  if (req.method === 'GET' && path === '/v1/analytics/context') return sendJson(res, 200, analyticsContextEnvelope(Object.fromEntries(url.searchParams)));
  if (req.method === 'GET' && path === '/v1/analytics/navigation') return sendJson(res, 200, { ok: true, navigation: ANALYTICS_NAVIGATION_MANIFEST });
  if (req.method === 'GET' && path === '/v1/analytics/performance-drill') return sendJson(res, 200, {
    ok: true,
    graph: JSON.parse(readFileSync(join(core.config.root, 'docs', 'contracts', 'examples', 'hapa.performance-drill-graph.v1.example.json'), 'utf8'))
  });
  if (req.method === 'GET' && path === '/v1/analytics/metrics') return sendJson(res, 200, governedMetricRegistryEnvelope(Object.fromEntries(url.searchParams)));
  if (req.method === 'GET' && path === '/v1/analytics/metrics/lifecycle-preview') return sendJson(res, 200, governedMetricLifecyclePreview(Object.fromEntries(url.searchParams)));
  if (req.method === 'GET' && path === '/v1/analytics/contract') return sendJson(res,200,core.analyticsApiContract());
  if (req.method === 'GET' && path === '/v1/analytics/metadata/metrics') return sendJson(res,200,core.analyticsMetrics({...Object.fromEntries(url.searchParams),authorization:analyticsAuthorization(req,url,'analytics:read')}));
  if (req.method === 'GET' && path === '/v1/analytics/metadata/dimensions') return sendJson(res,200,core.analyticsDimensions({...Object.fromEntries(url.searchParams),authorization:analyticsAuthorization(req,url,'analytics:read')}));
  if (req.method === 'POST' && path === '/v1/analytics/query') { const body=await parseBody(req);return sendJson(res,200,core.semanticQueryPlan({...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:read')})); }
  if (req.method === 'POST' && path === '/v1/analytics/questions/compile') { const body=await parseBody(req);return sendJson(res,200,core.analyticsCompileQuestion({...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:read')})); }
  if (req.method === 'POST' && path === '/v1/analytics/questions/answer') { const body=await parseBody(req);return sendJson(res,200,core.analyticsGroundedAnswer(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/explain') { const body=await parseBody(req);return sendJson(res,200,core.analyticsExplain({...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:read')})); }
  if (req.method === 'POST' && path === '/v1/analytics/cancellations') { const body=await parseBody(req);return sendJson(res,200,core.analyticsCancel({...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:read')})); }
  const analyticsCollection=path.match(/^\/v1\/analytics\/(saved-queries|dashboards|watches)$/);if(analyticsCollection){const kind=analyticsKind(analyticsCollection[1]);if(req.method==='GET')return sendJson(res,200,core.analyticsConfigList(kind,{...Object.fromEntries(url.searchParams),authorization:analyticsAuthorization(req,url,'analytics:read')}));if(req.method==='POST'){const body=await parseBody(req);return sendJson(res,200,core.analyticsConfigSave(kind,{...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:configure')}));}}
  const analyticsItem=path.match(/^\/v1\/analytics\/(saved-queries|dashboards|watches)\/([^/]+)$/);if(analyticsItem){const kind=analyticsKind(analyticsItem[1]),id=decodeURIComponent(analyticsItem[2]);if(req.method==='GET')return sendJson(res,200,core.analyticsConfigGet(kind,id,{authorization:analyticsAuthorization(req,url,'analytics:read')}));if(req.method==='PUT'){const body=await parseBody(req);return sendJson(res,200,core.analyticsConfigSave(kind,{...body,id,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:configure')}));}if(req.method==='DELETE'){const body=await parseBody(req);return sendJson(res,200,core.analyticsConfigRemove(kind,id,{...body,authorization:body.authorization||analyticsAuthorization(req,url,'analytics:configure')}));}}
  if (req.method === 'GET' && path === '/v1/operator-shells/contract') return sendJson(res, 200, core.operatorShellContract());
  if (req.method === 'GET' && path === '/v1/operator-shells/lattice') return sendJson(res, 200, core.validateOperatorShellLattice({ at: url.searchParams.get('at') || undefined }));
  if (req.method === 'GET' && path === '/v1/agent-registry-projections/contract') return sendJson(res, 200, core.agentRegistryProjectionContract());
  if (req.method === 'GET' && path === '/v1/agent-registry-projections') return sendJson(res, 200, core.agentRegistryProjections(Object.fromEntries(url.searchParams)));
  if (req.method === 'GET' && path === '/v1/agent-registry-discovery') {
    const discoveryOptions = Object.fromEntries(url.searchParams);
    delete discoveryOptions.registry_token;
    delete discoveryOptions.registryToken;
    return sendJson(res, 200, await core.discoverAgentRegistryCapabilities({
      ...discoveryOptions,
      permissions: String(req.headers['x-hapa-permissions'] || '').split(',').map(value => value.trim()).filter(Boolean)
    }));
  }
  if (req.method === 'GET' && /^\/v1\/agent-registry-projections\/[^/]+$/.test(path)) return sendJson(res, 200, core.getAgentRegistryProjection(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/a2a/contract') return sendJson(res, 200, core.a2aContract());
  if (req.method === 'GET' && /^\/v1\/a2a\/agents\/[^/]+\/agent-card$/.test(path)) {
    const result = core.a2aAgentCard(decodeURIComponent(path.split('/')[4]), { base_url: `http://${req.headers.host || '127.0.0.1'}/v1/a2a` });
    return sendJson(res, result.ok ? 200 : 404, result.ok ? result.agentCard : result, { 'Content-Type': 'application/a2a+json; charset=utf-8', 'A2A-Version': '1.0' });
  }
  if (req.method === 'POST' && path === '/v1/a2a/message:send') {
    const a2a = enforceA2AVersion(req, res); if (!a2a) return undefined;
    const body = await parseBody(req); const authz = await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;
    const result = core.sendA2AMessage({ ...body, actor: body.actor || 'api_client' });
    return sendJson(res, result.ok ? 200 : 400, result.ok ? { task: result.task } : result, a2a);
  }
  if (req.method === 'GET' && path === '/v1/a2a/tasks') {
    const a2a = enforceA2AVersion(req, res); if (!a2a) return undefined;
    const result=core.a2aTasks(Object.fromEntries(url.searchParams));
    return sendJson(res,200,{tasks:result.tasks,nextPageToken:result.nextPageToken},a2a);
  }
  if (req.method === 'POST' && /^\/v1\/a2a\/tasks\/[^/]+:cancel$/.test(path)) {
    const a2a=enforceA2AVersion(req,res);if(!a2a)return undefined;const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;
    const taskId=decodeURIComponent(path.split('/')[4].replace(/:cancel$/,''));const result=core.cancelA2ATask(taskId,{...body,actor:body.actor||'api_client'});return sendJson(res,result.ok?200:400,result.ok?{task:result.task}:result,a2a);
  }
  if (req.method === 'GET' && /^\/v1\/a2a\/tasks\/[^/]+\/updates$/.test(path)) {
    const a2a=enforceA2AVersion(req,res);if(!a2a)return undefined;return sendJson(res,200,core.a2aTaskUpdates(decodeURIComponent(path.split('/')[4]),{afterSequence:Number(url.searchParams.get('afterSequence')||0)}),a2a);
  }
  if (req.method === 'POST' && /^\/v1\/a2a\/tasks\/[^/]+\/transition$/.test(path)) {
    const a2a=enforceA2AVersion(req,res);if(!a2a)return undefined;const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;const result=core.transitionA2ATask(decodeURIComponent(path.split('/')[4]),{...body,actor:body.actor||'api_client'});return sendJson(res,result.ok?200:400,result.ok?{task:result.task}:result,a2a);
  }
  if (req.method === 'GET' && /^\/v1\/a2a\/tasks\/[^/]+$/.test(path)) {
    const a2a=enforceA2AVersion(req,res);if(!a2a)return undefined;const result=core.getA2ATask(decodeURIComponent(path.split('/').pop()));return sendJson(res,result.ok?200:404,result.ok?result.task:result,a2a);
  }
  if (req.method === 'GET' && path === '/v1/business-scopes') {
    return sendJson(res, 200, core.businessScopes({
      dimension: url.searchParams.get('dimension') || '',
      active: url.searchParams.has('active') ? url.searchParams.get('active') !== 'false' : null,
      at: url.searchParams.get('at') || undefined,
      limit: Number(url.searchParams.get('limit') || 500)
    }));
  }
  if (req.method === 'POST' && path === '/v1/business-scopes') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveBusinessScope({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && path === '/v1/demo/agent-native/seed') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.seedAgentNativeDemo({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/demo/agent-native/golden-path') return sendJson(res, 200, core.agentNativeGoldenPath());
  if (req.method === 'GET' && path === '/v1/commercial-records/contract') return sendJson(res, 200, core.commercialDecisionContract());
  if (req.method === 'GET' && path === '/v1/commercial-records') {
    return sendJson(res, 200, core.commercialRecords({
      record_type: url.searchParams.get('record_type') || '',
      shell_id: url.searchParams.get('shell_id') || '',
      status: url.searchParams.get('status') || '',
      root_id: url.searchParams.get('root_id') || '',
      limit: Number(url.searchParams.get('limit') || 500)
    }));
  }
  if (req.method === 'POST' && path === '/v1/commercial-records') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createCommercialRecord({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && /^\/v1\/commercial-records\/[^/]+\/transition$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.transitionCommercialRecord(decodeURIComponent(path.split('/')[3]), { ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/commercial-records\/[^/]+$/.test(path)) {
    return sendJson(res, 200, core.getCommercialRecord(decodeURIComponent(path.split('/').pop())));
  }
  if (req.method === 'GET' && path === '/v1/agent-authority/contract') return sendJson(res, 200, core.agentAuthorityContract());
  if (req.method === 'GET' && path === '/v1/agent-authority/rules') {
    return sendJson(res, 200, core.agentAuthorityRules({
      shell_id: url.searchParams.get('shell_id') || '',
      action_type: url.searchParams.get('action_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 500)
    }));
  }
  if (req.method === 'POST' && path === '/v1/agent-authority/rules') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveAgentAuthorityRule({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && path === '/v1/agent-authority/evaluate') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.evaluateAgentAuthority({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/agent-budgets') {
    return sendJson(res, 200, core.agentBudgetAccounts({
      shell_id: url.searchParams.get('shell_id') || '',
      budget_type: url.searchParams.get('budget_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 500)
    }));
  }
  if (req.method === 'POST' && path === '/v1/agent-budgets') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveAgentBudgetAccount({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && path === '/v1/agent-budgets/transactions') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.transactAgentBudget({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/agent-budgets\/[^/]+$/.test(path)) {
    return sendJson(res, 200, core.getAgentBudgetAccount(decodeURIComponent(path.split('/').pop())));
  }
  if (req.method === 'GET' && path === '/v1/signals/contract') return sendJson(res, 200, core.signalContract());
  if (req.method === 'GET' && path === '/v1/signals') return sendJson(res, 200, core.signals({ provider: url.searchParams.get('provider') || '', signal_type: url.searchParams.get('signal_type') || '', truth_class: url.searchParams.get('truth_class') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/signals') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveSignal({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/signal-observations') return sendJson(res, 200, core.signalObservations({ signal_id: url.searchParams.get('signal_id') || '', scope_key: url.searchParams.get('scope_key') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/signal-observations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.appendSignalObservation({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/signal-subscriptions') return sendJson(res, 200, core.signalSubscriptions({ shell_id: url.searchParams.get('shell_id') || '', signal_id: url.searchParams.get('signal_id') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/signal-subscriptions') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveSignalSubscription({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/signal-deliveries') return sendJson(res, 200, core.signalDeliveries({ shell_id: url.searchParams.get('shell_id') || '', at: url.searchParams.get('at') || undefined, limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'GET' && path === '/v1/autonomy/contract') return sendJson(res, 200, core.autonomyContract());
  if (req.method === 'GET' && path === '/v1/autonomy/programs') return sendJson(res, 200, core.autonomyPrograms({ shell_id: url.searchParams.get('shell_id') || '', action_type: url.searchParams.get('action_type') || '', stage: url.searchParams.get('stage') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/autonomy/programs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveAutonomyProgram({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/autonomy/replays') return sendJson(res, 200, core.autonomyReplayRuns({ program_id: url.searchParams.get('program_id') || '', truth_class: url.searchParams.get('truth_class') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/autonomy/replays') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runAutonomyReplay({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && /^\/v1\/autonomy\/programs\/[^/]+\/stage$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.changeAutonomyStage(decodeURIComponent(path.split('/')[4]), { ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/autonomy/stage-events') return sendJson(res, 200, core.autonomyStageEvents({ program_id: url.searchParams.get('program_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'GET' && path === '/v1/market-intelligence/contract') return sendJson(res, 200, core.marketIntelligenceContract());
  if (req.method === 'GET' && path === '/v1/market-facts') return sendJson(res, 200, core.marketFacts({ shell_id: url.searchParams.get('shell_id') || '', geography_scope_key: url.searchParams.get('geography_scope_key') || '', fact_type: url.searchParams.get('fact_type') || '', contradiction_status: url.searchParams.get('contradiction_status') || '', limit: Number(url.searchParams.get('limit') || 1000) }));
  if (req.method === 'POST' && path === '/v1/market-facts') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.appendMarketFact({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/market-theses') return sendJson(res, 200, core.marketTheses({ shell_id: url.searchParams.get('shell_id') || '', geography_scope_key: url.searchParams.get('geography_scope_key') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/market-theses') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createMarketThesis({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/market-briefings') return sendJson(res, 200, core.marketBriefings({ shell_id: url.searchParams.get('shell_id') || '', geography_scope_key: url.searchParams.get('geography_scope_key') || '' }));
  if (req.method === 'GET' && path === '/v1/shell-forecasts/contract') return sendJson(res, 200, core.shellForecastContract());
  if (req.method === 'GET' && path === '/v1/shell-forecasts') return sendJson(res, 200, core.shellForecastRuns({ shell_id: url.searchParams.get('shell_id') || '', scope_key: url.searchParams.get('scope_key') || '', truth_class: url.searchParams.get('truth_class') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/shell-forecasts') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runShellForecast({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && path === '/v1/shell-forecasts/aggregate') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.aggregateShellForecasts({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/shell-forecasts\/[^/]+$/.test(path)) return sendJson(res, 200, core.getShellForecastRun(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/shell-forecast-backtests') return sendJson(res, 200, core.shellForecastBacktests({ forecast_run_id: url.searchParams.get('forecast_run_id') || '', truth_class: url.searchParams.get('truth_class') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/shell-forecast-backtests') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.backtestShellForecast({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/shell-opportunities') return sendJson(res, 200, core.shellOpportunities({ shell_id: url.searchParams.get('shell_id') || '', forecast_run_id: url.searchParams.get('forecast_run_id') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'GET' && path === '/v1/action-contracts/sdk') return sendJson(res, 200, core.actionContractSdk());
  if (req.method === 'GET' && path === '/v1/action-contracts') return sendJson(res, 200, core.actionContractDefinitions({ action_type: url.searchParams.get('action_type') || '', provider_family: url.searchParams.get('provider_family') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/action-contracts') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveActionContract({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/action-contracts\/[^/]+$/.test(path)) return sendJson(res, 200, core.getActionContract(decodeURIComponent(path.split('/').pop()), Number(url.searchParams.get('version') || 0)));
  if (req.method === 'GET' && path === '/v1/action-runs') return sendJson(res, 200, core.actionRuns({ shell_id: url.searchParams.get('shell_id') || '', contract_id: url.searchParams.get('contract_id') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/action-runs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.executeActionContract({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && /^\/v1\/action-runs\/[^/]+\/reconcile$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.reconcileActionRun(decodeURIComponent(path.split('/')[3]), { ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && /^\/v1\/action-runs\/[^/]+\/rollback$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.rollbackActionRun(decodeURIComponent(path.split('/')[3]), { ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/action-runs\/[^/]+$/.test(path)) return sendJson(res, 200, core.getActionRun(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/action-receipts') return sendJson(res, 200, core.actionReceipts({ run_id: url.searchParams.get('run_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'GET' && path === '/v1/inventory-purchase-plans/contract') return sendJson(res, 200, core.inventoryPurchasePlanContract());
  if (req.method === 'GET' && path === '/v1/inventory-purchase-plans') return sendJson(res, 200, core.inventoryPurchasePlans({ shell_id: url.searchParams.get('shell_id') || '', forecast_run_id: url.searchParams.get('forecast_run_id') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/inventory-purchase-plans') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.generateInventoryPurchasePlan({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/inventory-purchase-plans\/[^/]+$/.test(path)) return sendJson(res, 200, core.getInventoryPurchasePlan(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/commercial-proposal-packs/contract') return sendJson(res, 200, core.commercialProposalPackContract());
  if (req.method === 'GET' && path === '/v1/commercial-proposal-packs') return sendJson(res, 200, core.commercialProposalPacks({ shell_id: url.searchParams.get('shell_id') || '', proposal_type: url.searchParams.get('proposal_type') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/commercial-proposal-packs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createCommercialProposalPack({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/commercial-proposal-packs\/[^/]+$/.test(path)) return sendJson(res, 200, core.getCommercialProposalPack(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/agent-councils/contract') return sendJson(res, 200, core.agentCouncilContract());
  if (req.method === 'GET' && path === '/v1/agent-councils') return sendJson(res, 200, core.agentCouncils({ council_type: url.searchParams.get('council_type') || '', status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/agent-councils') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.saveAgentCouncil({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/agent-councils\/[^/]+$/.test(path)) return sendJson(res, 200, core.getAgentCouncil(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/agent-council-sessions') return sendJson(res, 200, core.agentCouncilSessions({ council_id: url.searchParams.get('council_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/agent-council-sessions') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.runAgentCouncilSession({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/agent-council-sessions\/[^/]+$/.test(path)) return sendJson(res, 200, core.getAgentCouncilSession(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/capital-allocation/contract') return sendJson(res, 200, core.capitalAllocationContract());
  if (req.method === 'GET' && path === '/v1/capital-allocation/scenarios') return sendJson(res, 200, core.capitalAllocationScenarios({ council_session_id: url.searchParams.get('council_session_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/capital-allocation/scenarios') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.solveCapitalAllocation({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/capital-allocation\/scenarios\/[^/]+$/.test(path)) return sendJson(res, 200, core.getCapitalAllocationScenario(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/outcomes/contract') return sendJson(res, 200, core.outcomeScorecardContract());
  if (req.method === 'GET' && path === '/v1/outcomes') return sendJson(res, 200, core.outcomes({ shell_id: url.searchParams.get('shell_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/outcomes') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.recordOutcomeAttribution({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/outcomes\/[^/]+$/.test(path)) return sendJson(res, 200, core.getOutcomeAttribution(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/agent-scorecards') return sendJson(res, 200, core.agentScorecards({ shell_id: url.searchParams.get('shell_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/agent-scorecards') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.buildAgentScorecard({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/agent-scorecards\/[^/]+$/.test(path)) return sendJson(res, 200, core.getAgentScorecard(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/earned-autonomy/evaluations') return sendJson(res, 200, core.earnedAutonomyEvaluations({ program_id: url.searchParams.get('program_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/earned-autonomy/evaluations') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.evaluateEarnedAutonomy({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && path === '/v1/agent-daily-briefs/contract') return sendJson(res, 200, core.agentDailyBriefContract());
  if (req.method === 'GET' && path === '/v1/agent-daily-briefs') return sendJson(res, 200, core.agentDailyBriefs({ shell_id: url.searchParams.get('shell_id') || '', limit: Number(url.searchParams.get('limit') || 500) }));
  if (req.method === 'POST' && path === '/v1/agent-daily-briefs') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.generateAgentDailyBrief({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'POST' && /^\/v1\/agent-daily-briefs\/[^/]+\/statements$/.test(path)) { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.actOnDailyBriefStatement(decodeURIComponent(path.split('/')[3]), { ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/agent-daily-briefs\/[^/]+$/.test(path)) return sendJson(res, 200, core.getAgentDailyBrief(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/evidence/explain') return sendJson(res, 200, core.explainEvidence({ entity_type: url.searchParams.get('entity_type') || '', id: url.searchParams.get('id') || '' }));
  if (req.method === 'GET' && path === '/v1/action-inbox/contract') return sendJson(res, 200, core.actionInboxContract());
  if (req.method === 'GET' && path === '/v1/action-inbox') return sendJson(res, 200, core.actionInboxItems(Object.fromEntries(url.searchParams)));
  if (req.method === 'POST' && path === '/v1/action-inbox') { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.saveActionInboxItem({ ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'POST' && path === '/v1/action-inbox/batch-preview') { const body = await parseBody(req); return sendJson(res, 200, core.previewActionInboxBatch(body)); }
  if (req.method === 'POST' && /^\/v1\/action-inbox\/[^/]+\/actions$/.test(path)) { const body = await parseBody(req); const authz = await enforceScope(req, res, core, 'catalog:write', body); if (!authz) return undefined; return sendJson(res, 200, core.actOnActionInboxItem(decodeURIComponent(path.split('/')[3]), { ...body, actor: body.actor || 'api_client' })); }
  if (req.method === 'GET' && /^\/v1\/action-inbox\/[^/]+$/.test(path)) return sendJson(res, 200, core.getActionInboxItem(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/notifications/contract') return sendJson(res, 200, core.notificationContract());
  if (req.method === 'POST' && path === '/v1/notification-policies') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveNotificationPolicy({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/agent-digests') return sendJson(res,200,core.agentDigests({shell_id:url.searchParams.get('shell_id')||'',status:url.searchParams.get('status')||'',limit:Number(url.searchParams.get('limit')||500)}));
  if (req.method === 'POST' && path === '/v1/agent-digests') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.generateAgentDigest({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && /^\/v1\/agent-digests\/[^/]+\/status$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.transitionAgentDigest(decodeURIComponent(path.split('/')[3]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/agent-digests\/[^/]+$/.test(path)) return sendJson(res,200,core.getAgentDigest(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/retail-adapters/contract') return sendJson(res,200,core.retailAdapterContract());
  if (req.method === 'GET' && path === '/v1/retail-adapters/profiles') return sendJson(res,200,core.retailAdapterProfiles({family:url.searchParams.get('family')||''}));
  if (req.method === 'POST' && path === '/v1/retail-adapters/install-reference') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.installRetailAdapterContracts({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && path === '/v1/retail-adapters/runs') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.executeRetailAdapter({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && /^\/v1\/retail-adapters\/runs\/[^/]+\/reconcile-spend$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.reconcileRetailMediaSpend(decodeURIComponent(path.split('/')[4]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/logistics-exceptions') return sendJson(res,200,core.logisticsExceptions({event_type:url.searchParams.get('event_type')||'',urgency:url.searchParams.get('urgency')||''}));
  if (req.method === 'POST' && path === '/v1/logistics-exceptions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveLogisticsException({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/logistics-exceptions\/[^/]+$/.test(path)) return sendJson(res,200,core.getLogisticsException(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/sourcing/contract') return sendJson(res,200,core.supplierSourcingContract());
  if (req.method === 'GET' && path === '/v1/sourcing/templates') return sendJson(res,200,core.sourcingTemplates());
  if (req.method === 'POST' && path === '/v1/sourcing/templates') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveSourcingTemplate({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/sourcing/events') return sendJson(res,200,core.sourcingEvents({shell_id:url.searchParams.get('shell_id')||''}));
  if (req.method === 'POST' && path === '/v1/sourcing/events') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.runSourcingSandbox({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/sourcing\/events\/[^/]+$/.test(path)) return sendJson(res,200,core.getSourcingEvent(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/shell-marketplace/contract') return sendJson(res,200,core.shellMarketplaceContract());
  if (req.method === 'GET' && path === '/v1/shell-marketplace/packages') return sendJson(res,200,core.shellPackages());
  if (req.method === 'POST' && path === '/v1/shell-marketplace/packages') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveShellPackage({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/shell-marketplace/installs') return sendJson(res,200,core.shellPackageInstalls({shell_id:url.searchParams.get('shell_id')||''}));
  if (req.method === 'POST' && path === '/v1/shell-marketplace/transitions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.transitionShellPackage({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/shell-marketplace\/packages\/[^/]+\/preview$/.test(path)) return sendJson(res,200,core.previewShellPackage(decodeURIComponent(path.split('/')[4]),url.searchParams.get('version')||'',{catalog_contract:url.searchParams.get('catalog_contract')||'0.1.0'}));
  if (req.method === 'GET' && /^\/v1\/shell-marketplace\/packages\/[^/]+\/validate$/.test(path)) return sendJson(res,200,core.validateShellPackage(decodeURIComponent(path.split('/')[4]),url.searchParams.get('version')||'',{catalog_contract:url.searchParams.get('catalog_contract')||'0.1.0'}));
  if (req.method === 'GET' && path === '/v1/federation/contract') return sendJson(res,200,core.federationContract());
  if (req.method === 'GET' && path === '/v1/federation/tenants') return sendJson(res,200,core.federationTenants());
  if (req.method === 'POST' && path === '/v1/federation/tenants') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveFederationTenant({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/federation/agreements') return sendJson(res,200,core.federationAgreements());
  if (req.method === 'POST' && path === '/v1/federation/agreements') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveFederationAgreement({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && /^\/v1\/federation\/agreements\/[^/]+\/revoke$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.revokeFederationAgreement(decodeURIComponent(path.split('/')[4]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/federation/artifacts') return sendJson(res,200,core.federationArtifacts({agreement_id:url.searchParams.get('agreement_id')||'',tenant_id:url.searchParams.get('tenant_id')||''}));
  if (req.method === 'POST' && path === '/v1/federation/artifacts') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.exchangeFederationArtifact({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/federation/budgets') return sendJson(res,200,core.federationBudgets());
  if (req.method === 'POST' && path === '/v1/federation/budgets') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.delegateFederationBudget({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/federation/actions') return sendJson(res,200,core.federationActions());
  if (req.method === 'POST' && path === '/v1/federation/actions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.executeFederatedAction({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/agent-economics/contract') return sendJson(res,200,core.agentEconomicsContract());
  if (req.method === 'GET' && path === '/v1/agent-economics/costs') return sendJson(res,200,core.agentCosts({shell_id:url.searchParams.get('shell_id')||'',cost_type:url.searchParams.get('cost_type')||'',provider:url.searchParams.get('provider')||'',period_start:url.searchParams.get('period_start')||'',period_end:url.searchParams.get('period_end')||''}));
  if (req.method === 'POST' && path === '/v1/agent-economics/costs') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.recordAgentCost({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/agent-economics/scorecards') return sendJson(res,200,core.agentEconomicScorecards({shell_id:url.searchParams.get('shell_id')||''}));
  if (req.method === 'POST' && path === '/v1/agent-economics/scorecards') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.buildAgentEconomicScorecard({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/agent-economics\/scorecards\/[^/]+$/.test(path)) return sendJson(res,200,core.getAgentEconomicScorecard(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/agent-economics/retirements') return sendJson(res,200,core.agentRetirements());
  if (req.method === 'POST' && path === '/v1/agent-economics/retirements') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.retireAgentShell({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/lovable-workspaces/contract') return sendJson(res,200,core.lovableWorkspacesContract());
  if (req.method === 'GET' && path === '/v1/agent-identity-scope-map') return sendJson(res,200,core.agentIdentityScopeMap());
  if (req.method === 'GET' && path === '/v1/agent-operating-rooms') return sendJson(res,200,core.agentOperatingRooms());
  if (req.method === 'GET' && /^\/v1\/agent-operating-rooms\/[^/]+$/.test(path)) return sendJson(res,200,core.getAgentOperatingRoom(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'POST' && /^\/v1\/agent-operating-rooms\/[^/]+\/control$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.controlAgentOperatingRoom(decodeURIComponent(path.split('/')[3]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/onboarding/plans') return sendJson(res,200,core.onboardingPlans());
  if (req.method === 'POST' && path === '/v1/onboarding/plans') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.previewOnboarding({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && /^\/v1\/onboarding\/plans\/[^/]+$/.test(path)) return sendJson(res,200,core.getOnboardingPlan(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'POST' && /^\/v1\/onboarding\/plans\/[^/]+\/commit$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.commitOnboarding(decodeURIComponent(path.split('/')[4]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/council-decision-rooms') return sendJson(res,200,core.councilDecisionRooms());
  if (req.method === 'GET' && /^\/v1\/council-decision-rooms\/[^/]+$/.test(path)) return sendJson(res,200,core.getCouncilDecisionRoom(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'POST' && /^\/v1\/council-decision-rooms\/[^/]+\/scenarios$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.branchCouncilDecisionScenario(decodeURIComponent(path.split('/')[3]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/budget-spend-cockpit') return sendJson(res,200,core.budgetSpendCockpit());
  if (req.method === 'POST' && path === '/v1/budget-spend-cockpit/reallocations') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.previewBudgetReallocation({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && /^\/v1\/budget-spend-cockpit\/reallocations\/[^/]+\/commit$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.commitBudgetReallocation(decodeURIComponent(path.split('/')[4]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/scenario-sandbox') return sendJson(res,200,core.scenarioSandbox());
  if (req.method === 'POST' && path === '/v1/scenario-sandbox') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.branchScenarioSandbox({...body,actor:body.actor||'api_client'})); }
  if (req.method === 'POST' && /^\/v1\/scenario-sandbox\/[^/]+\/promote$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.promoteScenarioSandbox(decodeURIComponent(path.split('/')[3]),{...body,actor:body.actor||'api_client'})); }
  if (req.method === 'GET' && path === '/v1/business-outcome-stories') return sendJson(res,200,core.businessOutcomeStories());
  if (req.method === 'GET' && path === '/v1/operator-shells') {
    return sendJson(res, 200, core.listOperatorShells({
      status: url.searchParams.get('status') || '',
      archetype: url.searchParams.get('archetype') || '',
      registry_agent_id: url.searchParams.get('registry_agent_id') || '',
      limit: Number(url.searchParams.get('limit') || 200)
    }));
  }
  if (req.method === 'POST' && path === '/v1/operator-shells') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveOperatorShell({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && /^\/v1\/operator-shells\/[^/]+\/history$/.test(path)) {
    const shellId = decodeURIComponent(path.split('/')[3]);
    return sendJson(res, 200, core.operatorShellHistory(shellId, { limit: Number(url.searchParams.get('limit') || 100) }));
  }
  if (req.method === 'POST' && /^\/v1\/operator-shells\/[^/]+\/clone$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    const shellId = decodeURIComponent(path.split('/')[3]);
    return sendJson(res, 200, core.cloneOperatorShell(shellId, { ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'POST' && /^\/v1\/operator-shells\/[^/]+\/lifecycle$/.test(path)) {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    const shellId = decodeURIComponent(path.split('/')[3]);
    return sendJson(res, 200, core.changeOperatorShellStatus(shellId, body.status, { actor: body.actor || 'api_client', reason: body.reason || '' }));
  }
  if (req.method === 'GET' && /^\/v1\/operator-shells\/[^/]+\/scope$/.test(path)) {
    const shellId = decodeURIComponent(path.split('/')[3]);
    return sendJson(res, 200, core.resolveOperatorShellScope(shellId, { at: url.searchParams.get('at') || undefined }));
  }
  if (req.method === 'GET' && /^\/v1\/operator-shells\/[^/]+$/.test(path)) {
    return sendJson(res, 200, core.getOperatorShell(decodeURIComponent(path.split('/').pop())));
  }
  if (req.method === 'GET' && path === '/v1/items') return sendJson(res, 200, core.listItems({ q: url.searchParams.get('q') || '', limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'GET' && path.startsWith('/v1/items/')) return sendJson(res, 200, core.getItem(path.split('/').pop()));
  if (req.method === 'GET' && path === '/v1/search') return sendJson(res, 200, core.search(url.searchParams.get('q') || ''));
  if (req.method === 'GET' && path === '/v1/import-batches') return sendJson(res, 200, core.importBatches());
  if (req.method === 'GET' && path === '/v1/fixtures/demo-catalog-100') {
    return sendJson(res, 200, core.demoCatalogRecords({
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/fixtures/demo-catalog-100/import') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, body.dry_run || body.dryRun ? 'supplier:draft' : 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.importDemoCatalog({
      limit: Number(body.limit || 100),
      actor: body.actor || 'api_client',
      dryRun: Boolean(body.dry_run || body.dryRun)
    }));
  }
  if (req.method === 'POST' && path === '/v1/import-batches') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, body.dry_run || body.dryRun ? 'supplier:draft' : 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.importRecords(body.records || [], {
      source: body.source || 'api',
      actor: body.actor || 'api_client',
      dryRun: Boolean(body.dry_run || body.dryRun),
      mappingId: body.mapping_id || body.mappingId || '',
      mapping: body.mapping || null
    }));
  }
  if (req.method === 'GET' && path === '/v1/import-mappings') return sendJson(res, 200, core.importMappings());
  if (req.method === 'POST' && path === '/v1/import-mappings') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveImportMapping(body));
  }
  if (req.method === 'POST' && path === '/v1/import-mappings/preview') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'supplier:draft', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.previewImportMapping({
      records: body.records || [],
      mappingId: body.mapping_id || body.mappingId || '',
      mapping: body.mapping || null,
      source: body.source || 'mapping-preview'
    }));
  }
  if (req.method === 'GET' && path === '/v1/digital-products') {
    return sendJson(res, 200, core.digitalProducts({
      sku: url.searchParams.get('sku') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'GET' && path === '/v1/card-catalog/contract') return sendJson(res, 200, core.hapaCardCatalogContract());
  if (req.method === 'GET' && path === '/v1/card-catalog/status') return sendJson(res, 200, core.hapaCardCatalogStatus());
  if (req.method === 'POST' && path === '/v1/card-catalog/generate') {
    const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;
    return sendJson(res,200,core.generateHapaCardCatalog({commit:Boolean(body.commit),actor:body.actor||'api_client',extension:body.extension||''}));
  }
  if (req.method === 'POST' && path === '/v1/card-catalog/import') {
    const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;
    return sendJson(res,200,core.importHapaCardCatalog({dry_run:Boolean(body.dry_run),actor:body.actor||'api_client',extension:body.extension||''}));
  }
  if (req.method === 'GET' && path === '/v1/card-products') {
    const options = queryObject(url);
    return sendJson(res,200,await core.overwindCards.searchProducts(options,(candidateIds,query) => core.hapaCardProducts({ ...query, candidate_product_ids: candidateIds })));
  }
  if (req.method === 'GET' && path === '/v1/overwind/cards') return sendJson(res,200,await core.overwindCards.search({ q:url.searchParams.get('q')||'',cursor:url.searchParams.get('cursor')||'',limit:url.searchParams.get('limit')||100,sort:url.searchParams.get('sort')||'title,card_id',types:String(url.searchParams.get('types')||'').split(',').filter(Boolean) }));
  if (req.method === 'GET' && path === '/v1/overwind/subscriber/status') return sendJson(res,200,core.overwindCards.status());
  if (req.method === 'POST' && path === '/v1/overwind/subscriber/rebuild') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,await core.overwindCards.rebuild()); }
  if (req.method === 'POST' && path === '/v1/overwind/subscriber/sync') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,await core.overwindCards.sync()); }
  const overwindProjectionStatusMatch=path.match(/^\/v1\/overwind\/cards\/([^/]+)\/projection-status$/);
  if (overwindProjectionStatusMatch) {
    if (req.method === 'GET') return sendJson(res,200,core.overwindCards.statusForCard(decodeURIComponent(overwindProjectionStatusMatch[1]),Number(url.searchParams.get('expected_revision')||0)));
  }
  const overwindConvergencePortalMatch=path.match(/^\/v1\/overwind\/cards\/([^/]+)\/convergence-portal$/);
  if (overwindConvergencePortalMatch) {
    if (req.method === 'GET') {
      const result=await core.overwindCards.convergencePortal(decodeURIComponent(overwindConvergencePortalMatch[1]),Number(url.searchParams.get('expected_revision')||0));
      return sendJson(res,200,result);
    }
  }
  const overwindCardMatch=path.match(/^\/v1\/overwind\/cards\/([^/]+)(?:\/(history|comments|lineage))?$/);
  if(overwindCardMatch){const cardId=decodeURIComponent(overwindCardMatch[1]),surface=overwindCardMatch[2]||'card';if(req.method==='GET'){const result=surface==='history'?await core.overwindCards.history(cardId):surface==='comments'?await core.overwindCards.comments(cardId):surface==='lineage'?await core.overwindCards.lineage(cardId):await core.overwindCards.get(cardId);return sendJson(res,200,result);}if(surface==='comments'&&req.method==='POST'){const body=await parseBody(req);return sendJson(res,201,await core.overwindCards.comment(cardId,body));}}
  if (req.method === 'GET' && path === '/v2/card-query/contract') return sendJson(res,200,core.hapaCardMultiverseContract());
  if (req.method === 'GET' && path === '/v2/card-query') return sendJson(res,200,core.hapaCardMultiverseQuery(queryObject(url)));
  if (req.method === 'GET' && path === '/v2/card-compositions/contract') return sendJson(res,200,core.cardCompositionContract());
  if (req.method === 'POST' && path === '/v2/card-compositions/validate') { const body=await parseBody(req); return sendJson(res,200,core.validateCardComposition(body)); }
  if (req.method === 'GET' && path === '/v2/card-capabilities') return sendJson(res,200,core.cardCapabilityState('',queryObject(url)));
  if (req.method === 'GET' && /^\/v2\/card-capabilities\/[^/]+$/.test(path)) return sendJson(res,200,core.cardCapabilityState(decodeURIComponent(path.split('/').pop()),queryObject(url)));
  if (req.method === 'GET' && path === '/v2/card-capabilities-audit') return sendJson(res,200,core.cardCapabilityAudit(url.searchParams.get('capability_id')||''));
  if (req.method === 'POST' && path === '/v2/card-capabilities/preview') { const body=await parseBody(req); return sendJson(res,200,core.previewCardCapability(body)); }
  if (req.method === 'POST' && path === '/v2/card-capabilities/change') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.changeCardCapability(body)); }
  if (req.method === 'POST' && path === '/v2/card-capabilities/provider-kill') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.killCardProvider(body)); }
  if (req.method === 'POST' && path === '/v2/card-capabilities/provider-outage') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.markCardProviderOutage(body)); }
  if (req.method === 'POST' && path === '/v2/card-capabilities/rollback') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.rollbackCardCapability(body)); }
  if (req.method === 'GET' && path === '/v2/card-providers/status') return sendJson(res,200,core.cardProviderStatus(url.searchParams.get('provider_id')||''));
  if (req.method === 'POST' && path === '/v2/card-providers/certify') { const body=await parseBody(req); return sendJson(res,200,core.certifyCardProvider(body)); }
  if (req.method === 'POST' && path === '/v2/card-providers/observe') { const body=await parseBody(req); return sendJson(res,200,core.observeCardProvider(body)); }
  if (req.method === 'POST' && path === '/v2/card-providers/quarantine') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.quarantineCardProviderRecord(body)); }
  if (req.method === 'POST' && path === '/v2/card-providers/release') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.releaseCardProviderRecord(body)); }
  if (req.method === 'GET' && path === '/v2/card-merchandising') return sendJson(res,200,core.cardMerchandisingState(url.searchParams.get('id')||''));
  if (req.method === 'POST' && path === '/v2/card-merchandising/command') { const body=await parseBody(req); const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.cardMerchandisingCommand(body)); }
  if (req.method === 'GET' && path === '/v2/card-compositions/state') return sendJson(res,200,core.compositionState(url.searchParams.get('id')||'',url.searchParams.get('actor_id')||''));
  if (req.method === 'POST' && path === '/v2/card-compositions/command') { const body=await parseBody(req); return sendJson(res,200,core.compositionCommand(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/query-plan') { const body=await parseBody(req); return sendJson(res,200,core.semanticQueryPlan(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/corpus') return sendJson(res,200,core.crossRoleAnalyticsCorpus({days:url.searchParams.get('days')||30,seed:url.searchParams.get('seed')||'hcat-666-v1',include_records:url.searchParams.get('include_records')==='true'}));
  if (req.method === 'GET' && /^\/v1\/card-products\/[^/]+$/.test(path)) {
    const id=decodeURIComponent(path.split('/').pop());
    const commerce=core.hapaCardProduct(id);
    const cardId=core.overwindCards.cardIdForProduct(commerce.item?.product_id||id);
    if(!commerce.ok||!cardId)return sendJson(res,commerce.ok?503:404,{...commerce,truth_state:'local-stale',error_code:commerce.ok?'overwind_projection_not_ready':commerce.error});
    const card=await core.overwindCards.get(cardId);
    return sendJson(res,200,{...commerce,overwind:{card_id:cardId,revision:card.revision,envelope:card.envelope,origin_watermark:card.origin_watermark,projection_watermarks:card.projection_watermarks,consistency_state:card.consistency_state,serving_backend:card.serving_backend},truth_state:'overwind-acknowledged'});
  }
  if (req.method === 'GET' && path === '/v1/card-offers') return sendJson(res,200,core.hapaCardOffers(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/card-parties') return sendJson(res,200,core.hapaCardParties(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/card-groups') return sendJson(res,200,core.hapaCardGroups(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/card-inventory') return sendJson(res,200,core.hapaCardInventory(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/card-quarantine') return sendJson(res,200,core.hapaCardQuarantine(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/contract') return sendJson(res,200,core.storefrontContract());
  if (req.method === 'GET' && path === '/v1/storefront/media-readiness') return sendJson(res,200,core.storefrontMediaReadiness({force:url.searchParams.get('force')==='true'}));
  if (req.method === 'GET' && path === '/v1/storefront/catalog') return sendJson(res,200,core.storefrontCatalog(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/predictive-search') return sendJson(res,200,core.storefrontPredictiveSearch(queryObject(url)));
  if (req.method === 'GET' && /^\/v1\/storefront\/constellation\/[^/]+$/.test(path)) return sendJson(res,200,core.storefrontConstellation(decodeURIComponent(path.split('/').pop()),url.searchParams.get('session_key')||''));
  if (req.method === 'GET' && /^\/v1\/storefront\/products\/[^/]+\/media$/.test(path)) return sendJson(res,200,core.storefrontProductMedia(decodeURIComponent(path.split('/')[4]),queryObject(url)));
  if (req.method === 'GET' && /^\/v1\/storefront\/products\/[^/]+$/.test(path)) return sendJson(res,200,core.storefrontProduct(decodeURIComponent(path.split('/').pop()),url.searchParams.get('session_key')||''));
  if (req.method === 'GET' && path === '/v1/storefront/recommendations') return sendJson(res,200,core.storefrontRecommendations(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/session') return sendJson(res,200,core.storefrontSession(url.searchParams.get('session_key')||''));
  if (req.method === 'GET' && path === '/v1/storefront/decks') return sendJson(res,200,core.storefrontNamedDecks(url.searchParams.get('session_key')||''));
  if (req.method === 'POST' && path === '/v1/storefront/decks/commands') { const body=await parseBody(req);return sendJson(res,200,core.storefrontNamedDeckCommand(body.session_key||'',body.command||body)); }
  if (req.method === 'POST' && path === '/v1/storefront/decks/compare') { const body=await parseBody(req);return sendJson(res,200,core.storefrontNamedDeckCompare(body.session_key||'',body)); }
  if (req.method === 'GET' && path === '/v1/storefront/quote') return sendJson(res,200,core.storefrontQuote(url.searchParams.get('session_key')||'',queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/orders') return sendJson(res,200,core.storefrontOrders(url.searchParams.get('session_key')||''));
  if (req.method === 'GET' && path === '/v1/storefront/owned') return sendJson(res,200,core.storefrontOwnedVault(url.searchParams.get('session_key')||'',queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/listing-proposals') return sendJson(res,200,core.storefrontListingProposals(url.searchParams.get('session_key')||''));
  if (req.method === 'POST' && path === '/v1/storefront/listing-proposals') { const body=await parseBody(req);const result=core.storefrontProposeListing(body.session_key||'',body);return sendJson(res,storefrontStatus(result),result); }
  if (req.method === 'POST' && /^\/v1\/storefront\/listing-proposals\/[^/]+\/withdraw$/.test(path)) { const body=await parseBody(req);const result=core.storefrontWithdrawListing(body.session_key||'',decodeURIComponent(path.split('/')[4]));return sendJson(res,storefrontStatus(result),result); }
  if (req.method === 'GET' && path === '/v1/storefront/source-reveals') return sendJson(res,200,core.storefrontSourceReveals());
  if (req.method === 'GET' && /^\/v1\/storefront\/orders\/[^/]+$/.test(path)) return sendJson(res,200,core.storefrontOrder(decodeURIComponent(path.split('/').pop()),url.searchParams.get('session_key')||''));
  if (req.method === 'GET' && path === '/v1/storefront/events') return sendJson(res,200,core.storefrontEvents(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/storefront/merchandising-outcomes') return sendJson(res,200,core.storefrontMerchandisingOutcomes(queryObject(url)));
  if (req.method === 'POST' && path === '/v1/storefront/merchandising-outcomes/retention') { const body=await parseBody(req);return sendJson(res,200,core.storefrontDeleteMerchandisingEvents(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/order-mission-control') return sendJson(res,200,core.storefrontOrderMissionControl());
  if (req.method === 'POST' && path === '/v1/storefront/order-lifecycle-facts') { const body=await parseBody(req);const result=core.storefrontRecordOrderLifecycleFact(body.session_key||'',body);return sendJson(res,storefrontStatus(result),result); }
  if (['GET','HEAD'].includes(req.method) && /^\/v1\/storefront\/media\/[^/]+$/.test(path)) {
    const sessionKey=String(req.headers['x-hapa-storefront-session']||url.searchParams.get('session_key')||'');
    const result=core.storefrontMedia(decodeURIComponent(path.split('/').pop()),{variant:url.searchParams.get('variant')||'preview',session_key:sessionKey});
    if(!result.ok)return sendJson(res,result.error_code==='storefront_media_entitlement_required'?403:404,result);
    return serveStorefrontMedia(req,res,result.media);
  }
  if (req.method === 'POST' && path === '/v1/storefront/cart') {
    const body=await parseBody(req);const result=core.storefrontCart(body.session_key||'',body);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'POST' && path === '/v1/storefront/products/hydrate') {
    const body=await parseBody(req);const result=core.storefrontHydrateProducts(body.ids||[]);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'POST' && path === '/v1/storefront/events') {
    const body=await parseBody(req);const result=core.storefrontRecordEvent(body.session_key||'',body);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'POST' && /^\/v1\/storefront\/(compare|wishlist)$/.test(path)) {
    const body=await parseBody(req);const result=core.storefrontCollection(body.session_key||'',path.split('/').pop()==='compare'?'compare_items':'wishlist',body);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'POST' && path === '/v1/storefront/checkout') {
    const body=await parseBody(req);const result=core.storefrontCheckout(body.session_key||'',body.buyer||body);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'POST' && path === '/v1/storefront/orders') {
    const body=await parseBody(req);const result=core.storefrontPlaceOrder(body.session_key||'',body);return sendJson(res,storefrontStatus(result),result);
  }
  if (req.method === 'GET' && path === '/v1/mdm/duplicates') {
    return sendJson(res, 200, core.duplicateQueue({
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/mdm/detect-duplicates') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'quality:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.detectDuplicates({
      threshold: body.threshold || 0.82,
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'POST' && path === '/v1/mdm/merge') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'quality:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.mergeDuplicate({
      candidate_id: body.candidate_id || body.candidateId || '',
      winner_sku: body.winner_sku || body.winnerSku || '',
      merged_sku: body.merged_sku || body.mergedSku || '',
      survivorship: body.survivorship || {},
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'GET' && path === '/v1/inventory/positions') return sendJson(res, 200, core.inventory({ sku: url.searchParams.get('sku') || '', limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'GET' && path === '/v1/forecasts/runs') return sendJson(res, 200, { ok: true, forecast_runs: core.store.listForecastRuns() });
  if (req.method === 'GET' && path === '/v1/forecasts/dashboard') return sendJson(res, 200, core.forecastDashboard(queryObject(url)));
  if (req.method === 'GET' && path === '/v1/analytics/demand-command-center') return sendJson(res, 200, core.demandCommandCenter());
  if (req.method === 'GET' && path === '/v1/analytics/agent-constellation-performance') return sendJson(res, 200, core.agentConstellationPerformance());
  if (req.method === 'GET' && path === '/v1/analytics/shared-insights/contract') return sendJson(res,200,core.sharedInsightContract());
  if (req.method === 'GET' && path === '/v1/analytics/shared-insights') return sendJson(res,200,core.sharedInsightList({status:url.searchParams.get('status')||'',limit:Number(url.searchParams.get('limit')||200)}));
  if (req.method === 'POST' && path === '/v1/analytics/shared-insights') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.createSharedInsight(body)); }
  if (req.method === 'POST' && /^\/v1\/analytics\/shared-insights\/[^/]+\/events$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.appendSharedInsight(decodeURIComponent(path.split('/').at(-2)),body)); }
  if (req.method === 'POST' && /^\/v1\/analytics\/shared-insights\/[^/]+\/compare$/.test(path)) { const body=await parseBody(req);return sendJson(res,200,core.compareSharedInsight(decodeURIComponent(path.split('/').at(-2)),body)); }
  if (req.method === 'GET' && /^\/v1\/analytics\/shared-insights\/[^/]+$/.test(path)) return sendJson(res,200,core.sharedInsight(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/analytics/local-reports/contract') return sendJson(res,200,core.localReportContract());
  if (req.method === 'GET' && path === '/v1/analytics/local-reports/schedules') return sendJson(res,200,core.localReportSchedules({status:url.searchParams.get('status')||'',limit:Number(url.searchParams.get('limit')||200)}));
  if (req.method === 'POST' && path === '/v1/analytics/local-reports/schedules') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.saveLocalReportSchedule(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/local-reports/runs') return sendJson(res,200,core.localReportRuns({schedule_id:url.searchParams.get('schedule_id')||'',limit:Number(url.searchParams.get('limit')||500)}));
  if (req.method === 'GET' && path === '/v1/analytics/local-reports/due') return sendJson(res,200,core.dueLocalReports({as_of:url.searchParams.get('as_of')||new Date().toISOString()}));
  if (req.method === 'POST' && /^\/v1\/analytics\/local-reports\/schedules\/[^/]+\/(clone|pause|resume|run|missed|authorize-adapter)$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;const parts=path.split('/'),id=decodeURIComponent(parts.at(-2)),action=parts.at(-1),result=action==='clone'?core.cloneLocalReportSchedule(id,body):action==='pause'?core.pauseLocalReportSchedule(id,body):action==='resume'?core.resumeLocalReportSchedule(id,body):action==='run'?core.runLocalReport(id,body):action==='missed'?core.markLocalReportMissed(id,body):core.authorizeLocalReportAdapter(id,body);return sendJson(res,200,result); }
  if (req.method === 'POST' && /^\/v1\/analytics\/local-reports\/runs\/[^/]+\/recover$/.test(path)) { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.recoverLocalReportRun(decodeURIComponent(path.split('/').at(-2)),body)); }
  if (req.method === 'GET' && /^\/v1\/analytics\/local-reports\/schedules\/[^/]+$/.test(path)) return sendJson(res,200,core.localReportSchedule(decodeURIComponent(path.split('/').pop())));
  if (req.method === 'GET' && path === '/v1/analytics/card-multiverse-projection/contract') return sendJson(res,200,core.cardAnalyticsProjectionContract());
  if (req.method === 'GET' && path === '/v1/analytics/card-multiverse-projection/receipts') return sendJson(res,200,core.cardAnalyticsProjectionReceipts());
  if (req.method === 'GET' && path === '/v1/analytics/card-multiverse-projection/runs') return sendJson(res,200,core.cardAnalyticsProjectionRuns());
  if (req.method === 'GET' && path === '/v1/analytics/card-multiverse-projection/quarantine') return sendJson(res,200,core.cardAnalyticsProjectionQuarantine());
  if (req.method === 'POST' && path === '/v1/analytics/card-multiverse-projection/consume') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.consumeCardAnalyticsEvents(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/card-multiverse-projection/backfill') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.backfillCardAnalytics(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/card-multiverse-projection/query-cache') { const body=await parseBody(req);return sendJson(res,200,core.buildCardAnalyticsQueryCache(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/merchandising-recommendation-intelligence') return sendJson(res,200,core.merchandisingRecommendationIntelligence());
  if (req.method === 'GET' && path === '/v1/analytics/peer-horizon') return sendJson(res,200,core.peerHorizon({axis:url.searchParams.get('axis')||'geography',mode:url.searchParams.get('mode')||'absolute',selected_peer_id:url.searchParams.get('selected_peer_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/search-discovery') return sendJson(res,200,core.searchDiscovery());
  if (req.method === 'POST' && path === '/v1/analytics/search-discovery/proposals') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,200,core.searchDiscoveryProposal(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/marketing-creative-performance') return sendJson(res,200,core.marketingCreativePerformance({selected_campaign_id:url.searchParams.get('selected_campaign_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/catalog-digital-shelf') return sendJson(res,200,core.catalogDigitalShelf({selected_product_id:url.searchParams.get('selected_product_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/catalog-digital-shelf/repair-proposals') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'catalog:write',body);if(!authz)return undefined;return sendJson(res,201,core.catalogDigitalShelfRepair(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/seasonal-product-lifecycle') return sendJson(res,200,core.seasonalProductLifecycle({selected_event_id:url.searchParams.get('selected_event_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/scenario-planning-studio') return sendJson(res,200,core.scenarioPlanningStudio({selected_scenario_id:url.searchParams.get('selected_scenario_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/scenario-planning-studio/revisions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'forecast:write',body);if(!authz)return undefined;return sendJson(res,200,core.scenarioPlanningRevision(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/scenario-planning-studio/promotions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'forecast:write',body);if(!authz)return undefined;return sendJson(res,200,core.scenarioPlanningPromotion(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/scenario-planning-studio/rollbacks') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'forecast:write',body);if(!authz)return undefined;return sendJson(res,200,core.scenarioPlanningRollback(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/replenishment-planning') return sendJson(res,200,core.replenishmentPlanning({selected_scenario_id:url.searchParams.get('selected_scenario_id')||'',selected_sku_id:url.searchParams.get('selected_sku_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/replenishment-planning/handoffs') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'purchasing:write',body);if(!authz)return undefined;return sendJson(res,200,core.replenishmentHandoff(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/replenishment-planning/scenario-revisions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'purchasing:write',body);if(!authz)return undefined;return sendJson(res,200,core.replenishmentScenarioRevision(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/working-capital') return sendJson(res,200,core.workingCapital({selected_scenario_id:url.searchParams.get('selected_scenario_id')||'',selected_pool_id:url.searchParams.get('selected_pool_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/supplier-performance') return sendJson(res,200,core.supplierPerformance({selected_supplier_id:url.searchParams.get('selected_supplier_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/action-outcome-learning') return sendJson(res,200,core.actionOutcomeLearning({selected_branch_id:url.searchParams.get('selected_branch_id')||''}));
  if (req.method === 'GET' && path === '/v1/analytics/mission-trajectory') return sendJson(res,200,core.missionTrajectory({selected_id:url.searchParams.get('selected_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/mission-trajectory/target-versions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'forecast:write',body);if(!authz)return undefined;return sendJson(res,200,core.missionTargetVersion(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/watch-oscilloscope') return sendJson(res,200,core.watchOscilloscope({selected_rule_id:url.searchParams.get('selected_rule_id')||'',selected_trigger_id:url.searchParams.get('selected_trigger_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/watch-oscilloscope/previews') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.watchOscilloscopePreview(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/watch-oscilloscope/toggles') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.watchOscilloscopeToggle(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/watch-oscilloscope/false-positives') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.watchOscilloscopeFalsePositive(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/attention-center') return sendJson(res,200,core.attentionCenter({selected_id:url.searchParams.get('selected_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/attention-center/transitions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.attentionTransition(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/attention-center/staged-actions') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.attentionStageAction(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/executive-decision-brief') return sendJson(res,200,core.executiveDecisionBrief({selected_id:url.searchParams.get('selected_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/executive-decision-brief/proposals') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.executiveDecisionProposal(body)); }
  if (req.method === 'POST' && path === '/v1/analytics/executive-decision-brief/triage') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.executiveDecisionTriage(body)); }
  if (req.method === 'GET' && path === '/v1/analytics/data-health-observatory') return sendJson(res,200,core.dataHealthObservatory({selected_id:url.searchParams.get('selected_id')||''}));
  if (req.method === 'POST' && path === '/v1/analytics/data-health-observatory/recovery-proposals') { const body=await parseBody(req);const authz=await enforceScope(req,res,core,'analytics:configure',body);if(!authz)return undefined;return sendJson(res,200,core.dataHealthRecovery(body)); }
  if (req.method === 'POST' && path === '/v1/forecasts/runs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runForecast(body));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/scenarios') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runForecast({ ...body, dryRun: true }));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/actuals') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.importForecastActuals({
      records: body.records || [],
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/quality') {
    return sendJson(res, 200, core.forecastQuality({
      sku: url.searchParams.get('sku') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/assumption-sets') return sendJson(res, 200, core.forecastAssumptionSets(queryObject(url)));
  if (req.method === 'POST' && path === '/v1/forecasts/assumption-sets') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveForecastAssumptionSet(body));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/purchase-orders') return sendJson(res, 200, core.forecastPurchaseOrders(queryObject(url)));
  if (req.method === 'POST' && path === '/v1/forecasts/purchase-orders') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveForecastPurchaseOrder(body));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/overrides') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createForecastOverride(body));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/overrides/revert') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.revertForecastOverride(body));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/subscriber-payload') return sendJson(res, 200, core.forecastSubscriberPayload(queryObject(url)));
  if (req.method === 'POST' && path === '/v1/forecasts/experiments/run') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runForecastExperiment(body));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/experiments') return sendJson(res, 200, core.forecastExperimentation(queryObject(url)));
  if (req.method === 'POST' && path === '/v1/forecasts/experiments/compare') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.compareForecastRuns(body));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/plan-of-record') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.promoteForecastPlan(body));
  }
  if (req.method === 'GET' && path === '/v1/roles') return sendJson(res, 200, core.roles());
  if (req.method === 'GET' && path === '/v1/identities') return sendJson(res, 200, core.identities());
  if (req.method === 'GET' && path === '/v1/permissions') return sendJson(res, 200, core.permissions());
  if (req.method === 'GET' && path === '/v1/audit-events') return sendJson(res, 200, core.auditEvents({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'GET' && path === '/v1/kanban-board') return sendJson(res, 200, core.kanbanBoard());
  if (req.method === 'GET' && path === '/v1/hapa-cards') {
    return sendJson(res, 200, core.hapaCards({
      kind: url.searchParams.get('kind') || '',
      status: url.searchParams.get('status') || '',
      q: url.searchParams.get('q') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/hapa-cards') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createHapaCard(body));
  }
  if (req.method === 'GET' && path === '/v1/hapa-card-placements') {
    return sendJson(res, 200, core.cardPlacements({
      card_id: url.searchParams.get('card_id') || '',
      placement_type: url.searchParams.get('placement_type') || '',
      target_type: url.searchParams.get('target_type') || '',
      target_id: url.searchParams.get('target_id') || '',
      active: url.searchParams.get('active') ?? null,
      limit: Number(url.searchParams.get('limit') || 200)
    }));
  }
  if (req.method === 'POST' && path === '/v1/hapa-card-placements') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.placeHapaCard(body));
  }
  if (req.method === 'GET' && path === '/v1/hapa-processes') {
    return sendJson(res, 200, core.hapaProcesses({
      enabled: url.searchParams.get('enabled') ?? null,
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/hapa-processes') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveHapaProcess(body));
  }
  if (req.method === 'POST' && path === '/v1/hapa-processes/run-due') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runDueHapaProcesses({
      actor: body.actor || 'api_client',
      force: Boolean(body.force)
    }));
  }
  if (req.method === 'GET' && path === '/v1/hapa-decision-context') {
    return sendJson(res, 200, core.decisionContext({
      process_key: url.searchParams.get('process_key') || '',
      subject_type: url.searchParams.get('subject_type') || '',
      subject_id: url.searchParams.get('subject_id') || '',
      role_id: url.searchParams.get('role_id') || '',
      target_domain: url.searchParams.get('target_domain') || ''
    }));
  }
  if (req.method === 'POST' && path === '/v1/hapa-decisions/run') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runHapaDecision(body));
  }
  if (req.method === 'GET' && path === '/v1/hapa-decisions/runs') {
    return sendJson(res, 200, core.hapaDecisionRuns({
      process_key: url.searchParams.get('process_key') || '',
      subject_id: url.searchParams.get('subject_id') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'GET' && path === '/v1/identifiers/resolve') {
    return sendJson(res, 200, core.resolveIdentifier({
      scheme: url.searchParams.get('scheme') || '',
      value: url.searchParams.get('value') || ''
    }));
  }
  if (req.method === 'GET' && path === '/v1/market/prices') {
    return sendJson(res, 200, core.marketPrices({
      sku: url.searchParams.get('sku') || '',
      asin: url.searchParams.get('asin') || '',
      price_type: url.searchParams.get('price_type') || '',
      limit: Number(url.searchParams.get('limit') || 500)
    }));
  }
  if (req.method === 'GET' && (path === '/v1/market/listing' || path === '/v1/market/listings')) {
    return sendJson(res, 200, core.marketListingData({
      sku: url.searchParams.get('sku') || '',
      asin: url.searchParams.get('asin') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/market/retrieve') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, await core.retrieveMarketPrices(body));
  }
  if (req.method === 'POST' && path === '/v1/market/amazon-listing/retrieve') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, await core.retrieveAmazonListing(body));
  }
  if (req.method === 'GET' && path === '/v1/connectors/contracts') return sendJson(res, 200, core.connectorContracts());
  if (req.method === 'POST' && path === '/v1/connectors/validate') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.validateConnectorContracts());
  }
  if (req.method === 'GET' && path === '/v1/performance/reports') {
    return sendJson(res, 200, core.performanceReports({ limit: Number(url.searchParams.get('limit') || 20) }));
  }
  if (req.method === 'POST' && path === '/v1/performance/reports') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runPerformanceCheck({
      sku_target: body.sku_target || body.skuTarget || 100000,
      inventory_event_target: body.inventory_event_target || body.inventoryEventTarget || 1000000,
      measured_skus: body.measured_skus || body.measuredSkus || 1000,
      measured_inventory_events: body.measured_inventory_events || body.measuredInventoryEvents || 5000
    }));
  }
  if (req.method === 'GET' && path === '/v1/schema/migrations') return sendJson(res, 200, core.schemaMigrations({ limit: Number(url.searchParams.get('limit') || 50) }));
  if (req.method === 'POST' && path === '/v1/schema/migrations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.applySchemaMigration({ ...body, actor: body.actor || 'api_client' }));
  }
  if (req.method === 'GET' && path === '/v1/import-review/rows') {
    return sendJson(res, 200, core.importReviewRows({
      batch_id: url.searchParams.get('batch_id') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 200)
    }));
  }
  if (req.method === 'POST' && path === '/v1/import-review') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'supplier:draft', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createBulkImportReview({
      records: body.records || [],
      mappingId: body.mapping_id || body.mappingId || '',
      mapping: body.mapping || null,
      source: body.source || 'api-review',
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'POST' && path === '/v1/import-review/commit') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.commitImportReview({
      batch_id: body.batch_id || body.batchId || '',
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'GET' && path === '/v1/connectors/runs') {
    return sendJson(res, 200, core.connectorRuns({
      connector_id: url.searchParams.get('connector_id') || '',
      limit: Number(url.searchParams.get('limit') || 50)
    }));
  }
  if (req.method === 'POST' && path === '/v1/connectors/run') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runConnectorAdapter({
      connector_id: body.connector_id || body.connectorId || '',
      mode: body.mode || (body.commit ? 'commit' : 'dry_run'),
      actor: body.actor || 'api_client'
    }));
  }
  if (req.method === 'GET' && path === '/v1/identity-sessions') {
    return sendJson(res, 200, core.identitySessions({
      identity_id: url.searchParams.get('identity_id') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/identity-sessions') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createIdentitySession(body));
  }
  if (req.method === 'POST' && path === '/v1/identity-sessions/rotate') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.rotateIdentitySession(body));
  }
  if (req.method === 'GET' && path === '/v1/forecasts/model-comparisons') {
    return sendJson(res, 200, core.forecastComparisons({
      sku: url.searchParams.get('sku') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/forecasts/model-comparisons') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'forecast:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.compareForecastModels(body));
  }
  if (req.method === 'GET' && path === '/v1/market/provider-runs') {
    return sendJson(res, 200, core.marketProviderRuns({
      provider: url.searchParams.get('provider') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/projections/sync') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.syncProjection(body));
  }
  if (req.method === 'GET' && path === '/v1/pricing/scenarios') {
    return sendJson(res, 200, core.pricingScenarios({
      sku: url.searchParams.get('sku') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/pricing/scenarios') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createPricingScenario(body));
  }
  if (req.method === 'GET' && path === '/v1/lifecycle/events') {
    return sendJson(res, 200, core.lifecycleEvents({
      sku: url.searchParams.get('sku') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/lifecycle/events') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.transitionLifecycle(body));
  }
  if (req.method === 'GET' && path === '/v1/publishing/runs') {
    return sendJson(res, 200, core.publishingRuns({
      channel: url.searchParams.get('channel') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/publishing/runs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runPublishing(body));
  }
  if (req.method === 'GET' && path === '/v1/telemetry/registrations') return sendJson(res, 200, core.telemetryRegistrations({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/telemetry/registrations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.registerTelemetry(body));
  }
  if (req.method === 'GET' && path === '/v1/organizations') return sendJson(res, 200, core.organizations({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/organizations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createOrganization(body));
  }
  if (req.method === 'GET' && path === '/v1/inventory/ledger') {
    return sendJson(res, 200, core.inventoryLedger({
      sku: url.searchParams.get('sku') || '',
      facility: url.searchParams.get('facility') || '',
      limit: Number(url.searchParams.get('limit') || 200)
    }));
  }
  if (req.method === 'POST' && path === '/v1/inventory/ledger') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'inventory:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.appendInventoryLedger(body));
  }
  if (req.method === 'GET' && path === '/v1/inventory/reconciliations') {
    return sendJson(res, 200, core.inventoryReconciliations({
      facility: url.searchParams.get('facility') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/inventory/reconciliations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'inventory:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.reconcileInventory(body));
  }
  if (req.method === 'GET' && path === '/v1/quality/rules') return sendJson(res, 200, core.qualityRules({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/quality/rules') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'quality:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveQualityRule(body));
  }
  if (req.method === 'POST' && path === '/v1/quality/evaluate') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'quality:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.evaluateQualityRules(body));
  }
  if (req.method === 'GET' && path === '/v1/quality/work-orders') return sendJson(res, 200, core.qualityWorkOrders({ status: url.searchParams.get('status') || '', limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'GET' && path === '/v1/desktop/packages') return sendJson(res, 200, core.desktopPackages({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/desktop/packages') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createDesktopPackage(body));
  }
  if (req.method === 'GET' && path === '/v1/lineage/exports') return sendJson(res, 200, core.lineageExports({ dataset: url.searchParams.get('dataset') || '', limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/lineage/exports') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createLineageExport(body));
  }
  if (req.method === 'GET' && path === '/v1/retention/policies') return sendJson(res, 200, core.retentionPolicies({ dataset: url.searchParams.get('dataset') || '', limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/retention/policies') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveRetentionPolicy(body));
  }
  if (req.method === 'GET' && path === '/v1/backups') return sendJson(res, 200, core.backupRuns({ limit: Number(url.searchParams.get('limit') || 100) }));
  if (req.method === 'POST' && path === '/v1/backups') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.runBackup(body));
  }
  if (req.method === 'GET' && path === '/v1/review/evidence-bundles') {
    return sendJson(res, 200, core.reviewEvidenceBundles({
      bundle_type: url.searchParams.get('bundle_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/review/evidence-bundles') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createReviewEvidenceBundle(body));
  }
  if (req.method === 'GET' && path === '/v1/events') {
    return sendJson(res, 200, core.eventEnvelopes({
      event_type: url.searchParams.get('event_type') || '',
      object_type: url.searchParams.get('object_type') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/events') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.appendEventEnvelope(body));
  }
  if (req.method === 'GET' && path === '/v1/projection-checkpoints') {
    return sendJson(res, 200, core.projectionCheckpoints({
      consumer: url.searchParams.get('consumer') || '',
      source: url.searchParams.get('source') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/projection-checkpoints') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.saveProjectionCheckpoint(body));
  }
  if (req.method === 'GET' && path === '/v1/credential-refs') {
    return sendJson(res, 200, core.credentialRefs({
      provider: url.searchParams.get('provider') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/credential-refs') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createCredentialRef(body));
  }
  if (req.method === 'GET' && path === '/v1/decision-review-queue') {
    return sendJson(res, 200, core.decisionQueueItems({
      status: url.searchParams.get('status') || '',
      process_key: url.searchParams.get('process_key') || '',
      severity: url.searchParams.get('severity') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/decision-review-queue') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createDecisionQueueItem(body));
  }
  if (req.method === 'POST' && path === '/v1/decision-review-queue/actions') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.reviewDecisionQueueAction(body));
  }
  if (req.method === 'GET' && path === '/v1/trust/attestations') {
    return sendJson(res, 200, core.trustAttestations({
      attestation_type: url.searchParams.get('attestation_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/trust/attestations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createTrustAttestation(body));
  }
  if (req.method === 'GET' && path === '/v1/pilot/runbooks') {
    return sendJson(res, 200, core.pilotRunbooks({
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/pilot/runbooks') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createPilotRunbook(body));
  }
  if (req.method === 'GET' && path === '/v1/release-gates/evaluations') {
    return sendJson(res, 200, core.releaseGateEvaluations({
      gate: url.searchParams.get('gate') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/release-gates/evaluations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.evaluateReleaseGate(body));
  }
  if (req.method === 'GET' && path === '/v1/review/decision-records') {
    return sendJson(res, 200, core.reviewDecisionRecords({
      record_type: url.searchParams.get('record_type') || '',
      status: url.searchParams.get('status') || '',
      owner: url.searchParams.get('owner') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/review/decision-records') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createReviewDecisionRecord(body));
  }
  if (req.method === 'GET' && path === '/v1/pilot/operations') {
    return sendJson(res, 200, core.pilotOperationRecords({
      operation_type: url.searchParams.get('operation_type') || '',
      status: url.searchParams.get('status') || '',
      tenant_id: url.searchParams.get('tenant_id') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/pilot/operations') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createPilotOperationRecord(body));
  }
  if (req.method === 'GET' && path === '/v1/platform/hardening') {
    return sendJson(res, 200, core.platformHardeningRecords({
      check_type: url.searchParams.get('check_type') || '',
      status: url.searchParams.get('status') || '',
      target: url.searchParams.get('target') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/platform/hardening') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createPlatformHardeningRecord(body));
  }
  if (req.method === 'GET' && path === '/v1/agent-governance/records') {
    return sendJson(res, 200, core.agentGovernanceRecords({
      governance_type: url.searchParams.get('governance_type') || '',
      status: url.searchParams.get('status') || '',
      process_key: url.searchParams.get('process_key') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/agent-governance/records') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createAgentGovernanceRecord(body));
  }
  if (req.method === 'GET' && path === '/v1/commercial/readiness') {
    return sendJson(res, 200, core.commercialReadinessRecords({
      record_type: url.searchParams.get('record_type') || '',
      status: url.searchParams.get('status') || '',
      audience: url.searchParams.get('audience') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/commercial/readiness') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    return sendJson(res, 200, core.createCommercialReadinessRecord(body));
  }
  if (req.method === 'GET' && path === '/v1/next-cycle/artifacts') {
    return sendJson(res, 200, core.nextCycleArtifacts({
      phase: url.searchParams.get('phase') || '',
      artifact_type: url.searchParams.get('artifact_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'GET' && path === '/v1/next-cycle/test-runs') {
    return sendJson(res, 200, core.nextCycleTestRuns({
      test_type: url.searchParams.get('test_type') || '',
      status: url.searchParams.get('status') || '',
      limit: Number(url.searchParams.get('limit') || 100)
    }));
  }
  if (req.method === 'POST' && path === '/v1/next-cycle/run') {
    const body = await parseBody(req);
    const authz = await enforceScope(req, res, core, 'catalog:write', body);
    if (!authz) return undefined;
    const result = core.runNextCycle({
      phase: body.phase || 'all',
      actor: body.actor || 'api_client'
    });
    return sendJson(res, result.ok ? 200 : 409, result);
  }
  if (req.method === 'GET' && path === '/v1/ops') return sendJson(res, 200, core.opsOverview());
  if (req.method === 'GET' && path === '/v1/projections') return sendJson(res, 200, core.projections());
  if (req.method === 'GET' && path === '/v1/docs') return sendJson(res, 200, core.docs());

  return sendJson(res, 404, {
    ok: false,
    error_code: 'not_found',
    message: `No route for ${req.method} ${path}`,
    stage: 'routing',
    correlation_id: req.headers['x-correlation-id'] || null
  });
}

function authenticate(req, config, sessions) {
  const header = String(req.headers.authorization || '');
  if (header.startsWith('Bearer ')) {
    const suppliedToken = header.slice('Bearer '.length);
    const credentials = Array.isArray(config.authCredentials) && config.authCredentials.length > 0
      ? config.authCredentials
      : [{ token: config.token, identityId: config.identityId || 'local_operator' }];
    for (const credential of credentials) {
      if (tokensEqual(suppliedToken, credential.token)) {
        return { ok: true, identityId: credential.identityId, method: 'bearer', expiresAt: null };
      }
    }
  }
  const session = sessions.authenticate(req);
  if (session) return { ok: true, identityId: session.identityId, method: 'same_origin_session', expiresAt: session.expiresAt };
  return { ok: false, identityId: null };
}

function authRequired(res, req) {
  return sendJson(res, 401, {
    ok: false,
    error_code: 'unauthorized',
    message: 'Valid bearer credential or same-origin session required.',
    stage: 'auth',
    correlation_id: req.headers['x-correlation-id'] || null
  }, { 'Cache-Control': 'no-store' });
}

function createSessionManager(config) {
  const cookieName = 'hapa_catalog_session';
  const ttlMs = 30 * 60 * 1000;
  const records = new Map();
  const prune = () => {
    const now = Date.now();
    for (const [id, session] of records) if (session.expiresAt <= now) records.delete(id);
  };
  const sessionIdFrom = req => parseCookies(req.headers.cookie || '')[cookieName] || '';
  return {
    issue(req, identityId) {
      prune();
      const existing = records.get(sessionIdFrom(req));
      if (existing && existing.expiresAt > Date.now()) {
        existing.expiresAt = Date.now() + ttlMs;
        return existing;
      }
      const session = {
        id: randomBytes(24).toString('base64url'),
        identityId,
        expiresAt: Date.now() + ttlMs
      };
      records.set(session.id, session);
      return session;
    },
    authenticate(req) {
      prune();
      const session = records.get(sessionIdFrom(req));
      return session && session.expiresAt > Date.now() ? session : null;
    },
    revoke(req) {
      records.delete(sessionIdFrom(req));
    },
    cookie(session) {
      return `${cookieName}=${session.id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(ttlMs / 1000)}`;
    },
    expiredCookie() {
      return `${cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;
    },
    size() {
      prune();
      return records.size;
    },
    loopbackOnly: isLoopbackHost(config.host)
  };
}

function parseCookies(header) {
  const cookies = {};
  for (const item of String(header || '').split(';')) {
    const index = item.indexOf('=');
    if (index <= 0) continue;
    cookies[item.slice(0, index).trim()] = item.slice(index + 1).trim();
  }
  return cookies;
}

function isAllowedBootstrapRequest(req, config) {
  if (!isLoopbackHost(config.host)) return false;
  const hostHeader = String(req.headers.host || '');
  const originHeader = String(req.headers.origin || '');
  const fetchSite = String(req.headers['sec-fetch-site'] || '');
  const intent = String(req.headers['x-hapa-bootstrap'] || '');
  if (!hostHeader || !originHeader || fetchSite !== 'same-origin' || intent !== 'first-party-ui-v1') return false;
  try {
    const origin = new URL(originHeader);
    const expected = new URL(`http://${hostHeader}`);
    return origin.protocol === 'http:'
      && isLoopbackHost(origin.hostname)
      && isLoopbackHost(expected.hostname)
      && origin.origin === expected.origin;
  } catch {
    return false;
  }
}

function isLoopbackHost(host) {
  const normalized = String(host || '').replace(/^\[|\]$/g, '').toLowerCase();
  return normalized === '127.0.0.1' || normalized === '::1' || normalized === 'localhost';
}

function tokensEqual(left, right) {
  const leftBytes = Buffer.from(String(left || ''), 'utf8');
  const rightBytes = Buffer.from(String(right || ''), 'utf8');
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

async function enforceScope(req, res, core, scope, body = {}) {
  const identity = req.hapaAuth?.identityId || '';
  if (!identity) {
    sendJson(res, 401, {
      ok: false,
      error_code: 'unauthorized',
      message: 'Authenticated identity context required.',
      stage: 'authz',
      correlation_id: req.headers['x-correlation-id'] || null
    });
    return null;
  }
  const assertedIdentity = assertedIdentityFrom(req, body);
  const authz = core.authorize(identity, scope);
  if (authz.ok) {
    body.actor = identity;
    body.authenticated_identity = identity;
    delete body.identity;
    return { ...authz, assertedIdentity: assertedIdentity || null };
  }
  core.store.audit({
    actor: identity,
    action: 'auth.denied',
    objectType: 'route',
    objectId: `${req.method} ${req.url}`,
    summary: `Denied ${identity} for ${scope}.`,
    payload: {
      method: req.method,
      path: req.url,
      scope,
      asserted_identity: assertedIdentity && assertedIdentity !== identity ? assertedIdentity : null,
      message: authz.message
    }
  });
  sendJson(res, 403, {
    ok: false,
    error_code: authz.error_code || 'forbidden',
    message: authz.message || `${identity} lacks ${scope}`,
    stage: 'authz',
    identity,
    scope,
    correlation_id: req.headers['x-correlation-id'] || null
  });
  return null;
}

function assertedIdentityFrom(req, body = {}) {
  return String(req.headers['x-hapa-identity'] || body.identity || body.actor || '')
    .trim()
    .slice(0, 128);
}

function queryObject(url) {
  const query = {};
  for (const [key, value] of url.searchParams.entries()) query[key] = value;
  return query;
}

function readHapaProductivityDashboard() {
  if (!existsSync(HAPA_PRODUCTIVITY_DASHBOARD_PATH)) {
    return {
      ok: false,
      error_code: 'productivity_dashboard_unavailable',
      message: 'The local Hapa productivity dashboard artifact is unavailable. Rebuild it before opening this view.',
      refresh_hint: 'Run the productivity dashboard build in its owning workspace.',
      external_writes: 0
    };
  }
  try {
    const payload = JSON.parse(readFileSync(HAPA_PRODUCTIVITY_DASHBOARD_PATH, 'utf8'));
    const totals = payload?.summary?.totals || {};
    const metricIds = ['kanban_tasks_created', 'kanban_tasks_closed', 'kanban_completed_points'];
    const timeline = Object.values((payload.rows || [])
      .filter(row => metricIds.includes(row.metric_id))
      .reduce((groups, row) => {
        const key = `${row.period_month || row.date}:${row.metric_id}`;
        const existing = groups[key] || { period: row.period_month || row.date, metric_id: row.metric_id, value: 0 };
        existing.value += Number(row.value || 0);
        groups[key] = existing;
        return groups;
      }, {}))
      .sort((left, right) => `${left.period}:${left.metric_id}`.localeCompare(`${right.period}:${right.metric_id}`));
    return {
      ok: true,
      contract_id: 'hapa.catalog.productivity-dashboard.v1',
      truth_class: 'source_backed_local_artifact',
      authority_effect: 'none',
      external_writes: 0,
      generated_at: payload.generated_at || null,
      range: { start: payload?.summary?.date_min || null, end: payload?.summary?.date_max || null },
      totals: {
        kanban_tasks_created: Number(totals.kanban_tasks_created || 0),
        kanban_tasks_closed: Number(totals.kanban_tasks_closed || 0),
        kanban_completed_points: Number(totals.kanban_completed_points || 0),
        agentic_ai_spend_usd: Number(totals.agentic_ai_spend_usd || 0),
        ecosystem_apps_snapshot: Number(totals.ecosystem_apps_snapshot || 0)
      },
      timeline,
      source: { artifact: 'hapa-productivity-dashboard/dashboard-data.json', refresh_owner: 'hapa-productivity-metrics-dashboard' }
    };
  } catch (error) {
    return { ok: false, error_code: 'productivity_dashboard_invalid', message: error.message, external_writes: 0 };
  }
}

function serveFileWithin(res, rootDir, requestedPath) {
  try {
    const canonicalRoot = realpathSync(rootDir);
    const candidate = resolve(canonicalRoot, requestedPath || '');
    if (!isWithin(canonicalRoot, candidate) || !existsSync(candidate)) return staticNotFound(res);
    const canonicalFile = realpathSync(candidate);
    if (!isWithin(canonicalRoot, canonicalFile) || !statSync(canonicalFile).isFile()) return staticNotFound(res);
    res.writeHead(200, { 'Content-Type': MIME[extname(canonicalFile)] || 'application/octet-stream' });
    createReadStream(canonicalFile).pipe(res);
    return undefined;
  } catch {
    return staticNotFound(res);
  }
}

function serveStorefrontMedia(req, res, media) {
  try {
    const sourcePath = String(media?.source_path || '');
    if (!sourcePath || !existsSync(sourcePath)) return staticNotFound(res);
    const canonicalFile = realpathSync(sourcePath);
    const stat = statSync(canonicalFile);
    if (!stat.isFile()) return staticNotFound(res);
    const etag = `W/\"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}\"`;
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); res.end(); return undefined; }
    const baseHeaders = {
      'Content-Type': media.mime_type || MIME[extname(canonicalFile).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Content-Length': stat.size,
      'ETag': etag,
      'Last-Modified': stat.mtime.toUTCString(),
      'X-Hapa-Media-Variant': media.variant || 'preview'
    };
    const range = parseSingleRange(req.headers.range, stat.size);
    if (range?.invalid) {
      res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}`, 'Content-Length': 0 });
      res.end();
      return undefined;
    }
    const headers = range ? { ...baseHeaders, 'Content-Range': `bytes ${range.start}-${range.end}/${stat.size}`, 'Content-Length': range.end-range.start+1 } : baseHeaders;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') { res.end(); return undefined; }
    const stream = createReadStream(canonicalFile, range ? { start: range.start, end: range.end } : undefined);
    req.on('aborted', () => stream.destroy());
    stream.on('error', () => { if (!res.headersSent) staticNotFound(res); else res.destroy(); });
    stream.pipe(res);
    return undefined;
  } catch {
    return staticNotFound(res);
  }
}

function parseSingleRange(value, size) {
  if (!value) return null;
  const match = String(value).match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return { invalid: true };
  let start = match[1] ? Number(match[1]) : null;
  let end = match[2] ? Number(match[2]) : null;
  if (start == null && end != null) { start = Math.max(0, size-end); end = size-1; }
  else { start = start ?? 0; end = end == null ? size-1 : Math.min(end,size-1); }
  if (!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||start>=size) return { invalid: true };
  return { start, end };
}

function storefrontStatus(result) {
  if (result?.ok !== false) return 200;
  const code = String(result.error_code || result.error || '');
  if (code.includes('not_found') || code.includes('missing')) return 404;
  if (code.includes('conflict') || code.includes('changed') || code.includes('inventory') || code.includes('allocation')) return 409;
  return 422;
}

function isWithin(rootDir, candidate) {
  return candidate === rootDir || candidate.startsWith(`${rootDir}${sep}`);
}

function staticNotFound(res) {
  return sendJson(res, 404, {
    ok: false,
    error_code: 'file_not_found',
    message: 'Static asset not found.'
  });
}

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(payload, null, 2));
}

function enforceA2AVersion(req, res) {
  const requested = String(req.headers['a2a-version'] || '0.3');
  if (requested !== '1.0') {
    sendJson(res, 400, { error: { code: 'VersionNotSupportedError', message: `A2A version ${requested} is not supported by this interface.`, supportedVersions: ['1.0'] } }, { 'Content-Type': 'application/a2a+json; charset=utf-8', 'A2A-Version': '1.0' });
    return null;
  }
  return { 'Content-Type': 'application/a2a+json; charset=utf-8', 'A2A-Version': '1.0' };
}

async function parseBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function analyticsKind(route){return{'saved-queries':'saved_query',dashboards:'dashboard',watches:'watch'}[route];}
function analyticsAuthorization(req,url,capability){const tenant=url.searchParams.get('tenant_id')||'tenant:hapa',requested=String(url.searchParams.get('permissions')||req.headers['x-hapa-analytics-permissions']||capability).split(',').map(value=>value.trim()).filter(Boolean);return{actor_ref:req.hapaAuth?.identityId||'local_operator',tenant_id:tenant,allowed_tenants:[tenant],permissions:requested,policy_version:'analytics-api-v1'};}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { url } = await startServer();
  console.log(JSON.stringify({ ok: true, url }, null, 2));
}
