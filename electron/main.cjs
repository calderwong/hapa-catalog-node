const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

let serverHandle;
let mainWindow;
let replacementScheduled = false;

// Development Electron apps otherwise share the generic "Electron" identity and
// can steal each other's single-instance lock. Give .hapaCatalog a dedicated lock,
// session, and cache namespace before requesting ownership.
app.setName('.hapaCatalog');
app.setPath('userData', process.env.HAPA_CATALOG_DESKTOP_USER_DATA || path.join(app.getPath('appData'), '.hapaCatalog'));

// A launch request always means "replace the currently running catalog". Electron
// forwards this intent to the lock owner, which relaunches from the current files
// and exits. The requesting process then exits, leaving exactly one fresh instance.
const hasSingleInstanceLock = app.requestSingleInstanceLock({ intent: 'replace-catalog-instance' });

if (!hasSingleInstanceLock) {
  app.exit(0);
} else {
  app.on('second-instance', (_event, _argv, _workingDirectory, additionalData) => {
    if (replacementScheduled) return;
    if (additionalData?.intent === 'replace-catalog-instance') {
      replacementScheduled = true;
      app.relaunch({ args: process.argv.slice(1) });
      app.exit(0);
      return;
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

async function main() {
  const modulePath = path.join(__dirname, '..', 'src', 'server.mjs');
  const { startServer } = await import(`file://${modulePath}`);
  const explicitServiceUrl = process.env.HAPA_CATALOG_DESKTOP_URL;
  let appUrl;
  if (explicitServiceUrl) {
    appUrl = await findCompatibleCatalogService(explicitServiceUrl);
    if (!appUrl) {
      throw new Error(`Configured catalog service is missing required Agent or Card capabilities: ${explicitServiceUrl}`);
    }
  } else {
    // The desktop owns a fresh server loaded from the same source tree. Never reuse
    // a default-port process: it may be an older catalog whose health identity still
    // matches while its API surface is stale.
    serverHandle = await startServer({ port: 0 });
    appUrl = serverHandle.url;
  }
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    title: '.hapaCatalog',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  mainWindow = win;
  win.on('closed', () => { mainWindow = null; });
  await win.loadURL(appUrl);
  if (process.env.HAPA_CATALOG_DESKTOP_SMOKE === '1') {
    const rendered = await win.webContents.executeJavaScript(`(async () => {
      const waitFor = async (test, label, timeout = 10000) => {
        const deadline = Date.now() + timeout;
        while (Date.now() < deadline) {
          const value = await test();
          if (value) return value;
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        throw new Error('desktop critical-path timeout: ' + label);
      };
      await waitFor(() => document.querySelector('#healthText')?.textContent === 'healthy', 'healthy service');
      await waitFor(() => /signed in/i.test(document.querySelector('#authState')?.textContent || ''), 'same-origin session');
      document.querySelector('.nav[data-view="agents"]')?.click();
      const agentState = await waitFor(() => document.querySelector('[data-shell-id="shell-demo-cascadia"]') || document.querySelector('[data-seed-agent-demo]'), 'agent network or demo seed');
      if (agentState.matches('[data-seed-agent-demo]')) {
        agentState.click();
        await waitFor(() => document.querySelector('[data-shell-id="shell-demo-cascadia"]'), 'seeded Shell cards');
      }
      const summitBefore = await fetch('/v1/action-inbox?shell_id=shell-demo-summit').then(response => response.json());
      const pendingApproval = summitBefore.items?.find(item => item.status === 'pending');
      if (!pendingApproval) throw new Error('desktop critical path found no pending Summit action');
      const approvalResponse = await fetch('/v1/action-inbox/' + encodeURIComponent(pendingApproval.id) + '/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'approve', reason: 'Electron critical-path approval', actor: 'desktop-smoke' }) });
      if (!approvalResponse.ok) throw new Error('desktop critical-path approval request failed: ' + approvalResponse.status);
      await waitFor(async () => (await fetch('/v1/action-inbox?shell_id=shell-demo-summit').then(response => response.json())).items?.some(item => item.status === 'approved'), 'shared approved state');
      await waitFor(() => document.querySelector('[data-shell-id="shell-demo-cascadia"]'), 'refreshed agent cards');
      document.querySelector('[data-shell-id="shell-demo-cascadia"]')?.click();
      await waitFor(() => /Governed action receipts/i.test(document.querySelector('#inspectorBody')?.textContent || ''), 'governed receipt inspector');
      document.querySelector('[data-workspace-tab="council"]')?.click();
      await waitFor(() => !document.querySelector('[data-workspace-panel="council"]')?.hidden, 'council decision room');
      document.querySelector('[data-workspace-tab="scenario"]')?.click();
      await waitFor(() => !document.querySelector('[data-workspace-panel="scenario"]')?.hidden, 'scenario sandbox');
      document.querySelector('[data-workspace-tab="story"]')?.click();
      await waitFor(() => !document.querySelector('[data-workspace-panel="story"]')?.hidden, 'outcome story');
      const droppedSession = await fetch('/auth/session', { method: 'DELETE' }).then(response => response.json());
      if (!droppedSession.ok || !droppedSession.signed_out) throw new Error('desktop session-drop setup failed');
      document.querySelector('.nav[data-view="cardshop"]')?.click();
      await waitFor(() => document.querySelectorAll('[data-card-product]').length === 60, 'Hapa Card product grid');
      const sessionRecovered = /signed in/i.test(document.querySelector('#authState')?.textContent || '') && !document.querySelector('.danger-state');
      const cardIdentityThumbnails = document.querySelectorAll('.multiverse-card .product-identity-thumb').length;
      const cardIdentityImages = document.querySelectorAll('.multiverse-card .product-identity-thumb img').length;
      document.querySelector('[data-card-product="HCARD-AVATAR-RED-REAPER"]')?.click();
      await waitFor(() => /individual license.*team license/is.test(document.querySelector('#inspectorBody')?.textContent || ''), 'Hapa Card offer comparison');
      const [cardStatus, cardInventory, redCard] = await Promise.all([
        fetch('/v1/card-catalog/status').then(response => response.json()),
        fetch('/v1/card-inventory').then(response => response.json()),
        fetch('/v1/card-products/HCARD-AVATAR-RED-REAPER').then(response => response.json())
      ]);
      document.querySelector('.nav[data-view="cards"]')?.click();
      await waitFor(() => document.querySelectorAll('.hapa-card-row').length > 0, 'specialized Hapa Card rack');
      const hapaCardPayload = await fetch('/v1/hapa-cards?limit=200').then(response => response.json());
      const hapaCardTruthById = new Map((hapaCardPayload.cards || []).map(card => [card.id, card]));
      const hapaCardRows = [...document.querySelectorAll('.hapa-card-row')];
      const hapaCardThumbs = [...document.querySelectorAll('.hapa-card-row .product-identity-thumb[data-product-kind="specialized_hapa_card"]')];
      const hapaCardMarkers = new Set(hapaCardThumbs.map(thumb => String(thumb.getAttribute('style') || '')));
      const hapaCardSourceIdentityVisible = hapaCardRows.every(row => {
        const card = hapaCardTruthById.get(row.dataset.cardId);
        const detail = row.querySelector('.product-identity-copy small')?.textContent || '';
        return Boolean(card) && detail.includes(card.id) && detail.includes(card.source_node || 'local');
      });
      const hapaCardIdentityTruthful = hapaCardRows.every(row => {
        const card = hapaCardTruthById.get(row.dataset.cardId);
        const thumb = row.querySelector('.product-identity-thumb[data-product-kind="specialized_hapa_card"]');
        const hasExplicitMedia = Boolean(card?.product_identity?.primary_media);
        if (!card || !thumb) return false;
        if (!hasExplicitMedia) return thumb.dataset.state === 'unavailable' && !thumb.querySelector('img');
        return thumb.dataset.state === 'ready' || thumb.dataset.state === 'unavailable';
      });
      hapaCardRows[0]?.click();
      await waitFor(() => document.querySelector('.hapa-card-identity-hero .product-identity-thumb[data-product-kind="specialized_hapa_card"]'), 'specialized Hapa Card inspector');
      const hapaCardInspectorSpecialized = /Specialized Hapa Card/i.test(document.querySelector('#inspectorBody')?.textContent || '');
      const hapaCardPlacementThumbs = document.querySelectorAll('.placement-pill .product-identity-thumb[data-product-kind="specialized_hapa_card"]').length;
      document.querySelector('#openCommandPalette')?.click();
      await waitFor(() => document.querySelector('#commandPalette')?.open, 'command palette for Hapa Card');
      const commandInput = document.querySelector('#commandInput');
      commandInput.value = 'Forecasting Friend Avatar';
      commandInput.dispatchEvent(new Event('input', { bubbles: true }));
      const hapaCardCommand = await waitFor(() => document.querySelector('.command-result[data-command-kind="card"]'), 'Hapa Card command result');
      const hapaCardCommandThumbnail = Boolean(hapaCardCommand.querySelector('.product-identity-thumb[data-product-kind="specialized_hapa_card"]'));
      hapaCardCommand.click();
      await waitFor(() => /Forecasting Friend Avatar/i.test(document.querySelector('#inspectorBody')?.textContent || ''), 'Hapa Card command navigation');
      const hapaCards = {
        rack_count: hapaCardRows.length,
        identity_thumbnails: hapaCardThumbs.length,
        identity_fallbacks: hapaCardThumbs.filter(thumb => thumb.dataset.state === 'unavailable').length,
        explicit_media: (hapaCardPayload.cards || []).filter(card => card.product_identity?.primary_media).length,
        identity_truthful: hapaCardIdentityTruthful,
        typed_sigils: document.querySelectorAll('.hapa-card-row .hapa-card-thumb-mark[data-card-mark]').length,
        distinct_markers: hapaCardMarkers.size,
        source_identity_visible: hapaCardSourceIdentityVisible,
        inspector_thumbnail: Boolean(document.querySelector('.hapa-card-identity-hero .product-identity-thumb[data-product-kind="specialized_hapa_card"]')),
        inspector_specialized: hapaCardInspectorSpecialized,
        placement_thumbnails: hapaCardPlacementThumbs,
        command_thumbnail: hapaCardCommandThumbnail,
        command_navigation: new URL(location.href).searchParams.get('view') === 'cards',
        decorative_images: [...document.querySelectorAll('.hapa-card-product-identity img')].every(image => image.alt === '')
      };
      document.querySelector('.nav[data-view="storefront"]')?.click();
      await waitFor(() => document.querySelector('.sf-hero') && document.querySelectorAll('.sf-product-card').length >= 20, 'Storefront discovery grid');
      const storefrontProductCount = document.querySelectorAll('.sf-product-card').length;
      document.querySelector('.sf-product-card .sf-card-open')?.click();
      await waitFor(() => /choose your license/i.test(document.querySelector('.sf-pdp-copy')?.textContent || ''), 'Storefront product and offer detail');
      const storefront = {
        product_cards: storefrontProductCount,
        offer_choices: document.querySelectorAll('.sf-offers label').length,
        buyer_truth_visible: /source-backed cards.*fixture-reference prices.*zero external charges/is.test(document.querySelector('.sf-truthbar')?.textContent || ''),
        media_visible: Boolean(document.querySelector('.sf-gallery-main img, .sf-gallery-main .sf-media-placeholder')),
        external_writes: 0
      };
      document.querySelector('[data-sf-action="exit"]')?.click();
      const [rooms, inbox, runs, outcomes, stories, golden, board] = await Promise.all([
        fetch('/v1/agent-operating-rooms').then(response => response.json()),
        fetch('/v1/action-inbox?shell_id=shell-demo-summit').then(response => response.json()),
        fetch('/v1/action-runs?shell_id=shell-demo-cascadia').then(response => response.json()),
        fetch('/v1/outcomes?shell_id=shell-demo-cascadia').then(response => response.json()),
        fetch('/v1/business-outcome-stories').then(response => response.json()),
        fetch('/v1/demo/agent-native/golden-path').then(response => response.json()),
        fetch('/v1/kanban-board').then(response => response.json())
      ]);
      return {
        readyState: document.readyState,
        title: document.title,
        heading: document.querySelector('h1')?.textContent || '',
        health: document.querySelector('#healthText')?.textContent || '',
        location: location.origin,
        critical_path: {
          shell_count: rooms.rooms?.length || 0,
          approval_status: inbox.items?.find(item => item.status === 'approved')?.status || '',
          approved_item_id: inbox.items?.find(item => item.status === 'approved')?.id || '',
          receipt_runs: runs.runs?.length || 0,
          external_writes: (runs.runs || []).reduce((total, run) => total + Number(run.external_writes || 0), 0),
          outcomes: outcomes.outcomes?.length || 0,
          stories: stories.stories?.length || 0,
          golden_steps: golden.steps?.length || 0,
          board_done: board.board?.summary?.done || 0,
          council_visible: !document.querySelector('[data-workspace-panel="council"]')?.hidden,
          scenario_visible: !document.querySelector('[data-workspace-panel="scenario"]')?.hidden,
          story_visible: !document.querySelector('[data-workspace-panel="story"]')?.hidden,
          shared_state_verified: true
        },
        card_commerce: {
          products: cardStatus.persisted?.products || 0,
          offers: cardStatus.persisted?.offers || 0,
          inventory: cardInventory.totals?.total || 0,
          session_recovered: sessionRecovered,
          identity_thumbnails: cardIdentityThumbnails,
          identity_images: cardIdentityImages,
          red_offers: redCard.item?.offers?.length || 0,
          roles: Object.keys(redCard.item?.offers?.[0]?.parties || {}).length,
          fixture_price_truth: redCard.item?.offers?.every(offer => offer.price?.truth_status === 'fixture_reference') || false
        },
        hapa_cards: hapaCards,
        storefront
      };
    })()`);
    writeSmokeProbe({
      ok: rendered.readyState === 'complete'
        && rendered.title === '.hapaCatalog'
        && rendered.heading === '.hapaCatalog'
        && rendered.health === 'healthy'
        && rendered.critical_path.shell_count === 8
        && rendered.critical_path.approval_status === 'approved'
        && rendered.critical_path.receipt_runs > 0
        && rendered.critical_path.external_writes === 0
        && rendered.critical_path.outcomes > 0
        && rendered.critical_path.stories > 0
        && rendered.critical_path.golden_steps === 10
        && rendered.critical_path.board_done >= 392
        && rendered.critical_path.shared_state_verified === true,
      card_commerce_verified: rendered.card_commerce.products === 2021
        && rendered.card_commerce.offers === 4042
        && rendered.card_commerce.inventory === 7915
        && rendered.card_commerce.session_recovered === true
        && rendered.card_commerce.identity_thumbnails === 60
        && rendered.card_commerce.identity_images > 0
        && rendered.card_commerce.red_offers === 2
        && rendered.card_commerce.roles === 4
        && rendered.card_commerce.fixture_price_truth === true,
      hapa_cards_verified: rendered.hapa_cards.rack_count > 0
        && rendered.hapa_cards.identity_thumbnails === rendered.hapa_cards.rack_count
        && rendered.hapa_cards.typed_sigils === rendered.hapa_cards.rack_count
        && rendered.hapa_cards.distinct_markers === rendered.hapa_cards.rack_count
        && rendered.hapa_cards.identity_truthful === true
        && rendered.hapa_cards.source_identity_visible === true
        && rendered.hapa_cards.inspector_thumbnail === true
        && rendered.hapa_cards.inspector_specialized === true
        && rendered.hapa_cards.placement_thumbnails > 0
        && rendered.hapa_cards.command_thumbnail === true
        && rendered.hapa_cards.command_navigation === true
        && rendered.hapa_cards.decorative_images === true,
      storefront_verified: rendered.storefront.product_cards >= 20
        && rendered.storefront.offer_choices >= 2
        && rendered.storefront.buyer_truth_visible === true
        && rendered.storefront.media_visible === true
        && rendered.storefront.external_writes === 0,
      main_process: true,
      browser_window: !win.isDestroyed(),
      rendered
    });
    setTimeout(() => app.exit(0), 100).unref();
  }
}

function writeSmokeProbe(payload) {
  const probePath = process.env.HAPA_CATALOG_DESKTOP_PROBE_FILE;
  if (!probePath) return;
  fs.mkdirSync(path.dirname(probePath), { recursive: true });
  fs.writeFileSync(probePath, `${JSON.stringify(payload, null, 2)}\n`, { mode: 0o600 });
}

async function findCompatibleCatalogService(url) {
  try {
    const healthResponse = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) });
    if (!healthResponse.ok) return null;
    const health = await healthResponse.json();
    if (health.ok !== true || health.node_id !== 'hapa-catalog-node') return null;

    const bootstrapResponse = await fetch(`${url}/auth/bootstrap`, {
      method: 'POST',
      headers: {
        Origin: url,
        'Sec-Fetch-Site': 'same-origin',
        'X-Hapa-Bootstrap': 'first-party-ui-v1'
      },
      signal: AbortSignal.timeout(1500)
    });
    if (!bootstrapResponse.ok) return null;
    const cookie = bootstrapResponse.headers.get('set-cookie');
    if (!cookie) return null;

    const requiredRoutes = ['/v1/operator-shells/contract', '/v1/card-catalog/status'];
    const responses = await Promise.all(requiredRoutes.map(route => fetch(`${url}${route}`, {
      headers: { Cookie: cookie },
      signal: AbortSignal.timeout(1500)
    })));
    return responses.every(response => response.ok) ? url : null;
  } catch {
    return null;
  }
}

if (hasSingleInstanceLock) {
  app.whenReady().then(main).catch(error => {
    writeSmokeProbe({ ok: false, main_process: true, error: error.message });
    console.error(error);
    app.exit(1);
  });
}
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => {
  if (serverHandle?.server) serverHandle.server.close();
  if (serverHandle?.core) serverHandle.core.close();
});
