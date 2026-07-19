const MANAGEMENT_CONTEXT_STORAGE_KEY = 'hapaCatalogManagementContext.v1';
const MANAGEMENT_WORKSPACES_STORAGE_KEY = 'hapaCatalogWorkspaces.v1';
const STOREFRONT_SESSION_STORAGE_KEY = 'hapaCatalogStorefrontSession.v1';
const STOREFRONT_PREFERENCES_STORAGE_KEY = 'hapaCatalogStorefrontPreferences.v2';
const STOREFRONT_DECK_STORAGE_KEY = 'hapaCatalogStorefrontDeck.v2';
const STOREFRONT_ROOM_MEMORY_KEY = 'hapaCatalogStorefrontRoomMemory.v1';
const STOREFRONT_MOBILE_DENSITY_KEY = 'hapaCatalogStorefrontMobileDensity.v1';
const STOREFRONT_EQUIP_STORAGE_KEY = 'hapaCatalogAvatarEquipProposal.v1';
const EXPLICIT_SIGN_OUT_STORAGE_KEY = 'hapaCatalogExplicitSignOut.v1';
const STOREFRONT_UNIVERSES=Object.freeze([
  {id:'avatars',label:'Avatars',category:'avatars',source:'Avatar Builder',mode:'commerce projection'},
  {id:'items-relics',label:'Items / Relics',category:'artifacts_and_world',source:'Dev Proto + Item',mode:'mixed projection'},
  {id:'scenes-worlds',label:'Scenes / Worlds',query:'scene world',source:'Scene / World',mode:'source-only'},
  {id:'tarot',label:'Tarot',query:'tarot',source:'Avatar Builder Tarot',mode:'source-only'},
  {id:'hell-week',label:'Hell Week',source_family:'hapa_dev_proto',source:'Dev Proto Wiki + SQLite',mode:'mixed projection'},
  {id:'protocols',label:'Protocols',category:'protocols',source:'Dev Proto',mode:'commerce projection'},
  {id:'skills',label:'Skills',query:'skill',source:'Dev Proto',mode:'source-aware search'},
  {id:'nodes',label:'Nodes',category:'nodes',source:'Dev Proto',mode:'commerce projection'},
  {id:'quests',label:'Quests',category:'quests_and_missions',source:'Dev Proto',mode:'commerce projection'},
  {id:'songs',label:'Songs',query:'song',source:'Avatar Builder Song',mode:'source-only'},
  {id:'sets-decks',label:'Sets / Decks',query:'deck set',source:'Source sets + buyer Decks',mode:'composition links'}
]);
const HAPA_CATALOG_GUIDE_SECTIONS=Object.freeze([
  {id:'start',number:'01',title:'Start here',summary:'Learn the shell, choose a perspective, and take a safe first tour.',keywords:'orientation role perspective shell navigation search command palette',view:'items',launchLabel:'Open catalog',steps:['Choose Executive, Operator, Agent, or Evidence perspective.','Use the left rail for major work areas and the top context controls for scope.','Select any record to keep its evidence dossier visible while you explore.'],facts:['Local-first desktop and web experience','Stable URLs preserve the active view','Perspective changes presentation, never authority']},
  {id:'card-model',number:'02',title:'Understand a Hapa Card',summary:'Read identity, type, source, lineage, media, commerce, composition, and ownership as separate layers.',keywords:'schema avatar item scene tarot hell week lineage parent child forging asset media provenance canon',view:'cardshop',launchLabel:'Explore Cards',steps:['Start with semantic type and source family—not artwork alone.','Open lineage to see parents, derivatives, forge events, and source evidence.','Compare source truth with commerce projections and buyer-owned state.'],facts:['Avatar, Item, Scene, Tarot, Skill, Node, Quest, Protocol, Song, and Set forms','Base identity remains distinct from offers and inventory','Missing evidence is shown as unknown, never invented']},
  {id:'storefront',number:'03',title:'Browse the Storefront',summary:'Move through the multiverse by universe, collection, source, form, relationship, and merchandising story.',keywords:'shop storefront discover browse universes collection compare dossier merchandising featured search taxonomy',view:'storefront',launchLabel:'Enter Storefront',steps:['Enter through a universe portal or a featured merchandising module.','Filter by source, schema, form, canon, relationship, media, or commerce state.','Open a card dossier, then compare candidates without losing browse context.'],facts:['Eleven source-aware universes','Featured rooms explain why an item is highlighted','Visual, narrative, table, JSON, and explain views share one identity']},
  {id:'build',number:'04',title:'Build a Deck or Equip an Avatar',summary:'Compose named decks and reversible equip proposals with compatibility guidance.',keywords:'deck builder equip avatar hardpoint slot compatibility loadout recipe forge composition',view:'storefront',launchLabel:'Open builders',steps:['Add discoveries to a named Deck and organize them by zone.','Choose an Avatar, then test Items or Skills against declared hardpoints.','Review conflicts, capacity, lineage, and evidence before saving a proposal.'],facts:['Deck membership never mutates source Cards','Equip is a proposal until explicitly accepted','Recipes preserve inputs, outputs, and forge history']},
  {id:'commerce',number:'05',title:'Purchase and Own',summary:'Follow offer, cart, checkout, receipt, entitlement, and owned-edition state without collapsing them.',keywords:'offer price inventory cart checkout receipt entitlement owned edition purchase commerce',view:'storefront',launchLabel:'Shop offers',steps:['Confirm the offer, seller, price, availability, and truth class.','Review cart and checkout boundaries before committing.','Use Owned to inspect receipts, entitlements, editions, and related discoveries.'],facts:['Card identity is not an offer','Checkout is explicit and reversible until commit','Receipts and entitlements retain evidence references']},
  {id:'catalog-ops',number:'06',title:'Operate the Catalog',summary:'Import sources, reconcile identity, manage inventory, and resolve quality exceptions.',keywords:'operator items workbench source import inventory quality reconciliation sku projection',view:'workbench',launchLabel:'Open Workbench',steps:['Register or refresh a source in Workbench.','Review projections and identity matches before publishing them.','Resolve inventory and quality exceptions from their evidence, not appearance.'],facts:['Source records remain attributable','Projection status is visible','Runtime data stays outside version control']},
  {id:'planning',number:'07',title:'Plan Demand and Supply',summary:'Compare actuals, forecast, plan, target, and scenarios while preserving their distinct meanings.',keywords:'forecast demand supply scenario plan actual target replenishment market inventory',view:'forecasts',launchLabel:'Open Forecasts',steps:['Select the item and time grain.','Compare actual, forecast, plan, and target series.','Inspect assumptions and evidence before acting on a scenario.'],facts:['Scenario results are labeled, not presented as facts','Forecast runs retain generated-as-of time','Replenishment decisions remain reviewable']},
  {id:'analytics',number:'08',title:'Analyze and Explain',summary:'Use governed metrics, safe semantic queries, watches, reports, and evidence descent.',keywords:'analytics control tower metrics query studio watches reports drill evidence explain read only',view:'control-tower',launchLabel:'Open Control Tower',steps:['Start with the Control Tower question that needs attention.','Descend from outcome to metric, record, and immutable evidence.','Compile queries in Query Studio and inspect the plan before data moves.'],facts:['Analytics begins read-only','Metric definitions carry units, grain, owner, and lineage','Query Studio accepts governed tokens, not arbitrary SQL']},
  {id:'agents-governance',number:'09',title:'Agents, Identity, and Governance',summary:'Understand named capabilities, scopes, providers, authority, handoffs, and audit evidence.',keywords:'agent governance authority identity provider scope capability handoff audit permission',view:'agents',launchLabel:'Open Agents',steps:['Inspect the agent identity and capability Card.','Confirm scope, provider, authority ceiling, and required evidence.','Escalate or hand off when the requested action exceeds authority.'],facts:['Presentation context never grants permission','External writes require explicit authority','Every consequential action should produce evidence']},
  {id:'health-safety',number:'10',title:'Health, Privacy, and Recovery',summary:'Check freshness, degraded states, privacy boundaries, accessibility, and recovery paths.',keywords:'health privacy safety accessibility keyboard recovery reconnect session stale offline error data health troubleshooting',view:'data-health',launchLabel:'Open Data Health',steps:['Check health and freshness before trusting an operational result.','Let the shared recovery protocol reconnect an expired local session, or use Reconnect when automatic recovery cannot complete.','Keep secrets and runtime state out of screenshots, exports, and version control.'],facts:['Loopback-only service by default','Dropped sessions recover once without fabricating empty results','Explicit Sign Out always requires explicit Reconnect','Keyboard and reduced-motion operation supported','Unknown and unavailable are explicit states']}
]);
const VIEW_NODE_LABELS = {
  'control-tower': 'Analytics · Control Tower',
  'hapa-productivity': 'Analytics · Hapa Productivity',
  'query-studio': 'Analytics · Query Studio',
  'metric-library': 'Analytics · Metric Library',
  watches: 'Analytics · Watches',
  reports: 'Analytics · Reports',
  'data-health': 'Analytics · Data Health',
  agents: 'Governance · Agents',
  board: 'Now · Board',
  items: 'Catalog · Products',
  cardshop: 'Catalog · Hapa Cards',
  storefront: 'Storefront · Hapa Cards',
  inventory: 'Inventory',
  forecasts: 'Demand · Forecasts',
  market: 'Demand · Market',
  workbench: 'Setup · Sources',
  quality: 'Evidence · Quality',
  ops: 'Evidence · Node Health',
  governance: 'Governance · Identity',
  cards: 'Governance · Capabilities',
  audit: 'Evidence · Audit',
  guide: 'Help · Feature Guide'
};

const PERSPECTIVE_CONFIG = {
  executive: {
    label: 'Executive',
    mission: 'See outcomes, constraints, capital, and accountable owners.',
    scope: 'Outcome panorama · exception-led · decision density'
  },
  operator: {
    label: 'Operator',
    mission: 'Understand the business from the bottom up.',
    scope: 'Objects · queues · actions · operating evidence'
  },
  agent: {
    label: 'Agent',
    mission: 'Coordinate named capabilities within explicit authority.',
    scope: 'Inputs · tools · confidence · next action · escalation'
  },
  evidence: {
    label: 'Evidence',
    mission: 'Trace every claim through provenance, receipts, and outcomes.',
    scope: 'Truth class · lineage · timestamp · authority · replay'
  }
};

function localJson(key, fallback) {
  try { const value=JSON.parse(localStorage.getItem(key)||'null'); return value && typeof value==='object' ? value : fallback; } catch { return fallback; }
}

function loadManagementContext() {
  const fallback = {
    perspective: 'operator',
    role: 'blended',
    activeView: 'items',
    sphere: 'All business',
    scenario: 'Canonical',
    truth: 'All truth classes',
    density: 'comfortable',
    lastSyncedAt: null
  };
  try {
    const stored = JSON.parse(localStorage.getItem(MANAGEMENT_CONTEXT_STORAGE_KEY) || 'null');
    const safeStored = stored && typeof stored === 'object' ? stored : {};
    const urlView = new URLSearchParams(location.search).get('view');
    const activeViewCandidate = urlView || safeStored.activeView;
    const activeView = Object.hasOwn(VIEW_NODE_LABELS, activeViewCandidate) ? activeViewCandidate : fallback.activeView;
    const urlPerspective = new URLSearchParams(location.search).get('perspective');
    const candidatePerspective = urlPerspective || safeStored.perspective;
    const perspective = Object.hasOwn(PERSPECTIVE_CONFIG, candidatePerspective) ? candidatePerspective : fallback.perspective;
    const role = new URLSearchParams(location.search).get('role') || safeStored.role || fallback.role;
    const workspaceId = new URLSearchParams(location.search).get('workspace');
    const workspaces = JSON.parse(localStorage.getItem(MANAGEMENT_WORKSPACES_STORAGE_KEY) || '[]');
    const workspace = workspaces.find(item => item.id === workspaceId);
    return { ...fallback, ...safeStored, ...(workspace?.context || {}), activeView: workspace?.context?.activeView || activeView, perspective: workspace?.context?.perspective || perspective, role: workspace?.context?.role || role };
  } catch {
    return fallback;
  }
}

const initialManagementContext = loadManagementContext();
const CARD_MULTIVERSE_AXES=['source','schema_kind','semantic_type','canon','formation','run','collection','hardpoint','relationship','history','media_role','commerce_state'];
const initialCardMultiverseParams=new URLSearchParams(location.search);

const state = {
  auth: { status: 'connecting', identity: '', expiresAt: null, message: 'Establishing local session.' },
  health: { status: 'checking', online: true },
  view: initialManagementContext.activeView,
  managementContext: initialManagementContext,
  filters: {
    category: '',
    brand: '',
    status: ''
  },
  items: [],
  cardCatalog: null,
  cardCatalogFilters: { query: initialCardMultiverseParams.get('q')||'', source_family: '', category: '', media_type: '', stock_state: '', group_id: '' },
  cardMultiverse: null,
  cardMultiverseFilters: Object.fromEntries(CARD_MULTIVERSE_AXES.map(axis=>[axis,initialCardMultiverseParams.get(axis)||''])),
  cardMultiverseView: initialCardMultiverseParams.get('card_view')==='list'?'list':'grid',
  cardMultiverseRepresentation: 'visual',
  board: null,
  market: null,
  workbench: null,
  quality: null,
  ops: null,
  agentNetwork: null,
  analyticsNavigation: null,
  analyticsContext: null,
  performanceDrill: null,
  metricRegistry: null,
  metricFilters: { q:'', domain:'', owner:'', lifecycle:'', sensitivity:'', certification:'' },
  metricRepresentation: 'visual',
  metricLifecyclePreview: null,
  semanticQueryPlan: null,
  semanticQueryError: null,
  semanticPlanStage: 'authorize',
  semanticPlanRepresentation: 'visual',
  analyticsRoutePreview: '',
  analyticsDrillCursor: 0,
  hapaProductivityDashboard: null,
  activeFlowStage: 'learning',
  forecastDashboard: null,
  forecastExperimentation: null,
  inventoryCockpit: null,
  inventoryCockpitFilter: 'all',
  forecastWindow: { offset: 0, size: 40 },
  forecastFilters: {
    granularity: 'sku',
    increment: 'weeks',
    sort_by: 'supply_time_units',
    sort_direction: 'asc',
    supply_logic: 'and',
    in_stock: '',
    on_order: ''
  },
  hapaCards: null,
  activeCardId: '',
  dragCardId: '',
  selected: null
};

let automaticSessionRecoveryEnabled = sessionStorage.getItem(EXPLICIT_SIGN_OUT_STORAGE_KEY) !== '1';
let sessionBootstrapPromise = null;
let authIntentGeneration = 0;

state.storefront = {
  sessionKey: localStorage.getItem(STOREFRONT_SESSION_STORAGE_KEY) || `buyer-${crypto.randomUUID()}`,
  catalog: null,
  session: null,
  recommendations: [],
  suggestions: null,
  product: null,
  selectedMediaIndex: 0,
  mediaFilter: 'all',
  theaterOpen: false,
  collection: new URLSearchParams(location.search).get('collection') || '',
  universe: new URLSearchParams(location.search).get('universe') || '',
  browseMode: localStorage.getItem('hapaCatalogStorefrontBrowseMode.v2') || 'atelier',
  roomDensity: localStorage.getItem('hapaCatalogStorefrontRoomDensity.v1') || 'comfortable',
  roomMemory: localJson(STOREFRONT_ROOM_MEMORY_KEY, {}),
  mobileDensity: localStorage.getItem(STOREFRONT_MOBILE_DENSITY_KEY) || 'single',
  mobileFilterOpen: false,
  mobileSelectedProductId: '',
  mobileDockMessage: '',
  mobileRepresentation: 'visual',
  outcomeImpressions: new Set(),
  deck: localJson(STOREFRONT_DECK_STORAGE_KEY, []),
  deckPayload: null,
  selectedDeckId: new URLSearchParams(location.search).get('deck_id')||'',
  deckRepresentation: 'visual',
  deckComparison: null,
  deckGoal: localStorage.getItem('hapaCatalogCapabilityDeckGoal.v1')||'Build a balanced Hapa capability circuit',
  deckSelectedEntryId: '',
  equipAvatarId: '',
  equipPlacements: localJson(STOREFRONT_EQUIP_STORAGE_KEY, {}).placements || [],
  equipSelectedCardId: '',
  equipRepresentation: 'visual',
  equipExport: null,
  recipeSelectedId: 'foundation-nine',
  recipeSelectedSlot: '',
  recipeOverrides: {},
  recipeRepresentation: 'visual',
  buildCompareMode: 'deck_deck',
  buildCompareFilter: 'all',
  buildCompareSelectedRow: '',
  buildCompareSelectedLines: [],
  buildCompareRepresentation: 'visual',
  ownedVault: null,
  ownedFilter: 'all',
  ownedSelectedId: '',
  ownedRepresentation: 'visual',
  ownedEditionCompare: false,
  ownedManifestOffset: 0,
  sourceReveals: null,
  convergencePortal: null,
  convergenceLoading: false,
  convergenceCardId: new URLSearchParams(location.search).get('stargate') || '',
  convergenceRevision: Number(new URLSearchParams(location.search).get('revision') || 0),
  convergenceStep: 0,
  convergencePlaying: false,
  convergenceView: 'dossier',
  merchandisingOutcomes: null,
  outcomeFilter: {strategy_id:'',source_family:'',truth_class:''},
  outcomeSelectedId: '',
  outcomeRepresentation: 'visual',
  revealSelectedId: 'hell-week-forge',
  revealStep: 0,
  revealPlaying: false,
  revealRepresentation: 'visual',
  constellation: null,
  atlasOverlay: false,
  atlasSelectedId: '',
  atlasTrail: [],
  atlasTrailCursor: -1,
  atlasRepresentation: 'graph',
  atlasEdgeFamily: 'all',
  hydrated: { wishlist: [], recent: [], owned: [], deck: [], equip: [], buildCompare: [], reveal: [] },
  preferences: { muted: true, autoplayPreviews: true, captions: true, reduceData: false, quality: 'auto', ...localJson(STOREFRONT_PREFERENCES_STORAGE_KEY, {}) },
  screen: ['home','motion','reveals','convergence','outcomes','atlas','deck','recipes','equip','build-compare','compare','cart','wishlist','owned','orders'].includes(new URLSearchParams(location.search).get('storefront')) ? new URLSearchParams(location.search).get('storefront') : 'home',
  query: new URLSearchParams(location.search).get('q') || '',
  category: new URLSearchParams(location.search).get('category') || '',
  sourceFamily: new URLSearchParams(location.search).get('source_family') || '',
  mediaType: new URLSearchParams(location.search).get('mediaType') || '',
  stockState: new URLSearchParams(location.search).get('stockState') ?? 'in_stock',
  sort: new URLSearchParams(location.search).get('sort') || 'featured',
  offset: Math.max(0, Number(new URLSearchParams(location.search).get('offset') || 0)),
  pendingProductId: new URLSearchParams(location.search).get('product') || '',
  selectedOfferId: '',
  compareProducts: [],
  compareDifferencesOnly: false,
  compareSelectedId: '',
  motionTag: 'all',
  order: null,
  message: '',
  error: ''
};
localStorage.setItem(STOREFRONT_SESSION_STORAGE_KEY, state.storefront.sessionKey);

const els = {
  authState: document.querySelector('#authState'),
  identityText: document.querySelector('#identityText'),
  reconnectAuth: document.querySelector('#reconnectAuth'),
  signOutAuth: document.querySelector('#signOutAuth'),
  dryRunSample: document.querySelector('#dryRunSample'),
  loadSample: document.querySelector('#loadSample'),
  loadDemo: document.querySelector('#loadDemo'),
  refresh: document.querySelector('#refresh'),
  healthDot: document.querySelector('#healthDot'),
  healthText: document.querySelector('#healthText'),
  skuCount: document.querySelector('#skuCount'),
  forecastCount: document.querySelector('#forecastCount'),
  boardCount: document.querySelector('#boardCount'),
  marketCount: document.querySelector('#marketCount'),
  searchInput: document.querySelector('#searchInput'),
  categoryFilter: document.querySelector('#categoryFilter'),
  brandFilter: document.querySelector('#brandFilter'),
  statusFilter: document.querySelector('#statusFilter'),
  marketLookupInput: document.querySelector('#marketLookupInput'),
  retrieveMarket: document.querySelector('#retrieveMarket'),
  marketStatus: document.querySelector('#marketStatus'),
  list: document.querySelector('#list'),
  listTitle: document.querySelector('#listTitle'),
  listMeta: document.querySelector('#listMeta'),
  inspectorBody: document.querySelector('#inspectorBody'),
  runForecast: document.querySelector('#runForecast'),
  missionText: document.querySelector('#missionText'),
  missionScope: document.querySelector('#missionScope'),
  contextPerspective: document.querySelector('#contextPerspective'),
  contextRole: document.querySelector('#contextRole'),
  analyticsNodeRoutes: document.querySelector('#analyticsNodeRoutes'),
  contextNode: document.querySelector('#contextNode'),
  contextSphere: document.querySelector('#contextSphere'),
  contextScenario: document.querySelector('#contextScenario'),
  contextTime: document.querySelector('#contextTime'),
  contextTruth: document.querySelector('#contextTruth'),
  attentionTitle: document.querySelector('#attentionTitle'),
  attentionText: document.querySelector('#attentionText'),
  attentionSeverity: document.querySelector('#attentionSeverity'),
  attentionOwner: document.querySelector('#attentionOwner'),
  attentionNext: document.querySelector('#attentionNext'),
  openCommandPalette: document.querySelector('#openCommandPalette'),
  commandPalette: document.querySelector('#commandPalette'),
  commandInput: document.querySelector('#commandInput'),
  commandResults: document.querySelector('#commandResults'),
  asyncStatus: document.querySelector('#asyncStatus'),
  saveWorkspace: document.querySelector('#saveWorkspace'),
  savedWorkspaceSelect: document.querySelector('#savedWorkspaceSelect'),
  copyWorkspaceJson: document.querySelector('#copyWorkspaceJson')
};
els.storefrontRoot = document.querySelector('#storefrontRoot');

sessionStorage.removeItem('hapaCatalogToken');
els.reconnectAuth.addEventListener('click', bootstrapAuth);
els.signOutAuth.addEventListener('click', signOutAuth);
els.refresh.addEventListener('click', syncCurrentContext);
els.contextRole.addEventListener('change', () => setBusinessRole(els.contextRole.value));
els.searchInput.addEventListener('input', () => {
  if (state.view === 'items') {
    loadItems(els.searchInput.value);
  } else if (state.view === 'cardshop') {
    state.cardCatalogFilters.query = els.searchInput.value;
    loadCardCatalog();
  } else if (state.view === 'storefront') {
    state.storefront.query = els.searchInput.value;
    loadStorefrontCatalog();
  } else {
    renderView();
  }
});
[
  ['category', els.categoryFilter],
  ['brand', els.brandFilter],
  ['status', els.statusFilter]
].forEach(([key, element]) => {
  element.addEventListener('change', () => {
    state.filters[key] = element.value;
    renderView();
  });
});
els.loadSample.addEventListener('click', importSample);
els.dryRunSample.addEventListener('click', dryRunSample);
els.loadDemo.addEventListener('click', importDemoCatalog);
els.runForecast.addEventListener('click', runForecastForSelected);
els.retrieveMarket.addEventListener('click', retrieveMarketForLookup);
els.openCommandPalette.addEventListener('click', openCommandPalette);
els.saveWorkspace.addEventListener('click', saveCurrentWorkspace);
els.savedWorkspaceSelect.addEventListener('change', () => restoreWorkspace(els.savedWorkspaceSelect.value));
els.copyWorkspaceJson.addEventListener('click', copyWorkspaceJson);
document.querySelectorAll('[data-density]').forEach(button => button.addEventListener('click', () => setWorkspaceDensity(button.dataset.density)));
els.commandInput.addEventListener('input', () => renderCommandResults(els.commandInput.value));
els.commandResults.addEventListener('click', event => {
  const result = event.target.closest('[data-command-kind]');
  if (result) executeCommand(result.dataset.commandKind, result.dataset.commandValue);
});

document.querySelectorAll('.perspective-option').forEach(button => {
  button.addEventListener('click', () => setPerspective(button.dataset.perspective));
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openCommandPalette();
    return;
  }
  if (!els.commandPalette.open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    els.commandPalette.close();
    els.openCommandPalette.focus();
    return;
  }
  const results = [...els.commandResults.querySelectorAll('.command-result')];
  const selectedIndex = Math.max(0, results.findIndex(item => item.getAttribute('aria-selected') === 'true'));
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = (selectedIndex + direction + results.length) % results.length;
    results.forEach((item, index) => item.setAttribute('aria-selected', String(index === nextIndex)));
    results[nextIndex]?.scrollIntoView({ block: 'nearest' });
  } else if (event.key === 'Enter' && document.activeElement === els.commandInput) {
    event.preventDefault();
    results[selectedIndex]?.click();
  }
});

const asyncActionSelector = '#refresh, #dryRunSample, #loadSample, #loadDemo, #retrieveMarket, #runForecast, [data-seed-agent-demo], [data-card-action], [data-onboarding-mode], [data-commit-onboarding], [data-council-branch], [data-scenario-branch], [data-scenario-promote], [data-room-control], [data-ops-action], [data-action]';
document.addEventListener('click', event => {
  const button = event.target.closest(asyncActionSelector);
  if (button) beginVisibleAsyncAction(button);
}, true);
document.addEventListener('click', event => {
  if (innerWidth <= 980 && event.target.closest('.row, .hapa-card-row, .card-product-tile, .agent-identity-card, [data-cockpit-sku], [data-panorama-metric], [data-scorecard-index], [data-timeline-event], [data-flow-stage]')) {
    requestAnimationFrame(() => {
      els.inspectorBody.scrollTop = 0;
      document.querySelector('.inspector').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
});
document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.matches('.product-identity-thumb img')) return;
  image.hidden = true;
  image.closest('.product-identity-thumb')?.setAttribute('data-state', 'unavailable');
  recoverProductIdentityThumbnail(image);
}, true);

window.addEventListener('unhandledrejection', event => {
  if (event.reason?.recoverableConnection === true) {
    event.preventDefault();
    renderProtectedConnectionState();
    return;
  }
  state.dangerState = { message: event.reason?.message || String(event.reason), acknowledged: false, at: new Date().toISOString() };
  renderRecoveryState();
});

function renderRecoveryState() {
  const danger = state.dangerState;
  if (!danger || danger.acknowledged) return;
  els.list.innerHTML = `<section class="collection-state danger-state" role="alert"><span class="operator-label">Persistent danger · ${escapeHtml(state.view)}</span><h3>${escapeHtml(danger.message)}</h3><p>Recovery retries the read. It does not imply a successful write or clear this danger.</p><div><button data-retry-view>Retry read</button><button data-ack-danger>Acknowledge danger</button></div></section>`;
  els.list.querySelector('[data-retry-view]')?.addEventListener('click', () => {
    renderView();
    setTimeout(() => { if (state.dangerState && !state.dangerState.acknowledged) renderRecoveryState(); }, 0);
  });
  els.list.querySelector('[data-ack-danger]')?.addEventListener('click', () => { danger.acknowledged = true; renderView(); });
  updateManagementShell();
}

function bindNavigationButtons(root = document) {
  root.querySelectorAll('.nav:not([data-nav-bound])').forEach(button => {
    button.dataset.navBound = 'true';
    button.addEventListener('click', () => {
    const url = new URL(location.href);
    if (url.searchParams.has('workspace')) { url.searchParams.delete('workspace'); history.replaceState({}, '', url); }
    setActiveNav(button.dataset.view);
    renderView();
    });
  });
}
bindNavigationButtons();

const canonicalSurfaceObserver = new MutationObserver(records => {
  for (const record of records) for (const node of record.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) canonicalizeRenderedSurface(node);
});
canonicalSurfaceObserver.observe(document.querySelector('.shell'), { childList: true, subtree: true });
canonicalizeRenderedSurface(document);

function persistManagementContext() {
  localStorage.setItem(MANAGEMENT_CONTEXT_STORAGE_KEY, JSON.stringify(state.managementContext));
}

function canonicalizeRenderedSurface(root) {
  const scope = root.matches?.('.shell, .list, .inspector-body') ? root : root.querySelector?.('.shell, .list, .inspector-body') || root;
  const all = selector => [...(scope.matches?.(selector) ? [scope] : []), ...(scope.querySelectorAll?.(selector) || [])];
  all('button').forEach(element => element.classList.add('hapa-btn'));
  all('input').forEach(element => element.classList.add('hapa-input'));
  all('select').forEach(element => element.classList.add('hapa-select'));
  all('table').forEach(element => element.classList.add('hapa-table'));
  all('.badge, .tag').forEach(element => element.classList.add('hapa-badge'));
  const visualizationMeta = [
    ['.forecast-graph', 'Forecast actuals and scenario projection', 'units and USD', 'selected forecast grain', 'forecast subscriber lineage', 'generated as-of'],
    ['.scope-map', 'Agent hierarchy, scope coverage, and handoffs', 'agents and scopes', 'management sphere', 'Operator Shell lattice', 'current local state'],
    ['.flow-constellation', 'Signal-to-outcome management flow', 'stages and evidence count', 'work graph node', 'shared operating state', 'current local state'],
    ['.performance-panorama', 'Business and operating performance panorama', 'metric-specific units', 'declared on each metric Card', 'metric evidence references', 'declared on each metric Card'],
    ['.capital-flow', 'Capital allocation lifecycle', 'USD', 'portfolio budget', 'governed capital ledger', 'current local state'],
    ['.scenario-results', 'Scenario result comparison', 'USD and percent', 'scenario', 'scenario baseline and levers', 'scenario as-of'],
    ['.meter', 'Readiness meter, 72 percent', 'percent', 'application readiness', 'local readiness summary', 'current local state']
  ];
  for (const [selector, name, units, grain, sourceName, freshness] of visualizationMeta) all(selector).forEach(element => {
    if (!element.hasAttribute('role')) element.setAttribute('role', 'group');
    if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', name);
    element.dataset.textAlternative = 'visible readout plus adjacent table or list';
    element.dataset.units = units;
    element.dataset.grain = grain;
    element.dataset.source = sourceName;
    element.dataset.freshness = freshness;
    element.dataset.selectedContext = `${state.view}:${state.managementContext.sphere}:${state.managementContext.scenario}`;
  });
  const recordSelector = '.row, .board-task, .card-product-tile, .agent-identity-card, .performance-card, .management-scorecard, .zone-card, .offer-card, .decision-comparison article, .story-list button, .authority-inbox-list > button, .flow-node';
  all(recordSelector).forEach(element => {
    element.classList.add('hapa-record-card');
    const text = element.textContent.toLowerCase();
    const selected = element.classList.contains('selected') || element.getAttribute('aria-current') === 'true' || element.getAttribute('aria-current') === 'step';
    const blocked = /blocked|error|exception|below reorder|rejected|critical/.test(text);
    const active = /active|healthy|stocked|current stage|approved|completed/.test(text);
    const stateName = selected ? 'selected' : blocked ? 'blocked' : active ? 'active' : 'idle';
    const typeByView = { agents: 'avatar', board: 'quest', items: 'resource', cardshop: 'skill', inventory: 'resource', forecasts: 'resource', market: 'resource', workbench: 'node', quality: 'danger', ops: 'node', governance: 'protocol', cards: 'skill', audit: 'lore', guide: 'lore' };
    const familyType = element.matches('.flow-node') ? 'node'
      : element.matches('.authority-inbox-list > button, .board-task') ? 'quest'
        : element.matches('.card-product-tile, .offer-card') ? 'skill'
          : element.matches('.performance-card, .management-scorecard') ? 'resource'
            : element.matches('.agent-identity-card') ? 'avatar'
              : typeByView[state.view] || 'protocol';
    element.dataset.cardType = familyType;
    if (!element.dataset.state || !['active','selected','dragging','channeling','cooldown','exhausted','disabled','blocked','error','triumphant','idle'].includes(element.dataset.state)) element.dataset.state = stateName;
    if (!['0','1','2','3'].includes(element.dataset.priority)) element.dataset.priority = blocked ? '0' : selected ? '1' : active ? '2' : '3';
    if (!['chip','mini','standard','detail'].includes(element.dataset.granularity)) element.dataset.granularity = element.matches('.row, .board-task, .authority-inbox-list > button, .flow-node') ? 'mini' : 'standard';
  });
}

function beginVisibleAsyncAction(button) {
  if (state.asyncLifecycle?.timer) clearTimeout(state.asyncLifecycle.timer);
  state.asyncLifecycle = { button, pending: 0, failed: false, timer: null, originalLabel: button.getAttribute('aria-label') || button.textContent.trim() };
  button.dataset.state = 'channeling';
  button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-label', `${state.asyncLifecycle.originalLabel} · working`);
  els.asyncStatus.textContent = `${state.asyncLifecycle.originalLabel}: queued, now working.`;
}

function trackAsyncRequestStart() {
  if (!state.asyncLifecycle) return;
  state.asyncLifecycle.pending += 1;
  if (state.asyncLifecycle.timer) clearTimeout(state.asyncLifecycle.timer);
}

function trackAsyncRequestEnd(error = null) {
  const lifecycle = state.asyncLifecycle;
  if (!lifecycle) return;
  lifecycle.pending = Math.max(0, lifecycle.pending - 1);
  lifecycle.failed ||= Boolean(error);
  if (lifecycle.pending) return;
  lifecycle.timer = setTimeout(() => {
    const status = lifecycle.failed ? 'error' : 'triumphant';
    lifecycle.button.dataset.state = status;
    lifecycle.button.removeAttribute('aria-busy');
    lifecycle.button.setAttribute('aria-label', `${lifecycle.originalLabel} · ${lifecycle.failed ? 'error' : 'success'}`);
    els.asyncStatus.textContent = `${lifecycle.originalLabel}: ${lifecycle.failed ? 'error; inspect the visible message' : 'success'}.`;
    setTimeout(() => {
      if (state.asyncLifecycle !== lifecycle) return;
      delete lifecycle.button.dataset.state;
      lifecycle.button.setAttribute('aria-label', lifecycle.originalLabel);
      state.asyncLifecycle = null;
    }, 1600);
  }, 120);
}

function updateManagementShell(summaryPayload = null) {
  const context = state.managementContext;
  const nodeLabel = VIEW_NODE_LABELS[state.view] || 'Management Constellation';
  const perspective = PERSPECTIVE_CONFIG[context.perspective] || PERSPECTIVE_CONFIG.operator;
  els.contextRole.value = context.role || 'blended';
  els.contextPerspective.textContent = `${perspective.label} perspective`;
  document.querySelectorAll('.perspective-option').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.perspective === context.perspective));
  });
  els.contextNode.textContent = nodeLabel;
  els.contextSphere.textContent = context.sphere;
  els.contextScenario.textContent = context.scenario;
  els.contextTruth.textContent = context.truth === 'All truth classes' ? '◆ Mixed truth · inspect labels' : `◆ ${context.truth}`;
  els.contextTruth.dataset.truth = context.truth === 'All truth classes' ? 'mixed' : context.truth.toLowerCase().replaceAll(' ', '_');
  const syncAge = context.lastSyncedAt ? Date.now() - new Date(context.lastSyncedAt).getTime() : 0;
  const freshness = !state.health.online ? 'offline' : syncAge > 300000 ? 'stale' : 'live';
  els.contextTime.dataset.freshness = freshness;
  els.contextTime.textContent = freshness === 'offline'
    ? '× Offline · last local truth retained'
    : freshness === 'stale'
      ? `▲ Stale · ${Math.floor(syncAge / 60000)}m since sync`
      : context.lastSyncedAt
        ? `● Live · ${new Date(context.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : '● Live as-of · local source';
  els.missionText.textContent = perspective.mission;
  els.missionScope.textContent = `${nodeLabel} · ${context.sphere} · ${perspective.scope}`;
  document.documentElement.dataset.perspective = context.perspective;
  document.documentElement.dataset.density = context.density || 'comfortable';
  document.body.dataset.activeNode = state.view;

  const readiness = summaryPayload?.readiness || summaryPayload?.summary?.readiness || {};
  const qualityExceptions = Number(readiness.primary?.quality_exceptions || 0);
  const boardSummary = state.board?.summary || {};
  const openBoard = Math.max(0, Number(boardSummary.total_tasks || 0) - Number(boardSummary.done || 0));
  if (state.dangerState && !state.dangerState.acknowledged) {
    els.attentionTitle.textContent = 'Persistent application danger requires acknowledgment';
    els.attentionText.textContent = state.dangerState.message;
    els.attentionSeverity.textContent = 'Severity: danger · recovery unconfirmed';
    els.attentionOwner.textContent = 'Owner: current operator';
    els.attentionNext.textContent = 'Next: retry read or acknowledge explicitly';
  } else if (qualityExceptions > 0) {
    els.attentionTitle.textContent = `${qualityExceptions.toLocaleString()} quality exceptions need accountable resolution`;
    els.attentionText.textContent = 'Production readiness is constrained by explicit quality work, not hidden behind aggregate health.';
    els.attentionSeverity.textContent = 'Severity: high · readiness constraint';
    els.attentionOwner.textContent = 'Owner: Evidence · Quality';
    els.attentionNext.textContent = 'Next: open the Quality node';
  } else if (openBoard > 0) {
    els.attentionTitle.textContent = `${openBoard.toLocaleString()} roadmap cards remain in the active evolution`;
    els.attentionText.textContent = 'The highest-priority ready work remains visible while you move between retail nodes.';
    els.attentionSeverity.textContent = 'Severity: planned · delivery attention';
    els.attentionOwner.textContent = 'Owner: Overwatch';
    els.attentionNext.textContent = 'Next: continue the Ready root';
  } else {
    els.attentionTitle.textContent = 'No unresolved project attention detected';
    els.attentionText.textContent = 'Node health, business performance, and evidence freshness remain separate truth channels.';
    els.attentionSeverity.textContent = 'Severity: clear · monitor only';
    els.attentionOwner.textContent = 'Owner: Management Constellation';
    els.attentionNext.textContent = 'Next: monitor operating signals';
  }
}

async function syncCurrentContext() {
  const original = els.refresh.textContent;
  els.refresh.disabled = true;
  els.refresh.dataset.state = 'channeling';
  els.refresh.textContent = 'Syncing…';
  try {
    await refreshAll();
    state.managementContext.lastSyncedAt = new Date().toISOString();
    persistManagementContext();
    updateManagementShell();
  } finally {
    els.refresh.disabled = false;
    els.refresh.textContent = original;
  }
}

function connectionError(message, code = 'session_reconnect_required') {
  const error = new Error(message);
  error.code = code;
  error.recoverableConnection = true;
  return error;
}

async function establishLocalSession({ reason = 'recovery', explicit = false } = {}) {
  if (!automaticSessionRecoveryEnabled && !explicit) {
    throw connectionError('Signed out intentionally. Choose Reconnect to resume protected features.', 'explicit_sign_out');
  }
  if (sessionBootstrapPromise) return sessionBootstrapPromise;
  const generation = authIntentGeneration;
  const status = reason === 'initial' || explicit ? 'connecting' : 'reconnecting';
  const message = status === 'reconnecting' ? 'Refreshing the protected local session.' : 'Establishing local session.';
  setAuthState(status, '', null, message);
  sessionBootstrapPromise = (async () => {
    const response = await fetch('/auth/bootstrap', {
      method: 'POST',
      headers: { 'X-Hapa-Bootstrap': 'first-party-ui-v1' }
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) throw connectionError(payload.message || 'Local auth bootstrap failed.');
    if (generation !== authIntentGeneration || !automaticSessionRecoveryEnabled) {
      throw connectionError('Session connection was superseded by an explicit sign out.', 'session_connect_superseded');
    }
    setAuthState('signed_in', payload.identity, payload.expires_at, `Signed in as ${payload.identity}.`);
    if (state.dangerState?.connectionRelated) state.dangerState = null;
    return payload;
  })();
  try {
    return await sessionBootstrapPromise;
  } catch (error) {
    const typed = error.recoverableConnection ? error : connectionError(error.message || 'Local session recovery failed.');
    if (generation === authIntentGeneration && automaticSessionRecoveryEnabled) setAuthState('error', '', null, typed.message);
    throw typed;
  } finally {
    sessionBootstrapPromise = null;
  }
}

async function typedAuthRejection(response) {
  if (response.status !== 401) return false;
  const payload = await response.clone().json().catch(() => ({}));
  return payload.error_code === 'unauthorized' && payload.stage === 'auth';
}

async function authenticatedFetch(path, options = {}, { recover = true } = {}) {
  const response = await fetch(path, options);
  if (!recover || !(await typedAuthRejection(response))) return response;
  if (!automaticSessionRecoveryEnabled) return response;
  await establishLocalSession({ reason: 'protected_request' });
  const replay = await fetch(path, options);
  if (await typedAuthRejection(replay)) {
    const error = connectionError('The protected session reconnected, but the request was still rejected. Reconnect before trying again.', 'session_replay_rejected');
    setAuthState('error', '', null, error.message);
    throw error;
  }
  Object.defineProperty(replay, 'hapaSessionRecovered', { value: true });
  return replay;
}

async function api(path, options = {}) {
  trackAsyncRequestStart();
  const headers = { ...(options.headers || {}) };
  try {
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const response = await authenticatedFetch(path, { ...options, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) {
      if (response.status === 401 && state.auth.status !== 'signed_out') setAuthState('error', '', null, payload.message || 'Local session recovery did not complete. Reconnect to continue.');
      const error = new Error(payload.message || payload.error_code || response.statusText);
      error.code = payload.error_code || 'request_failed';
      error.stage = payload.stage || '';
      error.recoverableConnection = response.status === 401;
      throw error;
    }
    trackAsyncRequestEnd();
    return payload;
  } catch (error) {
    trackAsyncRequestEnd(error);
    throw error;
  }
}

async function bootstrapAuth() {
  automaticSessionRecoveryEnabled = true;
  sessionStorage.removeItem(EXPLICIT_SIGN_OUT_STORAGE_KEY);
  authIntentGeneration += 1;
  try {
    await establishLocalSession({ reason: 'initial', explicit: true });
    await refreshAll();
  } catch (error) {
    setAuthState('error', '', null, error.message);
    renderProtectedConnectionState();
  }
}

async function signOutAuth() {
  automaticSessionRecoveryEnabled = false;
  sessionStorage.setItem(EXPLICIT_SIGN_OUT_STORAGE_KEY, '1');
  authIntentGeneration += 1;
  setAuthState('signing_out', '', null, 'Closing the protected local session.');
  await sessionBootstrapPromise?.catch(() => {});
  await fetch('/auth/session', { method: 'DELETE' }).catch(() => {});
  setAuthState('signed_out', '', null, 'Signed out. Reconnect to resume the local operator session.');
  renderView();
}

function setAuthState(status, identity = '', expiresAt = null, message = '') {
  state.auth = { status, identity, expiresAt, message };
  els.authState.textContent = status === 'signed_in' ? 'Signed in' : status.replace('_', ' ');
  els.authState.dataset.status = status;
  els.identityText.textContent = identity ? `${identity} / same-origin session` : message;
  els.signOutAuth.disabled = status !== 'signed_in';
  els.reconnectAuth.disabled = status === 'connecting' || status === 'reconnecting' || status === 'signing_out';
  updateManagementShell();
}

async function checkHealth() {
  try {
    const health = await fetch('/health').then(result => result.json());
    state.health = { status: health.status, online: true };
    els.healthDot.className = 'dot hapa-dot ok';
    els.healthDot.dataset.state = 'live';
    els.healthText.textContent = health.status;
    return health;
  } catch (error) {
    state.health = { status: error.message, online: false };
    els.healthDot.className = 'dot hapa-dot bad';
    els.healthDot.dataset.state = 'blocked';
    els.healthText.textContent = error.message;
    updateManagementShell();
    return null;
  }
}

async function refreshAll() {
  await checkHealth();
  if (state.auth.status !== 'signed_in') {
    els.list.innerHTML = '<p class="empty auth-error">Local session is not signed in. Use Reconnect to continue.</p>';
    return;
  }
  try {
    const summary = await api('/v1/summary');
    els.skuCount.textContent = Number(summary.summary.skus || 0).toLocaleString();
    els.forecastCount.textContent = Number(summary.summary.forecast_runs || 0).toLocaleString();
    els.marketCount.textContent = `${Number(summary.summary.market_price_points || 0).toLocaleString()}/0`;
    await loadAnalyticsContracts();
    await loadBoard({ render: false });
    await loadMarket({ render: false });
    await loadHapaCards({ render: false });
    await loadItems(els.searchInput.value);
    updateManagementShell(summary);
  } catch (error) {
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  }
}

async function loadAnalyticsContracts() {
  const recognized = ['tenant','role','sphere','geography','brand','category','product','sku','offer','channel','facility','customer','supplier','agent','date_start','date_end','comparison','currency','timezone','scenario','truth','freshness','selection'];
  const current = new URL(location.href).searchParams;
  const contextParams = new URLSearchParams();
  for (const key of recognized) if (current.has(key)) contextParams.set(key, current.get(key));
  if (!contextParams.has('role')) contextParams.set('role', state.managementContext.role || 'blended');
  const metricParams=new URLSearchParams(Object.entries(state.metricFilters).filter(([,value])=>value));
  if(state.metricRegistry?.selected?.id)metricParams.set('metric_id',state.metricRegistry.selected.id);
  const [navigation, context, drill, metricRegistry] = await Promise.all([
    api('/v1/analytics/navigation'),
    api(`/v1/analytics/context?${contextParams.toString()}`),
    api('/v1/analytics/performance-drill'),
    api(`/v1/analytics/metrics?${metricParams.toString()}`)
  ]);
  state.analyticsNavigation = navigation.navigation;
  state.analyticsContext = context;
  state.performanceDrill = drill.graph;
  state.metricRegistry = metricRegistry;
  state.managementContext.role = context.context.role;
  renderAnalyticsNavigation();
}

function renderAnalyticsNavigation() {
  const routes = (state.analyticsNavigation?.routes || []).filter(route => route.group === 'analytics');
  els.analyticsNodeRoutes.innerHTML = routes.map(route => `<button class="nav" data-view="${escapeAttribute(route.id)}"><span>${escapeHtml(route.label)}</span><small>${escapeHtml(route.badge)}</small></button>`).join('');
  // This rail is rebuilt after every analytics-context refresh. Delegate once
  // from the stable rail element so a replacement button cannot lose routing.
  els.analyticsNodeRoutes.querySelectorAll('.nav').forEach(button => { button.dataset.navBound = 'true'; });
  if (!els.analyticsNodeRoutes.dataset.analyticsNavBound) {
    els.analyticsNodeRoutes.dataset.analyticsNavBound = 'true';
    els.analyticsNodeRoutes.addEventListener('click', event => {
      const button = event.target.closest('.nav[data-view]');
      if (!button || !els.analyticsNodeRoutes.contains(button)) return;
      const url = new URL(location.href);
      if (url.searchParams.has('workspace')) { url.searchParams.delete('workspace'); history.replaceState({}, '', url); }
      setActiveNav(button.dataset.view);
      renderView();
    });
  }
  setActiveNav(state.view);
}

async function loadItems(query = '') {
  if (state.auth.status !== 'signed_in') return;
  const payload = await api(`/v1/items?q=${encodeURIComponent(query)}`);
  state.items = payload.items;
  renderView();
}

async function loadBoard({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const payload = await api('/v1/kanban-board');
  state.board = payload.board;
  const summary = payload.board.summary;
  els.boardCount.textContent = `${summary.done}/${summary.total_tasks}`;
  if (render) renderView();
  return payload.board;
}

async function loadMarket({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const [prices, listing] = await Promise.all([
    api('/v1/market/prices?limit=120'),
    api('/v1/market/listing?limit=120')
  ]);
  state.market = {
    ...prices,
    listings: listing.listings || [],
    media: listing.media || [],
    listing_summary: listing.summary || {}
  };
  els.marketCount.textContent = `${prices.points.length.toLocaleString()}/${state.market.media.length.toLocaleString()}`;
  if (render) renderView();
  return state.market;
}

async function loadHapaCards({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const [cards, placements, processes, runs] = await Promise.all([
    api('/v1/hapa-cards?limit=200'),
    api('/v1/hapa-card-placements?limit=300'),
    api('/v1/hapa-processes?limit=100'),
    api('/v1/hapa-decisions/runs?limit=20')
  ]);
  state.hapaCards = {
    cards: cards.cards || [],
    placements: placements.placements || [],
    processes: processes.processes || [],
    runs: runs.runs || []
  };
  if (render) renderView();
  return state.hapaCards;
}

async function loadOps({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const payload = await api('/v1/ops');
  state.ops = payload;
  if (render) renderView();
  return payload;
}

async function retrieveMarketForLookup() {
  const lookup = els.marketLookupInput.value.trim();
  if (!lookup) {
    els.marketStatus.textContent = 'Enter a UPC, ASIN, or Camel URL.';
    return;
  }
  els.retrieveMarket.disabled = true;
  els.marketStatus.textContent = 'Retrieving...';
  try {
    const body = marketLookupPayload(lookup);
    const route = /amazon\.com/i.test(lookup) ? '/v1/market/amazon-listing/retrieve' : '/v1/market/retrieve';
    const payload = await api(route, {
      method: 'POST',
      body: JSON.stringify({ ...body, actor: 'web-ui' })
    });
    state.selected = payload.item;
    await loadMarket({ render: false });
    await loadItems(els.searchInput.value);
    state.view = 'market';
    setActiveNav('market');
    renderMarket();
    renderMarketInspector(payload);
    els.marketStatus.textContent = payload.listing_snapshot
      ? `${payload.retrieval.provider_status}: ${payload.inserted_media} media assets linked.`
      : `${payload.retrieval.provider_status}: ${payload.inserted_points} price points stored.`;
  } catch (error) {
    els.marketStatus.textContent = error.message;
  } finally {
    els.retrieveMarket.disabled = false;
  }
}

async function importSample() {
  await importSampleRecords(false);
}

async function dryRunSample() {
  const payload = await importSampleRecords(true);
  if (payload) renderObjectInspector('Sample import dry-run', payload);
}

async function importSampleRecords(dryRun) {
  if (state.auth.status !== 'signed_in') {
    els.list.innerHTML = '<p class="empty auth-error">Reconnect the local session before importing the sample catalog.</p>';
    return null;
  }
  const records = [
    {
      product_group_id: 'PG-UI-SAMPLE',
      sku: 'UI-SAMPLE-1',
      name: 'UI Sample Item',
      brand: 'Hapa Demo',
      category: 'demo',
      gtin: '0099887766554',
      supplier: 'Demo Supplier',
      supplier_sku: 'DEMO-1',
      pack_level: 'each',
      units_per_pack: 1,
      facility: 'main',
      location: 'demo-bin',
      on_hand: 11,
      reserved: 1,
      in_transit: 3,
      safety_stock: 4,
      reorder_point: 8,
      sales_30d: 9,
      lead_time_days: 7,
      price: 42,
      cost: 15
    }
  ];
  try {
    const payload = await api('/v1/import-batches', {
      method: 'POST',
      body: JSON.stringify({ source: 'web-sample', actor: 'web-ui', dry_run: dryRun, records })
    });
    if (!dryRun) await refreshAll();
    return payload;
  } catch (error) {
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
    return null;
  }
}

async function importDemoCatalog() {
  if (state.auth.status !== 'signed_in') {
    els.list.innerHTML = '<p class="empty auth-error">Reconnect the local session before importing the demo catalog.</p>';
    return;
  }
  els.loadDemo.disabled = true;
  els.listTitle.textContent = 'Demo Catalog';
  els.listMeta.textContent = 'Importing 100 SKU fixture';
  try {
    const payload = await api('/v1/fixtures/demo-catalog-100/import', {
      method: 'POST',
      body: JSON.stringify({ actor: 'web-ui', limit: 100 })
    });
    await refreshAll();
    state.view = 'items';
    setActiveNav('items');
    renderObjectInspector('Demo catalog import', {
      fixture: payload.fixture,
      totals: payload.totals,
      batch: payload.batch
    });
  } catch (error) {
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  } finally {
    els.loadDemo.disabled = false;
  }
}

async function runForecastForSelected() {
  if (!state.selected) return;
  const payload = await api('/v1/forecasts/runs', {
    method: 'POST',
    body: JSON.stringify({
      sku: state.selected.sku,
      location: state.selected.inventory?.[0]?.location || 'main-bin',
      channel: 'default',
      actor: 'web-ui'
    })
  });
  state.selected.forecast = payload.run;
  renderInspector(state.selected);
  const summary = await api('/v1/summary');
  els.forecastCount.textContent = Number(summary.summary.forecast_runs || 0).toLocaleString();
}

function renderView() {
  document.body.dataset.view = state.view;
  document.body.dataset.surface = state.analyticsNavigation?.routes?.some(route => route.kind === 'analytic' && route.id === state.view) ? 'analytics' : 'operations';
  els.storefrontRoot.hidden = state.view !== 'storefront';
  els.searchInput.placeholder = state.view === 'guide' ? 'Search features, workflows, or concepts…' : 'SKU, brand, category...';
  els.runForecast.disabled = state.view !== 'items' || !state.selected;
  if (state.view !== 'guide' && state.auth.status !== 'signed_in') {
    renderProtectedConnectionState();
    return;
  }
  if (state.view === 'items') renderItems();
  if (state.view === 'cardshop') renderCardShop();
  if (state.view === 'storefront') renderStorefront();
  if (state.view === 'agents') renderAgents();
  if (state.view === 'board') renderBoard();
  if (state.view === 'inventory') renderInventory();
  if (state.view === 'forecasts') renderForecasts();
  if (state.view === 'market') renderMarket();
  if (state.view === 'workbench') renderWorkbench();
  if (state.view === 'quality') renderQuality();
  if (state.view === 'ops') renderOps();
  if (state.view === 'governance') renderGovernance();
  if (state.view === 'cards') renderCards();
  if (state.view === 'audit') renderAudit();
  if (state.view === 'guide') renderFeatureGuide();
  if (state.view === 'hapa-productivity') renderHapaProductivityDashboard();
  if (state.view !== 'hapa-productivity' && state.analyticsNavigation?.routes?.some(route => route.kind === 'analytic' && route.id === state.view)) renderAnalyticSwitchboard();
}

function renderProtectedConnectionState() {
  const status = state.auth.status;
  const working = status === 'connecting' || status === 'reconnecting' || status === 'signing_out';
  const title = status === 'signed_out' ? 'Local session is signed out'
    : status === 'reconnecting' ? 'Refreshing the protected connection'
      : status === 'signing_out' ? 'Signing out safely'
        : status === 'error' ? 'Protected connection needs attention'
          : 'Connecting protected features';
  const detail = state.auth.message || (working ? 'The requested feature will resume when the local session is ready.' : 'Reconnect to resume this feature.');
  const action = working ? '<span role="status">Connection handshake in progress…</span>' : '<button data-feature-reconnect>Reconnect and resume</button>';
  const content = `<section class="collection-state connection-state" role="${status === 'error' ? 'alert' : 'status'}"><span class="operator-label">HAPA SESSION RECOVERY · ${escapeHtml(status)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(detail)}</p><p>No catalog, commerce, analytics, or governance result is replaced with an empty projection while authentication is unresolved.</p>${action}</section>`;
  if (state.view === 'storefront') {
    els.storefrontRoot.hidden = false;
    els.storefrontRoot.innerHTML = `<div class="sf-loading hapa-panel" data-state="${working ? 'channeling' : 'blocked'}">${content}</div>`;
  } else {
    els.listTitle.textContent = VIEW_NODE_LABELS[state.view] || 'Protected feature';
    els.listMeta.textContent = working ? 'Connection recovery in progress' : 'Reconnect required';
    els.list.innerHTML = content;
  }
  document.querySelectorAll('[data-feature-reconnect]').forEach(button => button.addEventListener('click', bootstrapAuth, { once: true }));
}

function renderHapaProductivityDashboard() {
  useCardMode();
  const payload = state.hapaProductivityDashboard;
  if (!payload) {
    els.listTitle.textContent = 'Hapa Productivity';
    els.listMeta.textContent = 'Loading canonical ecosystem artifact…';
    els.list.innerHTML = '<section class="hapa-productivity-dashboard"><p class="empty">Loading the local productivity artifact. This view is read-only and never recalculates or writes source metrics.</p></section>';
    api('/v1/analytics/hapa-productivity').then(result => { state.hapaProductivityDashboard = result; renderHapaProductivityDashboard(); }).catch(error => { state.hapaProductivityDashboard = { ok: false, message: error.message }; renderHapaProductivityDashboard(); });
    return;
  }
  if (!payload.ok) {
    els.listTitle.textContent = 'Hapa Productivity';
    els.listMeta.textContent = 'Artifact unavailable';
    els.list.innerHTML = `<section class="hapa-productivity-dashboard"><div class="hapa-productivity-state" data-state="error"><strong>${escapeHtml(payload.error_code || 'unavailable')}</strong><p>${escapeHtml(payload.message || 'The productivity artifact could not be read.')}</p><small>${escapeHtml(payload.refresh_hint || 'No fallback metrics are substituted.')}</small></div></section>`;
    els.inspectorBody.innerHTML = '<p class="empty">The source artifact is unavailable; no catalog estimate is shown.</p>';
    return;
  }
  const totals = payload.totals || {};
  const max = Math.max(1, ...payload.timeline.map(row => Number(row.value || 0)));
  const series = ['kanban_tasks_created', 'kanban_tasks_closed', 'kanban_completed_points'];
  const labels = { kanban_tasks_created: 'Tasks created', kanban_tasks_closed: 'Tasks closed', kanban_completed_points: 'Completed points' };
  els.listTitle.textContent = 'Hapa Productivity';
  els.listMeta.textContent = `${payload.range?.start || 'Unknown'} → ${payload.range?.end || 'Unknown'} · source-backed · read-only`;
  els.list.innerHTML = `<section class="hapa-productivity-dashboard" aria-label="Hapa ecosystem productivity dashboard">
    <header class="hapa-productivity-hero"><div><span class="operator-label">HAPA ECOSYSTEM · CANONICAL DELIVERY ARTIFACT</span><h2>Delivery history, not a catalog forecast.</h2><p>Kanban throughput and normalized delivery points from the published productivity dashboard. The Catalog reads this local artifact; it never reinterprets or mutates its source.</p></div><div><strong>${escapeHtml(payload.truth_class)}</strong><small>Authority: none · external writes: 0</small></div></header>
    <section class="hapa-productivity-metrics">${[
      ['kanban_tasks_created', 'Tasks created', 'tasks'],
      ['kanban_tasks_closed', 'Tasks closed', 'tasks'],
      ['kanban_completed_points', 'Completed points', 'Sprint Poker'],
      ['agentic_ai_spend_usd', 'Agentic AI spend', 'USD'],
      ['ecosystem_apps_snapshot', 'Ecosystem apps', 'snapshot']
    ].map(([id,label,unit]) => `<article><span>${label}</span><strong>${unit === 'USD' ? '$' : ''}${Number(totals[id] || 0).toLocaleString()}</strong><small>${unit}</small></article>`).join('')}</section>
    <section class="hapa-productivity-timeline"><header><div><span class="operator-label">MONTHLY EVENT HISTORY</span><h3>Created, closed, and completed points</h3></div><small>${payload.timeline.length} grouped source rows</small></header><div class="hapa-productivity-chart">${series.map(metric => `<article><h4>${labels[metric]}</h4><div>${payload.timeline.filter(row => row.metric_id === metric).map(row => `<button title="${escapeAttribute(`${row.period}: ${labels[metric]} ${Number(row.value).toLocaleString()}`)}" style="--hapa-productivity-height:${Math.max(3, Math.round((Number(row.value || 0) / max) * 100))}%"><span>${escapeHtml(row.period)}</span><b>${Number(row.value || 0).toLocaleString()}</b></button>`).join('') || '<p>No dated rows.</p>'}</div></article>`).join('')}</div></section>
    <footer class="hapa-productivity-source"><span>Artifact: <code>${escapeHtml(payload.source?.artifact || 'local artifact')}</code></span><span>Generated: ${escapeHtml(payload.generated_at || 'unknown')}</span><span>Refresh owner: ${escapeHtml(payload.source?.refresh_owner || 'unknown')}</span></footer>
  </section>`;
  els.inspectorBody.innerHTML = `<section class="analytics-dossier" tabindex="-1"><span class="operator-label">SOURCE ARTIFACT DOSSIER</span><h2>Hapa Productivity</h2><div class="kv"><span>Contract</span><strong>${escapeHtml(payload.contract_id)}</strong></div><div class="kv"><span>Truth</span><strong>${escapeHtml(payload.truth_class)}</strong></div><div class="kv"><span>Range</span><strong>${escapeHtml(payload.range?.start || 'unknown')} → ${escapeHtml(payload.range?.end || 'unknown')}</strong></div><div class="kv"><span>Writes</span><strong>0</strong></div><p>This projection deliberately has no Catalog-side fallback calculation. Rebuild the owning dashboard to refresh it.</p></section>`;
}

function renderFeatureGuide(selectedId='start') {
  useCardMode();
  const query=(els.searchInput.value||'').trim().toLowerCase();
  const sections=HAPA_CATALOG_GUIDE_SECTIONS.filter(section=>!query||`${section.title} ${section.summary} ${section.keywords} ${section.steps.join(' ')} ${section.facts.join(' ')}`.toLowerCase().includes(query));
  const selected=HAPA_CATALOG_GUIDE_SECTIONS.find(section=>section.id===selectedId)||sections[0]||HAPA_CATALOG_GUIDE_SECTIONS[0];
  els.listTitle.textContent='.hapaCatalog Guide';
  els.listMeta.textContent=`${sections.length} of ${HAPA_CATALOG_GUIDE_SECTIONS.length} chapters · searchable · local-first`;
  els.list.innerHTML=`<section class="feature-guide" aria-label=".hapaCatalog feature guide">
    <header class="guide-hero"><div><span class="operator-label">FIELD MANUAL · FEATURES + HOW-TO</span><h2>Know what the Catalog can do—and where truth lives.</h2><p>A practical map for shoppers, builders, operators, analysts, agents, and reviewers. Search the guide or begin with a role.</p></div><div class="guide-hero-actions"><button data-guide-print>Printable guide</button><button data-guide-copy>Copy guide link</button></div></header>
    <section class="guide-start-grid" aria-label="Role quick starts">${[
      ['Buyer','Discover a Card → inspect evidence → compare → Deck or Equip → purchase','storefront'],
      ['Operator','Register source → reconcile projection → review inventory → clear exceptions','workbench'],
      ['Analyst','Choose governed metric → apply context → descend to evidence → publish report','control-tower'],
      ['Reviewer','Check identity → lineage → authority → receipts → audit trail','audit']
    ].map(([role,path,view])=>`<button data-guide-launch="${view}"><span>${role}</span><strong>${path}</strong><small>Start this path →</small></button>`).join('')}</section>
    ${sections.length?`<div class="guide-chapters">${sections.map(section=>`<article class="guide-chapter" data-guide-id="${section.id}"><button data-guide-topic="${section.id}" aria-label="Read ${escapeAttribute(section.title)}"><span>${section.number}</span><div><h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(section.summary)}</p></div></button><ol>${section.steps.map(step=>`<li>${escapeHtml(step)}</li>`).join('')}</ol><button data-guide-launch="${section.view}">${escapeHtml(section.launchLabel)} →</button></article>`).join('')}</div>`:`<div class="guide-empty"><h3>No guide chapters match “${escapeHtml(query)}”</h3><p>Try a source, role, feature, or concept such as Avatar, lineage, Deck, Equip, forecast, or evidence.</p><button data-guide-clear>Clear search</button></div>`}
    <footer class="guide-truth"><strong>Reading contract</strong><span>Context changes presentation, not permission.</span><span>Source truth, projections, offers, ownership, and analytics remain distinct.</span><span>Unknown evidence stays unknown.</span></footer>
  </section>`;
  renderGuideInspector(selected);
  bindFeatureGuide();
}

function renderGuideInspector(section) {
  els.inspectorBody.innerHTML=`<section class="guide-dossier"><span class="operator-label">CHAPTER ${escapeHtml(section.number)} · RESIDENT GUIDE</span><h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.summary)}</p><h3>What to remember</h3><ul>${section.facts.map(fact=>`<li>${escapeHtml(fact)}</li>`).join('')}</ul><h3>Canonical documents</h3><a href="/docs/hapa-catalog-feature-guide.html" target="_blank" rel="noopener">Open printable handbook ↗</a><a href="/docs/HAPA_CATALOG_FEATURE_GUIDE.md" target="_blank" rel="noopener">Open complete reference ↗</a><button data-guide-launch="${section.view}" data-intent="primary">${escapeHtml(section.launchLabel)}</button><p class="guide-state-contract">Safe default: read and explore. Actions that change state remain separately labeled and require the authority shown at the point of action.</p></section>`;
}

function bindFeatureGuide() {
  document.querySelectorAll('[data-guide-topic]').forEach(button=>button.onclick=()=>{const section=HAPA_CATALOG_GUIDE_SECTIONS.find(item=>item.id===button.dataset.guideTopic);if(section){renderGuideInspector(section);bindFeatureGuide();els.inspectorBody.focus?.();}});
  document.querySelectorAll('[data-guide-launch]').forEach(button=>button.onclick=()=>{setActiveNav(button.dataset.guideLaunch);renderView();});
  document.querySelectorAll('[data-guide-print]').forEach(button=>button.onclick=()=>window.open('/docs/hapa-catalog-feature-guide.html','_blank','noopener'));
  document.querySelectorAll('[data-guide-copy]').forEach(button=>button.onclick=async()=>{const url=new URL(location.href);url.searchParams.set('view','guide');await navigator.clipboard?.writeText(url.toString());button.textContent='Guide link copied';});
  document.querySelectorAll('[data-guide-clear]').forEach(button=>button.onclick=()=>{els.searchInput.value='';renderFeatureGuide();els.searchInput.focus();});
}

function renderAnalyticSwitchboard() {
  useCardMode();
  if(state.view==='metric-library')return renderMetricCodex();
  if(state.view==='query-studio')return renderSemanticPlanFlightRecorder();
  const manifest = state.analyticsNavigation;
  const routes = manifest?.routes?.filter(route => route.kind === 'analytic') || [];
  const active = routes.find(route => route.id === state.view) || routes[0];
  const context = state.analyticsContext?.context || {};
  const graph = state.performanceDrill || { nodes: [], stage_order: [], operational_states: {} };
  const cursor = Math.min(state.analyticsDrillCursor, Math.max(0, graph.nodes.length - 1));
  const selected = graph.nodes[cursor];
  els.listTitle.textContent = active?.label || 'Analytic Constellation';
  els.listMeta.textContent = `${PERSPECTIVE_CONFIG[state.managementContext.perspective].label} · ${humanizeStorefront(context.role || 'blended')} · read-only`;
  els.list.innerHTML = `
    <section class="analytics-switchboard" aria-label="Analytic Constellation switchboard">
      <header class="analytics-hero"><span class="operator-label">Constellation switchboard · ${escapeHtml(active?.badge || '')}</span><h2>${escapeHtml(active?.label || '')}</h2><p>${escapeHtml(active?.purpose || '')}</p><div class="analytics-axis-readout"><b>${escapeHtml(PERSPECTIVE_CONFIG[state.managementContext.perspective].label)}</b><span>Presentation</span><b>${escapeHtml(humanizeStorefront(context.role || 'blended'))}</b><span>Business role</span><b>Read only</b><span>Authority effect</span></div></header>
      <form class="analytics-context-flight" data-analytics-context-form>
        <div class="analytics-context-sentence"><span class="operator-label">Applied context</span><strong>${escapeHtml(context.role || 'blended')} · ${escapeHtml(context.sphere || 'all')} · ${escapeHtml(context.sku || 'all SKUs')} · ${escapeHtml(context.currency || 'USD')} · ${escapeHtml(context.scenario || 'canonical')} · ${escapeHtml(context.truth || 'all truth')}</strong></div>
        <div class="analytics-context-fields">
          ${analyticsContextField('sphere',context.sphere,'Sphere')}${analyticsContextField('geography',context.geography,'Geography')}${analyticsContextField('brand',context.brand,'Brand')}${analyticsContextField('category',context.category,'Category')}${analyticsContextField('sku',context.sku,'SKU')}${analyticsContextField('date_start',context.date_start,'Start','date')}${analyticsContextField('date_end',context.date_end,'End','date')}${analyticsContextField('currency',context.currency,'Currency')}${analyticsContextField('scenario',context.scenario,'Scenario')}${analyticsContextField('truth',context.truth,'Truth')}${analyticsContextField('freshness',context.freshness,'Freshness')}
        </div>
        <div class="analytics-context-actions"><span>Changes are staged until Apply. They never change permission or authority.</span><button type="reset">Reset</button><button type="button" data-copy-analytics-context>Copy link</button><button type="submit" data-intent="primary">Apply context</button></div>
      </form>
      ${state.view==='control-tower'?analyticsControlTowerPulse(graph):''}
      <div class="analytics-launch-deck" role="list" aria-label="Analytics routes">${routes.map(route => `<button role="listitem" class="analytics-launch-card ${route.id===state.view?'selected':''}" data-analytics-route="${escapeAttribute(route.id)}"><span>${escapeHtml(route.badge)}</span><strong>${escapeHtml(route.label)}</strong><small>${escapeHtml(route.purpose)}</small></button>`).join('')}</div>
      <section class="evidence-descent" aria-label="Canonical performance drill graph">
        <div class="evidence-descent-head"><div><span class="operator-label">Evidence descent · reversible</span><h3>Outcome → immutable evidence</h3></div><div><button data-drill-step="-1" ${cursor===0?'disabled':''}>← Back</button><button data-drill-clear>Clear</button><button data-copy-drill>Copy path</button><button data-drill-step="1" ${cursor>=graph.nodes.length-1?'disabled':''}>Forward →</button></div></div>
        <ol class="drill-breadcrumbs">${graph.nodes.map((node,index)=>`<li><button data-drill-cursor="${index}" aria-current="${index===cursor?'step':'false'}"><span>${escapeHtml(humanizeStorefront(node.stage))}</span><strong>${escapeHtml(node.label)}</strong></button></li>`).join('')}</ol>
        <div class="drill-canvas">${graph.nodes.map((node,index)=>`<button class="drill-node ${index===cursor?'selected':''} ${index<cursor?'traversed':''}" data-drill-cursor="${index}" aria-label="${escapeAttribute(node.stage)}: ${escapeAttribute(node.label)}"><span>${String(index+1).padStart(2,'0')}</span><strong>${escapeHtml(node.label)}</strong><small>${escapeHtml(node.truth_class)}</small></button>`).join('')}</div>
      </section>
      <details class="analytics-equal-views"><summary>Visual · Narrative · Table · JSON · Explain parity</summary><p>All five representations share <code>${escapeHtml(graph.id || 'pending graph')}</code>; selecting any mark updates the resident dossier and stable path without executing an action.</p><div class="analytics-state-grid">${Object.entries(graph.operational_states||{}).map(([key,value])=>`<article><b>${escapeHtml(humanizeStorefront(key))}</b><span>${escapeHtml(value.message)}</span></article>`).join('')}</div></details>
    </section>`;
  renderAnalyticsDossier(selected, graph, context);
  bindAnalyticsSwitchboard();
}
function analyticsControlTowerPulse(graph){const nodes=new Map((graph.nodes||[]).map((node,index)=>[node.id,index])),answers=graph.control_tower?.answers||[];return `<section class="analytics-command-bridge" aria-label="Control Tower six-answer pulse"><header><div><span class="operator-label">COMMAND BRIDGE · FIRST VIEWPORT</span><h3>What needs attention now?</h3></div><p>Health, variance, opportunity, risk, owner, and evidence share the current context and drill spine.</p></header><div>${answers.map(answer=>`<button data-control-answer="${escapeAttribute(answer.id)}" data-drill-index="${nodes.get(answer.node_id)??0}" data-state="${escapeAttribute(answer.state)}" aria-pressed="${state.analyticsDrillCursor===(nodes.get(answer.node_id)??0)}"><span>${escapeHtml(answer.label)}</span><strong>${escapeHtml(answer.value)}</strong><small>${escapeHtml(answer.detail)}</small><em>${escapeHtml(humanizeStorefront(answer.truth_class))}</em></button>`).join('')}</div></section>`}

function renderSemanticPlanFlightRecorder(){
  const plan=state.semanticQueryPlan,error=state.semanticQueryError,metrics=state.metricRegistry?.metrics||[];const selected=plan?.stages?.find(stage=>stage.stage_id===state.semanticPlanStage)||plan?.stages?.[0];
  els.listTitle.textContent='Query Studio';els.listMeta.textContent=`Semantic Plan Flight Recorder · ${plan?'compiled':'staged'} · read only`;
  els.list.innerHTML=`<section class="semantic-flight-recorder" aria-label="Semantic Plan Flight Recorder">
    <header class="semantic-flight-hero"><div><span class="operator-label">QUESTION FORGE · ALLOWLISTED PLANNER</span><h2>See the plan before the data moves.</h2><p>Humans and agents compose governed semantic tokens. Every token locks into a parameterized, permission-stamped, bounded local read—never arbitrary SQL.</p></div><div class="semantic-flight-seal"><strong>${plan?plan.stages.length:'05'}</strong><span>governed stages</span><em>0 write authority</em></div></header>
    <form class="semantic-query-builder" data-semantic-plan-form><label>Metric<select name="metric">${metrics.map(metric=>`<option value="${escapeAttribute(metric.id)}" ${plan?.normalized_query.metrics[0]?.id===metric.id?'selected':''}>${escapeHtml(metric.name)}</option>`).join('')}</select></label><fieldset><legend>Dimensions</legend>${['product','channel','location','time'].map(dimension=>`<label><input type="checkbox" name="dimension" value="${dimension}" ${['product'].includes(dimension)?'checked':''}>${humanizeStorefront(dimension)}</label>`).join('')}</fieldset><label>Product filter<input name="product" placeholder="SKU or Card identity"></label><label>Grain<select name="grain">${['day','week','month'].map(value=>`<option>${value}</option>`).join('')}</select></label><label>Start<input type="date" name="start" value="2026-07-01"></label><label>End<input type="date" name="end" value="2026-07-11"></label><label>Comparison<select name="comparison"><option>none</option><option>previous_period</option><option>previous_year</option><option>plan</option></select></label><label>Limit<input type="number" name="limit" min="1" max="10000" value="250"></label><div><button type="reset">Reset</button><button type="button" data-semantic-cancel>Cancel</button><button type="submit" data-intent="primary">Compile safe plan</button></div></form>
    <section class="semantic-permission-strip" data-state="${error?'error':plan?'allowed':'pending'}"><strong>${error?'REFUSED':plan?'PERMISSION ALLOWED':'AWAITING TOKENS'}</strong><span>${error?escapeHtml(error.message):plan?`${escapeHtml(plan.permission_stamp.tenant_id)} · ${plan.permission_stamp.sphere_ids.map(escapeHtml).join(' · ')} · ${escapeHtml(plan.permission_stamp.policy_version)}`:'No query or permission decision has executed.'}</span><em>Authority effect none · external writes 0</em></section>
    ${error?`<section class="semantic-typed-error" role="alert"><span>${escapeHtml(error.code)}</span><h3>${escapeHtml(error.message)}</h3><p>Source control: ${escapeHtml(error.field||'query')} · Stage: ${escapeHtml(error.stage)}</p><button data-semantic-focus-error>Return to source control</button></section>`:''}
    ${plan?`<section class="semantic-plan-readouts">${[['Rows',plan.bounds.row_limit],['Memory',`${Math.round(plan.bounds.estimated_memory_bytes/1024)} KiB`],['Latency',`${Math.round(plan.bounds.estimated_latency_ms)} ms`],['Parameters',plan.statement.parameter_count]].map(([label,value])=>`<article><span>${label}</span><strong>${value}</strong></article>`).join('')}</section>
    <nav class="semantic-plan-views" role="tablist" aria-label="Semantic plan representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${state.semanticPlanRepresentation===view}" data-semantic-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${renderSemanticPlanRepresentation(plan)}
    <details class="semantic-machine-plan"><summary>Fingerprint + machine plan</summary><code>${escapeHtml(plan.query_fingerprint)}</code><pre>${escapeHtml(JSON.stringify(plan,null,2))}</pre></details>`:`<div class="semantic-plan-empty"><strong>No compiled plan.</strong><p>Choose one certified metric and compatible dimensions, then compile. Unsupported semantics return a typed refusal rather than a guessed query.</p></div>`}
    ${semanticPlanStateLab()}</section>`;
  renderSemanticStageDossier(selected,plan,error);bindSemanticPlanFlightRecorder();
}
function renderSemanticPlanRepresentation(plan){const view=state.semanticPlanRepresentation;if(view==='narrative')return `<article class="semantic-plan-narrative"><h3>This plan will…</h3><p>Read at most ${plan.bounds.row_limit} ${escapeHtml(plan.normalized_query.metrics[0].entity_grain)} facts, group them at ${escapeHtml(plan.normalized_query.grain)} grain, apply ${plan.statement.parameter_count} bound parameters, and assemble certified result cells under ${escapeHtml(plan.permission_stamp.policy_version)}.</p></article>`;if(view==='table')return `<div class="semantic-plan-table" role="region" aria-label="Complete plan stage table" tabindex="0"><table><thead><tr><th>#</th><th>Stage</th><th>Input grain</th><th>Output grain</th><th>Row bound</th><th>Parameterized</th></tr></thead><tbody>${plan.stages.map((stage,index)=>`<tr><td>${index+1}</td><th>${escapeHtml(stage.label)}</th><td>${escapeHtml(stage.input_grain)}</td><td>${escapeHtml(stage.output_grain)}</td><td>${stage.row_bound}</td><td>${stage.parameterized?'Yes':'No'}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="semantic-plan-json">${escapeHtml(JSON.stringify(plan,null,2))}</pre>`;if(view==='explain')return `<article class="semantic-plan-explain"><h3>Why this plan is safe</h3><p>Only certified metric IDs and compatible dimensions enter. The table/view vocabulary is closed, every caller value stays in the parameter array, permission and bounds precede execution, and cancellation is typed. SQL writes, arbitrary expressions, permission changes, and external writes are absent.</p><code>${escapeHtml(plan.query_fingerprint)}</code></article>`;return `<ol class="semantic-stage-graph">${plan.stages.map((stage,index)=>`<li><button data-semantic-stage="${stage.stage_id}" data-state="${stage.stage_id===state.semanticPlanStage?'selected':'planned'}"><span>${String(index+1).padStart(2,'0')}</span><strong>${escapeHtml(stage.label)}</strong><small>${escapeHtml(stage.input_grain)} → ${escapeHtml(stage.output_grain)}</small><em>≤ ${stage.row_bound} rows</em></button></li>`).join('')}</ol>`;}
function semanticPlanStateLab(){return `<details class="semantic-plan-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states</summary><div>${['loading','empty','partial','stale','offline','error','mixed_truth','privacy_suppressed'].map(value=>`<article><strong>${humanizeStorefront(value)}</strong><span>${escapeHtml({loading:'Stage topology remains reserved while compilation channels.',empty:'No certified tokens compile; suggestions remain governed.',partial:'Unsupported dimensions stop at their exact control.',stale:'Last-known-good plan remains fingerprinted and labeled.',offline:'Local registry and planner remain available; execution pauses.',error:'Typed refusal preserves every entered token.',mixed_truth:'Truth classes remain explicit parameters.',privacy_suppressed:'Suppressed values never enter plan, DOM, or accessibility tree.'}[value])}</span></article>`).join('')}</div></details>`;}
function renderSemanticStageDossier(stage,plan,error){if(error){els.inspectorBody.innerHTML=`<section class="semantic-stage-dossier"><span class="operator-label">TYPED REFUSAL</span><h3>${escapeHtml(error.code)}</h3><p>${escapeHtml(error.message)}</p><pre>${escapeHtml(JSON.stringify(error,null,2))}</pre></section>`;return;}if(!stage){els.inspectorBody.innerHTML='<p class="empty">Compile a plan to inspect its stages.</p>';return;}els.inspectorBody.innerHTML=`<section class="semantic-stage-dossier" tabindex="-1"><span class="operator-label">SELECTED PLAN STAGE</span><h3>${escapeHtml(stage.label)}</h3><code>${escapeHtml(stage.stage_id)}</code><dl><div><dt>Input grain</dt><dd>${escapeHtml(stage.input_grain)}</dd></div><div><dt>Output grain</dt><dd>${escapeHtml(stage.output_grain)}</dd></div><div><dt>Row bound</dt><dd>${stage.row_bound}</dd></div><div><dt>Parameters</dt><dd>${stage.parameterized?'Bound only':'Refused'}</dd></div><div><dt>Permission</dt><dd>${escapeHtml(plan.permission_stamp.decision)} · ${escapeHtml(plan.permission_stamp.actor_ref)}</dd></div></dl><details><summary>Statement evidence</summary><pre>${escapeHtml(JSON.stringify(plan.statement,null,2))}</pre></details></section>`;}
function bindSemanticPlanFlightRecorder(){const root=els.list,form=root.querySelector('[data-semantic-plan-form]');form?.addEventListener('submit',async event=>{event.preventDefault();const data=new FormData(form),metric=data.get('metric'),dimensions=data.getAll('dimension'),product=data.get('product')?.trim();const body={query_id:'hapa://analytics/query/flight-recorder-preview',metrics:[metric],dimensions,filters:product?[{dimension:'product',op:'eq',value:product}]:[],grain:data.get('grain'),period:{start:`${data.get('start')}T00:00:00Z`,end:`${data.get('end')}T00:00:00Z`,timezone:'America/Los_Angeles'},comparison:data.get('comparison'),sort:[{field:'event_time',direction:'asc'}],limit:Number(data.get('limit')),truth_classes:['fixture_proof','source_backed','derived'],authorization:{actor_ref:'hapa://actor/local-operator',tenant_id:'tenant:hapa',allowed_tenants:['tenant:hapa'],sphere_ids:['sphere:all-business'],allowed_spheres:['sphere:all-business'],permissions:['analytics:read'],policy_version:'analytics-read-v1'}};state.semanticQueryError=null;const response=await authenticatedFetch('/v1/analytics/query-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const payload=await response.json();if(payload.ok){state.semanticQueryPlan=payload;state.semanticPlanStage=payload.stages[0].stage_id;}else{state.semanticQueryError=payload.error;state.semanticQueryPlan=null;}renderSemanticPlanFlightRecorder();});root.querySelector('[data-semantic-cancel]')?.addEventListener('click',()=>{state.semanticQueryPlan=null;state.semanticQueryError={code:'query_cancelled',message:'Compilation cancelled before execution.',field:'query',stage:'compose',external_writes:0};renderSemanticPlanFlightRecorder();});root.querySelectorAll('[data-semantic-stage]').forEach(button=>button.addEventListener('click',()=>{state.semanticPlanStage=button.dataset.semanticStage;renderSemanticPlanFlightRecorder();requestAnimationFrame(()=>els.inspectorBody.querySelector('.semantic-stage-dossier')?.focus());}));root.querySelectorAll('[data-semantic-view]').forEach(button=>button.addEventListener('click',()=>{state.semanticPlanRepresentation=button.dataset.semanticView;renderSemanticPlanFlightRecorder();}));root.querySelector('[data-semantic-focus-error]')?.addEventListener('click',()=>form?.querySelector(`[name="${state.semanticQueryError?.field?.split('.')[0]||'metric'}"]`)?.focus());}

function renderMetricCodex(){
  const payload=state.metricRegistry||{metrics:[],summary:{},facets:{},operational_states:{}};const selected=payload.selected;const summary=payload.summary||{};
  els.listTitle.textContent='Metric Library';els.listMeta.textContent=`${summary.metric_count||0} governed metrics · ${summary.version_count||0} versions · read-only`;
  els.list.innerHTML=`<section class="metric-codex" aria-label="Governed Metric Codex">
    <header class="metric-codex-hero"><div><span class="operator-label">METRIC CODEX · ONE SEMANTIC SPINE</span><h2>Ask once. Measure consistently.</h2><p>Search the definitions humans and agents use together. Formula, grain, ownership, sensitivity, lifecycle, evidence, and dimension compatibility remain inseparable.</p></div><div class="metric-codex-seal" aria-label="Registry has zero mutation authority"><strong>${summary.metric_count||0}</strong><span>canonical metrics</span><em>0 implicit actions</em></div></header>
    <section class="metric-readouts" aria-label="Metric registry summary">${metricReadout('Lifecycle',summary.lifecycle)}${metricReadout('Certification',summary.certification)}${metricReadout('Owners',summary.owners)}${metricReadout('Sensitivity',summary.sensitivities)}</section>
    <form class="metric-filter-rail" data-metric-filters><label><span>Question or ID</span><input name="q" value="${escapeAttribute(state.metricFilters.q)}" placeholder="e.g. revenue after refunds"></label>${metricFilterSelect('domain','Domain',payload.facets?.domain)}${metricFilterSelect('owner','Owner',payload.facets?.owner)}${metricFilterSelect('lifecycle','Lifecycle',payload.facets?.lifecycle)}${metricFilterSelect('sensitivity','Sensitivity',payload.facets?.sensitivity)}${metricFilterSelect('certification','Certification',payload.facets?.certification)}<button type="submit" data-intent="primary">Search Codex</button><button type="reset">Clear</button></form>
    <nav class="metric-view-tabs" role="tablist" aria-label="Metric representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${state.metricRepresentation===view}" data-metric-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>
    <section class="metric-library" data-metric-library>${renderMetricRepresentation(payload)}</section>
    ${selected?`<section class="metric-compatibility" aria-label="Dimension compatibility lattice"><header><div><span class="operator-label">COMPATIBILITY LATTICE</span><h3>${escapeHtml(selected.name)} · ${escapeHtml(selected.entity_grain)} × ${escapeHtml(selected.time_grain)}</h3></div><p>Valid dimensions light; rejected dimensions remain visible with exact semantic reasons.</p></header><div>${(payload.compatibility?.dimensions||[]).map(dimension=>`<article data-state="${escapeAttribute(dimension.status)}"><span>${dimension.valid?'◆':'◇'}</span><strong>${escapeHtml(dimension.dimension_ref.split('/').pop())}</strong><em>${escapeHtml(humanizeStorefront(dimension.status))}</em><p>${escapeHtml(dimension.reason)}</p></article>`).join('')}</div></section>`:''}
    <details class="metric-state-lab"><summary>Operational states and recovery contract</summary><div>${Object.entries(payload.operational_states||{}).map(([key,value])=>`<article><strong>${escapeHtml(humanizeStorefront(key))}</strong><span>${escapeHtml(value)}</span></article>`).join('')}</div></details>
  </section>`;
  renderMetricDossier(payload);bindMetricCodex();
}

function metricReadout(label,values={}){return `<article><span>${escapeHtml(label)}</span><strong>${Object.values(values).reduce((sum,value)=>sum+Number(value||0),0)}</strong><small>${Object.entries(values).map(([key,value])=>`${humanizeStorefront(key)} ${value}`).join(' · ')||'None registered'}</small></article>`;}
function metricFilterSelect(name,label,values=[]){return `<label><span>${escapeHtml(label)}</span><select name="${escapeAttribute(name)}"><option value="">All</option>${(values||[]).map(value=>`<option value="${escapeAttribute(value)}" ${state.metricFilters[name]===value?'selected':''}>${escapeHtml(humanizeStorefront(value))}</option>`).join('')}</select></label>`;}
function renderMetricRepresentation(payload){const metrics=payload.metrics||[],selected=payload.selected;
  if(!metrics.length)return '<div class="metric-empty"><strong>No governed metrics match.</strong><p>Clear one or more filters; no browser fallback calculation will be substituted.</p></div>';
  if(state.metricRepresentation==='narrative')return `<div class="metric-narrative"><h3>${escapeHtml(selected.name)} means…</h3><p>${escapeHtml(selected.description)}</p><p>It is calculated as <code>${escapeHtml(selected.expression)}</code>, aggregated by <strong>${escapeHtml(selected.aggregation)}</strong>, and interpreted at <strong>${escapeHtml(selected.entity_grain)} × ${escapeHtml(selected.time_grain)}</strong>.</p><p>Nulls: ${escapeHtml(selected.null_behavior.input_null)}. Zero denominator: ${escapeHtml(selected.zero_behavior.denominator_zero)}.</p></div>`;
  if(state.metricRepresentation==='table')return `<div class="metric-table" role="region" aria-label="Complete metric table" tabindex="0"><table><thead><tr><th>Metric</th><th>Version</th><th>Formula</th><th>Aggregation</th><th>Grain</th><th>Unit</th><th>Owner</th><th>Lifecycle</th><th>Certification</th><th>Sensitivity</th></tr></thead><tbody>${metrics.map(metric=>`<tr data-metric-row="${escapeAttribute(metric.id)}"><th>${escapeHtml(metric.name)}<small>${escapeHtml(metric.id)}</small></th><td>${escapeHtml(metric.version)}</td><td><code>${escapeHtml(metric.expression)}</code></td><td>${escapeHtml(metric.aggregation)} · ${escapeHtml(metric.additivity.classification)}</td><td>${escapeHtml(metric.entity_grain)} × ${escapeHtml(metric.time_grain)}</td><td>${escapeHtml(metric.unit.code)}</td><td>${escapeHtml(metric.owner.team)}</td><td>${escapeHtml(metric.lifecycle.state)}</td><td>${escapeHtml(metric.certification.status)}</td><td>${escapeHtml(metric.sensitivity.class)}</td></tr>`).join('')}</tbody></table></div>`;
  if(state.metricRepresentation==='json')return `<pre class="metric-json">${escapeHtml(JSON.stringify({selected,compatibility:payload.compatibility,versions:payload.versions,audit:payload.audit},null,2))}</pre>`;
  if(state.metricRepresentation==='explain')return `<div class="metric-explain"><h3>Why this definition is governed</h3><dl><div><dt>Numerator</dt><dd>${escapeHtml(selected.numerator.expression)} · ${escapeHtml(selected.numerator.semantic_role)}</dd></div><div><dt>Denominator</dt><dd>${escapeHtml(selected.denominator.expression)} · ${escapeHtml(selected.denominator.semantic_role)}</dd></div><div><dt>Additivity</dt><dd>${escapeHtml(selected.additivity.reason)}</dd></div><div><dt>Truth + freshness</dt><dd>${escapeHtml(selected.truth.class)} · ${escapeHtml(selected.freshness.status)} as of ${escapeHtml(selected.freshness.as_of)}</dd></div><div><dt>Lineage</dt><dd>${escapeHtml(selected.lineage.strategy_id)} ${escapeHtml(selected.lineage.strategy_version)} · ${escapeHtml(selected.lineage.transformation_digest)}</dd></div></dl></div>`;
  return `<div class="metric-resource-grid">${metrics.map(metric=>`<button class="metric-resource-card ${selected?.id===metric.id?'selected':''}" data-metric-id="${escapeAttribute(metric.id)}" data-state="${escapeAttribute(metric.lifecycle.state)}"><span>${escapeHtml(metric.domain)} · ${escapeHtml(metric.version)}</span><strong>${escapeHtml(metric.name)}</strong><p>${escapeHtml(metric.question_aliases[0])}</p><div><em>${escapeHtml(metric.certification.status)}</em><em>${escapeHtml(metric.owner.team)}</em><em>${escapeHtml(metric.sensitivity.class)}</em></div><small>${escapeHtml(metric.entity_grain)} × ${escapeHtml(metric.time_grain)}</small></button>`).join('')}</div>`;
}

function renderMetricDossier(payload){const metric=payload.selected;if(!metric){els.inspectorBody.innerHTML='<p class="empty">No metric selected.</p>';return;}const comparison=payload.comparison;
  els.inspectorBody.innerHTML=`<section class="metric-dossier" tabindex="-1"><span class="operator-label">RESIDENT METRIC DOSSIER</span><h2>${escapeHtml(metric.name)}</h2><code>${escapeHtml(metric.id)}@${escapeHtml(metric.version)}</code><div class="metric-dossier-badges"><span>${escapeHtml(metric.lifecycle.state)}</span><span>${escapeHtml(metric.certification.status)}</span><span>${escapeHtml(metric.sensitivity.class)}</span></div><p>${escapeHtml(metric.description)}</p><dl><div><dt>Expression</dt><dd><code>${escapeHtml(metric.expression)}</code></dd></div><div><dt>Aggregation</dt><dd>${escapeHtml(metric.aggregation)} · ${escapeHtml(metric.additivity.classification)}</dd></div><div><dt>Grain</dt><dd>${escapeHtml(metric.entity_grain)} × ${escapeHtml(metric.time_grain)}</dd></div><div><dt>Null / zero</dt><dd>${escapeHtml(metric.null_behavior.input_null)} · ${escapeHtml(metric.zero_behavior.denominator_zero)}</dd></div><div><dt>Owner</dt><dd>${escapeHtml(metric.owner.team)} · ${escapeHtml(metric.owner.identity_ref)}</dd></div><div><dt>Usage lineage</dt><dd>${(metric.usage_lineage||[]).map(item=>escapeHtml(typeof item==='string'?item:JSON.stringify(item))).join('<br>')||'No registered consumers'}</dd></div></dl><section class="metric-version-timeline"><h3>Version + lifecycle timeline</h3>${(payload.versions||[]).map(version=>`<article data-state="${escapeAttribute(version.lifecycle.state)}"><strong>${escapeHtml(version.version)}</strong><span>${escapeHtml(version.lifecycle.state)} · ${escapeHtml(version.certification.status)}</span><small>${escapeHtml(version.updated_at)}</small></article>`).join('')}</section>${comparison?`<details open><summary>${comparison.differences.length} field changes in latest comparison</summary><div class="metric-diff">${comparison.differences.map(item=>`<article><strong>${escapeHtml(item.path)}</strong><del>${escapeHtml(JSON.stringify(item.before))}</del><ins>${escapeHtml(JSON.stringify(item.after))}</ins></article>`).join('')}</div></details>`:''}<button data-metric-lifecycle-preview>Preview lifecycle transition</button><div class="metric-preview" role="status">${state.metricLifecyclePreview?escapeHtml(state.metricLifecyclePreview.authorized?'Authorized preview only · no mutation':state.metricLifecyclePreview.reasons.join(' · ')):'No lifecycle preview requested.'}</div><p>Preview authority only · registry mutations 0 · external writes 0</p></section>`;
}

function bindMetricCodex(){
  els.list.querySelectorAll('[data-metric-id]').forEach(button=>button.addEventListener('click',async()=>{const params=new URLSearchParams({metric_id:button.dataset.metricId,...Object.fromEntries(Object.entries(state.metricFilters).filter(([,value])=>value))});state.metricRegistry=await api(`/v1/analytics/metrics?${params}`);state.metricLifecyclePreview=null;renderMetricCodex();requestAnimationFrame(()=>els.inspectorBody.querySelector('.metric-dossier')?.focus());}));
  els.list.querySelectorAll('[data-metric-view]').forEach(button=>button.addEventListener('click',()=>{state.metricRepresentation=button.dataset.metricView;renderMetricCodex();}));
  const form=els.list.querySelector('[data-metric-filters]');form?.addEventListener('submit',async event=>{event.preventDefault();state.metricFilters={...state.metricFilters,...Object.fromEntries(new FormData(form))};state.metricRegistry=null;await loadAnalyticsContracts();renderMetricCodex();});form?.addEventListener('reset',async event=>{event.preventDefault();state.metricFilters={q:'',domain:'',owner:'',lifecycle:'',sensitivity:'',certification:''};state.metricRegistry=null;await loadAnalyticsContracts();renderMetricCodex();});
  els.inspectorBody.querySelector('[data-metric-lifecycle-preview]')?.addEventListener('click',async()=>{const metric=state.metricRegistry.selected;const params=new URLSearchParams({metric_id:metric.id,version:metric.version,to_state:metric.lifecycle.state==='draft'?'certified':'deprecated',authorized:'true'});state.metricLifecyclePreview=await api(`/v1/analytics/metrics/lifecycle-preview?${params}`);renderMetricDossier(state.metricRegistry);});
}

function analyticsContextField(name, value, label, type = 'text') { return `<label><span>${escapeHtml(label)}</span><input name="${escapeAttribute(name)}" type="${type}" value="${escapeAttribute(value || '')}" placeholder="all"></label>`; }

function renderAnalyticsDossier(node, graph, context) {
  els.inspectorBody.innerHTML = node ? `<section class="analytics-dossier" tabindex="-1"><span class="operator-label">Resident dossier · ${escapeHtml(node.stage)}</span><h2>${escapeHtml(node.label)}</h2><div class="kv"><span>Stable ref</span><strong>${escapeHtml(node.stable_ref)}</strong></div><div class="kv"><span>Truth class</span><strong>${escapeHtml(node.truth_class)}</strong></div><div class="kv"><span>Object</span><strong>${escapeHtml(node.object_ref?.contract)} · ${escapeHtml(node.object_ref?.id)}</strong></div><div class="kv"><span>Context</span><strong>${escapeHtml(context.role || 'blended')} · ${escapeHtml(context.sphere || 'all')}</strong></div><p>Opening action details never executes an action. Evidence references remain immutable.</p><button data-copy-dossier>Copy stable reference</button><details><summary>Explain</summary><pre>${escapeHtml(JSON.stringify({node,path_ref:graph.path_ref,context},null,2))}</pre></details></section>` : '<p class="empty">Select a drill stage.</p>';
}

function bindAnalyticsSwitchboard() {
  els.list.querySelectorAll('[data-control-answer]').forEach(button=>button.addEventListener('click',()=>{state.analyticsDrillCursor=Number(button.dataset.drillIndex);renderAnalyticSwitchboard();requestAnimationFrame(()=>els.inspectorBody.querySelector('.analytics-dossier')?.focus());}));
  els.list.querySelectorAll('[data-analytics-route]').forEach(button=>button.addEventListener('click',()=>{setActiveNav(button.dataset.analyticsRoute);renderView();}));
  els.list.querySelectorAll('[data-drill-cursor]').forEach(button=>button.addEventListener('click',()=>{state.analyticsDrillCursor=Number(button.dataset.drillCursor);renderAnalyticSwitchboard();requestAnimationFrame(()=>els.inspectorBody.querySelector('.analytics-dossier')?.focus());}));
  els.list.querySelectorAll('[data-drill-step]').forEach(button=>button.addEventListener('click',()=>{state.analyticsDrillCursor=Math.max(0,Math.min((state.performanceDrill?.nodes?.length||1)-1,state.analyticsDrillCursor+Number(button.dataset.drillStep)));renderAnalyticSwitchboard();}));
  els.list.querySelector('[data-drill-clear]')?.addEventListener('click',()=>{state.analyticsDrillCursor=0;renderAnalyticSwitchboard();});
  els.list.querySelector('[data-copy-drill]')?.addEventListener('click',async()=>{await navigator.clipboard?.writeText(state.performanceDrill?.path_ref||'');els.asyncStatus.textContent='Stable performance drill path copied.';});
  els.list.querySelector('[data-copy-analytics-context]')?.addEventListener('click',async()=>{await navigator.clipboard?.writeText(location.href);els.asyncStatus.textContent='Reload-safe analytics context link copied.';});
  els.inspectorBody.querySelector('[data-copy-dossier]')?.addEventListener('click',async()=>{await navigator.clipboard?.writeText(state.performanceDrill?.nodes?.[state.analyticsDrillCursor]?.stable_ref||'');els.asyncStatus.textContent='Stable dossier reference copied.';});
  const form=els.list.querySelector('[data-analytics-context-form]');
  form?.addEventListener('reset',event=>{event.preventDefault();const url=new URL(location.href);for(const key of Object.keys(state.analyticsContext?.context||{}))url.searchParams.delete(key);url.searchParams.set('role','blended');history.pushState({},'',url);loadAnalyticsContracts().then(()=>renderAnalyticSwitchboard());});
  form?.addEventListener('submit',async event=>{event.preventDefault();const data=Object.fromEntries(new FormData(form));const url=new URL(location.href);for(const [key,value] of Object.entries(data))value?url.searchParams.set(key,value):url.searchParams.delete(key);url.searchParams.set('role',state.managementContext.role||'blended');history.pushState({},'',url);await loadAnalyticsContracts();renderAnalyticSwitchboard();els.asyncStatus.textContent='Analytics context applied; permission and authority unchanged.';});
}

function renderItems() {
  useListMode();
  els.runForecast.disabled = !state.selected;
  syncItemFilterOptions();
  const visibleItems = filterItems(state.items);
  els.listTitle.textContent = 'Item Master';
  els.listMeta.textContent = `${visibleItems.length} of ${state.items.length} rows`;
  els.list.innerHTML = `
    ${renderItemTelemetry(visibleItems)}
    ${visibleItems.map(item => `
    <article class="row product-row ${state.selected?.sku_id === item.sku_id ? 'selected' : ''}" data-sku="${escapeHtml(item.sku)}">
      ${operatorProductIdentity(productIdentityForSku(item.sku, item), { title: item.sku, subtitle: `${item.sku_name} / ${item.brand || ''} / ${item.category || ''}` })}
      <span class="badge">${escapeHtml(item.status)}</span>
    </article>
  `).join('') || '<p class="empty">No items yet.</p>'}
  `;
  els.list.querySelectorAll('.row').forEach(row => {
    row.addEventListener('click', async () => {
      const payload = await api(`/v1/items/${encodeURIComponent(row.dataset.sku)}`);
      state.selected = payload.item;
      renderInspector(payload.item);
      renderItems();
    });
  });
}

async function loadCardCatalog({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const filter = state.cardCatalogFilters;
  const params = new URLSearchParams({ limit: '60', include_thumbnail: 'true' });
  for (const [key, value] of Object.entries(filter)) if (value) params.set(key, value);
  try {
    const multiverseParams=new URLSearchParams({view:state.cardMultiverseView});
    if(filter.query)multiverseParams.set('q',filter.query);
    for(const [axis,value] of Object.entries(state.cardMultiverseFilters))if(value)multiverseParams.set(axis,value);
    const selectedId=new URL(location.href).searchParams.get('selected_card');if(selectedId)multiverseParams.set('selected',selectedId);
    const [status, inventory, groups, quarantine, products, multiverse] = await Promise.all([
      api('/v1/card-catalog/status'),
      api('/v1/card-inventory'),
      api('/v1/card-groups'),
      api('/v1/card-quarantine'),
      api(`/v1/card-products?${params}`),
      api(`/v2/card-query?${multiverseParams}`)
    ]);
    state.cardCatalog = { status, inventory, groups: groups.groups || [], quarantine: quarantine.quarantine || [], products };
    state.cardMultiverse=multiverse;
    if (render) renderCardShop();
    return state.cardCatalog;
  } catch (error) {
    state.cardCatalog = { error: error.message };
    if (render) renderCardShop();
    return state.cardCatalog;
  }
}

async function loadStorefrontCatalog({ render = true } = {}) {
  if (state.auth.status !== 'signed_in') return null;
  const sf = state.storefront;
  const pageSize = matchMedia('(max-width:480px)').matches ? 12 : 24;
  const params = new URLSearchParams({ limit: String(pageSize), offset: String(sf.offset || 0), sort: sf.sort, session_key: sf.sessionKey });
  if (sf.query) params.set('query', sf.query);
  if (sf.category) params.set('category', sf.category);
  if (sf.sourceFamily) params.set('source_family', sf.sourceFamily);
  if (sf.mediaType) params.set('media_type', sf.mediaType);
  if (sf.stockState) params.set('stock_state', sf.stockState);
  try {
    const [catalog, session, recommendations, decks] = await Promise.all([
      api(`/v1/storefront/catalog?${params}`),
      api(`/v1/storefront/session?session_key=${encodeURIComponent(sf.sessionKey)}`),
      api(`/v1/storefront/recommendations?session_key=${encodeURIComponent(sf.sessionKey)}&limit=8`),
      api(`/v1/storefront/decks?session_key=${encodeURIComponent(sf.sessionKey)}`)
    ]);
    sf.catalog = catalog;
    sf.session = session;
    sf.recommendations = recommendations.recommendations || [];
    sf.deckPayload=decks;
    await migrateLegacyDeckIfNeeded(sf);
    syncNamedDeckProjection(sf);
    const savedIds=[...(session.session?.wishlist||[]),...(session.session?.recently_viewed||[])];
    if(savedIds.length){const hydrated=await api('/v1/storefront/products/hydrate',{method:'POST',body:JSON.stringify({ids:savedIds})});sf.hydrated.wishlist=hydrated.products.filter(product=>(session.session?.wishlist||[]).includes(product.product_id));sf.hydrated.recent=hydrated.products.filter(product=>(session.session?.recently_viewed||[]).includes(product.product_id));}
    sf.error = '';
    if (sf.pendingProductId) {
      const pending = sf.pendingProductId;
      sf.pendingProductId = '';
      await loadStorefrontProduct(pending);
      return sf.catalog;
    }
  } catch (error) {
    sf.error = error.message;
  }
  if (render && state.view === 'storefront') renderStorefront();
  return sf.catalog;
}

async function migrateLegacyDeckIfNeeded(sf){if((sf.deckPayload?.state?.decks||[]).length||!sf.deck.length)return;const observed='2026-07-10T00:00:00.000Z';const command={type:'create',idempotency_key:`legacy-deck-import:${sf.sessionKey}`,deck_id:`buyer-deck:legacy:${sf.sessionKey}`,name:'Imported Capability Deck',zones:{library:[],active:sf.deck.slice(0,7).map(card_identity_id=>({card_identity_id,role:'active_member'})),sideboard:sf.deck.slice(7,10).map(card_identity_id=>({card_identity_id,role:'sideboard_member'}))},relations:[],provenance:{truth_class:'buyer_local_legacy_import',evidence:[{ref:'localStorage:hapaCatalogStorefrontDeck.v2',truth_status:'buyer_authored',observed_at:observed}]},reason:'One-time import of the legacy local Deck list',occurred_at:observed};const payload=await api('/v1/storefront/decks/commands',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,command})});if(payload.ok){sf.deckPayload={ok:true,state:payload.state,state_checksum:payload.state_checksum,external_writes:0};localStorage.removeItem(STOREFRONT_DECK_STORAGE_KEY);localStorage.setItem('hapaCatalogNamedDeckMigration.v1',JSON.stringify({deck_id:command.deck_id,imported_at:observed}));}}
function selectedNamedDeck(sf=state.storefront){const decks=sf.deckPayload?.state?.decks||[];return decks.find(deck=>deck.deck_id===sf.selectedDeckId)||decks.find(deck=>deck.status==='active')||decks[0]||null;}
function currentNamedDeckRevision(deck){return deck?.revisions?.find(revision=>revision.revision_id===deck.current_revision_id)||deck?.revisions?.at(-1)||null;}
function syncNamedDeckProjection(sf=state.storefront){const deck=selectedNamedDeck(sf);sf.selectedDeckId=deck?.deck_id||'';const revision=currentNamedDeckRevision(deck);sf.deck=revision?[...revision.zones.active,...revision.zones.sideboard,...revision.zones.library].map(entry=>entry.card_identity_id):[];}
async function runNamedDeckCommand(command){const sf=state.storefront;const payload=await api('/v1/storefront/decks/commands',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,command:{idempotency_key:`web-deck:${crypto.randomUUID()}`,occurred_at:new Date().toISOString(),reason:`Buyer ${command.type} in Named Deck Library`,...command}})});if(!payload.ok)throw new Error(payload.message||'Deck command failed.');sf.deckPayload={ok:true,state:payload.state,state_checksum:payload.state_checksum,updated_at:payload.updated_at,external_writes:0};if(payload.result?.deck_id)sf.selectedDeckId=payload.result.deck_id;syncNamedDeckProjection(sf);recordMerchandisingEvent('deck_edited','buyer_deck',payload.result?.deck_id||command.deck_id||'new','deck',{command_type:command.type,truth_class:'buyer_authored_composition'});return payload;}

async function toggleStorefrontDeckProduct(product){
  const sf=state.storefront,id=product.product_id,name=product.name||'Card',role=capabilityRoleForProduct(product),deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),exists=sf.deck.includes(id);
  if(!deck){await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:${crypto.randomUUID()}`,name:'My Capability Deck',zones:{library:[],active:[{card_identity_id:id,role}],sideboard:[]},relations:[],provenance:{truth_class:'buyer_authored',evidence:[{ref:`storefront:${sf.sessionKey}`,truth_status:'buyer_authored',observed_at:new Date().toISOString()}]}});return `${name} started My Capability Deck.`;}
  const zones=structuredClone(revision.zones);for(const zone of ['library','active','sideboard'])zones[zone]=zones[zone].filter(entry=>entry.card_identity_id!==id);
  if(!exists){const count=zones.active.length+zones.sideboard.length+zones.library.length;if(count>=30)throw new Error('This Deck has reached its 30-Card library capacity.');const target=zones.active.length<7?'active':zones.sideboard.length<3?'sideboard':'library';zones[target].push({card_identity_id:id,role});}
  await runNamedDeckCommand({type:'version',deck_id:deck.deck_id,zones});return exists?`${name} removed in a new immutable revision.`:`${name} staged as ${humanizeStorefront(role)} in a new immutable revision.`;
}

let storefrontMobileDockTimer;
function acknowledgeStorefrontMobileDock(message){const sf=state.storefront;clearTimeout(storefrontMobileDockTimer);sf.mobileDockMessage=message;renderStorefront();storefrontMobileDockTimer=setTimeout(()=>{sf.mobileDockMessage='';const dock=els.storefrontRoot.querySelector('.sf-mobile-dock');if(dock)dock.dataset.state='idle';},220);}

async function loadStorefrontProduct(productId) {
  const sf = state.storefront;
  const payload = await api(`/v1/storefront/products/${encodeURIComponent(productId)}?session_key=${encodeURIComponent(sf.sessionKey)}`);
  sf.product = payload.product;
  sf.mobileSelectedProductId = productId;
  sf.selectedMediaIndex = 0;
  sf.mediaFilter = 'all';
  sf.theaterOpen = false;
  sf.constellation = await api(`/v1/storefront/constellation/${encodeURIComponent(productId)}?session_key=${encodeURIComponent(sf.sessionKey)}`).catch(()=>null);
  sf.selectedOfferId = payload.product.offers.find(offer => offer.availability.status !== 'out_of_stock')?.offer_id || payload.product.offers[0]?.offer_id || '';
  sf.recommendations = payload.recommendations || [];
  sf.screen = 'product';
  sf.message = '';
  sf.error = '';
  document.title = `${payload.product.name} · Hapa Cards`;
  updateStorefrontUrl({ product: productId, storefront: 'product' }, true);
  renderStorefront();
  requestAnimationFrame(() => els.storefrontRoot.querySelector('.sf-product-title')?.focus());
}

async function refreshStorefrontSession() {
  state.storefront.session = await api(`/v1/storefront/session?session_key=${encodeURIComponent(state.storefront.sessionKey)}`);
  return state.storefront.session;
}

function renderStorefront() {
  const sf = state.storefront;
  if (sf.screen !== 'product') document.title = 'Hapa Cards · .hapaCatalog';
  els.storefrontRoot.hidden = false;
  if (!sf.catalog && !sf.error) {
    els.storefrontRoot.innerHTML = `<div class="sf-loading hapa-panel" data-state="channeling" role="status"><span class="sf-orbit" aria-hidden="true"></span><strong>Opening the Hapa Card atelier…</strong><p>Resolving source-backed Cards, offers, media inventory, and buyer-safe commerce truth.</p></div>`;
    loadStorefrontCatalog();
    return;
  }
  const cartCount = sf.session?.session?.cart?.reduce((sum, line) => sum + Number(line.quantity || 0), 0) || 0;
  const compareCount = sf.session?.session?.compare_items?.length || 0;
  const wishlistCount = sf.session?.session?.wishlist?.length || 0;
  els.storefrontRoot.innerHTML = `
    <a class="sf-skip" href="#sfMain">Skip to products</a>
    <header class="sf-header hapa-panel">
      <button class="sf-brand" data-sf-action="home" aria-label="Hapa Cards Storefront home"><span class="sf-brand-mark" aria-hidden="true">H</span><span><strong>HAPA CARDS</strong><small>THE PROTOCOL ATELIER</small></span></button>
      <form class="sf-search" data-sf-form="search" role="search"><label class="visually-hidden" for="sfSearch">Search Hapa Cards</label><input id="sfSearch" class="hapa-input" name="query" type="search" value="${escapeAttribute(sf.query)}" placeholder="Try “video-rich tactical avatar for a team”…" autocomplete="off" aria-controls="sfSuggestions" aria-expanded="${Boolean(sf.suggestions?.products?.length)}"><button class="hapa-btn" data-intent="primary">Search</button>${storefrontSuggestions(sf)}</form>
      <nav class="sf-utility" aria-label="Storefront utilities">
        <button data-sf-action="compare" aria-label="Compare Cards, ${compareCount} selected">Compare <b>${compareCount}</b></button>
        <button data-sf-action="wishlist" aria-label="Wishlist, ${wishlistCount} saved">Saved <b>${wishlistCount}</b></button>
        <button data-sf-action="orders">Orders</button>
        <button class="sf-cart-trigger" data-sf-action="cart" aria-label="Cart, ${cartCount} items">Cart <b>${cartCount}</b></button>
        <button class="sf-exit" data-sf-action="exit">Operator</button>
      </nav>
    </header>
    <nav class="sf-portals" aria-label="Card Multiverse navigation"><button data-sf-action="home" ${sf.screen==='home'?'aria-current="page"':''}>Explore</button><button data-sf-action="reveals" ${sf.screen==='reveals'?'aria-current="page"':''}>Reveal</button><button data-sf-action="outcomes" ${sf.screen==='outcomes'?'aria-current="page"':''}>Learn</button><button data-sf-action="atlas" ${sf.screen==='atlas'?'aria-current="page"':''}>Relationships</button><button data-sf-action="recipes" ${sf.screen==='recipes'?'aria-current="page"':''}>Recipes</button><button data-sf-action="deck" ${sf.screen==='deck'?'aria-current="page"':''}>Build <b>${sf.deck.length}</b></button><button data-sf-action="equip" ${sf.screen==='equip'?'aria-current="page"':''}>Equip <b>${sf.equipPlacements.length}</b></button><button data-sf-action="build-compare" ${sf.screen==='build-compare'?'aria-current="page"':''}>Build Diff</button><button data-sf-action="compare" ${sf.screen==='compare'?'aria-current="page"':''}>Compare <b>${compareCount}</b></button><button data-sf-action="cart" ${sf.screen==='cart'?'aria-current="page"':''}>Shop <b>${cartCount}</b></button><button data-sf-action="owned" ${sf.screen==='owned'?'aria-current="page"':''}>Own</button><button data-sf-action="motion" ${sf.screen==='motion'?'aria-current="page"':''}>Motion Wall</button><span class="spacer"></span>${storefrontPreferenceButton('muted',!sf.preferences.muted,'Sound on','Sound muted','Preview sound')}${storefrontPreferenceButton('autoplayPreviews',sf.preferences.autoplayPreviews,'Living Cards','Static Cards','Motion previews')}${storefrontPreferenceButton('reduceData',sf.preferences.reduceData,'Data saver on','Full media','Data saver')}</nav>
    <div class="sf-truthbar" role="note"><span>● Local atelier</span><span>Source-backed Cards + media</span><span>Fixture-reference prices</span><span>Test checkout · zero external charges</span></div>
    <div id="sfStatus" class="sf-live" data-state="${sf.error?'error':'success'}" role="status" aria-live="assertive">${escapeHtml(sf.error || sf.message || sf.mobileDockMessage)}</div>
    ${storefrontMobileContext(sf)}
    <main id="sfMain" class="sf-main" data-mobile-density="${escapeAttribute(sf.mobileDensity)}" tabindex="-1">
      ${sf.error && !sf.catalog ? storefrontError(sf.error) : storefrontScreen(sf)}
    </main>${storefrontMobileDock(sf,cartCount)}${cartCount && !['cart','checkout','order'].includes(sf.screen) ? storefrontMiniCart(sf, cartCount) : ''}`;
  recordStorefrontMerchandisingImpressions(sf);
}

function storefrontMobileSelectedProduct(sf=state.storefront){
  const pool=[sf.product,...(sf.catalog?.products||[]),...(sf.recommendations||[]),...Object.values(sf.hydrated||{}).flat()].filter(Boolean);
  const remembered=sf.roomMemory[storefrontRoomKey(sf)]?.selected;
  const id=sf.mobileSelectedProductId||remembered||pool[0]?.product_id||'';
  return pool.find(product=>product.product_id===id)||pool[0]||null;
}

function storefrontMobileContext(sf){
  if(sf.screen==='outcomes')return `<section class="sf-mobile-context" aria-label="Mobile storefront context"><div><span>LEARN · LOCAL OUTCOMES</span><strong>Merchandising Outcome Cockpit</strong><small>${Number(sf.merchandisingOutcomes?.scope?.events||0).toLocaleString()} privacy-safe observations · causality unsupported</small></div><button data-outcome-jump-filters>Filters</button></section>`;
  const universe=STOREFRONT_UNIVERSES.find(item=>item.id===sf.universe);
  const product=storefrontMobileSelectedProduct(sf);
  const activeFilters=[sf.query,sf.category,sf.sourceFamily,sf.mediaType,sf.stockState&&sf.stockState!=='in_stock'?sf.stockState:''].filter(Boolean).length;
  const label=sf.screen==='product'&&sf.product?sf.product.name:universe?.label||humanizeStorefront(sf.category)||'All Card Universes';
  return `<section class="sf-mobile-context" aria-label="Mobile storefront context"><div><span>${escapeHtml(sf.screen==='home'?'EXPLORE':humanizeStorefront(sf.screen))}</span><strong>${escapeHtml(label)}</strong><small>${Number(sf.catalog?.total||0).toLocaleString()} results${product?` · selected ${escapeHtml(product.name)}`:''}</small></div><div role="group" aria-label="Result density"><button data-mobile-density="single" aria-pressed="${sf.mobileDensity==='single'}" aria-label="One Card per row">▭</button><button data-mobile-density="compact" aria-pressed="${sf.mobileDensity==='compact'}" aria-label="Compact two Card grid">▦</button></div><button data-mobile-filter-toggle aria-expanded="${sf.mobileFilterOpen}" aria-controls="sfMobileFilters">Filters${activeFilters?` <b>${activeFilters}</b>`:''}</button></section>${sf.mobileFilterOpen?storefrontMobileFilterSheet(sf):''}`;
}

function storefrontMobileFilterSheet(sf){
  const facets=sf.catalog?.facets||{};
  return `<section id="sfMobileFilters" class="sf-mobile-filter-sheet" role="dialog" aria-modal="true" aria-labelledby="sfMobileFilterTitle"><header><div><span class="sf-kicker">REFINE THIS CONSTELLATION</span><h2 id="sfMobileFilterTitle" tabindex="-1">Filters and sort</h2></div><button data-mobile-filter-close aria-label="Close filters">×</button></header><div class="sf-mobile-filter-fields"><label>Category<select class="hapa-select" data-sf-filter="category"><option value="">All categories</option>${Object.entries(facets.category||{}).sort((a,b)=>a[0].localeCompare(b[0])).map(([value,count])=>`<option value="${escapeAttribute(value)}" ${sf.category===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} (${count})</option>`).join('')}</select></label><label>Media<select class="hapa-select" data-sf-filter="mediaType"><option value="">All media</option>${Object.entries(facets.media_type||{}).map(([value,count])=>`<option value="${escapeAttribute(value)}" ${sf.mediaType===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} (${count})</option>`).join('')}</select></label><label>Availability<select class="hapa-select" data-sf-filter="stockState"><option value="">All states</option><option value="in_stock" ${sf.stockState==='in_stock'?'selected':''}>Available now</option><option value="out_of_stock" ${sf.stockState==='out_of_stock'?'selected':''}>Out of stock</option></select></label><label>Sort<select class="hapa-select" data-sf-filter="sort"><option value="featured" ${sf.sort==='featured'?'selected':''}>Featured</option><option value="availability" ${sf.sort==='availability'?'selected':''}>Most available</option><option value="price_asc" ${sf.sort==='price_asc'?'selected':''}>Price: low to high</option><option value="price_desc" ${sf.sort==='price_desc'?'selected':''}>Price: high to low</option><option value="name" ${sf.sort==='name'?'selected':''}>Name</option></select></label></div><section class="sf-mobile-contract"><nav role="tablist" aria-label="Mobile utility representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" data-mobile-view="${view}" aria-selected="${sf.mobileRepresentation===view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontMobileContractRepresentation(sf)}</section><details><summary>Operational states and truth boundaries</summary><p>Loading, empty, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion remain explicit. Filters change only this buyer-local projection.</p></details><footer><button data-sf-action="clear-filters">Clear all</button><button data-mobile-filter-close data-intent="primary">Apply and view results</button></footer></section>`;
}

function storefrontMobileContractRepresentation(sf){const selected=storefrontMobileSelectedProduct(sf),contract={contract:'hapa.storefront.mobile-buyer-builder-utility.v1',sequence:['compact context header','one-column or compact results','full-screen filter sheet','selected-detail route or sheet','sticky bottom utility dock'],density:sf.mobileDensity,selected_product_id:selected?.product_id||null,actions:['save','compare','deck','equip','cart'],return_memory:['filters','search','density','scroll','selection'],motion:{sheet_ms:400,dock_ack_ms:220,reduced_motion:'direct'},effects:{source_mutated:false,commerce_created:false,external_writes:0}};if(sf.mobileRepresentation==='json')return `<pre>${escapeHtml(JSON.stringify(contract,null,2))}</pre>`;if(sf.mobileRepresentation==='table')return `<table><tbody>${Object.entries(contract).map(([key,value])=>`<tr><th>${escapeHtml(humanizeStorefront(key))}</th><td>${escapeHtml(Array.isArray(value)?value.join(' → '):typeof value==='object'?JSON.stringify(value):String(value))}</td></tr>`).join('')}</tbody></table>`;if(sf.mobileRepresentation==='narrative')return `<p>The mobile journey keeps ${escapeHtml(selected?.name||'the resident Card')} in context while the buyer moves between discovery, evidence, comparison, Deck, Equip, and exact-offer cart review.</p>`;if(sf.mobileRepresentation==='explain')return `<dl><div><dt>Why a dock?</dt><dd>The five repeated buyer/build actions stay thumb reachable without hiding their selected Card.</dd></div><div><dt>Why two densities?</dt><dd>Single makes art and identity readable; Compact accelerates scanning while retaining complete actions.</dd></div><div><dt>What changes upstream?</dt><dd>Nothing. Browse state and build proposals remain buyer-local.</dd></div></dl>`;return `<ol>${contract.sequence.map(step=>`<li>${escapeHtml(step)}</li>`).join('')}</ol>`;}

function storefrontMobileDock(sf,cartCount){
  const product=storefrontMobileSelectedProduct(sf),id=product?.product_id||'',saved=Boolean(id&&sf.session?.session?.wishlist?.includes(id)),compared=Boolean(id&&sf.session?.session?.compare_items?.includes(id)),inDeck=Boolean(id&&sf.deck.includes(id));
  return `<nav class="sf-mobile-dock" aria-label="Buyer and builder actions" data-state="${sf.mobileDockMessage?'acknowledged':'idle'}"><span class="visually-hidden" aria-live="polite">${escapeHtml(sf.mobileDockMessage)}</span><button data-mobile-action="save" ${id?'':'disabled'} aria-pressed="${saved}"><i aria-hidden="true">${saved?'♥':'♡'}</i><span>${saved?'Saved':'Save'}</span></button><button data-mobile-action="compare" ${id?'':'disabled'} aria-pressed="${compared}"><i aria-hidden="true">${compared?'✓':'⇄'}</i><span>Compare</span></button><button data-mobile-action="deck" ${id?'':'disabled'} aria-pressed="${inDeck}"><i aria-hidden="true">${inDeck?'✓':'＋'}</i><span>Deck</span></button><button data-mobile-action="equip" ${id?'':'disabled'}><i aria-hidden="true">◇</i><span>Equip</span></button><button data-mobile-action="cart"><i aria-hidden="true">▱</i><span>Cart${cartCount?` · ${cartCount}`:''}</span></button></nav>`;
}

function storefrontScreen(sf) {
  if (sf.screen === 'motion') return storefrontMotionWall(sf);
  if (sf.screen === 'reveals') return storefrontSourceRevealSuite(sf);
  if (sf.screen === 'convergence') return storefrontStargateConvergencePortal(sf);
  if (sf.screen === 'outcomes') return storefrontMerchandisingOutcomeCockpit(sf);
  if (sf.screen === 'atlas') return storefrontAtlas(sf);
  if (sf.screen === 'deck') return storefrontDeckBuilder(sf);
  if (sf.screen === 'recipes') return storefrontRecipeConstellations(sf);
  if (sf.screen === 'equip') return storefrontEquipChamber(sf);
  if (sf.screen === 'build-compare') return storefrontBuildComparator(sf);
  if (sf.screen === 'owned') return storefrontOwnedVault(sf);
  if (sf.screen === 'product' && sf.product) return storefrontProductDetail(sf.product);
  if (sf.screen === 'compare') return storefrontCompare(sf);
  if (sf.screen === 'wishlist') return storefrontWishlist(sf);
  if (sf.screen === 'cart') return storefrontCart(sf);
  if (sf.screen === 'checkout') return storefrontCheckout(sf);
  if (sf.screen === 'orders') return storefrontOrders(sf);
  if (sf.screen === 'order' && sf.order) return storefrontOrder(sf.order);
  return storefrontHome(sf);
}

function storefrontSuggestions(sf){
  const data=sf.suggestions;if(!data||(!data.products?.length&&!data.collections?.length&&!data.queries?.length&&!data.no_results))return '';
  const interpretation=data.interpretation;
  return `<div id="sfSuggestions" class="sf-suggestions" role="listbox" aria-label="Search suggestions">${interpretation?`<div class="sf-search-interpretation"><span>${escapeHtml(interpretation.strategy.id)} @ ${escapeHtml(interpretation.strategy.version)}</span>${interpretation.clauses.map(clause=>`<b data-state="${clause.supported?'supported':'unsupported'}">${escapeHtml(clause.kind)}: ${escapeHtml(clause.value)}</b>`).join('')}</div>`:''}<div class="sf-suggestion-products">${(data.products||[]).slice(0,6).map(product=>`<button type="button" role="option" data-sf-product="${escapeAttribute(product.product_id)}">${storefrontMedia(product.primary_media,product.name,{staticOnly:true,identity:product})}<span><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.match?.reasons?.[0]||humanizeStorefront(product.taxonomy?.primary_category))} · ${escapeHtml(product.match?.evidence_state||'text match')}</small></span><b>${formatStorefrontMoney(product.price.min_amount_minor,product.price.currency)}</b></button>`).join('')}${data.no_results?`<div class="sf-search-recovery"><strong>No supported relationship path yet.</strong><p>${data.no_results.recovery.map(escapeHtml).join(' · ')}</p></div>`:''}</div>${data.collections?.length?`<div class="sf-suggestion-chips"><span>Collections</span>${data.collections.map(item=>`<button type="button" data-sf-category="${escapeAttribute(item.id)}">${escapeHtml(item.label)} <b>${item.count}</b></button>`).join('')}</div>`:''}${data.queries?.length?`<div class="sf-suggestion-chips"><span>Explore</span>${data.queries.map(item=>`<button type="button" data-sf-query="${escapeAttribute(item.query)}">${escapeHtml(item.label)}</button>`).join('')}</div>`:''}</div>`;
}

function storefrontPreferenceButton(key, enabled, onLabel, offLabel, name) {
  return `<button class="sf-pref" data-sf-pref="${key}" data-state="${enabled?'selected':'idle'}" role="switch" aria-checked="${enabled}" aria-label="${escapeAttribute(name)}: ${enabled?'on':'off'}"><span aria-hidden="true">${enabled?'●':'○'}</span> ${escapeHtml(enabled?onLabel:offLabel)}</button>`;
}

function storefrontHome(sf) {
  const products = sf.catalog?.products || [];
  const featured = [...products, ...(sf.recommendations || [])].find(product => product.motion_preview?.preview_state==='ready') || [...products, ...(sf.recommendations || [])].find(product => product.primary_media) || products[0];
  const categories = Object.entries(sf.catalog?.facets?.category || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const motion=[...products,...(sf.recommendations||[])].filter((product,index,all)=>product.motion_preview&&all.findIndex(item=>item.product_id===product.product_id)===index).slice(0,10);
  const readiness=sf.catalog?.inventory_readiness?.totals||{};
  return `
    <section class="sf-hero hapa-panel" data-variant="hot">
      <div class="sf-hero-copy"><span class="sf-kicker">HAPA PROTOCOL · LIVING CARD ATELIER</span><h1>Cards awaken<br><em>as you explore.</em></h1><p>Enter a source-born universe of motion, lore, protocol, and identity. Build a capability deck, compare exact licenses, inspect qualified stock, and collect complete Card media bundles.</p><div class="sf-hero-actions"><button data-sf-action="motion" data-intent="primary">Enter the Motion Wall</button><button data-sf-action="browse">Browse all available Cards</button>${featured ? `<button data-sf-product="${escapeAttribute(featured.product_id)}">Open featured dossier</button>` : ''}</div><div class="sf-hero-proof"><span><strong>${Number(sf.catalog.total || 0).toLocaleString()}</strong> qualified Cards</span><span><strong>${Number(readiness.accessible||0).toLocaleString()}</strong> resolvable media</span><span><strong>${Number(readiness.preview_ready||0).toLocaleString()}</strong> preview ready</span><span><strong>${Number(readiness.unresolved||0).toLocaleString()}</strong> unresolved</span></div></div>
      ${featured ? storefrontHeroCard(featured) : '<div class="sf-art-placeholder">Awaiting the first Card</div>'}
    </section>
    ${storefrontMultiversePortals(sf)}
    ${storefrontCollectionRoom(sf)}
    ${storefrontObservatoryModules(sf)}
    ${motion.length?storefrontMotionRail(motion,'Motion ready now','Portrait loops, character studies, and living Card art—muted until you choose sound.'):''}
    <section class="sf-collection-rail" aria-label="Shop by collection"><div><span class="sf-kicker">CURATED PORTALS</span><h2>Choose a path into the constellation</h2></div>${categories.map(([value, count]) => `<button data-sf-category="${escapeAttribute(value)}"><span>${escapeHtml(humanizeStorefront(value))}</span><small>${collectionTagline(value)}</small><strong>${count}</strong></button>`).join('')}</section>
    ${sf.hydrated.recent?.length?`<section class="sf-section sf-recent"><header><div><span class="sf-kicker">RESUME YOUR SIGNAL</span><h2>Recently explored</h2></div><button data-sf-action="clear-recent">Clear local history</button></header><div class="sf-horizontal-rail">${sf.hydrated.recent.slice(0,10).map(product=>storefrontProductCard(product,true)).join('')}</div></section>`:''}
    ${sf.recommendations.length >= 3 ? `<section class="sf-bundle hapa-panel" data-variant="notch"><div><span class="sf-kicker">COMPLETE THE CONSTELLATION</span><h2>Three related Cards. One reviewable cart diff.</h2><p>No implied discount—each exact fixture-reference offer remains visible in cart.</p></div><div>${sf.recommendations.slice(0,3).map(item=>`<span>${storefrontMedia(item.primary_media,item.name,{identity:item})}<strong>${escapeHtml(item.name)}</strong></span>`).join('')}</div><button data-sf-bundle="${escapeAttribute(sf.recommendations.slice(0,3).map(item=>item.product_id).join('|'))}">Add three Cards</button></section>` : ''}
    ${sf.recommendations.length ? `<section class="sf-section sf-recommendations"><header><div><span class="sf-kicker">RECOMMENDED FOR THIS SESSION</span><h2>Follow the signal</h2></div><p>Deterministic, private, qualified-stock aware, and explainable.</p></header><div class="sf-horizontal-rail">${sf.recommendations.slice(0, 8).map(product => storefrontProductCard(product, true)).join('')}</div></section>` : ''}
    ${storefrontCatalogSection(sf, sf.category?`${humanizeStorefront(sf.category)} Cards`:'The complete qualified collection')}`;
}

function storefrontMultiversePortals(sf){return `<section class="sf-universe-portals" aria-label="Card Universes"><header><div><span class="sf-kicker">CARD MULTIVERSE · SOURCE VISIBLE</span><h2>Choose a universe. Keep its origin.</h2></div><p>Commerce projections, source-only evidence, and composition links never merge silently.</p></header><div>${STOREFRONT_UNIVERSES.map(universe=>{const count=storefrontUniverseCount(sf,universe);return `<button data-sf-universe="${escapeAttribute(universe.id)}" data-state="${sf.universe===universe.id?'selected':count?'available':'source-only'}" aria-pressed="${sf.universe===universe.id}"><span>${escapeHtml(universe.source)}</span><strong>${escapeHtml(universe.label)}</strong><small>${escapeHtml(universe.mode)}</small><b>${Number(count).toLocaleString()}</b></button>`}).join('')}</div></section>`;}
function storefrontCollectionRoom(sf){const universe=STOREFRONT_UNIVERSES.find(item=>item.id===sf.universe);if(!universe)return'';const readiness=sf.catalog?.inventory_readiness?.totals||{},related=STOREFRONT_UNIVERSES.filter(item=>item.id!==universe.id).slice(0,4);return `<section class="sf-collection-room" data-room="${escapeAttribute(universe.id)}" data-density="${escapeAttribute(sf.roomDensity)}"><nav aria-label="Collection room breadcrumbs"><a href="?view=storefront&storefront=home">Card Universes</a><span aria-hidden="true">/</span><strong>${escapeHtml(universe.label)}</strong></nav><header><div><span class="sf-kicker">${escapeHtml(universe.source)} · ${escapeHtml(universe.mode)}</span><h1>${escapeHtml(universe.label)} Room</h1><p>${escapeHtml(collectionTagline(universe.label))}. This room preserves provider identity and never turns membership into commerce eligibility.</p></div><div class="sf-room-density" role="group" aria-label="Room density">${['comfortable','compact','focus'].map(value=>`<button data-room-density="${value}" aria-pressed="${sf.roomDensity===value}">${humanizeStorefront(value)}</button>`).join('')}</div></header><div class="sf-room-readouts"><span><strong>${Number(sf.catalog?.total||0).toLocaleString()}</strong> qualified scope</span><span><strong>${Number(readiness.accessible||0).toLocaleString()}</strong> mapped media</span><span><strong>${Number(readiness.unresolved||0).toLocaleString()}</strong> unresolved</span><span><strong>${escapeHtml(universe.mode)}</strong> truth boundary</span></div><div class="sf-room-related"><span>Related doors</span>${related.map(item=>`<button data-sf-universe="${escapeAttribute(item.id)}">${escapeHtml(item.label)}</button>`).join('')}</div></section>`}
function storefrontObservatoryModules(sf){const products=[...(sf.catalog?.products||[]),...(sf.recommendations||[])].filter((product,index,all)=>all.findIndex(item=>item.product_id===product.product_id)===index);const modules=[['Featured Forge Lineage','typed-forge-lineage','A source-backed family unfolded through typed forge and parent edges.','?storefront=atlas&relationship=forged_from'],['Build Your First Avatar','avatar-starter-v1','Explicit Avatar, capability, Item, and location roles with compatibility evidence.','?storefront=deck&recipe=avatar_starter'],['Starter Constellations','starter-constellation-v1','Transparent cross-source recipe roles, gaps, and valid substitutes.','?storefront=deck&recipe=starter_constellation'],['Scenes Seeking a Cast','scene-cast-gaps-v1','Scene Cards with explicit open cast roles and eligible source candidates.','?storefront=home&semantic_type=scene'],['Tarot Correspondences','typed-tarot-links-v1','Deck, Avatar, Item, Song, and narrative links remain typed and inspectable.','?storefront=home&semantic_type=tarot'],['Recently Forged','source-forge-time-v1','Recency follows source-observed forge time, never media count or fixture price.','?storefront=home&history=forge_run'],['Deep Cuts','low-visibility-connectivity-v1','Richly connected Cards surfaced with measured visibility and typed-edge reasons.','?storefront=home&collection=deep_cuts']];const diverse=(offset)=>{const chosen=[],counts={};for(const product of [...products].sort((a,b)=>String(a.product_id).localeCompare(String(b.product_id))).slice(offset).concat([...products].sort((a,b)=>String(a.product_id).localeCompare(String(b.product_id))).slice(0,offset))){const source=product.taxonomy?.source_family||'unknown';if((counts[source]||0)>=1)continue;counts[source]=(counts[source]||0)+1;chosen.push(product);if(chosen.length===4)break}return chosen};return `<section class="sf-observatory-home" aria-label="Multiverse Observatory Home">${modules.map((module,index)=>{const[title,strategy,why,route]=module;const members=diverse(index);return `<article class="sf-home-module" data-home-module="${escapeAttribute(strategy)}"><header><div><span class="sf-kicker">${escapeHtml(strategy)} · curator storefront-home@1.0.0</span><h2>${escapeHtml(title)}</h2></div><a class="sf-home-route" href="${escapeAttribute(route)}" data-home-route="${escapeAttribute(route)}">Open full landing route</a></header><p>${escapeHtml(why)}</p><div class="sf-home-boundary"><span>Provider-owned identity · Catalog projection only</span><span>Membership never creates offer, entitlement, or compatibility</span></div><div class="sf-horizontal-rail">${members.map(product=>`<button class="sf-home-member" data-sf-product="${escapeAttribute(product.product_id)}">${storefrontMedia(product.primary_media,product.name,{staticOnly:true,identity:product})}<strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.taxonomy?.source_family||'unknown source')} · deterministic source quota</small></button>`).join('')||'<span class="sf-home-empty">No qualified source-backed members; route remains available.</span>'}</div></article>`}).join('')}</section>`;}
function storefrontUniverseCount(sf,universe){const facets=sf.catalog?.facets||{};if(universe.category){const candidates=[universe.category,universe.category.replaceAll('-','_'),universe.category.replaceAll('_','-')];for(const key of candidates)if(facets.category?.[key]!=null)return Number(facets.category[key]);}if(universe.source_family)return Number(facets.source_family?.[universe.source_family]||0);return 0;}

function storefrontMotionRail(products,title,copy){return `<section class="sf-section sf-motion-rail"><header><div><span class="sf-kicker">MOTION ATELIER</span><h2>${escapeHtml(title)}</h2></div><p>${escapeHtml(copy)}</p></header><div class="sf-motion-grid">${products.map(product=>storefrontMotionCard(product)).join('')}</div></section>`;}
function collectionTagline(value){const key=String(value||'').toLowerCase();if(key.includes('avatar'))return 'Living identities and character worlds';if(key.includes('protocol'))return 'Repeatable systems and operating rituals';if(key.includes('flow'))return 'Connected actions and execution paths';return 'Source-backed Cards with qualified media';}

function storefrontCatalogSection(sf, title) {
  const activeUniverse=STOREFRONT_UNIVERSES.find(item=>item.id===sf.universe);
  const products = activeUniverse?.mode==='source-only' ? [] : (sf.catalog?.products || []);
  const facets = sf.catalog?.facets || {};
  return `<section class="sf-section sf-catalog-section" data-storefront-catalog><header><div><span class="sf-kicker">${Number(sf.catalog?.total || 0).toLocaleString()} SOURCE-BACKED PRODUCTS</span><h2>${escapeHtml(title)}</h2></div><p>Showing ${products.length} · prices are fixture references</p></header>
    <div class="sf-filters hapa-panel" data-variant="notch">
      <label>Category<select class="hapa-select" data-sf-filter="category"><option value="">All categories</option>${Object.entries(facets.category || {}).sort((a,b)=>a[0].localeCompare(b[0])).map(([value,count])=>`<option value="${escapeAttribute(value)}" ${sf.category===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} (${count})</option>`).join('')}</select></label>
      <label>Media<select class="hapa-select" data-sf-filter="mediaType"><option value="">All media</option>${Object.entries(facets.media_type || {}).map(([value,count])=>`<option value="${escapeAttribute(value)}" ${sf.mediaType===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} (${count})</option>`).join('')}</select></label>
      <label>Availability<select class="hapa-select" data-sf-filter="stockState"><option value="">All states</option><option value="in_stock" ${sf.stockState==='in_stock'?'selected':''}>Available now</option><option value="out_of_stock" ${sf.stockState==='out_of_stock'?'selected':''}>Out of stock</option></select></label>
      <label>Sort<select class="hapa-select" data-sf-filter="sort"><option value="featured" ${sf.sort==='featured'?'selected':''}>Featured</option><option value="availability" ${sf.sort==='availability'?'selected':''}>Most available</option><option value="price_asc" ${sf.sort==='price_asc'?'selected':''}>Price: low to high</option><option value="price_desc" ${sf.sort==='price_desc'?'selected':''}>Price: high to low</option><option value="name" ${sf.sort==='name'?'selected':''}>Name</option></select></label>
      <button data-sf-action="clear-filters">Clear</button>
    </div>
    <div class="sf-product-grid">${products.map(product => storefrontProductCard(product)).join('') || storefrontCatalogEmpty(sf)}</div>
    ${sf.catalog?.total > sf.catalog?.limit ? `<nav class="sf-pager" aria-label="Product result pages"><button data-sf-action="page-prev" ${sf.offset<=0?'disabled':''}>← Previous</button><span>${sf.offset+1}–${Math.min(sf.offset+sf.catalog.products.length,sf.catalog.total)} of ${sf.catalog.total}</span><button data-sf-action="page-next" ${sf.offset+sf.catalog.products.length>=sf.catalog.total?'disabled':''}>Next →</button></nav>` : ''}
  </section>`;
}
function storefrontCatalogEmpty(sf){const universe=STOREFRONT_UNIVERSES.find(item=>item.id===sf.universe);return `<div class="sf-empty" data-state="${universe?.mode==='source-only'?'source-only':'empty'}"><strong>${universe?`${escapeHtml(universe.label)} has no commerce-projected Cards in this scope.`:'No Cards match this constellation.'}</strong><p>${universe?.mode==='source-only'?`The ${escapeHtml(universe.source)} universe remains visible as source-only evidence; this Storefront cannot fabricate offers from it.`:'Clear a filter or follow another universe path.'}</p><button data-sf-action="clear-filters">Return to all universes</button></div>`;}

function storefrontHeroCard(product) {
  const media=product.motion_preview&&!state.storefront.preferences.reduceData?product.motion_preview:product.primary_media;
  return `<article class="sf-feature-card hapa-card" data-card-type="${product.taxonomy?.source_family === 'hapa_avatar_builder' ? 'avatar' : 'protocol'}" data-granularity="hero" data-state="active"><div class="sf-feature-art">${storefrontMedia(media, product.name,{eager:true})}</div><div class="sf-feature-meta"><span>${product.motion_preview?'MOTION FEATURE · ':''}${escapeHtml(humanizeStorefront(product.taxonomy?.primary_category))}</span><h2>${escapeHtml(product.name)}</h2><div><strong>${formatStorefrontMoney(product.price.min_amount_minor, product.price.currency)}</strong><small>${product.inventory.available} qualified units · ${product.inventory.video} playable clips</small></div></div><button data-sf-product="${escapeAttribute(product.product_id)}" aria-label="View ${escapeAttribute(product.name)}"></button></article>`;
}

function storefrontMotionCard(product){
  return `<article class="sf-motion-card hapa-card" data-card-type="avatar" data-state="idle" data-product-id="${escapeAttribute(product.product_id)}"><button class="sf-motion-open" data-sf-product="${escapeAttribute(product.product_id)}" aria-label="Open ${escapeAttribute(product.name)} dossier"></button><div class="sf-motion-media">${storefrontMedia(product.motion_preview,product.name,{})}</div><div class="sf-motion-overlay"><span><b>▶ ${product.inventory.video}</b> playable clips</span><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml(product.motion_preview?.attributes?.requirement_id?humanizeStorefront(product.motion_preview.attributes.requirement_id):humanizeStorefront(product.taxonomy?.primary_category))} · ${formatMediaDuration(product.motion_preview?.attributes?.duration)}</p><div><strong>${formatStorefrontMoney(product.price.min_amount_minor,product.price.currency)}</strong><small>${product.inventory.available} available</small></div></div><button class="sf-motion-play" type="button" data-sf-preview="${escapeAttribute(product.product_id)}" aria-label="Play muted preview of ${escapeAttribute(product.name)}">▶ Preview</button></article>`;
}

function storefrontProductCard(product, recommended = false) {
  const saved = state.storefront.session?.session?.wishlist?.includes(product.product_id);
  const compared = state.storefront.session?.session?.compare_items?.includes(product.product_id);
  const offer = product.offers?.find(item => item.availability.status !== 'out_of_stock') || product.offers?.[0];
  const inDeck=state.storefront.deck.includes(product.product_id);
  const art=product.motion_preview&&state.storefront.preferences.autoplayPreviews&&!state.storefront.preferences.reduceData?product.motion_preview:product.primary_media;
  return `<article class="sf-product-card hapa-card" data-product-id="${escapeAttribute(product.product_id)}" data-selected="${state.storefront.mobileSelectedProductId===product.product_id}" data-card-type="${product.taxonomy?.source_family === 'hapa_avatar_builder' ? 'avatar' : 'protocol'}" data-granularity="standard" data-state="${product.inventory.available ? 'idle' : 'exhausted'}">
    <button class="sf-card-open" data-sf-product="${escapeAttribute(product.product_id)}" aria-label="View ${escapeAttribute(product.name)}"><span class="sf-card-art">${storefrontMedia(art, product.name,{identity:product})}</span><span class="sf-card-flags"><small>${product.motion_preview?'▶ MOTION · ':''}${escapeHtml(humanizeStorefront(product.taxonomy?.primary_category))}</small><b data-state="${product.inventory.state}">${product.inventory.state === 'limited' ? `Only ${product.inventory.available}` : product.inventory.available ? `${product.inventory.available} available` : 'Out of stock'}</b></span><strong>${escapeHtml(product.name)}</strong><span class="sf-card-composition"><i>◫ ${product.inventory.image}</i><i>▶ ${product.inventory.video}</i><i>◇ ${product.inventory.model}</i>${product.inventory.unresolved?`<i data-state="warning">! ${product.inventory.unresolved} unresolved</i>`:''}</span><span class="sf-card-price">${formatStorefrontMoney(product.price.min_amount_minor, product.price.currency)} <small>from · ${escapeHtml(product.price.truth_status)}</small></span></button>
    ${recommended && product.recommendation ? `<p class="sf-why"><span>Why this Card</span>${escapeHtml(product.recommendation.reasons[0] || 'Available now')}</p>` : ''}
    <footer><button data-sf-wishlist="${escapeAttribute(product.product_id)}" data-action="${saved?'remove':'add'}" aria-label="${saved?'Remove from':'Add to'} wishlist">${saved?'♥ Saved':'♡ Save'}</button><button data-sf-compare="${escapeAttribute(product.product_id)}" data-action="${compared?'remove':'add'}" aria-pressed="${Boolean(compared)}">${compared?'✓ Compare':'＋ Compare'}</button><button data-sf-deck="${escapeAttribute(product.product_id)}" data-action="${inDeck?'remove':'add'}" data-state="${inDeck?'selected':'idle'}" aria-pressed="${Boolean(inDeck)}" aria-label="${inDeck?'Remove':'Stage'} ${escapeAttribute(product.name)} ${inDeck?'from':'in'} capability deck">${inDeck?'✓ In deck':'＋ Deck'}</button><button data-sf-add="${escapeAttribute(product.product_id)}" data-offer-id="${escapeAttribute(offer?.offer_id || '')}" ${!offer || !product.inventory.available?'disabled':''}>Add</button></footer>
  </article>`;
}

function storefrontProductDetail(product) {
  const selectedOffer = product.offers.find(offer => offer.offer_id === state.storefront.selectedOfferId) || product.offers[0];
  const related = state.storefront.recommendations || [];
  const allMedia=product.media||[];const visibleMedia=state.storefront.mediaFilter==='all'?allMedia:allMedia.filter(media=>media.media_type===state.storefront.mediaFilter);const selected=allMedia[state.storefront.selectedMediaIndex]||visibleMedia[0]||allMedia[0];
  const selectedPosition=Math.max(0,visibleMedia.findIndex(media=>media.media_id===selected?.media_id));
  return `<section class="sf-pdp"><button class="sf-back" data-sf-action="home">← Back to Storefront</button><div class="sf-pdp-grid">
    <div class="sf-gallery hapa-panel" data-variant="notch"><div class="sf-gallery-toolbar"><div class="sf-media-tabs" role="tablist" aria-label="Filter product media">${['all','image','video','model'].map(type=>`<button role="tab" aria-selected="${state.storefront.mediaFilter===type}" data-state="${state.storefront.mediaFilter===type?'selected':'idle'}" data-sf-media-type="${type}">${humanizeStorefront(type)} <b>${type==='all'?allMedia.length:Number(product.inventory[type]||0)}</b></button>`).join('')}</div><button data-sf-action="theater" ${!selected?'disabled':''}>Open Theater</button></div><div class="sf-gallery-main" data-media-type="${selected?.media_type||'none'}">${storefrontMedia(selected, `${product.name} ${selected?.media_type||'media'}`,{controls:selected?.media_type==='video',eager:true,identity:product})}</div><div class="sf-gallery-readout"><span>${selected?`${humanizeStorefront(selected.media_type)} ${selectedPosition+1} of ${visibleMedia.length}`:'No playable media'}</span><span>${selected?.attributes?.requirement_id?humanizeStorefront(selected.attributes.requirement_id):'Source-backed asset'} · ${formatMediaDuration(selected?.attributes?.duration)}</span></div><div class="sf-thumbs" role="list" aria-label="Product media">${visibleMedia.slice(0,24).map(media=>{const index=allMedia.findIndex(item=>item.media_id===media.media_id);return `<button role="listitem" data-sf-media-index="${index}" data-state="${selected?.media_id===media.media_id?'selected':'idle'}" aria-current="${selected?.media_id===media.media_id}" aria-label="View ${escapeAttribute(media.media_type)} ${index+1}">${storefrontMedia(media,`${product.name} ${media.media_type}`,{staticOnly:true})}<small>${media.media_type==='video'?formatMediaDuration(media.attributes?.duration):humanizeStorefront(media.media_type)}</small></button>`}).join('')}</div>${visibleMedia.length>24?`<button class="sf-gallery-more" data-sf-action="theater">Explore all ${visibleMedia.length} ${state.storefront.mediaFilter==='all'?'media items':humanizeStorefront(state.storefront.mediaFilter)}</button>`:''}<div class="sf-gallery-ledgers"><dl class="sf-media-ledger"><dt>Media library</dt><dd>${product.inventory.image} images · ${product.inventory.video} videos · ${product.inventory.model} models</dd></dl><dl class="sf-capacity-ledger"><dt>Commerce stock</dt><dd>${product.inventory.available} qualified license unit${product.inventory.available===1?'':'s'} available</dd></dl></div></div>
    <article class="sf-pdp-copy"><span class="sf-kicker">${escapeHtml(humanizeStorefront(product.taxonomy?.source_family))} · ${escapeHtml(humanizeStorefront(product.taxonomy?.primary_category))}</span><h1 class="sf-product-title" tabindex="-1">${escapeHtml(product.name)}</h1><code>${escapeHtml(product.sku)}</code><p class="sf-lede">${escapeHtml(product.description || 'A source-backed Hapa Card with explicit media inventory and license offers.')}</p>
      <fieldset class="sf-offers"><legend>Choose your license</legend>${product.offers.map(offer=>{const seller=offer.party_entities?.seller?.display_name||humanizeStorefront(offer.parties?.seller||'Unknown seller');return `<label data-state="${offer.availability.status}"><input type="radio" name="sfOffer" value="${escapeAttribute(offer.offer_id)}" ${selectedOffer?.offer_id===offer.offer_id?'checked':''} ${offer.availability.status==='out_of_stock'?'disabled':''}><span><strong>${escapeHtml(humanizeStorefront(offer.offer_type))}</strong><small>${offer.license_terms.seat_count} seat${offer.license_terms.seat_count===1?'':'s'} · ${offer.license_terms.commercial_use?'commercial use':'personal use'} · sold by ${escapeHtml(seller)}</small>${offer.eligibility?.reasons?.map(reason=>`<em>${escapeHtml(reason.message)}</em>`).join('')||''}</span><b>${formatStorefrontMoney(offer.price.amount_minor,offer.price.currency)}</b></label>`}).join('')}</fieldset>
      <div class="sf-availability" data-state="${selectedOffer?.availability.status || 'out_of_stock'}"><span aria-hidden="true">●</span><div><strong>${selectedOffer?.availability.status==='out_of_stock'?'Currently unavailable':selectedOffer?.availability.status==='limited'?'Limited qualified capacity':'Qualified and available now'}</strong><small>${selectedOffer?.availability.available_units || 0} available · ${selectedOffer?.availability.reserved_units||0} purchased · ${selectedOffer?.availability.held_units||0} held · verified ${formatRelativeTime(selectedOffer?.availability.as_of)}</small></div><button data-sf-action="stock-lens">Stock Lens</button></div>
      <div class="sf-buy">${selectedOffer?.availability.status==='out_of_stock'?`<button data-sf-notify="${escapeAttribute(product.product_id)}" data-intent="warning">Save local availability reminder</button>`:`<button data-sf-add="${escapeAttribute(product.product_id)}" data-offer-id="${escapeAttribute(selectedOffer?.offer_id || '')}" data-intent="primary">Add to cart · ${formatStorefrontMoney(selectedOffer?.price.amount_minor,selectedOffer?.price.currency)}</button><button data-sf-action="buy-now">Buy now</button>`}</div>
      ${storefrontStockLens(product,selectedOffer)}
      ${storefrontPartyProvenancePlate(selectedOffer?.party_truth,{surface:'product',priceTruth:selectedOffer?.truth?.price})}
      <details class="sf-terms"><summary>License, rights, parties, and provenance</summary><p>${selectedOffer?.license_terms.seat_count || 0} seats · non-transferable · ${selectedOffer?.license_terms.commercial_use?'commercial':'non-commercial'} use · terms ${escapeHtml(selectedOffer?.license_terms.terms_ref || '')}</p>${(product.rights||[]).map(right=>`<p><strong>${escapeHtml(humanizeStorefront(right.right_type))}:</strong> ${escapeHtml(right.display_name||'Unknown')} · ${escapeHtml((right.territories||[]).join(', ')||'territory unspecified')}</p>`).join('')}<p class="sf-truth-note">Product/media facts are source backed and reconciled to local files. Price and tax remain fixture references. Preview derivatives are buyer-safe; originals require an active entitlement. Test checkout creates no external charge.</p></details>
    </article></div>
    ${storefrontLivingIdentityDossier(product,state.storefront.constellation)}
    ${state.storefront.theaterOpen?storefrontTheater(product,selected,visibleMedia):''}
    ${state.storefront.constellation?storefrontConstellationPreview(state.storefront.constellation):''}
    ${related.length ? `<section class="sf-section"><header><div><span class="sf-kicker">EXPLAINABLE MATCHES</span><h2>Continue the constellation</h2></div></header><div class="sf-product-grid">${related.slice(0,4).map(item=>storefrontProductCard(item,true)).join('')}</div></section>`:''}
  </section>`;
}

function storefrontLivingIdentityDossier(product,graph){
  const token=[product.taxonomy?.primary_category,product.taxonomy?.source_family,product.product_class,product.name].filter(Boolean).join(' ').toLowerCase();
  const form=/hell[ _-]?week/.test(token)?'hell_week':/avatar|character|phamili/.test(token)?'avatar':/tarot|arcana/.test(token)?'tarot':/scene|world|setting|episode/.test(token)?'scene':/\bdeck\b|\bset\b|collection/.test(token)?'set_deck':/song|music|audio|stem/.test(token)?'song':/item|relic|artifact|weapon|wardrobe|prop/.test(token)?'item':'unknown';
  const chapters={avatar:['Traits','Skills','Equip hardpoints','Appearances'],item:['Item class','Properties','Equip compatibility','Crafting'],scene:['Setting','Cast','Sequence','World links'],tarot:['Arcana','Orientation','Correspondences','Deck membership'],hell_week:['Challenge','Run history','Wiki media','Extractions'],set_deck:['Membership','Roles','Rules','Revision'],song:['Credits','Stems','Duration','Linked scenes'],unknown:['Source fields','Unresolved classification']}[form];
  const edges=(graph?.edges||[]).filter(edge=>[edge.source,edge.target,edge.from,edge.to].includes(product.product_id));
  const nodes=new Map((graph?.nodes||[]).map(node=>[node.id,node]));
  const history=product.history||product.evolution?.history||[];
  const hardpoints=product.hardpoints||product.compatibility?.hardpoints||[];
  const memberships=product.collections||product.memberships||[];
  const skills=product.skills||product.attributes?.skills||[];
  const unknown=value=>value===undefined||value===null||value.length===0;
  const row=(label,value,state='observed')=>`<div data-state="${escapeAttribute(state)}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
  const lineage=edges.length?edges.map(edge=>{const other=edge.source===product.product_id?edge.target:edge.source||edge.from||edge.to;const node=nodes.get(other);return `<button ${node?`data-sf-product="${escapeAttribute(node.id)}"`:''} data-state="${escapeAttribute(edge.resolution_state||'resolved')}"><span>${escapeHtml(humanizeStorefront(edge.type||edge.label||'typed relationship'))}</span><strong>${escapeHtml(node?.label||other||'Unresolved target')}</strong><small>${escapeHtml(edge.truth_class||'relationship truth not supplied')}</small></button>`}).join(''):`<p class="sf-dossier-unknown">No typed lineage edges were observed. Similarity recommendations remain separate.</p>`;
  return `<section class="sf-living-dossier" data-form="${form}" aria-labelledby="livingDossierTitle"><header><div><span class="sf-kicker">LIVING CARD IDENTITY · ${escapeHtml(humanizeStorefront(form))}</span><h2 id="livingDossierTitle">One Card. Its whole living life.</h2><p>Source artifact, schema, ancestry, asset branches, compatible builds, current offer, and owned future—without invented links.</p></div><nav aria-label="Identity dossier chapters">${chapters.map(chapter=>`<a href="#sfDossier${chapter.replaceAll(' ','')}">${escapeHtml(chapter)}</a>`).join('')}</nav></header>
    <div class="sf-dossier-grid"><article class="sf-dossier-identity"><span>IDENTITY SIGNAL</span><h3>${escapeHtml(product.name)}</h3><dl>${row('Source',humanizeStorefront(product.taxonomy?.source_family||'unknown source'),product.taxonomy?.source_family?'observed':'unknown')}${row('Schema',product.native_schema||product.schema_kind||product.schema_version||'Not observed',product.native_schema||product.schema_kind||product.schema_version?'observed':'unknown')}${row('Canon',product.canon_state||product.truth?.canon?.state||'Not observed',product.canon_state||product.truth?.canon?.state?'observed':'unknown')}${row('Root / parent',product.parent_id||product.relationships?.parent_id||'Root or parent not observed',product.parent_id||product.relationships?.parent_id?'observed':'unknown')}${row('Form',humanizeStorefront(form),form==='unknown'?'unknown':'observed')}</dl></article>
    <article class="sf-dossier-chapters"><span>SOURCE-NATIVE CHAPTERS</span><div>${chapters.map((chapter,index)=>`<section id="sfDossier${chapter.replaceAll(' ','')}" data-state="${index===0||(!unknown(skills)&&/skill/i.test(chapter))||(!unknown(hardpoints)&&/equip|hardpoint/i.test(chapter))?'observed':'not-observed'}"><strong>${escapeHtml(chapter)}</strong><small>${/skill/i.test(chapter)?unknown(skills)?'Variable skill array not observed':skills.map(humanizeStorefront).join(' · '):/equip|hardpoint/i.test(chapter)?unknown(hardpoints)?'Compatibility not observed':hardpoints.map(item=>humanizeStorefront(typeof item==='string'?item:item.id||item.name||'hardpoint')).join(' · '):'Source field is not present in this commerce projection'}</small></section>`).join('')}</div></article></div>
    <section class="sf-dossier-rail"><header><div><span>TYPED LINEAGE + FORGE HISTORY</span><h3>Where it came from</h3></div><small>${edges.length} typed edges · ${history.length} observed events</small></header><div class="sf-lineage-path">${lineage}</div><div class="sf-history-path">${history.length?history.map((event,index)=>`<article tabindex="0"><span>${index+1}</span><strong>${escapeHtml(humanizeStorefront(event.action||event.type||event.state||'observed'))}</strong><small>${escapeHtml(event.at||event.observed_at||event.created_at||'time not observed')} · ${escapeHtml(event.truth_class||event.truth_status||'truth unknown')}</small></article>`).join(''):'<p class="sf-dossier-unknown">Chronology is not observed for this projection; no date or forge event was inferred.</p>'}</div></section>
    <div class="sf-dossier-lower"><article><span>ASSET FAMILY</span><strong>${(product.media||[]).length} source-backed records</strong><p>${Number(product.inventory?.image||0)} images · ${Number(product.inventory?.video||0)} video · ${Number(product.inventory?.model||0)} models</p><small>${(product.media||[]).some(asset=>asset.parent_asset_id||asset.lineage?.parent_media_id)?'Parent asset branches observed':'No parent asset branches observed'}</small></article><article><span>COMPATIBILITY + BUILDS</span><strong>${hardpoints.length?`${hardpoints.length} hardpoints observed`:'Not observed'}</strong><p>Absence never means compatible. Equip requires an explicit typed hardpoint rule.</p><button data-sf-action="deck">Explore in Deck Builder</button></article><article><span>MEMBERSHIP + OWNED FUTURE</span><strong>${memberships.length?`${memberships.length} memberships observed`:'Not observed'}</strong><p>Set or Deck membership never creates entitlement, compatibility, or an offer.</p><small>${product.offers?.length?`${product.offers.length} exact offer projections`:'Source-only · no commerce projection'}</small></article></div>
    <details class="sf-dossier-evidence"><summary>Visual · Narrative · Table · JSON · Explain</summary><p><strong>Narrative:</strong> ${escapeHtml(product.name)} is a ${escapeHtml(humanizeStorefront(form))} Card from ${escapeHtml(humanizeStorefront(product.taxonomy?.source_family||'an unknown source'))}. ${edges.length} typed lineage edges, ${history.length} history events, and ${(product.media||[]).length} assets are observed.</p><table><thead><tr><th>Facet</th><th>State</th><th>Count / value</th></tr></thead><tbody><tr><td>Lineage</td><td>${edges.length?'observed':'not observed'}</td><td>${edges.length}</td></tr><tr><td>History</td><td>${history.length?'observed':'not observed'}</td><td>${history.length}</td></tr><tr><td>Compatibility</td><td>${hardpoints.length?'observed':'not observed'}</td><td>${hardpoints.length}</td></tr><tr><td>Membership</td><td>${memberships.length?'observed':'not observed'}</td><td>${memberships.length}</td></tr></tbody></table><pre>${escapeHtml(JSON.stringify({contract:'hapa.living-card-dossier.v1',form,product_id:product.product_id,lineage_edges:edges.length,history_events:history.length,assets:(product.media||[]).length,compatibility_state:hardpoints.length?'observed':'not_observed',membership_state:memberships.length?'observed':'not_observed',source_mutated:false,external_writes:0},null,2))}</pre><p><strong>Explain:</strong> Unknown, missing, unresolved, and not-applicable facts remain explicit. Recommendations are not lineage.</p></details>
    <footer><span>Loading preserves this chapter topology</span><span>Empty · partial · stale · offline · error remain labeled</span><span>Mixed truth stays visible</span><span>Privacy-suppressed values never render</span></footer></section>`;
}

function storefrontStockLens(product,offer){const inv=product.inventory||{};return `<section class="sf-stock-lens hapa-panel" data-variant="notch" id="sfStockLens"><header><div><span class="sf-kicker">STOCK LENS · ${escapeHtml(inv.reconciliation_state||'unknown')}</span><h2>What is actually ready</h2></div><span>${formatRelativeTime(inv.observed_at)}</span></header><div class="sf-stock-grid"><article><strong>${Number(inv.registered?.total||0).toLocaleString()}</strong><span>registered</span></article><article><strong>${Number(inv.resolvable||0).toLocaleString()}</strong><span>resolvable</span></article><article><strong>${Number(inv.preview_ready||0).toLocaleString()}</strong><span>preview ready</span></article><article><strong>${Number(inv.reserved||0).toLocaleString()}</strong><span>purchased</span></article><article><strong>${Number(inv.held||0).toLocaleString()}</strong><span>active holds</span></article><article data-state="${inv.unresolved?'warning':'success'}"><strong>${Number(inv.unresolved||0).toLocaleString()}</strong><span>unresolved</span></article></div><p>One qualified accessible media record backs one Card-license capacity unit. Purchasing one quantity grants the selected license to a versioned complete Card media bundle; media richness is shown separately from quantity.</p><footer><span>Pool ${escapeHtml(offer?.availability?.pool_id||'unassigned')}</span><span>${Number(inv.image||0).toLocaleString()} images · ${Number(inv.video||0).toLocaleString()} video · ${Number(inv.model||0).toLocaleString()} model</span></footer></section>`;}

function storefrontPartyProvenancePlate(truth,{surface='offer',priceTruth=''}={}){
  if(!truth)return `<section class="sf-party-plate" data-state="unknown" aria-label="Selected offer party provenance"><header><span class="sf-kicker">PARTY PROVENANCE · ${escapeHtml(surface)}</span><strong>Commercial custody unavailable</strong></header><p>Party records are explicit but have not been resolved for this offer.</p></section>`;
  const roles=truth.roles||{};
  const evidenceLabel=record=>{const evidence=record?.evidence?.[0]||{};return `${evidence.truth_status||'unknown truth'} · ${evidence.observed_at?formatRelativeTime(evidence.observed_at):'timestamp unavailable'}`;};
  const partyCard=(role,record)=>`<article data-party-role="${escapeAttribute(role)}" data-state="${escapeAttribute(record?.state||'unknown')}"><span>${escapeHtml(humanizeStorefront(role))}</span><strong>${escapeHtml(record?.display_name||record?.entity_id||'Unknown')}</strong><small>${escapeHtml(record?.entity_kind||record?.state||'unresolved role')}</small><em>${escapeHtml(evidenceLabel(record))}</em></article>`;
  const eligibility=truth.eligibility||{};
  return `<section class="sf-party-plate" data-state="${escapeAttribute(eligibility.state||'unknown')}" aria-label="Selected offer party provenance"><header><div><span class="sf-kicker">PARTY PROVENANCE · ${escapeHtml(surface)}</span><strong>Selected-offer custody chain</strong></div><span data-state="${escapeAttribute(eligibility.state||'unknown')}">${escapeHtml(humanizeStorefront(eligibility.state||'unknown'))}</span></header><div class="sf-party-chain">${['brand','manufacturer','distributor','seller'].map(role=>partyCard(role,roles[role])).join('')}</div><details><summary>Rights, authorship, eligibility, and evidence</summary><div class="sf-party-evidence">${partyCard('rights owner',truth.rights_owner)}<article data-state="${escapeAttribute(truth.source_authorship?.state||'unknown')}"><span>Source authorship</span><strong>${escapeHtml(truth.source_authorship?.display_name||'Unknown')}</strong><small>${escapeHtml(truth.source_authorship?.source_contract||'source contract unavailable')}</small><em>${escapeHtml(evidenceLabel(truth.source_authorship))}</em></article><article data-state="${escapeAttribute(eligibility.state||'unknown')}"><span>Commerce eligibility</span><strong>${escapeHtml(humanizeStorefront(eligibility.state||'unknown'))}</strong><small>${escapeHtml([eligibility.region,eligibility.channel].filter(Boolean).join(' · ')||'scope unavailable')}</small><em>${escapeHtml((eligibility.reasons||[]).map(item=>item.message||item).join(' · ')||'No blocking reasons')}</em></article>${priceTruth?`<article><span>Price truth</span><strong>${escapeHtml(priceTruth)}</strong><small>Selected offer record</small></article>`:''}</div><pre>${escapeHtml(JSON.stringify(truth,null,2))}</pre></details></section>`;
}

function storefrontTheater(product,selected,media){return `<section class="sf-theater" role="dialog" aria-modal="true" aria-label="${escapeAttribute(product.name)} Asset Family Theater"><header><div><span class="sf-kicker">ASSET FAMILY THEATER</span><h2>${escapeHtml(product.name)}</h2></div><button data-sf-action="close-theater" aria-label="Close theater">Close ✕</button></header><div class="sf-theater-stage">${storefrontMedia(selected,`${product.name} ${selected?.media_type||'media'}`,{controls:selected?.media_type==='video',eager:true})}</div><div class="sf-theater-meta"><div><strong>${escapeHtml(humanizeStorefront(selected?.attributes?.requirement_id||selected?.media_type||'media'))}</strong><span>${formatMediaDuration(selected?.attributes?.duration)} · ${selected?.attributes?.width||'?'}×${selected?.attributes?.height||'?'} · ${escapeHtml(selected?.provenance?.truth_status||'source backed')}</span></div><button data-sf-media-step="-1">← Previous</button><button data-sf-media-step="1">Next →</button></div><div class="sf-theater-filmstrip">${media.slice(0,48).map(item=>{const index=(product.media||[]).findIndex(row=>row.media_id===item.media_id);return `<button data-sf-media-index="${index}" data-state="${item.media_id===selected?.media_id?'selected':'idle'}" aria-label="Select ${escapeAttribute(item.attributes?.requirement_id||item.media_type||'asset')}">${storefrontMedia(item,item.media_type,{staticOnly:true})}</button>`}).join('')}</div>${storefrontAssetFamilyManifest(product,selected,media)}<details><summary>Media provenance and specifications</summary><p>Source authority: ${escapeHtml(selected?.provenance?.truth_status||'source backed')} · observed ${escapeHtml(selected?.observed_at||'unknown')} · preview ${escapeHtml(selected?.preview_state||'unknown')}</p><p>Requirement ${escapeHtml(selected?.attributes?.requirement_id||'unspecified')} · ${Number(selected?.attributes?.size_bytes||0).toLocaleString()} bytes · orientation ${escapeHtml(selected?.attributes?.orientation||'unknown')}</p></details></section>`;}

function storefrontAssetFamilyManifest(product,selected,filteredMedia){
  const manifest=product.media||[],branches=manifest.filter(item=>item.parent_asset_id||item.lineage?.parent_media_id),parentId=selected?.parent_asset_id||selected?.lineage?.parent_media_id;
  const role=item=>humanizeStorefront(item.attributes?.requirement_id||'unclassified role');
  return `<section class="sf-asset-family" aria-label="Complete asset family manifest"><header><div><span class="sf-kicker">BRANCH MAP · VIRTUALIZED MANIFEST</span><h3>${manifest.length} assets reconcile to this Card</h3></div><span>${branches.length} derived branches · ${filteredMedia.length} in current filter</span></header><div class="sf-selected-asset"><div><span>SELECTED ROLE</span><strong>${escapeHtml(role(selected||{}))}</strong></div><div><span>DERIVATION</span><strong>${escapeHtml(parentId?`Derived from ${parentId}`:'Direct / source asset')}</strong></div><div><span>ACCESS</span><strong>Preview buyer-safe · original locked</strong></div></div><div class="sf-asset-manifest" role="table" aria-rowcount="${manifest.length}" aria-label="Buyer-safe asset records">${manifest.map((item,index)=>`<button role="row" data-sf-media-index="${index}" data-readiness="${escapeAttribute(item.preview_state||'source_asset')}" data-state="${item.media_id===selected?.media_id?'selected':'idle'}"><span role="cell">${index+1}</span><strong role="cell">${escapeHtml(role(item))}</strong><span role="cell">${escapeHtml(item.media_type||'unknown')}</span><span role="cell">${escapeHtml(item.parent_asset_id||item.lineage?.parent_media_id?'derived':'direct')}</span><small role="cell">${escapeHtml(item.preview_state||'source asset')} · ${escapeHtml(item.provenance?.truth_status||'truth unknown')} · original locked</small></button>`).join('')||'<p>No qualified assets are present in this projection.</p>'}</div><footer><span>Visible manifest ${manifest.length} / Stock Lens media ${manifest.length}</span><span>Local paths 0 · unentitled original URLs 0</span></footer><details><summary>Visual · Narrative · Table · JSON · Explain</summary><p>${escapeHtml(product.name)} contains ${manifest.length} buyer-safe asset records across ${Object.entries(product.inventory||{}).filter(([key])=>['image','video','model','audio','document'].includes(key)).map(([key,value])=>`${value} ${key}`).join(', ')}. The selected ${escapeHtml(role(selected||{}))} is ${parentId?'derived':'direct'}.</p><pre>${escapeHtml(JSON.stringify({contract:'hapa.asset-family-explorer.v1',manifest_total:manifest.length,filtered_total:filteredMedia.length,branches:branches.length,selected_media_id:selected?.media_id||null,parent_asset_id:parentId||null,original_access:'locked_without_entitlement',local_paths_exposed:0,external_writes:0},null,2))}</pre></details></section>`;
}

function storefrontConstellationPreview(graph){const nodes=(graph.nodes||[]).filter(node=>node.product||node.kind==='card').slice(0,9);return `<section class="sf-section sf-constellation-preview"><header><div><span class="sf-kicker">TYPED LINEAGE PREVIEW</span><h2>Where this Card connects</h2></div><button data-sf-action="atlas">Open full Atlas</button></header><div class="sf-constellation-orbit">${nodes.map((node,index)=>`<button ${node.product?`data-sf-product="${escapeAttribute(node.id)}"`:'data-sf-action="atlas"'} data-kind="${escapeAttribute(node.kind)}" style="--orbit-index:${index}"><span>${index===0?'◆':'◇'}</span><strong>${escapeHtml(node.label)}</strong><small>${escapeHtml((graph.edges||[]).find(edge=>edge.target===node.id||edge.source===node.id)?.type||'Anchor Card')}</small></button>`).join('')}</div></section>`;}

function formatRelativeTime(value){if(!value)return 'freshness unknown';const ms=Date.now()-Date.parse(value);if(ms<60_000)return 'verified just now';if(ms<3_600_000)return `verified ${Math.max(1,Math.round(ms/60_000))}m ago`;if(ms<86_400_000)return `verified ${Math.round(ms/3_600_000)}h ago`;return `verified ${Math.round(ms/86_400_000)}d ago`;}

function storefrontMotionWall(sf){
  const allProducts=[...(sf.catalog?.products||[]),...(sf.recommendations||[]),...(sf.hydrated.recent||[])].filter((product,index,all)=>product.motion_preview&&all.findIndex(item=>item.product_id===product.product_id)===index);
  const tagFor=product=>String(product.motion_preview?.attributes?.requirement_id||'').toLowerCase();
  const candidateTags=['character_dossier','closeup_emotions','kit_poses','fullbody_concept_art','backgroundless_two_thirds'];
  const availableTags=candidateTags.filter(tag=>allProducts.some(product=>tagFor(product).includes(tag)));
  if(sf.motionTag!=='all'&&!availableTags.includes(sf.motionTag))sf.motionTag='all';
  const products=sf.motionTag==='all'?allProducts:allProducts.filter(product=>tagFor(product).includes(sf.motionTag));
  const controls=availableTags.length?`<div class="sf-motion-controls" role="group" aria-label="Explore Motion Wall by story beat"><span>Explore by story beat</span>${['all',...availableTags].map(value=>{const selected=sf.motionTag===value;const count=value==='all'?allProducts.length:allProducts.filter(product=>tagFor(product).includes(value)).length;return `<button data-sf-motion-tag="${value}" data-state="${selected?'selected':'idle'}" aria-pressed="${selected}">${value==='all'?'All motion':humanizeStorefront(value)} <b>${count}</b></button>`}).join('')}</div>`:'';
  return `<section class="sf-page sf-motion-page"><header class="sf-page-head sf-motion-head"><div><span class="sf-kicker">MOTION WALL · ${products.length} OF ${allProducts.length} IN THIS SIGNAL</span><h1>Watch the Cards breathe.</h1><p>Portrait-first, muted previews drawn from qualified local media. Playback is intentional, one Card at a time, and always respects your motion and data preferences.</p></div><div><button data-sf-action="shuffle">Shuffle the deck</button><button data-sf-action="home">Back to Atelier</button></div></header>${controls}${products.length?`<div class="sf-motion-wall">${products.map(product=>storefrontMotionCard(product)).join('')}</div>`:`<div class="sf-empty"><strong>No motion matches this story beat.</strong><p>Choose All motion to restore the complete preview-ready wall.</p><button data-sf-motion-tag="all">Show all motion</button></div>`}</section>`;
}

function storefrontSourceRevealSuite(sf){const suite=sf.sourceReveals;if(!suite)return'<section class="sf-empty"><strong>Source Reveal Suite is loading.</strong></section>';const reveal=suite.reveals.find(row=>row.reveal_id===sf.revealSelectedId)||suite.reveals[0],step=Math.max(0,Math.min(reveal.steps.length-1,sf.revealStep)),active=reveal.steps[step],product=sf.hydrated.reveal.find(row=>row.product_id===reveal.identity.id),hasOffer=Boolean(product?.offers?.some(offer=>offer.availability?.status!=='out_of_stock'));return `<section class="sf-page sf-source-reveals" data-reveal-kind="${reveal.reveal_id}" data-playing="${sf.revealPlaying}"><header class="sf-page-head"><div><span class="sf-kicker">SOURCE-SPECIFIC REVEAL SUITE · READ-ONLY AUTHORITY</span><h1>Let each source reveal itself.</h1><p>Hell Week forge lineage, Avatar hardpoints, Scene cast/assets, Tarot correspondences, and declared Deck/set membership drive five finite experiences—never generic rarity theater.</p></div><button data-sf-action="home">Return to Atelier</button></header><nav class="reveal-gallery" aria-label="Source reveal experiences">${suite.reveals.map(item=>`<button data-reveal-select="${item.reveal_id}" aria-pressed="${item.reveal_id===reveal.reveal_id}"><span>${escapeHtml(item.title)}</span><small>${escapeHtml(item.source.label)} · ${item.steps.length} evidence beats</small></button>`).join('')}</nav><section class="reveal-stage"><div class="reveal-art">${product?storefrontMedia(product.primary_media,product.name,{identity:product,eager:true}):active.art?.url?storefrontMedia(active.art,reveal.identity.title,{eager:true}):`<div class="reveal-art-fallback"><span>${reveal.reveal_id==='hell-week-forge'?'⚒':reveal.reveal_id==='scene-portal'?'◫':reveal.reveal_id==='tarot-table'?'✦':reveal.reveal_id==='deck-set-unboxing'?'▱':'◇'}</span><strong>${escapeHtml(reveal.art_fallback)}</strong></div>`}<div class="reveal-beam" aria-hidden="true"></div></div><div class="reveal-live"><span class="sf-kicker">BEAT ${step+1} / ${reveal.steps.length} · ${escapeHtml(active.state)}</span><h2>${escapeHtml(active.label)}</h2><strong>${escapeHtml(active.value)}</strong><p>${escapeHtml(active.evidence)}</p><div class="reveal-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${reveal.steps.length}" aria-valuenow="${step+1}" aria-label="Reveal sequence progress"><i style="--progress:${((step+1)/reveal.steps.length)*100}%"></i></div></div><aside class="reveal-truth"><span class="sf-kicker">LIVE IDENTITY / TRUTH PLATE</span><h2>${escapeHtml(reveal.identity.title)}</h2><code>${escapeHtml(reveal.identity.id)}</code><dl><div><dt>Form</dt><dd>${escapeHtml(humanizeStorefront(reveal.identity.kind))}</dd></div><div><dt>Truth</dt><dd>${escapeHtml(reveal.identity.truth)}</dd></div><div><dt>Authority</dt><dd>${escapeHtml(reveal.source.label)}</dd></div><div><dt>Contract</dt><dd>${escapeHtml(reveal.source.contract)}</dd></div><div><dt>Mutation</dt><dd>Read only · external writes 0</dd></div><div><dt>Random / rarity</dt><dd>False / not inferred</dd></div></dl></aside></section><div class="reveal-controls" role="group" aria-label="Reveal playback controls"><button data-reveal-control="restart">↺ Restart</button><button data-reveal-control="previous" ${step===0?'disabled':''}>← Previous</button><button data-reveal-control="${sf.revealPlaying?'pause':'play'}">${sf.revealPlaying?'Pause':'Play finite reveal'}</button><button data-reveal-control="next" ${step===reveal.steps.length-1?'disabled':''}>Next →</button><button data-reveal-control="skip">Skip to composed truth</button></div><div class="reveal-work"><section class="reveal-sequence" aria-label="Complete reveal evidence sequence">${reveal.steps.map((item,index)=>`<button data-reveal-step="${index}" data-state="${index===step?'active':index<step?'revealed':'pending'}" aria-pressed="${index===step}" style="--reveal-index:${index}"><b>${index+1}</b><span><strong>${escapeHtml(item.label)}</strong><small>${escapeHtml(item.value)}</small></span><em>${escapeHtml(item.state)}</em></button>`).join('')}</section><aside class="reveal-actions"><span class="sf-kicker">IMMEDIATE ACTIONS</span><h2>Available without choreography</h2><button data-reveal-action="dossier" ${product?'':'disabled'}>Open Living Card dossier</button><button data-reveal-action="deck">Open Deck Builder</button><button data-reveal-action="equip">Open Equip Chamber</button><button data-reveal-action="compare" ${product?'':'disabled'}>Stage Card comparison</button><button data-reveal-action="cart" ${hasOffer?'':'disabled'}>Review exact offer in cart</button><p>${product?'Qualified commerce product resolved.':'Source-only identity: commerce actions remain unavailable.'}</p></aside></div><section class="reveal-boundary"><strong>DETERMINISTIC SOURCE ORDER</strong><span>No shuffle · no paid pack · no bundle promise · no inferred rarity · no infinite motion</span><span>Reduced motion: immediate final state · Reduced data: static identity/evidence twin</span></section><nav class="reveal-views" role="tablist" aria-label="Source reveal representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.revealRepresentation===view}" data-reveal-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontRevealRepresentation(sf.revealRepresentation,reveal,suite)}<details class="reveal-states"><summary>Loading, empty, source-art-unavailable, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion states</summary><p>Identity and evidence render immediately before animation. Source-only records never gain commerce controls. Missing art uses a labeled static fallback; no source path or private field enters the DOM.</p></details></section>`}

function avatarBuilderStargateHandoffUrl(portal,intent='restore_disconnected'){
  const resolver=portal?.source_resolver,allowed=new Set(resolver?.allowedIntents||[]),selected=allowed.has(intent)?intent:resolver?.defaultIntent||'restore_disconnected';
  let configured='';try{configured=localStorage.getItem('hapaCatalogAvatarBuilderBaseUrl')||'';}catch{}
  const target=new URL(configured||'http://127.0.0.1:8797/',location.href),route=resolver?.route||{};
  target.search='';target.hash='';
  target.searchParams.set('view',route.view||'tarot');
  target.searchParams.set(route.cardParam||'stargate_card',resolver?.identity?.globalCardId||portal?.identity?.id||'');
  target.searchParams.set(route.revisionParam||'stargate_revision',String(resolver?.identity?.pinnedRevision||portal?.identity?.revision||0));
  target.searchParams.set(route.sourceParam||'stargate_source',resolver?.sourceNode||'hapa-avatar-builder');
  target.searchParams.set(route.intentParam||'stargate_intent',selected);
  return target.href;
}
function openAvatarBuilderStargateHandoff(portal,intent){
  const target=avatarBuilderStargateHandoffUrl(portal,intent),opened=window.open(target,'_blank','noopener,noreferrer');
  if(opened)opened.opener=null;
  return target;
}
function storefrontStargateConvergencePortal(sf){
  const portal=sf.convergencePortal;
  if(!portal){if(sf.convergenceCardId&&!sf.convergenceLoading)queueMicrotask(()=>loadStorefrontStargateConvergencePortal(sf.convergenceCardId,sf.convergenceRevision));return `<section class="sf-page sf-convergence-loading"><div class="convergence-loading-sigil" aria-hidden="true"><i></i><b>✦</b></div><span class="sf-kicker">STARGATE CONVERGENCE PORTAL</span><h1>${sf.convergenceCardId?'Resolving the Return Card…':'A Return Card is required.'}</h1><p>${sf.convergenceCardId?'Reading only the Catalog projection, custody watermark, and safe Card commitments. No peer connection is attempted.':'Open this route with a stable Stargate Card identity.'}</p><button data-sf-action="reveals">Open source reveals</button></section>`;}
  if(portal.ok===false)return `<section class="sf-page sf-empty sf-error"><strong>The Return Card could not open.</strong><p>${escapeHtml(portal.message||'Unknown portal error')}</p><button data-convergence-action="retry">Retry projection</button><button data-sf-action="home">Return to Atelier</button></section>`;
  const step=Math.max(0,Math.min(portal.steps.length-1,sf.convergenceStep)),active=portal.steps[step],d=portal.dossier,members=d.formation.members,final=step===portal.steps.length-1;
  const memberSigils=members.map((member,index)=>`<button class="convergence-member" data-convergence-member="${index}" style="--dial-angle:${(360/members.length)*index}deg;--member-index:${index}" aria-label="Formation position ${index+1}: ${escapeAttribute(member.role)}"><b>${index+1}</b><span>${escapeHtml(member.role)}</span><small>${escapeHtml(member.record_fingerprint)}</small></button>`).join('');
  const primary=d.media.primary_image;
  return `<section class="sf-page sf-convergence" data-portal-state="${escapeAttribute(d.identity.truth_state)}" data-playing="${sf.convergencePlaying}" data-composed="${final}">
    <header class="sf-page-head"><div><span class="sf-kicker">SCENE PORTAL → STARGATE CONVERGENCE · SOURCE-ONLY</span><h1>The Cards become coordinates.</h1><p>This living Return Card reveals its sealed scene, ordered Formation, commitments, and append-only activity. Preview can restore context; only fresh transient authority can connect peers.</p></div><button data-sf-action="reveals">Return to Source Reveals</button></header>
    ${portal.pin?.newer_revision_available?`<aside class="convergence-revision-choice" data-state="newer-available"><span>PINNED REVISION ${portal.pin.requested_revision}</span><strong>Revision ${portal.pin.source_head_revision} is available</strong><p>Nothing changed automatically. Choose the newer revision from Portal Actions or return to Avatar Builder with this exact pin.</p></aside>`:''}
    <section class="reveal-stage convergence-stage"><div class="reveal-art convergence-art"><div class="convergence-void" aria-hidden="true"><i></i><i></i><i></i><span></span></div>${primary?`<img class="convergence-return-card" src="${escapeAttribute(primary)}" alt="${escapeAttribute(d.identity.title)} source Card artwork">`:`<div class="convergence-return-card convergence-card-fallback"><b>✦</b><span>Source art unavailable</span></div>`}<div class="convergence-formation" aria-label="Ordered Card Formation">${memberSigils}</div><div class="convergence-scan" aria-hidden="true"></div><div class="reveal-beam" aria-hidden="true"></div></div>
      <div class="reveal-live convergence-live" tabindex="-1"><span class="sf-kicker">DIAL BEAT ${step+1} / ${portal.steps.length} · ${escapeHtml(active.state)}</span><h2>${escapeHtml(active.label)}</h2><strong>${escapeHtml(active.value)}</strong><p>${escapeHtml(active.evidence)}</p><div class="convergence-address"><span>SAFE NAMESPACE COMMITMENT</span><code>${escapeHtml(d.commitments.formation)}</code></div><div class="reveal-progress" role="progressbar" aria-valuemin="1" aria-valuemax="${portal.steps.length}" aria-valuenow="${step+1}"><i style="--progress:${((step+1)/portal.steps.length)*100}%"></i></div></div>
      <aside class="reveal-truth convergence-truth"><span class="sf-kicker">LIVE RETURN CARD</span><h2>${escapeHtml(d.identity.title)}</h2><code>${escapeHtml(d.identity.card_id)}</code><dl><div><dt>Pinned</dt><dd>Revision ${d.identity.revision}</dd></div><div><dt>Source head</dt><dd>Revision ${portal.pin?.source_head_revision||d.identity.revision}${portal.pin?.newer_revision_available?' · newer':''}</dd></div><div><dt>Custody</dt><dd>${escapeHtml(humanizeStorefront(d.identity.truth_state))}</dd></div><div><dt>Formation</dt><dd>${members.length} ordered Cards</dd></div><div><dt>Privacy</dt><dd>${escapeHtml(d.privacy.scope)}</dd></div><div><dt>Connect</dt><dd>Fresh Pass required</dd></div><div><dt>Commerce</dt><dd>Source-only · not sellable</dd></div></dl><div class="convergence-watermark"><span>CURSOR ${d.freshness.subscriber_cursor||'—'}</span><span>LEDGER ${d.freshness.ledger_position||'—'}</span><b>${escapeHtml(humanizeStorefront(d.freshness.state))}</b></div></aside></section>
    <div class="reveal-controls convergence-controls" role="group" aria-label="Stargate reveal controls"><button data-convergence-control="restart">↺ Reset dial</button><button data-convergence-control="previous" ${step===0?'disabled':''}>← Previous Card</button><button data-convergence-control="${sf.convergencePlaying?'pause':'play'}">${sf.convergencePlaying?'Pause dial':'Activate Stargate'}</button><button data-convergence-control="next" ${final?'disabled':''}>Dial next Card →</button><button data-convergence-control="skip">Compose Return Card</button></div>
    <div class="reveal-work convergence-work"><section class="reveal-sequence" aria-label="Complete Stargate evidence sequence">${portal.steps.map((item,index)=>`<button data-convergence-step="${index}" data-state="${index===step?'active':index<step?'revealed':'pending'}" aria-pressed="${index===step}"><b>${index+1}</b><span><strong>${escapeHtml(item.label)}</strong><small>${escapeHtml(item.value)}</small></span><em>${escapeHtml(item.state)}</em></button>`).join('')}</section><aside class="reveal-actions convergence-actions"><span class="sf-kicker">PORTAL ACTIONS · AUTHORITY SEPARATED</span><h2>${final?'Return Card composed':'Finish the finite reveal'}</h2>${portal.actions.map(action=>`<button data-convergence-action="${escapeAttribute(action.id)}" ${action.enabled?'':'disabled'} title="${escapeAttribute(action.reason||action.authority)}">${escapeHtml(action.label)}</button>`).join('')}<p>Preview is read-only. Open Builder restores the exact pin disconnected. Request Pass is an explicit source handoff; Join remains unavailable without a fresh verified Pass and receiving-node consent.</p></aside></div>
    <section class="convergence-dossier"><header><div><span class="sf-kicker">LIVING CARD DOSSIER · EXACT REVISION</span><h2>${escapeHtml(d.identity.title)}</h2></div><nav role="tablist" aria-label="Stargate dossier views">${['dossier','formation','lineage','history','json'].map(view=>`<button role="tab" data-convergence-view="${view}" aria-selected="${sf.convergenceView===view}">${humanizeStorefront(view)}</button>`).join('')}</nav></header>${storefrontConvergenceRepresentation(sf.convergenceView,portal)}</section>
    <section class="convergence-result-card"><div class="convergence-result-sigil" aria-hidden="true"><i></i><b>✓</b></div><div><span class="sf-kicker">RESULT CARD · LOCAL EVIDENCE, NOT A SECOND RETURN HEAD</span><h2>${escapeHtml(portal.result_card.title)}</h2><code>${escapeHtml(portal.result_card.id)}</code><p>${portal.result_card.renderedSteps} proof beats · Formation ${escapeHtml(portal.result_card.formationFingerprint)} · source-only · canonical false</p></div><dl><div><dt>Source mutated</dt><dd>false</dd></div><div><dt>Offer created</dt><dd>false</dd></div><div><dt>P2P joined</dt><dd>false</dd></div><div><dt>External writes</dt><dd>0</dd></div></dl></section>
    <section class="reveal-boundary"><strong>CONVERGENCE TRUTH BOUNDARY</strong><span>Discoverable ✓ · Deckable ✓ · Owned ✕ · Joinable ✕ · Entitled ✕ · Sellable ✕</span><span>Preview never joins · exact revision stays pinned · missing providers remain explicit</span></section></section>`;
}

function storefrontConvergenceRepresentation(view,portal){const d=portal.dossier;if(view==='json')return `<pre class="reveal-json">${escapeHtml(JSON.stringify({contract_id:portal.contract_id,dossier:d,actions:portal.actions,availability:portal.availability,result_card:portal.result_card,effects:portal.effects},null,2))}</pre>`;if(view==='formation')return `<ol class="convergence-member-ledger">${d.formation.members.map(member=>`<li><b>${member.position+1}</b><span><strong>${escapeHtml(member.role)}</strong><code>${escapeHtml(member.card_id)}</code></span><em>rev ${escapeHtml(member.card_revision_id||'unavailable')} · ${escapeHtml(member.record_fingerprint)}</em></li>`).join('')}</ol>`;if(view==='lineage')return `<div class="convergence-proof-grid"><article><span>Relationship</span><strong>${escapeHtml(d.lineage.relationship)}</strong><p>${d.lineage.parent_card_ids.length} parent Cards · ${d.lineage.observed_records} observed lineage records</p></article><article><span>Provider state</span><strong>${escapeHtml(humanizeStorefront(portal.provider_states?.lineage||d.lineage.state))}</strong><p>Only observed relationships render. Similarity is never promoted to lineage.</p></article></div>`;if(view==='history')return `<div class="convergence-proof-grid"><article><span>Pinned revision</span><strong>Revision ${d.identity.revision}</strong><p>${d.history.observed_revisions} append-only history records observed.</p></article><article><span>Comments</span><strong>${d.comments.observed_comments} observed</strong><p>Communication remains attributed to the Card; provider state ${escapeHtml(portal.provider_states?.comments||d.comments.state)}.</p></article></div>`;return `<div class="convergence-proof-grid"><article><span>Source scene</span><strong>${escapeHtml(d.source_scene.snapshot_id||'Unavailable')}</strong><p>Snapshot ${escapeHtml(d.source_scene.snapshot_fingerprint)} · Formation ${escapeHtml(d.source_scene.formation_id||'unavailable')} r${d.source_scene.formation_revision||'—'}</p></article><article><span>Purpose / privacy</span><strong>${escapeHtml(d.formation.purpose_code)} · ${escapeHtml(d.privacy.scope)}</strong><p>${escapeHtml(d.privacy.connection_policy)} · auto-connect false · durable authority absent</p></article><article><span>Commitments</span><strong>${escapeHtml(d.commitments.formation)}</strong><p>context ${escapeHtml(d.commitments.context)} · scene ${escapeHtml(d.commitments.scene)} · gate ${escapeHtml(d.commitments.gate)}</p></article><article><span>Freshness</span><strong>${escapeHtml(humanizeStorefront(d.freshness.state))}</strong><p>Cursor ${d.freshness.subscriber_cursor||'unavailable'} · ledger ${d.freshness.ledger_position||'unavailable'} · event ${escapeHtml(d.freshness.event_id||'unavailable')}</p></article></div>`;}
function storefrontRevealRepresentation(view,reveal,suite){if(view==='narrative')return `<article class="reveal-representation"><h2>${escapeHtml(reveal.title)} unfolds as…</h2><p>${reveal.steps.map(step=>`${escapeHtml(step.label)}: ${escapeHtml(step.value)}`).join('; ')}. The sequence follows declared source structure and remains fully readable when skipped.</p></article>`;if(view==='table')return `<div class="reveal-table" role="region" aria-label="Complete source reveal evidence table" tabindex="0"><table><thead><tr><th>Beat</th><th>Label</th><th>Value</th><th>Evidence</th><th>State</th></tr></thead><tbody>${reveal.steps.map(step=>`<tr><td>${step.ordinal}</td><th>${escapeHtml(step.label)}</th><td>${escapeHtml(step.value)}</td><td>${escapeHtml(step.evidence)}</td><td>${escapeHtml(step.state)}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="reveal-json">${escapeHtml(JSON.stringify({contract:suite.contract_id,reveal,motion:suite.motion,randomization:suite.randomization,effects:suite.effects},null,2))}</pre>`;if(view==='explain')return `<article class="reveal-representation"><h2>Why the drama remains truthful</h2><p>Every beat is derived from a source field, typed edge, declared membership, qualified media count, or canonical local hardpoint scaffold. Stable source IDs determine order. Price, paid randomness, popularity, and fabricated rarity have no role. Source mutation and external writes remain zero.</p></article>`;return `<section class="reveal-representation"><span class="sf-kicker">STATIC COMPOSED TWIN</span><h2>${reveal.steps.length} bounded evidence beats</h2><p>${reveal.steps.map(step=>escapeHtml(step.label)).join(' → ')}</p></section>`}

function storefrontAtlas(sf){const graph=sf.constellation;if(!graph)return'<section class="sf-empty"><strong>No lineage root is loaded.</strong><button data-sf-action="home">Choose a Card</button></section>';if(!sf.atlasSelectedId)sf.atlasSelectedId=graph.anchor_id;if(!sf.atlasTrail.length){sf.atlasTrail=[graph.anchor_id];sf.atlasTrailCursor=0}const nodeById=new Map((graph.nodes||[]).map(node=>[node.id,node])),typed=graph.edges||[],recommendations=graph.recommendation_edges||[],families=[['all','All typed'],['asset_of','Assets'],['media_branch_of','Media branches'],['member_of','Membership']],familyEdges=sf.atlasEdgeFamily==='all'?typed:typed.filter(edge=>edge.type===sf.atlasEdgeFamily),edges=sf.atlasOverlay?[...familyEdges,...recommendations]:familyEdges,connected=new Set([graph.anchor_id,...edges.flatMap(edge=>[edge.source,edge.target])]),nodes=(graph.nodes||[]).filter(node=>connected.has(node.id)&&(sf.atlasOverlay||node.kind!=='recommended_card')),layout=new Map((graph.layout?.nodes||[]).map(item=>[item.node_id,item])),selected=nodeById.get(sf.atlasSelectedId)||nodeById.get(graph.anchor_id),selectedEdges=[...typed,...recommendations].filter(edge=>edge.source===selected?.id||edge.target===selected?.id),levelCounts=new Map();for(const node of nodes){const level=Math.max(0,layout.get(node.id)?.level??0);levelCounts.set(level,(levelCounts.get(level)||0)+1)}const bounded=nodes.filter(node=>(layout.get(node.id)?.level??0)<=3),visibleNodes=[...bounded.filter(node=>node.kind!=='recommended_card').slice(0,24),...(sf.atlasOverlay?bounded.filter(node=>node.kind==='recommended_card').slice(0,12):[])];return `<section class="sf-page sf-atlas sf-lineage-atlas"><header class="sf-page-head"><div><span class="sf-kicker">TRUE LINEAGE ATLAS · TYPED EVIDENCE</span><h1>Follow one truthful beam.</h1><p>Parent, forge, set, asset, media, cast, Tarot, Song, and projection relationships remain source-backed. Similarity is a separate overlay.</p></div><button data-sf-action="home">Back to Atelier</button></header><section class="sf-atlas-context"><div class="sf-atlas-legend"><span><i data-lane="typed"></i>Typed lineage · ${typed.length}</span><span><i data-lane="recommendation"></i>Recommendation · ${recommendations.length}</span><span>Layout: deterministic breadth-first + stable ID</span></div><div class="sf-atlas-controls"><button data-atlas-root>Root focus</button><button data-atlas-back ${sf.atlasTrailCursor<=0?'disabled':''}>← Back</button><button data-atlas-forward ${sf.atlasTrailCursor>=sf.atlasTrail.length-1?'disabled':''}>Forward →</button><button data-atlas-overlay aria-pressed="${sf.atlasOverlay}">${sf.atlasOverlay?'Hide':'Show'} similarity overlay</button>${families.map(([id,label])=>`<button data-atlas-family="${id}" aria-pressed="${sf.atlasEdgeFamily===id}">${label}</button>`).join('')}</div><nav aria-label="Lineage traversal trail">${sf.atlasTrail.slice(0,sf.atlasTrailCursor+1).map((id,index)=>`<button data-atlas-trail="${index}" ${index===sf.atlasTrailCursor?'aria-current="page"':''}>${escapeHtml(nodeById.get(id)?.label||id)}</button>`).join('<span>›</span>')}</nav></section><nav class="sf-atlas-views" role="tablist" aria-label="Atlas representations">${['graph','tree','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.atlasRepresentation===view}" data-atlas-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav><div class="sf-atlas-work">${storefrontAtlasRepresentation(sf.atlasRepresentation,{graph,nodes,visibleNodes,edges,typed,recommendations,layout,levelCounts,selected,nodeById})}${storefrontAtlasDossier(selected,selectedEdges,graph)}</div><details class="sf-atlas-states"><summary>Cycle, orphan, unresolved, loading, empty, partial, stale, offline, error, mixed-truth, and privacy states</summary><p>${graph.states?.cycles?.length||0} cycles · ${graph.states?.orphans?.length||0} orphans · ${graph.states?.unresolved_edges?.length||0} unresolved edges. Last-known-good local graph remains readable and never fabricates missing targets.</p></details></section>`;}

function storefrontAtlasRepresentation(view,context){const{graph,nodes,visibleNodes,edges,typed,recommendations,layout,nodeById}=context;if(view==='tree')return `<section class="sf-atlas-tree" role="tree" aria-label="Typed lineage tree">${[...nodes].sort((a,b)=>(layout.get(a.id)?.level??99)-(layout.get(b.id)?.level??99)||a.id.localeCompare(b.id)).map(node=>{const level=Math.max(0,layout.get(node.id)?.level??0),incoming=edges.find(edge=>edge.target===node.id||edge.source===node.id);return `<button role="treeitem" aria-level="${level+1}" data-atlas-node="${escapeAttribute(node.id)}" data-selected="${node.id===context.selected?.id}" style="--level:${level}"><strong>${escapeHtml(node.label)}</strong><span>${escapeHtml(incoming?.type||node.kind)} · ${escapeHtml(node.truth_class||incoming?.truth_class||'truth unknown')}</span></button>`}).join('')}</section>`;if(view==='table')return `<div class="sf-atlas-table" role="region" aria-label="Complete lineage edge table" tabindex="0"><table><thead><tr><th>Lane</th><th>Type</th><th>Source</th><th>Target</th><th>Truth</th><th>Resolution</th></tr></thead><tbody>${[...typed,...recommendations].map(edge=>`<tr data-lane="${edge.lane}"><td>${escapeHtml(edge.lane)}</td><td>${escapeHtml(edge.type)}</td><td><button data-atlas-node="${escapeAttribute(edge.source)}">${escapeHtml(nodeById.get(edge.source)?.label||edge.source)}</button></td><td><button data-atlas-node="${escapeAttribute(edge.target)}">${escapeHtml(nodeById.get(edge.target)?.label||edge.target)}</button></td><td>${escapeHtml(edge.truth_class)}</td><td>${escapeHtml(edge.resolution_state)}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="sf-atlas-json">${escapeHtml(JSON.stringify({contract:'hapa.true-lineage-atlas.v1',root_id:graph.anchor_id,typed_edges:typed,recommendation_overlay:recommendations,layout:graph.layout,states:graph.states,external_writes:0,source_mutated:false},null,2))}</pre>`;if(view==='explain')return `<article class="sf-atlas-explain"><h2>Why these lanes never merge</h2><dl><div><dt>Typed lineage</dt><dd>Provider or catalog-derivation evidence: ${typed.length} edges.</dd></div><div><dt>Recommendation overlay</dt><dd>Similarity only: ${recommendations.length} edges, lineage effect none.</dd></div><div><dt>Layout</dt><dd>Graph distance, then stable node ID. Array order and random physics have no effect.</dd></div><div><dt>Authority</dt><dd>Read-only projection · source mutation false · external writes 0.</dd></div></dl></article>`;return `<div class="sf-atlas-map" role="tree" aria-label="Deterministic Hapa Card lineage graph">${visibleNodes.map(node=>{const item=layout.get(node.id)||{level:0},level=Math.max(0,item.level),key=node.kind==='recommended_card'?'recommendation':`typed:${level}`,peers=visibleNodes.filter(candidate=>(candidate.kind==='recommended_card'?'recommendation':`typed:${Math.max(0,layout.get(candidate.id)?.level??0)}`)===key).sort((a,b)=>a.id.localeCompare(b.id)),position=peers.findIndex(candidate=>candidate.id===node.id),perRow=node.kind==='recommended_card'?6:level===0?1:8,row=Math.floor(position/perRow),rowStart=row*perRow,rowCount=Math.min(perRow,peers.length-rowStart),column=position-rowStart,x=((column+1)/(rowCount+1))*100,y=node.kind==='recommended_card'?24+row*13:level===0?9:48+(level-1)*30+row*14,edge=edges.find(candidate=>candidate.source===node.id||candidate.target===node.id);return `<button role="treeitem" aria-level="${level+1}" data-atlas-node="${escapeAttribute(node.id)}" data-kind="${escapeAttribute(node.kind)}" data-lane="${node.kind==='recommended_card'?'recommendation':'typed'}" data-selected="${node.id===context.selected?.id}" style="--x:${x}%;--y:${y}%"><span>${node.id===graph.anchor_id?'◆':node.kind==='recommended_card'?'≈':'◇'}</span><strong>${escapeHtml(node.label)}</strong><small>${escapeHtml(edge?.type||node.kind)} · ${escapeHtml(edge?.truth_class||node.truth_class||'unknown')}</small></button>`}).join('')}<p>${visibleNodes.length} of ${nodes.length} nodes in bounded graph; Tree and Table retain the complete projection.</p></div>`;}
function storefrontAtlasDossier(node,edges,graph){if(!node)return'<aside class="sf-atlas-dossier"><strong>No node selected.</strong></aside>';return `<aside class="sf-atlas-dossier" tabindex="-1"><span class="sf-kicker">RESIDENT NODE DOSSIER</span><h2>${escapeHtml(node.label)}</h2><code>${escapeHtml(node.id)}</code><dl><div><dt>Kind</dt><dd>${escapeHtml(humanizeStorefront(node.kind))}</dd></div><div><dt>Truth</dt><dd>${escapeHtml(node.truth_class||'unknown')}</dd></div><div><dt>Typed edges</dt><dd>${edges.filter(edge=>edge.lane!=='recommendation').length}</dd></div><div><dt>Recommendation edges</dt><dd>${edges.filter(edge=>edge.lane==='recommendation').length}</dd></div></dl>${node.product?`<button data-sf-product="${escapeAttribute(node.id)}">Open Living Card dossier</button>`:''}<details><summary>Edge evidence</summary>${edges.map(edge=>`<article data-lane="${edge.lane}"><strong>${escapeHtml(humanizeStorefront(edge.type))}</strong><span>${escapeHtml(edge.source)} → ${escapeHtml(edge.target)}</span><small>${escapeHtml(edge.truth_class)} · ${escapeHtml(edge.resolution_state)}</small></article>`).join('')||'<p>No incident edges in the current projection.</p>'}<pre>${escapeHtml(JSON.stringify({node_id:node.id,root_id:graph.anchor_id,edges,external_writes:0},null,2))}</pre></details></aside>`;}

function storefrontDeckBuilder(sf){
  const decks=sf.deckPayload?.state?.decks||[],deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),products=sf.hydrated.deck||[],productById=new Map(products.map(product=>[product.product_id,product]));
  if(!deck)return `<section class="sf-page sf-deck-builder named-deck-vault"><header class="sf-page-head"><div><span class="sf-kicker">NAMED DECK LIBRARY · EMPTY</span><h1>Compose a history, not a temporary list.</h1><p>Create a persistent buyer Deck or seed one from an explicit source set/run. No purchase, source mutation, canon, entitlement, or eligibility follows.</p></div><button data-sf-action="home">Return to library</button></header><div class="sf-empty"><strong>No named Decks yet.</strong><p>The first deliberate composition creates revision 1 with Library, Active, and Sideboard zones.</p><button data-named-deck-action="create" data-intent="primary">Create named Deck</button><button data-named-deck-action="seed">Seed from source set</button></div>${namedDeckStateLab()}</section>`;
  const count=Object.values(revision.zones).flat().length,totals=products.reduce((acc,product)=>{acc.video+=Number(product.inventory?.video||0);acc.image+=Number(product.inventory?.image||0);acc.available+=Number(product.inventory?.available||0);return acc;},{video:0,image:0,available:0}),candidates=[...(sf.catalog?.products||[]),...(sf.recommendations||[])].filter((product,index,all)=>all.findIndex(item=>item.product_id===product.product_id)===index),model=capabilityDeckModel(revision,productById);
  return `<section class="sf-page sf-deck-builder named-deck-vault capability-deck-v3"><header class="sf-page-head"><div><span class="sf-kicker">CAPABILITY DECK BUILDER V3 · REVISION VAULT</span><h1>${escapeHtml(deck.name)}</h1><p>Compose a living capability circuit with explicit roles, evidence-backed synergy, visible conflicts, immutable revisions, and individually reviewable commerce handoff.</p></div><button data-sf-action="home">Return to library</button></header>
    <div class="named-deck-layout"><aside class="named-deck-library hapa-panel" data-variant="notch"><label>Search Deck library<input class="hapa-input" data-deck-search placeholder="Name or Deck ID"></label><div>${decks.map(item=>`<button data-named-deck-select="${escapeAttribute(item.deck_id)}" data-state="${item.deck_id===deck.deck_id?'selected':item.status}"><strong>${escapeHtml(item.name)}</strong><span>${item.revisions.length} revision${item.revisions.length===1?'':'s'} · ${escapeHtml(item.status)}</span></button>`).join('')}</div><button data-named-deck-action="create">＋ New Deck</button><button data-named-deck-action="seed">Seed source set/run</button></aside>
    <div class="named-deck-work"><form class="capability-goal" data-sf-form="deck-goal"><label>Build goal / operating context<input class="hapa-input" name="goal" value="${escapeAttribute(sf.deckGoal)}"></label><button>Apply context</button></form><section class="named-deck-summary hapa-panel" data-variant="hot"><div data-summary="cards"><strong>${count}</strong><span>Cards</span></div><div data-summary="active" data-state="${model.capacity.active.valid?'valid':'conflict'}"><strong>${revision.zones.active.length}/7</strong><span>Active</span></div><div data-summary="sideboard" data-state="${model.capacity.sideboard.valid?'valid':'conflict'}"><strong>${revision.zones.sideboard.length}/3</strong><span>Sideboard</span></div><div data-summary="library"><strong>${revision.zones.library.length}</strong><span>Library</span></div><div data-summary="coverage"><strong>${model.coverage.filter(row=>row.state==='covered').length}/6</strong><span>Role coverage</span></div><div data-summary="synergies"><strong>${model.synergies.length}</strong><span>Typed synergies</span></div><div data-summary="revision"><strong>${revision.revision_number}</strong><span>Revision</span></div></section>${capabilityDeckWorkbench(model,revision,productById,candidates,sf)}<form class="named-deck-rename" data-sf-form="deck-rename"><label>Deck name<input class="hapa-input" name="name" value="${escapeAttribute(deck.name)}"></label><button>Rename</button></form><div class="named-deck-actions"><button data-named-deck-action="clone">Clone</button><button data-named-deck-action="version">Snapshot version</button><button data-named-deck-action="compare">Compare latest</button><button data-named-deck-action="archive">Archive</button><button data-sf-action="add-deck">Review ${model.cartLines.length} eligible lines in cart</button></div>
    <nav class="named-deck-views" role="tablist" aria-label="Deck representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.deckRepresentation===view}" data-deck-representation="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${namedDeckRepresentation(deck,revision,productById,sf.deckRepresentation)}
    <section class="named-deck-history"><header><span class="sf-kicker">REVISION TIMELINE</span><h2>Rewind every deliberate choice</h2></header><div>${[...deck.revisions].reverse().map(item=>`<article data-state="${item.revision_id===revision.revision_id?'current':'historic'}"><div><strong>Revision ${item.revision_number}</strong><span>${escapeHtml(item.reason)} · ${escapeHtml(item.recorded_at)}</span><code>${escapeHtml(item.revision_id)}</code></div><button data-named-deck-restore="${escapeAttribute(item.revision_id)}" ${item.revision_id===revision.revision_id?'disabled':''}>Preview + restore</button></article>`).join('')}</div></section>${namedDeckDiffDossier(sf.deckComparison,deck)}${namedDeckStateLab()}</div></div></section>`;
}

const CAPABILITY_DECK_ROLE_IDS=['anchor','rule_protocol','entity_avatar','skill','tool_artifact_item','quest','freeform'];
function capabilityRoleForProduct(product){const value=[product?.semantic_type,product?.product_class,product?.taxonomy?.primary_category,product?.name].filter(Boolean).join(' ').toLowerCase();return /anchor|root/.test(value)?'anchor':/protocol|rule|standard/.test(value)?'rule_protocol':/avatar|entity|character|phamili/.test(value)?'entity_avatar':/skill|capability/.test(value)?'skill':/tool|artifact|item|relic|weapon/.test(value)?'tool_artifact_item':/quest|mission|challenge/.test(value)?'quest':'freeform'}
function capabilityDeckModel(revision,productById){const placements=['active','sideboard','library'].flatMap(zone=>(revision.zones[zone]||[]).map(entry=>{const product=productById.get(entry.card_identity_id),role=CAPABILITY_DECK_ROLE_IDS.includes(entry.role)?entry.role:capabilityRoleForProduct(product);return{...entry,zone,role,product,state:product?'accepted':'unknown'}})),active=placements.filter(item=>item.zone==='active'),required=CAPABILITY_DECK_ROLE_IDS.slice(0,6),coverage=required.map(role=>({role,state:active.some(item=>item.role===role)?'covered':'gap',members:active.filter(item=>item.role===role)})),synergies=[];for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){const left=active[i],right=active[j],leftTopics=left.product?.taxonomy?.topics||[],rightTopics=new Set(right.product?.taxonomy?.topics||[]),topics=[...new Set(leftTopics.filter(topic=>rightTopics.has(topic)))],typed=(left.product?.relationships||[]).filter(edge=>[edge.target,edge.source].includes(right.card_identity_id)).map(edge=>edge.type);if(topics.length||typed.length)synergies.push({left:left.card_identity_id,right:right.card_identity_id,evidence:[...typed.map(type=>`Typed ${type}`),...topics.map(topic=>`Shared topic ${topic}`)],price_used:false,stock_used:false})}const conflicts=[];if(active.length>7)conflicts.push('Active capacity exceeds 7');if(placements.filter(item=>item.zone==='sideboard').length>3)conflicts.push('Sideboard capacity exceeds 3');if(active.filter(item=>item.role==='anchor').length>1)conflicts.push('Multiple active Anchors');const sourceMix=[...new Set(placements.map(item=>`${item.product?.taxonomy?.source_family||'unresolved source'} · ${item.product?.canon_state||'canon unknown'}`))],cartLines=placements.filter(item=>item.zone!=='sideboard'&&item.product?.offers?.some(offer=>offer.availability?.status!=='out_of_stock'));return{placements,active,coverage,synergies,conflicts,sourceMix,cartLines,capacity:{active:{used:active.length,limit:7,valid:active.length<=7},sideboard:{used:placements.filter(item=>item.zone==='sideboard').length,limit:3,valid:placements.filter(item=>item.zone==='sideboard').length<=3}}}}
function capabilityDeckWorkbench(model,revision,productById,candidates,sf){const existing=new Set(model.placements.map(item=>item.card_identity_id)),library=candidates.filter(product=>!existing.has(product.product_id)).slice(0,18),selected=model.placements.find(item=>item.entry_id===sf.deckSelectedEntryId)||model.active[0]||model.placements[0],selectedSynergies=model.synergies.filter(item=>item.left===selected?.card_identity_id||item.right===selected?.card_identity_id),substitutes=selected?candidates.filter(product=>!existing.has(product.product_id)&&capabilityRoleForProduct(product)===selected.role).slice(0,5):[];return `<section class="capability-workbench" aria-label="Capability Deck composition workbench"><div class="capability-role-spine"><header><div><span class="sf-kicker">ROLE + CAPACITY SPINE</span><h2>Build coverage</h2></div><span>${escapeHtml(sf.deckGoal)}</span></header><div>${model.coverage.map(row=>`<article data-state="${row.state}"><span>${row.state==='covered'?'✓':'○'}</span><strong>${escapeHtml(humanizeStorefront(row.role))}</strong><small>${row.members.length?row.members.map(item=>escapeHtml(item.product?.name||item.card_identity_id)).join(' · '):'Open role · choose evidence-backed Card'}</small></article>`).join('')}<article data-state="optional"><span>＋</span><strong>Freeform</strong><small>Optional, explicitly labeled role</small></article></div></div><div class="capability-library"><header><div><span class="sf-kicker">SEARCHABLE CARD LIBRARY</span><h2>Candidate Cards</h2></div><input class="hapa-input" data-capability-search placeholder="Filter name, role, source"></header><div>${library.map(product=>`<article data-capability-candidate="${escapeAttribute([product.name,capabilityRoleForProduct(product),product.taxonomy?.source_family].join(' ').toLowerCase())}">${storefrontMedia(product.primary_media,product.name,{staticOnly:true,identity:product})}<div><strong>${escapeHtml(product.name)}</strong><span>${escapeHtml(humanizeStorefront(capabilityRoleForProduct(product)))} · ${escapeHtml(humanizeStorefront(product.taxonomy?.source_family))}</span><small>Compatibility unknown until placed and validated</small></div><button data-sf-deck="${escapeAttribute(product.product_id)}" data-action="add">Stage</button></article>`).join('')||'<p>No unplaced candidates in this loaded catalog window.</p>'}</div></div><div class="capability-circuit"><section><span class="sf-kicker">LIVING CAPABILITY CIRCUIT</span><h2>${model.synergies.length} evidence-backed links</h2><div>${model.synergies.map(link=>`<button data-deck-select-entry="${escapeAttribute(model.placements.find(item=>item.card_identity_id===link.left)?.entry_id||'')}"><strong>${escapeHtml(productById.get(link.left)?.name||link.left)} ↔ ${escapeHtml(productById.get(link.right)?.name||link.right)}</strong><small>${link.evidence.map(escapeHtml).join(' · ')} · price false · stock false</small></button>`).join('')||'<p>No typed/topic/mechanic synergy observed yet. Price and stock never substitute for capability evidence.</p>'}</div></section><section class="capability-inspector" tabindex="-1"><span class="sf-kicker">RESIDENT COVERAGE / CONFLICT INSPECTOR</span>${selected?`<h2>${escapeHtml(selected.product?.name||selected.card_identity_id)}</h2><code>${escapeHtml(selected.card_identity_id)}</code><dl><div><dt>Role</dt><dd>${escapeHtml(humanizeStorefront(selected.role))}</dd></div><div><dt>Zone</dt><dd>${escapeHtml(humanizeStorefront(selected.zone))}</dd></div><div><dt>Validation</dt><dd>${escapeHtml(selected.state)}</dd></div><div><dt>Synergies</dt><dd>${selectedSynergies.length}</dd></div></dl><div class="capability-moves">${['active','sideboard','library'].filter(zone=>zone!==selected.zone).map(zone=>`<button data-deck-move="${zone}" data-from-zone="${selected.zone}" data-entry-id="${escapeAttribute(selected.entry_id)}">Move to ${humanizeStorefront(zone)}</button>`).join('')}</div><h3>Substitutes</h3>${substitutes.map(product=>`<button data-sf-deck="${escapeAttribute(product.product_id)}"><strong>${escapeHtml(product.name)}</strong><small>Same explicit role; compatibility remains unclaimed</small></button>`).join('')||'<p>No loaded same-role substitute.</p>'}`:'<h2>Select a Deck member</h2>'}<details><summary>Source/canon mix, conflicts, and cart diff</summary><p>${model.sourceMix.map(escapeHtml).join(' · ')}</p><p>${model.conflicts.length?model.conflicts.map(escapeHtml).join(' · '):'No capacity or Anchor conflicts.'}</p><p>${model.cartLines.length} Active/Library lines eligible for individual cart review. Sideboard excluded.</p><pre>${escapeHtml(JSON.stringify({contract:'hapa.capability-deck-workbench.v3',goal:sf.deckGoal,coverage:model.coverage.map(row=>({role:row.role,state:row.state})),synergies:model.synergies,conflicts:model.conflicts,cart_handoff:{mode:'individually_reviewable_lines',line_count:model.cartLines.length},effects:{source_mutated:false,canon_asserted:false,entitlement_created:false,external_writes:0}},null,2))}</pre></details></section></div></section>`;}

function namedDeckRepresentation(deck,revision,productById,view){if(view==='narrative')return `<article class="named-deck-narrative"><h2>${escapeHtml(deck.name)} is composed as…</h2><p>${revision.zones.active.length} active Cards establish the primary capability, ${revision.zones.sideboard.length} remain ready as alternates, and ${revision.zones.library.length} are retained for later revisions. Revision ${revision.revision_number} was authored by ${escapeHtml(revision.actor.actor_id)} for “${escapeHtml(revision.reason)}.”</p></article>`;if(view==='table')return `<div class="named-deck-table" role="region" aria-label="Deck revision table" tabindex="0"><table><thead><tr><th>Zone</th><th>Order</th><th>Card</th><th>Role</th><th>Revision</th></tr></thead><tbody>${['active','sideboard','library'].flatMap(zone=>revision.zones[zone].map(entry=>`<tr><td>${humanizeStorefront(zone)}</td><td>${entry.order+1}</td><th>${escapeHtml(productById.get(entry.card_identity_id)?.name||entry.card_identity_id)}</th><td>${escapeHtml(entry.role)}</td><td>${revision.revision_number}</td></tr>`)).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="named-deck-json">${escapeHtml(JSON.stringify({deck_id:deck.deck_id,name:deck.name,status:deck.status,current_revision:revision,relations:deck.relations,provenance:deck.provenance,effects:deck.effects},null,2))}</pre>`;if(view==='explain')return `<article class="named-deck-explain"><h2>Why this is a buyer Deck—not a source set or cart</h2><dl><div><dt>Identity</dt><dd>${escapeHtml(deck.deck_id)} · buyer_deck</dd></div><div><dt>Revision checksum</dt><dd><code>${escapeHtml(revision.revision_checksum)}</code></dd></div><div><dt>Relations</dt><dd>${deck.relations.map(relation=>`${escapeHtml(humanizeStorefront(relation.relation_type))} → ${escapeHtml(relation.target_id)}`).join('<br>')||'No external relation'}</dd></div><div><dt>Effects</dt><dd>Purchase false · source mutation false · canon false · entitlement false · eligibility false · external writes 0</dd></div></dl></article>`;return `<div class="named-deck-zones">${['active','sideboard','library'].map(zone=>`<section data-zone="${zone}"><header><span class="sf-kicker">${humanizeStorefront(zone)}</span><strong>${revision.zones[zone].length}</strong></header><div>${revision.zones[zone].map((entry,index)=>namedDeckEntry(entry,zone,index,revision.zones[zone].length,productById.get(entry.card_identity_id))).join('')||'<p>No Cards in this zone.</p>'}</div></section>`).join('')}</div>`;}
function namedDeckEntry(entry,zone,index,total,product){const role=CAPABILITY_DECK_ROLE_IDS.includes(entry.role)?entry.role:capabilityRoleForProduct(product);return `<article class="named-deck-entry" data-entry-id="${escapeAttribute(entry.entry_id)}" data-role="${role}"><button data-deck-select-entry="${escapeAttribute(entry.entry_id)}">${product?storefrontMedia(product.primary_media,product.name,{staticOnly:true,identity:product}):'<span class="sf-media-placeholder">◇</span>'}<span><strong>${escapeHtml(product?.name||entry.card_identity_id)}</strong><small>${escapeHtml(humanizeStorefront(role))} · ${humanizeStorefront(zone)} ${index+1}</small></span></button><div><button data-deck-reorder="${escapeAttribute(entry.entry_id)}" data-zone="${zone}" data-direction="-1" ${index===0?'disabled':''} aria-label="Move earlier">↑</button><button data-deck-reorder="${escapeAttribute(entry.entry_id)}" data-zone="${zone}" data-direction="1" ${index===total-1?'disabled':''} aria-label="Move later">↓</button><button data-sf-deck="${escapeAttribute(entry.card_identity_id)}" data-action="remove">Remove</button></div></article>`;}
function namedDeckDiffDossier(comparison,deck){return `<section class="named-deck-diff"><header><span class="sf-kicker">DIFF + PROVENANCE DOSSIER</span><h2>${comparison?`${comparison.changes.length} deliberate changes`:'Choose Compare latest'}</h2></header>${comparison?`<div>${comparison.changes.map(change=>`<article><strong>${escapeHtml(change.card_identity_id)}</strong><span>${escapeHtml(humanizeStorefront(change.change))}</span><small>${escapeHtml(JSON.stringify({from:change.from,to:change.to}))}</small></article>`).join('')||'<p>The compared revisions are composition-identical.</p>'}</div>`:'<p>Comparison reads immutable revisions and performs no restore or edit.</p>'}<p>Deck ${escapeHtml(deck.deck_id)} · purchase/source/canon/entitlement/eligibility effects all false.</p></section>`;}
function namedDeckStateLab(){return `<details class="named-deck-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states</summary><div>${['loading','empty','partial','stale','offline','error','mixed_truth','privacy_suppressed'].map(state=>`<article><strong>${humanizeStorefront(state)}</strong><span>${escapeHtml({loading:'Revision topology remains reserved while the vault loads.',empty:'Create or seed a Deck without fabricating members.',partial:'Unresolved source-only Cards remain Card refs without offers.',stale:'Last-known-good revision remains timestamped.',offline:'Local persisted revisions remain readable; commands pause.',error:'Selection and last-known-good revision remain resident.',mixed_truth:'Each member and relation retains its truth source.',privacy_suppressed:'Unauthorized Decks and values never enter the DOM.'}[state])}</span></article>`).join('')}</div></details>`;}

const STOREFRONT_RECIPES=Object.freeze([
  {id:'foundation-nine',name:'Foundation Nine',goal:'Cross-source orientation',story:'Nine forms establish identity, capability, world, divination, and action.',membership:'cross-source stable projection',roles:['anchor','avatar','protocol','skill','item','scene','tarot','quest','node']},
  {id:'avatar-loadout',name:'Avatar Loadout',goal:'Equip a source-traceable Avatar',story:'An Avatar gains place, rule, capability, tool, and equipment without an upstream equip.',membership:'Avatar Builder plus compatible Cards',roles:['avatar','node','protocol','skill','item','scene','equipment']},
  {id:'protocol-stack',name:'Protocol Stack',goal:'Assemble a governed operating circuit',story:'An Anchor and explicit rules frame a capability and its operating tool.',membership:'protocol or capability',roles:['anchor','protocol','protocol','skill','tool']},
  {id:'scene-cast',name:'Scene Cast',goal:'Stage a place with cast and story pressure',story:'A place, cast, prop, and objective become an editable scene proposal.',membership:'scene, cast, or related form',roles:['scene','avatar','avatar','item','quest']},
  {id:'tarot-reading',name:'Tarot-linked Reading',goal:'Compose a symbolic three-beat reading',story:'Three Tarot signals are grounded by a subject and setting.',membership:'Tarot plus subject context',roles:['tarot','tarot','tarot','avatar','scene']},
  {id:'hell-week-run',name:'Hell Week Run',goal:'Prepare a source-bounded challenge run',story:'Hell Week records retain their source boundary while protocol and skill support the run.',membership:'Hell Week source plus support',roles:['hell_week','hell_week','hell_week','protocol','skill']},
  {id:'free-build',name:'Free Build',goal:'Start from an editable blank scaffold',story:'One Anchor and two open roles teach composition without prescriptive source claims.',membership:'buyer selected',roles:['anchor','freeform','freeform']}
]);
function storefrontRecipeKind(card){const value=[card?.semantic_type,card?.form,card?.product_class,card?.taxonomy?.primary_category,card?.taxonomy?.source_family,card?.name].filter(Boolean).join(' ').toLowerCase();if(/hell[ _-]?week/.test(value))return'hell_week';if(/tarot|arcana/.test(value))return'tarot';if(/avatar|character|phamili/.test(value))return'avatar';if(/quest|mission|challenge/.test(value))return'quest';if(/anchor|root/.test(value))return'anchor';return storefrontEquipKind(card)}
function storefrontRecipeMatches(role,card){const kind=storefrontRecipeKind(card);if(role==='freeform')return true;if(role==='anchor')return/anchor|root/.test([card?.name,card?.semantic_type].join(' ').toLowerCase());if(role==='avatar')return storefrontCompareForm(card)==='avatar';if(role==='tool')return['tool','item','artifact','equipment'].includes(kind);if(role==='equipment')return['equipment','item','artifact','tool','weapon','gear'].includes(kind);if(role==='scene')return['scene','world','location'].includes(kind);if(role==='item')return['item','artifact','tool','equipment','relic'].includes(kind);if(role==='quest')return['quest','mission'].includes(kind);if(role==='node')return['node','ship'].includes(kind);return kind===role}
function storefrontRecipeModel(sf){const recipe=STOREFRONT_RECIPES.find(row=>row.id===sf.recipeSelectedId)||STOREFRONT_RECIPES[0],cards=sf.hydrated.equip||[],used=new Set(),slots=recipe.roles.map((role,index)=>{const slotId=`${recipe.id}:${index+1}`,override=sf.recipeOverrides[slotId],candidates=cards.filter(card=>storefrontRecipeMatches(role,card)).sort((a,b)=>String(a.taxonomy?.source_family||'').localeCompare(String(b.taxonomy?.source_family||''))||a.name.localeCompare(b.name)||a.product_id.localeCompare(b.product_id)),card=candidates.find(item=>item.product_id===override)||candidates.find(item=>!used.has(item.product_id));if(card)used.add(card.product_id);return{slotId,role,card,candidates,state:card?'suggested':role==='freeform'?'optional':'gap',why:card?`${humanizeStorefront(storefrontRecipeKind(card))} matches ${humanizeStorefront(role)}; chosen by stable source, name, and identity order under ${recipe.membership}.`:'No loaded candidate matches this required role and source membership rule.'}});return{recipe,cards,slots,gaps:slots.filter(slot=>slot.state==='gap'),effects:{cart_mutated:false,source_mutated:false,avatar_builder_writes:0,canon_asserted:false,entitlement_created:false,external_writes:0}}}
function storefrontRecipeConstellations(sf){const model=storefrontRecipeModel(sf),selected=model.slots.find(slot=>slot.slotId===sf.recipeSelectedSlot)||model.slots[0],payload={contract:'hapa.guided-starter-build.v1',recipe_id:`hapa.recipe.${model.recipe.id}.v1`,curator:'hapa-storefront-curation',version:'1.0.0',goal:model.recipe.goal,membership:model.recipe.membership,placements:model.slots.filter(slot=>slot.card).map(slot=>({slot_id:slot.slotId,role:slot.role,card_id:slot.card.product_id,why:slot.why})),gaps:model.gaps.map(slot=>slot.role),editable:true,effects:model.effects};return `<section class="sf-page sf-recipes"><header class="sf-page-head"><div><span class="sf-kicker">GUIDED RECIPE CONSTELLATIONS · FIRST BUILD</span><h1>Watch a build explain itself.</h1><p>Choose a goal, follow each illuminated role, inspect every reason, swap valid substitutes, and seed a local Deck or loadout without touching the cart.</p></div><button data-sf-action="home">Return to Atelier</button></header><nav class="recipe-gallery" aria-label="Starter recipe gallery">${STOREFRONT_RECIPES.map(recipe=>`<button data-recipe-select="${recipe.id}" data-state="${recipe.id===model.recipe.id?'selected':'idle'}"><span>${escapeHtml(recipe.name)}</span><strong>${escapeHtml(recipe.goal)}</strong><small>${recipe.roles.length} roles · v1.0.0</small></button>`).join('')}</nav><section class="recipe-brief"><div><span class="sf-kicker">GOAL / STORY BRIEF</span><h2>${escapeHtml(model.recipe.name)}</h2><p>${escapeHtml(model.recipe.story)}</p></div><dl><div><dt>Curator</dt><dd>Hapa Storefront Curation</dd></div><div><dt>Version</dt><dd>1.0.0</dd></div><div><dt>Membership rule</dt><dd>${escapeHtml(model.recipe.membership)}</dd></div><div><dt>Validation</dt><dd>${model.gaps.length?`${model.gaps.length} gaps`:'Complete preview'}</dd></div></dl></section><div class="recipe-work"><section class="recipe-path"><header><div><span class="sf-kicker">ORDERED SLOT PATH</span><h2>${model.slots.length} editable steps</h2></div><span>Price ranking false · stock ranking false</span></header><div>${model.slots.map((slot,index)=>`<button data-recipe-slot="${escapeAttribute(slot.slotId)}" data-state="${slot.slotId===selected?.slotId?'selected':slot.state}" style="--recipe-step:${index}"><b>${index+1}</b>${slot.card?storefrontMedia(slot.card.primary_media,slot.card.name,{staticOnly:true,identity:slot.card}):'<span class="sf-media-placeholder">?</span>'}<span><strong>${escapeHtml(humanizeStorefront(slot.role))}</strong><em>${escapeHtml(slot.card?.name||'Open gap')}</em><small>${escapeHtml(slot.why)}</small></span></button>`).join('')}</div></section><aside class="recipe-inspector" tabindex="-1"><span class="sf-kicker">REASON + SUBSTITUTE INSPECTOR</span><h2>${escapeHtml(selected?.card?.name||humanizeStorefront(selected?.role||'gap'))}</h2><p>${escapeHtml(selected?.why||'Select a role.')}</p><h3>Valid substitutes</h3><div>${(selected?.candidates||[]).filter(card=>card.product_id!==selected?.card?.product_id).slice(0,6).map(card=>`<button data-recipe-substitute="${escapeAttribute(card.product_id)}" data-slot-id="${escapeAttribute(selected.slotId)}"><strong>${escapeHtml(card.name)}</strong><small>${escapeHtml(humanizeStorefront(storefrontRecipeKind(card)))} · explicit diff: ${escapeHtml(selected.card?.name||'gap')} → ${escapeHtml(card.name)}</small></button>`).join('')||'<p>No alternate loaded candidate matches this role.</p>'}</div><section><h3>Preview build</h3><p>${model.slots.filter(slot=>slot.card).length} suggested · ${model.gaps.length} gaps · 0 cart lines</p><button data-recipe-seed ${model.gaps.length?'':'data-intent="primary"'}>Create local ${model.recipe.id==='avatar-loadout'?'loadout':'named Deck'}</button></section></aside></div><nav class="recipe-views" role="tablist" aria-label="Recipe representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.recipeRepresentation===view}" data-recipe-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontRecipeRepresentation(sf.recipeRepresentation,model,payload)}<details class="recipe-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion states</summary><p>Numbered steps and reasons remain immediately available without choreography. Last-known-good local selections remain readable and missing source forms stay explicit gaps.</p></details></section>`}
function storefrontRecipeRepresentation(view,model,payload){if(view==='narrative')return `<article class="recipe-representation"><h2>${escapeHtml(model.recipe.name)} assembles as…</h2><p>${model.slots.map(slot=>`${escapeHtml(humanizeStorefront(slot.role))}: ${escapeHtml(slot.card?.name||'open gap')}`).join('; ')}. Every suggestion remains replaceable.</p></article>`;if(view==='table')return `<div class="recipe-table" role="region" aria-label="Starter recipe table" tabindex="0"><table><thead><tr><th>Step</th><th>Role</th><th>Card</th><th>State</th><th>Why</th></tr></thead><tbody>${model.slots.map((slot,index)=>`<tr><td>${index+1}</td><td>${escapeHtml(humanizeStorefront(slot.role))}</td><th>${escapeHtml(slot.card?.name||'Open gap')}</th><td>${slot.state}</td><td>${escapeHtml(slot.why)}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="recipe-json">${escapeHtml(JSON.stringify(payload,null,2))}</pre>`;if(view==='explain')return `<article class="recipe-representation"><h2>Determinism and authority</h2><p>Suggestions sort by source family, name, then Card identity. Substitutes match the same role. Price, stock, popularity, and array order do not rank the build. Seeding writes a buyer-local composition only; cart, sources, canon, entitlements, and Avatar Builder remain unchanged.</p></article>`;return `<section class="recipe-representation"><span class="sf-kicker">CONSTELLATION PREVIEW</span><h2>${model.slots.filter(slot=>slot.card).length}/${model.slots.length} roles illuminated</h2><div class="recipe-orbit">${model.slots.map((slot,index)=>`<button data-recipe-slot="${escapeAttribute(slot.slotId)}" style="--i:${index}"><b>${index+1}</b><span>${escapeHtml(slot.card?.name||humanizeStorefront(slot.role))}</span></button>`).join('')}</div></section>`}

const EQUIP_HARDPOINTS=Object.freeze({node_ship:{capacity:1,accepts:['node','ship']},protocols:{capacity:2,accepts:['protocol','rule']},skills:{capacity:4,accepts:['skill','capability']},items:{capacity:4,accepts:['item','artifact','relic','tool']},location:{capacity:1,accepts:['location','scene','world']},equipment:{capacity:4,accepts:['equipment','weapon','wardrobe','gear']}});
function storefrontEquipKind(product){const value=[product?.semantic_type,product?.form,product?.product_class,product?.taxonomy?.primary_category,product?.name].filter(Boolean).join(' ').toLowerCase();for(const kind of['protocol','rule','skill','capability','artifact','relic','item','tool','location','scene','world','equipment','weapon','wardrobe','gear','node','ship'])if(new RegExp(`\\b${kind}s?\\b`).test(value))return kind;return'unknown'}
function storefrontEquipModel(sf){const cards=sf.hydrated.equip||[],byId=new Map(cards.map(card=>[card.product_id,card])),counts=new Map();for(const row of sf.equipPlacements)counts.set(row.hardpoint,(counts.get(row.hardpoint)||0)+1);const placements=sf.equipPlacements.map((row,index)=>{const product=byId.get(row.card_id),slot=EQUIP_HARDPOINTS[row.hardpoint],kind=storefrontEquipKind(product),reasons=[];let state='accepted';if(!product){state='unknown';reasons.push('Card is outside the loaded local validation catalog.')}else if(!slot){state='rejected';reasons.push('Hardpoint is not part of the canonical schema.')}else if(!slot.accepts.includes(kind)){state='rejected';reasons.push(`${humanizeStorefront(kind)} Cards are not accepted by ${humanizeStorefront(row.hardpoint)}.`)}else if((counts.get(row.hardpoint)||0)>slot.capacity){state='over_capacity';reasons.push(`${humanizeStorefront(row.hardpoint)} capacity ${slot.capacity} is exceeded.`)}return{...row,placement_id:row.placement_id||`placement:${index+1}`,product,kind,state,reasons}});const states=Object.fromEntries(['accepted','rejected','over_capacity','unknown'].map(state=>[state,placements.filter(row=>row.state===state).length]));return{contract:'hapa.avatar-equip-chamber.v1',avatar:cards.find(card=>card.product_id===sf.equipAvatarId)||null,cards,byId,placements,states,hardpoints:Object.entries(EQUIP_HARDPOINTS).map(([id,spec])=>({id,...spec,used:placements.filter(row=>row.hardpoint===id&&row.state==='accepted').length})),effects:{avatar_builder_writes:0,source_mutated:false,canon_asserted:false,entitlement_created:false,external_writes:0}}}
function storefrontEquipChamber(sf){const model=storefrontEquipModel(sf),avatars=model.cards.filter(card=>storefrontCompareForm(card)==='avatar'),avatar=model.avatar||avatars[0],selected=model.byId.get(sf.equipSelectedCardId),candidates=model.cards.filter(card=>card.product_id!==avatar?.product_id&&storefrontCompareForm(card)!=='avatar').slice(0,30),accepted=model.placements.filter(row=>row.state==='accepted');if(avatar&&!sf.equipAvatarId)sf.equipAvatarId=avatar.product_id;const exportPayload={format:'hapa.avatar-loadout-proposal.v1',avatar_id:avatar?.product_id||null,placements:model.placements.map(({card_id,hardpoint,state,reasons})=>({card_id,hardpoint,state,reasons})),attach_pack_preview:true,effects:model.effects};return `<section class="sf-page sf-equip-chamber"><header class="sf-page-head"><div><span class="sf-kicker">AVATAR EQUIP CHAMBER · BUYER-LOCAL PROPOSAL</span><h1>Make the Card become a character.</h1><p>Anchor an Avatar, explore compatible Cards, and stage a transparent loadout. Validation is local; Avatar Builder, source Cards, canon, ownership, and commerce remain unchanged.</p></div><button data-sf-action="home">Return to Atelier</button></header>
  <section class="equip-schema"><div><span>CANONICAL HARDPOINT SCHEMA</span><strong>hapa.avatar-hardpoints.v1</strong><small>Source-native hardpoints not observed in this commerce projection · canonical scaffold shown · enforcement local only</small></div>${model.hardpoints.map(slot=>`<article data-state="${slot.used>slot.capacity?'over_capacity':'ready'}"><strong>${escapeHtml(humanizeStorefront(slot.id))}</strong><span>${slot.used}/${slot.capacity}</span><small>${slot.accepts.map(humanizeStorefront).join(' · ')}</small></article>`).join('')}</section>
  <div class="equip-layout"><aside class="equip-avatar hapa-panel" data-variant="hot"><span class="sf-kicker">AVATAR ANCHOR</span>${avatar?`${storefrontMedia(avatar.primary_media,avatar.name,{identity:avatar})}<h2>${escapeHtml(avatar.name)}</h2><code>${escapeHtml(avatar.product_id)}</code>`:'<div class="sf-empty"><strong>No Avatar in the loaded candidate set.</strong><p>The Chamber remains empty rather than inventing an identity.</p></div>'}<label>Choose Avatar<select class="hapa-input" data-equip-avatar>${avatars.map(card=>`<option value="${escapeAttribute(card.product_id)}" ${card.product_id===avatar?.product_id?'selected':''}>${escapeHtml(card.name)}</option>`).join('')}</select></label><div><strong>Source/current evidence</strong><p>No equipped source state was observed. Deck membership is shown separately and is never treated as equipped.</p><small>Source mutation false · Avatar Builder writes 0</small></div></aside>
  <main class="equip-work"><section class="equip-silhouette" aria-label="Avatar hardpoint silhouette"><header><div><span class="sf-kicker">HARDPOINT SILHOUETTE</span><h2>${selected?`Place ${escapeHtml(selected.name)}`:'Choose a candidate Card'}</h2></div><button data-equip-recipe>Apply Foundation starter recipe</button></header><div>${model.hardpoints.map(slot=>{const rows=model.placements.filter(row=>row.hardpoint===slot.id);return `<article class="equip-slot" data-state="${rows.some(row=>row.state!=='accepted')?'conflict':rows.length?'occupied':'empty'}"><button data-equip-slot="${slot.id}" ${!selected?'disabled':''}><span>${escapeHtml(humanizeStorefront(slot.id))}</span><strong>${slot.used}/${slot.capacity}</strong><small>Accepts ${slot.accepts.map(humanizeStorefront).join(', ')}</small></button><div>${rows.map(row=>`<article data-state="${row.state}">${row.product?storefrontMedia(row.product.primary_media,row.product.name,{staticOnly:true,identity:row.product}):'<span>?</span>'}<span><strong>${escapeHtml(row.product?.name||row.card_id)}</strong><small>${escapeHtml(humanizeStorefront(row.state))} · ${escapeHtml(humanizeStorefront(row.kind))}</small></span><button data-equip-eject="${escapeAttribute(row.placement_id)}" aria-label="Eject ${escapeAttribute(row.product?.name||row.card_id)}">×</button></article>`).join('')}</div></article>`}).join('')}</div></section>
  <section class="equip-library"><header><div><span class="sf-kicker">DIVERSE CARD LIBRARY</span><h2>Explore candidates</h2></div><input class="hapa-input" data-equip-search placeholder="Filter kind, source, or Card"></header><div>${candidates.map(card=>{const kind=storefrontEquipKind(card),selectedCard=card.product_id===sf.equipSelectedCardId;return `<button data-equip-card="${escapeAttribute(card.product_id)}" data-equip-candidate="${escapeAttribute([card.name,kind,card.taxonomy?.source_family].join(' ').toLowerCase())}" data-state="${selectedCard?'selected':'idle'}">${storefrontMedia(card.primary_media,card.name,{staticOnly:true,identity:card})}<span><strong>${escapeHtml(card.name)}</strong><small>${escapeHtml(humanizeStorefront(kind))} · ${escapeHtml(humanizeStorefront(card.taxonomy?.source_family||'source unknown'))}</small><em>${selectedCard?'Selected · choose a hardpoint':'Inspect + stage'}</em></span></button>`}).join('')||'<p>No non-Avatar candidates are loaded. Unknown stays explicit.</p>'}</div></section></main>
  <aside class="equip-validation" tabindex="-1"><span class="sf-kicker">RESIDENT VALIDATION RAIL</span><h2>${model.placements.length} staged · ${accepted.length} accepted</h2><div class="equip-state-counts">${Object.entries(model.states).map(([state,count])=>`<article data-state="${state}"><strong>${count}</strong><span>${escapeHtml(humanizeStorefront(state))}</span></article>`).join('')}</div>${model.placements.map(row=>`<article data-state="${row.state}"><strong>${escapeHtml(row.product?.name||row.card_id)}</strong><span>${escapeHtml(humanizeStorefront(row.hardpoint))} · ${escapeHtml(humanizeStorefront(row.state))}</span><small>${escapeHtml(row.reasons.join(' · ')||'Kind accepted and capacity available in the local proposal.')}</small></article>`).join('')||'<p>Stage a Card to reveal accepted, rejected, over-capacity, or unknown evidence.</p>'}<section class="equip-diff"><h3>Source/current → proposed</h3><div><span>Source equipped</span><strong>Not observed</strong></div><div><span>Buyer Deck</span><strong>${sf.deck.length} members · separate evidence</strong></div><div><span>Proposed accepted</span><strong>${accepted.length}</strong></div></section><div class="equip-actions"><button data-equip-save>Save local loadout</button><button data-equip-export>Export attach-pack preview</button></div></aside></div>
  <nav class="equip-views" role="tablist" aria-label="Equip proposal representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.equipRepresentation===view}" data-equip-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontEquipRepresentation(sf.equipRepresentation,model,avatar,exportPayload)}${sf.equipExport?`<details class="equip-export" open><summary>Local attach-pack preview</summary><pre>${escapeHtml(JSON.stringify(sf.equipExport,null,2))}</pre></details>`:''}<details class="equip-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, privacy, and schema-drift states</summary><p>Last-known-good buyer proposal remains readable; unresolved Cards and unknown schemas are never silently accepted. Source/current evidence and the buyer proposal remain separate in every state.</p></details></section>`}
function storefrontEquipRepresentation(view,model,avatar,payload){if(view==='narrative')return `<article class="equip-representation"><h2>${escapeHtml(avatar?.name||'Unresolved Avatar')} is proposed with…</h2><p>${model.placements.map(row=>`${escapeHtml(row.product?.name||row.card_id)} at ${escapeHtml(humanizeStorefront(row.hardpoint))} (${escapeHtml(row.state)})`).join('; ')||'no staged Cards yet'}. This is a buyer-local proposal, not an Avatar Builder loadout.</p></article>`;if(view==='table')return `<div class="equip-table" role="region" aria-label="Avatar equip proposal table" tabindex="0"><table><thead><tr><th>Hardpoint</th><th>Card</th><th>Kind</th><th>Validation</th><th>Reason</th></tr></thead><tbody>${model.placements.map(row=>`<tr><td>${escapeHtml(humanizeStorefront(row.hardpoint))}</td><th>${escapeHtml(row.product?.name||row.card_id)}</th><td>${escapeHtml(humanizeStorefront(row.kind))}</td><td>${escapeHtml(row.state)}</td><td>${escapeHtml(row.reasons.join(' · ')||'accepted')}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="equip-json">${escapeHtml(JSON.stringify(payload,null,2))}</pre>`;if(view==='explain')return `<article class="equip-representation"><h2>What the Chamber can—and cannot—claim</h2><dl><div><dt>Compatibility</dt><dd>Inferred source kind must match the canonical slot and capacity.</dd></div><div><dt>Schema drift</dt><dd>Source hardpoints are not observed here, so the canonical scaffold is labeled and local.</dd></div><div><dt>Authority</dt><dd>Buyer-authored proposal only. Avatar Builder writes 0; source mutation false.</dd></div><div><dt>Export</dt><dd>Portable attach-pack preview; no ownership or entitlement created.</dd></div></dl></article>`;return `<section class="equip-representation"><span class="sf-kicker">VISUAL LOADOUT READOUT</span><h2>${model.states.accepted} accepted · ${model.states.rejected} rejected · ${model.states.over_capacity} over capacity · ${model.states.unknown} unknown</h2><p>The silhouette above is the authoritative visual staging surface for this local proposal.</p></section>`}

function storefrontBuildPair(sf){const deck=selectedNamedDeck(sf),current=currentNamedDeckRevision(deck),revisions=deck?.revisions||[],toDeck=(revision,label)=>({id:revision?.revision_id||`${label}:empty`,name:revision?`${deck.name} · Revision ${revision.revision_number}`:`${deck?.name||'Deck'} · Empty baseline`,kind:'buyer_deck',members:['active','sideboard','library'].flatMap(zone=>(revision?.zones?.[zone]||[]).map((entry,index)=>({slot_key:`${entry.role||'freeform'}:${index+1}:${zone}`,role:entry.role||'freeform',card_id:entry.card_identity_id,validation:'accepted',zone}))) }),toLoadout=(data,label)=>({id:data?.proposal_id||`${label}:loadout`,name:label,kind:'buyer_loadout',members:(data?.placements||[]).map((row,index)=>({slot_key:row.hardpoint||`slot:${index+1}`,role:row.hardpoint||'unknown',card_id:row.card_id,validation:row.state||'unknown',equip_only:row.state&&row.state!=='accepted'}))});if(sf.buildCompareMode==='loadout_loadout'){const saved=localJson(STOREFRONT_EQUIP_STORAGE_KEY,{}),currentLoadout=storefrontEquipModel(sf);return{left:toLoadout(saved,'Saved local loadout'),right:toLoadout({proposal_id:'buyer-current-loadout',placements:currentLoadout.placements},'Current Equip proposal')}}if(sf.buildCompareMode==='recipe_build'){const recipe=storefrontRecipeModel(sf);return{left:{id:`hapa.recipe.${recipe.recipe.id}.v1`,name:`${recipe.recipe.name} · Recipe preview`,kind:'recipe_preview',members:recipe.slots.filter(slot=>slot.card).map(slot=>({slot_key:slot.slotId,role:slot.role,card_id:slot.card.product_id,validation:slot.state==='suggested'?'accepted':slot.state,source_only:false}))},right:toDeck(current,'current')}}return{left:toDeck(revisions.at(-2),'prior'),right:toDeck(current,'current')}}
function storefrontBuildComparatorModel(sf){const pair=storefrontBuildPair(sf),products=[...(sf.hydrated.buildCompare||[]),...(sf.hydrated.equip||[]),...(sf.hydrated.deck||[])].filter((item,index,all)=>all.findIndex(row=>row.product_id===item.product_id)===index),productById=new Map(products.map(product=>[product.product_id,product])),owned=new Set((sf.hydrated.owned||[]).map(product=>product.product_id)),index=members=>{const counts=new Map(),map=new Map();for(const member of members){const count=(counts.get(member.role)||0)+1;counts.set(member.role,count);map.set(member.slot_key||`${member.role}:${count}`,member)}return map},left=index(pair.left.members),right=index(pair.right.members),keys=[...new Set([...left.keys(),...right.keys()])].sort(),rows=keys.map(key=>{const before=left.get(key),after=right.get(key);let change='unchanged';if(!before)change='added';else if(!after)change='removed';else if(before.card_id!==after.card_id)change='substituted';else if(before.validation!==after.validation||before.role!==after.role)change='changed';const member=after||before,product=productById.get(member.card_id),offer=product?.offers?.find(row=>!['out_of_stock','unavailable'].includes(row.availability?.status)),state=change==='substituted'?'substituted':owned.has(member.card_id)?'owned':member.equip_only?'equip_only':!product||member.source_only?'source_only':!offer?'unavailable':'offerable',cartEligible=Boolean(after&&state==='offerable'&&offer);return{key,role:after?.role||before?.role,before,after,change,product,offer,state,cartEligible,lineId:cartEligible?`build-line:${after.card_id}:${key}`:'',validationChange:before?.validation===after?.validation?null:{from:before?.validation||null,to:after?.validation||null}}}),ledger=Object.fromEntries(['offerable','owned','source_only','equip_only','unavailable','substituted'].map(state=>[state,rows.filter(row=>row.state===state).length])),changes=Object.fromEntries(['added','removed','changed','substituted','unchanged'].map(change=>[change,rows.filter(row=>row.change===change).length])),cartLines=rows.filter(row=>row.cartEligible).map(row=>({line_id:row.lineId,product_id:row.after.card_id,offer_id:row.offer.offer_id,role:row.role,name:row.product.name,amount_minor:Number(row.offer.price?.amount_minor??row.offer.amount_minor??row.product.price?.min_amount_minor??0),currency:row.offer.price?.currency||row.offer.currency||row.product.price?.currency||'USD',price_truth:row.offer.price?.truth_status||row.product.price?.truth_status||'unknown'})),mix=build=>{const cards=build.members.map(member=>productById.get(member.card_id)).filter(Boolean);return{sources:[...new Set(cards.map(card=>card.taxonomy?.source_family||'unknown'))],canon:[...new Set(cards.map(card=>card.canon_state||card.truth?.canon?.state||'unknown'))],media:cards.reduce((sum,card)=>sum+['image','video','model','audio','document'].reduce((total,key)=>total+Number(card.inventory?.[key]||0),0),0),rights:[...new Set(cards.map(card=>card.rights?.state||card.rights_state||'unknown'))],price_truth:[...new Set(cards.map(card=>card.price?.truth_status||'unknown'))]}};return{contract:'hapa.build-comparator-cart-diff.v1',...pair,rows,ledger,changes,cartLines,mix:{left:mix(pair.left),right:mix(pair.right)},effects:{cart_mutated:false,purchase_created:false,source_mutated:false,canon_asserted:false,entitlement_created:false,external_writes:0}}}
function storefrontBuildComparator(sf){const model=storefrontBuildComparatorModel(sf),filter=sf.buildCompareFilter,visible=model.rows.filter(row=>filter==='all'||row.change===filter||(filter==='changed'&&row.change==='substituted')),selected=model.rows.find(row=>row.key===sf.buildCompareSelectedRow)||visible[0]||model.rows[0],selectedLines=new Set(sf.buildCompareSelectedLines),selectedCart=model.cartLines.filter(line=>selectedLines.has(line.line_id)),total=selectedCart.reduce((sum,line)=>sum+line.amount_minor,0),payload={contract:model.contract,mode:sf.buildCompareMode,left:model.left,right:model.right,rows:model.rows.map(row=>({slot_key:row.key,role:row.role,before:row.before||null,after:row.after||null,change:row.change,validation_change:row.validationChange,ledger_state:row.state})),cart_preview:{mode:'individually_reviewable_exact_lines',selected_lines:selectedCart,bundle_offer:null,bundle_discount:false,total_minor:total},effects:model.effects};return `<section class="sf-page sf-build-comparator"><header class="sf-page-head"><div><span class="sf-kicker">BUILD COMPARATOR + EXACT CART DIFF</span><h1>Transform a build without hiding a consequence.</h1><p>Align Decks, loadouts, and recipes by role; inspect compatibility, coverage, source/canon/media/rights/price truth; then choose exact eligible lines.</p></div><button data-sf-action="home">Return to Atelier</button></header><nav class="build-compare-modes" aria-label="Composition comparison type">${[['deck_deck','Deck ↔ Deck'],['loadout_loadout','Loadout ↔ Loadout'],['recipe_build','Recipe ↔ Build']].map(([id,label])=>`<button data-build-mode="${id}" aria-pressed="${sf.buildCompareMode===id}">${label}</button>`).join('')}</nav><section class="build-sticky-head"><article><span>BEFORE · ${escapeHtml(humanizeStorefront(model.left.kind))}</span><h2>${escapeHtml(model.left.name)}</h2><small>${model.left.members.length} members · ${escapeHtml(model.left.id)}</small></article><div><strong>${model.changes.added+model.changes.removed+model.changes.changed+model.changes.substituted}</strong><span>material changes</span></div><article><span>AFTER · ${escapeHtml(humanizeStorefront(model.right.kind))}</span><h2>${escapeHtml(model.right.name)}</h2><small>${model.right.members.length} members · ${escapeHtml(model.right.id)}</small></article></section><nav class="build-diff-filters" aria-label="Build difference filters">${['all','added','removed','changed','substituted','unchanged'].map(value=>`<button data-build-filter="${value}" aria-pressed="${filter===value}">${humanizeStorefront(value)} <b>${value==='all'?model.rows.length:model.changes[value]}</b></button>`).join('')}</nav><div class="build-compare-layout"><main class="build-role-diff"><header><span class="sf-kicker">ROLE / MEMBER DIFF</span><span>Signed rows remain stable when price or stock refreshes</span></header>${visible.map(row=>`<button data-build-row="${escapeAttribute(row.key)}" data-change="${row.change}" data-state="${row.state}" aria-pressed="${row.key===selected?.key}"><b>${row.change==='added'?'+':row.change==='removed'?'−':row.change==='unchanged'?'=':'Δ'}</b><span><small>${escapeHtml(humanizeStorefront(row.role))} · ${escapeHtml(humanizeStorefront(row.change))}</small><strong>${escapeHtml(row.product?.name||row.after?.card_id||row.before?.card_id||'Unresolved Card')}</strong><em>${escapeHtml(humanizeStorefront(row.state))}</em></span><span><small>Before</small><strong>${escapeHtml(row.before?.card_id||'—')}</strong></span><span><small>After</small><strong>${escapeHtml(row.after?.card_id||'—')}</strong></span></button>`).join('')||'<p>No rows match this signed-diff filter.</p>'}</main><aside class="build-resident-inspector" tabindex="-1"><span class="sf-kicker">RESIDENT CONSEQUENCE INSPECTOR</span>${selected?`<h2>${escapeHtml(selected.product?.name||selected.after?.card_id||selected.before?.card_id)}</h2><code>${escapeHtml(selected.key)}</code><dl><div><dt>Change</dt><dd>${escapeHtml(humanizeStorefront(selected.change))}</dd></div><div><dt>Ledger</dt><dd>${escapeHtml(humanizeStorefront(selected.state))}</dd></div><div><dt>Validation</dt><dd>${escapeHtml(selected.validationChange?`${selected.validationChange.from} → ${selected.validationChange.to}`:selected.after?.validation||selected.before?.validation||'unknown')}</dd></div><div><dt>Compatibility</dt><dd>${selected.after?.equip_only?'Equip-only / not offerable':'Composition validation retained'}</dd></div></dl><h3>Identity evidence</h3><p>Source ${escapeHtml(selected.product?.taxonomy?.source_family||'unresolved')} · canon ${escapeHtml(selected.product?.canon_state||'unknown')} · media ${['image','video','model','audio','document'].reduce((sum,key)=>sum+Number(selected.product?.inventory?.[key]||0),0)} · rights ${escapeHtml(selected.product?.rights?.state||'unknown')} · price truth ${escapeHtml(selected.product?.price?.truth_status||'unknown')}</p><p>${escapeHtml({offerable:selected.cartEligible?'Exact qualified after-build offer may be selected below.':'An exact offer exists, but this before-only member is not proposed as a cart line.',owned:'Already owned; no duplicate cart line proposed.',source_only:'Source identity has no qualified commerce projection.',equip_only:'Local equip placement has no commerce handoff.',unavailable:'No available exact offer.',substituted:'Replacement stays separate until explicitly reviewed.'}[selected.state])}</p>`:'<h2>No aligned role selected.</h2>'}</aside></div><section class="build-matrix"><div><span class="sf-kicker">COVERAGE / COMPATIBILITY</span><h2>${new Set(model.left.members.map(row=>row.role)).size} → ${new Set(model.right.members.map(row=>row.role)).size} covered roles</h2><p>${model.rows.filter(row=>row.validationChange).length} validation changes · incompatibilities never collapse into availability</p></div><div><span class="sf-kicker">SOURCE / CANON / MEDIA</span><p>${escapeHtml(model.mix.left.sources.join(', ')||'none')} → ${escapeHtml(model.mix.right.sources.join(', ')||'none')}</p><p>${model.mix.left.media} → ${model.mix.right.media} media records</p></div><div><span class="sf-kicker">RIGHTS / PRICE TRUTH</span><p>${escapeHtml(model.mix.left.rights.join(', '))} → ${escapeHtml(model.mix.right.rights.join(', '))}</p><p>${escapeHtml(model.mix.left.price_truth.join(', '))} → ${escapeHtml(model.mix.right.price_truth.join(', '))}</p></div></section><section class="build-ledger"><header><span class="sf-kicker">OFFERABILITY / OWNERSHIP LEDGER</span><h2>Every member has exactly one handoff state</h2></header><div>${Object.entries(model.ledger).map(([state,count])=>`<article data-state="${state}"><strong>${count}</strong><span>${escapeHtml(humanizeStorefront(state))}</span><small>${escapeHtml({offerable:'Exact offer exists; after-members can be reviewed',owned:'Already entitled',source_only:'Identity only; no offer',equip_only:'Local placement only',unavailable:'No qualified available offer',substituted:'Changed member under review'}[state])}</small></article>`).join('')}</div></section><section class="build-cart-preview"><header><div><span class="sf-kicker">EXACT CART LINE PREVIEW</span><h2>${selectedCart.length}/${model.cartLines.length} eligible members selected</h2><p>No bundle offer · no invented discount · stable build order · each line independently removable</p></div><strong>${formatStorefrontMoney(total,selectedCart[0]?.currency||'USD')}</strong></header><div>${model.cartLines.map(line=>`<label><input type="checkbox" data-build-cart-line="${escapeAttribute(line.line_id)}" ${selectedLines.has(line.line_id)?'checked':''}><span><strong>${escapeHtml(line.name)}</strong><small>${escapeHtml(humanizeStorefront(line.role))} · ${escapeHtml(line.offer_id)} · ${escapeHtml(line.price_truth)}</small></span><b>${formatStorefrontMoney(line.amount_minor,line.currency)}</b></label>`).join('')||'<p>No exact offerable lines in the after-build.</p>'}</div><button data-build-add-selected ${selectedCart.length?'':'disabled'}>Add ${selectedCart.length} exact line${selectedCart.length===1?'':'s'} to cart for review</button></section><nav class="build-compare-views" role="tablist" aria-label="Build comparator representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.buildCompareRepresentation===view}" data-build-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontBuildCompareRepresentation(sf.buildCompareRepresentation,model,payload)}<details class="build-compare-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion states</summary><p>Last-known-good compositions remain aligned; unresolved source identities stay source-only; price and stock refreshes update labels without changing row order; signed rows replace choreography when motion is reduced.</p></details></section>`}
function storefrontBuildCompareRepresentation(view,model,payload){if(view==='narrative')return `<article class="build-compare-representation"><h2>${escapeHtml(model.left.name)} becomes ${escapeHtml(model.right.name)}</h2><p>${model.changes.added} added, ${model.changes.removed} removed, ${model.changes.changed} changed, and ${model.changes.substituted} substituted roles. ${model.cartLines.length} exact offerable after-members can be independently reviewed.</p></article>`;if(view==='table')return `<div class="build-compare-table" role="region" aria-label="Complete build difference table" tabindex="0"><table><thead><tr><th>Sign</th><th>Role</th><th>Before</th><th>After</th><th>Validation</th><th>Ledger</th></tr></thead><tbody>${model.rows.map(row=>`<tr><td>${row.change==='added'?'+':row.change==='removed'?'−':row.change==='unchanged'?'=':'Δ'}</td><td>${escapeHtml(humanizeStorefront(row.role))}</td><td>${escapeHtml(row.before?.card_id||'—')}</td><td>${escapeHtml(row.after?.card_id||'—')}</td><td>${escapeHtml(row.validationChange?`${row.validationChange.from} → ${row.validationChange.to}`:row.after?.validation||row.before?.validation||'unknown')}</td><td>${escapeHtml(humanizeStorefront(row.state))}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="build-compare-json">${escapeHtml(JSON.stringify(payload,null,2))}</pre>`;if(view==='explain')return `<article class="build-compare-representation"><h2>Why the cart preview cannot become a bundle claim</h2><p>Role alignment comes from explicit slot keys or stable role occurrence. Member states are mutually exclusive. Only right-side offerable members expose exact offer IDs. Owned, source-only, equip-only, unavailable, and substituted members never become cart lines. No aggregate price changes ordering or creates a discount.</p></article>`;return `<section class="build-compare-representation"><span class="sf-kicker">SIGNED TRANSFORMATION</span><h2>${model.rows.map(row=>row.change==='added'?'+':row.change==='removed'?'−':row.change==='unchanged'?'=':'Δ').join(' ' )||'No diff rows'}</h2><p>Changed roles beam once in the work surface above; the complete semantic result is immediately available.</p></section>`}

function storefrontCompare(sf) {
  const products = sf.compareProducts || [];
  if(products.length<2)return `<section class="sf-page"><header class="sf-page-head"><div><span class="sf-kicker">SCHEMA-AWARE DECISION STUDIO</span><h1>Compare Hapa Cards</h1><p>Shared decisions and adaptive source-native chapters remain honest across forms.</p></div><button data-sf-action="home">Continue shopping</button></header><div class="sf-empty"><strong>Choose at least two Cards.</strong><p>Your compare tray holds up to four products.</p><button data-sf-action="home">Browse Cards</button></div></section>`;
  if(!sf.compareSelectedId||!products.some(product=>product.product_id===sf.compareSelectedId))sf.compareSelectedId=products[0].product_id;
  const rows=storefrontSchemaCompareRows(products),visibleRows=sf.compareDifferencesOnly?rows.filter(row=>row.different):rows,differences=rows.filter(row=>row.different).length;
  return `<section class="sf-page sf-decision-studio"><header class="sf-page-head"><div><span class="sf-kicker">SCHEMA-AWARE DECISION STUDIO</span><h1>Compare without flattening identity.</h1><p>Shared commerce truth aligns first; Avatar, Item, Scene, Tarot, Hell Week, Set, and edition chapters adapt beneath it.</p></div><button data-sf-action="home">Continue shopping</button></header><div class="sf-compare-summary"><strong>${differences}</strong><span>material differences across ${rows.length} decision rows</span><button data-compare-differences aria-pressed="${sf.compareDifferencesOnly}">${sf.compareDifferencesOnly?'Show every row':'Show differences only'}</button><small>Missing ≠ not applicable · recommendation ≠ lineage</small></div><div class="sf-compare-table" role="region" aria-label="Schema-aware Hapa Card comparison" tabindex="0"><table><thead><tr><th>Decision field</th>${products.map(product=>`<th data-selected="${product.product_id===sf.compareSelectedId}">${storefrontMedia(product.primary_media,product.name,{identity:product})}<span>${escapeHtml(humanizeStorefront(storefrontCompareForm(product)))}</span><strong>${escapeHtml(product.name)}</strong><button data-compare-select="${escapeAttribute(product.product_id)}" aria-pressed="${product.product_id===sf.compareSelectedId}">${product.product_id===sf.compareSelectedId?'Resident column':'Keep resident'}</button><button data-sf-compare="${escapeAttribute(product.product_id)}" data-action="remove">Remove</button></th>`).join('')}</tr></thead><tbody>${visibleRows.map(row=>storefrontSchemaCompareRow(row,products,sf.compareSelectedId)).join('')}<tr><th>Choose selected offer</th>${products.map(product=>{const offer=storefrontSelectedOffer(product);return `<td data-selected="${product.product_id===sf.compareSelectedId}"><button data-sf-add="${escapeAttribute(product.product_id)}" data-offer-id="${escapeAttribute(offer?.offer_id||'')}" ${!product.inventory.available?'disabled':''}>Add ${escapeHtml(humanizeStorefront(offer?.offer_type||'offer'))}</button></td>`}).join('')}</tr></tbody></table></div><details class="sf-compare-evidence"><summary>Visual · Narrative · Table · JSON · Explain</summary><p><strong>Narrative:</strong> ${products.map(product=>`${escapeHtml(product.name)} is ${escapeHtml(humanizeStorefront(storefrontCompareForm(product)))}`).join('; ')}. ${differences} rows differ; cells retain observed, missing, and not-applicable state.</p><pre>${escapeHtml(JSON.stringify({contract:'hapa.schema-aware-compare.v1',columns:products.map(product=>({product_id:product.product_id,form:storefrontCompareForm(product)})),rows:rows.map(row=>({field:row.label,scope:row.scope,different:row.different,states:row.cells.map(cell=>cell.state)})),resident_selection:sf.compareSelectedId,differences_only:sf.compareDifferencesOnly,source_mutated:false,external_writes:0},null,2))}</pre><p><strong>Explain:</strong> Adaptive rows appear only for forms that own them. An absent owned field is missing; a field owned by another form is not applicable.</p></details><div class="sf-party-compare">${products.map(product=>storefrontPartyProvenancePlate(storefrontSelectedOffer(product)?.party_truth,{surface:`compare · ${product.name}`,priceTruth:product.price.truth_status})).join('')}</div></section>`;
}

function storefrontCompareForm(product){const value=[product.semantic_type,product.product_class,product.taxonomy?.primary_category,product.taxonomy?.source_family,product.name].join(' ').toLowerCase();return /hell[ _-]?week/.test(value)?'hell_week':/avatar|character|phamili/.test(value)?'avatar':/tarot|arcana/.test(value)?'tarot':/scene|world|episode/.test(value)?'scene':/\bdeck\b|\bset\b|collection/.test(value)?'set_deck':/item|relic|artifact|weapon/.test(value)?'item':'unknown'}
function storefrontSchemaCompareRows(products){const shared=[['Source','shared',p=>p.taxonomy?.source_family],['Schema kind','shared',p=>p.schema_kind||p.native_schema],['Semantic type','shared',p=>p.semantic_type||p.product_class||p.taxonomy?.primary_category],['Canon / formation','shared',p=>p.canon_state||p.truth?.canon?.state||p.formation_grade],['Lore','shared',p=>p.lore||p.description],['Mechanics','shared',p=>p.mechanics],['History','shared',p=>p.history],['Typed lineage','shared',p=>p.relationships],['Media library','shared',p=>`${p.inventory.image} image · ${p.inventory.video} video · ${p.inventory.model} model`],['Compatibility','shared',p=>p.compatibility],['Parties','shared',p=>storefrontOfferParty(p,'seller')],['Offer','shared',p=>storefrontSelectedOffer(p)?.offer_id],['Rights','shared',p=>p.rights],['Truth','shared',p=>p.price?.truth_status]];const adaptive={avatar:[['Skills',p=>p.skills||p.attributes?.skills],['Equip hardpoints',p=>p.hardpoints],['Appearances',p=>p.appearances]],item:[['Item properties',p=>p.properties],['Equip compatibility',p=>p.compatibility],['Crafting',p=>p.crafting]],scene:[['Cast',p=>p.cast],['Sequence',p=>p.sequence],['World links',p=>p.world_links]],tarot:[['Arcana',p=>p.arcana],['Orientation',p=>p.orientation],['Correspondences',p=>p.correspondences]],hell_week:[['Challenge',p=>p.challenge],['Run history',p=>p.run_history],['Wiki media',p=>p.wiki_media]],set_deck:[['Membership',p=>p.membership||p.collections],['Roles',p=>p.roles],['Revision',p=>p.revision]],unknown:[['Source fields',p=>p.source_native_fields]]};const definitions=[...shared,...[...new Map(products.flatMap(product=>(adaptive[storefrontCompareForm(product)]||[]).map(([label,getter])=>[label,[label,'adaptive',getter]]))).values()]];return definitions.map(([label,scope,getter])=>{const owners=products.map(storefrontCompareForm),applicable=new Set(Object.entries(adaptive).filter(([,defs])=>defs.some(def=>def[0]===label)).map(([form])=>form));const cells=products.map((product,index)=>{const owns=scope==='shared'||applicable.has(owners[index]);if(!owns)return{state:'not_applicable',value:'Not applicable to this form'};const raw=getter(product);const absent=raw==null||raw===''||(Array.isArray(raw)&&!raw.length)||(typeof raw==='object'&&!Array.isArray(raw)&&!Object.keys(raw).length);return{state:absent?'missing':'observed',value:absent?'Missing from source projection':storefrontCompareDisplayValue(raw)}});return{label,scope,cells,different:new Set(cells.map(cell=>`${cell.state}:${cell.value}`)).size>1}})}
function storefrontCompareDisplayValue(value){if(typeof value==='string'||typeof value==='number'||typeof value==='boolean')return humanizeStorefront(String(value));if(Array.isArray(value)){const labels=value.slice(0,4).map(item=>typeof item==='string'?humanizeStorefront(item):item?.display_name||item?.name||item?.title||item?.id||item?.right_type||item?.type||'Structured record');return `${labels.join(' · ')}${value.length>4?` · +${value.length-4} more`:''}`;}if(value&&typeof value==='object'){if(value.display_name||value.name||value.title)return value.display_name||value.name||value.title;const scalars=Object.entries(value).filter(([,item])=>['string','number','boolean'].includes(typeof item)).slice(0,4);return scalars.length?scalars.map(([key,item])=>`${humanizeStorefront(key)}: ${humanizeStorefront(String(item))}`).join(' · '):`${Object.keys(value).length} structured fields`;}return String(value)}
function storefrontSchemaCompareRow(row,products,selectedId){return `<tr data-difference="${row.different}" data-scope="${row.scope}"><th>${row.different?'<b aria-label="Different">Δ</b>':''}${escapeHtml(row.label)}<small>${escapeHtml(row.scope)}</small></th>${row.cells.map((cell,index)=>`<td data-state="${cell.state}" data-selected="${products[index].product_id===selectedId}"><span>${escapeHtml(humanizeStorefront(cell.state))}</span>${escapeHtml(cell.value)}</td>`).join('')}</tr>`}
function storefrontSelectedOffer(product){return product?.offers?.find(offer=>offer.availability?.status!=='out_of_stock')||product?.offers?.[0]||null;}
function storefrontOfferParty(product,role){const offer=storefrontSelectedOffer(product);const entity=offer?.party_entities?.[role];const record=entity?.entity_id||offer?.parties?.[role]||'Unassigned';const name=entity?.display_name;return name&&name!==record?`${name} · ${record}`:record;}

function storefrontWishlist(sf) {
  const ids = new Set(sf.session?.session?.wishlist || []);
  const products = [...(sf.hydrated.wishlist || []), ...(sf.catalog?.products || []), ...(sf.recommendations || [])].filter((product,index,all)=>ids.has(product.product_id)&&all.findIndex(item=>item.product_id===product.product_id)===index);
  return `<section class="sf-page"><header class="sf-page-head"><div><span class="sf-kicker">PRIVATE · LOCAL</span><h1>Saved Hapa Cards</h1><p>Your wishlist stays in this local buyer session and can be cleared at any time.</p></div><button data-sf-action="home">Continue shopping</button></header><div class="sf-product-grid">${products.map(product=>storefrontProductCard(product)).join('')||'<div class="sf-empty"><strong>No saved Cards yet.</strong><p>Use Save on any Card to hold its place.</p><button data-sf-action="home">Discover Cards</button></div>'}</div></section>`;
}

function storefrontCart(sf) {
  const quote = sf.session?.quote || { lines: [], totals: {}, issues: [] };
  return `<section class="sf-page sf-cart-page"><header class="sf-page-head"><div><span class="sf-kicker">YOUR WORKING DECK</span><h1>Cart</h1><p>Every line is revalidated against current offer, price, license, media inventory, and selected-party truth.</p></div><button data-sf-action="home">Continue shopping</button></header>${quote.lines.length?`<div class="sf-cart-layout"><div class="sf-cart-lines">${quote.lines.map(line=>`<article data-state="${line.issues.length?'error':'active'}">${storefrontMedia(line.primary_media,line.name,{identity:line})}<div><strong>${escapeHtml(line.name)}</strong><small>${escapeHtml(humanizeStorefront(line.offer_type))} · ${line.license_terms.seat_count} seat${line.license_terms.seat_count===1?'':'s'}</small>${line.issues.map(issue=>`<p role="alert">${escapeHtml(issue.message)}</p>`).join('')}${storefrontPartyProvenancePlate(line.party_truth,{surface:'cart snapshot',priceTruth:line.price_truth})}</div><label>Qty<input type="number" min="1" max="${line.available_units}" value="${line.quantity}" data-sf-quantity="${escapeAttribute(line.key)}"></label><b>${formatStorefrontMoney(line.current_unit_price_minor*line.quantity,line.currency)}</b><button data-sf-remove-line="${escapeAttribute(line.key)}" aria-label="Remove ${escapeAttribute(line.name)}">Remove</button></article>`).join('')}</div>${storefrontTotals(quote,true)}</div>`:`<div class="sf-empty"><strong>Your cart is waiting.</strong><p>Add an available Hapa Card and it will appear here with its exact license and price truth.</p><button data-sf-action="home">Browse available Cards</button></div>`}</section>`;
}

function storefrontTotals(quote, checkoutButton=false) {
  return `<aside class="sf-totals hapa-panel" data-variant="hot"><span class="sf-kicker">ORDER SUMMARY</span><dl><div><dt>Subtotal</dt><dd>${formatStorefrontMoney(quote.totals?.subtotal_minor,quote.totals?.currency)}</dd></div><div><dt>Fixture tax</dt><dd>${formatStorefrontMoney(quote.totals?.tax_minor,quote.totals?.currency)}</dd></div><div class="total"><dt>Total</dt><dd>${formatStorefrontMoney(quote.totals?.total_minor,quote.totals?.currency)}</dd></div></dl><p>Deterministic test checkout<br>External financial writes: <strong>0</strong></p>${quote.issues?.length?`<div class="sf-quote-errors" role="alert">Resolve ${quote.issues.length} cart issue${quote.issues.length===1?'':'s'} before checkout.</div>`:''}${checkoutButton?`<button data-sf-action="checkout" data-intent="primary" ${!quote.ok?'disabled':''}>Secure test checkout</button>`:''}</aside>`;
}

function storefrontCheckout(sf) {
  const checkout = sf.session?.session?.checkout || {};
  const quote = sf.session?.quote || { lines: [], totals: {}, issues: [] };
  if (checkout.step === 'review') return `<section class="sf-page sf-checkout"><header class="sf-page-head"><div><span class="sf-kicker">STEP 2 OF 2 · REVIEW</span><h1>Confirm your Card licenses</h1><p>One last truth check before the deterministic test order is created.</p></div><button data-sf-action="cart">Back to cart</button></header><div class="sf-checkout-layout"><div class="sf-review"><section><h2>Purchaser</h2><p>${escapeHtml(checkout.buyer.display_name)} · ${escapeHtml(checkout.buyer.email)} · ${escapeHtml(checkout.buyer.region)}</p><button data-sf-action="edit-checkout">Edit</button></section><section><h2>Digital fulfillment</h2>${quote.lines.map(line=>`<article><strong>${escapeHtml(line.name)}</strong><span>${escapeHtml(humanizeStorefront(line.offer_type))} · ${line.license_terms.seat_count} seats</span><b>${formatStorefrontMoney(line.current_unit_price_minor*line.quantity,line.currency)}</b>${storefrontPartyProvenancePlate(line.party_truth,{surface:'checkout review',priceTruth:line.price_truth})}</article>`).join('')}</section><section class="sf-test-payment"><span>TEST PAYMENT PROVIDER</span><strong>No card number required. No external charge will occur.</strong><label>Scenario<select id="sfPaymentScenario" class="hapa-select"><option value="success">Approve test order</option><option value="declined">Simulate decline</option><option value="timeout">Simulate timeout</option></select></label></section></div>${storefrontTotals(quote)}<button class="sf-place-order" data-sf-action="place-order" data-intent="primary">Place test order · ${formatStorefrontMoney(quote.totals?.total_minor,quote.totals?.currency)}</button></div></section>`;
  const buyer = checkout.buyer || {};
  return `<section class="sf-page sf-checkout"><header class="sf-page-head"><div><span class="sf-kicker">STEP 1 OF 2 · PURCHASER</span><h1>Where should the receipt live?</h1><p>Only the minimum local information needed for this test order.</p></div><button data-sf-action="cart">Back to cart</button></header><div class="sf-checkout-layout"><form class="sf-checkout-form hapa-panel" data-variant="notch" data-sf-form="checkout" novalidate><label>Purchaser name<input class="hapa-input" name="display_name" autocomplete="name" value="${escapeAttribute(buyer.display_name||'')}"><span>${checkout.errors?.find(e=>e.field==='display_name')?.message||''}</span></label><label>Receipt email<input class="hapa-input" type="email" name="email" autocomplete="email" value="${escapeAttribute(buyer.email||'')}"><span>${checkout.errors?.find(e=>e.field==='email')?.message||'Stored only in the local order record.'}</span></label><label>Organization <small>optional</small><input class="hapa-input" name="organization" autocomplete="organization" value="${escapeAttribute(buyer.organization||'')}"></label><label>Billing region<select class="hapa-select" name="region"><option value="US-CA">United States · California fixture</option><option value="OTHER">Other · zero-tax fixture</option></select></label><label class="sf-consent"><input type="checkbox" name="accepted_test_terms" ${buyer.accepted_test_terms?'checked':''}><span>I understand prices and tax are fixture references and this checkout makes zero external financial writes.</span></label><button data-intent="primary">Review order</button></form>${storefrontTotals(quote)}</div></section>`;
}

function storefrontOwnedVault(sf){const vault=sf.ownedVault;if(!vault)return'<section class="sf-empty"><strong>Owned Capability Vault is loading.</strong></section>';const filter=sf.ownedFilter,items=(vault.items||[]).filter(item=>filter==='all'||item.states?.[filter]),selected=(vault.items||[]).find(item=>item.product_id===sf.ownedSelectedId)||items[0]||vault.items?.[0],taxonomy=vault.state_taxonomy||{},manifest=selected?.entitlement?.media_manifest||[],manifestPage=manifest.slice(sf.ownedManifestOffset,sf.ownedManifestOffset+60),payload={contract:vault.contract_id,truth_class:vault.truth_class,selected:selected?{product_id:selected.product_id,states:selected.states,entitlement:selected.entitlement,edition:selected.edition,source_identity:selected.source_identity,receipt:selected.receipt,safe_actions:selected.safe_actions}:null,counts:vault.counts,effects:vault.effects};return `<section class="sf-page sf-owned-vault"><header class="sf-page-head"><div><span class="sf-kicker">OWNED CAPABILITY VAULT · ENTITLEMENT PAYOFF</span><h1>Your Cards can become capabilities.</h1><p>Receipts and active licenses unfold into complete media, edition truth, source identity, and buyer-local Deck, Equip, Scene, or Tarot staging—without changing upstream rights or sources.</p></div><button data-sf-action="orders">Receipt history</button></header><section class="owned-context"><div><strong>${vault.items.length}</strong><span>owned entitlement${vault.items.length===1?'':'s'}</span></div><div><strong>${vault.items.reduce((sum,item)=>sum+(item.entitlement?.media_manifest?.length||0),0)}</strong><span>entitled media records</span></div><div><strong>${vault.counts?.outdated_edition||0}</strong><span>edition updates</span></div><div><strong>0</strong><span>upstream writes</span></div><p>Ownership follows immutable local test-order entitlements. Equipped proposal is buyer-local; source-equipped evidence appears only when explicitly observed.</p></section><nav class="owned-status-rail" aria-label="Owned Card state filters">${['all','owned','equipped_proposal','source_equipped_evidence','outdated_edition','unavailable','source_only'].map(state=>`<button data-owned-filter="${state}" aria-pressed="${filter===state}"><strong>${state==='all'?vault.items.length:vault.counts?.[state]||0}</strong><span>${humanizeStorefront(state)}</span></button>`).join('')}</nav>${vault.items.length?`<div class="owned-layout"><main class="owned-grid" aria-label="Owned Card library">${items.map(item=>`<button data-owned-card="${escapeAttribute(item.product_id)}" data-state="${item.product_id===selected?.product_id?'selected':item.primary_state}">${item.product?storefrontMedia(item.product.primary_media,item.name,{staticOnly:true,identity:item.product}):'<span class="sf-media-placeholder">◇</span>'}<span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.entitlement.sku)} · ${item.entitlement.media_manifest.length} media</small><em>${Object.entries(item.states).filter(([,value])=>value).map(([state])=>humanizeStorefront(state)).join(' · ')}</em></span><b aria-label="Verified owned">✓</b></button>`).join('')||'<div class="sf-empty"><strong>No Cards match this state.</strong><button data-owned-filter="all">Show every owned Card</button></div>'}</main><aside class="owned-dossier" tabindex="-1"><span class="sf-kicker">RESIDENT OWNED CARD DOSSIER</span>${selected?`${selected.product?storefrontMedia(selected.product.primary_media,selected.name,{identity:selected.product}):'<span class="sf-media-placeholder">◇</span>'}<h2>${escapeHtml(selected.name)}</h2><code>${escapeHtml(selected.product_id)}</code><div class="owned-badges">${Object.entries(selected.states).filter(([,value])=>value).map(([state])=>`<span data-state="${state}">${humanizeStorefront(state)}</span>`).join('')}</div><dl><div><dt>License</dt><dd>${selected.entitlement.license_terms.seat_count||0} seat · ${escapeHtml(selected.entitlement.status)}</dd></div><div><dt>Edition</dt><dd>${escapeHtml(selected.edition.state)} · ${escapeHtml(selected.edition.snapshot_sku)}</dd></div><div><dt>Source</dt><dd>${escapeHtml(selected.source_identity.source_family)} · ${escapeHtml(selected.source_identity.truth_class)}</dd></div><div><dt>Receipt</dt><dd>${escapeHtml(selected.receipt.order_number||selected.receipt.order_id)}</dd></div></dl><div class="owned-stage-actions"><button data-owned-stage="deck">Stage in Deck</button><button data-owned-stage="equip">Stage in Equip</button><button data-owned-stage="scene">Stage in Scene Cast</button><button data-owned-stage="tarot">Stage in Tarot Reading</button><button data-owned-edition>Compare edition</button><button data-sf-product="${escapeAttribute(selected.product_id)}">Continue exploring</button></div>`:'<h2>No owned Card selected.</h2>'}</aside></div>${selected?`<section class="owned-payoff"><article class="owned-manifest"><header><div><span class="sf-kicker">COMPLETE MEDIA / LICENSE MANIFEST</span><h2>${manifest.length} entitled assets</h2></div><span>${selected.entitlement.manifest_complete===true?'Complete against current licenseable inventory':selected.entitlement.manifest_complete===false?'Manifest drift detected':'Current product unresolved'}</span></header><div>${manifestPage.map((media,index)=>`<button data-sf-original="${escapeAttribute(media.media_id)}"><b>${index+1}</b><span><strong>${escapeHtml(humanizeStorefront(media.attributes?.requirement_id||media.media_type))}</strong><small>${escapeHtml(media.mime_type||'type unknown')} · entitlement-gated original</small></span></button>`).join('')}</div><nav class="owned-manifest-pages" aria-label="Entitled manifest pages"><button data-owned-manifest-page="-1" ${sf.ownedManifestOffset===0?'disabled':''}>← Previous assets</button><span>${sf.ownedManifestOffset+1}–${Math.min(manifest.length,sf.ownedManifestOffset+manifestPage.length)} of ${manifest.length}</span><button data-owned-manifest-page="1" ${sf.ownedManifestOffset+manifestPage.length>=manifest.length?'disabled':''}>Next assets →</button></nav><footer><span>Terms ${escapeHtml(selected.entitlement.license_terms.terms_ref||'snapshot retained')}</span><span>${selected.entitlement.license_terms.commercial_use?'Commercial use recorded':'Personal/non-commercial terms recorded'}</span></footer></article><article class="owned-proof"><span class="sf-kicker">RECEIPT / PROVENANCE / CONTINUE</span><h2>${escapeHtml(selected.receipt.order_number||'Receipt identity unresolved')}</h2><p>Entitlement ${escapeHtml(selected.entitlement.id)} · created ${escapeHtml(selected.entitlement.created_at||'timestamp unavailable')}</p><p>Source contract ${escapeHtml(selected.source_identity.source_contract||'not projected')} · source truth ${escapeHtml(selected.source_identity.truth_class)}</p><p>Rights and license are immutable snapshots. Local staging grants no new rights and writes nothing upstream.</p>${sf.ownedEditionCompare?`<div class="owned-edition-diff"><div><span>Owned snapshot</span><strong>${escapeHtml(selected.edition.snapshot_sku)}</strong></div><b>${selected.edition.state==='update_available'?'→ update available':'= current'}</b><div><span>Current qualified edition</span><strong>${escapeHtml(selected.edition.current_sku||'unresolved')}</strong></div></div>`:''}<details><summary>Party and receipt truth</summary>${selected.product?.offers?.[0]?.party_truth?storefrontPartyProvenancePlate(selected.product.offers[0].party_truth,{surface:'owned capability vault',priceTruth:selected.product.price?.truth_status}):'<p>Selected-offer party projection is unavailable; immutable entitlement and receipt IDs remain.</p>'}<pre>${escapeHtml(JSON.stringify({receipt:selected.receipt,source_identity:selected.source_identity,edition:selected.edition,effects:vault.effects},null,2))}</pre></details></article></section>`:''}<section class="owned-discoverable"><header><span class="sf-kicker">CONTINUE THE JOURNEY · DISCOVERABLE ≠ OWNED</span><h2>${vault.discoverable?.length||0} related Cards</h2></header><div>${(vault.discoverable||[]).map(item=>`<button data-sf-product="${escapeAttribute(item.product_id)}"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.source_identity?.source_family||'unknown source')} · discoverable · read only</small></button>`).join('')||'<p>No related discovery projection is available.</p>'}</div></section>`:`<div class="sf-empty"><strong>No owned Cards yet.</strong><p>Completed local test orders create immutable entitlement snapshots here. Discoverable Cards and wishlists never masquerade as ownership.</p><button data-sf-action="home">Discover Cards</button><button data-sf-action="orders">Inspect receipts</button></div>`}<nav class="owned-views" role="tablist" aria-label="Owned Vault representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${sf.ownedRepresentation===view}" data-owned-view="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontOwnedRepresentation(sf.ownedRepresentation,vault,payload)}<details class="owned-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion states</summary><p>Immutable entitlement snapshots and licenses remain readable. Missing current products become source-only; edition and offer drift remain labeled; private buyer fields never enter this projection.</p></details></section>`}
function storefrontOwnedRepresentation(view,vault,payload){if(view==='narrative')return `<article class="owned-representation"><h2>The capability payoff</h2><p>${vault.items.length} owned Cards retain ${vault.items.reduce((sum,item)=>sum+item.entitlement.media_manifest.length,0)} entitled assets. ${vault.counts.equipped_proposal} are staged locally, ${vault.counts.source_equipped_evidence} have explicit source-equipped evidence, and ${vault.counts.outdated_edition} expose edition updates.</p></article>`;if(view==='table')return `<div class="owned-table" role="region" aria-label="Owned Card entitlement table" tabindex="0"><table><thead><tr><th>Card</th><th>SKU</th><th>States</th><th>Manifest</th><th>Edition</th><th>Receipt</th></tr></thead><tbody>${vault.items.map(item=>`<tr><th>${escapeHtml(item.name)}</th><td>${escapeHtml(item.entitlement.sku)}</td><td>${Object.entries(item.states).filter(([,value])=>value).map(([state])=>escapeHtml(humanizeStorefront(state))).join(' · ')}</td><td>${item.entitlement.media_manifest.length} · ${item.entitlement.manifest_complete?'complete':'unresolved'}</td><td>${escapeHtml(item.edition.state)}</td><td>${escapeHtml(item.receipt.order_number||item.receipt.order_id)}</td></tr>`).join('')}</tbody></table></div>`;if(view==='json')return `<pre class="owned-json">${escapeHtml(JSON.stringify(payload,null,2))}</pre>`;if(view==='explain')return `<article class="owned-representation"><h2>Why these states never collapse</h2><p>Ownership comes only from an entitlement snapshot. Discoverability is recommendation evidence. Equipped proposal is local buyer intent. Source-equipped requires explicit upstream observation. Outdated compares snapshot and current SKU. Availability describes current offers, never continued license use.</p></article>`;return `<section class="owned-representation"><span class="sf-kicker">OWNERSHIP CONSTELLATION</span><h2>${vault.items.length} verified nodes · ${vault.discoverable.length} discoverable paths</h2><p>Restrained verified rings identify ownership; staging beams once to a local composition and never implies an upstream equip.</p></section>`}

function storefrontOrders(sf) {
  const orders = sf.orders || [];
  return `<section class="sf-page"><header class="sf-page-head"><div><span class="sf-kicker">LOCAL RECEIPT VAULT</span><h1>Your Hapa Card orders</h1><p>Test-mode orders, exact licenses, fulfillment truth, and entitlements.</p></div><button data-sf-action="home">Continue shopping</button></header><div class="sf-order-list">${orders.map(order=>`<button data-sf-order="${escapeAttribute(order.id)}"><span><strong>${escapeHtml(order.order_number)}</strong><small>${escapeHtml(order.created_at)} · ${order.lines.length} line${order.lines.length===1?'':'s'}</small></span><b>${formatStorefrontMoney(order.totals.total_minor,order.totals.currency)}</b><em>${escapeHtml(order.status)}</em></button>`).join('')||'<div class="sf-empty"><strong>No orders yet.</strong><p>Your completed test purchases will appear here.</p><button data-sf-action="home">Discover Cards</button></div>'}</div></section>`;
}

function storefrontOrder(payload) {
  const order = payload.order || payload;
  const entitlements = payload.entitlements || [];
  return `<section class="sf-page sf-success"><div class="sf-success-sigil" aria-hidden="true">✓</div><span class="sf-kicker">ORDER COMPLETE · TEST MODE</span><h1>Your Cards joined the constellation.</h1><p>No external charge occurred. Your local receipt and media entitlements are ready.</p><div class="sf-success-actions"><button data-sf-action="orders">View all orders</button><button data-sf-action="home" data-intent="primary">Return to Storefront</button></div><div class="sf-receipt hapa-panel" data-variant="hot"><header><div><span>Order</span><strong>${escapeHtml(order.order_number)}</strong></div><div><span>Total</span><strong>${formatStorefrontMoney(order.totals.total_minor,order.totals.currency)}</strong></div><div><span>Payment</span><strong>Deterministic test · 0 external writes</strong></div></header>${order.lines.map(line=>`<article><div><strong>${escapeHtml(line.name)}</strong><small>${escapeHtml(humanizeStorefront(line.offer_type))} · ${line.license_terms.seat_count} seats</small>${storefrontPartyProvenancePlate(line.party_truth,{surface:'immutable receipt',priceTruth:line.price_truth})}</div><b>${formatStorefrontMoney(line.current_unit_price_minor*line.quantity,line.currency)}</b></article>`).join('')}<footer><span>Fixture-reference price/tax · source-backed Card/media</span><span>Every commercial role, rights owner, eligibility decision, and source author is retained per selected offer.</span></footer></div><section class="sf-entitlements"><h2>Entitlement library</h2>${entitlements.map(item=>`<article><span class="sf-kicker">ACTIVE LICENSE</span><strong>${escapeHtml(item.sku)}</strong><p>${item.license_terms.seat_count} seat${item.license_terms.seat_count===1?'':'s'} · ${item.media_manifest.length} media item${item.media_manifest.length===1?'':'s'} in complete manifest</p>${storefrontPartyProvenancePlate(item.party_truth,{surface:'entitlement snapshot'})}<div>${item.media_manifest.slice(0,6).map(media=>`<button data-sf-original="${escapeAttribute(media.media_id)}">Open ${escapeHtml(humanizeStorefront(media.media_type))}</button>`).join('')}</div></article>`).join('')}</section></section>`;
}

function storefrontMiniCart(sf, count) {
  const quote=sf.session?.quote||{};
  return `<aside class="sf-mini-cart" aria-label="Cart summary"><span><b>${count}</b> Card${count===1?'':'s'} held for this session</span><strong>${formatStorefrontMoney(quote.totals?.total_minor,quote.totals?.currency)}</strong><button data-sf-action="cart">Review cart →</button></aside>`;
}

function storefrontMerchandisingOutcomeCockpit(sf){const data=sf.merchandisingOutcomes;if(!data)return'<section class="sf-empty"><strong>Local learning cockpit is channeling.</strong></section>';const selected=data.events.find(row=>row.id===sf.outcomeSelectedId)||data.events[0]||null,filter=sf.outcomeFilter;return `<section class="sf-page sf-outcome-cockpit"><header class="sf-page-head"><div><span class="sf-kicker">LOCAL LEARNING · DESCRIPTIVE, NEVER CAUSAL</span><h1>Merchandising Outcome Cockpit</h1><p>Privacy-safe portals, shelves, search reasons, relationships, Compare, Deck, Equip, recipes, cart handoffs, and owned payoffs—attributed to named deterministic strategies.</p></div><button data-sf-action="home">Return to Storefront</button></header><section class="outcome-strategy-context"><strong>${data.scope.strategies} named strategy versions</strong><span>${data.scope.events} retained observations</span><span>30-day default · explicit deletion</span><b>Causality unsupported</b></section><div class="outcome-filters"><label>Strategy<select data-outcome-filter="strategy_id"><option value="">All strategies</option>${data.strategies.map(row=>`<option value="${escapeAttribute(row.strategy_id)}" ${filter.strategy_id===row.strategy_id?'selected':''}>${escapeHtml(row.strategy_id)} @ ${escapeHtml(row.strategy_version)}</option>`).join('')}</select></label><label>Source<select data-outcome-filter="source_family"><option value="">All sources</option>${[...new Set(data.events.map(row=>row.source_family))].sort().map(value=>`<option value="${escapeAttribute(value)}" ${filter.source_family===value?'selected':''}>${escapeHtml(humanizeStorefront(value))}</option>`).join('')}</select></label><label>Truth<select data-outcome-filter="truth_class"><option value="">All truth</option>${[...new Set(data.events.map(row=>row.truth_class))].sort().map(value=>`<option value="${escapeAttribute(value)}" ${filter.truth_class===value?'selected':''}>${escapeHtml(humanizeStorefront(value))}</option>`).join('')}</select></label></div><section class="outcome-readouts">${Object.entries(data.readouts).map(([key,value])=>`<article><strong>${Number(value).toLocaleString()}</strong><span>${escapeHtml(humanizeStorefront(key))}</span></article>`).join('')}</section><div class="outcome-work"><main><section class="outcome-journey"><header><span class="sf-kicker">DISCOVERY → BUILD → HANDOFF → OWNED</span><h2>Observed local path</h2></header><div>${data.journey.map(row=>`<button data-outcome-path="${escapeAttribute(row.event_type)}" data-state="${row.state}"><b>${row.ordinal}</b><span>${escapeHtml(humanizeStorefront(row.event_type))}</span><strong>${row.count}</strong></button>`).join('')}</div><p>${escapeHtml(data.causal_boundary.stop_line)}</p></section><section class="outcome-strategies"><header><span class="sf-kicker">SOURCE / STRATEGY COMPARISON</span><h2>Named deterministic versions</h2></header>${data.strategies.map(row=>`<button data-outcome-strategy="${escapeAttribute(row.strategy_id)}"><strong>${escapeHtml(row.strategy_id)}</strong><span>@ ${escapeHtml(row.strategy_version)}</span><b>${row.events} events</b><small>${Number(row.source_population).toLocaleString()} population · ${row.truth_classes.map(humanizeStorefront).join(', ')}</small></button>`).join('')||'<p>No named observations in this scope.</p>'}</section><section class="outcome-stream"><header><span class="sf-kicker">PRIVACY-SAFE EVENT STREAM</span><h2>Ordered observations</h2></header>${data.events.map(row=>`<button data-outcome-event="${escapeAttribute(row.id)}" aria-pressed="${row.id===selected?.id}"><time>${escapeHtml(row.created_at)}</time><strong>${escapeHtml(humanizeStorefront(row.event_type))}</strong><span>${escapeHtml(row.strategy_id)} @ ${escapeHtml(row.strategy_version)}</span><small>${escapeHtml(row.object_type||'event')} · ${escapeHtml(row.object_id||'local')}</small></button>`).join('')||'<div class="sf-empty"><strong>No retained outcome events.</strong></div>'}</section></main><aside class="outcome-dossier" tabindex="-1"><span class="sf-kicker">RESIDENT EVIDENCE DOSSIER</span>${selected?`<h2>${escapeHtml(humanizeStorefront(selected.event_type))}</h2><code>${escapeHtml(selected.id)}</code><dl><div><dt>Strategy</dt><dd>${escapeHtml(selected.strategy_id)} @ ${escapeHtml(selected.strategy_version)}</dd></div><div><dt>Source</dt><dd>${escapeHtml(selected.source_family)} · population ${Number(selected.source_population).toLocaleString()}</dd></div><div><dt>Truth</dt><dd>${escapeHtml(selected.truth_class)}</dd></div><div><dt>Observed</dt><dd>${escapeHtml(selected.created_at)}</dd></div></dl><pre>${escapeHtml(JSON.stringify(selected.payload,null,2))}</pre>`:'<h2>No event selected.</h2>'}<p class="outcome-stop">Evidence stops here. No incrementality or causality is inferred.</p><form data-sf-form="outcome-annotation"><label>Annotate local learning<textarea name="note" maxlength="240" required placeholder="Describe an observation, not a causal conclusion."></textarea></label><button>Save local annotation</button></form><button data-outcome-delete>Delete retained outcome events</button></aside></div><nav class="outcome-views" role="tablist" aria-label="Outcome representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" data-outcome-view="${view}" aria-selected="${sf.outcomeRepresentation===view}">${humanizeStorefront(view)}</button>`).join('')}</nav>${storefrontOutcomeRepresentation(sf.outcomeRepresentation,data)}<details class="outcome-states"><summary>Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states</summary><p>Last-known-good observations retain source, strategy, version, truth, and time. Private fields never enter payloads or this dossier.</p></details></section>`;}
function storefrontOutcomeRepresentation(view,data){const seal={contract:data.contract_id,scope:data.scope,readouts:data.readouts,journey:data.journey,strategies:data.strategies,causal_boundary:data.causal_boundary,retention:data.retention,effects:data.effects};if(view==='json')return `<pre class="outcome-representation">${escapeHtml(JSON.stringify(seal,null,2))}</pre>`;if(view==='table')return `<table class="outcome-representation"><thead><tr><th>Stage</th><th>Count</th><th>State</th></tr></thead><tbody>${data.journey.map(row=>`<tr><td>${escapeHtml(humanizeStorefront(row.event_type))}</td><td>${row.count}</td><td>${escapeHtml(row.state)}</td></tr>`).join('')}</tbody></table>`;if(view==='narrative')return `<p class="outcome-representation">This scope retains ${data.scope.events} privacy-safe observations across ${data.scope.strategies} named strategy versions. It describes paths and refuses causal conclusions.</p>`;if(view==='explain')return `<dl class="outcome-representation"><div><dt>Attribution</dt><dd>Every event names strategy, version, source population, and truth.</dd></div><div><dt>Privacy</dt><dd>Names, contacts, prompts, paths, payments, tokens, and session identifiers are stripped.</dd></div><div><dt>Authority</dt><dd>Annotations and deletion affect only local learning events.</dd></div></dl>`;return `<section class="outcome-representation"><strong>Glance → Work → Evidence</strong><p>Readouts summarize, path and strategy panels investigate, and the resident dossier preserves sanitized evidence.</p></section>`;}

function storefrontError(message) { return `<div class="sf-empty sf-error" role="alert"><strong>The atelier lost its signal.</strong><p>${escapeHtml(message)}</p><button data-sf-action="retry">Retry Storefront</button><button data-sf-action="exit">Return to operator</button></div>`; }

function storefrontMedia(media, alt, options={}) {
  if (!media&&options.identity) return storefrontSourceSigil(options.identity);
  if (!media) return `<span class="sf-media-placeholder" role="img" aria-label="${escapeAttribute(alt)} media unavailable"><i aria-hidden="true">◇</i><small>Media unavailable</small></span>`;
  if (media.media_type === 'image') return `<img src="${escapeAttribute(media.url)}" alt="${escapeAttribute(alt)}" loading="${options.eager?'eager':'lazy'}" decoding="async" ${options.eager?'fetchpriority="high"':''}>`;
  if(media.media_type==='video'){
    if(media.preview_state!=='ready'&&!options.controls)return media.poster_url?`<span class="sf-video-poster"><img src="${escapeAttribute(media.poster_url)}" alt="${escapeAttribute(alt)} video poster" loading="lazy"><i aria-hidden="true">▶</i><small>Preview preparing</small></span>`:`<span class="sf-media-placeholder sf-video-poster" role="img" aria-label="${escapeAttribute(alt)} video preview preparing"><i aria-hidden="true">▶</i><small>Preview preparing</small></span>`;
    if(options.staticOnly&&media.poster_url)return `<span class="sf-video-poster"><img src="${escapeAttribute(media.poster_url)}" alt="${escapeAttribute(alt)} video poster" loading="lazy"><i aria-hidden="true">▶</i><small>${formatMediaDuration(media.attributes?.duration)} motion</small></span>`;
    if(options.staticOnly)return `<span class="sf-media-placeholder sf-video-poster" role="img" aria-label="${escapeAttribute(alt)} video"><i aria-hidden="true">▶</i><small>${formatMediaDuration(media.attributes?.duration)} motion</small></span>`;
    return `<video data-sf-video data-media-id="${escapeAttribute(media.media_id)}" src="${escapeAttribute(media.url)}" ${media.poster_url?`poster="${escapeAttribute(media.poster_url)}"`:''} preload="${options.controls?'metadata':'none'}" playsinline ${state.storefront.preferences.muted?'muted':''} ${options.controls?'controls':''} aria-label="${escapeAttribute(alt)} video"><span>${escapeHtml(alt)} video preview.</span></video>`;
  }
  if(media.media_type==='model')return `<span class="sf-media-placeholder sf-model-poster" role="img" aria-label="${escapeAttribute(alt)} 3D model"><i aria-hidden="true">◇</i><small>3D model · interactive viewer</small></span>`;
  return `<span class="sf-media-placeholder" role="img" aria-label="${escapeAttribute(alt)} ${escapeAttribute(media.media_type)}"><i aria-hidden="true">◆</i><small>${escapeHtml(humanizeStorefront(media.media_type))}</small></span>`;
}
function storefrontSourceSigil(product){const source=product.taxonomy?.source_family||'unknown_source',form=product.semantic_type||product.taxonomy?.primary_category||'unknown_form',key=`${source}|${form}|${product.product_id||product.sku||product.name}`,seed=[...key].reduce((value,char)=>Math.imul(value^char.charCodeAt(0),16777619)>>>0,2166136261),hue=seed%360,hue2=(seed*7+137)%360,segments=3+(seed%6),rotation=seed%90;return `<span class="sf-source-sigil" role="img" aria-label="${escapeAttribute(product.name)} generated source identity; source media unavailable; not source art" style="--sigil-hue:${hue};--sigil-hue-2:${hue2};--sigil-rotation:${rotation}deg;--sigil-segments:${segments}"><i aria-hidden="true"></i><span><b>${escapeHtml(product.name)}</b><small>${escapeHtml(humanizeStorefront(source))} · ${escapeHtml(humanizeStorefront(form))}</small><em>SOURCE MEDIA UNAVAILABLE</em><u>Generated identity · not source art</u></span></span>`}

function formatMediaDuration(seconds){const value=Number(seconds||0);if(!value)return 'Video';if(value<60)return `${Math.round(value)}s`;return `${Math.floor(value/60)}:${String(Math.round(value%60)).padStart(2,'0')}`;}

function formatStorefrontMoney(amountMinor, currency = 'USD') {
  if (amountMinor == null) return 'Unavailable';
  return new Intl.NumberFormat('en-US',{style:'currency',currency:currency||'USD'}).format(Number(amountMinor)/100);
}

function humanizeStorefront(value) { return String(value||'').replaceAll('_',' ').replace(/\b\w/g, letter=>letter.toUpperCase()); }

els.storefrontRoot.addEventListener('click', async event => {
  const sf = state.storefront;
  const button = event.target.closest('button');
  if (!button) return;
  try {
    if(button.dataset.convergenceStep!=null){clearTimeout(storefrontConvergenceTimer);sf.convergenceStep=Number(button.dataset.convergenceStep);sf.convergencePlaying=false;renderStorefront();return;}
    if(button.dataset.convergenceView){sf.convergenceView=button.dataset.convergenceView;renderStorefront();return;}
    if(button.dataset.convergenceMember!=null){sf.convergenceView='formation';sf.convergenceStep=Math.min(sf.convergencePortal.steps.length-1,2);sf.convergencePlaying=false;renderStorefront();return;}
    if(button.dataset.convergenceControl){const last=Math.max(0,(sf.convergencePortal?.steps?.length||1)-1),control=button.dataset.convergenceControl;clearTimeout(storefrontConvergenceTimer);if(control==='restart'){sf.convergenceStep=0;sf.convergencePlaying=false;}if(control==='previous'){sf.convergenceStep=Math.max(0,sf.convergenceStep-1);sf.convergencePlaying=false;}if(control==='next'){sf.convergenceStep=Math.min(last,sf.convergenceStep+1);sf.convergencePlaying=false;}if(control==='skip'){sf.convergenceStep=last;sf.convergencePlaying=false;}if(control==='pause')sf.convergencePlaying=false;if(control==='play'){if(sf.convergenceStep>=last)sf.convergenceStep=0;sf.convergencePlaying=true;}renderStorefront();if(sf.convergencePlaying)scheduleStorefrontConvergence();return;}
    if(button.dataset.convergenceAction){const action=button.dataset.convergenceAction,portal=sf.convergencePortal,cardId=portal?.identity?.id;if(action==='retry'){sf.convergencePortal=null;return await loadStorefrontStargateConvergencePortal(sf.convergenceCardId,sf.convergenceRevision);}if(action==='open_avatar_builder'||action==='request_gate_pass'){const intent=action==='request_gate_pass'?'request_pass':'restore_disconnected',target=openAvatarBuilderStargateHandoff(portal,intent);sf.message=action==='request_gate_pass'?'Avatar Builder opened at the exact pinned Card with a Pass request staged—not issued.':'Avatar Builder opened at the exact pinned Card; restore remains disconnected.';renderStorefront();return target;}if(action==='view_source_head'){const revision=Number(portal?.pin?.source_head_revision||0);if(revision){sf.convergenceRevision=revision;sf.convergencePortal=null;return await loadStorefrontStargateConvergencePortal(cardId,revision);}return;}if(action==='preview_context'){sf.convergenceStep=portal.steps.length-1;sf.convergencePlaying=false;sf.message='Sealed context preview composed locally. Peer connection remains false.';renderStorefront();return;}if(action==='add_to_deck'){let deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck);if(!deck){await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:stargate:${crypto.randomUUID()}`,name:'Stargate Return Deck',zones:{active:[{card_identity_id:cardId,role:'stargate_return'}],sideboard:[],library:[]},relations:[{relation_type:'contains_return_context',target_id:cardId}],provenance:{truth_class:'buyer_authored_source_only',evidence:[{ref:cardId,truth_status:portal.identity.truth,observed_at:new Date().toISOString()}]}});}else if(!sf.deck.includes(cardId)){const zones=structuredClone(revision.zones);zones.active.length<7?zones.active.push({card_identity_id:cardId,role:'stargate_return'}):zones.library.push({card_identity_id:cardId,role:'stargate_return'});await runNamedDeckCommand({type:'version',deck_id:deck.deck_id,zones,relations:[...(revision.relations||[]),{relation_type:'contains_return_context',target_id:cardId}]});}sf.message='Return Card staged in a new buyer-local Deck revision; source and commerce truth unchanged.';renderStorefront();return;}if(action==='add_to_shared_hand'){const key='hapaCatalogStargateSharedHand.v1',rows=localJson(key,[]);if(!rows.some(row=>row.card_id===cardId))rows.push({card_id:cardId,revision:portal.identity.revision,formation_fingerprint:portal.dossier.commitments.formation,added_at:new Date().toISOString(),authority:'buyer_local'});localStorage.setItem(key,JSON.stringify(rows));sf.message='Return Card added to this device’s Shared Hand proposal; no peer or upstream write occurred.';renderStorefront();return;}if(action==='inspect_lineage'){sf.convergenceView='lineage';renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.convergence-dossier')?.scrollIntoView({behavior:'smooth'}));return;}if(action==='compare_revisions'){sf.convergenceView='history';renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.convergence-dossier')?.scrollIntoView({behavior:'smooth'}));return;}}
    if(button.dataset.outcomeEvent){sf.outcomeSelectedId=button.dataset.outcomeEvent;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.outcome-dossier')?.focus());return;}
    if(button.hasAttribute('data-outcome-jump-filters')){els.storefrontRoot.querySelector('.outcome-filters')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
    if(button.dataset.outcomeStrategy){sf.outcomeFilter.strategy_id=button.dataset.outcomeStrategy;return await openStorefrontOutcomes();}
    if(button.dataset.outcomePath){const event=sf.merchandisingOutcomes?.events.find(row=>row.event_type===button.dataset.outcomePath);if(event){sf.outcomeSelectedId=event.id;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.outcome-dossier')?.focus())}return;}
    if(button.dataset.outcomeView){sf.outcomeRepresentation=button.dataset.outcomeView;renderStorefront();return;}
    if(button.hasAttribute('data-outcome-delete')){const result=await api('/v1/storefront/merchandising-outcomes/retention',{method:'POST',body:JSON.stringify({before:new Date(Date.now()+1000).toISOString()})});sf.message=`${result.deleted} local outcome event${result.deleted===1?'':'s'} deleted; source, commerce, Deck, Equip, and ownership truth unchanged.`;sf.outcomeSelectedId='';return await openStorefrontOutcomes();}
    if(button.dataset.mobileDensity){sf.mobileDensity=button.dataset.mobileDensity;localStorage.setItem(STOREFRONT_MOBILE_DENSITY_KEY,sf.mobileDensity);rememberStorefrontRoom(sf.mobileSelectedProductId);renderStorefront();return;}
    if(button.dataset.mobileView){sf.mobileRepresentation=button.dataset.mobileView;renderStorefront();return;}
    if(button.hasAttribute('data-mobile-filter-toggle')){sf.mobileFilterOpen=!sf.mobileFilterOpen;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector(sf.mobileFilterOpen?'#sfMobileFilterTitle':'[data-mobile-filter-toggle]')?.focus());return;}
    if(button.hasAttribute('data-mobile-filter-close')){sf.mobileFilterOpen=false;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('[data-mobile-filter-toggle]')?.focus());return;}
    if(button.dataset.mobileAction){const product=storefrontMobileSelectedProduct(sf),action=button.dataset.mobileAction;if(action==='cart'&&!product){sf.screen='cart';updateStorefrontUrl({storefront:'cart',product:null});renderStorefront();return;}if(!product)return;sf.mobileSelectedProductId=product.product_id;if(action==='save'){const saved=sf.session?.session?.wishlist?.includes(product.product_id);await api('/v1/storefront/wishlist',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:saved?'remove':'add',product_id:product.product_id})});await refreshStorefrontSession();acknowledgeStorefrontMobileDock(saved?'Removed from saved Cards.':`${product.name} saved locally.`);return;}if(action==='compare'){const compared=sf.session?.session?.compare_items?.includes(product.product_id);await api('/v1/storefront/compare',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:compared?'remove':'add',product_id:product.product_id})});await refreshStorefrontSession();acknowledgeStorefrontMobileDock(compared?'Removed from Compare.':`${product.name} staged in Compare.`);return;}if(action==='deck'){const message=await toggleStorefrontDeckProduct(product);acknowledgeStorefrontMobileDock(message);return;}if(action==='equip'){if(!sf.hydrated.equip.some(row=>row.product_id===product.product_id))sf.hydrated.equip.push(product);sf.equipSelectedCardId=product.product_id;await openStorefrontEquip();return;}if(action==='cart'){const offer=product.offers?.find(row=>row.availability?.status!=='out_of_stock');if(!offer){sf.error='The selected Card has no currently available offer.';renderStorefront();return;}sf.session=await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:product.product_id,offer_id:offer.offer_id,quantity:1})});acknowledgeStorefrontMobileDock(`${product.name} added; exact offer revalidated.`);return;}}
    if(button.dataset.atlasNode){const id=button.dataset.atlasNode;if(sf.atlasTrail[sf.atlasTrailCursor]!==id){sf.atlasTrail=sf.atlasTrail.slice(0,sf.atlasTrailCursor+1);sf.atlasTrail.push(id);sf.atlasTrailCursor=sf.atlasTrail.length-1}sf.atlasSelectedId=id;recordMerchandisingEvent('relation_traversed','relationship_node',id,'relation',{truth_class:'typed_or_isolated_recommendation'});renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.sf-atlas-dossier')?.focus());return;}
    if(button.hasAttribute('data-atlas-root')){sf.atlasSelectedId=sf.constellation?.anchor_id||'';sf.atlasTrail=[sf.atlasSelectedId];sf.atlasTrailCursor=0;renderStorefront();return;}
    if(button.hasAttribute('data-atlas-back')||button.hasAttribute('data-atlas-forward')){sf.atlasTrailCursor=Math.max(0,Math.min(sf.atlasTrail.length-1,sf.atlasTrailCursor+(button.hasAttribute('data-atlas-back')?-1:1)));sf.atlasSelectedId=sf.atlasTrail[sf.atlasTrailCursor];renderStorefront();return;}
    if(button.dataset.atlasTrail!=null){sf.atlasTrailCursor=Number(button.dataset.atlasTrail);sf.atlasSelectedId=sf.atlasTrail[sf.atlasTrailCursor];renderStorefront();return;}
    if(button.hasAttribute('data-atlas-overlay')){sf.atlasOverlay=!sf.atlasOverlay;renderStorefront();return;}
    if(button.dataset.atlasFamily){sf.atlasEdgeFamily=button.dataset.atlasFamily;renderStorefront();return;}
    if(button.dataset.atlasView){sf.atlasRepresentation=button.dataset.atlasView;renderStorefront();return;}
    if(button.dataset.revealSelect){clearTimeout(storefrontRevealTimer);sf.revealSelectedId=button.dataset.revealSelect;sf.revealStep=0;sf.revealPlaying=false;renderStorefront();return;}
    if(button.dataset.revealStep!=null){clearTimeout(storefrontRevealTimer);sf.revealStep=Number(button.dataset.revealStep);sf.revealPlaying=false;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.reveal-live')?.focus?.());return;}
    if(button.dataset.revealControl){const reveal=sf.sourceReveals?.reveals?.find(row=>row.reveal_id===sf.revealSelectedId)||sf.sourceReveals?.reveals?.[0],last=Math.max(0,(reveal?.steps?.length||1)-1),control=button.dataset.revealControl;clearTimeout(storefrontRevealTimer);if(control==='restart'){sf.revealStep=0;sf.revealPlaying=false;}if(control==='previous'){sf.revealStep=Math.max(0,sf.revealStep-1);sf.revealPlaying=false;}if(control==='next'){sf.revealStep=Math.min(last,sf.revealStep+1);sf.revealPlaying=false;}if(control==='skip'){sf.revealStep=last;sf.revealPlaying=false;}if(control==='pause')sf.revealPlaying=false;if(control==='play'){if(sf.revealStep>=last)sf.revealStep=0;sf.revealPlaying=true;}renderStorefront();if(sf.revealPlaying)scheduleStorefrontReveal();return;}
    if(button.dataset.revealView){sf.revealRepresentation=button.dataset.revealView;renderStorefront();return;}
    if(button.dataset.revealAction){const reveal=sf.sourceReveals?.reveals?.find(row=>row.reveal_id===sf.revealSelectedId)||sf.sourceReveals?.reveals?.[0],product=sf.hydrated.reveal.find(row=>row.product_id===reveal?.identity?.id),action=button.dataset.revealAction;if(action==='dossier'&&product)return await loadStorefrontProduct(product.product_id);if(action==='deck')return await openStorefrontDeck();if(action==='equip'){if(product){if(!sf.hydrated.equip.some(row=>row.product_id===product.product_id))sf.hydrated.equip.push(product);sf.equipSelectedCardId=product.product_id;}return await openStorefrontEquip();}if(action==='compare'&&product){await api('/v1/storefront/compare',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:product.product_id})});await refreshStorefrontSession();sf.message=`${product.name} staged in the comparison tray from a deterministic reveal.`;return await openStorefrontCompare();}if(action==='cart'&&product){const offer=product.offers?.find(row=>row.availability?.status!=='out_of_stock');if(offer){sf.session=await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:product.product_id,offer_id:offer.offer_id,quantity:1})});sf.screen='cart';sf.message='One exact qualified reveal Card added for review; no pack, bundle, randomness, or rarity claim.';renderStorefront();}return;}}
    if(button.hasAttribute('data-compare-differences')){sf.compareDifferencesOnly=!sf.compareDifferencesOnly;renderStorefront();return;}
    if(button.dataset.compareSelect){sf.compareSelectedId=button.dataset.compareSelect;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.sf-compare-table [data-selected="true"]')?.focus());return;}
    if(button.dataset.sfPref){const key=button.dataset.sfPref;sf.preferences[key]=!sf.preferences[key];localStorage.setItem(STOREFRONT_PREFERENCES_STORAGE_KEY,JSON.stringify(sf.preferences));document.querySelectorAll('[data-sf-video]').forEach(video=>{video.muted=sf.preferences.muted;if(sf.preferences.reduceData||!sf.preferences.autoplayPreviews)video.pause();});renderStorefront();return;}
    if(button.dataset.roomDensity){sf.roomDensity=button.dataset.roomDensity;localStorage.setItem('hapaCatalogStorefrontRoomDensity.v1',sf.roomDensity);rememberStorefrontRoom();renderStorefront();return;}
    if(button.dataset.sfQuery){sf.query=button.dataset.sfQuery;sf.suggestions=null;sf.catalog=null;sf.offset=0;updateStorefrontUrl({q:sf.query,offset:null});return await loadStorefrontCatalog();}
    if(button.dataset.sfCategory){sf.category=button.dataset.sfCategory;sf.collection=button.dataset.sfCategory;sf.suggestions=null;sf.offset=0;sf.catalog=null;updateStorefrontUrl({category:sf.category,collection:sf.collection,offset:null});await loadStorefrontCatalog();requestAnimationFrame(()=>els.storefrontRoot.querySelector('[data-storefront-catalog]')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));return;}
    if(button.dataset.sfMediaIndex!=null){sf.selectedMediaIndex=Number(button.dataset.sfMediaIndex);renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.sf-gallery-main video')?.focus());return;}
    if(button.dataset.sfMediaType){sf.mediaFilter=button.dataset.sfMediaType;const first=(sf.product?.media||[]).findIndex(media=>sf.mediaFilter==='all'||media.media_type===sf.mediaFilter);if(first>=0)sf.selectedMediaIndex=first;renderStorefront();return;}
    if(button.dataset.sfMediaStep){const media=(sf.mediaFilter==='all'?(sf.product?.media||[]):(sf.product?.media||[]).filter(item=>item.media_type===sf.mediaFilter));const selected=sf.product?.media?.[sf.selectedMediaIndex];const current=Math.max(0,media.findIndex(item=>item.media_id===selected?.media_id));const next=(current+Number(button.dataset.sfMediaStep)+media.length)%media.length;sf.selectedMediaIndex=(sf.product?.media||[]).findIndex(item=>item.media_id===media[next]?.media_id);renderStorefront();return;}
    if(button.dataset.sfDeck){const id=button.dataset.sfDeck;const product=[...(sf.catalog?.products||[]),...(sf.recommendations||[]),...(sf.hydrated.deck||[]),...(sf.hydrated.owned||[])].find(item=>item.product_id===id);const name=product?.name||'Card',role=capabilityRoleForProduct(product);let deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck);if(!deck){await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:${crypto.randomUUID()}`,name:'My Capability Deck',zones:{library:[],active:[{card_identity_id:id,role}],sideboard:[]},relations:[],provenance:{truth_class:'buyer_authored',evidence:[{ref:`storefront:${sf.sessionKey}`,truth_status:'buyer_authored',observed_at:new Date().toISOString()}]}});sf.message=`${name} created the first revision of My Capability Deck as ${humanizeStorefront(role)}.`;}else{const zones=structuredClone(revision.zones);for(const zone of ['library','active','sideboard'])zones[zone]=zones[zone].filter(entry=>entry.card_identity_id!==id);if(button.dataset.action!=='remove'){const count=zones.active.length+zones.sideboard.length+zones.library.length;if(count>=30){sf.message='This Deck has reached its 30-Card library capacity.';renderStorefront();return;}const target=zones.active.length<7?'active':zones.sideboard.length<3?'sideboard':'library';zones[target].push({card_identity_id:id,role});}await runNamedDeckCommand({type:'version',deck_id:deck.deck_id,zones});sf.message=button.dataset.action==='remove'?`${name} removed in a new immutable revision.`:`${name} staged as ${humanizeStorefront(role)} in a new immutable revision.`;}if(sf.screen==='deck')await openStorefrontDeck();else renderStorefront();return;}
    if(button.dataset.deckSelectEntry){sf.deckSelectedEntryId=button.dataset.deckSelectEntry;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.capability-inspector')?.focus());return;}
    if(button.dataset.deckMove){const deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),zones=structuredClone(revision.zones),from=button.dataset.fromZone,to=button.dataset.deckMove,entryId=button.dataset.entryId,entry=zones[from]?.find(item=>item.entry_id===entryId);if(!deck||!entry)return;if(to==='active'&&zones.active.length>=7){sf.message='Active capacity is 7; move or remove a Card first.';renderStorefront();return;}if(to==='sideboard'&&zones.sideboard.length>=3){sf.message='Sideboard capacity is 3; move or remove a Card first.';renderStorefront();return;}zones[from]=zones[from].filter(item=>item.entry_id!==entryId);zones[to].push({card_identity_id:entry.card_identity_id,role:entry.role});await runNamedDeckCommand({type:'version',deck_id:deck.deck_id,zones});sf.message=`Moved ${entry.card_identity_id} to ${humanizeStorefront(to)} in a new immutable revision.`;await openStorefrontDeck();return;}
    if(button.dataset.equipCard){sf.equipSelectedCardId=button.dataset.equipCard;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.equip-silhouette')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));return;}
    if(button.dataset.equipSlot){if(!sf.equipSelectedCardId)return;sf.equipPlacements=sf.equipPlacements.filter(row=>row.card_id!==sf.equipSelectedCardId);sf.equipPlacements.push({placement_id:`placement:${crypto.randomUUID()}`,card_id:sf.equipSelectedCardId,hardpoint:button.dataset.equipSlot});recordMerchandisingEvent('equip_validated','hardpoint',button.dataset.equipSlot,'equip',{truth_class:'buyer_local_proposal'});sf.message='Card staged in the buyer-local proposal; validation updated without source writes.';renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.equip-validation')?.focus());return;}
    if(button.dataset.equipEject){sf.equipPlacements=sf.equipPlacements.filter(row=>row.placement_id!==button.dataset.equipEject);sf.message='Card ejected from the local proposal.';renderStorefront();return;}
    if(button.hasAttribute('data-equip-recipe')){const candidates=sf.hydrated.equip||[];sf.equipPlacements=Object.entries(EQUIP_HARDPOINTS).flatMap(([hardpoint,spec])=>{const card=candidates.find(item=>item.product_id!==sf.equipAvatarId&&spec.accepts.includes(storefrontEquipKind(item)));return card?[{placement_id:`placement:${crypto.randomUUID()}`,card_id:card.product_id,hardpoint}]:[]});const missing=Object.keys(EQUIP_HARDPOINTS).filter(id=>!sf.equipPlacements.some(row=>row.hardpoint===id));sf.message=`Foundation starter recipe proposed ${sf.equipPlacements.length} explicit matches${missing.length?`; missing ${missing.map(humanizeStorefront).join(', ')}`:''}. Nothing auto-equipped upstream.`;renderStorefront();return;}
    if(button.hasAttribute('data-equip-save')){localStorage.setItem(STOREFRONT_EQUIP_STORAGE_KEY,JSON.stringify({contract:'hapa.avatar-loadout-proposal.v1',avatar_id:sf.equipAvatarId,placements:sf.equipPlacements,saved_at:new Date().toISOString(),effects:{avatar_builder_writes:0,source_mutated:false,external_writes:0}}));sf.message='Loadout saved in this browser only. Avatar Builder and source Cards were not changed.';renderStorefront();return;}
    if(button.hasAttribute('data-equip-export')){const model=storefrontEquipModel(sf);sf.equipExport={format:'hapa.avatar-loadout-proposal.v1',avatar_id:sf.equipAvatarId,placements:model.placements.map(({card_id,hardpoint,state,reasons})=>({card_id,hardpoint,state,reasons})),attach_pack_preview:true,effects:model.effects};sf.message='Attach-pack preview prepared locally; no file, network, ownership, or source write occurred.';renderStorefront();return;}
    if(button.dataset.equipView){sf.equipRepresentation=button.dataset.equipView;renderStorefront();return;}
    if(button.dataset.recipeSelect){sf.recipeSelectedId=button.dataset.recipeSelect;sf.recipeSelectedSlot='';sf.recipeOverrides={};recordMerchandisingEvent('recipe_used','recipe',sf.recipeSelectedId,'recipe',{truth_class:'deterministic_recipe_selection'});sf.message=`${STOREFRONT_RECIPES.find(row=>row.id===sf.recipeSelectedId)?.name} recipe selected; suggestions recomputed deterministically.`;renderStorefront();return;}
    if(button.dataset.recipeSlot){sf.recipeSelectedSlot=button.dataset.recipeSlot;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.recipe-inspector')?.focus());return;}
    if(button.dataset.recipeSubstitute){sf.recipeOverrides[button.dataset.slotId]=button.dataset.recipeSubstitute;sf.recipeSelectedSlot=button.dataset.slotId;sf.message='Substitute applied to the local preview with an explicit before/after reason.';renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.recipe-inspector')?.focus());return;}
    if(button.dataset.recipeView){sf.recipeRepresentation=button.dataset.recipeView;renderStorefront();return;}
    if(button.dataset.buildMode){sf.buildCompareMode=button.dataset.buildMode;sf.buildCompareFilter='all';sf.buildCompareSelectedRow='';await prepareStorefrontBuildComparator();renderStorefront();return;}
    if(button.dataset.buildFilter){sf.buildCompareFilter=button.dataset.buildFilter;renderStorefront();return;}
    if(button.dataset.buildRow){sf.buildCompareSelectedRow=button.dataset.buildRow;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.build-resident-inspector')?.focus());return;}
    if(button.dataset.buildView){sf.buildCompareRepresentation=button.dataset.buildView;renderStorefront();return;}
    if(button.hasAttribute('data-build-add-selected')){const model=storefrontBuildComparatorModel(sf),selected=new Set(sf.buildCompareSelectedLines),lines=model.cartLines.filter(line=>selected.has(line.line_id));for(const line of lines)await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:line.product_id,offer_id:line.offer_id,quantity:1})});await refreshStorefrontSession();sf.screen='cart';sf.message=`${lines.length} exact build member line${lines.length===1?'':'s'} added for individual review; no bundle offer or discount was created.`;updateStorefrontUrl({storefront:'cart'});renderStorefront();return;}
    if(button.dataset.ownedFilter){sf.ownedFilter=button.dataset.ownedFilter;renderStorefront();return;}
    if(button.dataset.ownedCard){sf.ownedSelectedId=button.dataset.ownedCard;sf.ownedEditionCompare=false;sf.ownedManifestOffset=0;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.owned-dossier')?.focus());return;}
    if(button.dataset.ownedView){sf.ownedRepresentation=button.dataset.ownedView;renderStorefront();return;}
    if(button.hasAttribute('data-owned-edition')){sf.ownedEditionCompare=!sf.ownedEditionCompare;renderStorefront();return;}
    if(button.dataset.ownedManifestPage){sf.ownedManifestOffset=Math.max(0,Math.min(Math.max(0,(sf.ownedVault?.items?.find(item=>item.product_id===sf.ownedSelectedId)?.entitlement?.media_manifest?.length||0)-60),sf.ownedManifestOffset+Number(button.dataset.ownedManifestPage)*60));renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.owned-manifest')?.scrollIntoView({block:'start'}));return;}
    if(button.dataset.ownedStage){const item=sf.ownedVault?.items?.find(row=>row.product_id===sf.ownedSelectedId)||sf.ownedVault?.items?.[0];if(!item)return;recordMerchandisingEvent('owned_payoff','owned_card',item.product_id,'owned',{payoff_action:button.dataset.ownedStage,truth_class:'immutable_entitlement_action'});const product=item.product;if(product&&!sf.hydrated.owned.some(row=>row.product_id===product.product_id))sf.hydrated.owned.push(product);if(product&&!sf.hydrated.equip.some(row=>row.product_id===product.product_id))sf.hydrated.equip.push(product);if(button.dataset.ownedStage==='deck'){const role=capabilityRoleForProduct(product),deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck);if(!deck)await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:owned:${crypto.randomUUID()}`,name:'Owned Capability Deck',zones:{active:[{card_identity_id:item.product_id,role}],sideboard:[],library:[]},relations:[],provenance:{truth_class:'buyer_authored_from_entitlement',evidence:[{ref:item.entitlement.id,truth_status:'immutable_entitlement_snapshot',observed_at:new Date().toISOString()}]}});else{const zones=structuredClone(revision.zones);for(const zone of ['active','sideboard','library'])zones[zone]=zones[zone].filter(entry=>entry.card_identity_id!==item.product_id);zones.active.push({card_identity_id:item.product_id,role});await runNamedDeckCommand({type:'version',deck_id:deck.deck_id,zones});}sf.message=`${item.name} staged into a buyer-local Deck; entitlement, rights, and sources unchanged.`;await openStorefrontDeck();return;}if(button.dataset.ownedStage==='equip'){sf.equipSelectedCardId=item.product_id;sf.screen='equip';sf.message=`${item.name} selected for local Equip staging; choose a hardpoint to validate it.`;updateStorefrontUrl({storefront:'equip'});renderStorefront();return;}const recipeId=button.dataset.ownedStage==='scene'?'scene-cast':'tarot-reading';sf.recipeSelectedId=recipeId;const recipe=storefrontRecipeModel(sf),slot=recipe.slots.find(row=>storefrontRecipeMatches(row.role,product));if(slot){sf.recipeOverrides[slot.slotId]=item.product_id;sf.recipeSelectedSlot=slot.slotId;sf.message=`${item.name} staged into the local ${recipe.recipe.name} preview as ${humanizeStorefront(slot.role)}; rights and sources unchanged.`;}else sf.message=`${item.name} has no valid loaded role in ${recipe.recipe.name}; the recipe opened with its gap explicit.`;sf.screen='recipes';updateStorefrontUrl({storefront:'recipes'});renderStorefront();return;}
    if(button.hasAttribute('data-recipe-seed')){const model=storefrontRecipeModel(sf),filled=model.slots.filter(slot=>slot.card);if(model.recipe.id==='avatar-loadout'){const avatar=filled.find(slot=>slot.role==='avatar')?.card;if(avatar)sf.equipAvatarId=avatar.product_id;const hardpoint={node:'node_ship',protocol:'protocols',skill:'skills',item:'items',scene:'location',equipment:'equipment'};sf.equipPlacements=filled.filter(slot=>hardpoint[slot.role]).map(slot=>({placement_id:`placement:${crypto.randomUUID()}`,card_id:slot.card.product_id,hardpoint:hardpoint[slot.role]}));sf.message=`Avatar Loadout seeded locally with ${sf.equipPlacements.length} placements and ${model.gaps.length} explicit gaps; cart unchanged.`;sf.screen='equip';updateStorefrontUrl({storefront:'equip'});renderStorefront();return;}const roleMap={anchor:'anchor',avatar:'entity_avatar',protocol:'rule_protocol',skill:'skill',item:'tool_artifact_item',tool:'tool_artifact_item',equipment:'tool_artifact_item',quest:'quest',scene:'freeform',tarot:'freeform',hell_week:'freeform',node:'anchor',freeform:'freeform'},entries=filled.map(slot=>({card_identity_id:slot.card.product_id,role:roleMap[slot.role]||'freeform'}));await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:recipe:${model.recipe.id}:${crypto.randomUUID()}`,name:`${model.recipe.name} · Starter`,zones:{active:entries.slice(0,7),sideboard:[],library:entries.slice(7)},relations:[{relation_type:'seeded_from_recipe',target_id:`hapa.recipe.${model.recipe.id}.v1`}],provenance:{truth_class:'buyer_authored_recipe_seed',evidence:[{ref:`hapa.recipe.${model.recipe.id}.v1`,truth_status:'canonical_recipe_reference',observed_at:new Date().toISOString()}]}});sf.message=`${model.recipe.name} seeded a new buyer Deck; ${model.gaps.length} gaps remain explicit and the cart is unchanged.`;await openStorefrontDeck();return;}
    if(button.dataset.namedDeckSelect){sf.selectedDeckId=button.dataset.namedDeckSelect;sf.deckComparison=null;syncNamedDeckProjection(sf);await openStorefrontDeck();return;}
    if(button.dataset.deckRepresentation){sf.deckRepresentation=button.dataset.deckRepresentation;renderStorefront();return;}
    if(button.dataset.namedDeckRestore){const deck=selectedNamedDeck(sf);await runNamedDeckCommand({type:'restore',deck_id:deck.deck_id,revision_id:button.dataset.namedDeckRestore});sf.message='Prior composition restored as a new immutable revision.';await openStorefrontDeck();return;}
    if(button.dataset.deckReorder){const deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),zone=button.dataset.zone,rows=revision.zones[zone],index=rows.findIndex(entry=>entry.entry_id===button.dataset.deckReorder),next=index+Number(button.dataset.direction);if(index<0||next<0||next>=rows.length)return;const ordered=rows.map(entry=>entry.entry_id);[ordered[index],ordered[next]]=[ordered[next],ordered[index]];await runNamedDeckCommand({type:'reorder',deck_id:deck.deck_id,zone,ordered_entry_ids:ordered});sf.message='Card order saved as a new immutable revision.';await openStorefrontDeck();return;}
    if(button.dataset.namedDeckAction){const action=button.dataset.namedDeckAction,deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),observed=new Date().toISOString();if(action==='create')await runNamedDeckCommand({type:'create',deck_id:`buyer-deck:${crypto.randomUUID()}`,name:`Capability Deck ${(sf.deckPayload?.state?.decks?.length||0)+1}`,zones:{library:[],active:[],sideboard:[]},relations:[],provenance:{truth_class:'buyer_authored',evidence:[{ref:`storefront:${sf.sessionKey}`,truth_status:'buyer_authored',observed_at:observed}]}});if(action==='seed'){const cards=(sf.catalog?.products||[]).slice(0,3).map(product=>({card_identity_id:product.product_id,role:'seed_member'}));await runNamedDeckCommand({type:'import_seed',deck_id:`buyer-deck:seed:${crypto.randomUUID()}`,name:'Source-Seeded Deck',seed:{record_kind:'source_forged_set',source_id:'source-set:storefront-qualified-sample',cards,evidence:[{ref:'hapa://catalog/source-set/storefront-qualified-sample',truth_status:'fixture_reference',observed_at:observed}]}});}if(action==='clone')await runNamedDeckCommand({type:'clone',deck_id:deck.deck_id,new_deck_id:`buyer-deck:clone:${crypto.randomUUID()}`,name:`${deck.name} · Clone`,provenance:{truth_class:'buyer_authored_clone',evidence:[{ref:deck.deck_id,truth_status:'buyer_authored',observed_at:observed}]}});if(action==='archive')await runNamedDeckCommand({type:'archive',deck_id:deck.deck_id});if(action==='version')await runNamedDeckCommand({type:'version',deck_id:deck.deck_id});if(action==='compare'){if(deck.revisions.length<2){sf.message='Create another revision before comparing.';}else{const [left,right]=deck.revisions.slice(-2);const payload=await api('/v1/storefront/decks/compare',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,deck_id:deck.deck_id,left_revision_id:left.revision_id,right_revision_id:right.revision_id})});sf.deckComparison=payload.comparison;}}await openStorefrontDeck();return;}
    if(button.dataset.sfPreview){const card=button.closest('.sf-motion-card');const video=card?.querySelector('video');if(video){document.querySelectorAll('[data-sf-video]').forEach(other=>{if(other!==video)other.pause()});video.muted=sf.preferences.muted;await video.play().catch(()=>{});recordStorefrontEvent('media_preview_started','product',button.dataset.sfPreview,{surface:sf.screen});button.textContent='❚❚ Playing';}return;}
    if(button.dataset.sfOriginal){const response=await authenticatedFetch(`/v1/storefront/media/${encodeURIComponent(button.dataset.sfOriginal)}?variant=original`,{headers:{'x-hapa-storefront-session':sf.sessionKey}});if(!response.ok)throw new Error((await response.json().catch(()=>({}))).message||'Original media is not entitled for this session.');const blob=await response.blob();window.open(URL.createObjectURL(blob),'_blank','noopener');recordStorefrontEvent('entitled_media_opened','media',button.dataset.sfOriginal,{surface:'order'});return;}
    if(button.dataset.sfMotionTag){sf.motionTag=button.dataset.sfMotionTag;sf.message=sf.motionTag==='all'?'Showing every preview-ready motion Card.':`Motion Wall filtered to ${humanizeStorefront(sf.motionTag)}.`;renderStorefront();return;}
    if(button.dataset.sfUniverse){rememberStorefrontRoom();const universe=STOREFRONT_UNIVERSES.find(item=>item.id===button.dataset.sfUniverse);if(!universe)return;recordMerchandisingEvent('source_universe_opened','source_universe',universe.id,'source_universe',{source_family:universe.source_family||universe.id,truth_class:universe.mode,source_population:Number(sf.catalog?.total||0)});sf.universe=universe.id;sf.query=universe.query||'';sf.category=universe.category||'';sf.sourceFamily=universe.source_family||'';sf.offset=0;sf.screen='home';sf.catalog=null;updateStorefrontUrl({universe:universe.id,q:sf.query||null,category:sf.category||null,source_family:sf.sourceFamily||null,offset:null,storefront:'home'},true);await loadStorefrontCatalog();restoreStorefrontRoom();return;}
    if (button.dataset.sfProduct){const module=button.closest('[data-home-module]'),recommended=button.closest('.sf-recommendations');if(module||recommended)recordMerchandisingEvent(module?'shelf_action':'recommendation_clicked','product',button.dataset.sfProduct,module?'shelf':'recommendation',{module_id:module?.dataset.homeModule||'recommendations',truth_class:module?'deterministic_merchandising_membership':'recommendation_only'});sf.mobileSelectedProductId=button.dataset.sfProduct;rememberStorefrontRoom(button.dataset.sfProduct);return await loadStorefrontProduct(button.dataset.sfProduct);}
    if (button.dataset.sfAdd) {
      const payload = await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:button.dataset.sfAdd,offer_id:button.dataset.offerId,quantity:1})});
      const productId=button.dataset.sfAdd;recordMerchandisingEvent('cart_handoff','product',productId,'cart',{truth_class:'exact_offer_revalidated'});sf.session = payload; sf.message = 'Card added to cart. Cart total and availability revalidated.';renderStorefront();requestAnimationFrame(()=>markStorefrontCartTriumph(productId));return;
    }
    if (button.dataset.sfBundle) {
      for (const product_id of button.dataset.sfBundle.split('|').filter(Boolean)) await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id,quantity:1})});
      await refreshStorefrontSession(); sf.message='Three individually priced Cards added. Review exact offers in cart.'; sf.screen='cart'; renderStorefront(); return;
    }
    if (button.dataset.sfNotify) {
      await api('/v1/storefront/wishlist',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:button.dataset.sfNotify})});
      await refreshStorefrontSession(); sf.message='Local availability reminder saved. No email or external message was sent.'; renderStorefront(); return;
    }
    if (button.dataset.sfWishlist) {
      await api('/v1/storefront/wishlist',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:button.dataset.action,product_id:button.dataset.sfWishlist})}); await refreshStorefrontSession(); sf.message=button.dataset.action==='remove'?'Removed from saved Cards.':'Saved locally.'; renderStorefront(); return;
    }
    if (button.dataset.sfCompare) {
      await api('/v1/storefront/compare',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:button.dataset.action,product_id:button.dataset.sfCompare})});recordMerchandisingEvent('compare_decision','product',button.dataset.sfCompare,'compare',{decision:button.dataset.action,truth_class:'buyer_local_comparison'}); await refreshStorefrontSession(); if(sf.screen==='compare')await openStorefrontCompare();else renderStorefront(); return;
    }
    if (button.dataset.sfRemoveLine) {
      const [product_id,offer_id]=button.dataset.sfRemoveLine.split('::'); const payload=await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'remove',product_id,offer_id})});sf.session=payload;renderStorefront();return;
    }
    if (button.dataset.sfOrder) { const payload=await api(`/v1/storefront/orders/${encodeURIComponent(button.dataset.sfOrder)}?session_key=${encodeURIComponent(sf.sessionKey)}`);sf.order=payload;sf.screen='order';renderStorefront();return; }
    const action=button.dataset.sfAction;
    if (!action) return;
    if(action==='exit'){setActiveNav('cardshop');renderView();return;}
    if(action==='home'||action==='browse'){const returning=sf.screen==='product',returningProduct=returning?sf.product:null;if(returningProduct&&!sf.hydrated.recent.some(row=>row.product_id===returningProduct.product_id))sf.hydrated.recent=[returningProduct,...sf.hydrated.recent].slice(0,10);sf.screen='home';sf.product=null;sf.error='';updateStorefrontUrl({product:null,storefront:'home'});renderStorefront();if(returning)restoreStorefrontRoom();else if(action==='browse')requestAnimationFrame(()=>els.storefrontRoot.querySelector('[data-storefront-catalog]')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));return;}
    if(action==='motion'){sf.screen='motion';updateStorefrontUrl({storefront:'motion',product:null});renderStorefront();return;}
    if(action==='reveals')return await openStorefrontSourceReveals();
    if(action==='outcomes')return await openStorefrontOutcomes();
    if(action==='atlas'){if(!sf.constellation){const anchor=sf.catalog?.products?.[0]?.product_id;if(anchor)sf.constellation=await api(`/v1/storefront/constellation/${encodeURIComponent(anchor)}?session_key=${encodeURIComponent(sf.sessionKey)}`).catch(()=>null);}sf.atlasSelectedId=sf.constellation?.anchor_id||'';sf.atlasTrail=sf.atlasSelectedId?[sf.atlasSelectedId]:[];sf.atlasTrailCursor=sf.atlasTrail.length-1;sf.screen='atlas';updateStorefrontUrl({storefront:'atlas',product:null});renderStorefront();return;}
    if(action==='deck')return await openStorefrontDeck();
    if(action==='recipes')return await openStorefrontRecipes();
    if(action==='build-compare')return await openStorefrontBuildCompare();
    if(action==='owned')return await openStorefrontOwned();
    if(action==='equip')return await openStorefrontEquip();
    if(action==='theater'){sf.theaterOpen=true;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('.sf-theater')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));return;}
    if(action==='close-theater'){sf.theaterOpen=false;renderStorefront();return;}
    if(action==='stock-lens'){els.storefrontRoot.querySelector('#sfStockLens')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
    if(action==='shuffle'){const choices=[...(sf.catalog?.products||[]),...(sf.recommendations||[])].filter(product=>product.motion_preview);if(choices.length){sf.shuffleIndex=((sf.shuffleIndex||0)+7)%choices.length;return await loadStorefrontProduct(choices[sf.shuffleIndex].product_id);}return;}
    if(action==='add-deck'){const deck=selectedNamedDeck(sf),revision=currentNamedDeckRevision(deck),eligible=new Set([...(revision?.zones.active||[]),...(revision?.zones.library||[])].map(entry=>entry.card_identity_id));for(const product of (sf.hydrated.deck||[]).filter(item=>eligible.has(item.product_id))){const offer=product.offers?.find(item=>item.availability.status!=='out_of_stock');if(offer)await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'add',product_id:product.product_id,offer_id:offer.offer_id,quantity:1})});}await refreshStorefrontSession();sf.screen='cart';sf.message='Eligible Active and Library members added as individually reviewable lines; Sideboard remains a composition alternative.';renderStorefront();return;}
    if(action==='clear-recent'){sf.hydrated.recent=[];sf.message='Recent exploration hidden for this session.';renderStorefront();return;}
    if(action==='clear-filters'){sf.query='';sf.category='';sf.sourceFamily='';sf.universe='';sf.mediaType='';sf.stockState='in_stock';sf.sort='featured';sf.offset=0;sf.mobileFilterOpen=false;sf.catalog=null;updateStorefrontUrl({q:null,category:null,source_family:null,universe:null,offset:null});return await loadStorefrontCatalog();}
    if(action==='page-next'||action==='page-prev'){const size=Number(sf.catalog?.limit||24);sf.offset=Math.max(0,sf.offset+(action==='page-next'?size:-size));sf.catalog=null;updateStorefrontUrl({offset:sf.offset||null});await loadStorefrontCatalog();requestAnimationFrame(()=>els.storefrontRoot.querySelector('[data-storefront-catalog]')?.scrollIntoView());return;}
    if(action==='cart'){await refreshStorefrontSession();sf.screen='cart';updateStorefrontUrl({storefront:'cart',product:null});renderStorefront();return;}
    if(action==='checkout'){sf.screen='checkout';updateStorefrontUrl({storefront:'checkout',product:null});renderStorefront();return;}
    if(action==='edit-checkout'){sf.session.session.checkout.step='identity';sf.screen='checkout';renderStorefront();return;}
    if(action==='wishlist'){sf.screen='wishlist';updateStorefrontUrl({storefront:'wishlist',product:null});renderStorefront();return;}
    if(action==='compare')return await openStorefrontCompare();
    if(action==='orders'){const payload=await api(`/v1/storefront/orders?session_key=${encodeURIComponent(sf.sessionKey)}`);sf.orders=payload.orders;sf.screen='orders';updateStorefrontUrl({storefront:'orders',product:null});renderStorefront();return;}
    if(action==='buy-now'){const add=els.storefrontRoot.querySelector('[data-sf-add]');add?.click();sf.screen='cart';return;}
    if(action==='place-order')return await placeStorefrontOrder();
    if(action==='retry'){sf.catalog=null;sf.error='';return await loadStorefrontCatalog();}
  } catch(error){if(error.recoverableConnection){renderProtectedConnectionState();return;}sf.error=error.message;renderStorefront();}
});

els.storefrontRoot.addEventListener('change', async event => {
  const sf=state.storefront;
  if(event.target.matches('[data-build-cart-line]')){const id=event.target.dataset.buildCartLine,set=new Set(sf.buildCompareSelectedLines);event.target.checked?set.add(id):set.delete(id);sf.buildCompareSelectedLines=[...set];renderStorefront();return;}
  if(event.target.matches('[data-equip-avatar]')){sf.equipAvatarId=event.target.value;sf.equipPlacements=[];sf.equipExport=null;sf.message='Avatar anchor changed; the prior proposal was cleared to prevent identity drift.';renderStorefront();return;}
  if(event.target.name==='sfOffer'){sf.selectedOfferId=event.target.value;renderStorefront();return;}
  if(event.target.dataset.sfFilter){recordMerchandisingEvent('search_reason_exposed','filter',event.target.dataset.sfFilter,'search',{reason:event.target.value||'cleared',truth_class:'buyer_local_filter'});sf[event.target.dataset.sfFilter]=event.target.value;sf.offset=0;sf.catalog=null;updateStorefrontUrl({offset:null,[event.target.dataset.sfFilter]:event.target.value||null});await loadStorefrontCatalog();return;}
  if(event.target.dataset.outcomeFilter){sf.outcomeFilter[event.target.dataset.outcomeFilter]=event.target.value;sf.outcomeSelectedId='';await openStorefrontOutcomes();return;}
  if(event.target.dataset.sfQuantity){const [product_id,offer_id]=event.target.dataset.sfQuantity.split('::');const payload=await api('/v1/storefront/cart',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,action:'update',product_id,offer_id,quantity:event.target.value})});sf.session=payload;renderStorefront();}
});

let storefrontSearchTimer;
els.storefrontRoot.addEventListener('input', event => {
  if(event.target.matches('[data-capability-search]')){const query=event.target.value.trim().toLowerCase();els.storefrontRoot.querySelectorAll('[data-capability-candidate]').forEach(card=>{card.hidden=Boolean(query)&&!card.dataset.capabilityCandidate.includes(query)});return;}
  if(event.target.matches('[data-equip-search]')){const query=event.target.value.trim().toLowerCase();els.storefrontRoot.querySelectorAll('[data-equip-candidate]').forEach(card=>{card.hidden=Boolean(query)&&!card.dataset.equipCandidate.includes(query)});return;}
  if(event.target.matches('[data-deck-search]')){
    const query=event.target.value.trim().toLowerCase();
    els.storefrontRoot.querySelectorAll('[data-named-deck-select]').forEach(button=>{
      button.hidden=Boolean(query)&&!button.textContent.toLowerCase().includes(query);
    });
    return;
  }
  if(event.target.id!=='sfSearch')return;
  clearTimeout(storefrontSearchTimer);
  const query=event.target.value.trim();
  if(query.length<2){state.storefront.suggestions=null;els.storefrontRoot.querySelector('#sfSuggestions')?.remove();return;}
  storefrontSearchTimer=setTimeout(async()=>{try{const data=await api(`/v1/storefront/predictive-search?query=${encodeURIComponent(query)}&session_key=${encodeURIComponent(state.storefront.sessionKey)}`);if(document.querySelector('#sfSearch')?.value.trim()!==query)return;state.storefront.suggestions=data;const search=els.storefrontRoot.querySelector('.sf-search');search?.querySelector('#sfSuggestions')?.remove();search?.insertAdjacentHTML('beforeend',storefrontSuggestions(state.storefront));const input=search?.querySelector('#sfSearch');input?.setAttribute('aria-expanded',String(Boolean(data.products?.length)));}catch{state.storefront.suggestions=null;}},160);
});

els.storefrontRoot.addEventListener('pointerover', event=>{
  const card=event.target.closest('.sf-product-card,.sf-motion-card,.sf-feature-card');const video=card?.querySelector('video');const sf=state.storefront;if(!video||!sf.preferences.autoplayPreviews||sf.preferences.reduceData||matchMedia('(prefers-reduced-motion: reduce)').matches)return;document.querySelectorAll('[data-sf-video]').forEach(other=>{if(other!==video)other.pause()});video.muted=sf.preferences.muted;video.play().catch(()=>{});
});
els.storefrontRoot.addEventListener('pointerout', event=>{const card=event.target.closest('.sf-product-card,.sf-motion-card,.sf-feature-card');if(card&&event.relatedTarget&&!card.contains(event.relatedTarget)){const video=card.querySelector('video');if(video&&!video.controls){video.pause();video.currentTime=0;}}});
els.storefrontRoot.addEventListener('play',event=>{if(event.target.matches?.('[data-sf-video]'))recordStorefrontEvent('media_play','media',event.target.dataset.mediaId,{surface:state.storefront.screen});},true);
document.addEventListener('keydown',event=>{if(state.view!=='storefront')return;if(event.target?.id==='sfSearch'&&['ArrowDown','ArrowUp','Enter'].includes(event.key)){const options=[...els.storefrontRoot.querySelectorAll('#sfSuggestions [role="option"]')];if(options.length){event.preventDefault();const current=options.findIndex(option=>option.getAttribute('aria-selected')==='true');if(event.key==='Enter'){options[Math.max(0,current)]?.click();return;}const direction=event.key==='ArrowDown'?1:-1,next=(current+direction+options.length)%options.length;options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===next)));options[next]?.scrollIntoView({block:'nearest'});return;}}if(event.key==='/'&&!/input|textarea|select/i.test(document.activeElement?.tagName)){event.preventDefault();document.querySelector('#sfSearch')?.focus();}if(event.key==='Escape'){if(state.storefront.mobileFilterOpen){state.storefront.mobileFilterOpen=false;renderStorefront();requestAnimationFrame(()=>els.storefrontRoot.querySelector('[data-mobile-filter-toggle]')?.focus());}else if(state.storefront.theaterOpen){state.storefront.theaterOpen=false;renderStorefront();}else{state.storefront.suggestions=null;els.storefrontRoot.querySelector('#sfSuggestions')?.remove();document.querySelector('#sfSearch')?.setAttribute('aria-expanded','false');}}});

els.storefrontRoot.addEventListener('submit', async event => {
  event.preventDefault();
  const sf=state.storefront;
  if(event.target.dataset.sfForm==='deck-goal'){sf.deckGoal=new FormData(event.target).get('goal')?.toString().trim()||'Build a balanced Hapa capability circuit';localStorage.setItem('hapaCatalogCapabilityDeckGoal.v1',sf.deckGoal);sf.message='Capability goal updated locally; Deck composition and source records are unchanged.';renderStorefront();return;}
  if(event.target.dataset.sfForm==='outcome-annotation'){const note=new FormData(event.target).get('note')?.toString().trim();if(!note)return;recordMerchandisingEvent('learning_annotation','merchandising_learning',sf.outcomeSelectedId||'cockpit','shelf',{note,truth_class:'human_local_annotation'});await new Promise(resolve=>setTimeout(resolve,40));sf.message='Local learning annotation saved without a causal claim or source write.';return await openStorefrontOutcomes();}
  if(event.target.dataset.sfForm==='deck-rename'){
    const deck=selectedNamedDeck(sf);
    const name=new FormData(event.target).get('name')?.toString().trim();
    if(!deck||!name)return;
    await runNamedDeckCommand({type:'rename',deck_id:deck.deck_id,name});
    sf.message='Deck renamed without changing its composition, source records, cart, or ownership.';
    await openStorefrontDeck();
    return;
  }
  if(event.target.dataset.sfForm==='search'){sf.query=new FormData(event.target).get('query')?.toString().trim()||'';recordMerchandisingEvent('search_reason_exposed','search_query','submitted','search',{reason:sf.query,truth_class:'buyer_local_query'});sf.screen='home';sf.offset=0;sf.catalog=null;updateStorefrontUrl({q:sf.query||null,offset:null,product:null});await loadStorefrontCatalog();return;}
  if(event.target.dataset.sfForm==='checkout'){const data=Object.fromEntries(new FormData(event.target));data.accepted_test_terms=new FormData(event.target).has('accepted_test_terms');const payload=await api('/v1/storefront/checkout',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,buyer:data})}).catch(error=>({ok:false,message:error.message}));if(payload.session)sf.session=payload;else await refreshStorefrontSession();sf.screen='checkout';sf.error=payload.message||'';renderStorefront();}
});

async function openStorefrontCompare(){const sf=state.storefront;await refreshStorefrontSession();sf.compareProducts=(await Promise.all((sf.session.session.compare_items||[]).map(productId=>api(`/v1/storefront/products/${encodeURIComponent(productId)}`).then(payload=>payload.product))));sf.screen='compare';updateStorefrontUrl({storefront:'compare',product:null});renderStorefront();}

async function openStorefrontDeck(){const sf=state.storefront;sf.deckPayload=await api(`/v1/storefront/decks?session_key=${encodeURIComponent(sf.sessionKey)}`);syncNamedDeckProjection(sf);if(sf.deck.length){const payload=await api('/v1/storefront/products/hydrate',{method:'POST',body:JSON.stringify({ids:sf.deck,session_key:sf.sessionKey})});sf.hydrated.deck=payload.products||[];}else sf.hydrated.deck=[];sf.screen='deck';updateStorefrontUrl({storefront:'deck',deck_id:sf.selectedDeckId||null,product:null});renderStorefront();}

async function hydrateStorefrontComposeCandidates(){const sf=state.storefront;if(sf.hydrated.equip.length)return;const queries=[['avatars',''],['nodes',''],['protocols',''],['quests_and_missions',''],['','skill'],['artifacts_and_world','item artifact relic equipment weapon'],['','scene world location'],['','tarot arcana'],['','hell week']];const pages=await Promise.all(queries.map(([category,query])=>{const params=new URLSearchParams({limit:'12',offset:'0',sort:'featured',session_key:sf.sessionKey});if(category)params.set('category',category);if(query)params.set('query',query);return api(`/v1/storefront/catalog?${params}`).catch(()=>({products:[]}));}));const merged=[...(sf.catalog?.products||[]),...(sf.recommendations||[]),...pages.flatMap(page=>page.products||[])];sf.hydrated.equip=merged.filter((card,index,all)=>card?.product_id&&all.findIndex(item=>item.product_id===card.product_id)===index);const avatar=sf.hydrated.equip.find(card=>storefrontCompareForm(card)==='avatar');if(!sf.equipAvatarId&&avatar)sf.equipAvatarId=avatar.product_id;}
async function openStorefrontEquip(){const sf=state.storefront;await hydrateStorefrontComposeCandidates();sf.screen='equip';updateStorefrontUrl({storefront:'equip',product:null});renderStorefront();}
async function openStorefrontRecipes(){const sf=state.storefront;await hydrateStorefrontComposeCandidates();sf.screen='recipes';updateStorefrontUrl({storefront:'recipes',product:null});renderStorefront();}
async function prepareStorefrontBuildComparator(){const sf=state.storefront;await hydrateStorefrontComposeCandidates();sf.deckPayload=sf.deckPayload||await api(`/v1/storefront/decks?session_key=${encodeURIComponent(sf.sessionKey)}`);const pair=storefrontBuildPair(sf),ids=[...new Set([...pair.left.members,...pair.right.members].map(member=>member.card_id).filter(Boolean))];if(ids.length){const payload=await api('/v1/storefront/products/hydrate',{method:'POST',body:JSON.stringify({ids,session_key:sf.sessionKey})});const merged=[...(sf.hydrated.buildCompare||[]),...(payload.products||[]),...(sf.hydrated.equip||[])];sf.hydrated.buildCompare=merged.filter((product,index,all)=>all.findIndex(item=>item.product_id===product.product_id)===index)}const model=storefrontBuildComparatorModel(sf);sf.buildCompareSelectedLines=model.cartLines.map(line=>line.line_id);}
async function openStorefrontBuildCompare(){const sf=state.storefront;await prepareStorefrontBuildComparator();sf.screen='build-compare';updateStorefrontUrl({storefront:'build-compare',product:null});renderStorefront();}
async function openStorefrontOwned(){const sf=state.storefront,proposalIds=sf.equipPlacements.map(row=>row.card_id).join(','),vault=await api(`/v1/storefront/owned?session_key=${encodeURIComponent(sf.sessionKey)}&equipped_proposal_ids=${encodeURIComponent(proposalIds)}`);sf.ownedVault=vault;sf.hydrated.owned=(vault.items||[]).map(item=>item.product).filter(Boolean);if(!sf.ownedSelectedId||!vault.items.some(item=>item.product_id===sf.ownedSelectedId))sf.ownedSelectedId=vault.items[0]?.product_id||'';sf.screen='owned';updateStorefrontUrl({storefront:'owned',product:null});renderStorefront();}
let storefrontRevealTimer;
let storefrontConvergenceTimer;
function scheduleStorefrontReveal(){clearTimeout(storefrontRevealTimer);const sf=state.storefront,reveal=sf.sourceReveals?.reveals?.find(row=>row.reveal_id===sf.revealSelectedId);if(!sf.revealPlaying||sf.screen!=='reveals'||!reveal)return;storefrontRevealTimer=setTimeout(()=>{if(!sf.revealPlaying||sf.screen!=='reveals')return;if(sf.revealStep>=reveal.steps.length-1){sf.revealPlaying=false;renderStorefront();return;}sf.revealStep+=1;renderStorefront();scheduleStorefrontReveal();},520);}
function scheduleStorefrontConvergence(){clearTimeout(storefrontConvergenceTimer);const sf=state.storefront,portal=sf.convergencePortal;if(!sf.convergencePlaying||sf.screen!=='convergence'||!portal)return;storefrontConvergenceTimer=setTimeout(()=>{if(!sf.convergencePlaying||sf.screen!=='convergence')return;if(sf.convergenceStep>=portal.steps.length-1){sf.convergencePlaying=false;renderStorefront();return;}sf.convergenceStep+=1;renderStorefront();scheduleStorefrontConvergence();},620);}
async function loadStorefrontStargateConvergencePortal(cardId=state.storefront.convergenceCardId,revision=state.storefront.convergenceRevision){const sf=state.storefront;if(!cardId){sf.convergencePortal={ok:false,message:'A stable Stargate Context Card identity is required.'};sf.convergenceLoading=false;renderStorefront();return;}sf.convergenceLoading=true;try{const query=revision?`?expected_revision=${encodeURIComponent(revision)}`:'';sf.convergencePortal=await api(`/v1/overwind/cards/${encodeURIComponent(cardId)}/convergence-portal${query}`);sf.convergenceCardId=cardId;sf.convergenceRevision=Number(sf.convergencePortal.identity?.revision||revision||0);sf.convergenceStep=0;sf.convergencePlaying=false;sf.convergenceView='dossier';sf.error='';updateStorefrontUrl({storefront:'convergence',stargate:cardId,revision:sf.convergenceRevision||null,product:null});}catch(error){sf.convergencePortal={ok:false,message:error.message};}finally{sf.convergenceLoading=false;renderStorefront();}}
async function openStorefrontSourceReveals(){const sf=state.storefront;if(!sf.sourceReveals)sf.sourceReveals=await api('/v1/storefront/source-reveals');const ids=sf.sourceReveals.reveals.map(row=>row.identity.id);const hydrated=await api('/v1/storefront/products/hydrate',{method:'POST',body:JSON.stringify({ids,session_key:sf.sessionKey})}).catch(()=>({products:[]}));sf.hydrated.reveal=hydrated.products||[];sf.screen='reveals';updateStorefrontUrl({storefront:'reveals',product:null});renderStorefront();}
async function openStorefrontOutcomes(){const sf=state.storefront,params=new URLSearchParams(sf.outcomeFilter);sf.merchandisingOutcomes=await api(`/v1/storefront/merchandising-outcomes?${params}`);if(!sf.outcomeSelectedId)sf.outcomeSelectedId=sf.merchandisingOutcomes.events[0]?.id||'';sf.screen='outcomes';updateStorefrontUrl({storefront:'outcomes',product:null});renderStorefront();}

function recordStorefrontEvent(eventType,objectType,objectId,payload={}){api('/v1/storefront/events',{method:'POST',body:JSON.stringify({session_key:state.storefront.sessionKey,event_type:eventType,object_type:objectType,object_id:objectId,payload})}).catch(()=>{});}
const MERCH_STRATEGIES={source_universe:['source-universe-portals','1.0.0'],shelf:['storefront-home-curation','1.0.0'],recommendation:['deterministic-content-availability','1.0.0'],search:['relationship-aware-search','3.0.0'],relation:['true-lineage-atlas','1.0.0'],compare:['schema-aware-compare','1.0.0'],deck:['named-capability-deck','1.0.0'],equip:['avatar-equip-chamber','1.0.0'],recipe:['guided-starter-recipes','1.0.0'],owned:['owned-capability-vault','1.0.0'],cart:['exact-offer-cart-handoff','1.0.0']};
function recordMerchandisingEvent(eventType,objectType,objectId,strategyKey,payload={}){const[strategy_id,strategy_version]=MERCH_STRATEGIES[strategyKey]||['unattributed','unknown'];recordStorefrontEvent(eventType,objectType,objectId,{strategy_id,strategy_version,source_population:Number(state.storefront.catalog?.total||0),truth_class:'local_observation',...payload});}
function recordStorefrontMerchandisingImpressions(sf){if(sf.screen!=='home'||!sf.catalog)return;const population=Number(sf.catalog.total||0),universeKey=`universe:${sf.universe||'all'}:${population}`;if(!sf.outcomeImpressions.has(universeKey)){sf.outcomeImpressions.add(universeKey);recordMerchandisingEvent('source_universe_impression','source_universe',sf.universe||'all','source_universe',{source_family:sf.sourceFamily||sf.universe||'all',source_population:population,truth_class:'local_impression'})}for(const module of els.storefrontRoot.querySelectorAll('[data-home-module]')){const key=`shelf:${module.dataset.homeModule}:${population}`;if(sf.outcomeImpressions.has(key))continue;sf.outcomeImpressions.add(key);recordMerchandisingEvent('shelf_impression','merchandising_shelf',module.dataset.homeModule,'shelf',{module_id:module.dataset.homeModule,source_population:population,truth_class:'deterministic_merchandising_membership'})}}

function markStorefrontCartTriumph(productId){
  const buttons=[...els.storefrontRoot.querySelectorAll('[data-sf-add]')].filter(button=>button.dataset.sfAdd===productId);
  for(const button of buttons){
    const previous=button.textContent;
    button.dataset.state='triumphant';
    button.setAttribute('aria-label','Added to cart; availability revalidated');
    button.textContent='Added ✓';
    const surface=button.closest('.sf-product-card,.sf-buy,.sf-compare-table');
    if(surface)surface.dataset.state='triumphant';
    setTimeout(()=>{
      if(!button.isConnected)return;
      delete button.dataset.state;
      button.removeAttribute('aria-label');
      button.textContent=previous;
      if(surface?.isConnected)delete surface.dataset.state;
    },900);
  }
}

async function placeStorefrontOrder(){const sf=state.storefront;const scenario=els.storefrontRoot.querySelector('#sfPaymentScenario')?.value||'success';const buyer=sf.session.session.checkout.buyer;const key=sf.pendingOrderKey||`web-${crypto.randomUUID()}`;sf.pendingOrderKey=key;const payload=await api('/v1/storefront/orders',{method:'POST',body:JSON.stringify({session_key:sf.sessionKey,idempotency_key:key,buyer,payment_scenario:scenario})}).catch(error=>({ok:false,message:error.message}));if(!payload.ok){sf.error=payload.message||'Test order did not complete.';renderStorefront();return;}sf.pendingOrderKey='';sf.error='';sf.message='Test order completed. No external charge occurred.';sf.order=payload;sf.screen='order';await refreshStorefrontSession();renderStorefront();}

function updateStorefrontUrl(values={},push=false) { const url=new URL(location.href);url.searchParams.set('view','storefront');for(const [key,value] of Object.entries(values)){if(value==null||value==='')url.searchParams.delete(key);else url.searchParams.set(key,String(value));}history[push?'pushState':'replaceState']({view:'storefront',storefront:state.storefront.screen},'',url); }
function storefrontRoomKey(sf=state.storefront){const params=new URLSearchParams(location.search);return `universe:${sf.universe||''}:form:${params.get('form')||''}:set:${params.get('set')||''}:run:${params.get('run')||''}:scene:${params.get('scene')||''}`}
function rememberStorefrontRoom(selected=''){const sf=state.storefront;sf.roomMemory[storefrontRoomKey(sf)]={universe:sf.universe,query:sf.query,category:sf.category,sourceFamily:sf.sourceFamily,mediaType:sf.mediaType,stockState:sf.stockState,sort:sf.sort,offset:sf.offset,density:sf.roomDensity,mobileDensity:sf.mobileDensity,scrollY:Math.round(window.scrollY),selected:selected||sf.mobileSelectedProductId};localStorage.setItem(STOREFRONT_ROOM_MEMORY_KEY,JSON.stringify(sf.roomMemory));}
function restoreStorefrontRoom(){const sf=state.storefront,memory=sf.roomMemory[storefrontRoomKey(sf)];if(!memory){requestAnimationFrame(()=>els.storefrontRoot.querySelector('.sf-collection-room')?.scrollIntoView());return;}sf.roomDensity=memory.density||sf.roomDensity;sf.mobileDensity=memory.mobileDensity||sf.mobileDensity;sf.mobileSelectedProductId=memory.selected||sf.mobileSelectedProductId;requestAnimationFrame(()=>{scrollTo({top:Number(memory.scrollY||0),behavior:'auto'});const selected=memory.selected&&els.storefrontRoot.querySelector(`[data-product-id="${CSS.escape(memory.selected)}"]`);if(selected)selected.dataset.selected='true';});}
addEventListener('popstate',async()=>{if(state.view!=='storefront')return;const params=new URLSearchParams(location.search),sf=state.storefront;sf.universe=params.get('universe')||'';sf.query=params.get('q')||'';sf.category=params.get('category')||'';sf.sourceFamily=params.get('source_family')||'';sf.mediaType=params.get('mediaType')||'';sf.stockState=params.get('stockState')??'in_stock';sf.sort=params.get('sort')||'featured';sf.offset=Math.max(0,Number(params.get('offset')||0));sf.screen=params.get('storefront')||'home';sf.catalog=null;sf.product=null;if(sf.screen==='product'&&params.get('product'))await loadStorefrontProduct(params.get('product'));else{sf.screen='home';await loadStorefrontCatalog();restoreStorefrontRoom();}});

async function renderCardShop() {
  useListMode();
  els.runForecast.disabled = true;
  els.listTitle.textContent = 'Hapa Card Catalog';
  if (state.auth.status !== 'signed_in') {
    renderProtectedConnectionState();
    return;
  }
  if (!state.cardCatalog) {
    els.listMeta.textContent = 'Loading source-backed Card commerce';
    els.list.innerHTML = '<div class="card-shop-loading"><span></span><p>Resolving Cards, offers, parties, and typed media inventory…</p></div>';
    await loadCardCatalog({ render: false });
  }
  const data = state.cardCatalog || {};
  if (data.error) {
    els.listMeta.textContent = 'Unavailable';
    els.list.innerHTML = `<section class="card-shop-empty"><strong>Card catalog is offline</strong><p>${escapeHtml(data.error)}</p><button data-card-retry>Retry</button></section>`;
    els.list.querySelector('[data-card-retry]')?.addEventListener('click', () => { state.cardCatalog = null; renderCardShop(); });
    return;
  }
  const result = data.products || { items: [], facets: {}, total: 0 };
  const groups = Array.isArray(data.groups) ? data.groups : [];
  const quarantine = Array.isArray(data.quarantine) ? data.quarantine : [];
  const persisted = data.status?.persisted || {};
  const totals = data.inventory?.totals || {};
  els.listMeta.textContent = `${result.total || 0} products · ${persisted.offers || 0} offers · fixture prices`;
  els.list.innerHTML = `
    <section class="card-shop-hero">
      <div><span class="panel-kicker">The Hapa Protocol · source-backed catalog</span><h3>Cards as products. Media as inventory.</h3><p>Browse real Dev Proto and Avatar Builder Cards with taxonomy, multiple offers, explicit ownership, and typed media availability.</p></div>
      <div class="card-shop-actions"><button data-card-action="preview">Preview generation</button><button data-card-action="import">Import artifact</button><button class="primary" data-card-action="regenerate">Regenerate + import</button></div>
    </section>
    ${renderCardMultiverseCommandRibbon()}
    <section class="card-shop-metrics" aria-label="Card commerce metrics">
      ${cardMetric('Products', persisted.products || 0, '1 SKU per source Card')}
      ${cardMetric('Offers', persisted.offers || 0, 'individual + team')}
      ${cardMetric('Media units', totals.total || 0, `${totals.image || 0} image · ${totals.video || 0} video · ${totals.model || 0} model`)}
      ${cardMetric('Quarantine', quarantine.length, 'preserved, never silent')}
    </section>
    <section class="card-shop-controls" aria-label="Card catalog filters">
      ${cardSelect('source_family','Source',result.facets?.source_family || {})}
      ${cardSelect('category','Category',result.facets?.category || {})}
      ${cardSelect('media_type','Media',result.facets?.media_type || {})}
      ${cardSelect('stock_state','Availability',result.facets?.stock_state || {})}
      <select data-card-filter="group_id" aria-label="Collection"><option value="">All collections</option>${groups.filter(group => group.group_type === 'collection').map(group => `<option value="${escapeAttribute(group.id)}" ${state.cardCatalogFilters.group_id === group.id ? 'selected' : ''}>${escapeHtml(group.label)} (${Array.isArray(group.memberships) ? group.memberships.length : 0})</option>`).join('')}</select>
      <button data-card-clear>Clear filters</button>
    </section>
    ${renderCardCatalogOps({ ...data, quarantine })}
    <section class="card-product-grid multiverse-results" data-layout="${escapeAttribute(state.cardMultiverseView)}" aria-live="polite">
      ${renderCardMultiverseRepresentation(result.items)}
    </section>`;
  els.list.querySelectorAll('[data-card-filter]').forEach(control => control.addEventListener('change', async () => { state.cardCatalogFilters[control.dataset.cardFilter] = control.value; await loadCardCatalog(); }));
  els.list.querySelector('[data-card-clear]')?.addEventListener('click', async () => { state.cardCatalogFilters = { query: '', source_family: '', category: '', media_type: '', stock_state: '', group_id: '' }; els.searchInput.value = ''; await loadCardCatalog(); });
  els.list.querySelectorAll('[data-card-product]').forEach(card => card.addEventListener('click', async () => {
    if(card.dataset.multiverseCard)return;
    const payload = await api(`/v1/card-products/${encodeURIComponent(card.dataset.cardProduct)}`);
    renderCardProductInspector(payload.item);
    els.list.querySelectorAll('[data-card-product]').forEach(item => item.classList.toggle('selected', item === card));
  }));
  bindCardMultiverseRibbon();
  els.list.querySelectorAll('[data-card-action]').forEach(button => button.addEventListener('click', async () => runCardCatalogAction(button.dataset.cardAction, button)));
  if (!state.selectedCardProduct && result.items[0]) renderCardProductInspector(result.items[0]);
}

function renderCardMultiverseCommandRibbon(){const mv=state.cardMultiverse||{facets:{},total:0,items:[],static_truth:{}};const active=[...(state.cardCatalogFilters.query?[['q',state.cardCatalogFilters.query]]:[]),...Object.entries(state.cardMultiverseFilters).filter(([,value])=>value)];
  return `<section class="multiverse-command-ribbon" aria-label="Multiverse Command Ribbon"><header><div><span class="panel-kicker">MULTIVERSE COMMAND RIBBON · SOURCE AWARE</span><h3>Shareable context, reconciled truth.</h3></div><div class="multiverse-route-memory"><button data-multiverse-view="grid" aria-pressed="${state.cardMultiverseView==='grid'}">Grid</button><button data-multiverse-view="list" aria-pressed="${state.cardMultiverseView==='list'}">List</button><button data-multiverse-copy>Copy route</button></div></header><form data-multiverse-form><label class="multiverse-search"><span>Command search</span><input name="q" value="${escapeAttribute(state.cardCatalogFilters.query)}" placeholder="Card name, identity, semantic signal"></label>${CARD_MULTIVERSE_AXES.map(axis=>multiverseFacet(axis,mv.facets?.[axis])).join('')}<button type="submit" data-intent="primary">Commit facets</button><button type="reset">Clear</button></form><div class="multiverse-context-chips" aria-label="Active query context">${active.map(([key,value])=>`<button data-remove-multiverse="${escapeAttribute(key)}"><span>${escapeHtml(humanizeStorefront(key))}</span><strong>${escapeHtml(humanizeStorefront(value))}</strong><i aria-hidden="true">×</i></button>`).join('')||'<span>No facet constraints · complete known universe</span>'}</div><div class="multiverse-truth-strip"><strong>${Number(mv.total||0).toLocaleString()} matched Cards</strong><span>${Object.values(mv.facets||{}).every(facet=>facet.reconciled)?'✓ Reconciled counts':'! Partial counts'}</span><span>${escapeHtml(mv.truth_class||'truth pending')}</span><span>Static: ${escapeHtml(mv.static_truth?.mode||'read_only')}</span><span>External writes 0</span></div><nav class="multiverse-representations" role="tablist" aria-label="Card query representations">${['visual','narrative','table','json','explain'].map(view=>`<button role="tab" aria-selected="${state.cardMultiverseRepresentation===view}" data-multiverse-representation="${view}">${humanizeStorefront(view)}</button>`).join('')}</nav><details class="multiverse-state-lab"><summary>Absence and recovery states</summary><div>${['missing','not_applicable','unresolved','unauthorized','unsupported','stale','offline','mixed_truth'].map(value=>`<article><strong>${escapeHtml(humanizeStorefront(value))}</strong><span>${escapeHtml(multiverseStateCopy(value))}</span></article>`).join('')}</div></details></section>`;}

function multiverseFacet(axis,facet={values:{},states:{}}){const current=state.cardMultiverseFilters[axis]||'';const values=Object.entries(facet.values||{}).slice(0,50);const states=Object.entries(facet.states||{});return `<label><span>${escapeHtml(humanizeStorefront(axis))}</span><select name="${escapeAttribute(axis)}"><option value="">All · ${Number(facet.total_items||0).toLocaleString()}</option>${values.map(([value,count])=>`<option value="${escapeAttribute(value)}" ${current===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} · ${count}</option>`).join('')}${states.map(([value,count])=>`<option value="${escapeAttribute(value)}" ${current===value?'selected':''}>${escapeHtml(humanizeStorefront(value))} · ${count}</option>`).join('')}</select></label>`;}
function multiverseStateCopy(value){return {missing:'No source fact was supplied; absence is visible.',not_applicable:'This axis does not apply to the Card form.',unresolved:'A referenced identity or edge has not reconciled.',unauthorized:'The value is absent from payload and accessibility tree.',unsupported:'The provider contract does not support this axis.',stale:'Last-known-good results remain timestamped and labeled.',offline:'Local read-only truth stays available; dynamic actions disable.',mixed_truth:'Each source fact retains its own truth label.'}[value];}

function renderCardMultiverseRepresentation(fallback=[]){const mv=state.cardMultiverse;const items=mv?.items||[];if(!mv)return '<div class="card-shop-loading"><span></span><p>Resolving the Card Multiverse…</p></div>';if(!items.length)return '<div class="card-shop-empty"><strong>No Cards match this exact context.</strong><p>Missing, unresolved, unauthorized, unsupported, and not-applicable are separate searchable states. Remove one facet to widen the universe.</p><button data-multiverse-clear>Clear command ribbon</button></div>';const selected=mv.selected||items[0];
  if(state.cardMultiverseRepresentation==='narrative')return `<article class="multiverse-narrative"><span class="panel-kicker">NARRATIVE VIEW</span><h3>${escapeHtml(selected.title)}</h3><p>${escapeHtml(selected.description||'No buyer-safe description supplied.')}</p><p>This ${escapeHtml(selected.query_axes.semantic_type.join(', '))} comes from ${escapeHtml(selected.query_axes.source.join(', '))}; commerce behavior is ${escapeHtml(selected.static_behavior)}. Missing axes remain explicit rather than inferred.</p></article>`;
  if(state.cardMultiverseRepresentation==='table'){const productById=new Map(fallback.map(product=>[product.product_id,product]));return `<div class="multiverse-table" role="region" aria-label="Complete Card query table" tabindex="0"><table><thead><tr><th>Card</th>${CARD_MULTIVERSE_AXES.map(axis=>`<th>${escapeHtml(humanizeStorefront(axis))}</th>`).join('')}</tr></thead><tbody>${items.slice(0,100).map(card=>{const product=productById.get(card.id)||{name:card.title,product_id:card.id};return `<tr data-multiverse-card="${escapeAttribute(card.id)}"><th>${operatorProductIdentity(product,{title:card.title,subtitle:product.sku||card.id,size:'compact'})}</th>${CARD_MULTIVERSE_AXES.map(axis=>`<td>${escapeHtml(card.query_axes[axis].join(' · '))}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div>`;}
  if(state.cardMultiverseRepresentation==='json')return `<pre class="multiverse-json">${escapeHtml(JSON.stringify({contract:mv.contract,query:mv.query,canonical_href:mv.canonical_href,total:mv.total,facets:mv.facets,selected:mv.selected,static_truth:mv.static_truth},null,2))}</pre>`;
  if(state.cardMultiverseRepresentation==='explain')return `<article class="multiverse-explain"><span class="panel-kicker">EXPLAIN VIEW</span><h3>Why these ${mv.total.toLocaleString()} Cards?</h3><p>All active axes are ANDed; multi-values within one axis are ORed. Counts reconcile against the filtered result set. Title similarity never creates lineage, and static behavior never creates checkout, equip, or canon authority.</p><dl><div><dt>Canonical route</dt><dd><code>${escapeHtml(mv.canonical_href)}</code></dd></div><div><dt>Selection state</dt><dd>${escapeHtml(mv.selection_state)}</dd></div><div><dt>Truth</dt><dd>${escapeHtml(mv.truth_class)}</dd></div><div><dt>Static behavior</dt><dd>${Object.entries(mv.static_truth).map(([key,value])=>`${escapeHtml(key)}: ${escapeHtml(value)}`).join('<br>')}</dd></div></dl></article>`;
  const productById=new Map(fallback.map(product=>[product.product_id,product]));
  return items.slice(0,60).map(card=>{const product=productById.get(card.id)||{name:card.title,product_id:card.id,taxonomy:{source_family:card.query_axes.source[0]}};const source=card.query_axes.source.join(' · '),stableId=product.sku||card.id;return `<button class="multiverse-card ${mv.selected?.id===card.id?'selected':''}" data-multiverse-card="${escapeAttribute(card.id)}" aria-label="Inspect ${escapeAttribute(card.title)} · ${escapeAttribute(source)} · ${escapeAttribute(stableId)}" ${product?.sku?`data-card-product="${escapeAttribute(product.sku)}"`:''}><span class="multiverse-source">${escapeHtml(source)}</span>${operatorProductIdentity(product,{title:card.title,subtitle:stableId,size:'card'})}<p>${escapeHtml(card.description||'Source-aware Card record')}</p><div class="multiverse-card-facets">${['semantic_type','canon','formation','commerce_state'].map(axis=>`<em data-state="${escapeAttribute(card.query_axes[axis][0].replace('@',''))}">${escapeHtml(humanizeStorefront(card.query_axes[axis][0]))}</em>`).join('')}</div><footer><span>${escapeHtml(card.static_behavior)}</span><b>${Number(card.inventory?.total||0).toLocaleString()} media</b></footer></button>`;}).join('');}

function bindCardMultiverseRibbon(){const form=els.list.querySelector('[data-multiverse-form]');form?.addEventListener('submit',async event=>{event.preventDefault();const values=Object.fromEntries(new FormData(form));state.cardCatalogFilters.query=values.q||'';for(const axis of CARD_MULTIVERSE_AXES)state.cardMultiverseFilters[axis]=values[axis]||'';updateCardMultiverseUrl();state.cardCatalog=null;await loadCardCatalog();});form?.addEventListener('reset',async event=>{event.preventDefault();await clearCardMultiverse();});
  els.list.querySelectorAll('[data-remove-multiverse]').forEach(button=>button.addEventListener('click',async()=>{const key=button.dataset.removeMultiverse;if(key==='q')state.cardCatalogFilters.query='';else state.cardMultiverseFilters[key]='';updateCardMultiverseUrl();state.cardCatalog=null;await loadCardCatalog();}));
  els.list.querySelectorAll('[data-multiverse-view]').forEach(button=>button.addEventListener('click',async()=>{state.cardMultiverseView=button.dataset.multiverseView;updateCardMultiverseUrl();state.cardCatalog=null;await loadCardCatalog();}));
  els.list.querySelectorAll('[data-multiverse-representation]').forEach(button=>button.addEventListener('click',()=>{state.cardMultiverseRepresentation=button.dataset.multiverseRepresentation;renderCardShop();}));
  els.list.querySelectorAll('[data-multiverse-card]').forEach(card=>card.addEventListener('click',async()=>{const id=card.dataset.multiverseCard;const url=new URL(location.href);url.searchParams.set('selected_card',id);history.replaceState({},'',url);state.cardMultiverse.selected=state.cardMultiverse.items.find(item=>item.id===id)||null;renderMultiverseInspector(state.cardMultiverse.selected);els.list.querySelectorAll('[data-multiverse-card]').forEach(item=>item.classList.toggle('selected',item===card));requestAnimationFrame(()=>els.inspectorBody.querySelector('.multiverse-dossier')?.focus());}));
  els.list.querySelector('[data-multiverse-copy]')?.addEventListener('click',async()=>{await navigator.clipboard?.writeText(location.href);els.asyncStatus.textContent='Canonical Card Multiverse route copied.';});els.list.querySelector('[data-multiverse-clear]')?.addEventListener('click',clearCardMultiverse);
  if(state.cardMultiverse?.selected)renderMultiverseInspector(state.cardMultiverse.selected);
}
async function clearCardMultiverse(){state.cardCatalogFilters.query='';state.cardMultiverseFilters=Object.fromEntries(CARD_MULTIVERSE_AXES.map(axis=>[axis,'']));updateCardMultiverseUrl();state.cardCatalog=null;await loadCardCatalog();}
function updateCardMultiverseUrl(){const url=new URL(location.href);url.searchParams.set('view','cardshop');state.cardCatalogFilters.query?url.searchParams.set('q',state.cardCatalogFilters.query):url.searchParams.delete('q');for(const axis of CARD_MULTIVERSE_AXES)state.cardMultiverseFilters[axis]?url.searchParams.set(axis,state.cardMultiverseFilters[axis]):url.searchParams.delete(axis);url.searchParams.set('card_view',state.cardMultiverseView);url.searchParams.delete('selected_card');history.replaceState({view:'cardshop'},'',url);}
function renderMultiverseInspector(card){if(!card){els.inspectorBody.innerHTML='<p class="empty">Select a Card result.</p>';return;}const product=state.cardCatalog?.products?.items?.find(item=>item.product_id===card.id)||{name:card.title,product_id:card.id,taxonomy:{source_family:card.query_axes.source[0]}};els.inspectorBody.innerHTML=`<section class="multiverse-dossier" tabindex="-1"><span class="panel-kicker">RESIDENT SELECTION DOCK</span><div class="product-identity-hero">${operatorProductIdentity(product,{title:card.title,subtitle:product.sku||card.id,size:'inspector',titleTag:'h3'})}</div><p>${escapeHtml(card.description||'No buyer-safe description supplied.')}</p><div class="multiverse-axis-grid">${CARD_MULTIVERSE_AXES.map(axis=>`<article><span>${escapeHtml(humanizeStorefront(axis))}</span><strong>${escapeHtml(card.query_axes[axis].join(' · '))}</strong></article>`).join('')}</div><p>Static behavior: <strong>${escapeHtml(card.static_behavior)}</strong>. Selection changes no permission, truth, commerce, canon, or authority.</p><details><summary>Explain record</summary><pre>${escapeHtml(JSON.stringify(card,null,2))}</pre></details></section>`;}

function renderCardCatalogOps(data) {
  const status=data.status||{}, snapshots=Array.isArray(status.source_snapshots)?status.source_snapshots:[], quarantine=Array.isArray(data.quarantine)?data.quarantine:[], validation=status.validation||{}, receipt=status.last_import_receipt;
  return `<details class="card-ops-console"><summary><span>Catalog generation + quality</span><strong>${validation.ok?'validated':'attention'} · ${snapshots.length} sources · ${quarantine.length} quarantine</strong></summary>
    <div class="card-ops-grid">
      ${snapshots.map(source=>`<article><span>${escapeHtml(source.source_family.replaceAll('_',' '))}</span><strong>${Number(source.product_count).toLocaleString()} Cards · ${Number(source.media_count).toLocaleString()} media</strong><code>${escapeHtml((source.source_fingerprint||'no fingerprint').slice(0,20))}…</code></article>`).join('')||'<article><span>Source snapshots</span><strong>Import to persist fingerprints</strong></article>'}
      <article><span>Artifact validation</span><strong>${validation.ok?'All invariants pass':'Not validated'}</strong><code>${status.manifest?.artifacts?.length||0} hashed artifacts</code></article>
      <article><span>Latest receipt</span><strong>${receipt?escapeHtml(receipt.created_at):'No committed import'}</strong><code>${receipt?escapeHtml(receipt.actor):'Preview remains available'}</code></article>
    </div>
    <div class="card-quarantine-list">${quarantine.map(item=>`<span><strong>${escapeHtml(item.media_type||'media')}</strong> ${escapeHtml(item.source_media_id)} · ${escapeHtml(item.reason_code)} · ${escapeHtml(item.suggested_remediation||'review source')}</span>`).join('')||'<span class="quiet-success">No quarantined media.</span>'}</div>
    <p class="truth-boundary">Source facts, generated fixture terms, persisted projections, and failures remain separately labeled. No source repository writes.</p>
  </details>`;
}

function cardMetric(label, value, note) {
  return `<article><span>${escapeHtml(label)}</span><strong>${Number(value || 0).toLocaleString()}</strong><small>${escapeHtml(note)}</small></article>`;
}

function cardSelect(key, label, values) {
  return `<select data-card-filter="${key}" aria-label="${escapeAttribute(label)}"><option value="">All ${escapeHtml(label.toLowerCase())}</option>${Object.entries(values).sort((a,b)=>a[0].localeCompare(b[0])).map(([value,count])=>`<option value="${escapeAttribute(value)}" ${state.cardCatalogFilters[key] === value ? 'selected' : ''}>${escapeHtml(value.replaceAll('_',' '))} (${count})</option>`).join('')}</select>`;
}

function renderCardProductTile(item) {
  const source = item.taxonomy.source_family === 'hapa_avatar_builder' ? 'Avatar Builder' : 'Dev Proto';
  const price = item.offer_summary.min_price_minor == null ? 'No offer' : formatMinor(item.offer_summary.min_price_minor);
  return `<button class="card-product-tile source-${escapeAttribute(item.taxonomy.source_family)}" data-card-product="${escapeAttribute(item.sku)}" aria-label="Inspect ${escapeAttribute(item.name)} · ${escapeAttribute(source)} · ${escapeAttribute(item.sku)}">
    <span class="card-source">${escapeHtml(source)}</span><span class="card-stock ${item.stock_state}">${item.inventory.total} media</span>
    ${operatorProductIdentity(item,{title:item.name,subtitle:item.sku,size:'card'})}
    <p>${escapeHtml(item.description || 'Source-backed Hapa Card catalog item.')}</p>
    <div class="card-media-badges"><span>◫ ${item.inventory.image}</span><span>▶ ${item.inventory.video}</span><span>◇ ${item.inventory.model}</span></div>
    <footer><span>${escapeHtml(item.taxonomy.primary_category.replaceAll('_',' '))}</span><strong>${price}</strong></footer>
  </button>`;
}

function renderCardProductInspector(item) {
  state.selectedCardProduct = item;
  const roleNames = { brand:'Brand', manufacturer:'Manufacturer', distributor:'Distributor', seller:'Seller' };
  els.inspectorBody.innerHTML = `<div class="card-detail">
    <span class="panel-kicker">${escapeHtml(item.taxonomy.source_family.replaceAll('_',' '))} · source backed</span>
    <div class="product-identity-hero">${operatorProductIdentity(item,{title:item.name,subtitle:item.sku,size:'inspector',titleTag:'h3'})}</div>
    <p>${escapeHtml(item.description || 'No description supplied.')}</p>
    <div class="card-detail-inventory">${Object.entries(item.inventory).map(([type,count])=>`<span><small>${escapeHtml(type)}</small><strong>${count}</strong></span>`).join('')}</div>
    <div class="section"><h3>Offers <em>fixture reference</em></h3>${item.offers.map(offer=>`<article class="offer-card"><div><strong>${escapeHtml(offer.offer_type.replaceAll('_',' '))}</strong><span>${formatMinor(offer.price.amount_minor)} · ${offer.license_terms.seat_count} seat${offer.license_terms.seat_count===1?'':'s'}</span></div><small>${escapeHtml(offer.price.truth_status)} · shared ${offer.inventory.pool_id}</small><dl>${Object.entries(offer.parties).map(([role,entity])=>`<div><dt>${roleNames[role]}</dt><dd>${escapeHtml(entity === 'entity:the-hapa-protocol' ? 'The Hapa Protocol' : entity)}</dd></div>`).join('')}</dl></article>`).join('')}</div>
    <div class="section"><h3>Taxonomy + collections</h3>${renderTags([item.taxonomy.primary_category,...(item.taxonomy.topics||[]).slice(0,8),...item.groups.slice(0,8).map(group=>group.label)])}</div>
    <div class="section"><h3>Ownership + provenance</h3><p>Rights owner: <strong>The Hapa Protocol</strong></p><p class="empty">${escapeHtml(item.provenance.source_path || '')}</p><span class="truth-boundary">Product/media truth: source backed · price truth: fixture reference</span></div>
  </div>`;
}

async function runCardCatalogAction(action, button) {
  button.disabled = true;
  try {
    const payload = action === 'preview'
      ? await api('/v1/card-catalog/generate',{method:'POST',body:JSON.stringify({commit:false,actor:'web-ui'})})
      : action === 'import'
        ? await api('/v1/card-catalog/import',{method:'POST',body:JSON.stringify({dry_run:false,actor:'web-ui'})})
        : await api('/v1/card-catalog/generate',{method:'POST',body:JSON.stringify({commit:true,actor:'web-ui'})});
    await loadCardCatalog({render:false});
    renderCardShop();
    renderObjectInspector(action === 'preview' ? 'Generation preview' : 'Catalog operation receipt', payload);
  } catch (error) { renderObjectInspector('Card catalog operation error',{ok:false,message:error.message}); }
  finally { button.disabled = false; }
}

function formatMinor(amountMinor, currency = 'USD') {
  return new Intl.NumberFormat('en-US',{style:'currency',currency}).format(Number(amountMinor || 0)/100);
}

async function renderAgents() {
  useListMode();
  els.listTitle.textContent = 'Agent Network';
  els.listMeta.textContent = 'Resolving Operator Shells and business scopes';
  try {
    const [contract, shellPayload, scopePayload, lattice, commercial, inventory, authority, budgets, signalDeliveries, autonomyPrograms, autonomyRuns, marketBriefings, shellForecasts, shellOpportunities, shellBacktests, actionContracts, actionRuns, actionReceipts, inventoryPlans, proposalPacks, councils, councilSessions, allocationScenarios, outcomes, scorecards, autonomyEvaluations, dailyBriefs, actionInbox, digests, adapterProfiles, logisticsExceptions, sourcingEvents, marketplaceInstalls, a2aTasks, federationTenants, federationArtifacts, federationBudgets, federationActions, agentCosts, economicScorecards, agentRetirements, lovableContract, identityMap, onboardingPlans, operatingRooms, decisionRooms, spendCockpit, sandboxScenarios, outcomeStories] = await Promise.all([
      api('/v1/operator-shells/contract'),
      api('/v1/operator-shells?limit=200'),
      api('/v1/business-scopes?active=true&limit=500'),
      api('/v1/operator-shells/lattice'),
      api('/v1/commercial-records?limit=500'),
      api('/v1/inventory/positions?limit=500'),
      api('/v1/agent-authority/rules?limit=500'),
      api('/v1/agent-budgets?limit=500'),
      api('/v1/signal-deliveries?limit=500'),
      api('/v1/autonomy/programs?limit=500'),
      api('/v1/autonomy/replays?limit=500'),
      api('/v1/market-briefings'),
      api('/v1/shell-forecasts?limit=500'),
      api('/v1/shell-opportunities?limit=500'),
      api('/v1/shell-forecast-backtests?limit=500'),
      api('/v1/action-contracts?limit=500'),
      api('/v1/action-runs?limit=500'),
      api('/v1/action-receipts?limit=500'),
      api('/v1/inventory-purchase-plans?limit=500'),
      api('/v1/commercial-proposal-packs?limit=500'),
      api('/v1/agent-councils?limit=500'),
      api('/v1/agent-council-sessions?limit=500'),
      api('/v1/capital-allocation/scenarios?limit=500'),
      api('/v1/outcomes?limit=500'),
      api('/v1/agent-scorecards?limit=500'),
      api('/v1/earned-autonomy/evaluations?limit=500'),
      api('/v1/agent-daily-briefs?limit=500'),
      api('/v1/action-inbox?limit=500'),
      api('/v1/agent-digests?limit=500'),
      api('/v1/retail-adapters/profiles'),
      api('/v1/logistics-exceptions'),
      api('/v1/sourcing/events'),
      api('/v1/shell-marketplace/installs'),
      api('/v1/a2a/tasks', { headers: { 'A2A-Version': '1.0' } }),
      api('/v1/federation/tenants'),
      api('/v1/federation/artifacts'),
      api('/v1/federation/budgets'),
      api('/v1/federation/actions'),
      api('/v1/agent-economics/costs'),
      api('/v1/agent-economics/scorecards'),
      api('/v1/agent-economics/retirements'),
      api('/v1/lovable-workspaces/contract'),
      api('/v1/agent-identity-scope-map'),
      api('/v1/onboarding/plans'),
      api('/v1/agent-operating-rooms'),
      api('/v1/council-decision-rooms'),
      api('/v1/budget-spend-cockpit'),
      api('/v1/scenario-sandbox'),
      api('/v1/business-outcome-stories')
    ]);
    const shells = shellPayload.shells || [];
    const scopes = scopePayload.scopes || [];
    state.agentNetwork = { contract, shells, scopes, lattice, commercial, inventory, authority, budgets, signalDeliveries, autonomyPrograms, autonomyRuns, marketBriefings, shellForecasts, shellOpportunities, shellBacktests, actionContracts, actionRuns, actionReceipts, inventoryPlans, proposalPacks, councils, councilSessions, allocationScenarios, outcomes, scorecards, autonomyEvaluations, dailyBriefs, actionInbox, digests, adapterProfiles, logisticsExceptions, sourcingEvents, marketplaceInstalls, a2aTasks, federationTenants, federationArtifacts, federationBudgets, federationActions, agentCosts, economicScorecards, agentRetirements, lovableContract, identityMap, onboardingPlans, operatingRooms, decisionRooms, spendCockpit, sandboxScenarios, outcomeStories };
    const dimensions = new Set(scopes.map(scope => scope.dimension));
    const agentClusters = [...new Set((identityMap.cards || []).flatMap(agentScopeDimensions))].sort();
    els.listMeta.textContent = `${shells.length} Shells / ${scopes.length} active scopes / ${dimensions.size} dimensions`;
    els.list.innerHTML = `
      <section class="operator-strip" aria-label="Agent network summary">
        <div class="telemetry-card"><span>Operator Shells</span><strong>${shells.length}</strong></div>
        <div class="telemetry-card"><span>Active scopes</span><strong>${scopes.length}</strong></div>
        <div class="telemetry-card"><span>Dimensions</span><strong>${dimensions.size}</strong></div>
        <div class="telemetry-card"><span>Ranked opportunities</span><strong>${(shellOpportunities.opportunities || []).length}</strong></div>
        <div class="telemetry-card"><span>Adapter packs</span><strong>${(adapterProfiles.profiles || []).length}</strong></div>
        <div class="telemetry-card"><span>A2A tasks</span><strong>${(a2aTasks.tasks || []).length}</strong></div>
        <div class="telemetry-card"><span>Partner tenants</span><strong>${(federationTenants.tenants || []).length}</strong></div>
        <div class="telemetry-card"><span>Economic flags</span><strong>${(economicScorecards.scorecards || []).reduce((total,card)=>total+card.flags.length,0)}</strong></div>
      </section>
      ${renderLovableWorkspaceDeck()}
      <section class="constellation-controls" aria-label="Agent constellation clustering and accessible register">
        <div>
          <span class="operator-label">Named management constellation</span>
          <strong>${(identityMap.cards || []).length} identities · ${agentClusters.length} scope clusters</strong>
        </div>
        <label>Cluster
          <select class="hapa-select" data-agent-cluster aria-label="Filter agent identities by management sphere">
            <option value="">All spheres</option>
            ${agentClusters.map(cluster => `<option value="${escapeAttribute(cluster)}">${escapeHtml(cluster.replaceAll('_', ' '))}</option>`).join('')}
          </select>
        </label>
        <details class="agent-register">
          <summary class="hapa-btn">Accessible list twin</summary>
          <div class="agent-register-scroll">
            <table>
              <caption>Named agents, management spheres, state, priority, load, authority, confidence, capital, and current action</caption>
              <thead><tr><th>Identity</th><th>Sphere</th><th>State</th><th>Priority</th><th>Load</th><th>Authority</th><th>Confidence</th><th>Capital</th><th>Current action</th></tr></thead>
              <tbody>${(identityMap.cards || []).map(card => `<tr data-agent-register="${escapeAttribute(agentScopeDimensions(card).join(' '))}"><th>${escapeHtml(card.name)}</th><td>${escapeHtml(card.scope.intersection_key || 'portfolio:*')}</td><td>${escapeHtml(card.status)}</td><td>${escapeHtml(card.priority)}</td><td>${card.current_action ? '1 active' : 'monitoring'}</td><td>${card.authority.length} rules</td><td>${Math.round(card.confidence * 100)}%</td><td>${formatMoney(card.budget.remaining)} remaining</td><td>${escapeHtml(card.current_action?.action_type || 'Watching the market')}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </details>
      </section>
      <section class="agent-card-grid" aria-label="Accountable agent identity cards">
      ${(identityMap.cards || []).map(card => `
        <article class="agent-identity-card hapa-card priority-${escapeAttribute(card.visual.intensity)} activity-${escapeAttribute(card.visual.motion)}" data-card-type="agent" data-state="${escapeAttribute(card.status)}" data-priority="${escapeAttribute(card.priority)}" data-granularity="management-sphere" data-agent-clusters="${escapeAttribute(agentScopeDimensions(card).join(' '))}" data-shell-id="${escapeAttribute(card.id)}" style="--agent-hue:${card.visual.hue}" tabindex="0" role="button" aria-label="${escapeAttribute(card.visual.accessible_label)}">
          <div>
            <span class="agent-orbit" aria-hidden="true"></span>
            <strong>${escapeHtml(card.name)}</strong>
            <small>${escapeHtml(card.archetype)} · ${escapeHtml(card.scope.intersection_key || 'scope resolving')}</small>
            <p>${escapeHtml(card.mandate)}</p>
            <div class="agent-card-metrics"><span>${Math.round(card.confidence * 100)}% confidence</span><span>${formatMoney(card.budget.remaining)} remaining</span></div>
          </div>
          <div class="agent-card-state"><span class="badge">${escapeHtml(card.status)}</span><span class="priority-label">${escapeHtml(card.priority)} priority</span><small>${escapeHtml(card.current_action?.action_type || 'Watching the market')}</small></div>
        </article>
      `).join('')}</section>${shells.length ? '' : `
        <div class="section empty-state-card">
          <h3>Build the first agent team</h3>
          <p class="empty">Create a portfolio Shell, then add the highest-value geography, product, and brand specialists. Sparse coverage is intentional.</p>
          <div class="tag-row">${contract.scope_dimensions.map(value => `<span class="tag">${escapeHtml(value.replace(/_/g, ' '))}</span>`).join('')}</div>
          <button data-seed-agent-demo>Meet the Northstar demo team</button>
        </div>
      `}
    `;
    const seedButton = els.list.querySelector('[data-seed-agent-demo]');
    if (seedButton) seedButton.addEventListener('click', async () => {
      seedButton.disabled = true;
      seedButton.textContent = 'Building the team…';
      try {
        const payload = await api('/v1/demo/agent-native/seed', {
          method: 'POST',
          body: JSON.stringify({ actor: 'web-ui', catalog_limit: 36 })
        });
        await refreshAll();
        state.view = 'agents';
        setActiveNav('agents');
        await renderAgents();
        renderObjectInspector('Northstar Outfitters fixture', payload);
      } catch (error) {
        seedButton.disabled = false;
        seedButton.textContent = 'Meet the Northstar demo team';
        renderObjectInspector('Demo seed error', { ok: false, message: error.message });
      }
    });
    bindLovableWorkspaceControls();
    els.list.querySelector('[data-agent-cluster]')?.addEventListener('change', event => {
      const cluster = event.currentTarget.value;
      els.list.querySelectorAll('[data-agent-clusters], [data-agent-register]').forEach(item => {
        item.hidden = Boolean(cluster) && !item.getAttribute(item.matches('tr') ? 'data-agent-register' : 'data-agent-clusters').split(' ').includes(cluster);
      });
    });
    els.list.querySelectorAll('[data-shell-id]').forEach(row => {
      const inspect = async () => {
        const payload = await api(`/v1/operator-shells/${encodeURIComponent(row.dataset.shellId)}`);
        renderAgentInspector(payload);
      };
      row.addEventListener('click', inspect);
      row.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); inspect(); } });
    });
    if (shells.length) {
      const payload = await api(`/v1/operator-shells/${encodeURIComponent(shells[0].id)}`);
      renderAgentInspector(payload);
    } else {
      renderAgentContractInspector(contract);
    }
  } catch (error) {
    els.listMeta.textContent = 'Unavailable';
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  }
}

function agentScopeDimensions(card) {
  const values = (card.scope?.scopes || []).map(scope => scope.dimension).filter(Boolean);
  return [...new Set(values.length ? values : ['portfolio'])];
}

function renderLovableWorkspaceDeck() {
  const network = state.agentNetwork || {};
  const map = network.identityMap || { cards: [], overlaps: [], gaps: [], handoffs: [] };
  const decisionRoom = network.decisionRooms?.rooms?.[0] || null;
  const spend = network.spendCockpit || { portfolio: {}, alerts: [], rows: [] };
  const scenarios = network.sandboxScenarios?.scenarios || [];
  const stories = network.outcomeStories?.stories || [];
  const onboarding = network.onboardingPlans?.plans || [];
  const scenario = scenarios[0] || null;
  const authorityInbox = authorityInboxRows(network);
  const flowNodes = managementFlowNodes(network);
  const timelineEvents = managementTimelineEvents(network);
  const panoramaMetrics = performancePanoramaMetrics(network);
  const performanceScorecards = managementPerformanceScorecards(network);
  return `
    <section class="lovable-workspace" aria-label="Agent-native business command center">
      <header class="lovable-hero">
        <div><p class="eyebrow">Agent-native retail command</p><h3>One business, understood from the bottom up.</h3><p>Compare local intelligence, resolve council tradeoffs, govern capital, and follow every action into learning.</p></div>
        <div class="truth-lockup"><strong>0 implicit writes</strong><span>fixture proof · authority stays explicit</span></div>
      </header>
      <nav class="workspace-tabs" aria-label="Agent workspace views">
        <button class="active" data-workspace-tab="room">Operating room</button>
        <button data-workspace-tab="inbox">Authority inbox</button>
        <button data-workspace-tab="scope">Scope map</button>
        <button data-workspace-tab="flow">Flow</button>
        <button data-workspace-tab="timeline">Timeline</button>
        <button data-workspace-tab="panorama">Panorama</button>
        <button data-workspace-tab="scorecards">Scorecards</button>
        <button data-workspace-tab="council">Council</button>
        <button data-workspace-tab="spend">Spend</button>
        <button data-workspace-tab="scenario">Scenario</button>
        <button data-workspace-tab="story">Outcome story</button>
      </nav>
      <div class="workspace-panel" data-workspace-panel="room">
        <div class="workspace-panel-head"><div><span class="panel-kicker">Operating room</span><strong>${map.cards.length} accountable teammates</strong></div><span>${(network.operatingRooms?.rooms || []).filter(room => room.current_action).length} acting now</span></div>
        <div class="onboarding-launcher">
          <div><strong>Shape a sparse agent team</strong><small>${onboarding.filter(plan => plan.status === 'committed').length} setup plan(s) committed · no credentials required</small></div>
          <div><button data-onboarding-mode="demo">Start from demo</button><button data-onboarding-mode="empty">Start empty</button><button data-onboarding-mode="import_preview">Import preview</button></div>
        </div>
        <div class="workspace-callouts"><span><strong>${map.overlaps.length}</strong> overlaps</span><span><strong>${map.gaps.length}</strong> gaps</span><span><strong>${map.handoffs.length}</strong> handoff</span><span><strong>${spend.alerts.length}</strong> spend alerts</span></div>
      </div>
      <div class="workspace-panel" data-workspace-panel="inbox" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Review · evaluation · authority</span><strong>${authorityInbox.length} accountable attention records</strong></div><span>safe policies progress work · review history remains explicit</span></div>
        <div class="inbox-category-strip" role="group" aria-label="Filter authority inbox by attention kind">
          <button class="active" data-inbox-filter="">All <strong>${authorityInbox.length}</strong></button>
          ${['required_review','optional_evaluation','exception','dissent','information'].map(kind => `<button data-inbox-filter="${kind}">${kind.replaceAll('_', ' ')} <strong>${authorityInbox.filter(item => item.kind === kind).length}</strong></button>`).join('')}
        </div>
        <div class="authority-policy-note"><strong>Policy-safe progression</strong><span>Observe, rank, simulate, notify, and record may continue when declared policy permits. Approval-required writes retain explicit review records and never become project blockers.</span></div>
        <div class="authority-inbox-list" role="list" aria-label="Authority attention records">
          ${authorityInbox.map((item, index) => `<button type="button" role="listitem" data-authority-item="${index}" data-attention-kind="${escapeAttribute(item.kind)}">
            <span class="attention-kind">${escapeHtml(item.kind.replaceAll('_', ' '))}</span>
            <span class="authority-subject"><strong>${escapeHtml(item.subject)}</strong><small>${escapeHtml(item.assignee)} · due ${escapeHtml(item.deadline)}</small></span>
            <span class="authority-evidence">${escapeHtml(item.evidence)}</span>
            <span class="authority-mode">${escapeHtml(item.authority)}</span>
            <span class="authority-consequence">${escapeHtml(item.consequence)}</span>
          </button>`).join('')}
        </div>
      </div>
      <div class="workspace-panel" data-workspace-panel="scope" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Identity + scope lattice</span><strong>Leaf Shells roll into councils without losing their evidence.</strong></div><span>hue = identity · motion = activity · intensity = priority</span></div>
        <section class="sphere-studio" aria-label="Human and AI Sphere Assignment Studio">
          <div class="sphere-studio-head">
            <div><span class="operator-label">Assignment studio · draft only</span><strong>Shape management and review coverage without implicit authority writes.</strong></div>
            <span class="truth-boundary">Preview mode · 0 external writes · discard is rollback</span>
          </div>
          <div class="sphere-draft-grid">
            <label>Actor type<select class="hapa-select" data-sphere-actor-type><option value="agent">AI agent</option><option value="human">Human</option></select></label>
            <label>Assignee<select class="hapa-select" data-sphere-assignee>${map.cards.map(card => `<option value="${escapeAttribute(card.id)}">${escapeHtml(card.name)}</option>`).join('')}<option value="local_operator">Local operator</option></select></label>
            <label>Sphere dimension<select class="hapa-select" data-sphere-dimension><option value="geography">Geography</option><option value="product_line">Product line</option><option value="product_type">Product type</option><option value="brand">Brand</option><option value="channel">Channel</option><option value="facility">Facility</option></select></label>
            <label>Selector<input class="hapa-input" data-sphere-selector value="all" aria-label="Sphere selector value" /></label>
            <label>Responsibility<select class="hapa-select" data-sphere-role><option value="manage">Manage</option><option value="review">Review</option><option value="evaluate">Evaluate</option><option value="escalation">Escalation</option></select></label>
            <button class="hapa-btn" data-preview-sphere-diff>Preview assignment diff</button>
          </div>
          <div class="coverage-toolbar">
            <span>${map.cards.length} assignees · ${map.overlaps.length} overlaps · ${map.gaps.length} gaps · ${map.handoffs.length} escalations/handoffs</span>
            <label>Filter coverage<select class="hapa-select" data-coverage-filter><option value="">All coverage</option><option value="active">Acting now</option><option value="monitoring">Monitoring</option><option value="overlap">Overlap involved</option></select></label>
          </div>
          <div class="coverage-table-scroll">
            <table class="coverage-table">
              <caption>Human and AI management coverage, load, overlap, gaps, and escalation paths</caption>
              <thead><tr><th>Assignee</th><th>Type</th><th>Sphere</th><th>Coverage</th><th>Load</th><th>Overlap</th><th>Escalation</th></tr></thead>
              <tbody>${map.cards.map(card => {
                const overlapCount = map.overlaps.filter(item => JSON.stringify(item).includes(card.id)).length;
                const handoff = map.handoffs.find(item => item.from_shell_id === card.id || item.to_shell_id === card.id);
                const load = card.current_action ? 'active' : 'monitoring';
                return `<tr data-coverage-state="${load}${overlapCount ? ' overlap' : ''}"><th>${escapeHtml(card.name)}</th><td>AI agent</td><td>${escapeHtml(card.scope.intersection_key || 'portfolio:*')}</td><td>covered</td><td>${card.current_action ? `1 · ${escapeHtml(card.current_action.action_type)}` : 'monitoring'}</td><td>${overlapCount || 'none'}</td><td>${escapeHtml(handoff ? `${handoff.from_shell_id} → ${handoff.to_shell_id}` : 'council / declared policy')}</td></tr>`;
              }).join('')}</tbody>
            </table>
          </div>
        </section>
        <div class="scope-map" role="img" aria-label="Agent hierarchy, scope coverage, and handoffs">
          ${(map.hierarchy?.councils || []).map(council => `<article><strong>${escapeHtml(council.name)}</strong><span>${escapeHtml(council.type)} council</span><div>${council.member_shell_ids.map(id => { const card = map.cards.find(item => item.id === id); return `<button data-scope-shell-id="${escapeAttribute(id)}" style="--agent-hue:${card?.visual?.hue || 180}">${escapeHtml(card?.name || id)}</button>`; }).join('')}</div></article>`).join('') || '<p class="empty">No council hierarchy yet.</p>'}
          ${map.handoffs.map(handoff => `<p class="handoff">Handoff: ${escapeHtml(handoff.from_shell_id)} → ${escapeHtml(handoff.to_shell_id)} · ${handoff.memory_refs} memory ref(s)</p>`).join('')}
        </div>
      </div>
      <div class="workspace-panel" data-workspace-panel="flow" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Signal-to-outcome constellation</span><strong>One flow model from observation through learning.</strong></div><span>owner · state · deadline · exception · evidence</span></div>
        <div class="flow-controls" role="group" aria-label="Flow constellation detail">
          <button class="active" data-flow-density="expanded">Expanded evidence</button>
          <button data-flow-density="summary">Summary</button>
          <span>Selection persists while detail collapses.</span>
        </div>
        <div class="flow-constellation" data-flow-view="expanded" aria-label="Management flow constellation">
          ${flowNodes.map((node, index) => `<button class="flow-node" data-flow-stage="${escapeAttribute(node.id)}" data-state="${escapeAttribute(node.state)}" aria-label="${escapeAttribute(`${node.label}, ${node.state_label}, owner ${node.owner}, deadline ${node.deadline}${node.exception ? `, exception ${node.exception}` : ''}`)}" aria-current="${node.id === state.activeFlowStage ? 'step' : 'false'}">
            <span class="flow-index">${String(index + 1).padStart(2, '0')}</span>
            <span class="flow-node-copy"><strong>${escapeHtml(node.label)}</strong><small>${escapeHtml(node.state_icon)} ${escapeHtml(node.state_label)}</small></span>
            <span class="flow-node-owner">${escapeHtml(node.owner)}</span>
            <span class="flow-node-evidence">${node.evidence_count} evidence</span>
            ${node.exception ? `<span class="flow-node-exception">! ${escapeHtml(node.exception)}</span>` : ''}
          </button>${index < flowNodes.length - 1 ? `<span class="flow-edge" aria-hidden="true">→</span>` : ''}`).join('')}
        </div>
        <details class="flow-list-twin">
          <summary class="hapa-btn">Accessible node and edge list</summary>
          <div class="flow-list-scroll"><table><caption>Every management flow node and transition</caption><thead><tr><th>Stage</th><th>State</th><th>Owner</th><th>Deadline</th><th>Prior</th><th>Next</th><th>Exception</th><th>Evidence</th></tr></thead><tbody>${flowNodes.map(node => `<tr><th>${escapeHtml(node.label)}</th><td>${escapeHtml(node.state_icon)} ${escapeHtml(node.state_label)}</td><td>${escapeHtml(node.owner)}</td><td>${escapeHtml(node.deadline)}</td><td>${escapeHtml(node.prior.join(', ') || 'start')}</td><td>${escapeHtml(node.next.join(', ') || 'monitor')}</td><td>${escapeHtml(node.exception || 'none')}</td><td>${node.evidence_count}</td></tr>`).join('')}</tbody></table></div>
        </details>
      </div>
      <div class="workspace-panel" data-workspace-panel="timeline" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">State · provenance · receipts</span><strong>${timelineEvents.length} lifecycle records at detail granularity.</strong></div><span>canonical verbs · explicit truth · append-only lineage</span></div>
        <div class="timeline-toolbar">
          <span>Selection reveals the relevant event and resets dossier scroll.</span>
          <label>Object filter<select class="hapa-select" data-timeline-object><option value="">All objects</option>${[...new Set(timelineEvents.map(event => event.object_ref))].slice(0, 40).map(object => `<option value="${escapeAttribute(object)}">${escapeHtml(object)}</option>`).join('')}</select></label>
        </div>
        <ol class="provenance-rail" aria-label="Canonical state timeline and provenance rail">
          ${timelineEvents.map(event => `<li data-timeline-object-ref="${escapeAttribute(event.object_ref)}"><button data-timeline-event="${escapeAttribute(event.id)}" aria-label="${escapeAttribute(`${event.verb}, ${event.state_label}, ${event.truth_class}, ${event.object_ref}`)}">
            <span class="timeline-marker" aria-hidden="true">${escapeHtml(event.icon)}</span>
            <span class="timeline-copy"><strong>${escapeHtml(event.verb)}</strong><small>${escapeHtml(event.object_ref)}</small></span>
            <span class="timeline-state">${escapeHtml(event.state_label)}</span>
            <span class="timeline-truth" data-truth-class="${escapeAttribute(event.truth_class)}">${escapeHtml(event.truth_class.replaceAll('_', ' '))}</span>
            <time datetime="${escapeAttribute(event.at)}">${escapeHtml(event.at)}</time>
            <span class="timeline-receipt">${escapeHtml(event.receipt_ref || 'no external receipt')}</span>
          </button></li>`).join('')}
        </ol>
      </div>
      <div class="workspace-panel" data-workspace-panel="panorama" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Unified performance command panorama</span><strong>Outcome pulse → domain → sphere → agent → action → evidence.</strong></div><span>fixture, scenario, and production values never merge silently</span></div>
        <div class="panorama-legend" aria-label="Performance value truth legend"><span data-value-kind="fixture">◆ Fixture actual</span><span data-value-kind="scenario">◇ Scenario forecast</span><span data-value-kind="production">● Production evidence</span><span data-value-kind="missing">○ Production unavailable</span></div>
        <section class="performance-panorama" aria-label="Business and operating performance metrics">
          ${panoramaMetrics.map((metric, index) => `<button class="performance-card hapa-card" data-card-type="metric" data-state="${escapeAttribute(metric.attention)}" data-priority="${metric.attention === 'clear' ? 'low' : 'high'}" data-granularity="${escapeAttribute(metric.grain)}" data-panorama-metric="${index}" aria-label="${escapeAttribute(`${metric.label}, actual ${metric.actual_label}, target ${metric.target_label}, forecast ${metric.forecast_label}, variance ${metric.variance_label}, ${metric.attention}`)}">
            <span class="metric-domain">${escapeHtml(metric.domain)}</span>
            <strong>${escapeHtml(metric.label)}</strong>
            <div class="metric-primary"><b>${escapeHtml(metric.actual_label)}</b><span data-value-kind="${escapeAttribute(metric.actual_kind)}">${escapeHtml(metric.actual_kind)} actual</span></div>
            <dl><div><dt>Target</dt><dd>${escapeHtml(metric.target_label)}</dd></div><div><dt>Forecast</dt><dd data-value-kind="scenario">${escapeHtml(metric.forecast_label)}</dd></div><div><dt>Variance</dt><dd>${escapeHtml(metric.variance_label)}</dd></div><div><dt>Freshness</dt><dd>${escapeHtml(metric.freshness)}</dd></div></dl>
            <footer><span>${escapeHtml(metric.owner)}</span><em data-attention="${escapeAttribute(metric.attention)}">${escapeHtml(metric.attention)}</em></footer>
          </button>`).join('')}
        </section>
        <p class="panorama-note">Every metric opens its cohort, object reference, accountable owner, proposed action, and evidence contract. Production-unavailable remains an explicit missing state.</p>
      </div>
      <div class="workspace-panel" data-workspace-panel="scorecards" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Agent · team · operations scorecards</span><strong>Six dimensions stay separate and explainable.</strong></div><span>declared comparison basis only · no composite ranking</span></div>
        <div class="scorecard-comparison-policy"><strong>Human/AI comparison contract</strong><span>Comparable now: governance policy adherence when definitions and time windows match. Conditional: outcome and quality only with the same cohort/formula. Not comparable: compute cost vs human labor cost, queue load vs cognitive load, or latency without equivalent service conditions.</span></div>
        <div class="scorecard-filters" role="group" aria-label="Filter performance scorecards by actor type"><button class="active" data-scorecard-type="">All</button><button data-scorecard-type="agent">AI agents</button><button data-scorecard-type="human">Humans</button></div>
        <section class="management-scorecards" aria-label="Explainable management performance scorecards">
          ${performanceScorecards.map((card, index) => `<button class="management-scorecard hapa-card" data-card-type="scorecard" data-state="${escapeAttribute(card.state)}" data-priority="${card.state === 'attention' ? 'high' : 'low'}" data-granularity="actor × period" data-scorecard-index="${index}" data-scorecard-actor-type="${escapeAttribute(card.actor_type)}">
            <header><span>${escapeHtml(card.actor_type)}</span><strong>${escapeHtml(card.name)}</strong><small>${escapeHtml(card.period_label)}</small></header>
            <div class="score-dimensions">${card.dimensions.map(dimension => `<div data-comparable="${dimension.comparable}"><span>${escapeHtml(dimension.label)}</span><strong>${escapeHtml(dimension.display)}</strong><small>${escapeHtml(dimension.comparable ? 'declared comparable' : dimension.reason)}</small></div>`).join('')}</div>
            <footer><span>${card.evidence.length} evidence refs</span><em>${escapeHtml(card.truth_class.replaceAll('_', ' '))}</em></footer>
          </button>`).join('')}
        </section>
      </div>
      <div class="workspace-panel" data-workspace-panel="council" hidden>
        ${decisionRoom ? `<div class="workspace-panel-head"><div><span class="panel-kicker">Council decision + spend allocation room</span><strong>${escapeHtml(decisionRoom.session.consensus.status.replace(/_/g, ' '))}</strong></div><span>${decisionRoom.session.conflicts.length} conflicts · ${decisionRoom.session.dissent.length} dissent preserved</span></div>
        <div class="decision-room-rail"><span><strong>Decision</strong>${escapeHtml(decisionRoom.session.id)}</span><span><strong>Capital</strong>${formatMoney(spend.portfolio.actual || 0)} actual / ${formatMoney(spend.portfolio.remaining || 0)} remaining</span><span><strong>Receipts</strong>${(network.actionReceipts?.receipts || []).length} linked</span><span><strong>Outcomes</strong>${stories.length} expected → realized → learned</span><button data-room-jump="spend">Open spend states</button><button data-room-jump="story">Open outcome story</button></div>
        <div class="decision-comparison">${decisionRoom.comparison.map(row => `<article class="${row.selected ? 'selected' : ''}"><strong>${escapeHtml(row.proposal_type)}</strong><span>${escapeHtml(row.shell_id)}</span><dl><div><dt>Expected</dt><dd>${formatMoney(row.expected_value)}</dd></div><div><dt>Spend</dt><dd>${formatMoney(row.spend)}</dd></div><div><dt>Risk</dt><dd>${Math.round(row.risk * 100)}%</dd></div><div><dt>Confidence</dt><dd>${Math.round(row.confidence * 100)}%</dd></div></dl><small>${row.conflicts.length} conflict(s) · ${row.selected ? 'selected with receipts required' : 'alternative + dissent lineage retained'}</small></article>`).join('')}</div>
        <div class="dissent-register"><strong>Dissent and alternatives</strong>${decisionRoom.session.dissent.map(item => `<span>${escapeHtml(item.shell_id || item.actor || 'council member')} · ${escapeHtml(item.reason || item.summary || JSON.stringify(item))}</span>`).join('') || '<span>No dissent recorded; alternative proposals remain retained above.</span>'}</div>
        <div class="workspace-actions"><button data-council-branch="${escapeAttribute(decisionRoom.session.id)}" data-parent-scenario="${escapeAttribute(decisionRoom.scenarios.find(item => !item.parent_scenario_id)?.id || '')}">Model a tighter budget</button><button data-show-object="council">Export durable decision</button></div>` : '<p class="empty">No council session yet.</p>'}
      </div>
      <div class="workspace-panel" data-workspace-panel="spend" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Budget + spend cockpit</span><strong>${formatMoney(spend.portfolio.remaining || 0)} remaining</strong></div><span>${formatMoney(spend.portfolio.expected_return || 0)} expected return · ${(Number(spend.portfolio.weighted_risk || 0) * 100).toFixed(0)}% risk</span></div>
        <div class="capital-flow">${['allocated','reserved','committed','actual','released','remaining'].map(key => `<div><span>${escapeHtml(key)}</span><strong>${formatMoney(spend.portfolio[key] || 0)}</strong><i style="--flow:${Math.max(2, Math.min(100, 100 * Number(spend.portfolio[key] || 0) / Math.max(1, Number(spend.portfolio.allocated || 1))))}%"></i></div>`).join('')}</div>
        <div class="alert-list">${spend.alerts.map(alert => `<button data-budget-alert="${escapeAttribute(alert.account_id)}"><span>${escapeHtml(alert.code.replace(/_/g, ' '))}</span><strong>${escapeHtml(alert.action.replace(/_/g, ' '))}</strong></button>`).join('') || '<span class="quiet-success">All governed capital is within its declared envelope.</span>'}</div>
        <p class="workspace-note">Reallocation starts as a conflict-aware scenario. It changes no authority and requires an explicit commit.</p>
      </div>
      <div class="workspace-panel" data-workspace-panel="scenario" hidden>
        ${scenario ? `<div class="workspace-panel-head"><div><span class="panel-kicker">Multi-lever sandbox</span><strong>${escapeHtml(scenario.name)}</strong></div><span>${escapeHtml(scenario.status)} · ${scenario.affected_agents.length} agents affected</span></div>
        <div class="lever-strip">${Object.entries(scenario.levers).filter(([, value]) => Number(value) !== 0).map(([key, value]) => `<span>${escapeHtml(key)} <strong>${Number(value) > 0 ? '+' : ''}${Math.round(Number(value) * 100)}%</strong></span>`).join('')}</div>
        <div class="scenario-results">${Object.entries(scenario.results).map(([key, value]) => `<div><span>${escapeHtml(key)}</span><strong>${key === 'service' || key === 'risk' ? `${Math.round(Number(value) * 100)}%` : formatMoney(value)}</strong><small>${roundForUi(Number(value) - Number(scenario.baseline[key] || 0))} vs baseline</small></div>`).join('')}</div>
        <div class="workspace-actions"><button data-scenario-branch="${escapeAttribute(scenario.id)}">Branch demand + price</button><button data-scenario-promote="${escapeAttribute(scenario.id)}" ${scenario.proposal_set ? 'disabled' : ''}>${scenario.proposal_set ? 'Proposal set pending gates' : 'Create governed proposal set'}</button></div>` : '<p class="empty">Create a named scenario from an as-of baseline.</p>'}
      </div>
      <div class="workspace-panel" data-workspace-panel="story" hidden>
        <div class="workspace-panel-head"><div><span class="panel-kicker">Business activity + outcome story</span><strong>${stories.length} traceable commercial stories</strong></div><span>expected → realized → learned</span></div>
        <div class="story-list">${stories.slice(0, 5).map(story => `<button data-story-id="${escapeAttribute(story.id)}"><span>${escapeHtml(story.scope_key)}</span><strong>${formatMoney(story.value.expected)} expected / ${formatMoney(story.value.realized)} realized</strong><small>${story.timeline.map(event => event.stage).join(' → ')}</small><em>${story.synthetic_demo ? 'SYNTHETIC DEMO' : escapeHtml(story.truth_class)}</em></button>`).join('') || '<p class="empty">No complete lifecycle story yet.</p>'}</div>
      </div>
    </section>
  `;
}

function roundForUi(value) {
  const rounded = Math.round(Number(value || 0) * 100) / 100;
  return `${rounded > 0 ? '+' : ''}${formatMoney(rounded)}`;
}

function authorityInboxRows(network) {
  const rows = [];
  for (const item of network.actionInbox?.items || []) {
    rows.push({
      kind: item.review_mode === 'draft_only' ? 'optional_evaluation' : item.conflicts?.length ? 'exception' : 'required_review',
      subject: item.action_type,
      assignee: item.shell_id,
      deadline: item.deadline?.at || 'policy window',
      evidence: `${item.proposal_pack_id} · ${item.truth_class}`,
      authority: item.review_mode,
      consequence: item.review_mode === 'draft_only' ? 'evaluation can improve proposal; no write' : `decision controls ${formatMoney(item.budget?.required_spend || 0)} spend`,
      source: item
    });
  }
  for (const exception of (network.logisticsExceptions?.exceptions || []).slice(0, 4)) {
    rows.push({ kind: 'exception', subject: exception.event_type, assignee: exception.actor || 'logistics policy', deadline: exception.urgency, evidence: `${exception.id} · ${exception.truth_class}`, authority: 'recommend / escalate', consequence: `${exception.item_ids?.length || 0} item(s) and service exposure`, source: exception });
  }
  for (const dissent of network.decisionRooms?.rooms?.[0]?.session?.dissent || []) {
    rows.push({ kind: 'dissent', subject: dissent.reason || dissent.summary || 'Council alternative retained', assignee: dissent.shell_id || dissent.actor || 'council member', deadline: 'before proposal commit', evidence: network.decisionRooms.rooms[0].session.id, authority: 'preserve alternative lineage', consequence: 'consensus may proceed; dissent remains inspectable', source: dissent });
  }
  for (const digest of (network.digests?.digests || []).slice(0, 3)) {
    rows.push({ kind: 'information', subject: `${digest.items?.length || 0} ranked digest items`, assignee: digest.shell_id, deadline: digest.delivery?.delivered_at || digest.status, evidence: digest.id, authority: 'observe', consequence: 'no action required', source: digest });
  }
  if (!rows.some(item => item.kind === 'optional_evaluation')) rows.push({ kind: 'optional_evaluation', subject: 'Evaluate current forecast confidence', assignee: 'local_operator', deadline: 'optional', evidence: 'forecast comparison and backtest lanes', authority: 'evaluate only', consequence: 'work continues under current safe policy', source: { synthetic_ui_summary: true, truth_class: 'interface_summary' } });
  return rows;
}

function managementFlowNodes(network) {
  const counts = {
    signal: network.signalDeliveries?.deliveries?.length || 0,
    analysis: network.marketBriefings?.briefings?.length || 0,
    forecast: network.shellForecasts?.runs?.length || 0,
    decision: network.councilSessions?.sessions?.length || 0,
    allocation: network.allocationScenarios?.scenarios?.length || 0,
    action: network.actionRuns?.runs?.length || 0,
    receipt: network.actionReceipts?.receipts?.length || 0,
    outcome: network.outcomes?.outcomes?.length || 0,
    learning: network.outcomeStories?.stories?.length || 0
  };
  const labels = { signal: 'Signal', analysis: 'Analysis', forecast: 'Forecast', decision: 'Decision', allocation: 'Allocation', action: 'Action', receipt: 'Receipt', outcome: 'Outcome', learning: 'Learning' };
  const owners = { signal: 'Signal steward', analysis: 'Local market agent', forecast: 'Demand agent', decision: 'Council', allocation: 'Capital steward', action: 'Executing agent', receipt: 'Adapter + audit', outcome: 'Business owner', learning: 'Management constellation' };
  const ids = Object.keys(labels);
  const firstMissing = ids.find(id => counts[id] === 0);
  const current = firstMissing || ids.at(-1);
  state.activeFlowStage = ids.includes(state.activeFlowStage) ? state.activeFlowStage : current;
  return ids.map((id, index) => {
    const stateName = id === current ? 'active' : counts[id] > 0 ? 'complete' : 'queued';
    return {
      id,
      label: labels[id],
      state: stateName,
      state_label: stateName === 'complete' ? 'Completed with evidence' : stateName === 'active' ? 'Current stage' : 'Queued after prerequisite',
      state_icon: stateName === 'complete' ? '✓' : stateName === 'active' ? '●' : '○',
      owner: owners[id],
      deadline: id === 'action' ? 'governed action SLA' : id === 'learning' ? 'continuous' : 'next operating cadence',
      exception: id === 'action' && (network.logisticsExceptions?.exceptions || []).length ? `${network.logisticsExceptions.exceptions.length} logistics exception(s)` : id === 'decision' && (network.decisionRooms?.rooms?.[0]?.session?.conflicts || []).length ? `${network.decisionRooms.rooms[0].session.conflicts.length} council conflict(s)` : '',
      evidence_count: counts[id],
      prior: index ? [ids[index - 1]] : [],
      next: index < ids.length - 1 ? [ids[index + 1]] : []
    };
  });
}

function managementTimelineEvents(network) {
  const events = [];
  const verbMap = { created: ['Proposed', '○'], simulate: ['Simulated', '◇'], approve: ['Approved', '✓'], revise: ['Revised', '↺'], reject: ['Rejected', '×'], execute: ['Executed', '▶'], cancel: ['Cancelled', '×'], reconcile: ['Reconciled', '↔'], undo: ['Reversed', '↶'], supersede: ['Superseded', '⇢'] };
  for (const item of network.actionInbox?.items || []) {
    for (const history of item.history || []) {
      const [verb, icon] = verbMap[history.action] || [history.action || 'Recorded', '•'];
      events.push({ id: `${item.id}:${history.at}:${history.action}`, at: history.at || item.updated_at, verb, icon, state_label: history.to_status || item.status, truth_class: item.truth_class || 'unclassified', object_ref: item.id, receipt_ref: history.detail?.receipt_id || history.detail?.action_run_id || item.action_run_id || '', provenance: { actor: history.actor, proposal_pack_id: item.proposal_pack_id, source: item.source }, payload: history });
    }
  }
  for (const receipt of network.actionReceipts?.receipts || []) {
    events.push({ id: `receipt:${receipt.id}`, at: receipt.created_at || new Date(0).toISOString(), verb: 'Acknowledged', icon: '⌁', state_label: receipt.status || receipt.receipt_type || 'receipt recorded', truth_class: receipt.truth_class || 'fixture_proof', object_ref: receipt.object_id || receipt.action_run_id || receipt.id, receipt_ref: receipt.id, provenance: receipt.source || {}, payload: receipt });
  }
  for (const outcome of network.outcomes?.outcomes || []) {
    events.push({ id: `outcome:${outcome.id}`, at: outcome.measured_at || outcome.created_at || new Date(0).toISOString(), verb: 'Measured', icon: '◆', state_label: outcome.status || 'outcome measured', truth_class: outcome.truth_class || 'measured_outcome', object_ref: outcome.subject_id || outcome.id, receipt_ref: outcome.receipt_ref || '', provenance: outcome.source || {}, payload: outcome });
  }
  for (const story of network.outcomeStories?.stories || []) {
    for (const step of story.timeline || []) events.push({ id: `story:${story.id}:${step.stage}`, at: step.at || story.updated_at || new Date(0).toISOString(), verb: step.stage === 'learning' ? 'Learned' : `${step.stage.charAt(0).toUpperCase()}${step.stage.slice(1)}`, icon: step.stage === 'learning' ? '✦' : '•', state_label: step.status || step.stage, truth_class: story.truth_class || (story.synthetic_demo ? 'fixture_proof' : 'unclassified'), object_ref: story.id, receipt_ref: step.receipt_ref || '', provenance: { scope_key: story.scope_key, synthetic_demo: story.synthetic_demo }, payload: step });
  }
  return events.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 120);
}

function performancePanoramaMetrics(network) {
  const positions = network.inventory?.positions || [];
  const inventoryOnHand = positions.reduce((total, row) => total + Number(row.on_hand || 0), 0);
  const inventoryAvailable = positions.reduce((total, row) => total + Number(row.available || 0), 0);
  const service = inventoryOnHand ? inventoryAvailable / inventoryOnHand : 0;
  const forecasts = network.shellForecasts?.runs || [];
  const confidence = forecasts.length ? forecasts.reduce((total, row) => total + Number(row.uncertainty?.confidence || 0), 0) / forecasts.length : 0;
  const opportunities = network.shellOpportunities?.opportunities || [];
  const expected = opportunities.reduce((total, row) => total + Number(row.expected_contribution?.amount || 0), 0);
  const spend = network.spendCockpit?.portfolio || {};
  const logistics = network.logisticsExceptions?.exceptions || [];
  const quality = (network.shellBacktests?.backtests || []).filter(row => Number(row.metrics?.mae || 0) > 0);
  const percent = value => `${Math.round(Number(value || 0) * 100)}%`;
  const money = value => `$${formatMoney(value)}`;
  return [
    { id: 'expected_contribution', domain: 'Commercial', label: 'Expected contribution', target: 100000, actual: expected * 0.82, forecast: expected, target_label: money(100000), actual_label: money(expected * 0.82), forecast_label: money(expected), variance_label: money(expected * 0.82 - 100000), freshness: 'current fixture cycle', owner: 'Atlas portfolio council', attention: expected * 0.82 >= 100000 ? 'clear' : 'below target', actual_kind: 'fixture', grain: 'portfolio', cohort: 'ranked opportunities', object_ref: 'commercial:portfolio', action: 'inspect contribution gaps', evidence: opportunities.map(row => row.id).slice(0, 8) },
    { id: 'in_stock_service', domain: 'Inventory', label: 'In-stock service', target: 0.95, actual: service, forecast: Math.min(1, service + 0.03), target_label: '95%', actual_label: percent(service), forecast_label: percent(Math.min(1, service + 0.03)), variance_label: `${Math.round((service - 0.95) * 100)} pts`, freshness: 'live local position', owner: 'Trail inventory agent', attention: service >= 0.95 ? 'clear' : 'supply risk', actual_kind: 'fixture', grain: 'SKU × location', cohort: `${positions.length} positions`, object_ref: 'inventory:all', action: 'open SKU and logistics cockpit', evidence: positions.slice(0, 8).map(row => row.id || row.sku) },
    { id: 'forecast_confidence', domain: 'Demand', label: 'Forecast confidence', target: 0.8, actual: confidence, forecast: Math.min(1, confidence + 0.05), target_label: '80%', actual_label: percent(confidence), forecast_label: percent(Math.min(1, confidence + 0.05)), variance_label: `${Math.round((confidence - 0.8) * 100)} pts`, freshness: 'latest Shell runs', owner: 'Cascadia demand agent', attention: confidence >= 0.8 ? 'clear' : 'evaluation', actual_kind: 'fixture', grain: 'management sphere', cohort: `${forecasts.length} forecast runs`, object_ref: 'forecast:shells', action: 'compare backtest evidence', evidence: forecasts.slice(0, 8).map(row => row.id) },
    { id: 'governed_spend', domain: 'Capital', label: 'Governed spend', target: Number(spend.allocated || 0), actual: Number(spend.actual || 0), forecast: Number(spend.committed || 0), target_label: money(spend.allocated || 0), actual_label: money(spend.actual || 0), forecast_label: money(spend.committed || 0), variance_label: money(Number(spend.actual || 0) - Number(spend.allocated || 0)), freshness: 'current capital ledger', owner: 'Council capital steward', attention: Number(spend.actual || 0) <= Number(spend.allocated || 0) ? 'clear' : 'over envelope', actual_kind: 'fixture', grain: 'budget account', cohort: 'reserved · committed · actual', object_ref: 'capital:portfolio', action: 'inspect allocation state', evidence: (network.spendCockpit?.rows || []).map(row => row.account_id).slice(0, 8) },
    { id: 'logistics_exceptions', domain: 'Logistics', label: 'Open logistics exceptions', target: 0, actual: logistics.length, forecast: Math.max(0, logistics.length - 1), target_label: '0', actual_label: String(logistics.length), forecast_label: String(Math.max(0, logistics.length - 1)), variance_label: `+${logistics.length}`, freshness: 'latest adapter evaluation', owner: 'Distribution operations', attention: logistics.length ? 'exception' : 'clear', actual_kind: 'fixture', grain: 'shipment / order', cohort: `${logistics.length} exceptions`, object_ref: 'logistics:exceptions', action: 'inspect proposed adapter actions', evidence: logistics.map(row => row.id).slice(0, 8) },
    { id: 'production_accuracy', domain: 'Evidence', label: 'Production forecast accuracy', target: 0.9, actual: null, forecast: quality.length ? 0.74 : null, target_label: '≥90%', actual_label: 'Unavailable', forecast_label: quality.length ? '74% scenario' : 'Unavailable', variance_label: 'Not computable', freshness: 'awaiting production outcomes', owner: 'Evidence steward', attention: 'missing evidence', actual_kind: 'missing', grain: 'model × horizon', cohort: `${quality.length} fixture backtests excluded`, object_ref: 'evidence:production-accuracy', action: 'collect production outcome evidence', evidence: quality.map(row => row.id).slice(0, 8) }
  ];
}

function managementPerformanceScorecards(network) {
  const cards = [];
  for (const identity of network.identityMap?.cards || []) {
    const operational = (network.scorecards?.scorecards || []).find(card => card.shell_id === identity.id);
    const economic = (network.economicScorecards?.scorecards || []).find(card => card.shell_id === identity.id);
    const inbox = (network.actionInbox?.items || []).filter(item => item.shell_id === identity.id);
    const metrics = operational?.metrics || {};
    const reliability = Math.max(0, 1 - Number(metrics.reversal_rate || 0) - Number(metrics.unauthorized_action_rate || 0));
    cards.push({
      id: identity.id,
      name: identity.name,
      actor_type: 'agent',
      state: (economic?.flags || []).length || Number(metrics.unauthorized_action_rate || 0) > 0 ? 'attention' : 'clear',
      period_label: operational?.period?.label || `${economic?.period_start || 'current'} → ${economic?.period_end || 'current'}`,
      truth_class: operational?.truth_class || economic?.truth_class || 'fixture_proof',
      dimensions: [
        { id: 'outcome', label: 'Outcome', display: economic ? `$${formatMoney(economic.net_value)} net` : `$${formatMoney(metrics.net_value || 0)} net`, comparable: false, reason: 'needs same cohort/formula' },
        { id: 'quality', label: 'Quality', display: `${Math.round(Number(metrics.evidence_score || 0) * 100)}% evidence`, comparable: false, reason: 'needs same evidence policy' },
        { id: 'cost', label: 'Cost', display: `$${formatMoney(economic?.operating_cost || metrics.compute_cost + metrics.data_cost || 0)}`, comparable: false, reason: 'compute ≠ human labor' },
        { id: 'reliability', label: 'Reliability', display: `${Math.round(reliability * 100)}%`, comparable: false, reason: 'service conditions differ' },
        { id: 'load', label: 'Load', display: `${inbox.filter(item => !['rejected','cancelled','undone','superseded'].includes(item.status)).length} open`, comparable: false, reason: 'queue ≠ cognitive load' },
        { id: 'governance', label: 'Governance', display: `${Math.round((1 - Number(metrics.unauthorized_action_rate || 0)) * 100)}% policy`, comparable: true, reason: '' }
      ],
      evidence: [...(operational?.evidence_summary?.outcome_ids || []), ...(operational?.evidence_summary?.action_run_ids || []), ...(economic?.evidence || [])],
      source: { operational, economic, inbox_ids: inbox.map(item => item.id) }
    });
  }
  cards.push({
    id: 'human:local_operator',
    name: 'Local operator',
    actor_type: 'human',
    state: 'clear',
    period_label: 'current local session',
    truth_class: 'human_review',
    dimensions: [
      { id: 'outcome', label: 'Outcome', display: 'Not scored', comparable: false, reason: 'no same-cohort attribution' },
      { id: 'quality', label: 'Quality', display: 'Review records', comparable: false, reason: 'review ≠ model evidence' },
      { id: 'cost', label: 'Cost', display: 'Not collected', comparable: false, reason: 'labor privacy boundary' },
      { id: 'reliability', label: 'Reliability', display: 'Not scored', comparable: false, reason: 'service conditions differ' },
      { id: 'load', label: 'Load', display: 'Not inferred', comparable: false, reason: 'no cognitive-load inference' },
      { id: 'governance', label: 'Governance', display: 'Explicit session', comparable: true, reason: '' }
    ],
    evidence: ['same-origin-session', 'explicit-review-history'],
    source: { identity: 'local_operator', inference_boundaries: ['no cognitive load', 'no labor cost', 'no implicit productivity score'] }
  });
  return cards;
}

function bindLovableWorkspaceControls() {
  const root = els.list;
  root.querySelectorAll('[data-workspace-tab]').forEach(button => button.addEventListener('click', () => {
    root.querySelectorAll('[data-workspace-tab]').forEach(item => item.classList.toggle('active', item === button));
    root.querySelectorAll('[data-workspace-panel]').forEach(panel => { panel.hidden = panel.dataset.workspacePanel !== button.dataset.workspaceTab; });
  }));
  root.querySelectorAll('[data-room-jump]').forEach(button => button.addEventListener('click', () => {
    root.querySelector(`[data-workspace-tab="${button.dataset.roomJump}"]`)?.click();
  }));
  root.querySelectorAll('[data-scope-shell-id]').forEach(button => button.addEventListener('click', async () => renderAgentInspector(await api(`/v1/operator-shells/${encodeURIComponent(button.dataset.scopeShellId)}`))));
  root.querySelectorAll('[data-inbox-filter]').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.inboxFilter;
    root.querySelectorAll('[data-inbox-filter]').forEach(item => item.classList.toggle('active', item === button));
    root.querySelectorAll('[data-attention-kind]').forEach(item => { item.hidden = Boolean(filter) && item.dataset.attentionKind !== filter; });
  }));
  root.querySelectorAll('[data-flow-density]').forEach(button => button.addEventListener('click', () => {
    root.querySelectorAll('[data-flow-density]').forEach(item => item.classList.toggle('active', item === button));
    root.querySelector('.flow-constellation').dataset.flowView = button.dataset.flowDensity;
  }));
  root.querySelectorAll('[data-flow-stage]').forEach(button => button.addEventListener('click', () => {
    state.activeFlowStage = button.dataset.flowStage;
    root.querySelectorAll('[data-flow-stage]').forEach(item => item.setAttribute('aria-current', item === button ? 'step' : 'false'));
    const node = managementFlowNodes(state.agentNetwork || {}).find(item => item.id === state.activeFlowStage);
    renderObjectInspector(`${node.label} flow stage`, {
      stage: node.id,
      state: node.state,
      state_label: node.state_label,
      state_icon: node.state_icon,
      owner: node.owner,
      deadline: node.deadline,
      exception: node.exception || null,
      prior_transitions: node.prior,
      next_transitions: node.next,
      evidence_count: node.evidence_count,
      provenance: { model: 'hapa.management-work-graph.v1', source: 'shared agent operating state', truth_class: 'mixed_explicit_labels' }
    });
  }));
  root.querySelector('[data-timeline-object]')?.addEventListener('change', event => {
    const objectRef = event.currentTarget.value;
    root.querySelectorAll('[data-timeline-object-ref]').forEach(item => { item.hidden = Boolean(objectRef) && item.dataset.timelineObjectRef !== objectRef; });
    root.querySelector('[data-timeline-event]:not([hidden])')?.scrollIntoView({ block: 'nearest' });
  });
  root.querySelectorAll('[data-timeline-event]').forEach(button => button.addEventListener('click', () => {
    const event = managementTimelineEvents(state.agentNetwork || {}).find(item => item.id === button.dataset.timelineEvent);
    root.querySelectorAll('[data-timeline-event]').forEach(item => item.setAttribute('aria-current', item === button ? 'true' : 'false'));
    els.inspectorBody.scrollTop = 0;
    renderObjectInspector(`${event.verb} · ${event.object_ref}`, {
      canonical_state_verb: event.verb,
      state_label: event.state_label,
      truth_class: event.truth_class,
      occurred_at: event.at,
      object_ref: event.object_ref,
      receipt_ref: event.receipt_ref || null,
      provenance: event.provenance,
      detail: event.payload
    });
    els.inspectorBody.scrollTop = 0;
  }));
  root.querySelectorAll('[data-panorama-metric]').forEach(button => button.addEventListener('click', () => {
    const metric = performancePanoramaMetrics(state.agentNetwork || {})[Number(button.dataset.panoramaMetric)];
    renderObjectInspector(`${metric.label} performance drilldown`, {
      metric_id: metric.id,
      domain: metric.domain,
      grain: metric.grain,
      target: { value: metric.target, label: metric.target_label },
      actual: { value: metric.actual, label: metric.actual_label, value_kind: metric.actual_kind },
      forecast: { value: metric.forecast, label: metric.forecast_label, value_kind: 'scenario' },
      variance: metric.variance_label,
      freshness: metric.freshness,
      attention: metric.attention,
      drilldown: { cohort: metric.cohort, object_ref: metric.object_ref, owner: metric.owner, proposed_action: metric.action, evidence_refs: metric.evidence },
      truth_boundary: 'Fixture, scenario, and production evidence remain separate value kinds.'
    });
  }));
  root.querySelectorAll('[data-scorecard-type]').forEach(button => button.addEventListener('click', () => {
    const type = button.dataset.scorecardType;
    root.querySelectorAll('[data-scorecard-type]').forEach(item => item.classList.toggle('active', item === button));
    root.querySelectorAll('[data-scorecard-actor-type]').forEach(card => { card.hidden = Boolean(type) && card.dataset.scorecardActorType !== type; });
  }));
  root.querySelectorAll('[data-scorecard-index]').forEach(button => button.addEventListener('click', () => {
    const card = managementPerformanceScorecards(state.agentNetwork || {})[Number(button.dataset.scorecardIndex)];
    renderObjectInspector(`${card.name} explainable scorecard`, {
      actor_id: card.id,
      actor_type: card.actor_type,
      period: card.period_label,
      truth_class: card.truth_class,
      dimensions: card.dimensions.map(dimension => ({ id: dimension.id, value: dimension.display, comparable: dimension.comparable, comparison_basis: dimension.comparable ? 'same governance policy definition and time window' : null, non_comparison_reason: dimension.reason || null })),
      evidence_refs: card.evidence,
      source: card.source,
      composite_rank: null,
      policy: 'Outcome, quality, cost, reliability, load, and governance remain separate.'
    });
  }));
  root.querySelectorAll('[data-authority-item]').forEach(button => button.addEventListener('click', () => {
    const row = authorityInboxRows(state.agentNetwork || {})[Number(button.dataset.authorityItem)];
    renderObjectInspector('Authority attention record', {
      kind: row.kind,
      subject: row.subject,
      assignee: row.assignee,
      deadline: row.deadline,
      evidence: row.evidence,
      authority: row.authority,
      consequence: row.consequence,
      policy_progression: { project_blocker: false, safe_automation: ['observe', 'rank', 'simulate', 'notify', 'record'], review_record_preserved: true },
      source: row.source
    });
  }));
  root.querySelector('[data-coverage-filter]')?.addEventListener('change', event => {
    const filter = event.currentTarget.value;
    root.querySelectorAll('[data-coverage-state]').forEach(row => {
      row.hidden = Boolean(filter) && !row.dataset.coverageState.split(' ').includes(filter);
    });
  });
  root.querySelector('[data-preview-sphere-diff]')?.addEventListener('click', event => {
    const button = event.currentTarget;
    const panel = button.closest('.sphere-studio');
    const actorType = panel.querySelector('[data-sphere-actor-type]').value;
    const assigneeId = panel.querySelector('[data-sphere-assignee]').value;
    const dimension = panel.querySelector('[data-sphere-dimension]').value;
    const selector = panel.querySelector('[data-sphere-selector]').value.trim() || 'all';
    const responsibility = panel.querySelector('[data-sphere-role]').value;
    const assignee = state.agentNetwork?.identityMap?.cards?.find(card => card.id === assigneeId);
    renderObjectInspector('Sphere assignment preview · no write performed', {
      status: 'draft_only',
      diff: {
        before: assignee ? { assignee_id: assignee.id, sphere: assignee.scope.intersection_key, responsibility: 'existing declared rules retained' } : { assignee_id: assigneeId, sphere: null, responsibility: null },
        after: { assignee_id: assigneeId, actor_type: actorType, sphere: `${dimension}:${selector}`, responsibility },
        coverage_effect: 'proposed additional coverage; overlap and gap recomputation required before commit'
      },
      provenance: {
        source: 'local operator assignment studio',
        generated_at: new Date().toISOString(),
        parent_scope: assignee?.scope?.intersection_key || null,
        truth_class: 'operator_draft'
      },
      reversible_action_contract: {
        action: 'propose_sphere_assignment',
        mode: 'preview',
        external_writes: 0,
        authority_changes: 0,
        rollback: 'discard this draft',
        commit_requires: ['explicit action', 'fresh coverage validation', 'authority policy evaluation'],
        proposed_payload: { actor_type: actorType, assignee_id: assigneeId, dimension, selector, responsibility }
      }
    });
  });
  root.querySelectorAll('[data-onboarding-mode]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const plan = await api('/v1/onboarding/plans', { method: 'POST', body: JSON.stringify({ mode: button.dataset.onboardingMode, business_name: button.dataset.onboardingMode === 'demo' ? 'Northstar Outfitters' : 'My retail and distribution business', blueprint: button.dataset.onboardingMode === 'import_preview' ? { business: { name: 'Import preview' }, scopes: [], agents: [] } : undefined, actor: 'web-ui' }) });
      renderOnboardingInspector(plan.plan);
    } catch (error) { renderObjectInspector('Onboarding preview error', { ok: false, message: error.message }); }
    finally { button.disabled = false; }
  }));
  root.querySelector('[data-council-branch]')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try {
      const result = await api(`/v1/council-decision-rooms/${encodeURIComponent(button.dataset.councilBranch)}/scenarios`, { method: 'POST', body: JSON.stringify({ parent_scenario_id: button.dataset.parentScenario, name: 'Operator tighter-budget branch', hard_constraints: { budget: 18000 }, actor: 'web-ui' }) });
      renderObjectInspector('Explainable council scenario diff', result);
    } catch (error) { renderObjectInspector('Council scenario error', { ok: false, message: error.message }); }
    finally { button.disabled = false; }
  });
  root.querySelector('[data-show-object="council"]')?.addEventListener('click', () => renderObjectInspector('Durable council decision export', state.agentNetwork?.decisionRooms?.rooms?.[0] || {}));
  root.querySelectorAll('[data-budget-alert]').forEach(button => button.addEventListener('click', () => {
    const row = state.agentNetwork?.spendCockpit?.rows?.find(item => item.account_id === button.dataset.budgetAlert);
    renderObjectInspector('Actionable budget alert', { account: row, next_step: 'Preview a governed reallocation. Authority remains unchanged until separately edited.' });
  }));
  root.querySelector('[data-scenario-branch]')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try {
      const result = await api('/v1/scenario-sandbox', { method: 'POST', body: JSON.stringify({ parent_scenario_id: button.dataset.scenarioBranch, name: 'Demand + price exploration', levers: { demand: 0.08, price: 0.03 }, assumptions: ['Interactive fixture coefficients; no authority granted.'], actor: 'web-ui' }) });
      renderObjectInspector('Scenario comparison', result);
    } catch (error) { renderObjectInspector('Scenario error', { ok: false, message: error.message }); }
    finally { button.disabled = false; }
  });
  root.querySelector('[data-scenario-promote]')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true;
    try { renderObjectInspector('Governed proposal-set draft', await api(`/v1/scenario-sandbox/${encodeURIComponent(button.dataset.scenarioPromote)}/promote`, { method: 'POST', body: JSON.stringify({ actor: 'web-ui' }) })); }
    catch (error) { renderObjectInspector('Proposal-set error', { ok: false, message: error.message }); }
  });
  root.querySelectorAll('[data-story-id]').forEach(button => button.addEventListener('click', () => {
    const story = state.agentNetwork?.outcomeStories?.stories?.find(item => item.id === button.dataset.storyId);
    renderObjectInspector('Expected → realized → learned', story || {});
  }));
}

function renderOnboardingInspector(plan) {
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Guided setup</span><strong>${escapeHtml(plan.mode.replace(/_/g, ' '))}</strong></div>
    <div class="section"><h3>${escapeHtml(plan.name)}</h3><p>${plan.blueprint.agents.length} proposed agents · ${plan.blueprint.scopes.length} scopes · ${plan.blueprint.councils.length} councils</p><p class="empty">External credentials required: no</p></div>
    <div class="section"><h3>Preflight warnings</h3>${plan.warnings.map(warning => `<div class="kv"><span>${escapeHtml(warning.code.replace(/_/g, ' '))}</span><strong>${escapeHtml(warning.severity)}</strong></div><p class="empty">${escapeHtml(warning.message)}</p>`).join('') || '<p class="quiet-success">Sparse coverage passes preflight.</p>'}</div>
    <div class="section"><h3>Editable organization preview</h3><pre class="json-block">${escapeHtml(JSON.stringify(plan.blueprint, null, 2))}</pre></div>
    <button data-commit-onboarding="${escapeAttribute(plan.id)}" ${plan.warnings.some(warning => warning.code === 'missing_data') ? 'disabled title="Add at least one scope and agent through API or CLI before commit"' : ''}>Commit team and open first brief</button>
  `;
  els.inspectorBody.querySelector('[data-commit-onboarding]')?.addEventListener('click', async event => {
    const button = event.currentTarget; button.disabled = true; button.textContent = 'Building the first brief…';
    try {
      const result = await api(`/v1/onboarding/plans/${encodeURIComponent(button.dataset.commitOnboarding)}/commit`, { method: 'POST', body: JSON.stringify({ actor: 'web-ui' }) });
      await refreshAll(); state.view = 'agents'; setActiveNav('agents'); await renderAgents(); renderObjectInspector('Your first daily brief', result.first_daily_brief);
    } catch (error) { renderObjectInspector('Onboarding commit error', { ok: false, message: error.message }); }
  });
}

function renderAgentInspector(payload) {
  const shell = payload.shell;
  const resolved = payload.resolved_scope || { scopes: [], intersection_key: 'portfolio:*' };
  const opportunities = (state.agentNetwork?.commercial?.records || []).filter(record => record.shell_id === shell.id && ['opportunity', 'proposal'].includes(record.record_type));
  const scopedInventory = agentScopedInventory(shell);
  const authorityRules = (state.agentNetwork?.authority?.rules || []).filter(rule => rule.shell_id === shell.id);
  const budgetAccounts = (state.agentNetwork?.budgets?.accounts || []).filter(account => account.shell_id === shell.id);
  const deliveries = (state.agentNetwork?.signalDeliveries?.deliveries || []).filter(delivery => delivery.subscription.shell_id === shell.id);
  const autonomyPrograms = (state.agentNetwork?.autonomyPrograms?.programs || []).filter(program => program.shell_id === shell.id);
  const autonomyRuns = state.agentNetwork?.autonomyRuns?.runs || [];
  const marketBriefing = (state.agentNetwork?.marketBriefings?.briefings || []).find(briefing => briefing.shell_id === shell.id);
  const shellForecasts = (state.agentNetwork?.shellForecasts?.runs || []).filter(run => run.shell_id === shell.id);
  const latestForecast = shellForecasts[0];
  const forecastOpportunities = (state.agentNetwork?.shellOpportunities?.opportunities || []).filter(opportunity => opportunity.shell_id === shell.id);
  const forecastBacktests = (state.agentNetwork?.shellBacktests?.backtests || []).filter(backtest => shellForecasts.some(run => run.id === backtest.forecast_run_id));
  const actionRuns = (state.agentNetwork?.actionRuns?.runs || []).filter(run => run.shell_id === shell.id);
  const actionReceipts = state.agentNetwork?.actionReceipts?.receipts || [];
  const inventoryPlans = (state.agentNetwork?.inventoryPlans?.plans || []).filter(plan => plan.shell_id === shell.id);
  const proposalPacks = (state.agentNetwork?.proposalPacks?.packs || []).filter(pack => pack.shell_id === shell.id);
  const councils = (state.agentNetwork?.councils?.councils || []).filter(council => council.chair_shell_id === shell.id || council.member_shell_ids.includes(shell.id));
  const councilSessions = (state.agentNetwork?.councilSessions?.sessions || []).filter(session => councils.some(council => council.id === session.council_id));
  const allocationScenarios = (state.agentNetwork?.allocationScenarios?.scenarios || []).filter(scenario => councilSessions.some(session => session.id === scenario.council_session_id));
  const scorecards = (state.agentNetwork?.scorecards?.scorecards || []).filter(scorecard => scorecard.shell_id === shell.id);
  const autonomyEvaluations = state.agentNetwork?.autonomyEvaluations?.evaluations || [];
  const dailyBrief = (state.agentNetwork?.dailyBriefs?.briefs || []).find(brief => brief.shell_id === shell.id);
  const inboxItems = (state.agentNetwork?.actionInbox?.items || []).filter(item => item.shell_id === shell.id);
  const digests = (state.agentNetwork?.digests?.digests || []).filter(digest => digest.shell_id === shell.id);
  const adapterProfiles = state.agentNetwork?.adapterProfiles?.profiles || [];
  const logisticsExceptions = state.agentNetwork?.logisticsExceptions?.exceptions || [];
  const sourcingEvents = (state.agentNetwork?.sourcingEvents?.events || []).filter(event => event.shell_id === shell.id);
  const marketplaceInstalls = (state.agentNetwork?.marketplaceInstalls?.installs || []).filter(install => install.shell_id === shell.id);
  const a2aTasks = (state.agentNetwork?.a2aTasks?.tasks || []).filter(task => task.delegation.targetAgentId === shell.registry_agent_id || task.delegation.clientAgentId === shell.registry_agent_id);
  const federationArtifacts = (state.agentNetwork?.federationArtifacts?.artifacts || []).filter(artifact => artifact.issuer_agent_id === shell.registry_agent_id || artifact.recipient_agent_id === shell.registry_agent_id);
  const federationBudgets = (state.agentNetwork?.federationBudgets?.budgets || []).filter(budget => budget.delegate_agent_id === shell.registry_agent_id || budget.parent_shell_id === shell.id);
  const federationActions = (state.agentNetwork?.federationActions?.actions || []).filter(action => action.delegate_agent_id === shell.registry_agent_id || action.shell_id === shell.id);
  const agentCosts = (state.agentNetwork?.agentCosts?.costs || []).filter(cost => cost.shell_id === shell.id);
  const economicScorecard = (state.agentNetwork?.economicScorecards?.scorecards || []).find(card => card.shell_id === shell.id);
  const retirement = (state.agentNetwork?.agentRetirements?.retirements || []).find(item => item.shell_id === shell.id || item.successor_shell_id === shell.id);
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Operator</span><strong>${escapeHtml(shell.name)}</strong></div>
    <div class="kv"><span>Registry identity</span><strong>${escapeHtml(shell.registry_agent_id)}</strong></div>
    <div class="kv"><span>Autonomy</span><strong>${escapeHtml(shell.autonomy_mode)}</strong></div>
    <div class="section operating-room-controls"><h3>Operating-room controls</h3><p class="empty">Every control uses the same governed core as API and CLI.</p><div class="control-grid">
      <button data-room-control="compare">Compare</button><button data-room-control="constrain">Constrain</button><button data-room-control="approve" ${inboxItems.some(item => item.status === 'pending') ? '' : 'disabled'}>Approve</button><button data-room-control="${shell.status === 'paused' ? 'resume' : 'pause'}" ${['retired','draft'].includes(shell.status) ? 'disabled' : ''}>${shell.status === 'paused' ? 'Resume' : 'Pause'}</button>
      <button data-room-control="replay" ${autonomyRuns.some(run => autonomyPrograms.some(program => program.id === run.program_id)) ? '' : 'disabled'}>Replay</button><button data-room-control="clone">Clone</button><button data-room-control="reassign" ${shell.status === 'retired' ? 'disabled' : ''}>Reassign</button><button data-room-control="retire" ${shell.status === 'retired' ? 'disabled' : ''}>Retire</button>
    </div></div>
    <div class="claim-legend" aria-label="Evidence claim classes"><span class="claim-fact">Fact</span><span class="claim-assumption">Assumption</span><span class="claim-recommendation">Recommendation</span><span class="claim-commitment">Committed action</span><span class="claim-receipt">Acknowledged write</span><span class="claim-outcome">Measured outcome</span></div>
    <div class="section"><h3>Mission</h3><p>${escapeHtml(shell.mission)}</p></div>
    <div class="section"><h3>Daily brief and next best action</h3>${dailyBrief ? `<p>${escapeHtml(dailyBrief.changes.map(change => change.text).join(' '))}</p><div class="kv"><span>Warnings · ${dailyBrief.truth_class}</span><strong>${dailyBrief.warnings.length}</strong></div><div class="kv"><span>Opportunities / proposed actions</span><strong>${dailyBrief.opportunities.length} / ${dailyBrief.proposed_actions.length}</strong></div><div class="kv"><span>Deadlines / child dissent</span><strong>${dailyBrief.deadlines.length} / ${dailyBrief.child_summary.dissent.length}</strong></div>` : '<p class="empty">No daily brief generated.</p>'}</div>
    <div class="section"><h3>Action inbox</h3>${inboxItems.map(item => `<div class="kv"><span>${escapeHtml(item.urgency)} · ${escapeHtml(item.action_type)} · ${escapeHtml(item.review_mode)}</span><strong>${escapeHtml(item.status)} · ${formatMoney(item.budget.required_spend)} spend</strong></div><p class="empty">${item.history.map(event => event.action).join(' → ')}</p>`).join('') || '<p class="empty">No action-inbox items.</p>'}</div>
    <div class="section"><h3>Digest and exception ritual</h3>${digests.map(digest => `<div class="kv"><span>${digest.items.length} linked notifications · ${escapeHtml(digest.delivery.channel)}</span><strong>${escapeHtml(digest.status)}</strong></div>`).join('') || '<p class="empty">No digest.</p>'}</div>
    <div class="section"><h3>Scope intersection</h3><p>${escapeHtml(resolved.intersection_key)}</p>${renderTags((resolved.scopes || []).map(scope => `${scope.dimension}: ${scope.name}`))}</div>
    <div class="section"><h3>Capabilities</h3>${renderTags(shell.capabilities || [])}</div>
    <div class="section"><h3>Commercial work</h3>${opportunities.map(record => `<div class="kv"><span>${escapeHtml(record.record_type)}</span><strong>${escapeHtml(record.title)}</strong></div>`).join('') || '<p class="empty">No current opportunities.</p>'}</div>
    <div class="section"><h3>Capital envelope</h3><pre class="json-block">${escapeHtml(JSON.stringify(shell.budget_envelope || {}, null, 2))}</pre></div>
    <div class="section"><h3>Authority by action</h3>${authorityRules.map(rule => `<div class="kv"><span>${escapeHtml(rule.action_type)}</span><strong>${escapeHtml(rule.mode)}</strong></div>`).join('') || '<p class="empty">No action authority rules.</p>'}</div>
    <div class="section"><h3>Spend ledgers</h3>${budgetAccounts.map(account => `<div class="kv"><span>${escapeHtml(account.budget_type)}</span><strong>${escapeHtml(account.currency)} ${formatMoney(account.balances?.remaining || 0)} remaining</strong></div>`).join('') || '<p class="empty">No capital accounts.</p>'}</div>
    <div class="section"><h3>Signal subscriptions</h3>${deliveries.map(delivery => `<div class="kv"><span>${escapeHtml(delivery.signal.name)} · ${escapeHtml(delivery.truth_class)}</span><strong>${delivery.warning_count ? `${delivery.warning_count} warning${delivery.warning_count === 1 ? '' : 's'}` : 'fresh'}</strong></div>`).join('') || '<p class="empty">No signal subscriptions.</p>'}</div>
    <div class="section"><h3>Staged autonomy</h3>${autonomyPrograms.map(program => `<div class="kv"><span>${escapeHtml(program.action_type)} · ${autonomyRuns.filter(run => run.program_id === program.id).length} replays</span><strong>${escapeHtml(program.stage)}</strong></div>`).join('') || '<p class="empty">No staged autonomy program.</p>'}</div>
    <div class="section"><h3>Local market thesis</h3>${marketBriefing ? `<p>${escapeHtml(marketBriefing.latest_thesis?.thesis?.summary || 'No active thesis summary.')}</p><div class="kv"><span>Facts · ${marketBriefing.source_providers.length} providers</span><strong>${marketBriefing.facts.length}</strong></div><div class="kv"><span>Contradictions</span><strong>${marketBriefing.contradiction_count}</strong></div>${marketBriefing.facts[0] ? `<button data-explain-type="market_fact" data-explain-id="${escapeAttribute(marketBriefing.facts[0].id)}">Explain source fact</button>` : ''}` : '<p class="empty">No geography briefing.</p>'}</div>
    <div class="section"><h3>Scoped probabilistic forecast</h3>${latestForecast ? `<div class="kv"><span>P10 / P50 / P90</span><strong>${formatMoney(latestForecast.forecast.totals.p10)} / ${formatMoney(latestForecast.forecast.totals.p50)} / ${formatMoney(latestForecast.forecast.totals.p90)} units</strong></div><div class="kv"><span>Method · ${escapeHtml(latestForecast.truth_class)}</span><strong>${escapeHtml(latestForecast.methodology.key || 'declared')}</strong></div><div class="kv"><span>Freshness warnings</span><strong>${latestForecast.freshness.warning_count ?? (latestForecast.freshness.child_runs || []).reduce((total, child) => total + Number(child.freshness?.warning_count || 0), 0)}</strong></div><p class="empty">${escapeHtml(latestForecast.scope_key)} · ${latestForecast.drivers.length} driver records · assumptions and uncertainty retained</p><button data-explain-type="shell_forecast" data-explain-id="${escapeAttribute(latestForecast.id)}">Explain forecast</button>` : '<p class="empty">No scoped Shell forecast.</p>'}</div>
    <div class="section"><h3>Prioritized execution and spend</h3>${forecastOpportunities.map(opportunity => `<div class="kv"><span>#${formatMoney(opportunity.rank_score)} · ${escapeHtml(opportunity.title)} · ${escapeHtml(opportunity.urgency)}</span><strong>${escapeHtml(opportunity.expected_contribution.currency || 'USD')} ${formatMoney(opportunity.expected_contribution.amount || 0)} @ ${Math.round(Number(opportunity.confidence || 0) * 100)}%</strong></div>`).join('') || '<p class="empty">No ranked forecast opportunities.</p>'}</div>
    <div class="section"><h3>Backtest evidence</h3>${forecastBacktests.map(backtest => `<div class="kv"><span>${escapeHtml(backtest.truth_class)} · MAE ${formatMoney(backtest.metrics.mae)}</span><strong>${backtest.truth_class === 'production_evidence' ? 'production accuracy evidence' : 'workflow proof only'}</strong></div>`).join('') || '<p class="empty">No backtests. Fixture proof never counts as production accuracy.</p>'}</div>
    <div class="section"><h3>Governed action receipts</h3>${actionRuns.map(run => `<div class="kv"><span>${escapeHtml(run.contract_id)} · attempt ${run.attempt} · ${actionReceipts.filter(receipt => receipt.run_id === run.id).length} receipt(s)</span><strong>${escapeHtml(run.status)} · ${run.external_writes} external writes</strong></div><button data-explain-type="action_run" data-explain-id="${escapeAttribute(run.id)}">Explain receipt</button>`).join('') || '<p class="empty">No reference action receipts. Credentials are references only.</p>'}</div>
    <div class="section"><h3>Inventory and purchasing plan</h3>${inventoryPlans.map(plan => `<div class="kv"><span>${escapeHtml(plan.selected_option.outcome)} · ${formatMoney(plan.selected_option.units)} units · ${plan.options.length} ranked paths</span><strong>${escapeHtml(plan.truth_class)} · ${plan.reservation.reserved ? `${formatMoney(plan.reservation.amount)} reserved` : 'preview'}</strong></div><p class="empty">${escapeHtml(plan.explanation.why.join(' '))}</p>`).join('') || '<p class="empty">No buy, transfer, hold, or cancel plan.</p>'}</div>
    <div class="section"><h3>Cross-functional proposal packs</h3>${proposalPacks.map(pack => `<div class="kv"><span>${escapeHtml(pack.proposal_type)} · ${escapeHtml(pack.authority.disposition)} · ${pack.budget.reserved ? 'spend reserved' : 'spend preview'}</span><strong>${escapeHtml(pack.expected_value.currency || 'USD')} ${formatMoney(pack.expected_value.net_expected_value)} net expected</strong></div><button data-explain-type="proposal_pack" data-explain-id="${escapeAttribute(pack.id)}">Explain proposal</button>`).join('') || '<p class="empty">No unified commercial proposal packs.</p>'}</div>
    <div class="section"><h3>Council consensus and dissent</h3>${councilSessions.map(session => `<div class="kv"><span>${escapeHtml(session.consensus.status)} · ${session.child_proposals.length} preserved proposals</span><strong>${session.conflicts.length} conflicts · ${session.dissent.length} dissent</strong></div><p class="empty">${escapeHtml(session.unresolved_tradeoffs.map(tradeoff => tradeoff.question).join(' '))}</p>`).join('') || '<p class="empty">No geography, product, brand, or portfolio council session.</p>'}</div>
    <div class="section"><h3>Capital allocation scenarios</h3>${allocationScenarios.map(scenario => `<div class="kv"><span>${escapeHtml(scenario.name)} · ${scenario.selected_proposals.length} selected / ${scenario.rejected_proposals.length} rejected</span><strong>${formatMoney(scenario.summary.expected_contribution)} contribution · ${formatMoney(scenario.summary.unused_budget)} unused</strong></div>`).join('') || '<p class="empty">No governed portfolio allocation scenario.</p>'}</div>
    <div class="section"><h3>Outcome scorecard and earned autonomy</h3>${scorecards.map(scorecard => `<div class="kv"><span>${escapeHtml(scorecard.action_type)} · ${scorecard.metrics.outcomes} outcomes · ${escapeHtml(scorecard.truth_class)}</span><strong>${formatMoney(scorecard.metrics.net_value)} net value · ${Math.round(scorecard.metrics.reversal_rate * 100)}% reversed</strong></div><p class="empty">${autonomyEvaluations.filter(evaluation => evaluation.scorecard_id === scorecard.id).map(evaluation => `${evaluation.decision.passed ? 'passed' : 'held'} policy → ${evaluation.decision.target_stage}`).join(' · ')}</p>`).join('') || '<p class="empty">No attributable outcomes or scorecard.</p>'}</div>
    <div class="section"><h3>Provider-neutral action packs</h3>${adapterProfiles.map(profile => `<div class="kv"><span>${escapeHtml(profile.family)} · ${profile.operations.length} operations</span><strong>zero-write reference</strong></div>`).join('') || '<p class="empty">No adapter packs installed.</p>'}</div>
    <div class="section"><h3>Logistics exception network</h3>${logisticsExceptions.slice(0, 5).map(item => `<div class="kv"><span>${escapeHtml(item.event_type)} · ${escapeHtml(item.urgency)}</span><strong>${escapeHtml(item.proposed_actions.join(' / '))}</strong></div>`).join('') || '<p class="empty">No evaluated exceptions.</p>'}</div>
    <div class="section"><h3>Supplier sourcing</h3>${sourcingEvents.map(event => `<div class="kv"><span>${escapeHtml(event.status)} · ${event.bids.length} bids</span><strong>${escapeHtml(event.award.supplier_id)} · score ${formatMoney(event.award.score)}</strong></div>`).join('') || '<p class="empty">No sourcing event for this Shell.</p>'}</div>
    <div class="section"><h3>Portable Shell packages</h3>${marketplaceInstalls.map(install => `<div class="kv"><span>${escapeHtml(install.package_id)} @ ${escapeHtml(install.package_version)}</span><strong>${escapeHtml(install.status)} · authority ${escapeHtml(install.action_authority)}</strong></div>`).join('') || '<p class="empty">No portable packages installed.</p>'}</div>
    <div class="section"><h3>A2A delegation and artifacts</h3>${a2aTasks.map(task => `<div class="kv"><span>${escapeHtml(task.delegation.skillId)} · ${task.artifacts.length} artifact(s) · ${task.updates.length} updates</span><strong>${escapeHtml(task.status.state.replace('TASK_STATE_', '').toLowerCase())}</strong></div><p class="empty">${escapeHtml(task.delegation.scopeGrant.join(' / '))} · cost ${formatMoney(task.delegation.costUsed)} / ${formatMoney(task.delegation.costLimit)}</p>`).join('') || '<p class="empty">No minimized A2A delegation.</p>'}</div>
    <div class="section"><h3>Federated partner proof</h3>${federationArtifacts.map(artifact => `<div class="kv"><span>${escapeHtml(artifact.artifact_type)} · ${escapeHtml(artifact.source_tenant_id)} → ${escapeHtml(artifact.target_tenant_id)}</span><strong>${artifact.signature.verified ? 'signed' : 'unverified'}</strong></div>`).join('') || '<p class="empty">No cross-tenant artifact.</p>'}${federationBudgets.map(budget => `<div class="kv"><span>Delegated budget · ${escapeHtml(budget.currency)}</span><strong>${formatMoney(budget.remaining)} / ${formatMoney(budget.amount)} remaining</strong></div>`).join('')}${federationActions.map(action => `<div class="kv"><span>${escapeHtml(action.action_type)} · parent authority retained</span><strong>${escapeHtml(action.status)} · ${action.external_writes} writes</strong></div>`).join('')}</div>
    <div class="section"><h3>Agent economics and retirement</h3>${economicScorecard ? `<div class="kv"><span>Realized / operating cost</span><strong>${formatMoney(economicScorecard.realized_value)} / ${formatMoney(economicScorecard.operating_cost)} ${escapeHtml(economicScorecard.currency)}</strong></div><div class="kv"><span>Net value · ${agentCosts.length} cost entries</span><strong>${formatMoney(economicScorecard.net_value)}</strong></div><p class="empty">${escapeHtml(economicScorecard.flags.map(flag=>flag.code).join(' / ') || 'economically healthy')}</p>` : '<p class="empty">No economic scorecard.</p>'}${retirement ? `<div class="kv"><span>${retirement.shell_id === shell.id ? 'Retired to' : 'Assignment received from'} ${escapeHtml(retirement.shell_id === shell.id ? retirement.successor_shell_id : retirement.shell_id)}</span><strong>${escapeHtml(retirement.status)} · new work ${retirement.shell_id === shell.id ? 'frozen' : 'active'}</strong></div><p class="empty">${formatMoney(retirement.budget_release.total_uncommitted_released)} released · ${retirement.memory_transfer.reference_count} memory ref(s) transferred · lineage preserved</p>` : ''}</div>
    <div class="section"><h3>Inventory pulse</h3><div class="kv"><span>Positions</span><strong>${scopedInventory.length}</strong></div><div class="kv"><span>On hand</span><strong>${scopedInventory.reduce((total, position) => total + Number(position.on_hand || 0), 0)}</strong></div><div class="kv"><span>In transit</span><strong>${scopedInventory.reduce((total, position) => total + Number(position.in_transit || 0), 0)}</strong></div></div>
    <div class="section"><h3>Identity boundary</h3><p class="empty">Registry owns stable identity and runtime presence. Catalog owns this business assignment, its memory, authority, actions, and outcomes.</p></div>
  `;
  els.inspectorBody.querySelectorAll('[data-explain-type]').forEach(button => button.addEventListener('click', async () => {
    const evidence = await api(`/v1/evidence/explain?entity_type=${encodeURIComponent(button.dataset.explainType)}&id=${encodeURIComponent(button.dataset.explainId)}`);
    renderObjectInspector(`Explain why · ${evidence.claim_class}`, evidence);
  }));
  els.inspectorBody.querySelectorAll('[data-room-control]').forEach(button => button.addEventListener('click', async () => {
    const action = button.dataset.roomControl;
    if (action === 'reassign') return renderReassignChooser(shell);
    if (action === 'retire') return renderRetirementChooser(shell);
    button.disabled = true;
    try {
      let body = { action, actor: 'web-ui' };
      if (action === 'compare') body.shell_ids = (state.agentNetwork?.shells || []).filter(item => item.id !== shell.id).slice(0, 2).map(item => item.id);
      if (action === 'constrain') {
        const rule = authorityRules[0];
        if (!rule) throw new Error('Create an authority rule before constraining this Shell.');
        body.rule = { action_type: rule.action_type, mode: 'recommend', scope_keys: rule.scope_keys, thresholds: rule.thresholds, source: { interface: 'agent_operating_room', prior_rule_id: rule.id } };
      }
      if (action === 'approve') body.item_id = inboxItems.find(item => item.status === 'pending')?.id;
      if (action === 'clone') body.shell = { id: `shell-clone-${Date.now()}`, name: `${shell.name} Scenario Twin` };
      if (action === 'replay') {
        const prior = autonomyRuns.find(run => autonomyPrograms.some(program => program.id === run.program_id));
        body.replay = { program_id: prior.program_id, as_of: prior.as_of, snapshot: prior.snapshot, recommendation: prior.recommendation, expected_value: prior.expected_value, policy_checks: prior.policy_checks, actual_outcome: prior.actual_outcome, counterfactual_limitations: prior.counterfactual_limitations, truth_class: prior.truth_class, idempotency_key: `web-operating-room:${shell.id}:${Date.now()}` };
      }
      const result = await api(`/v1/agent-operating-rooms/${encodeURIComponent(shell.id)}/control`, { method: 'POST', body: JSON.stringify(body) });
      renderObjectInspector(`${shell.name} · ${action}`, result);
      if (['pause','resume','clone','constrain','approve'].includes(action)) { await refreshAll(); state.view = 'agents'; setActiveNav('agents'); await renderAgents(); }
    } catch (error) { renderObjectInspector(`Operating-room ${action} error`, { ok: false, message: error.message }); }
    finally { button.disabled = false; }
  }));
}

function renderReassignChooser(shell) {
  const scopes = state.agentNetwork?.scopes || [];
  els.inspectorBody.innerHTML = `<div class="section"><h3>Reassign ${escapeHtml(shell.name)}</h3><p>Choose a material scope. The prior Shell version remains in immutable history.</p><div class="choice-grid">${scopes.slice(0, 24).map(scope => `<button data-reassign-scope="${escapeAttribute(scope.id)}"><strong>${escapeHtml(scope.name)}</strong><small>${escapeHtml(scope.dimension)}</small></button>`).join('')}</div></div>`;
  els.inspectorBody.querySelectorAll('[data-reassign-scope]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const result = await api(`/v1/agent-operating-rooms/${encodeURIComponent(shell.id)}/control`, { method: 'POST', body: JSON.stringify({ action: 'reassign', scope_selectors: { scope_ids: [button.dataset.reassignScope] }, reason: 'Operator-selected scope reassignment', actor: 'web-ui' }) });
      await refreshAll(); state.view = 'agents'; setActiveNav('agents'); await renderAgents(); renderObjectInspector('Scope reassigned with history', result);
    } catch (error) { renderObjectInspector('Reassignment error', { ok: false, message: error.message }); }
  }));
}

function renderRetirementChooser(shell) {
  const successors = (state.agentNetwork?.shells || []).filter(item => item.id !== shell.id && !['retired','draft'].includes(item.status));
  els.inspectorBody.innerHTML = `<div class="section retirement-preview"><h3>Retire ${escapeHtml(shell.name)}</h3><p>Choose a successor. Assignments, capabilities, and opaque memory references transfer; new work freezes; budgets close; lineage stays readable.</p><div class="choice-grid">${successors.map(item => `<button data-retire-to="${escapeAttribute(item.id)}"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.archetype)} successor</small></button>`).join('')}</div><p class="empty">No credential values are accepted or exposed. This control does not depend on a human gate to complete the project.</p></div>`;
  els.inspectorBody.querySelectorAll('[data-retire-to]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      const result = await api(`/v1/agent-operating-rooms/${encodeURIComponent(shell.id)}/control`, { method: 'POST', body: JSON.stringify({ action: 'retire', retirement: { successor_shell_id: button.dataset.retireTo, reason: 'Operator-confirmed consolidation from the agent operating room.' }, actor: 'web-ui' }) });
      await refreshAll(); state.view = 'agents'; setActiveNav('agents'); await renderAgents(); renderObjectInspector('Retirement completed with lineage', result);
    } catch (error) { renderObjectInspector('Retirement error', { ok: false, message: error.message }); }
  }));
}

function agentScopedInventory(shell) {
  const positions = state.agentNetwork?.inventory?.positions || [];
  const itemBySku = new Map(state.items.map(item => [item.sku, item]));
  return positions.filter(position => {
    const item = itemBySku.get(position.sku) || {};
    if (shell.id === 'shell-demo-cascadia') return position.facility === 'west-dc';
    if (shell.id === 'shell-demo-beacon') return position.facility === 'northeast-dc';
    if (shell.id === 'shell-demo-summit') return item.brand === 'Summit Track';
    if (shell.id === 'shell-demo-current') return item.brand === 'Tidewater Labs';
    if (shell.id === 'shell-demo-pulse') return item.category === 'wearables';
    return true;
  });
}

function renderAgentContractInspector(contract) {
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Contract</span><strong>${escapeHtml(contract.contract)}</strong></div>
    <div class="section"><h3>North star</h3><p>${escapeHtml(contract.north_star)}</p></div>
    <div class="section"><h3>Bottom-up loop</h3>${renderList(contract.operating_loop || [])}</div>
    <div class="section"><h3>Autonomy modes</h3>${renderTags(contract.autonomy_modes || [])}</div>
  `;
}

function filterItems(items = []) {
  return items.filter(item => (
    (!state.filters.category || item.category === state.filters.category)
    && (!state.filters.brand || item.brand === state.filters.brand)
    && (!state.filters.status || item.status === state.filters.status)
  ));
}

function syncItemFilterOptions() {
  const optionSet = key => [...new Set(state.items.map(item => item[key]).filter(Boolean))].sort((left, right) => left.localeCompare(right));
  setSelectOptions(els.categoryFilter, 'All categories', optionSet('category'), state.filters.category);
  setSelectOptions(els.brandFilter, 'All brands', optionSet('brand'), state.filters.brand);
  setSelectOptions(els.statusFilter, 'All states', optionSet('status'), state.filters.status);
}

function setSelectOptions(select, label, options, selected) {
  const valueStillExists = !selected || options.includes(selected);
  if (!valueStillExists) {
    selected = '';
    if (select === els.categoryFilter) state.filters.category = '';
    if (select === els.brandFilter) state.filters.brand = '';
    if (select === els.statusFilter) state.filters.status = '';
  }
  select.innerHTML = [
    `<option value="">${escapeHtml(label)}</option>`,
    ...options.map(option => `<option value="${escapeAttribute(option)}" ${option === selected ? 'selected' : ''}>${escapeHtml(option)}</option>`)
  ].join('');
}

function renderItemTelemetry(items = []) {
  if (!items.length) return '';
  const categories = new Set(items.map(item => item.category).filter(Boolean)).size;
  const brands = new Set(items.map(item => item.brand).filter(Boolean)).size;
  const statuses = new Set(items.map(item => item.status).filter(Boolean)).size;
  return `
    <section class="operator-strip" aria-label="Item master summary">
      <div class="telemetry-card"><span>Rows</span><strong>${items.length}</strong></div>
      <div class="telemetry-card"><span>Categories</span><strong>${categories}</strong></div>
      <div class="telemetry-card"><span>Brands</span><strong>${brands}</strong></div>
      <div class="telemetry-card"><span>States</span><strong>${statuses}</strong></div>
    </section>
  `;
}

async function renderInventory() {
  useListMode();
  els.listTitle.textContent = 'SKU · Sales · Inventory · Logistics';
  els.listMeta.textContent = 'Loading shared supply and demand context';
  const [inventory, dashboard, logistics] = await Promise.all([
    api('/v1/inventory/positions?limit=500'),
    api('/v1/forecasts/dashboard?granularity=sku&increment=weeks'),
    api('/v1/logistics-exceptions')
  ]);
  state.inventoryCockpit = { inventory, dashboard, logistics };
  renderInventoryCockpit();
}

function renderInventoryCockpit() {
  const cockpit = state.inventoryCockpit || { inventory: { positions: [] }, dashboard: { table: { rows: [], buckets: [] } }, logistics: { exceptions: [] } };
  const positions = cockpit.inventory.positions || [];
  const exceptions = cockpit.logistics.exceptions || [];
  const dashboardRows = cockpit.dashboard.table?.rows || [];
  const exceptionSkus = new Set(exceptions.flatMap(item => item.item_ids || []));
  const filter = state.inventoryCockpitFilter;
  const visible = positions.filter(position => filter === 'all' || filter === 'reorder' && position.below_reorder || filter === 'logistics' && exceptionSkus.has(position.sku));
  const rowFor = sku => dashboardRows.find(row => row.key === sku || (row.skus || []).includes(sku));
  const bucketValue = (bucket, key) => Number(bucket?.effective?.[key] ?? bucket?.raw?.[key] ?? 0);
  const totalsFor = row => (row?.buckets || []).reduce((totals, bucket) => {
    if (bucket.kind === 'actual') { totals.units_sold += bucketValue(bucket, 'units_sold'); totals.revenue += bucketValue(bucket, 'revenue_sold'); }
    else totals.projected_units += bucketValue(bucket, 'projected_units');
    return totals;
  }, { units_sold: 0, revenue: 0, projected_units: 0 });
  const portfolio = dashboardRows.reduce((totals, row) => {
    const values = totalsFor(row); totals.units_sold += values.units_sold; totals.revenue += values.revenue; totals.projected_units += values.projected_units; return totals;
  }, { units_sold: 0, revenue: 0, projected_units: 0 });
  const onHand = positions.reduce((total, row) => total + Number(row.on_hand || 0), 0);
  const available = positions.reduce((total, row) => total + Number(row.available || 0), 0);
  const inTransit = positions.reduce((total, row) => total + Number(row.in_transit || 0), 0);
  const atRisk = positions.filter(row => row.below_reorder).length;
  const asOf = cockpit.dashboard.subscriber_payload?.generated_at || 'local current snapshot';
  const sourceCount = cockpit.dashboard.subscriber_payload?.lineage?.source_data_refs?.length || 0;
  els.listMeta.textContent = `${visible.length} of ${positions.length} positions · ${filter} queue`;
  els.list.innerHTML = `
    <section class="cockpit-context" aria-label="Shared supply and demand context"><span><strong>As of</strong>${escapeHtml(asOf)}</span><span><strong>Units</strong>units · USD</span><span><strong>Source</strong>${sourceCount} lineage sets</span><span><strong>Scenario</strong>${escapeHtml(cockpit.dashboard.assumption_set?.name || cockpit.dashboard.assumption_set?.id || 'canonical')}</span><span><strong>Truth</strong>fixture actual · scenario forecast</span></section>
    <section class="cockpit-metrics" aria-label="SKU sales inventory and logistics metrics">
      ${cockpitMetric('Actual sales', portfolio.units_sold.toLocaleString(), `$${formatMoney(portfolio.revenue)} revenue`, 'fixture')}
      ${cockpitMetric('Projected demand', Math.round(portfolio.projected_units).toLocaleString(), 'units · selected scenario', 'scenario')}
      ${cockpitMetric('Available / on hand', `${available.toLocaleString()} / ${onHand.toLocaleString()}`, `${inTransit.toLocaleString()} in transit`, 'fixture')}
      ${cockpitMetric('Supply risk', atRisk.toLocaleString(), 'positions below reorder', atRisk ? 'attention' : 'production')}
      ${cockpitMetric('Logistics', exceptions.length.toLocaleString(), 'evaluated exceptions', exceptions.length ? 'attention' : 'production')}
    </section>
    <div class="cockpit-queues" role="group" aria-label="Portfolio exception queues">
      <button class="${filter === 'all' ? 'active' : ''}" data-cockpit-filter="all">All positions <strong>${positions.length}</strong></button>
      <button class="${filter === 'reorder' ? 'active' : ''}" data-cockpit-filter="reorder">Below reorder <strong>${atRisk}</strong></button>
      <button class="${filter === 'logistics' ? 'active' : ''}" data-cockpit-filter="logistics">Logistics linked <strong>${positions.filter(row => exceptionSkus.has(row.sku)).length}</strong></button>
      <span>Choose a queue, then a SKU. Actions stay in the resident dossier.</span>
    </div>
    <div class="cockpit-table-scroll"><table class="cockpit-table"><caption>Supply and demand share the same time, unit, source, and scenario context</caption><thead><tr><th>SKU</th><th>Facility / location</th><th>Actual sales</th><th>Projected demand</th><th>On hand</th><th>Available</th><th>In transit</th><th>Reorder</th><th>State</th></tr></thead><tbody>
      ${visible.map(position => { const row = rowFor(position.sku); const totals = totalsFor(row); const identity=productIdentityForSku(position.sku); return `<tr><td><button class="product-table-button" data-cockpit-sku="${escapeAttribute(position.sku)}">${operatorProductIdentity(identity,{title:identity.product_name||identity.sku_name||identity.name||position.sku,subtitle:position.sku,size:'compact'})}</button></td><td>${escapeHtml(position.facility)} / ${escapeHtml(position.location)}</td><td>${Math.round(totals.units_sold).toLocaleString()} units</td><td>${Math.round(totals.projected_units).toLocaleString()} units</td><td>${Number(position.on_hand || 0).toLocaleString()}</td><td>${Number(position.available || 0).toLocaleString()}</td><td>${Number(position.in_transit || 0).toLocaleString()}</td><td>${Number(position.reorder_point || 0).toLocaleString()}</td><td><span class="badge">${position.below_reorder ? 'below reorder' : exceptionSkus.has(position.sku) ? 'logistics exception' : 'stocked'}</span></td></tr>`; }).join('') || '<tr><td colspan="9">No positions in this exception queue.</td></tr>'}
    </tbody></table></div>`;
  els.list.querySelectorAll('[data-cockpit-filter]').forEach(button => button.addEventListener('click', () => { state.inventoryCockpitFilter = button.dataset.cockpitFilter; renderInventoryCockpit(); }));
  els.list.querySelectorAll('[data-cockpit-sku]').forEach(button => button.addEventListener('click', async () => {
    const sku = button.dataset.cockpitSku;
    const item = await api(`/v1/items/${encodeURIComponent(sku)}`);
    state.selected = item.item;
    const positionsForSku = positions.filter(row => row.sku === sku);
    const forecast = rowFor(sku);
    const linkedExceptions = exceptions.filter(row => (row.item_ids || []).includes(sku));
    els.inspectorBody.scrollTop = 0;
    renderObjectInspector(`${sku} operating dossier`, {
      context: { as_of: asOf, units: ['units', 'USD'], scenario: cockpit.dashboard.assumption_set?.id || 'canonical', source_lineage: cockpit.dashboard.subscriber_payload?.lineage?.source_data_refs || [] },
      item: item.item,
      sales_and_forecast: totalsFor(forecast),
      inventory_positions: positionsForSku,
      logistics_exceptions: linkedExceptions,
      on_demand_actions: ['open item master', 'open forecast node', 'preview inventory plan', 'inspect evidence']
    });
  }));
}

function cockpitMetric(label, value, note, valueKind) {
  return `<article><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(note)}</small><em data-value-kind="${escapeAttribute(valueKind)}">${escapeHtml(valueKind)}</em></article>`;
}

async function renderForecasts() {
  useListMode();
  els.listTitle.textContent = 'Forecast Dashboard';
  els.listMeta.textContent = 'Loading forecast dashboard';
  const params = new URLSearchParams({
    ...state.forecastFilters,
    category: state.filters.category,
    brand: state.filters.brand,
    state: state.filters.status
  });
  const [runs, dashboard, experimentation] = await Promise.all([
    api('/v1/forecasts/runs'),
    api(`/v1/forecasts/dashboard?${params.toString()}`),
    api(`/v1/forecasts/experiments?${params.toString()}`)
  ]);
  state.forecastDashboard = dashboard;
  state.forecastExperimentation = experimentation;
  const rows = dashboard.table.rows.filter(row => [row.key, row.label, row.level, row.risk_state, ...(row.skus || [])]
    .join(' ')
    .toLowerCase()
    .includes(els.searchInput.value.trim().toLowerCase()));
  const maxOffset = Math.max(0, rows.length - state.forecastWindow.size);
  state.forecastWindow.offset = Math.min(state.forecastWindow.offset, maxOffset);
  const windowRows = rows.slice(state.forecastWindow.offset, state.forecastWindow.offset + state.forecastWindow.size);
  const visibleDashboard = { ...dashboard, table: { ...dashboard.table, rows: windowRows } };
  els.listMeta.textContent = `${state.forecastWindow.offset + 1}-${Math.min(rows.length, state.forecastWindow.offset + windowRows.length)} of ${rows.length} rows / ${runs.forecast_runs.length} runs`;
  els.list.className = 'list forecast-dashboard';
  els.list.innerHTML = `
    ${renderForecastControls(dashboard)}
    ${renderForecastGraph(dashboard.graph)}
    <div class="result-window" role="status" aria-live="polite"><span>Bounded result window ${state.forecastWindow.offset + 1}-${Math.min(rows.length, state.forecastWindow.offset + windowRows.length)} of ${rows.length}</span><button data-forecast-window="previous" ${state.forecastWindow.offset === 0 ? 'disabled' : ''}>Previous 40</button><button data-forecast-window="next" ${state.forecastWindow.offset + state.forecastWindow.size >= rows.length ? 'disabled' : ''}>Next 40</button></div>
    ${renderForecastTable(visibleDashboard)}
  `;
  els.list.querySelectorAll('[data-forecast-window]').forEach(button => button.addEventListener('click', () => {
    state.forecastWindow.offset = Math.max(0, state.forecastWindow.offset + (button.dataset.forecastWindow === 'next' ? state.forecastWindow.size : -state.forecastWindow.size));
    renderForecasts();
  }));
  attachForecastDashboardInteractions(visibleDashboard);
  renderForecastDashboardInspector(visibleDashboard, experimentation, runs.forecast_runs);
}

function renderForecastControls(dashboard) {
  const filters = dashboard.filters || {};
  const option = (value, label, selected) => `<option value="${escapeAttribute(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(label || value)}</option>`;
  return `
    <section class="forecast-controls" aria-label="Forecast controls">
      <label>Level<select data-forecast-control="granularity">${(filters.granularities || []).map(value => option(value, value, state.forecastFilters.granularity)).join('')}</select></label>
      <label>Increment<select data-forecast-control="increment">${(filters.increments || []).map(value => option(value, value, state.forecastFilters.increment)).join('')}</select></label>
      <label>Sort<select data-forecast-control="sort_by">
        <option value="">Default</option>
        ${(filters.supply_sort_modes || []).map(value => option(value, value.replace(/_/g, ' '), state.forecastFilters.sort_by)).join('')}
      </select></label>
      <label>Direction<select data-forecast-control="sort_direction">
        ${option('asc', 'Lowest first', state.forecastFilters.sort_direction)}
        ${option('desc', 'Highest first', state.forecastFilters.sort_direction)}
      </select></label>
      <label>In stock<select data-forecast-control="in_stock">
        ${option('', 'Any', state.forecastFilters.in_stock)}
        ${option('true', 'In stock', state.forecastFilters.in_stock)}
        ${option('false', 'Not in stock', state.forecastFilters.in_stock)}
      </select></label>
      <label>On order<select data-forecast-control="on_order">
        ${option('', 'Any', state.forecastFilters.on_order)}
        ${option('true', 'On order', state.forecastFilters.on_order)}
        ${option('false', 'No order', state.forecastFilters.on_order)}
      </select></label>
      <label>Logic<select data-forecast-control="supply_logic">
        ${option('and', 'AND', state.forecastFilters.supply_logic)}
        ${option('or', 'OR', state.forecastFilters.supply_logic)}
      </select></label>
    </section>
  `;
}

function renderForecastGraph(graph = {}) {
  const series = graph.series || [];
  const maxDemand = Math.max(1, ...series.map(point => Number(point.demand_units || 0)));
  return `
    <section class="forecast-graph" aria-label="Forecast visualization">
      ${series.map(point => `
        <article class="forecast-bar ${point.kind}">
          <div class="bar-track"><span style="height:${Math.max(4, Math.round((point.demand_units / maxDemand) * 100))}%"></span></div>
          <strong>${escapeHtml(point.label)}</strong>
          <small>${Math.round(point.demand_units)} units / $${formatMoney(point.revenue)}</small>
        </article>
      `).join('')}
    </section>
  `;
}

function renderForecastTable(dashboard) {
  const buckets = dashboard.table.buckets || [];
  const rows = dashboard.table.rows || [];
  return `
    <section class="forecast-table-wrap" aria-label="Forecast actuals and projections">
      <table class="forecast-table">
        <thead>
          <tr>
            <th>Scope</th>
            ${buckets.map(bucket => `<th><span>${escapeHtml(bucket.label)}</span><small>${escapeHtml(bucket.kind)}</small></th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map((row, rowIndex) => `
            <tr>
              <th>
                ${renderForecastScopeIdentity(row)}
              </th>
              ${row.buckets.map((bucket, bucketIndex) => renderForecastCell(row, bucket, rowIndex, bucketIndex)).join('')}
            </tr>
            <tr class="yoy-row">
              <th>YoY</th>
              ${row.buckets.map(bucket => `<td>${bucket.yoy.units_variance_percent > 0 ? '+' : ''}${bucket.yoy.units_variance_percent}%</td>`).join('')}
            </tr>
          `).join('') || `<tr><td colspan="${buckets.length + 1}">No forecast rows match the active filters.</td></tr>`}
        </tbody>
      </table>
    </section>
  `;
}

function renderForecastScopeIdentity(row = {}) {
  const sku = row.level === 'sku' ? row.key : Number(row.sku_count) === 1 ? row.skus?.[0] : '';
  const subtitle = `${row.level} / ${row.sku_count} SKU / ${row.risk_state}`;
  if (!sku) return `<strong>${escapeHtml(row.label)}</strong><small>${escapeHtml(subtitle)}</small>`;
  return operatorProductIdentity(productIdentityForSku(sku), { title: row.label, subtitle, size: 'compact' });
}

function renderForecastCell(row, bucket, rowIndex, bucketIndex) {
  if (bucket.kind === 'actual') {
    return `
      <td class="actual-cell">
        <strong>${Math.round(bucket.effective.units_sold || 0)}</strong>
        <small>$${formatMoney(bucket.effective.revenue_sold)} rev</small>
        <small>$${formatMoney(bucket.effective.total_cost)} cost</small>
      </td>
    `;
  }
  return `
    <td class="forecast-cell">
      <strong>${Math.round(bucket.effective.projected_units || 0)}</strong>
      <small>$${formatMoney(bucket.effective.projected_revenue)} rev</small>
      <small>${bucket.supply.on_hand_time_units} ${escapeHtml(bucket.supply.time_unit)} supply</small>
      <small>${bucket.supply.on_order_units} on order</small>
      <div class="override-row">
        <input data-forecast-override-value="${rowIndex}:${bucketIndex}" type="number" inputmode="decimal" placeholder="Override" />
        <button data-forecast-override="${rowIndex}:${bucketIndex}" aria-label="Apply forecast override">Apply</button>
      </div>
    </td>
  `;
}

function attachForecastDashboardInteractions(dashboard) {
  els.list.querySelectorAll('[data-forecast-control]').forEach(control => {
    control.addEventListener('change', () => {
      state.forecastFilters[control.dataset.forecastControl] = control.value;
      renderForecasts();
    });
  });
  els.list.querySelectorAll('[data-forecast-override]').forEach(button => {
    button.addEventListener('click', async () => {
      const [rowIndex, bucketIndex] = button.dataset.forecastOverride.split(':').map(Number);
      const row = dashboard.table.rows[rowIndex];
      const bucket = row?.buckets[bucketIndex];
      const input = els.list.querySelector(`[data-forecast-override-value="${rowIndex}:${bucketIndex}"]`);
      const value = Number(input?.value || 0);
      if (!row || !bucket || !Number.isFinite(value) || value <= 0) return;
      await api('/v1/forecasts/overrides', {
        method: 'POST',
        body: JSON.stringify({
          scope_level: row.level,
          scope_key: row.key,
          bucket_start: bucket.bucket_start,
          bucket_end: bucket.bucket_end,
          field: 'projected_units',
          original_value: bucket.effective.projected_units,
          value,
          reason_code: 'operator_table_override',
          rationale: `Web override for ${row.label} ${bucket.label}`,
          actor: 'web-ui'
        })
      });
      await renderForecasts();
    });
  });
}

function renderForecastDashboardInspector(dashboard, experimentation, runs = []) {
  const firstRow = dashboard.table.rows[0];
  const comparison = experimentation.comparison || {};
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Rows</span><strong>${dashboard.table.rows.length}</strong></div>
    <div class="kv"><span>Increment</span><strong>${escapeHtml(dashboard.table.increment)}</strong></div>
    <div class="kv"><span>Granularity</span><strong>${escapeHtml(dashboard.table.granularity)}</strong></div>
    <div class="kv"><span>Runs</span><strong>${runs.length}</strong></div>
    <div class="section">
      <h3>Active Assumption Set</h3>
      <p class="empty">${escapeHtml(dashboard.assumption_set?.name || 'No assumption set')}</p>
    </div>
    <div class="section">
      <h3>Experimentation</h3>
      ${renderList((experimentation.assumption_sets || []).slice(0, 4).map(set => `${set.name}: ${set.scope_level}/${set.scope_key}`))}
      <div class="kv"><span>Comparison</span><strong>${escapeHtml(comparison.winner?.method || comparison.winner?.key || 'not run')}</strong></div>
    </div>
    <div class="section">
      <h3>Supply Snapshot</h3>
      ${firstRow ? renderList(firstRow.buckets.filter(bucket => bucket.kind === 'forecast').slice(0, 4).map(bucket => `${bucket.label}: ${bucket.supply.on_hand_time_units} ${bucket.supply.time_unit}, ${bucket.supply.risk_state}`)) : '<p class="empty">No rows.</p>'}
    </div>
    <div class="section">
      <h3>Subscriber Payload</h3>
      <p class="empty">${escapeHtml(dashboard.subscriber_payload.contract)} / ${dashboard.subscriber_payload.rows.length} rows / raw and effective values included.</p>
    </div>
  `;
}

async function renderMarket() {
  useListMode();
  if (!state.market) {
    try {
      await loadMarket({ render: false });
    } catch (error) {
      els.listTitle.textContent = 'Market Prices';
      els.listMeta.textContent = 'Unavailable';
      els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
      return;
    }
  }
  const query = els.searchInput.value.trim().toLowerCase();
  const snapshots = (state.market.snapshots || []).filter(snapshot => [snapshot.sku, snapshot.sku_name, snapshot.asin, snapshot.status]
    .join(' ')
    .toLowerCase()
    .includes(query));
  const listings = (state.market.listings || []).filter(snapshot => [snapshot.sku, snapshot.sku_name, snapshot.asin, snapshot.status, snapshot.title, snapshot.brand]
    .join(' ')
    .toLowerCase()
    .includes(query));
  els.listTitle.textContent = 'Market Prices';
  els.listMeta.textContent = `${state.market.points.length} price points / ${listings.length} listings / ${state.market.media.length} media`;
  els.list.innerHTML = [
    ...listings.map(snapshot => `
    <article class="row product-row" data-listing-snapshot="${escapeAttribute(snapshot.id)}">
      ${operatorProductIdentity(productIdentityForSku(snapshot.sku,{...snapshot,name:snapshot.title||snapshot.sku_name||snapshot.sku}),{title:snapshot.title||snapshot.sku_name||snapshot.sku,subtitle:`${snapshot.sku} / ${snapshot.brand||'Amazon'} / ${snapshot.asin||'no asin'} / ${snapshot.rating?`${snapshot.rating} stars`:snapshot.status}`})}
      <span class="badge">listing</span>
    </article>
  `),
    ...snapshots.map(snapshot => `
    <article class="row product-row" data-market-snapshot="${escapeAttribute(snapshot.id)}">
      ${operatorProductIdentity(productIdentityForSku(snapshot.sku,snapshot),{title:snapshot.sku_name||snapshot.sku,subtitle:`${snapshot.sku} / ${snapshot.source||'market'} / ${snapshot.asin||'no asin'} / ${snapshot.retrieved_at}`})}
      <span class="badge">${escapeHtml(snapshot.status)}</span>
    </article>
  `)
  ].join('') || '<p class="empty">No market snapshots yet. Paste a UPC, ASIN, Camel URL, or Amazon URL and click Retrieve.</p>';
  els.list.querySelectorAll('[data-listing-snapshot]').forEach(row => {
    row.addEventListener('click', () => {
      const snapshot = state.market.listings.find(item => item.id === row.dataset.listingSnapshot);
      if (snapshot) renderListingInspector(snapshot);
    });
  });
  els.list.querySelectorAll('[data-market-snapshot]').forEach(row => {
    row.addEventListener('click', () => {
      const snapshot = state.market.snapshots.find(item => item.id === row.dataset.marketSnapshot);
      if (snapshot) renderSnapshotInspector(snapshot);
    });
  });
  renderMarketOverview();
}

async function renderWorkbench() {
  useListMode();
  els.listTitle.textContent = 'Import Workbench';
  els.listMeta.textContent = 'Loading mapping, connector, and performance scaffolds';
  const mapping = starterMapping();
  const sampleRecords = [starterSourceRecord()];
  try {
    const [mappings, preview, contracts, reports] = await Promise.all([
      api('/v1/import-mappings'),
      api('/v1/import-mappings/preview', {
        method: 'POST',
        body: JSON.stringify({ source: 'web-preview', mapping, records: sampleRecords })
      }),
      api('/v1/connectors/contracts'),
      api('/v1/performance/reports')
    ]);
    state.workbench = { mappings, preview, contracts, reports };
    const rows = [
      ...mappings.mappings.map(item => ({ kind: 'mapping', title: item.name, subtitle: `${item.source_type} / ${Object.keys(item.field_map || {}).length} fields`, item })),
      { kind: 'preview', title: 'Starter mapping preview', subtitle: `${preview.cells.length} source-to-canonical cells`, item: preview },
      ...contracts.contracts.map(item => ({ kind: 'contract', title: item.name, subtitle: `${item.domain} / ${item.direction} / ${item.status}`, item })),
      ...reports.reports.map(item => ({ kind: 'performance', title: `Performance ${item.result}`, subtitle: `${item.measured_skus} SKUs / target ${item.sku_target}`, item }))
    ];
    els.listMeta.textContent = `${mappings.mappings.length} mappings / ${contracts.contracts.length} contracts / ${reports.reports.length} reports`;
    els.list.innerHTML = rows.map((row, index) => `
      <article class="row" data-workbench-row="${index}">
        <div>
          <strong>${escapeHtml(row.title)}</strong>
          <small>${escapeHtml(row.subtitle)}</small>
        </div>
        <span class="badge">${escapeHtml(row.kind)}</span>
      </article>
    `).join('') || '<p class="empty">No workbench objects yet.</p>';
    els.list.querySelectorAll('[data-workbench-row]').forEach(row => {
      row.addEventListener('click', () => renderObjectInspector(rows[Number(row.dataset.workbenchRow)].title, rows[Number(row.dataset.workbenchRow)].item));
    });
    renderWorkbenchInspector(state.workbench);
  } catch (error) {
    els.listMeta.textContent = 'Unavailable';
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  }
}

async function renderQuality() {
  useListMode();
  els.listTitle.textContent = 'Quality Loop';
  els.listMeta.textContent = 'Loading MDM, digital, and forecast quality queues';
  try {
    const [duplicates, digital, forecastQuality] = await Promise.all([
      api('/v1/mdm/duplicates'),
      api('/v1/digital-products'),
      api('/v1/forecasts/quality')
    ]);
    state.quality = { duplicates, digital, forecastQuality };
    const rows = [
      ...duplicates.candidates.map(item => ({ kind: 'duplicate', title: `${item.sku} -> ${item.duplicate_sku}`, subtitle: `${Math.round(item.confidence * 100)}% / ${item.status}`, skus:[item.sku,item.duplicate_sku], item })),
      ...duplicates.merge_events.map(item => ({ kind: 'merge', title: item.id, subtitle: `${item.status} / ${item.actor}`, item })),
      ...digital.digital_products.map(item => ({ kind: 'digital', title: item.sku, subtitle: `${item.version || 'unversioned'} / ${item.release_lifecycle}`, sku:item.sku, item })),
      ...forecastQuality.quality_events.map(item => ({ kind: 'forecast', title: item.sku, subtitle: `abs error ${item.absolute_error} / ${item.miss_reason || 'quality'}`, sku:item.sku, item })),
      ...forecastQuality.actuals.map(item => ({ kind: 'actual', title: item.sku, subtitle: `${item.actual} actual / ${item.location}`, sku:item.sku, item }))
    ];
    els.listMeta.textContent = `${duplicates.candidates.length} candidates / ${digital.digital_products.length} digital / ${forecastQuality.quality_events.length} forecast quality`;
    els.list.innerHTML = rows.map((row, index) => `
      <article class="row ${row.sku||row.skus?'product-row':''}" data-quality-row="${index}">
        ${row.sku||row.skus?operatorQueueProductIdentity(row):`<div><strong>${escapeHtml(row.title)}</strong><small>${escapeHtml(row.subtitle)}</small></div>`}
        <span class="badge">${escapeHtml(row.kind)}</span>
      </article>
    `).join('') || '<p class="empty">No quality queue rows yet.</p>';
    els.list.querySelectorAll('[data-quality-row]').forEach(row => {
      row.addEventListener('click', () => renderObjectInspector(rows[Number(row.dataset.qualityRow)].title, rows[Number(row.dataset.qualityRow)].item));
    });
    renderQualityInspector(state.quality);
  } catch (error) {
    els.listMeta.textContent = 'Unavailable';
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  }
}

async function renderOps() {
  useListMode();
  els.listTitle.textContent = 'Operations';
  if (state.auth.status !== 'signed_in') {
    els.listMeta.textContent = 'Auth required';
    els.list.innerHTML = '<p class="empty auth-error">Reconnect the local session to load operations scaffolds.</p>';
    return;
  }
  els.listMeta.textContent = 'Loading production scaffolds';
  try {
    const ops = await loadOps({ render: false });
    const rows = opsRows(ops).filter(row => [row.kind, row.title, row.subtitle]
      .join(' ')
      .toLowerCase()
      .includes(els.searchInput.value.trim().toLowerCase()));
    els.listMeta.textContent = `${rows.length} rows / ${ops.summary.connector_runs} connector runs / ${ops.summary.quality_work_orders} work orders`;
    els.list.innerHTML = `
      ${renderOpsActionGroups()}
      ${rows.map((row, index) => {const sku=['forecast','pricing','lifecycle','ledger'].includes(row.kind)?row.item?.sku:'';return `
        <article class="row ${sku?'product-row':''}" data-ops-row="${index}">
          ${sku?operatorQueueProductIdentity({...row,sku}):`<div><strong>${escapeHtml(row.title)}</strong><small>${escapeHtml(row.subtitle)}</small></div>`}
          <span class="badge">${escapeHtml(row.kind)}</span>
        </article>
      `;}).join('') || '<p class="empty">No operation rows yet. Run a scaffold action above.</p>'}
    `;
    els.list.querySelectorAll('[data-ops-row]').forEach(row => {
      row.addEventListener('click', () => renderObjectInspector(rows[Number(row.dataset.opsRow)].title, rows[Number(row.dataset.opsRow)].item));
    });
    els.list.querySelectorAll('[data-ops-action]').forEach(button => {
      button.addEventListener('click', async event => {
        event.stopPropagation();
        await runOpsAction(button.dataset.opsAction);
      });
    });
    renderOpsInspector(ops);
  } catch (error) {
    els.listMeta.textContent = 'Unavailable';
    els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
  }
}

async function renderGovernance() {
  useListMode();
  els.listTitle.textContent = 'Governance';
  const roles = await api('/v1/roles');
  const identities = await api('/v1/identities');
  els.listMeta.textContent = `${roles.roles.length} roles / ${identities.identities.length} identities`;
  els.list.innerHTML = roles.roles.map(role => `
    <article class="row">
      <div>
        <strong>${escapeHtml(role.name)}</strong>
        <small>${escapeHtml(role.description)}</small>
      </div>
      <span class="badge">${role.scopes.length}</span>
    </article>
  `).join('');
}

async function renderCards() {
  useCardMode();
  if (!state.hapaCards) {
    try {
      await loadHapaCards({ render: false });
    } catch (error) {
      els.listTitle.textContent = 'Hapa Cards';
      els.listMeta.textContent = 'Unavailable';
      els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
      return;
    }
  }
  const data = state.hapaCards;
  const query = els.searchInput.value.trim().toLowerCase();
  const cards = data.cards.filter(card => [card.id, card.name, card.card_kind, card.source_node, ...(card.skills || []), ...(card.tags || [])]
    .join(' ')
    .toLowerCase()
    .includes(query));
  els.listTitle.textContent = 'Hapa Cards';
  els.listMeta.textContent = `${data.cards.length} cards / ${data.placements.length} placements / ${data.processes.length} processes`;
  els.list.innerHTML = `
    <section class="card-rack">
      ${cards.map(card => hapaCardRow(card)).join('') || '<p class="empty compact">No cards.</p>'}
    </section>
    <section class="card-zone-grid">
      ${renderCardDropZones(data)}
    </section>
  `;
  attachCardInteractions();
  const activeCard = data.cards.find(card => card.id === state.activeCardId);
  if (activeCard) renderCardInspector(activeCard);
  else renderCardOverview(data);
}

async function renderAudit() {
  useListMode();
  els.listTitle.textContent = 'Audit';
  const payload = await api('/v1/audit-events');
  els.listMeta.textContent = `${payload.audit_events.length} events`;
  els.list.innerHTML = payload.audit_events.map(event => `
    <article class="row">
      <div>
        <strong>${escapeHtml(event.action)}</strong>
        <small>${escapeHtml(event.created_at)} / ${escapeHtml(event.summary)}</small>
      </div>
      <span class="badge">${escapeHtml(event.actor)}</span>
    </article>
  `).join('') || '<p class="empty">No audit events.</p>';
}

async function renderBoard() {
  if (!state.board) {
    try {
      await loadBoard({ render: false });
    } catch (error) {
      els.listTitle.textContent = 'Kanban Board';
      els.listMeta.textContent = 'Unavailable';
      els.list.innerHTML = `<p class="empty">${escapeHtml(error.message)}</p>`;
      return;
    }
  }
  const board = state.board;
  const query = els.searchInput.value.trim().toLowerCase();
  els.list.className = 'list kanban-list';
  els.listTitle.textContent = 'Kanban Board';
  els.listMeta.textContent = board.available
    ? `${board.summary.done} done / ${board.summary.total_tasks} cards / ${board.event_count} events`
    : 'No board log found';

  els.list.innerHTML = board.columns.map(column => {
    const tasks = column.tasks.filter(task => matchesTask(task, query));
    return `
      <section class="kanban-column" data-column="${escapeHtml(column.id)}">
        <header>
          <span>${escapeHtml(column.title)}</span>
          <strong>${tasks.length}</strong>
        </header>
        <div class="task-stack">
          ${tasks.map(task => taskCard(task)).join('') || '<p class="empty compact">No cards.</p>'}
        </div>
      </section>
    `;
  }).join('');

  els.list.querySelectorAll('[data-task-id]').forEach(card => {
    const inspect = () => {
      const task = findBoardTask(card.dataset.taskId);
      if (task) renderTaskInspector(task);
    };
    card.addEventListener('click', inspect);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        inspect();
      }
    });
  });
  renderBoardInspector(board);
}

function taskCard(task) {
  return `
    <article class="task-card" data-task-id="${escapeHtml(task.id)}" role="button" tabindex="0">
      <div class="task-card-head">
        <strong>${escapeHtml(task.id)}</strong>
        <span class="badge priority">${escapeHtml(task.priority)}</span>
      </div>
      <h3>${escapeHtml(task.title)}</h3>
      <p>${escapeHtml(task.description)}</p>
      <div class="task-meta">
        <span>${escapeHtml(task.lane)}</span>
        <span>${escapeHtml(task.owner)}</span>
      </div>
    </article>
  `;
}

function renderBoardInspector(board) {
  const summary = board.summary;
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Project</span><strong>${escapeHtml(board.project_id)}</strong></div>
    <div class="kv"><span>Cards</span><strong>${summary.done} done / ${summary.total_tasks} total</strong></div>
    <div class="kv"><span>Future</span><strong>${summary.future_backlog} backlog / ${summary.blocked} blocked</strong></div>
    <div class="kv"><span>Events</span><strong>${board.event_count || 0}</strong></div>
    <div class="section">
      <h3>Latest checkpoints</h3>
      ${board.checkpoints.map(checkpoint => `
        <article class="checkpoint">
          <strong>${escapeHtml(checkpoint.title)}</strong>
          <p>${escapeHtml(checkpoint.summary)}</p>
          <small>${escapeHtml(checkpoint.created_at || '')}</small>
        </article>
      `).join('') || '<p class="empty">No checkpoints yet.</p>'}
    </div>
    ${summary.done === summary.total_tasks ? `
      <div class="surface-status">
        <span class="dot ok"></span>
        <div>
          <strong>Board drained</strong>
          <p>Append the next refill tranche to continue the work cycle.</p>
        </div>
      </div>
    ` : ''}
  `;
}

function renderTaskInspector(task) {
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Task</span><strong>${escapeHtml(task.id)}</strong></div>
    <div class="kv"><span>Title</span><strong>${escapeHtml(task.title)}</strong></div>
    <div class="kv"><span>Status</span><strong>${escapeHtml(task.column)}</strong></div>
    <div class="kv"><span>Lane</span><strong>${escapeHtml(task.lane)}</strong></div>
    <div class="kv"><span>Owner</span><strong>${escapeHtml(task.owner)}</strong></div>
    <div class="kv"><span>Updated</span><strong>${escapeHtml(task.updated_at || '')}</strong></div>
    <div class="section">
      <h3>Description</h3>
      <p class="detail-copy">${escapeHtml(task.description)}</p>
    </div>
    <div class="section">
      <h3>Acceptance</h3>
      ${renderList(task.acceptance)}
    </div>
    <div class="section">
      <h3>Evidence</h3>
      ${renderList(task.evidence)}
    </div>
    <div class="section">
      <h3>Requirements</h3>
      ${renderTags(task.requirements)}
    </div>
  `;
}

function renderMarketOverview() {
  const summaryRows = (state.market.summary || []).map(row => `
    <div class="kv"><span>${escapeHtml(row.price_type)}</span><strong>${row.points} points / avg $${formatMoney(row.average)}</strong></div>
  `).join('');
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Price snapshots</span><strong>${(state.market.snapshots || []).length}</strong></div>
    <div class="kv"><span>Listing snapshots</span><strong>${(state.market.listings || []).length}</strong></div>
    <div class="kv"><span>Price points</span><strong>${(state.market.points || []).length}</strong></div>
    <div class="kv"><span>Media assets</span><strong>${(state.market.media || []).length}</strong></div>
    <div class="section">
      <h3>Price history summary</h3>
      ${summaryRows || '<p class="empty">No price history points stored yet.</p>'}
    </div>
    <div class="section">
      <h3>Latest listing media</h3>
      ${renderMediaGrid((state.market.media || []).filter(asset => asset.media_type === 'image').slice(0, 8))}
    </div>
  `;
}

function renderMarketInspector(payload) {
  if (payload.listing_snapshot) {
    renderListingInspector(payload.listing_snapshot, payload.media || []);
    return;
  }
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Status</span><strong>${escapeHtml(payload.retrieval.provider_status)}</strong></div>
    <div class="kv"><span>Item</span><strong>${escapeHtml(payload.item.sku)}</strong></div>
    <div class="kv"><span>Stored</span><strong>${payload.inserted_points} price points</strong></div>
    <div class="section">
      <h3>Warnings</h3>
      ${renderList(payload.retrieval.warnings || [])}
    </div>
    <div class="section">
      <h3>Identifiers</h3>
      ${renderTags(Object.entries(payload.snapshot.identifiers || {}).map(([key, value]) => `${key}: ${value}`))}
    </div>
  `;
}

function renderListingInspector(snapshot, suppliedMedia = null) {
  const media = suppliedMedia || (state.market.media || []).filter(asset => asset.sku === snapshot.sku);
  const images = media.filter(asset => asset.media_type === 'image');
  const documents = [
    ...(snapshot.documents || []),
    ...media.filter(asset => asset.media_type === 'document').map(asset => ({ label: asset.alt || asset.variant, url: asset.url }))
  ];
  els.inspectorBody.innerHTML = `
    ${images[0] ? `<img class="hero-media" src="${escapeAttribute(images[0].url)}" alt="${escapeAttribute(images[0].alt || snapshot.title || snapshot.sku)}">` : ''}
    <div class="kv"><span>Listing</span><strong>${escapeHtml(snapshot.sku)}</strong></div>
    <div class="kv"><span>Title</span><strong>${escapeHtml(snapshot.title || snapshot.sku_name)}</strong></div>
    <div class="kv"><span>Brand</span><strong>${escapeHtml(snapshot.brand || '')}</strong></div>
    <div class="kv"><span>Price</span><strong>${snapshot.price ? `$${formatMoney(snapshot.price)}` : 'n/a'}${snapshot.list_price ? ` / list $${formatMoney(snapshot.list_price)}` : ''}</strong></div>
    <div class="kv"><span>Reviews</span><strong>${snapshot.rating || 'n/a'} stars / ${snapshot.review_count || 0} ratings</strong></div>
    <div class="kv"><span>Velocity</span><strong>${escapeHtml(snapshot.bought_in_last_month || 'n/a')}</strong></div>
    <div class="section">
      <h3>Media</h3>
      ${renderMediaGrid(images.slice(0, 12))}
    </div>
    <div class="section">
      <h3>About this item</h3>
      ${renderList(snapshot.feature_bullets || [])}
    </div>
    <div class="section">
      <h3>Description</h3>
      <p class="detail-copy">${escapeHtml(snapshot.description || 'No listing description stored.')}</p>
    </div>
    <div class="section">
      <h3>Documents</h3>
      ${documents.length ? documents.map(document => `<a class="doc-link" href="${escapeAttribute(document.url)}" target="_blank" rel="noreferrer">${escapeHtml(document.label || 'Document')}</a>`).join('') : '<p class="empty">No documents stored.</p>'}
    </div>
  `;
}

function renderSnapshotInspector(snapshot) {
  const points = state.market.points.filter(point => point.snapshot_id === snapshot.id || point.asin === snapshot.asin).slice(0, 20);
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Snapshot</span><strong>${escapeHtml(snapshot.id)}</strong></div>
    <div class="kv"><span>SKU</span><strong>${escapeHtml(snapshot.sku)}</strong></div>
    <div class="kv"><span>ASIN</span><strong>${escapeHtml(snapshot.asin || '')}</strong></div>
    <div class="kv"><span>Status</span><strong>${escapeHtml(snapshot.status)}</strong></div>
    <div class="section">
      <h3>Identifiers</h3>
      ${renderTags(Object.entries(snapshot.identifiers || {}).map(([key, value]) => `${key}: ${value}`))}
    </div>
    <div class="section">
      <h3>Recent points</h3>
      ${points.map(point => `<div class="kv"><span>${escapeHtml(point.price_type)}</span><strong>$${formatMoney(point.price)} / ${escapeHtml(point.observed_at)}</strong></div>`).join('') || '<p class="empty">No point-level history in this snapshot.</p>'}
    </div>
    <div class="section">
      <h3>Warnings</h3>
      ${renderList(snapshot.warnings || [])}
    </div>
  `;
}

function renderMediaGrid(media = []) {
  return media.length
    ? `<div class="media-grid">${media.map(asset => `
        <a class="media-thumb" href="${escapeAttribute(asset.url)}" target="_blank" rel="noreferrer">
          <img src="${escapeAttribute(asset.url)}" alt="${escapeAttribute(asset.alt || asset.variant || 'Product media')}">
          <span>${escapeHtml(asset.variant || asset.media_type)}</span>
        </a>
      `).join('')}</div>`
    : '<p class="empty">No media assets stored yet.</p>';
}

function renderWorkbenchInspector(workbench) {
  const preview = workbench.preview;
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Saved mappings</span><strong>${workbench.mappings.mappings.length}</strong></div>
    <div class="kv"><span>Connector contracts</span><strong>${workbench.contracts.contracts.length}</strong></div>
    <div class="kv"><span>Performance reports</span><strong>${workbench.reports.reports.length}</strong></div>
    <div class="section">
      <h3>Source-to-canonical preview</h3>
      ${(preview.cells || []).map(cell => `<div class="kv"><span>${escapeHtml(cell.source)}</span><strong>${escapeHtml(cell.target)} = ${escapeHtml(cell.mapped)}</strong></div>`).join('') || '<p class="empty">No mapping cells.</p>'}
    </div>
    <div class="section">
      <h3>Unit conversion</h3>
      <div class="kv"><span>weight_lbs</span><strong>${escapeHtml(preview.preview?.[0]?.weight || '')} lb</strong></div>
    </div>
  `;
}

function renderQualityInspector(quality) {
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Duplicate queue</span><strong>${quality.duplicates.candidates.length}</strong></div>
    <div class="kv"><span>Merge events</span><strong>${quality.duplicates.merge_events.length}</strong></div>
    <div class="kv"><span>Digital products</span><strong>${quality.digital.digital_products.length}</strong></div>
    <div class="kv"><span>Forecast actuals</span><strong>${quality.forecastQuality.actuals.length}</strong></div>
    <div class="kv"><span>Quality events</span><strong>${quality.forecastQuality.quality_events.length}</strong></div>
    <div class="section">
      <h3>Open duplicate reasons</h3>
      ${renderList(quality.duplicates.candidates.flatMap(candidate => candidate.reasons || []).slice(0, 12))}
    </div>
    <div class="section">
      <h3>Forecast remediation</h3>
      ${renderList(quality.forecastQuality.quality_events.map(event => event.remediation).slice(0, 8))}
    </div>
  `;
}

function renderCardOverview(data) {
  const latest = data.runs[0];
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Cards</span><strong>${data.cards.length}</strong></div>
    <div class="kv"><span>Placements</span><strong>${data.placements.length}</strong></div>
    <div class="kv"><span>Processes</span><strong>${data.processes.length}</strong></div>
    <div class="section">
      <h3>Repeating processes</h3>
      ${data.processes.map(process => `
        <div class="kv"><span>${escapeHtml(process.process_key)}</span><strong>${escapeHtml(process.cadence)} / ${escapeHtml(process.target_domain)}</strong></div>
      `).join('') || '<p class="empty">No processes.</p>'}
    </div>
    <div class="section">
      <h3>Latest run</h3>
      ${latest ? `<div class="kv"><span>${escapeHtml(latest.process_key)}</span><strong>${escapeHtml(latest.result?.decision || latest.status)} / ${escapeHtml(latest.actor)}</strong></div>` : '<p class="empty">No decision runs.</p>'}
    </div>
    <div class="section">
      <h3>Active placements</h3>
      ${data.placements.slice(0, 12).map(placement => {
        const card = resolveHapaCardRecord(placement);
        return `<div class="kv card-identity-kv"><span>${escapeHtml(placement.role)}</span><div>${operatorHapaCardIdentity(card, { size: 'compact' })}<small class="card-route-meta">${escapeHtml(placement.target_type)}:${escapeHtml(placement.target_id)}</small></div></div>`;
      }).join('') || '<p class="empty">No placements.</p>'}
    </div>
  `;
}

function renderCardInspector(card) {
  const placements = (state.hapaCards?.placements || []).filter(placement => placement.card_id === card.id);
  const commerce = card.product_identity?.commerce || {};
  els.inspectorBody.innerHTML = `
    <div class="product-identity-hero hapa-card-identity-hero">${operatorHapaCardIdentity(card, { size: 'inspector', titleTag: 'h3' })}</div>
    <div class="kv"><span>Product class</span><strong>Specialized Hapa Card</strong></div>
    <div class="kv"><span>Card ID</span><strong>${escapeHtml(card.id)}</strong></div>
    <div class="kv"><span>Kind</span><strong>${escapeHtml(card.card_kind)}</strong></div>
    <div class="kv"><span>Source</span><strong>${escapeHtml(card.source_node || '')}</strong></div>
    <div class="kv"><span>Commerce link</span><strong>${escapeHtml(commerce.link_state || 'unlinked')} · ${escapeHtml(commerce.projection_state || 'not_projected')}</strong></div>
    <div class="kv"><span>Media truth</span><strong>${card.product_identity?.primary_media ? 'Explicit source-linked media' : 'Generated marker · source art unavailable'}</strong></div>
    <div class="section">
      <h3>Skills</h3>
      ${renderTags(card.skills || [])}
    </div>
    <div class="section">
      <h3>Context</h3>
      <p class="detail-copy">${escapeHtml(card.context?.voice || card.context?.decision_bias || 'No card context stored.')}</p>
      ${renderList(card.context?.checks || [])}
    </div>
    <div class="section">
      <h3>Placements</h3>
      ${placements.map(placement => `<div class="kv"><span>${escapeHtml(placement.role)}</span><strong>${escapeHtml(placement.target_type)}:${escapeHtml(placement.target_id)} / ${escapeHtml(placement.decision_mode)}</strong></div>`).join('') || '<p class="empty">No placements for this card.</p>'}
    </div>
  `;
}

function renderPlacementInspector(placement) {
  const card = resolveHapaCardRecord(placement);
  els.inspectorBody.innerHTML = `
    <div class="product-identity-hero hapa-card-identity-hero">${operatorHapaCardIdentity(card, { size: 'inspector', titleTag: 'h3' })}</div>
    <div class="kv"><span>Product class</span><strong>Specialized Hapa Card</strong></div>
    <div class="kv"><span>Target</span><strong>${escapeHtml(placement.target_type)}:${escapeHtml(placement.target_id)}</strong></div>
    <div class="kv"><span>Role</span><strong>${escapeHtml(placement.role)}</strong></div>
    <div class="kv"><span>Mode</span><strong>${escapeHtml(placement.decision_mode)}</strong></div>
    <div class="section">
      <h3>Context</h3>
      <p class="detail-copy">${escapeHtml(card.context?.decision_bias || card.context?.voice || '')}</p>
    </div>
  `;
}

function renderDecisionInspector(payload) {
  const result = payload.result || payload.run?.result || {};
  const bundle = result.execution_context || payload.context?.context_bundle || {};
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Decision</span><strong>${escapeHtml(result.decision || payload.run?.status || 'completed')}</strong></div>
    <div class="kv"><span>Process</span><strong>${escapeHtml(payload.run?.process_key || payload.context?.process_key || '')}</strong></div>
    <div class="kv"><span>Routed cards</span><strong>${(result.routed_cards || []).length}</strong></div>
    <div class="kv"><span>Required reviews</span><strong>${(result.required_reviews || []).length}</strong></div>
    <div class="section">
      <h3>Routed cards</h3>
      ${(result.routed_cards || []).map(route => {
        const card = resolveHapaCardRecord(route);
        return `<div class="kv card-identity-kv"><span>${escapeHtml(route.role)}</span><div>${operatorHapaCardIdentity(card, { size: 'compact' })}<small class="card-route-meta">${escapeHtml(route.decision_mode)}</small></div></div>`;
      }).join('') || '<p class="empty">No cards routed.</p>'}
    </div>
    <div class="section">
      <h3>Execution notes</h3>
      ${renderList(bundle.execution_notes || [])}
    </div>
    <div class="section">
      <h3>Next actions</h3>
      ${renderList(result.next_actions || [])}
    </div>
  `;
}

function renderObjectInspector(title, object) {
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Object</span><strong>${escapeHtml(title)}</strong></div>
    <div class="section">
      <h3>Payload</h3>
      <pre class="json-block">${escapeHtml(JSON.stringify(object, null, 2))}</pre>
    </div>
  `;
}

function hapaCardRow(card) {
  return `
    <article class="hapa-card-row ${state.activeCardId === card.id ? 'selected' : ''}" draggable="true" data-card-id="${escapeAttribute(card.id)}" role="button" tabindex="0">
      <div class="hapa-card-row-copy">
        ${operatorHapaCardIdentity(card, { size: 'card' })}
        <small class="hapa-card-skills">${escapeHtml((card.skills || []).slice(0, 3).join(', ') || 'No declared skills')}</small>
      </div>
      <span class="badge">${escapeHtml(card.card_kind)}</span>
    </article>
  `;
}

function renderCardDropZones(data) {
  const groups = [
    {
      title: 'Governance roles',
      zones: [
        { label: 'Catalog Admin', placement_type: 'governance_role', target_type: 'role', target_id: 'catalog_admin', role: 'advisor', decision_mode: 'context', priority: 20 },
        { label: 'Product Steward', placement_type: 'governance_role', target_type: 'role', target_id: 'product_data_steward', role: 'advisor', decision_mode: 'context', priority: 20 },
        { label: 'Inventory Planner', placement_type: 'governance_role', target_type: 'role', target_id: 'inventory_planner', role: 'advisor', decision_mode: 'context', priority: 20 },
        { label: 'Demand Planner', placement_type: 'governance_role', target_type: 'role', target_id: 'demand_planner', role: 'advisor', decision_mode: 'context', priority: 20 }
      ]
    },
    {
      title: 'Catalog/SKU governance',
      zones: [
        { label: 'In-stock', placement_type: 'catalog_domain', target_type: 'catalog_domain', target_id: 'in-stock', role: 'governor', decision_mode: 'review_required', priority: 10 },
        { label: 'Forecasting', placement_type: 'catalog_domain', target_type: 'catalog_domain', target_id: 'forecasting', role: 'governor', decision_mode: 'review_required', priority: 10 },
        { label: 'SKU Governance', placement_type: 'catalog_domain', target_type: 'catalog_domain', target_id: 'sku-governance', role: 'governor', decision_mode: 'review_required', priority: 10 },
        { label: 'All Decisions', placement_type: 'global', target_type: 'governance', target_id: 'all-decisions', role: 'protocol', decision_mode: 'context', priority: 5 }
      ]
    },
    {
      title: 'Repeating processes',
      zones: data.processes.map(process => ({
        label: process.name,
        placement_type: 'process',
        target_type: 'process',
        target_id: process.process_key,
        role: 'governor',
        decision_mode: 'review_required',
        priority: 10,
        process: true
      }))
    }
  ];
  return groups.map(group => `
    <div class="drop-group">
      <h3>${escapeHtml(group.title)}</h3>
      ${group.zones.map(zone => cardDropZone(zone, data.placements)).join('')}
    </div>
  `).join('');
}

function cardDropZone(zone, placements) {
  const placed = placements.filter(placement =>
    placement.placement_type === zone.placement_type
    && placement.target_type === zone.target_type
    && placement.target_id === zone.target_id
  );
  return `
    <div class="drop-zone"
      data-drop-zone="true"
      data-placement-type="${escapeAttribute(zone.placement_type)}"
      data-target-type="${escapeAttribute(zone.target_type)}"
      data-target-id="${escapeAttribute(zone.target_id)}"
      data-role="${escapeAttribute(zone.role)}"
      data-decision-mode="${escapeAttribute(zone.decision_mode)}"
      data-priority="${escapeAttribute(zone.priority)}"
      tabindex="0"
      role="region"
      aria-label="${escapeAttribute(`${zone.label} Hapa Card placement zone`)}">
      <div>
        <strong>${escapeHtml(zone.label)}</strong>
        <small>${escapeHtml(zone.role)} / ${escapeHtml(zone.decision_mode)}</small>
      </div>
      <div class="drop-zone-actions">
        <button class="mini-action" data-place-selected="true" aria-label="Place selected Hapa Card on ${escapeAttribute(zone.label)}">Place</button>
        ${zone.process ? `<button class="mini-action" data-run-process="${escapeAttribute(zone.target_id)}" aria-label="Run ${escapeAttribute(zone.label)}">Run</button>` : ''}
      </div>
      <div class="placement-pile">
        ${placed.map(placement => `<span class="placement-pill">${operatorHapaCardIdentity(resolveHapaCardRecord(placement), { size: 'compact', subtitle: placement.role })}</span>`).join('') || '<span class="placement-pill empty-pill">open</span>'}
      </div>
    </div>
  `;
}

function attachCardInteractions() {
  els.list.querySelectorAll('[data-card-id]').forEach(row => {
    const card = state.hapaCards.cards.find(item => item.id === row.dataset.cardId);
    row.addEventListener('pointerdown', () => {
      state.activeCardId = row.dataset.cardId;
      els.list.querySelectorAll('[data-card-id]').forEach(item => item.classList.toggle('selected', item.dataset.cardId === state.activeCardId));
    });
    row.addEventListener('dragstart', event => {
      state.dragCardId = row.dataset.cardId;
      event.dataTransfer.setData('text/plain', row.dataset.cardId);
      event.dataTransfer.effectAllowed = 'copy';
    });
    row.addEventListener('dragend', () => {
      state.dragCardId = '';
    });
    const inspect = () => {
      state.activeCardId = row.dataset.cardId;
      if (card) renderCardInspector(card);
      els.list.querySelectorAll('[data-card-id]').forEach(item => item.classList.toggle('selected', item.dataset.cardId === state.activeCardId));
    };
    row.addEventListener('click', inspect);
    row.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        inspect();
      }
    });
  });
  els.list.querySelectorAll('[data-drop-zone]').forEach(zone => {
    zone.addEventListener('dragover', event => {
      event.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', async event => {
      event.preventDefault();
      zone.classList.remove('drag-over');
      const cardId = event.dataTransfer.getData('text/plain') || state.dragCardId;
      state.dragCardId = '';
      if (cardId) await placeCardOnZone(cardId, zone.dataset);
    });
    zone.addEventListener('click', event => {
      if (!event.target.closest('button')) renderZoneInspector(zone.dataset);
    });
    zone.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target === zone) {
        event.preventDefault();
        renderZoneInspector(zone.dataset);
      }
    });
  });
  els.list.querySelectorAll('[data-place-selected]').forEach(button => {
    button.addEventListener('click', async event => {
      event.stopPropagation();
      const zone = button.closest('[data-drop-zone]');
      const cardId = state.activeCardId;
      if (!cardId) {
        renderZoneInspector(zone.dataset);
        const notice = document.createElement('p');
        notice.className = 'empty card-placement-notice';
        notice.textContent = 'Select a Hapa Card first, then choose Place.';
        els.inspectorBody.prepend(notice);
        return;
      }
      await placeCardOnZone(cardId, zone.dataset);
    });
  });
  els.list.querySelectorAll('[data-run-process]').forEach(button => {
    button.addEventListener('click', async event => {
      event.stopPropagation();
      await runDecisionProcess(button.dataset.runProcess);
    });
  });
}

function renderZoneInspector(zone) {
  const placements = (state.hapaCards?.placements || []).filter(placement =>
    placement.placement_type === zone.placementType
    && placement.target_type === zone.targetType
    && placement.target_id === zone.targetId
  );
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Target</span><strong>${escapeHtml(zone.targetType)}:${escapeHtml(zone.targetId)}</strong></div>
    <div class="kv"><span>Default role</span><strong>${escapeHtml(zone.role)}</strong></div>
    <div class="kv"><span>Mode</span><strong>${escapeHtml(zone.decisionMode)}</strong></div>
    <div class="section">
      <h3>Placed cards</h3>
      ${placements.map(placement => `<div class="kv card-identity-kv"><span>${escapeHtml(placement.role)}</span>${operatorHapaCardIdentity(resolveHapaCardRecord(placement), { size: 'compact', subtitle: placement.decision_mode })}</div>`).join('') || '<p class="empty">No cards placed here.</p>'}
    </div>
  `;
}

async function placeCardOnZone(cardId, zone) {
  const payload = await api('/v1/hapa-card-placements', {
    method: 'POST',
    body: JSON.stringify({
      card_id: cardId,
      placement_type: zone.placementType,
      target_type: zone.targetType,
      target_id: zone.targetId,
      role: zone.role,
      decision_mode: zone.decisionMode,
      priority: Number(zone.priority || 50),
      actor: 'web-ui',
      metadata: { surface: 'web-cards', placed_by: 'drag-drop' }
    })
  });
  await loadHapaCards({ render: false });
  await renderCards();
  renderPlacementInspector(payload.placement);
}

async function runDecisionProcess(processKey) {
  const payload = await api('/v1/hapa-decisions/run', {
    method: 'POST',
    body: JSON.stringify({
      process_key: processKey,
      subject_type: 'process',
      subject_id: processKey,
      actor: 'web-ui'
    })
  });
  await loadHapaCards({ render: false });
  await renderCards();
  renderDecisionInspector(payload);
}

function opsRows(ops) {
  const row = (kind, title, subtitle, item) => ({ kind, title: title || kind, subtitle: subtitle || '', item });
  return [
    ...(ops.schema || []).map(item => row('schema', item.version, `${item.status} / ${item.name}`, item)),
    ...(ops.import_review_rows || []).map(item => row('review', `Row ${item.row_index}`, `${item.status} / ${item.batch_source}`, item)),
    ...(ops.connector_runs || []).map(item => row('connector', item.connector_name || item.connector_id, `${item.mode} / ${item.status} / ${item.fetched_count} fetched`, item)),
    ...(ops.identity_sessions || []).map(item => row('session', item.identity_name || item.identity_id, `${item.status} / expires ${item.expires_at}`, item)),
    ...(ops.forecast_comparisons || []).map(item => row('forecast', item.sku, `${item.location} / winner ${item.winner?.key || 'none'}`, item)),
    ...(ops.market_provider_runs || []).map(item => row('market', item.provider, `${item.status} / ${item.lookup}`, item)),
    ...(ops.projection_exports || []).map(item => row('projection', item.dataset, `${item.target} / ${item.row_count} rows`, item)),
    ...(ops.pricing_scenarios || []).map(item => row('pricing', item.sku, `$${formatMoney(item.recommended_price)} recommended`, item)),
    ...(ops.lifecycle_events || []).map(item => row('lifecycle', item.sku, `${item.from_state} -> ${item.to_state}`, item)),
    ...(ops.publishing_runs || []).map(item => row('publish', item.channel, `${item.status} / ${item.sku_count} SKUs`, item)),
    ...(ops.telemetry_registrations || []).map(item => row('telemetry', item.endpoint, `${item.status} / ${item.heartbeat_at}`, item)),
    ...(ops.organizations || []).map(item => row('org', item.name, `${item.kind} / ${item.id}`, item)),
    ...(ops.tenants || []).map(item => row('tenant', item.identity_name, `${item.role} / ${item.organization_name}`, item)),
    ...(ops.inventory_ledger_events || []).map(item => row('ledger', item.sku, `${item.event_type} / balance ${item.balance_after}`, item)),
    ...(ops.inventory_reconciliations || []).map(item => row('reconcile', item.facility, `${item.status} / ${item.discrepancy_count} deltas`, item)),
    ...(ops.quality_rules || []).map(item => row('rule', item.name, `${item.severity} / ${item.owner_role}`, item)),
    ...(ops.quality_work_orders || []).map(item => row('work-order', item.rule_name || item.rule_id, `${item.status} / ${item.message}`, item)),
    ...(ops.desktop_packages || []).map(item => row('desktop', item.platform, `${item.status} / ${item.artifact_ref}`, item)),
    ...(ops.lineage_exports || []).map(item => row('lineage', item.dataset, `${item.status} / ${item.row_count} rows`, item)),
    ...(ops.retention_policies || []).map(item => row('retention', item.name, `${item.dataset} / ${item.status}`, item)),
    ...(ops.backup_runs || []).map(item => row('backup', item.backup_type, `${item.status} / ${item.artifact_ref}`, item)),
    ...(ops.review_evidence_bundles || []).map(item => row('evidence', item.bundle_type, `${item.status} / ${item.artifact_count} artifacts / ${item.test_run_count} tests`, item)),
    ...(ops.event_envelopes || []).map(item => row('event', item.event_type, `${item.object_type}:${item.object_id}`, item)),
    ...(ops.projection_checkpoints || []).map(item => row('checkpoint', item.consumer, `${item.status} / ${item.source} / ${item.row_count} rows`, item)),
    ...(ops.credential_refs || []).map(item => row('credential', item.provider, `${item.status} / ${item.label}`, item)),
    ...(ops.decision_queue_items || []).map(item => row('decision', item.process_key, `${item.status} / ${item.subject_id} / ${item.severity}`, item)),
    ...(ops.trust_attestations || []).map(item => row('trust', item.attestation_type, `${item.status} / ${item.subject}`, item)),
    ...(ops.pilot_runbooks || []).map(item => row('pilot', item.name, `${item.status} / ${item.actor}`, item)),
    ...(ops.release_gate_evaluations || []).map(item => row('gate', item.gate, `${item.status} / ${item.actor}`, item)),
    ...(ops.review_decision_records || []).map(item => row('review-decision', item.subject, `${item.status} / ${item.record_type} / ${item.owner}`, item)),
    ...(ops.pilot_operation_records || []).map(item => row('pilot-op', item.operation_type, `${item.status} / ${item.tenant_id}`, item)),
    ...(ops.platform_hardening_records || []).map(item => row('hardening', item.check_type, `${item.status} / ${item.target}`, item)),
    ...(ops.agent_governance_records || []).map(item => row('agent-gov', item.governance_type, `${item.status} / ${item.process_key}`, item)),
    ...(ops.commercial_readiness_records || []).map(item => row('commercial', item.record_type, `${item.status} / ${item.audience}`, item)),
    ...(ops.next_cycle_artifacts || []).map(item => row('scaffold', item.subject, `historical scaffold / ${item.phase} / excluded from readiness`, item)),
    ...(ops.next_cycle_test_runs || []).map(item => row('synthetic-test', item.test_type, `historical synthetic evidence / ${item.status} / ${item.target}`, item))
  ];
}

async function runOpsAction(action) {
  const routes = {
    schema: ['/v1/schema/migrations', { version: 'catalog-post-mvp-v1', name: 'Post-MVP Hapa operations scaffold', actor: 'web-ui' }],
    session: ['/v1/identity-sessions', { identity_id: 'local_operator', actor: 'web-ui' }],
    connector: ['/v1/connectors/run', { connector_id: 'connector-wms-3pl', mode: 'dry_run', actor: 'web-ui' }],
    projection: ['/v1/projections/sync', { target: 'hapa-lance-node', actor: 'web-ui' }],
    quality: ['/v1/quality/evaluate', { actor: 'web-ui' }],
    publish: ['/v1/publishing/runs', { channel: 'storefront', actor: 'web-ui' }],
    desktop: ['/v1/desktop/packages', { platform: navigator.platform || 'desktop', actor: 'web-ui' }],
    lineage: ['/v1/lineage/exports', { dataset: 'catalog_items', actor: 'web-ui' }],
    backup: ['/v1/backups', { actor: 'web-ui' }]
  };
  const [path, body] = routes[action] || [];
  if (!path) return;
  const payload = await api(path, {
    method: 'POST',
    body: JSON.stringify(body)
  });
  await loadOps({ render: false });
  renderOps();
  renderObjectInspector(`Ops action: ${action}`, payload);
}

function renderOpsInspector(ops) {
  const summary = ops.summary || {};
  const readiness = ops.readiness || { primary: {}, evidence: {}, synthetic_roadmap: {} };
  const primary = readiness.primary || {};
  const evidence = readiness.evidence || {};
  els.inspectorBody.innerHTML = `
    <div class="kv"><span>Real items</span><strong>${primary.real_items || 0}</strong></div>
    <div class="kv"><span>Active sources</span><strong>${primary.active_sources || 0}</strong></div>
    <div class="kv"><span>Quality exceptions</span><strong>${primary.quality_exceptions || 0}</strong></div>
    <div class="kv"><span>Reviewed decisions</span><strong>${primary.reviewed_decisions || 0}</strong></div>
    <div class="kv"><span>Acknowledged projections</span><strong>${primary.acknowledged_projections || 0}</strong></div>
    <div class="kv"><span>Pilot outcomes</span><strong>${primary.pilot_outcomes || 0}</strong></div>
    <div class="section">
      <h3>Truth labels</h3>
      <div class="kv"><span>Fixture proof</span><strong>${evidence.fixture_proof?.items || 0} items / ${evidence.fixture_proof?.batches || 0} batches</strong></div>
      <div class="kv"><span>Scaffold</span><strong>${evidence.scaffold?.roadmap_artifacts || 0} historical artifacts / excluded</strong></div>
      <div class="kv"><span>Live integration</span><strong>${evidence.live_integration?.telemetry_registrations || 0} registrations / ${evidence.live_integration?.acknowledged_projections || 0} acknowledged</strong></div>
      <div class="kv"><span>Human review</span><strong>${evidence.human_review?.reviewed_decisions || 0}</strong></div>
      <div class="kv"><span>Production evidence</span><strong>${evidence.production_evidence?.pilot_outcomes || 0}</strong></div>
    </div>
    <div class="kv"><span>Synthetic roadmap</span><strong>${readiness.synthetic_roadmap?.frozen ? 'frozen' : 'legacy override enabled'}</strong></div>
    <div class="kv"><span>Schema</span><strong>${summary.schema_migrations || 0} migrations / ${summary.connector_runs || 0} connector runs</strong></div>
    <div class="kv"><span>Governance</span><strong>${summary.identity_sessions || 0} sessions / ${summary.organizations || 0} orgs</strong></div>
    <div class="kv"><span>Catalog Ops</span><strong>${summary.projection_exports || 0} projections / ${summary.publishing_runs || 0} publishing runs</strong></div>
    <div class="kv"><span>Quality</span><strong>${summary.quality_rules || 0} rules / ${summary.quality_work_orders || 0} work orders</strong></div>
    <div class="kv"><span>Recovery</span><strong>${summary.backup_runs || 0} backups / ${summary.lineage_exports || 0} lineage exports</strong></div>
    <div class="kv"><span>Alpha Ops</span><strong>${summary.review_evidence_bundles || 0} bundles / ${summary.event_envelopes || 0} events / ${summary.decision_queue_items || 0} decisions</strong></div>
    <div class="kv"><span>Trust & Pilot</span><strong>${summary.trust_attestations || 0} attestations / ${summary.pilot_runbooks || 0} runbooks / ${summary.release_gate_evaluations || 0} gates</strong></div>
    <div class="kv"><span>Review Next</span><strong>${summary.review_decision_records || 0} decisions / ${summary.pilot_operation_records || 0} pilot ops / ${summary.platform_hardening_records || 0} hardening / ${summary.agent_governance_records || 0} agent gov / ${summary.commercial_readiness_records || 0} commercial</strong></div>
    <div class="kv"><span>Historical scaffold</span><strong>${summary.next_cycle_artifacts || 0} artifacts / ${summary.next_cycle_test_runs || 0} synthetic tests / excluded from readiness</strong></div>
  `;
}

function renderOpsActionGroups() {
  return `
    <section class="ops-actions">
      <p class="empty compact"><strong>Synthetic roadmap frozen.</strong> Historical next-cycle records remain readable but do not count as readiness.</p>
      ${opsActionGroups().map(group => `
        <div class="ops-action-group">
          <span>${escapeHtml(group.title)}</span>
          <div>
            ${group.actions.map(([action, label]) => `<button class="mini-action" data-ops-action="${action}">${label}</button>`).join('')}
          </div>
        </div>
      `).join('')}
    </section>
  `;
}

function opsActionGroups() {
  return [
    {
      title: 'Data',
      actions: [['schema', 'Migration'], ['connector', 'Connector'], ['projection', 'Projection'], ['quality', 'Quality']]
    },
    {
      title: 'Identity',
      actions: [['session', 'Session']]
    },
    {
      title: 'Lifecycle',
      actions: [['publish', 'Publish'], ['desktop', 'Desktop'], ['lineage', 'Lineage'], ['backup', 'Backup']]
    },
  ];
}

function findBoardTask(taskId) {
  return state.board?.columns.flatMap(column => column.tasks).find(task => task.id === taskId);
}

function matchesTask(task, query) {
  if (!query) return true;
  return [task.id, task.title, task.description, task.lane, task.owner, task.priority, ...(task.tags || []), ...(task.requirements || [])]
    .join(' ')
    .toLowerCase()
    .includes(query);
}

function useListMode() {
  els.list.className = 'list';
}

function useCardMode() {
  els.list.className = 'list card-list';
}

function setPerspective(perspective) {
  if (!Object.hasOwn(PERSPECTIVE_CONFIG, perspective)) return;
  state.managementContext.perspective = perspective;
  const url = new URL(location.href);
  url.searchParams.set('perspective', perspective);
  history.replaceState({ perspective, view: state.view }, '', url);
  updateManagementShell();
  persistManagementContext();
}

async function setBusinessRole(role) {
  if (!['blended','ecommerce','distributor','manufacturer','reseller'].includes(role)) return;
  state.managementContext.role = role;
  const url = new URL(location.href);
  url.searchParams.set('role', role);
  history.replaceState({ perspective: state.managementContext.perspective, role, view: state.view }, '', url);
  persistManagementContext();
  if (state.auth.status === 'signed_in') await loadAnalyticsContracts();
  updateManagementShell();
  if (state.analyticsNavigation?.routes?.some(route => route.id === state.view && route.kind === 'analytic')) renderAnalyticSwitchboard();
}

function loadSavedWorkspaces() {
  try { return JSON.parse(localStorage.getItem(MANAGEMENT_WORKSPACES_STORAGE_KEY) || '[]'); } catch { return []; }
}

function refreshSavedWorkspaceOptions() {
  const workspaces = loadSavedWorkspaces();
  els.savedWorkspaceSelect.innerHTML = '<option value="">Choose a workspace</option>' + workspaces.map(item => `<option value="${escapeAttribute(item.id)}">${escapeHtml(item.name)}</option>`).join('');
}

function setWorkspaceDensity(density) {
  if (!['comfortable', 'compact', 'focus'].includes(density)) return;
  state.managementContext.density = density;
  document.documentElement.dataset.density = density;
  document.querySelectorAll('[data-density]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.density === density)));
  persistManagementContext();
}

function workspaceSnapshot(id = `workspace-${Date.now()}`) {
  return { id, name: `${PERSPECTIVE_CONFIG[state.managementContext.perspective].label} · ${VIEW_NODE_LABELS[state.view]} · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, context: { ...state.managementContext, activeView: state.view }, filters: { ...state.filters }, layout: { density: state.managementContext.density, resident_inspector: true }, time_context: { last_synced_at: state.managementContext.lastSyncedAt }, address: `?workspace=${id}` };
}

function saveCurrentWorkspace() {
  const snapshot = workspaceSnapshot();
  localStorage.setItem(MANAGEMENT_WORKSPACES_STORAGE_KEY, JSON.stringify([...loadSavedWorkspaces(), snapshot].slice(-20)));
  refreshSavedWorkspaceOptions();
  els.savedWorkspaceSelect.value = snapshot.id;
  els.asyncStatus.textContent = `${snapshot.name}: saved and agent-addressable as ${snapshot.address}.`;
}

function restoreWorkspace(id) {
  const workspace = loadSavedWorkspaces().find(item => item.id === id);
  if (!workspace) return;
  state.managementContext = { ...state.managementContext, ...workspace.context };
  state.filters = { ...state.filters, ...workspace.filters };
  setActiveNav(workspace.context.activeView);
  setWorkspaceDensity(workspace.layout?.density || workspace.context.density || 'comfortable');
  const url = new URL(location.href); url.searchParams.set('workspace', id); url.searchParams.set('perspective', workspace.context.perspective); history.replaceState({ workspace: id }, '', url);
  renderView();
}

async function copyWorkspaceJson() {
  const workspace = loadSavedWorkspaces().find(item => item.id === els.savedWorkspaceSelect.value) || workspaceSnapshot('unsaved-preview');
  await navigator.clipboard?.writeText(JSON.stringify(workspace, null, 2));
  els.asyncStatus.textContent = `${workspace.name}: serialized workspace JSON ready for an agent.`;
}

function openCommandPalette() {
  renderCommandResults('');
  if (!els.commandPalette.open) els.commandPalette.showModal();
  requestAnimationFrame(() => {
    els.commandInput.value = '';
    els.commandInput.focus();
  });
}

function commandIndex() {
  const entries = Object.entries(VIEW_NODE_LABELS).map(([value, label]) => ({
    kind: 'node', value, label, detail: 'Open management node', hint: 'Navigate'
  }));
  entries.push(
    { kind: 'agent', value: 'agents', label: 'Northstar market team', detail: 'Named agent constellation and operating room', hint: 'Agents' },
    { kind: 'scope', value: 'agents', label: 'Geographic management spheres', detail: 'Region, market, facility, and channel coverage', hint: 'Inspect' },
    { kind: 'scope', value: 'agents', label: 'Product and brand spheres', detail: 'Category, product line, brand, and SKU coverage', hint: 'Inspect' },
    { kind: 'flow', value: 'agents', label: 'Signal → learning operating flow', detail: 'Analysis, forecast, decision, allocation, action, receipt, outcome', hint: 'Trace' },
    { kind: 'action', value: 'sync', label: 'Synchronize current context', detail: 'Refresh local truth without changing authority', hint: 'Run' },
    { kind: 'action', value: 'setup', label: 'Open catalog setup', detail: 'Dry-run or import catalog fixtures', hint: 'Open' },
    { kind: 'evidence', value: 'quality', label: 'Quality exceptions', detail: 'Inspect accountable readiness constraints', hint: 'Open' },
    { kind: 'evidence', value: 'audit', label: 'Audit and action receipts', detail: 'Trace provenance, authority, and outcomes', hint: 'Open' },
    { kind: 'command', value: 'executive', label: 'Executive perspective', detail: PERSPECTIVE_CONFIG.executive.scope, hint: 'Switch' },
    { kind: 'command', value: 'operator', label: 'Operator perspective', detail: PERSPECTIVE_CONFIG.operator.scope, hint: 'Switch' },
    { kind: 'command', value: 'agent', label: 'Agent perspective', detail: PERSPECTIVE_CONFIG.agent.scope, hint: 'Switch' },
    { kind: 'command', value: 'evidence', label: 'Evidence perspective', detail: PERSPECTIVE_CONFIG.evidence.scope, hint: 'Switch' }
  );
  for (const workspace of loadSavedWorkspaces()) entries.push({ kind: 'workspace', value: workspace.id, label: workspace.name, detail: `${workspace.context.perspective} · ${workspace.context.activeView} · ${workspace.context.density}`, hint: 'Restore' });
  for (const item of state.items.slice(0, 120)) {
    entries.push({
      kind: 'object',
      value: item.sku,
      label: item.product_name || item.sku_name || item.name || item.sku,
      detail: `${item.sku} · ${item.brand || 'Unbranded'} · ${item.category || 'Uncategorized'}`,
      hint: 'SKU',
      identity: productIdentityForSku(item.sku, item)
    });
  }
  for (const card of (state.hapaCards?.cards || []).slice(0, 120)) {
    entries.push({
      kind: 'card',
      value: card.id,
      label: card.name,
      detail: `${card.source_node || 'local'} · ${card.card_kind || 'card'} · specialized Hapa Card`,
      hint: 'Card',
      card,
      identity: hapaCardProductIdentity(card)
    });
  }
  return entries;
}

function renderCommandResults(query = '') {
  const normalized = query.trim().toLowerCase();
  const entries = commandIndex()
    .filter(entry => !normalized || `${entry.kind} ${entry.label} ${entry.detail} ${entry.value}`.toLowerCase().includes(normalized))
    .slice(0, 18);
  els.commandResults.innerHTML = entries.length
    ? entries.map((entry, index) => `
      <button type="button" class="command-result" role="option" aria-selected="${index === 0}" data-command-kind="${escapeAttribute(entry.kind)}" data-command-value="${escapeAttribute(entry.value)}">
        <span class="command-kind">${escapeHtml(entry.kind)}</span>
        ${entry.kind === 'object'
          ? operatorProductIdentity(entry.identity,{title:entry.label,subtitle:entry.detail,size:'compact'})
          : entry.kind === 'card'
            ? operatorHapaCardIdentity(entry.card, { title: entry.label, subtitle: entry.detail, size: 'compact' })
            : `<span class="command-label"><strong>${escapeHtml(entry.label)}</strong><small>${escapeHtml(entry.detail)}</small></span>`}
        <span class="command-hint">${escapeHtml(entry.hint)}</span>
      </button>
    `).join('')
    : '<p class="empty">No matching object, agent, scope, flow, evidence, action, or command.</p>';
}

function executeCommand(kind, value) {
  els.commandPalette.close();
  if (kind === 'command') {
    setPerspective(value);
    return;
  }
  if (kind === 'workspace') {
    restoreWorkspace(value);
    return;
  }
  if (kind === 'action' && value === 'sync') {
    syncCurrentContext();
    return;
  }
  if (kind === 'action' && value === 'setup') {
    document.querySelector('#setupMenu').open = true;
    document.querySelector('#setupMenu summary').focus();
    return;
  }
  if (kind === 'object') {
    setActiveNav('items');
    els.searchInput.value = value;
    loadItems(value);
    return;
  }
  if (kind === 'card') {
    state.activeCardId = value;
    els.searchInput.value = '';
    setActiveNav('cards');
    renderView();
    return;
  }
  const targetView = Object.hasOwn(VIEW_NODE_LABELS, value) ? value : kind === 'agent' || kind === 'scope' || kind === 'flow' ? 'agents' : null;
  if (targetView) {
    setActiveNav(targetView);
    renderView();
  }
}

function setActiveNav(view) {
  if (!Object.hasOwn(VIEW_NODE_LABELS, view)) return;
  state.view = view;
  state.managementContext.activeView = view;
  if(view!=='storefront') document.title='.hapaCatalog';
  const viewUrl = new URL(location.href);
  viewUrl.searchParams.set('view', view);
  if(view!=='storefront'){viewUrl.searchParams.delete('product');viewUrl.searchParams.delete('storefront');viewUrl.searchParams.delete('offset');}
  history.replaceState({ view }, '', viewUrl);
  document.querySelectorAll('.nav').forEach(item => {
    const active = item.dataset.view === view;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  updateManagementShell();
  persistManagementContext();
}

function marketLookupPayload(lookup) {
  if (/^https?:\/\//i.test(lookup)) return { url: lookup };
  if (/^[A-Z0-9]{10}$/i.test(lookup)) return { asin: lookup.toUpperCase() };
  if (/^\d{8,14}$/.test(lookup.replace(/\D/g, ''))) return { upc: lookup.replace(/\D/g, '') };
  return { asin: lookup };
}

function formatMoney(value) {
  return Number(value || 0).toFixed(2);
}

function renderList(items = []) {
  return items.length
    ? `<ul class="clean-list">${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    : '<p class="empty">No entries.</p>';
}

function renderTags(items = []) {
  return items.length
    ? `<div class="tag-row">${items.map(item => `<span class="badge">${escapeHtml(item)}</span>`).join('')}</div>`
    : '<p class="empty">No tags.</p>';
}

function marketPrimaryMediaForSku(sku = '') {
  return (state.market?.media || []).find(asset => asset.sku === sku && asset.media_type === 'image' && asset.url)
    || (state.market?.media || []).find(asset => asset.sku === sku && asset.url)
    || null;
}

function productIdentityForSku(sku = '', overrides = {}) {
  const card = state.cardCatalog?.products?.items?.find(item => item.sku === sku || item.sku_id === sku || item.product_id === sku) || {};
  const item = state.items.find(candidate => candidate.sku === sku || candidate.sku_id === sku) || {};
  return {
    ...item,
    ...card,
    ...overrides,
    sku: overrides.sku || card.sku || item.sku || sku,
    name: overrides.name || overrides.product_name || overrides.sku_name || card.name || item.product_name || item.sku_name || item.name || sku,
    primary_media: overrides.primary_media || card.primary_media || marketPrimaryMediaForSku(sku)
  };
}

function productIdentityInitials(value = '') {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '◇';
  return words.slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

function stableIdentityHash(value = '') {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function resolveHapaCardRecord(value = {}) {
  const embedded = value.card && typeof value.card === 'object' ? value.card : value;
  const cardId = value.card_id || value.cardId || embedded.id || embedded.card_id || '';
  return (state.hapaCards?.cards || []).find(card => card.id === cardId)
    || embedded
    || { id: cardId, name: cardId || 'Unknown Hapa Card', card_kind: 'card', source_node: 'local' };
}

function hapaCardProductIdentity(value = {}) {
  const card = resolveHapaCardRecord(value);
  const projected = card.product_identity && typeof card.product_identity === 'object' ? card.product_identity : {};
  return {
    ...projected,
    card_id: projected.card_id || card.id,
    identity_code: projected.governance_identity?.local_id || projected.identity_code || card.id,
    product_kind: projected.product_kind || 'specialized_hapa_card',
    name: card.name || projected.name || card.id || 'Unnamed Hapa Card',
    source_family: projected.source_family || card.source_node || 'local',
    specialization: projected.specialization || card.card_kind || 'card',
    category: projected.specialization || card.card_kind || 'card',
    primary_media: projected.primary_media || null
  };
}

function hapaCardKindGlyph(kind = '') {
  const normalized = String(kind).toLowerCase();
  if (normalized === 'avatar') {
    return '<svg viewBox="0 0 32 32" focusable="false"><circle cx="16" cy="11" r="5"></circle><path d="M7 27c1-7 5-10 9-10s8 3 9 10"></path><path d="M4 6l4-2M28 6l-4-2"></path></svg>';
  }
  if (normalized === 'protocol') {
    return '<svg viewBox="0 0 32 32" focusable="false"><path d="M16 3l10 6v14l-10 6-10-6V9z"></path><circle cx="16" cy="11" r="2"></circle><circle cx="11" cy="21" r="2"></circle><circle cx="21" cy="21" r="2"></circle><path d="M16 13v4l-5 2M16 17l5 2"></path></svg>';
  }
  return '<svg viewBox="0 0 32 32" focusable="false"><path d="M16 3l11 13-11 13L5 16z"></path><path d="M10 16h12M16 9v14"></path></svg>';
}

function productIdentityFallbackMarkup(identity = {}, label = '') {
  const initials = productIdentityInitials(label);
  if (identity.product_kind !== 'specialized_hapa_card') return `<span>${escapeHtml(initials)}</span>`;
  const kind = identity.specialization || identity.category || 'card';
  return `<span class="hapa-card-thumb-mark" data-card-mark="${escapeAttribute(kind)}">${hapaCardKindGlyph(kind)}<b>${escapeHtml(initials)}</b></span>`;
}

function operatorProductThumbnail(identity = {}, { size = 'row' } = {}) {
  const media = identity.primary_media || identity.identity_media || identity.media || null;
  const mediaUrl = media?.media_type === 'image' || String(media?.mime_type || '').startsWith('image/')
    ? media?.url
    : media?.poster_url || '';
  const label = identity.name || identity.product_name || identity.sku_name || identity.sku || 'Product';
  const source = identity.taxonomy?.source_family || identity.source_family || identity.category || 'product';
  const productKind = identity.product_kind || 'catalog_product';
  const specialization = identity.specialization || identity.category || '';
  const identityKey = identity.product_id || identity.identity_code || identity.card_id || identity.sku || `${source}:${label}`;
  const hash = stableIdentityHash(`${source}|${identityKey}|${label}`);
  const hue = hash % 360;
  const secondaryHue = (hue + 72 + (hash % 89)) % 360;
  const angle = 18 + (hash % 145);
  const truthLabel = productKind === 'specialized_hapa_card'
    ? mediaUrl ? 'Explicit source-linked Hapa Card thumbnail' : 'Generated Hapa Card identity marker · source art unavailable · not source art'
    : mediaUrl ? 'Source-backed product thumbnail' : 'Generated identity marker · source art unavailable · not source art';
  return `<span class="product-identity-thumb" data-size="${escapeAttribute(size)}" data-state="${mediaUrl ? 'ready' : 'unavailable'}" data-source="${escapeAttribute(source)}" data-product-kind="${escapeAttribute(productKind)}" data-specialization="${escapeAttribute(specialization)}" data-identity-key="${escapeAttribute(identityKey)}" style="--identity-hue:${hue};--identity-hue-2:${secondaryHue};--identity-angle:${angle}deg" title="${escapeAttribute(truthLabel)}" aria-hidden="true">${productIdentityFallbackMarkup({ ...identity, product_kind: productKind, specialization }, label)}${mediaUrl ? `<img src="${escapeAttribute(mediaUrl)}" alt="" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer" draggable="false">` : ''}</span>`;
}

async function recoverProductIdentityThumbnail(image) {
  if (image.dataset.recoveryAttempted === 'true') return;
  image.dataset.recoveryAttempted = 'true';
  let url;
  try { url = new URL(image.currentSrc || image.src, location.href); } catch { return; }
  if (url.origin !== location.origin || !url.pathname.startsWith('/v1/storefront/media/')) return;
  try {
    const response = await authenticatedFetch('/auth/session');
    if (!response.ok || response.hapaSessionRecovered !== true) return;
    url.searchParams.set('session_retry', '1');
    image.hidden = false;
    image.closest('.product-identity-thumb')?.setAttribute('data-state', 'ready');
    image.src = `${url.pathname}${url.search}`;
  } catch {}
}

function operatorProductIdentity(identity = {}, { title = '', subtitle = '', size = 'row', titleTag = 'strong' } = {}) {
  const safeTitleTag = ['strong', 'h2', 'h3'].includes(titleTag) ? titleTag : 'strong';
  const resolvedTitle = title || identity.name || identity.product_name || identity.sku_name || identity.sku || 'Unnamed product';
  return `<span class="product-identity-inline" data-size="${escapeAttribute(size)}">${operatorProductThumbnail(identity, { size })}<span class="product-identity-copy"><${safeTitleTag}>${escapeHtml(resolvedTitle)}</${safeTitleTag}>${subtitle ? `<small>${escapeHtml(subtitle)}</small>` : ''}</span></span>`;
}

function operatorHapaCardIdentity(value = {}, { title = '', subtitle = '', size = 'row', titleTag = 'strong' } = {}) {
  const card = resolveHapaCardRecord(value);
  const identity = hapaCardProductIdentity(card);
  const identitySubtitle = [subtitle, identity.source_family, card.id, identity.specialization]
    .filter(Boolean)
    .join(' · ');
  return `<span class="hapa-card-product-identity" data-hapa-card-id="${escapeAttribute(card.id || identity.card_id || '')}" data-product-identity-class="specialized_hapa_card_product" data-card-kind="${escapeAttribute(identity.specialization)}">${operatorProductIdentity(identity, {
    title: title || card.name || identity.name,
    subtitle: identitySubtitle,
    size,
    titleTag
  })}</span>`;
}

function operatorQueueProductIdentity(row = {}) {
  const skus = [...new Set([...(row.skus || []), row.sku].filter(Boolean))];
  if (!skus.length) return `<span class="product-identity-copy"><strong>${escapeHtml(row.title)}</strong><small>${escapeHtml(row.subtitle)}</small></span>`;
  if (skus.length === 1) return operatorProductIdentity(productIdentityForSku(skus[0]), { title: row.title, subtitle: row.subtitle });
  return `<span class="product-identity-inline" data-size="row" data-pair="true"><span class="product-identity-pair">${skus.slice(0,2).map(sku=>operatorProductThumbnail(productIdentityForSku(sku),{size:'compact'})).join('<i aria-hidden="true">→</i>')}</span><span class="product-identity-copy"><strong>${escapeHtml(row.title)}</strong><small>${escapeHtml(row.subtitle)}</small></span></span>`;
}

function renderInspector(item) {
  els.inspectorBody.innerHTML = `
    <div class="product-identity-hero">${operatorProductIdentity(productIdentityForSku(item.sku, item), { title: item.product_name || item.sku_name || item.sku, subtitle: item.sku, size: 'inspector', titleTag: 'h3' })}</div>
    <div class="kv"><span>SKU</span><strong>${escapeHtml(item.sku)}</strong></div>
    <div class="kv"><span>Name</span><strong>${escapeHtml(item.sku_name)}</strong></div>
    <div class="kv"><span>Product</span><strong>${escapeHtml(item.product_name)}</strong></div>
    <div class="kv"><span>Brand</span><strong>${escapeHtml(item.brand)}</strong></div>
    <div class="kv"><span>Category</span><strong>${escapeHtml(item.category)}</strong></div>
    <div class="kv"><span>Supplier</span><strong>${escapeHtml(item.supplier_name || '')}</strong></div>
    <div class="section">
      <h3>Identifiers</h3>
      ${Object.entries(item.identifiers || {}).map(([key, value]) => `<div class="kv"><span>${escapeHtml(key)}</span><strong>${escapeHtml(value || '')}</strong></div>`).join('')}
    </div>
    <div class="section">
      <h3>Normalized identifiers</h3>
      ${(item.normalized_identifiers || []).map(identifier => `<div class="kv"><span>${escapeHtml(identifier.scheme)}</span><strong>${escapeHtml(identifier.value)} / ${escapeHtml(identifier.source)}</strong></div>`).join('') || '<p class="empty">No normalized identifiers.</p>'}
    </div>
    <div class="section">
      <h3>Inventory</h3>
      ${(item.inventory || []).map(pos => `<div class="kv"><span>${escapeHtml(pos.location)}</span><strong>${pos.available} available / ${pos.on_hand} on hand</strong></div>`).join('') || '<p class="empty">No inventory position.</p>'}
    </div>
    <div class="section">
      <h3>Packaging</h3>
      ${(item.packaging || []).map(pack => `<div class="kv"><span>${escapeHtml(pack.level)}</span><strong>${pack.units_per_pack} units / ${escapeHtml(pack.gtin || '')}</strong></div>`).join('') || '<p class="empty">No packaging.</p>'}
    </div>
    <div class="section">
      <h3>Forecast</h3>
      ${item.forecast ? `<div class="kv"><span>Confidence</span><strong>${Math.round((item.forecast.explanation.confidence || 0) * 100)}%</strong></div>` : '<p class="empty">Run a forecast for this SKU.</p>'}
    </div>
    <div class="section">
      <h3>Forecast quality</h3>
      ${(item.forecast_quality || []).map(event => `<div class="kv"><span>${escapeHtml(event.miss_reason || 'quality')}</span><strong>${event.absolute_error} abs error / ${escapeHtml(event.remediation)}</strong></div>`).join('') || '<p class="empty">No actuals matched to this SKU yet.</p>'}
    </div>
    <div class="section">
      <h3>Market price history</h3>
      ${(item.market || []).map(row => `<div class="kv"><span>${escapeHtml(row.price_type)}</span><strong>${row.points} points / low $${formatMoney(row.lowest)} / high $${formatMoney(row.highest)}</strong></div>`).join('') || '<p class="empty">No market price history stored.</p>'}
    </div>
    <div class="section">
      <h3>Digital product</h3>
      ${item.digital_product ? `<div class="kv"><span>${escapeHtml(item.digital_product.version || 'version')}</span><strong>${escapeHtml(item.digital_product.license || item.digital_product.entitlement || 'digital entitlement')}</strong></div>` : '<p class="empty">No digital product object linked.</p>'}
    </div>
    <div class="section">
      <h3>Amazon listing media</h3>
      ${renderMediaGrid((item.market_listing?.media || []).filter(asset => asset.media_type === 'image').slice(0, 8))}
    </div>
    <div class="section">
      <h3>Amazon listing snapshots</h3>
      ${(item.market_listing?.snapshots || []).map(snapshot => `<div class="kv"><span>${escapeHtml(snapshot.source)}</span><strong>${snapshot.rating || 'n/a'} stars / ${snapshot.review_count || 0} ratings</strong></div>`).join('') || '<p class="empty">No listing snapshots stored.</p>'}
    </div>
  `;
}

function starterMapping() {
  return {
    id: 'mapping-web-starter',
    name: 'Web starter supplier mapping',
    version: 'mapping-v1',
    source_type: 'supplier_portal',
    field_map: {
      sku: 'supplier_item',
      name: 'description',
      brand: 'brand_name',
      category: 'dept',
      gtin: 'barcode',
      supplier: 'supplier_name',
      pack_level: 'uom',
      units_per_pack: 'case_qty',
      weight: 'weight_oz',
      facility: 'warehouse',
      location: 'bin',
      on_hand: 'qty'
    },
    defaults: {
      lifecycle: 'active',
      status: 'active'
    },
    conversions: {
      weight: { from: 'oz', to: 'lb', factor: 0.0625 }
    }
  };
}

function starterSourceRecord() {
  return {
    supplier_item: 'SUP-ALPHA-9',
    description: 'Alpha Ring Size 9',
    brand_name: 'Northstar',
    dept: 'jewelry',
    barcode: '0001112223331',
    supplier_name: 'Supplier Portal Demo',
    uom: 'case',
    case_qty: '12',
    weight_oz: '32',
    warehouse: 'main',
    bin: 'A-01',
    qty: '24'
  };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

setActiveNav(state.view);
setWorkspaceDensity(state.managementContext.density || 'comfortable');
refreshSavedWorkspaceOptions();
if (state.view === 'guide') renderFeatureGuide();
if (automaticSessionRecoveryEnabled) bootstrapAuth();
else {
  setAuthState('signed_out', '', null, 'Signed out. Reconnect to resume the local operator session.');
  renderView();
}
