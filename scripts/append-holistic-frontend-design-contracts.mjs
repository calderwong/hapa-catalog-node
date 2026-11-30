#!/usr/bin/env node

import { randomUUID } from 'node:crypto';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HAPA_DESIGN_SYSTEM_ROOT, HAPA_OVERWATCH_KANBAN_ROOT } from '../src/path-defaults.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const boardRoot = HAPA_OVERWATCH_KANBAN_ROOT;
const projectId = 'hapa-app-hapa-catalog-node';
const boardPath = join(boardRoot, 'data', projectId, 'events.ndjson');
const designBoardPath = join(boardRoot, 'data', 'hapa-app-hapa-design-system', 'events.ndjson');
const source = 'hcat-holistic-frontend-design-contract-2026-07-10-v1';
const specJsonPath = join(repoRoot, 'docs', 'audits', '2026-07-10-holistic-frontend-view-contract.json');
const specMarkdownPath = join(repoRoot, 'docs', 'audits', '2026-07-10-holistic-frontend-view-contract.md');
const roadmapPaths = [
  join(repoRoot, 'docs', 'audits', '2026-07-10-storefront-card-multiverse-roadmap.json'),
  join(repoRoot, 'docs', 'audits', '2026-07-10-admin-analytic-constellation-roadmap.json'),
  join(repoRoot, 'docs', 'audits', '2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json')
];

const globalContract = {
  id: 'hapa.frontend-view-contract.v1',
  standard: 'Hapa Neoblade / NeonBlade Operator v1.3',
  intent: 'A futuristic Card multiverse and analytic mission-control console in which every dramatic visual remains an inspectable operator instrument.',
  aesthetics: {
    canvas: 'Deep #02040a family canvas, restrained glass layers, luminous hairlines, 8-12px operator geometry, purposeful corner cuts, and scanline/grain overlays at or below 0.12 opacity.',
    typography: 'Inter/system display and body text; monospace uppercase micro-labels with 0.12em tracking; tabular numerals for every quantity; readable text density is never traded for glow.',
    semanticHue: 'Cyan protocol/context; blue data/node; violet agent/forecast; magenta commerce/creative/media; gold cost/supply/resource; green verified/healthy; red danger/blocked; rose lore. Shape, icon, label, pattern, or line style always duplicates color.',
    density: 'Every analytic surface supports Glance, Work, and Evidence depth without hiding the underlying records; every buyer surface preserves live title, source, state, eligibility, and party truth.'
  },
  shell: {
    desktop: 'Fluid 12-column viewport console with a persistent context spine, independent scroll lanes, and a viewport-locked resident dossier whenever selection changes same-page detail.',
    tablet: 'Two-pane composition with the primary analysis above or beside a resident/tabbed dossier; filters become a drawer without losing active context.',
    mobile: 'Single-column 390px composition with thumb-reachable utility dock, compact context summary, position memory, and automatic selected-detail reveal/reset.',
    zoom: 'At 200% zoom no content, focus target, truth label, selected consequence, or recovery action is clipped or hidden behind sticky UI.'
  },
  analyticCard: {
    anatomy: ['question + interpretation class', 'value/target/comparison/unit', 'visual stage', 'annotations + caveats', 'context/truth/freshness/provenance footer', 'governed actions'],
    equalTruthViews: ['Visual', 'Narrative', 'Table', 'JSON', 'Explain'],
    invariant: 'All representations and exports share one semantic result, query fingerprint, stable cell IDs, truth class, freshness, completeness, lineage, and authorization context.'
  },
  interaction: {
    selection: 'A selected mark/card/row and the updated dossier are visible in the same viewport; Back, clear, breadcrumbs, URL state, keyboard selection, and stacked-layout reveal are required.',
    asynchronousWork: 'Any operation over one second enters fetching/channeling/queued/progress/success/error with cancellation or recovery where meaningful.',
    actions: 'Analysis may save, annotate, assign, watch, simulate, export, or propose. No visual control silently purchases, publishes, contacts, fulfills, mutates upstream sources, or changes canonical actuals.'
  },
  motion: {
    micro: 'Hover/focus 150-220ms; selected state 220-280ms; never shifts layout.',
    crossfilter: '240-360ms one-shot highlight/beam from the selected source to every affected visual and dossier.',
    chart: '450-650ms deterministic draw/rise/settle; bar staggers 35-60ms; forecast/scenario morphs 500-700ms; exits only when spatial continuity requires them.',
    semanticStates: 'Idle beam, active pulse, selected ring, channeling scan, cooldown timer, exhausted desaturation, blocked/error flicker once then steady red, triumphant finite gold burst, entering materialize, leaving de-rez.',
    restraint: 'No decorative starfield, perpetual flow, autoplay audio, or infinite celebration. Repeating motion is reserved for live/working state and remains low intensity.',
    reducedMotion: 'Freeze beams and sweeps; replace spatial morphs with direct state changes, outlines, hatching, numbered steps, and explicit before/after values.'
  },
  operationalStates: {
    loading: 'Skeletons preserve final topology and labels; show queried/total scope and channeling progress.',
    empty: 'Explain whether the scope contains no records, no eligible records, no observations, insufficient history, or privacy suppression; provide a safe recovery action.',
    partial: 'Name missing sources, fields, periods, joins, denominators, or permissions and constrain any conclusion that depends on them.',
    stale: 'Show last observed/ingested/evaluated time per source and keep last-known-good results visibly stale rather than silently current.',
    error: 'Keep context, selection, fingerprint, readable cause, unaffected panels, and retry/recovery; danger errors require acknowledgment.',
    offline: 'Use last-known-good local truth with an offline badge and disable only actions that truly require unavailable state.',
    truth: 'Fixture, production, forecast, scenario, missing, unsupported, suppressed, disputed, and mixed truth never merge silently.'
  },
  accessibility: {
    modes: 'Every chart has keyboard traversal, dynamic narrative, complete table/list/tree alternative, and visible focus; no tooltip-only fact.',
    controls: 'Minimum 38px primary controls, labeled icons, logical focus order, Escape/Back behavior, announcements for updates, and no keyboard traps.',
    visual: 'High-contrast and color-vision-safe encodings, 200% zoom, reduced motion/data, patterned forecast/unknown states, and text/icon redundancy.',
    privacy: 'Suppressed or unauthorized values never enter the DOM, accessibility tree, tooltip, export, screenshot, or loading placeholder.'
  },
  media: {
    video: 'Muted preview may play only after explicit hover/focus/activation; controls, captions/description, poster, scrub, duration, provenance, media role, stock/entitlement, reduced-data poster, and reduced-motion static twin are required.',
    truth: 'Missing art uses deterministic source/form sigils and live labels, never fabricated source art, rarity, scarcity, or canon.'
  },
  acceptanceEvidence: [
    'Rendered 1440px desktop, tablet, 390px mobile, 200% zoom, high contrast, keyboard-only, screen-reader/table, reduced-motion, reduced-data, and static proof.',
    'Loading, empty, partial, stale, offline, error, mixed-truth, privacy-suppressed, and last-known-good recovery proof.',
    'A deep-scroll screenshot showing the selected source and updated resident/revealed detail together.',
    'Zero console errors, no hover layout shift, bounded render/virtualization at acceptance scale, and exact Visual/Narrative/Table/JSON/Explain parity.'
  ]
};

const archetypes = {
  shell: 'Persistent mission-control shell or information architecture',
  studio: 'Editable workbench with preview, diff, version, and safe commit boundary',
  registry: 'Searchable governed library with master/detail and lifecycle evidence',
  visual: 'Reusable visualization/component grammar with deterministic rendering',
  dashboard: 'Quick-glance KPI and analysis canvas with resident evidence dossier',
  network: 'Graph, flow, hierarchy, map, or timeline with accessible ordered twin',
  conversation: 'Shared human/agent cited object with discussion and assignment',
  storefront: 'Buyer-facing discovery, comparison, media, commerce, or ownership surface',
  composition: 'Deck, recipe, Equip, or build workbench with explicit compatibility and cart boundary',
  operations: 'Governance, health, attention, scheduling, or release operations console',
  static: 'Read-only reproducible showcase and evidence surface'
};

const specs = new Map();

function add(id, archetype, concept, zones, actions, motion, wow) {
  if (specs.has(id)) throw new Error(`Duplicate frontend design contract: ${id}`);
  specs.set(id, { id, archetype, concept, zones, actions, motion, wow });
}

// Storefront Card Multiverse — buyer-facing and merchandising view contracts.
add('HCAT-572', 'storefront', 'Party Provenance Plate: selected-offer Brand, Manufacturer, Distributor, Seller, rights owner, eligibility, and evidence appear as distinct live actors rather than one generic merchant.', 'Compact party ribbon beside price/stock → expandable role cards → rights and eligibility gate → evidence timestamps in compare, cart, checkout, receipt, owned, static, and export surfaces.', 'Changing an offer updates only its actual role records; compare parties, open evidence, and inspect unknown/divergent roles without losing the selected product.', 'Role cards crossfade 220ms and a one-shot edge links the selected offer to each party; unknown roles stay hatched and static.', 'A buyer can open one offer and watch its complete commercial custody chain assemble without confusing source authorship or ownership.' );
add('HCAT-573', 'shell', 'Multiverse Command Ribbon: source-aware search, facets, counts, truth, commerce state, and route memory form one persistent navigation instrument.', 'Universe/source switcher → command search → active facet chips → reconciled count/truth strip → grid/list route → resident selection dock.', 'Deep-link every facet; combine source, form, canon, formation, run, set, hardpoint, relationship, media role, and commerce state; distinguish missing, unknown, unsupported, unauthorized, and not-applicable.', 'Facet commits send a 280ms context beam through the result surface; cards reflow with FLIP-style transforms, never layout-jump on hover; reduced motion swaps instantly.', 'A complex query collapses into a readable chain of glowing context chips that can be shared and restored exactly.' );
add('HCAT-574', 'storefront', 'Card Multiverse Portal: Explore, Build, Compare, Buy, and Own orbit recognizable Card universes rather than one endless merchandise page.', 'Atmospheric but functional universe portal strip → active mission/navigation bar → authored modules → exhaustive collection entry → persistent buyer utility dock.', 'Enter Avatars, Items/Relics, Scenes/Worlds, Tarot, Hell Week, Protocols, Skills, Nodes, Quests, Songs, and Sets/Decks; preserve Atelier search and commerce paths.', 'Portal focus emits a restrained identity-hue bloom and reveals live counts in 400ms; route changes materialize the destination room in 500ms; no decorative loop.', 'The first screen reads like a living map of Hapa itself, yet every portal is a real filterable inventory door with source and eligibility truth.' );
add('HCAT-575', 'storefront', 'Living Card Family: one canonical anatomy adapts geometry, art ratio, badges, metadata, actions, and video treatment to Avatar, Item, Scene, Tarot, Hell Week, Set/Deck, Song, and unknown forms.', 'Identity/art stage → live title/type/source plate → form-native facts → state/commerce strip → contextual actions → provenance footer across chip, mini, standard, detail, and hero sizes.', 'Promote the same identity between granularities; switch media; inspect unknown/raw evidence; preserve consistent selected, compare, Deck, cart, and owned behavior.', 'Selection intensifies the card ring in 220ms; form details enter with a 45ms stagger; video preview is muted and intentional; reduced motion uses a poster and static state plate.', 'Cards feel authored for their universe while remaining unmistakably one interoperable Hapa Card system.' );
add('HCAT-576', 'visual', 'Neoblade Form Lexicon: type hue remains canonical while geometry, sigil, art ratio, relation line, formation intensity, availability, and canon create a legible second language.', 'Token/specimen matrix → live Card examples at five granularities → state/motion lab → contrast and reduced-motion twins → implementation tokens and do-not-use examples.', 'Compare every form/state combination; inspect semantic token source; test focus, high contrast, missing art, declared rarity versus formation, and static/Hyperframes parity.', 'Motion follows only state verbs; formation changes bounded intensity, never identity hue; all loops freeze under reduced motion.', 'A wall of diverse Cards can be read at a glance by form, activity, importance, canon, and availability without a single arbitrary rainbow accent.' );
add('HCAT-577', 'studio', 'Curator Flight Deck: durable shelf manifests are authored, previewed, validated, scheduled, published, superseded, and rolled back with named human/agent provenance.', 'Shelf library → manifest/query builder → qualified-portfolio preview → source-balance meter → explanation/fallback panel → schedule/version/publication history.', 'Create explicit membership or deterministic query shelves; preview complete population; inspect why each Card appears; compare versions; stage publication with rollback.', 'Validation channels across the manifest; accepted Cards materialize in deterministic order; source imbalance pings gold; publish gets one finite seal, never perpetual celebration.', 'A shelf visibly assembles from governed reasons and source-diversity constraints, turning merchandising into a reproducible authored artifact.' );
add('HCAT-578', 'storefront', 'Multiverse Observatory Home: a cinematic operator storefront built from real Card Universes, Forge Lineage, Avatar starters, constellations, scene casting, Tarot correspondences, recent forging, and deep cuts.', 'Utility-first header → universe portals → one hero editorial module → alternating media-rich rails/constellations → starter-build callout → exhaustive explore handoff.', 'Open the full landing route for every module; inspect curator/strategy and why-now; preview video; save/compare/add to Deck; keep eligibility and source boundaries visible.', 'Modules use varied 450-650ms entrances, muted focus video, one-shot lineage beams, and source-specific reveals; reduced data/motion uses posters and direct layout.', 'The page feels alive because real relationships, video branches, sets, and build roles choreograph the experience—not because generic cards float.' );
add('HCAT-579', 'storefront', 'Collection Rooms with Memory: every universe, form, set, run, and world opens as a complete room with its own identity, counts, mapping health, curation, exhaustive browse, and related doors.', 'Room identity header → count/mapping/truth readouts → authored orientation rail → exhaustive virtualized collection → related universes → resident dossier and remembered return point.', 'Share, reload, go Back/Forward, traverse breadcrumbs, preserve facets/scroll/selection, switch room density, and reveal selected detail immediately.', 'Room transitions use a 500ms materialize keyed by source/form; returning restores position without replaying choreography; selection ring and dossier update in 240ms.', 'Leaving a deep scene/set and returning lands on the exact Card and scroll position, making the Multiverse feel spatially coherent.' );
add('HCAT-580', 'storefront', 'Relationship-Aware Discovery Radar: predictive search reads text, compatibility, lineage, builds, sets, canon, mechanics, and source evidence as named strategies.', 'Command combobox → interpreted query chips → grouped predictive results → relationship/reason trail → facet/results room → resident evidence and no-results recovery.', 'Ask natural relational queries; move by keyboard; compare strategies; pin filters; inspect why matched; separate recommendation similarity from lineage; recover from no results.', 'Interpretation chips materialize left-to-right; a selected result draws its evidence path once; unresolved/unsupported clauses stop visibly; no results form a guided recovery constellation.', 'Typing “items Blue can equip” unfolds into an explainable set of compatible Cards and the exact hardpoint evidence behind every match.' );
add('HCAT-581', 'storefront', 'Living Identity Dossier: PDP becomes a cinematic, polymorphic record of source, schema, canon, mechanics, Lore, lineage, history, assets, compatibility, commerce, parties, and compositions.', 'Media/identity hero → price/stock/eligibility action plate → source-native fact chapters → lineage/history rail → media family → compatibility/builds → party/offer/provenance footer.', 'Scrub video/assets; traverse parents/children/editions; compare history states; inspect skills and unknowns; add to compare/Deck/cart only when eligible; keep purchase controls resident.', 'Hero media enters once; selected lineage edges beam to the relevant chapter; chronology scrubs with 300ms content crossfade; video never autoplays audio.', 'One Card reveals its whole living life—from source artifact and forge ancestry through media branches, compatible builds, current offer, and owned future.' );
add('HCAT-582', 'media', 'Asset Family Theater: a full video-forward stage, filmstrip, branch/derivation map, manifest, and entitlement lens expose every qualified Card asset without truncating identity.', 'Primary media stage → semantic-role filmstrip → parent/branch graph → paginated/virtualized manifest → specs/readiness/provenance/entitlement dossier.', 'Play/pause/scrub/caption video; switch direct/derived/preview/original; follow parent/start-frame branches; filter media role/type/readiness; reconcile total inventory and entitlement.', 'Focused videos preview muted after intent; branch selection draws one derivation beam; the filmstrip virtualizes without losing focus; reduced data uses posters only.', 'Selecting a loop shows its start frame, parent Card, sibling branches, specs, inventory contribution, and entitlement as one coherent asset family.' );
add('HCAT-583', 'studio', 'Schema-Aware Decision Studio: shared identity/commerce truth remains aligned while adaptive form-specific chapters compare Avatars, Items, Scenes, Tarot, Hell Week, Sets, and editions honestly.', 'Sticky compared-Card headers → difference summary → shared identity/commerce rows → synchronized media stage → adaptive form chapters → lineage/history/party/offer decisions.', 'Add/remove/reorder Cards; show differences only; sync media/time; compare editions; distinguish missing, unknown, conflict, unavailable, and not-applicable; keep selected column resident.', 'Changed rows receive a one-shot 240ms beam; synchronized media changes together; added columns materialize without reflow shock; reduced motion uses explicit delta glyphs.', 'A mixed Avatar–Item–Tarot comparison remains meaningful because the surface reshapes itself around shared decisions and honest schema differences.' );
add('HCAT-584', 'network', 'True Lineage Atlas: typed source relationships, time, truth, sets, runs, media, equipment, cast, Tarot, Song, and projections form a navigable evidence constellation with recommendation as a separate overlay.', 'Legend/filter/context spine → deterministic graph/tree stage → breadcrumb/traversal trail → time/edge controls → resident node/edge dossier → tree/table twin.', 'Root focus; expand bounded levels; toggle relationship families and recommendation overlay; traverse by keyboard; use Back/Forward; inspect cycles, orphans, unresolved edges, and evidence.', 'Only the selected path lights in 300ms; new nodes materialize level-by-level; live layouts never drift randomly; reduced motion uses a stable tree and static edge emphasis.', 'A selected Card sends one truthful beam through its forge, parent, set, media, cast, and projection history while similarity remains visibly separate.' );
add('HCAT-585', 'composition', 'Named Deck Library and Revision Vault: buyer compositions appear as versioned Card objects with Active, Sideboard, Library, roles, provenance, diffs, and restoreable history.', 'Deck library/search → selected Deck summary/capacity → Active/Sideboard preview → version timeline → diff/provenance dossier → create/clone/archive/restore controls.', 'Create, rename, clone, reorder, version, archive, compare, seed from source set/run, and restore with explicit revision IDs; never imply purchase, source mutation, canon, or entitlement.', 'Deck cards materialize; version changes scrub through a deterministic diff; restore previews ghosted before/after and seals once confirmed; reduced motion uses a revision table.', 'A Deck can be rewound through every deliberate composition choice while source sets, inventory, cart, and ownership remain visibly distinct.' );
add('HCAT-586', 'composition', 'Capability Deck Builder v3: a tactical workbench with role lanes, Library, Active, Sideboard, capacity, conflicts, synergy, substitutes, provenance, and exact cart handoff.', 'Build goal/context → role/capacity spine → searchable Library → Active/Sideboard lanes → coverage/synergy/conflict inspector → version/save → individually reviewable cart diff.', 'Drag or use keyboard menus; filter compatible Cards; explain accepted/rejected/unknown; swap substitutes; compare builds; save revision; add eligible members to cart one line at a time.', 'Dragging tilts/scales without layout shift; valid slots receive; conflicts stop red; synergy edges light only on selection; completion earns a finite gold burst.', 'As Cards enter roles, the build becomes a living capability circuit whose evidence-backed synergies light up and whose conflicts visibly refuse to connect.' );
add('HCAT-587', 'composition', 'Avatar Equip Chamber: an Avatar anchors a fitting-room silhouette of Node/Ship, Protocol, Skills, Items, Location, and Equipment hardpoints beside inventory, compatibility evidence, and a local proposal.', 'Avatar/media anchor → hardpoint silhouette → compatible inventory/Library → accepted/rejected/unknown validation rail → source/current versus proposed loadout diff → save/export handoff.', 'Select Avatar; inspect hardpoint schema; stage/eject Cards by pointer/keyboard/touch; explain every result; seed canonical recipe; save/export local proposal with zero upstream writes.', 'Compatible slots breathe softly; a Card travels once to its hardpoint; conflicts rebound and hold a labeled red gate; reduced motion moves focus and updates a textual slot ledger.', 'The chosen Avatar visibly comes online as compatible capabilities occupy real hardpoints, while source-equipped truth and the buyer proposal remain side by side.' );
add('HCAT-588', 'composition', 'Guided Recipe Constellations: deterministic Avatar Loadout, Protocol Stack, Scene Cast, Tarot Reading, Hell Week Run, and free-build recipes teach composition through roles and reasons.', 'Recipe gallery → goal/story brief → slot path → suggested Card hand → reason/substitute inspector → preview build → create named Deck/loadout.', 'Choose a recipe; inspect curator/version and why each Card fits; replace with valid substitutes; preview gaps/conflicts; seed a local composition without cart mutation.', 'Recipe steps illuminate in order; selected suggestions fan into the active slot; substitutions morph with an explicit diff; reduced motion uses a numbered checklist.', 'A first-time buyer watches a complete cross-source build assemble with every relationship explained and every choice still editable.' );
add('HCAT-589', 'studio', 'Build Comparator and Cart Diff: two compositions align by roles, compatibility, coverage, source/canon mix, lineage, media, rights, availability, ownership, and price truth before any cart handoff.', 'Sticky build headers → role/member diff → coverage/compatibility matrix → source/canon/media mix → offerability/ownership ledger → exact cart line preview.', 'Compare Deck/Deck, loadout/loadout, or recipe/build; filter added/removed/changed; inspect substitutions and validation; select exact eligible members for cart.', 'Changed roles beam once; added/removed Cards enter/de-rez; price/stock updates never reorder silently; reduced motion uses signed diff rows.', 'A build transforms into a transparent cart proposal where every member is labeled owned, offerable, source-only, equip-only, unavailable, or substituted.' );
add('HCAT-590', 'storefront', 'Owned Capability Vault: receipts and entitlements become a useful Card library with complete media, license, versions, updates, Deck/Equip/Scene/Tarot staging, and next journeys.', 'Ownership/entitlement context → owned Card grid → update/status rail → media/license manifest → composition staging actions → receipt/provenance/continue dossier.', 'Filter owned/equipped/outdated; open complete entitled media; inspect license/version/receipt; stage into local compositions; compare editions; continue exploring linked Cards.', 'Owned Cards receive a restrained verified ring; updates ping once; staging sends a one-shot beam to the target composition; reduced motion uses status badges and direct navigation.', 'A purchase pays off when the Card becomes a live capability—its media, rights, history, and compatible uses unfold from the receipt.' );
add('HCAT-591', 'storefront', 'Source-Specific Reveal Suite: Hell Week Forge, Avatar fitting, Scene portal, Tarot table, and Deck/set unboxing use real structure and deterministic finite choreography.', 'Source-specific full-width stage → live identity/truth plate → bounded reveal sequence → immediately available actions → provenance/reduced-motion/data/static twin.', 'Play/pause/skip/restart; traverse revealed Cards by keyboard; open dossier, Deck, Equip, compare, or cart as allowed; never imply paid randomness or fabricated rarity.', 'Sequences use finite 400-700ms materialize/beam/fan choreography keyed to real run/set/lineage/assets; no infinite loops; reduced motion jumps to the composed final state.', 'Each source gets one unforgettable reveal whose drama comes from actual forge lineage, compatible hardpoints, cast, correspondences, or set membership.' );
add('HCAT-592', 'storefront', 'Interaction Truth Polish: every current control, preference, separator, Deck signal, selected party, and add-to-cart acknowledgement must look and behave like one finished instrument.', 'Existing affected control/card/receipt surfaces retain composition but gain explicit active labels, state feedback, readable separators, actual party plates, and perceived success duration.', 'Make Motion Wall filters real or remove them; synchronize preference labels; expose Deck state; keep compare/receipt parties dynamic; announce cart success.', 'Controls use 150-220ms state changes; add-to-cart triumph persists about 900ms then settles; errors flicker once and remain; reduced motion keeps the success label.', 'The app stops feeling provisional because no control lies, no state whispers, and every small action produces a deliberate perceivable response.' );
add('HCAT-593', 'visual', 'Deterministic Source Sigils: blank-art Cards receive recognizable live source/form identity without fake illustrations.', 'Generated sigil/art field → live title/source/form plate → media-unavailable state → normal metadata/actions; consistent variants for grid, dossier, compare, Deck, cart, owned, and static.', 'Derive geometry/sigil from source/form/type; show real metadata and media status; switch seamlessly to source art if it later arrives; never claim rarity or canon.', 'Sigils may use a finite 500ms line-draw on first reveal; otherwise remain calm; reduced motion is identical static geometry.', 'Even a thousand blank-art Cards remain distinct, legible, and unmistakably truthful instead of repeating empty black frames.' );
add('HCAT-594', 'storefront', 'Mobile Buyer/Builder Utility: readable single-Card and compact density modes replace marathon browsing with filter sheet, breadcrumb memory, and a bottom Save/Compare/Deck/Equip/Cart dock.', 'Compact context header → one-column/compact results → full-screen filter sheet → selected-detail route/sheet → sticky bottom utility dock that never covers content.', 'Toggle density; filter/search; save/compare/build/equip/cart with thumb reach; preserve scroll and selection; reveal media, lineage, compare, Deck, Equip, and owned at 390px/landscape/200%.', 'Sheets materialize 400ms; dock actions acknowledge in 220ms; route return restores position without replay; reduced motion uses direct open/close.', 'The entire Card Multiverse becomes confidently operable with one hand while retaining the same truth, depth, and cinematic media as desktop.' );
add('HCAT-595', 'visual', 'Equivalent Operation Layer: Deck, Equip, Atlas, compare, media, and every drag/graph/motion action gain full button, menu, tree, table, focus, announcement, and conflict-text equivalents.', 'Surface command bar → focus-visible primary view → alternate tree/table/list mode → resident selected detail → live-region status and recovery.', 'Move Cards without drag; traverse graphs as trees/tables; compare by headings; reveal detail; announce capacity/conflict/success; escape safely; keep focus after updates.', 'Focus and selected states transition 150-220ms; announcements never depend on motion; reduced motion/data removes nonessential animation/video while preserving state.', 'Keyboard and screen-reader use feels designed rather than retrofitted because every spatial action has an equally powerful explicit command.' );
add('HCAT-597', 'dashboard', 'Merchandising Outcome Cockpit: privacy-safe source portals, shelves, search reasons, relationship trails, compare, Deck, Equip, recipe, and owned events become an explainable local learning surface.', 'Strategy/version context → outcome readouts → journey and shelf panels → source/strategy comparison → event stream → retention/deletion controls → resident evidence dossier.', 'Filter named strategy/source/truth; select a module or path; inspect impressions/actions without private source data; compare versions; annotate learning without claiming causality.', 'Selected paths beam once across related panels; live local ingestion breathes subtly; sparse/unsupported attribution remains static and dashed; reduced motion uses ordered event rows.', 'Choosing one shelf or recipe reveals its complete local discovery-to-build-to-cart/owned trail while the evidence line visibly stops before unsupported causal claims.' );

// Analytic Constellation — architecture, semantic query, chart grammar, and control tower.
add('HCAT-602', 'shell', 'Constellation Switchboard: Control Tower, Query Studio, Metric Library, Watches, Reports, and Data Health form a cyan analytic core while every existing admin node remains docked and reachable.', 'Operator header/readouts → independent Presentation × Business Role controls → preserved admin route rail → analytic launch deck → resident route-preview dossier → route manifest/recent destinations.', 'Search/command any route; preview context; pin recent routes; deep-link with presentation and role serialized independently; keep desktop, mobile launcher, and accessible sitemap on one manifest.', 'Selecting a launch card draws one beam to related detailed nodes; current route glows steadily; reduced motion uses static path emphasis and focus transfer.', 'Switching Presentation or Business Role changes card faces and ordering while the route constellation remains physically stable, proving those axes do not alter truth.' );
add('HCAT-603', 'shell', 'Context Flight Strip: a pinned segmented spine carries identity, scope, time, comparison, currency, scenario, truth, freshness, and selected object as one readable contract.', 'Compact applied-context sentence → grouped fieldsets → nested scope-token path → staged-change impact preview → Apply/Reset/Copy Link/context digest.', 'Stage then apply changes; lock dimensions; clear to explicit All; inspect inherited versus explicit values; validate pasted links; restore last valid context and browser history.', 'Apply sends one directional scan across changed segments; affected fields intensify once; reduced motion swaps instantly and announces the diff.', 'Visual chips, plain-language context sentence, and copyable URL digest update together and round-trip through reload without drift.' );
add('HCAT-604', 'network', 'Evidence Descent: a reversible outcome→node→sphere→cohort→SKU/operation→actor→action→receipt→evidence spine makes every analytic claim traceable.', 'Outcome anchor → pinned breadcrumb spine → current-level branch canvas → adjacent selected dock → viewport-resident dossier → receipt/evidence stack.', 'Traverse, Back/Forward, clear to any level, compare two branches, copy a stable path, and open governed action details without execution.', 'Forward draws the next path segment and Back rewinds it; reduced motion changes state immediately and moves focus to the new level.', 'A provenance X-ray illuminates the complete selected path from summary cell to immutable evidence refs in one view.' );
add('HCAT-608', 'registry', 'Metric Codex: governed metric definitions appear as searchable gold resource cards with lifecycle, certification, ownership, formula, compatibility, versions, and usage lineage.', 'Search/filter rail → certification/ownership readouts → card/table library → resident metric dossier → dimension compatibility lattice → lifecycle/version timeline.', 'Search by question/ID; filter domain/owner/lifecycle/sensitivity; compare versions; inspect formula and null behavior; test dimension compatibility; invoke separately authorized lifecycle actions.', 'Selection lights compatible dimensions; version compare materializes a field diff; lifecycle work channels and seals once; reduced motion uses static highlights.', 'Selecting a metric causes only valid dimensions to light while rejected dimensions remain visible with exact grain and semantic reasons.' );
add('HCAT-612', 'studio', 'Semantic Plan Flight Recorder: a structured query becomes an ordered, bounded, permission-stamped execution plan without exposing arbitrary SQL.', 'Query builder → validation/permission strip → plan-stage graph → cardinality/memory/latency readouts → selected-stage dossier → fingerprint/machine-plan drawer.', 'Add metrics/dimensions/filters; inspect stage input/output grain and parameters; validate; cancel compile/run; copy JSON; jump from typed error to its source control.', 'Plan stages activate sequentially; executing stage channels; complete stages settle green; reduced motion uses numbered static progress.', 'Every semantic token visibly locks into its stage with parameterization, grain transition, permission decision, and row bound.' );
add('HCAT-616', 'conversation', 'Question Forge: a violet human/agent question resolves into cyan semantic tokens, clarification branches, a previewable plan, and a cited result.', 'Prompt/history rail → composer → interpreted metric/dimension/filter/time/source chips → clarification/refusal lane → result card → evidence/plan sidecar.', 'Compile/cancel; edit tokens; resolve ambiguity; preview before Run; save semantic query; select citations; refuse unsupported concepts with available alternatives.', 'Compilation scans once; recognized tokens materialize in sentence order; citations pulse their exact cells once; reduced motion reveals tokens immediately.', 'A sentence-to-spec alignment view connects phrases in the original question to exact governed metrics, dimensions, filters, period, and sources.' );
add('HCAT-617', 'operations', 'Telemetry Engine Room: latency, cache behavior, scan cost, materialization freshness, memory, and bounded execution form a read-only query operations console.', 'Health/readout strip → latency and hit/miss timelines → fingerprint table → cache/rollup lineage map → selected trace dossier → budget/freshness exception queue.', 'Filter metric/fingerprint/source/cache/time; compare hit versus miss; inspect invalidation; trace rollup provenance; export diagnostics; never mutate caches from this surface.', 'Active queries channel; live endpoints breathe subtly; stale materializations enter labeled cooldown; reduced motion updates numbers without drawing loops.', 'Selecting a latency spike expands its semantic plan, cache decision, rollup/materialization, source versions, rows scanned, and final count in one trace.' );
add('HCAT-618', 'visual', 'Sealed Analytics Cartridge: each Hapa Analytics Card locks question, value, chart, narrative, table, JSON, Explain, context, provenance, and governed actions to one result.', 'Question/title plate → value/target/comparison header → chart stage → Visual/Narrative/Table/JSON/Explain tabs → selection summary → context/provenance/fingerprint footer → action ports.', 'Switch truth twins without refetching; inspect spec; select marks; copy fingerprint/cell refs; drill; focus; export; declare action authority in the spec.', 'Query work channels; selected marks ring/intensify; only real live cards breathe; reduced motion freezes beams and swaps faces instantly.', 'The card changes face among chart, prose, table, and JSON while question, selection, cell IDs, and fingerprint remain visibly sealed.' );
add('HCAT-619', 'visual', 'Chronoscope: observed cyan/blue time meets a clearly bounded violet forecast, gold target, patterned confidence, annotations, and honest missing periods.', 'Metric/period header → range/grain controls → time viewport → series/target/interval legend → annotation rail → selected-point dock → table/narrative footer.', 'Zoom/brush/reset; compare periods; toggle P10/P50/P90 and target; inspect annotations; traverse points by keyboard; expose observed and ingested time.', 'Lines draw once; forecast boundary sweeps once; live endpoint breathes; reduced motion renders final geometry and symbols.', 'A dual-time scrubber reveals observed versus ingested time and makes late-arriving evidence visible without cluttering the default chart.' );
add('HCAT-620', 'visual', 'Balance Forge: ordered/stacked bars, bullet targets, waterfall, histogram, Pareto, contribution, and variance glyphs share visible baselines and exact ledgers.', 'Question/compatibility plate → dimension/baseline controls → primary comparison visual → rank/contribution summary → contributor dossier → ledger table.', 'Sort; Top/Bottom; absolute/percent; isolate; expand Other; choose baseline; reject incompatible units/grains before marks render.', 'Bars rise in order; waterfall settles sequentially; selection fans open contributors; reduced motion renders final positions and delta glyphs.', 'Selecting a waterfall block unfolds its exact ledger contributors while gross, net, baseline, and bridge totals remain anchored.' );
add('HCAT-621', 'visual', 'Behavior Lattice: funnels, cohort/calendar heatmaps, RFM, ABC/XYZ, and assortment quadrants share explicit populations, denominators, privacy gates, and authorized records.', 'Question/privacy banner → primitive tabs → population/denominator strip → stage/matrix viewport → selected-cell dock → table/authorized-record twin.', 'Select stage/cell; compare cohorts; switch count/rate; adjust declared thresholds; reveal records only when authorization and minimum cohort allow.', 'Funnel/heat cells enter once; selection holds a stable ring; reduced motion uses patterns and labels; suppression never animates as a value.', 'Selecting a cohort cell traces its entry population to retention and authorized records while suppressed identities remain impossible to infer.' );
add('HCAT-622', 'network', 'Operations Transit Board: map, Sankey, node graph, Gantt, scatter, treemap, and capacity views share stable node/edge identity and an ordered evidence twin.', 'Mode/scope strip → capacity/flow readouts → relationship canvas → adjacent selected node/edge dock → constraint queue → lineage/list/table twin.', 'Pan/zoom; keyboard-select nodes/edges; trace upstream/downstream; toggle capacity/flow/provenance; scrub time; reveal exact refs and unplaced records.', 'Active flow uses bounded packets; blocked edges flicker once then hold; selected dependencies intensify; reduced motion uses arrows, thickness, icons, and text.', 'Selecting a blocked node lights upstream causes and downstream consequences simultaneously as one functional constraint ripple.' );
add('HCAT-623', 'visual', 'Dual-Channel Analysis Cockpit: every chart frame visibly pairs visual focus, interaction controls, selection summary, and equal table/narrative operation.', 'Chart toolbar → visual viewport → persistent focus/selection readout → table/narrative twin → render-budget/data-reduction footer → focus-mode dialog.', 'Cross-highlight; brush; clear; focus/table/high-contrast modes; keyboard traversal; bounded decimation/virtualization; cancellation; focus return.', 'Focus/selection stays 150-280ms; loading channels; brushing works without animation; reduced motion disables entrances and sweeps but not function.', 'Focusing one mark simultaneously highlights its exact table row and speaks a dynamic narrative—one focus, three synchronized representations.' );
add('HCAT-624', 'dashboard', 'Command Bridge: the first viewport answers health, plan variance, highest opportunity, highest risk, accountable owner, and evidence freshness before exposing domain launch lanes.', 'Operator header → context spine → six-answer pulse strip → risk/opportunity split → existing-domain launch deck → resident summary dossier.', 'Select any summary; compare period/target; switch presentation/role; drill to the existing detailed node carrying the identical context.', 'Selection lights the path to its domain node; genuine live status breathes; reduced motion uses a static path and label.', 'Selecting the highest risk sends a visible beam to its accountable domain card and opens the evidence dossier in the same viewport.' );
add('HCAT-625', 'shell', 'Context Bus: the universal context renders as a runtime binding surface where every card reports inherited, locked, constrained, incompatible, updated, or unchanged state.', 'Pinned applied-context row → active filter/breadcrumb trail → expanded editor → card-binding status strip → constrained tray → selected-object control.', 'Apply/reset/copy; inspect consumed keys and locks; clear selection; restore history; forbid silent period/currency/truth/scenario/scope coercion.', 'One update wave travels across cards; each settles Updated/Unchanged/Constrained/Error; reduced motion displays and announces the tally instantly.', 'A context change visibly ends in a dashboard tally such as 8 updated · 2 unchanged · 1 constrained.' );
add('HCAT-626', 'dashboard', 'Role Lens Deck: shared core KPIs stay anchored while Ecommerce, Distributor, Manufacturer, Reseller, or Blended decision instruments orbit into role-specific defaults.', 'Role tabs → shared KPI keel → role-question strip → role-specific decision lanes → coverage/missing-domain panel → resident dossier.', 'Switch/preview role template; restore defaults; preserve scope, permissions, truth, and compatible selection; explain incompatible selection.', 'Role-specific cards reorder in 400-700ms while shared cards remain fixed; reduced motion swaps instantly and retains focus.', 'The truth-bearing core does not move while role instruments recompose around it, making presentation-versus-truth separation tangible.' );
add('HCAT-627', 'studio', 'Dashboard Foundry: a local-first Card library, 12-column layout canvas, selected-card inspector, sideboard/orphan tray, undo, and version timeline create dashboards without creating metrics.', 'Save/version header → component library rail → layout canvas → selected-card inspector → sideboard/orphan tray → undo/version history.', 'Add/resize/reorder/group/duplicate/remove; keyboard move; undo/redo; reset; save/compare versions; migrate layouts; preserve recoverable drafts.', 'Dragged cards tilt/scale without shift; slots receive; save channels then settles; reduced motion uses outline ghosts and target labels.', 'A version scrubber previews the dashboard rearranging across revisions while the same selected card remains tracked.' );
add('HCAT-628', 'dashboard', 'Selection Shockwave: a mark selection becomes a visible command traveling through filter trail, dependent cards, adjacent selected dock, and resident dossier.', 'Pinned filter/breadcrumb trail → chart grid → update-impact strip → source-adjacent selected dock → resident dossier → Clear/Back/Reset.', 'Select by pointer/keyboard; explicit multi-select; inspect affected cards; Back filter history; clear one token or all; keep stable URL tokens.', 'One bounded ripple reaches dependencies; cards channel then settle Updated/Unchanged/Constrained/Error; reduced motion uses dependency badges and focus move.', 'The dependency ripple makes it obvious why every card changed—or did not—while source and consequence remain visible together.' );
add('HCAT-629', 'conversation', 'Analysis Relay: a viewport-locked violet sidecar joins selected truth, cited cells, human notes, agent interpretation, caveats, query/formula, payload, assignment, and governed proposal.', 'Selected-result header → summary/change/drivers/caveats → cited-cell tray → human/agent discussion → formula/query/payload tabs → assignment/proposal footer.', 'Activate citations; annotate; discuss; assign; copy payload; compare interpretation with raw cells; propose without executing; return focus to source.', 'Speaker identity stays stable; cited cells pulse once; new messages materialize; reduced motion uses static speaker/status labels.', 'Focusing one analytic sentence lights every cell it cites across charts and tables simultaneously.' );
add('HCAT-630', 'dashboard', 'Business Vitals Board: sales, margin, orders, units, service, stock, cash, forecast variance, exceptions, and agent value read like one clinical monitor.', 'Context/period → vital KPI band → risk/opportunity pair → service/forecast/margin trends → exception/agent-value lane → owner/freshness strip → dossier.', 'Compare period/target; select vital; scan exceptions; pin to decision brief; drill the canonical evidence path.', 'Sparklines draw once; breaches flicker then hold; context refresh synchronizes; reduced motion uses arrows/icons.', 'Applying a period aligns every vital to one comparison baseline and reveals the business heartbeat without decorative animation.' );
add('HCAT-631', 'dashboard', 'Value Cascade: gross revenue descends through discount, return, fee, COGS, fulfillment, price/volume/mix, and exact contributors into net margin.', 'Gross/net headline → waterfall → margin-volume/mix → dimension rail → contributor ledger → selected source dossier.', 'Select bridge; change dimension; compare period; expand components; reconcile order lines/payouts; reject incompatible grain/currency.', 'Bridge assembles once; selected block unfolds contributors; reduced motion shows final bridge and signed ledger.', 'Activating net reverses the cascade through every component to exact source records while the net anchor remains visible.' );
add('HCAT-632', 'dashboard', 'Capital Reservoir: inventory, commitments, reservations, transit, payables, and OTB appear as connected but independently timestamped capital pools.', 'Capital envelope → cash/inventory reservoir → age/excess matrix → turns/GMROI/OTB → commitment/payable timeline → scenario ghost overlay → ledger/dossier.', 'Inspect pool; switch actual/scenario; compare assumptions; trace POs/receipts; view service/margin consequence without overwriting actuals.', 'Transit uses bounded directional motion; scenario is a translucent violet ghost; actuals stay anchored; reduced motion uses separate outlines.', 'An authorized scenario grows a ghost capital-release layer while actual inventory and committed cash remain visibly immovable.' );
add('HCAT-633', 'network', 'Mission Trajectory: Actual, Forecast, Plan, and Target tracks connect milestones to initiatives, actions, receipts, and realized outcomes.', 'KPI/target header → four-track timeline → milestone/variance lane → initiatives/actions → receipts/outcomes → owner/confidence dossier → target-version history.', 'Select point/initiative; compare plan versions; inspect target changes; trace receipts/outcomes; filter owner/sphere/state.', 'Actual draws to observed cutoff; due milestones pulse; version diff materializes; reduced motion uses static markers.', 'Time scrubbing reveals intended versus realized history as receipts appear at milestones and outcomes settle onto the actual track.' );
add('HCAT-634', 'dashboard', 'Peer Horizon: normalized small multiples share one baseline while non-comparable peers remain visible in an explicit unranked evidence lane.', 'Peer/metric controls → normalization strip → small-multiple panorama → comparability legend → ranked table → non-comparable tray → peer dossier.', 'Choose peer axis; absolute/indexed/normalized; sort eligible peers; pin comparisons; inspect denominator/definition; keep mixed freshness visible.', 'Eligible peers align to baseline; non-comparable peers never animate into rank; reduced motion swaps scale/order with announcement.', 'One focus line crosses every comparable panel and exposes each normalization denominator while excluded peers remain visibly honest.' );
add('HCAT-635', 'dashboard', 'Decision Radar: urgency lanes expose risk/opportunity cards whose position decomposes into outcome, confidence, reversibility, capital, owner, deadline, and evidence.', 'Brief summary → Urgent/Opportunity/Watch lanes → decision cards → contributor rails → evidence/proposed-action dossier → owner/deadline controls → snapshot.', 'Sort/filter by visible factor; expand ranking contributors; assign/snooze/acknowledge; inspect evidence; create an authority-labeled proposal.', 'New/changed cards materialize; acknowledged enters cooldown; only urgent items pulse; reduced motion uses labels and countdowns.', 'Opening a decision card unfolds the exact factors and citations that earned its position, turning prioritization into an auditable object.' );

// Ecommerce, customer, inventory, procurement, logistics, and wholesale dashboards.
add('HCAT-636', 'dashboard', 'Buyer Journey Reactor: impression→product→cart→checkout→order→entitlement stages expose survival, fallout, revenue, and friction at explicit event/item grain.', 'Context/grain spine → conversion/AOV/revenue/abandonment readouts → journey funnel → device/channel/cohort comparison → friction panel → resident stage/product dossier.', 'Cross-filter stages; switch event/item grain; compare device/channel/collection/product/offer/cohort; inspect entered/advanced/abandoned/excluded populations.', 'Selected route gets one cyan beam; fallout pings red once; query channels; reduced motion uses numbered stages and arrows.', 'A segment selection illuminates only its surviving route and converts every leak into lost buyers and revenue exposure.' );
add('HCAT-637', 'dashboard', 'Merchandising Flight Deck: placements, collections, experiments, affinity, bundles, recommendation reasons, and stock gates form an explainable commercial constellation.', 'Context/experiment status → placement outcomes → collection scorecards → affinity/bundle network → variant comparison → pinned reason/stock dossier.', 'Compare placements/variants; select source-candidate pair; inspect reason/eligibility; toggle attributable versus incremental; overlay stock constraints.', 'Source-to-candidate beam draws once; live experiment breathes; blocked candidates desaturate with labeled locks; reduced motion uses static edges.', 'Selecting a product fans its eligible recommendation hand while blocked candidates visibly stop at their exact gate.' );
add('HCAT-638', 'dashboard', 'Discovery Radar: query clusters, zero-result dark zones, reformulation trails, taxonomy gaps, and candidate products turn search demand into grounded catalog proposals.', 'Context/coverage → search KPIs → demand skyline → query→suggestion→result→filter paths → unmet-demand matrix → query/taxonomy dossier and proposal bench.', 'Cluster; select zero/low-conversion phrases; compare reformulations; inspect results/filters; draft proposals without catalog mutation.', 'Selected reformulation resolves left-to-right once; active step pings; zero-result node holds red; reduced motion uses ordered arrows.', 'A dark-zone query unfolds into related reformulations, missing taxonomy, affected products, and a safely staged repair proposal.' );
add('HCAT-639', 'dashboard', 'Cohort Constellation: privacy-gated retention, RFM, migration, value, refund, and return views share explicit eligible populations.', 'Context/privacy gate → customer KPIs → cohort heatmap/curves → RFM matrix → category migration → pseudonymous cohort dossier.', 'Change cohort basis/age; compare periods; select cells/segments; switch retention/value/refund; reveal only policy-eligible detail.', 'Selected cohort traces once; suppressed cells stay locked and value-less; reduced motion uses outlines/hatching.', 'Selection lights one cohort’s retention and category migration while contribution and refund balance update beside it.' );
add('HCAT-640', 'dashboard', 'Campaign Signal Deck: media and video creative cards route spend through attention, conversion, attribution, incrementality, fatigue, geography, and stock exposure.', 'Context/connector health → spend/CAC/ROAS → spend-to-outcome waterfall → fatigue multiples → geography/stock overlay → creative/evidence dossier.', 'Select campaign/creative/audience/geo/channel; compare attribution views; inspect media, formula, connector, incrementality, and stock constraint.', 'Creative draws one outcome beam; fatigue pings once; unsupported causal branch terminates visibly; video never autoplays audio.', 'The evidence beam stops exactly where incremental proof ends instead of making fluent causality theater.' );
add('HCAT-641', 'network', 'Order Mission Control: checkout friction, promises, fulfillment, returns, refunds, and entitlements converge into exact order-line timelines.', 'Context/production-test mode → lifecycle KPIs → checkout failure funnel → order swimlanes → exception queue → order-line/receipt dossier.', 'Select stage/exception/order/shipment/line; filter provider/failure; compare requested/promised/actual; trace Storefront reconciliation.', 'Selected order advances through observed milestones once; current stage pulses; exception flickers then holds; reduced motion uses numbered dots.', 'One order threads every line through checkout, shipment, return/refund, and entitlement until each receipt snaps into place.' );
add('HCAT-642', 'dashboard', 'Inventory Risk Grid: facility topology, SKU×location heat, service quadrant, inbound flow, aging, turns, and risk queue share exact stock-state definitions.', 'As-of context → service/risk readouts → facility network → SKU×location heatmap → trend/quadrant → risk queue → pinned dossier.', 'Select facility/SKU/location/inbound; brush time; toggle stock states; rank lost-sales risk; create transfer/reorder proposals only.', 'Transit uses restrained packets; hotspot pings upstream/downstream once; reduced motion uses arrows/patterns.', 'A hotspot traces next inbound supply and demand drain, revealing time-to-stockout and lost-sales exposure.' );
add('HCAT-643', 'dashboard', 'Portfolio Forge: ABC×XYZ, GMROI/velocity, lifecycle, aging, cash, service risk, and an opportunity sideboard make portfolio tradeoffs inspectable.', 'Context/classification version → portfolio readouts → ABC×XYZ matrix → GMROI/velocity quadrant → lifecycle/aging → opportunity bench → contribution dossier.', 'Enter cells by keyboard/pointer; compare locations/categories; scenario-preview thresholds; inspect contributors; stage opportunities.', 'Selected cell beams to contributors/options; proposals materialize once; dead stock remains desaturated; reduced motion syncs outlines.', 'A high-value unpredictable cell reveals cash trapped versus service risk and fans evidence-backed options into the bench.' );
add('HCAT-644', 'studio', 'Replenishment Forge: demand/safety-stock horizons feed proposals, immutable PO states, need-by risk, supplier timing, and capital envelopes.', 'Context/scenario boundary → OTB/capital/service → planning timeline → proposal deck → non-draggable PO state rail → need-by board → scenario/dossier.', 'Compare scenarios; edit scenario assumptions; inspect SKU/proposal/PO; evaluate capital/service; hand off proposals without mutating PO state.', 'Recalc channels then redraws; need-by pings gold; confirmed late holds red; reduced motion uses due-state badges.', 'One scenario change reshapes reorder horizon and capital envelope together while canonical actuals remain visibly untouched.' );
add('HCAT-645', 'dashboard', 'Supplier Evidence Arena: service, cost, quality, concentration, terms, lead-time distribution, and quote→order→receipt→acceptance evidence share formula-transparent scorecards.', 'Context/comparable period → procurement readouts → supplier cards → service-cost quadrant → lead-time distribution → quantity waterfall → evidence dossier.', 'Select supplier/SKU/PO/score; compare normalized periods; expand formula/missing inputs; trace quotes, orders, receipts, defects, and terms.', 'Selection draws evidence chain once; formula opens receipt rows; failures hold red; reduced motion uses highlighted rows.', 'Activating reliability unspools its formula into exact promises, POs, receipts, acceptance, and defects.' );
add('HCAT-646', 'network', 'Living Supply Network: synchronized map, Sankey, edge list, shipment timeline, carrier/dock variance, and exception deck share stable node/edge/shipment IDs.', 'Network/time context → OTIF/perfect-order/cycle → map/Sankey/list → route timeline → carrier/dock variance → exception queue → dossier.', 'Select node/edge anywhere; cross-highlight; filter carrier/status/facility; brush ETA variance; trace allocation→transfer→carrier→receipt.', 'Edges carry bounded packets; delay slows then holds red; selected route traces once; reduced motion uses arrows/styles/labels.', 'Selecting a delay traces its allocation through carrier scans to receiving and overlays promised versus actual ETA.' );
add('HCAT-647', 'dashboard', 'Account Service Command Deck: authorized account cards combine commitments, allocation/backorder pressure, profitability, terms, credit, and exceptions.', 'Tenant/role/privacy context → service/profit readouts → account matrix → requested-versus-confirmed timeline → profitability/credit waterfall → exception queue → dossier.', 'Select account/order/commitment/allocation; compare authorized periods; toggle requested/confirmed; inspect fill, formula, terms, credit, receipts.', 'Commitments pulse subtly; SLA risk gold; breach/credit block flickers then holds; reduced motion uses icons/dates.', 'Account selection assembles its service-promise ribbon, aligning delivery commitments with backorders, margin consequence, exceptions, and receipts.' );

// Manufacturer, reseller, catalog, planning, agent, and analytic-governance views.
add('HCAT-648', 'network', 'Factory Pulse Spine: product, facility, line, shift, order, operation, materials, WIP, attainment, capacity, cost, and evidence form one production topology.', 'Context spine → throughput/WIP/attainment/capacity readouts → capacity Gantt → order/operation queue → pinned material/evidence dossier.', 'Cross-filter product/facility/line/shift; brush schedule; compare target/actual; drill product→facility→line→order→operation→material.', 'Active lines pulse; blocked operation flickers once then holds; completion seals once; reduced motion uses static state lights.', 'Selecting a product lights one exact trace through facility, line, operation, consumed materials, completion risk, and provenance.' );
add('HCAT-649', 'network', 'Constraint Reactor: an expandable BOM tree feeds shortage waterfall, pegged-demand calendar, substitutions, planned orders, and finished-goods consequence.', 'Demand/date context → shortage readouts → BOM tree → waterfall/pegged calendar → substitution/planned-order bench → component dossier.', 'Expand levels; gross/net requirements; cross-highlight inventory/demand/finished goods; compare substitutions; stage non-mutating planned orders.', 'Selection beams upstream and downstream; recalc channels; substitutions appear as ghost branches; reduced motion uses numbered paths.', 'One shortage illuminates every pegged order and finished good it constrains, ending at the earliest evidence-backed recovery date.' );
add('HCAT-650', 'dashboard', 'Loss Prism: OEE separates into Availability, Performance, and Quality, then spills into yield, loss waterfall/Pareto, defect/lot matrix, corrective actions, warranty, and returns.', 'Line/shift context → OEE and A/P/Q → yield trend → loss waterfall/Pareto → defect/lot matrix → corrective/return dossier.', 'Select OEE component; compare shifts; inspect formula inputs; trace lot from production and acceptance to customer feedback.', 'Gauges draw once; selected loss flows to Pareto; critical defect flickers once; completion seals; reduced motion shows labeled arcs.', 'The OEE ring separates into A/P/Q and the chosen loss travels from resource/defect to affected lot and customer signal.' );
add('HCAT-651', 'dashboard', 'Payout Waterfall Console: channel Cards feed gross-to-contribution bridge, fee/cost/return ledger, payout timing, placement, and reconciliation.', 'Channel/currency context → comparable readouts → contribution waterfall → fees/costs/returns ledger → payout timeline → dossier.', 'Compare common-currency channels; select bridge; observed/modelled costs; inspect placement and payout provenance; exclude noncomparable.', 'Bridge settles sequentially; matched payout snaps once; missing facts stay dashed; reduced motion uses signed ledger.', 'A gross sale collapses through every fee, fulfillment cost, return, and payout into true contribution.' );
add('HCAT-652', 'studio', 'Assortment Forge: SKU Cards sit by price parity and landed margin beside price ladders, source availability, MAP/rights gates, lifecycle, gaps, cannibalization, and reversible scenarios.', 'Market context → risk/opportunity → assortment quadrant → price history/ladder → source/MAP/rights gates → recommendation dossier.', 'Compare sources; filter rights/availability/lifecycle; scenario-preview price/source; stage recommendation without execution.', 'Simulation channels; changed consequences glow once; rights gates stop red; reduced motion uses before/after cells.', 'Changing price or source creates a reversible ghost SKU whose margin, stock, and rights consequences ripple across channels.' );
add('HCAT-653', 'network', 'Readiness Constellation: products flow through taxonomy, party/offer, price, media/video, rights, duplicate, freshness, and channel-publishability gates.', 'Context → issue heatmap → treemap/lifecycle funnel → channel-readiness deck → relationship graph → product gate dossier.', 'Filter channel/issue; select exact products; inspect media; trace duplicate/price conflict; stage repair insight.', 'Selected product scans through gates; duplicate edge pulses on selection; publishable seals once; reduced motion uses static gates.', 'Selecting a product lights its complete publishability path and stops at the exact failing gate.' );
add('HCAT-654', 'dashboard', 'Uncertainty Horizon: observed actuals meet a P10/P50/P90 forecast aurora, explicit boundary, supply overlay, drivers, overrides, accuracy, FVA, and hierarchy reconciliation.', 'SKU/portfolio context → WAPE/bias/coverage/FVA → forecast hero → drivers/overrides → supply overlay → reconciliation → period dossier.', 'Brush/zoom; grain/version switch; toggle drivers/supply/override; roll hierarchy; inspect cells; keep fixtures distinct.', 'Loading sweeps to boundary; override markers materialize; live emphasis breathes; reduced motion freezes bands and uses patterns.', 'Drilling portfolio to SKU reforms uncertainty bands while a reconciliation counter remains visibly at zero variance.' );
add('HCAT-655', 'dashboard', 'Seasonal Orbit: year-over-year cycles align around decomposition, calendar heat, promotions/events, lifecycle cohorts, lift, anomalies, and sourced external signals.', 'Product/time context → seasonal index → YoY overlay → trend/seasonal/residual → event calendar → lifecycle cohorts → sourced-signal dossier.', 'Overlay years; scrub windows; select event/promo; compare cohorts; isolate components; filter external sources.', 'Seasonal windows align once; anomaly pings once; sourced event marker enters after resolution; reduced motion uses static diamonds.', 'Selecting an event aligns its date across years and cohorts, revealing deviation and decomposition without implying causality.' );
add('HCAT-656', 'studio', 'Scenario Deck and Sideboard: immutable actuals anchor canonical, upside, downside, and custom scenarios with assumptions, consequence grid, proposed actions, promotion, and rollback.', 'Locked actual/context → scenario deck → assumption editor → outcome comparison → proposed-action impact → version/promotion/rollback dossier.', 'Duplicate/name/edit/compare four; recompute; inspect consequences; promote to plan only; undo/rollback exact digest.', 'Cards materialize; recalc channels; changed cells beam once; promotion seals; reduced motion uses old/new markers.', 'One assumption sends a consequence ripple across stock, service, margin, cash, capacity, and spend while prior values remain ghosted.' );
add('HCAT-657', 'network', 'Constellation, Not Leaderboard: named agents group by sphere and comparability cohort with coverage, workload, evidence age, calibration, proposals, actions, cost, value, ROI, and outcomes.', 'Sphere/truth context → coverage/workload/evidence → constellation → comparable-cohort cards → calibration/cost/ROI → agent dossier.', 'Filter sphere/evidence; select agent; compare only eligible peers; inspect proposal→decision→execution→rollback→outcome; explain unranked.', 'Active agent pulses; selected evidence path lights; out-of-scope dims; reduced motion uses badges and ordered paths.', 'Selecting an agent lights its full scope-to-outcome trail while unsupported edges disappear and incomparable peers refuse rank.' );
add('HCAT-658', 'conversation', 'Cited Insight Dossier with Conversation Braid: one frozen analytic object binds selected cells, actor, interpretation, caveats, assignment, annotations, citations, status, and follow-through for humans and agents.', 'Selected-cell context → insight identity/status → frozen snapshot → conversation timeline → assignment rail → caveat/citation/provenance footer.', 'Create from cells; annotate; reply with same schema; assign/acknowledge/resolve/reopen; deep-link citation; compare snapshot to current.', 'Speaker hue stays stable; pending channels; citation focus links once to cell; reduced motion uses static rings.', 'Focusing a citation illuminates the exact frozen cell, formula, truth, and evidence receipt grounding the statement.' );
add('HCAT-659', 'network', 'Evidence Lineage Loom: signal→forecast→proposal→allocation→action→acknowledgement→receipt→outcome→learning connects only where evidence supports each edge.', 'Scope → lineage timeline/graph → counterfactual eligibility → attribution panel → learning updates → event dossier.', 'Select/expand stages; trace branches; compare eligible baseline; inspect receipt; jump insight/action/agent; inspect unsupported reason.', 'Evidence beam advances only through supported edges; unsupported stays dashed/unlit; reduced motion uses numbered support chain.', 'The lineage beam stops exactly where evidence ends, making unsupported attribution impossible to mistake for learning.' );
add('HCAT-660', 'studio', 'Rule Oscilloscope: deterministic watch Cards surround a signal trace with visible formula, baseline, threshold, current cells, consequence, owner, triggers, and false-positive learning.', 'Evaluation context → watch status → rule library → signal/baseline chart → trigger history → formula/cell/consequence dossier.', 'Create/edit supported rule; historical preview; enable/disable; scrub trigger; inspect cells; mark false positive.', 'Evaluation channels; breach pings then holds; disabled loses beam; reduced motion uses boundary icons and markers.', 'Scrubbing time exposes the exact boundary crossing and snaps all contributing cells into the evidence dossier.' );
add('HCAT-661', 'operations', 'Operator Triage Deck: active, owned, snoozed, resolved, and false-positive attention Cards expose transparent consequence, owner, due time, evidence, suggested action, resolution, and learning.', 'Scope/SLA summary → owner/filter rail → ranked queue → triage lanes → evidence/action dossier → resolution history.', 'Inspect rank factors; assign/snooze/acknowledge/resolve/false-positive; keyboard menu parity; stage suggested action.', 'Active pulses; snoozed cooldown; resolution seals once; false positive dims but persists; reduced motion uses chips/due text.', 'Opening a Card unfolds its consequence score into cited factors and cross-highlights every related metric.' );
add('HCAT-662', 'operations', 'Local Briefing Press: schedule Cards, recurrence, next-run timeline, generation queue, history, preview, recovery, and adapter gate remain guarded by a persistent 0 external sends shield.', 'Local-only status → schedule library → calendar/next run → configuration → generation queue → report history/preview → adapter gate.', 'Create/clone/pause/edit; run locally; preview; retry missed; inspect history; separately authorize delivery adapter.', 'Schedule cooldown advances; generation scans with progress; local snapshot seals; reduced motion uses countdown/progress.', 'Run locally assembles briefing Cards into a stamped snapshot while the shield remains visibly at 0 external sends.' );
add('HCAT-663', 'operations', 'Evidence Vault: CSV, JSON, SVG, PNG, and PDF facets fan from one fingerprint into immutable snapshot Cards with manifest, digest, actor, time, scope, truth, lineage, and reproduction.', 'Export scope/fingerprint → format controls → manifest preview → generation progress → pack library → verification/reproduction dossier.', 'Select formats/content; generate; verify digest; compare current; open local; copy reproduction; create new version, never overwrite.', 'Layers materialize; digest seals once; mismatch flickers then holds; reduced motion uses checklist/progress.', 'All formats fan from one semantic result and lock together into a sealed, reproducible evidence pack.' );
add('HCAT-664', 'operations', 'Policy Gate Matrix: actor/sphere requests pass tenant, role, row, field, sensitive-dimension, pseudonym, and minimum-cohort gates before any value renders.', 'Actor/tenant context → permission summary → metric/dimension matrix → query/export preflight → denied/masked audit → rule dossier.', 'Run preflight; test authorized actors; inspect rules/masks; preview cohort effects; inspect denied plan/export.', 'Cells advance gate-by-gate; denied stops red; masked becomes labeled placeholder; reduced motion uses static stepper.', 'Preflight visibly redacts protected fields before preview, with zero sensitive-value flash in DOM or accessibility tree.' );
add('HCAT-665', 'network', 'Trust Observatory: technical availability and business completeness/truth stay on separate planes connected by ingestion, facts, joins, metrics, cache, queries, and dashboard lineage.', 'Probe/truth summary → technical/business health → ingestion lanes → coverage/join/test matrix → cache/query → lineage graph → impacted-dashboard dossier.', 'Toggle health lens; select source/fact/metric/dashboard; trace upstream/downstream; inspect redacted reject; open recovery.', 'Healthy live links breathe; stale desaturates; failure flickers once; selection beams to consumers; reduced motion uses ordered lists.', 'Selecting a stale dashboard illuminates its broken path to the exact ingest/join failure and labels technical versus business-data impact.' );
add('HCAT-671', 'static', 'Release Evidence Constellation: requirements, guides, role/static parity, screenshots, accessibility, re-audit, manifests, and board receipts converge only into a verified zero-blocker release seal.', 'Release/blocker gate → traceability matrix → guide library → role static showcase → screenshot journeys → Neoblade audit → immutable manifest/receipt.', 'Filter requirements; open local artifact; compare live/static fingerprints; verify digests; inspect blocker; follow Design Guild queue; append completion evidence only after pass.', 'Verified nodes materialize; blockers hold red; release burst occurs once at zero blockers; reduced motion uses checklist/seal.', 'Every evidence path converges into a sealed release node only after parity, accessibility, re-audit, and immutable proof all pass.' );

// Converged Card/Analytics architecture — operator views introduced by runtime governance.
add('HCAT-680', 'operations', 'Identity Arbitration Chamber: candidate Cards compare side by side with source evidence, confidence, edition/projection semantics, decision reason, reversible history, and downstream blast radius.', 'Scope/queue → candidate queue → source/edition compare → evidence/confidence/decision rail → offers/stock/orders/entitlements/edges impact preview → history.', 'Choose link/unlink/same-as/projection/edition/no-merge; require reason; preview impact; block stale source version; reverse by compensating decision.', 'Impact beams connect affected records; no-merge breaks the beam; stale freezes actions; reduced motion uses relation icons and diff tables.', 'Before confirmation, the blast-radius preview illuminates every downstream commerce and lineage record the decision would change.' );
add('HCAT-681', 'operations', 'Projection Observatory: browse, dossier, lineage, compatibility, composition, merchandising, and owned read models expose IDs, counts, versions, watermarks, lag, degradation, and last-known-good recovery.', 'Event-head/lag → projection tiles → ID/count reconciliation matrix → index dependency graph → replay/rebuild console → projection inspector.', 'Trace event→projection; compare IDs/counts; rebuild from checkpoint; inspect invalidation/cache keys; explicitly switch typed lineage versus similarity.', 'Event pulse advances through projections; rebuild channels; stale enters cooldown; zero variance seals once; reduced motion uses stepper.', 'Replay fills every projection while reconciliation variance falls to zero in visibly separate lineage and similarity lanes.' );
add('HCAT-684', 'composition', 'Revision Forge: Deck and Equip editing sits beside revision/ETag state, compatibility, save history, three-way merge, local draft recovery, and an inert upstream-proposal sideboard.', 'Owner/revision/write boundary → Deck/Equip canvas → compatibility → save/history rail → base/local/remote merge console → Action Contract receipts.', 'Move by drag/keyboard; idempotent save; compare revisions; apply deterministic merge; preserve local edits; inspect/rollback proposals.', 'Drag uses canonical transit; save channels; conflict splits red branches; merge materializes once; reduced motion uses ordered diff.', 'A stale edit unfolds into a base/local/remote holographic diff without losing either operator’s work.' );
add('HCAT-685', 'studio', 'Shelf Publication Flight Deck: authored membership moves through Draft→Preview→Validated→Scheduled→Published→Superseded with deterministic reasons, balance, fallback, explicit approval, and rollback.', 'Universe/channel context → shelf/campaign library → ordered canvas → validation/balance/fallback → preview → publish gate → version/audit/rollback timeline.', 'Reorder; preview; validate eligibility/balance; compare versions; schedule; approve agent proposal; publish explicitly; expire/supersede/rollback.', 'Drag uses Deck motion; validation scans; invalid holds red; publish seals once; expiration cooldown; reduced motion uses lifecycle stepper.', 'Validation freezes membership and lights every Card’s deterministic reason/eligibility path before the publication seal can appear.' );
add('HCAT-686', 'operations', 'Capability Circuit Board: server-governed feature flags, cohort rollouts, provider kill switches, and API/CLI/web/Electron/static parity form one auditable effective-state matrix.', 'Capability version/freshness → rollout readouts → surface/cohort matrix → provider switches → compatibility → impact preview → audit/rollback.', 'Inspect effective/inherited state; stage cohort/percentage; preview impact; confirm kill switch with reason; compare parity; rollback without schema destruction.', 'Enabled circuit beams; rollout sweeps affected cohort; kill cuts red; outage enters stale cooldown; reduced motion uses static paths.', 'A rollout preview sweeps exact cohorts and surfaces, stopping every incompatible cell red before activation.' );
add('HCAT-690', 'operations', 'Provider Certification Hangar: provider-role Cards pass conformance fixtures while versions, fingerprints, watermarks, drift, replay lag, quarantine, degradation, recovery, and Data Health signals stay visible.', 'Certification/health summary → provider roster → conformance matrix → watermark/drift/replay trends → quarantine queue → provider dossier → Data Health mapping.', 'Run/inspect certification; compare fingerprint/version; exercise failure fixtures; quarantine/release; replay cursor; trace privacy-safe signals.', 'Certification channels gate-by-gate; drift ticks once; quarantine locks red; recovery seals green; reduced motion uses stepper.', 'One failing fixture traces to the exact schema delta or redacted leak class, quarantine decision, and downstream Data Health signal.' );

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function acceptanceAdditions(spec) {
  return [
    `FRONTEND DESIGN · ${spec.concept} Ordered composition: ${spec.zones} Required functions: ${spec.actions}`,
    `MOTION + WOW · ${spec.motion} Signature moment: ${spec.wow} Motion must remain semantic, finite, no-layout-shift, reduced-motion safe, and available without waiting for choreography.`,
    `RENDERED PROOF · Satisfy ${globalContract.id}: resident selection consequence; Glance/Work/Evidence depth; loading, empty, partial, stale, offline, error, mixed-truth, and privacy states; Visual/Narrative/Table/JSON/Explain parity; 1440px, tablet, 390px, 200% zoom, keyboard, screen reader, high contrast, reduced motion/data, and static evidence.`
  ];
}

function fullSpec(spec) {
  return {
    contractId: globalContract.id,
    standard: globalContract.standard,
    archetype: spec.archetype,
    archetypeDescription: archetypes[spec.archetype],
    visualConcept: spec.concept,
    orderedComposition: spec.zones,
    functionsAndInteractions: spec.actions,
    animationAndMotion: spec.motion,
    signatureWowMoment: spec.wow,
    responsiveContract: globalContract.shell,
    operationalStateContract: globalContract.operationalStates,
    accessibilityContract: globalContract.accessibility,
    acceptanceEvidence: globalContract.acceptanceEvidence
  };
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function readNdjson(path) {
  const sourceText = await readFile(path, 'utf8');
  return sourceText.split(/\r?\n/).filter(Boolean).map((line, index) => {
    try {
      return JSON.parse(line);
    } catch (error) {
      throw new Error(`Invalid NDJSON at ${path}:${index + 1}: ${error.message}`);
    }
  });
}

function projectTaskFields(events) {
  const projected = new Map();
  for (const event of events) {
    const taskId = event.task_id || event.payload?.taskId || event.payload?.id;
    if (!taskId) continue;
    if (event.type === 'task_created') {
      projected.set(taskId, {
        acceptance: Array.isArray(event.payload?.acceptance) ? event.payload.acceptance : [],
        tags: Array.isArray(event.payload?.tags) ? event.payload.tags : [],
        column: event.payload?.column || 'backlog',
        title: event.payload?.title || taskId
      });
      continue;
    }
    const task = projected.get(taskId);
    if (!task) continue;
    if (event.type === 'task_updated') {
      if (Array.isArray(event.payload?.acceptance)) task.acceptance = event.payload.acceptance;
      if (Array.isArray(event.payload?.tags)) task.tags = event.payload.tags;
      if (event.payload?.title) task.title = event.payload.title;
    }
    if (event.type === 'task_moved') task.column = event.payload?.to || event.payload?.column || task.column;
  }
  return projected;
}

function eventFactory(project, actor, type, taskId, payload, links, offset) {
  const now = Date.now() + offset;
  return {
    id: `evt_${now}_${randomUUID().replaceAll('-', '').slice(0, 8)}`,
    project_id: project,
    ts: new Date(now).toISOString(),
    actor,
    type,
    task_id: taskId,
    parent_event_id: null,
    visibility: 'project',
    protocol: {
      truthStatus: 'accepted_frontend_design_contract',
      recordOwner: 'hapa-overwatch-kanban',
      source
    },
    links,
    payload
  };
}

async function appendEvents(path, events) {
  if (!events.length) return;
  await appendFile(path, `${events.map((event) => JSON.stringify(event)).join('\n')}\n`, 'utf8');
}

function escapeMarkdown(value) {
  return String(value).replaceAll('|', '\\|');
}

const roadmapDocuments = [];
const roadmapTaskIndex = new Map();

for (const roadmapPath of roadmapPaths) {
  const document = await readJson(roadmapPath);
  roadmapDocuments.push({ path: roadmapPath, document });
  for (const task of document.tasks || []) {
    if (roadmapTaskIndex.has(task.id)) throw new Error(`Task ${task.id} appears in multiple roadmap files.`);
    roadmapTaskIndex.set(task.id, { task, document, roadmapPath });
  }
}

const missingRoadmapTasks = [...specs.keys()].filter((id) => !roadmapTaskIndex.has(id));
if (missingRoadmapTasks.length) throw new Error(`Frontend design tasks missing from roadmaps: ${missingRoadmapTasks.join(', ')}`);

for (const [id, spec] of specs) {
  const { task } = roadmapTaskIndex.get(id);
  const additions = acceptanceAdditions(spec);
  task.frontEndDesign = fullSpec(spec);
  task.acceptance = unique([...(task.acceptance || []), ...additions]);
  task.tags = unique([...(task.tags || []), 'frontend-design-contract', `view-${spec.archetype}`]);
}

for (const { path, document } of roadmapDocuments) {
  const localIds = [...specs.keys()].filter((id) => roadmapTaskIndex.get(id)?.roadmapPath === path);
  document.frontEndDesignContract = {
    id: globalContract.id,
    standard: globalContract.standard,
    source,
    spec: 'docs/audits/2026-07-10-holistic-frontend-view-contract.json',
    viewTaskCount: localIds.length,
    taskIds: localIds
  };
  await writeFile(path, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
}

const taskSpecs = [...specs.values()].map((spec) => {
  const task = roadmapTaskIndex.get(spec.id).task;
  return {
    id: spec.id,
    title: task.title,
    epic: task.epic,
    lane: task.lane,
    priority: task.priority,
    column: task.column,
    ...fullSpec(spec),
    acceptanceAdditions: acceptanceAdditions(spec)
  };
});

const specArtifact = {
  schema: globalContract.id,
  date: '2026-07-10',
  node: 'hapa-catalog-node',
  source,
  scope: ['Storefront Card Multiverse', 'Admin Analytic Constellation', 'Converged Card/Analytics operator surfaces'],
  globalContract,
  archetypes,
  taskCount: taskSpecs.length,
  tasks: taskSpecs
};

await writeFile(specJsonPath, `${JSON.stringify(specArtifact, null, 2)}\n`, 'utf8');

const markdown = [
  '# .hapaCatalog Holistic Frontend View Contract',
  '',
  '**Date:** 2026-07-10  ',
  `**Standard:** ${globalContract.standard}  `,
  `**Contract:** \`${globalContract.id}\`  `,
  `**Scope:** ${taskSpecs.length} view-bearing cards across Storefront, Analytic Constellation, and converged runtime governance.`,
  '',
  '## North star',
  '',
  globalContract.intent,
  '',
  'The UI must feel like a living Card multiverse and analytic mission-control instrument. “WOW” is earned when real identity, lineage, media, compatibility, flow, uncertainty, or evidence becomes understandable in one gesture. Decorative motion never substitutes for a useful state.',
  '',
  '## Non-negotiable visual and interaction grammar',
  '',
  `- **Canvas:** ${globalContract.aesthetics.canvas}`,
  `- **Type:** ${globalContract.aesthetics.typography}`,
  `- **Hue:** ${globalContract.aesthetics.semanticHue}`,
  `- **Density:** ${globalContract.aesthetics.density}`,
  `- **Selection:** ${globalContract.interaction.selection}`,
  `- **Motion:** ${globalContract.motion.micro} ${globalContract.motion.crossfilter} ${globalContract.motion.chart}`,
  `- **Reduced motion:** ${globalContract.motion.reducedMotion}`,
  `- **Video/media:** ${globalContract.media.video}`,
  '',
  '## Required state and proof matrix',
  '',
  ...Object.entries(globalContract.operationalStates).map(([name, rule]) => `- **${name}:** ${rule}`),
  '',
  ...globalContract.acceptanceEvidence.map((item) => `- ${item}`),
  '',
  '## View inventory',
  '',
  '| Task | Surface | Archetype | Signature WOW |',
  '| --- | --- | --- | --- |',
  ...taskSpecs.map((task) => `| ${task.id} | ${escapeMarkdown(task.title)} | ${escapeMarkdown(archetypes[task.archetype])} | ${escapeMarkdown(task.signatureWowMoment)} |`),
  '',
  '## Task-level implementation contracts',
  '',
  ...taskSpecs.flatMap((task) => [
    `### ${task.id} — ${task.title}`,
    '',
    `- **Visual concept:** ${task.visualConcept}`,
    `- **Ordered composition:** ${task.orderedComposition}`,
    `- **Functions and interactions:** ${task.functionsAndInteractions}`,
    `- **Animation and motion:** ${task.animationAndMotion}`,
    `- **Signature WOW moment:** ${task.signatureWowMoment}`,
    `- **Responsive behavior:** ${globalContract.shell.desktop} ${globalContract.shell.tablet} ${globalContract.shell.mobile}`,
    `- **Accessibility/truth twin:** ${globalContract.accessibility.modes} ${globalContract.interaction.selection}`,
    '',
    '**Acceptance additions**',
    '',
    ...task.acceptanceAdditions.map((item) => `- ${item}`),
    ''
  ])
].join('\n');

await writeFile(specMarkdownPath, `${markdown}\n`, 'utf8');

const projectEvents = await readNdjson(boardPath);
const projectedTasks = projectTaskFields(projectEvents);
const unknownBoardTasks = [...specs.keys()].filter((id) => !projectedTasks.has(id));
if (unknownBoardTasks.length) throw new Error(`Frontend design tasks missing from board: ${unknownBoardTasks.join(', ')}`);

const contractLinks = [
  { label: 'Holistic frontend contract', href: specMarkdownPath },
  { label: 'Machine-readable frontend contract', href: specJsonPath },
  { label: 'Hapa Neoblade standard', href: join(HAPA_DESIGN_SYSTEM_ROOT, 'docs', 'HAPA_DESIGN_SYSTEM.md') }
];
const alreadyUpdated = new Set(projectEvents
  .filter((event) => event.type === 'task_updated' && event.protocol?.source === source)
  .map((event) => event.task_id));
const boardUpdates = [];
let offset = 0;

for (const [id, spec] of specs) {
  if (alreadyUpdated.has(id)) continue;
  const projected = projectedTasks.get(id);
  const additions = acceptanceAdditions(spec);
  boardUpdates.push(eventFactory(projectId, 'Design Guild', 'task_updated', id, {
    taskId: id,
    acceptance: unique([...(projected.acceptance || []), ...additions]),
    tags: unique([...(projected.tags || []), 'frontend-design-contract', `view-${spec.archetype}`]),
    frontEndDesign: fullSpec(spec),
    designContractRef: specMarkdownPath
  }, contractLinks, offset++));
}

if (boardUpdates.length) {
  boardUpdates.push(eventFactory(projectId, 'Design Guild', 'protocol_note', null, {
    scope: 'project',
    kind: 'design_pass',
    body: `${taskSpecs.length} view-bearing tasks now carry implementation-ready Hapa Neoblade composition, interaction, motion, state, responsive, accessibility, and signature-WOW contracts. These are acceptance criteria, not optional polish or human gates.`
  }, contractLinks, offset++));
  boardUpdates.push(eventFactory(projectId, 'QuestKeeper', 'checkpoint', null, {
    title: 'Holistic frontend view contracts appended before view implementation',
    contract: globalContract.id,
    taskCount: taskSpecs.length,
    taskIds: [...specs.keys()],
    acceptanceCriteriaAppended: taskSpecs.length * 3,
    humanGatesAdded: 0,
    externalWritesAuthorized: 0,
    next: 'Implement each view to its task-specific contract and collect the required rendered proof before Done.'
  }, contractLinks, offset++));
  await appendEvents(boardPath, boardUpdates);
}

const designGuildTargets = [
  'dg29-hcat-card-form-flattening',
  'dg29-hcat-lineage-atlas',
  'dg29-hcat-schema-aware-compare',
  'dg29-hcat-deck-equip',
  'dg29-hcat-source-native-merch',
  'dg29-hcat-analytics-card-grammar',
  'dg29-hcat-chart-accessibility',
  'dg29-hcat-visible-crossfilter',
  'dg29-hcat-role-dashboard-composition',
  'dg29-hcat-human-agent-sidecar',
  'dg29-hcat-admin-data-density'
];
const designEvents = await readNdjson(designBoardPath);
const designTasks = projectTaskFields(designEvents);
const designAlreadyCommented = new Set(designEvents
  .filter((event) => event.type === 'task_comment' && event.protocol?.source === source)
  .map((event) => event.task_id));
const designUpdates = [];

for (const taskId of designGuildTargets) {
  if (!designTasks.has(taskId) || designAlreadyCommented.has(taskId)) continue;
  designUpdates.push(eventFactory('hapa-app-hapa-design-system', 'Design Guild', 'task_comment', taskId, {
    body: `Implementation specification attached: ${globalContract.id} now defines concrete visual composition, functions, semantic animation, responsive behavior, operational states, accessibility twins, and signature WOW moments for the related .hapaCatalog tasks. The contract is acceptance evidence, not optional polish.`
  }, contractLinks, offset++));
}

if (designUpdates.length) {
  designUpdates.push(eventFactory('hapa-app-hapa-design-system', 'Design Guild', 'checkpoint', null, {
    title: '.hapaCatalog view implementation contracts attached to Audit 29 findings',
    contract: globalContract.id,
    findingsUpdated: designUpdates.length,
    appViewTasks: taskSpecs.length,
    reviewQueue: 'http://127.0.0.1:5181/?project=hapa-app-hapa-design-system'
  }, contractLinks, offset++));
  await appendEvents(designBoardPath, designUpdates);
}

console.log(JSON.stringify({
  ok: true,
  contract: globalContract.id,
  specJsonPath,
  specMarkdownPath,
  viewTasks: taskSpecs.length,
  roadmapFilesUpdated: roadmapDocuments.length,
  boardEventsAppended: boardUpdates.length,
  designGuildEventsAppended: designUpdates.length,
  idempotent: boardUpdates.length === 0 && designUpdates.length === 0
}, null, 2));
