# .hapaCatalog Storefront — Magical Commerce Evolution Audit

**Date:** 2026-07-10  
**Auditor:** Codex / Master Designer pass  
**Standard:** Hapa Neoblade / NeonBlade Operator v1.3  
**Scope:** Storefront discovery, showcase, search, product detail, mixed media, stock/logistics truth, cart, checkout, ownership, responsive accessibility, performance, API/CLI parity, and merchandising-agent operability.  
**Entry points:** `web/index.html`, `web/app.js`, `web/styles.css`, `src/domains/storefront.mjs`, `src/domains/hapa-card-catalog-query.mjs`, `src/server.mjs`, `src/store.mjs`, `test/storefront.test.mjs`, and `scripts/web-e2e-smoke.mjs`.

## Executive finding

The Storefront is a strong, coherent lovable MVP. It has a distinctive NeonBlade identity, real products and offers, explainable recommendations, compare/save/cart flows, safe test checkout, idempotent orders, receipts, and local entitlements. It still behaves like a polished catalog grid laid over a large media corpus rather than a living Card universe.

The largest gap is concrete: the current source snapshot contains **3,408 recorded videos** and **1,675 locally resolvable videos** (about **12.2 GB** and **4.23 hours**) across 64 resolvable Card products, but the buyer renderer only emits `<img>` for image records and turns every other type into a diamond placeholder (`web/app.js:1022-1025`). The PDP projection sorts images before videos and truncates the detail manifest to 16 (`src/domains/storefront.mjs:65-75,98`), so a video-rich Card with 16 or more images can expose no video to the browser at all.

This pass therefore treats video as product truth, not decoration; inventory/logistics as decision support, not a footnote; and discovery as a set of explorable rooms, not one long shelf.

## Formal Hapa Neoblade scorecard

| Surface | A Tokens & Identity | B Cards & Components | C Motion | D Operator Functionality | E Protocol Gates | Total | Grade |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Buyer Storefront | 2 | 1 | 1 | 1 | 0 | **5/10** | **C — strong facelift, not yet commerce-truth complete** |

### Score evidence

- **A · 2/2:** The Storefront maps the deep neutral canvas, cyan/magenta/violet/gold accents, mono telemetry labels, hairline panels, and notched geometry into a coherent buyer layer (`web/styles.css:2131-2185`).
- **B · 1/2:** Products render with Hapa Card semantics and textual state, but canonical state-light anatomy is incomplete, mixed-media controls are inert, and some selected source art contains baked labels (`web/app.js:948-975`).
- **C · 1/2:** Hover, scan, loading, success, and reduced-motion behavior exist (`web/styles.css:2161-2164,2199-2204,2317-2319,2607-2615`), but the media corpus is static and semantic playback states do not exist.
- **D · 1/2:** Search, filters, compare, wishlist, cart, checkout, error states, focus management, and responsive rules exist. The first experience is still a hero followed by a 48-product warehouse scroll, and selection does not reveal mixed-media consequences because video never renders (`web/app.js:873-945,1022-1025`).
- **E · 0/2:** Source/fixture/test labels and zero-write checkout are explicit, but availability can claim sellable stock when no local media is accessible; full media is not entitlement-gated; entity roles are hard-coded; and UI/API truth diverges for video.

This score is intentionally lower than the earlier surface re-audit. The earlier pass proved visual grammar and the golden checkout path; this pass audited live inventory, late catalog pages, media transport, interaction wiring, entitlement completeness, and cross-session commerce safety.

The formal grade measures design-system compliance. A separate commerce-maturity lens better explains the user's “MVP starter” reaction:

| Experience dimension | Current | Target | Why |
| --- | ---: | ---: | --- |
| Showcase and living media | 3/10 | 10/10 | 1,675 resolvable videos are invisible to buyers. |
| Browsing and curation | 5/10 | 10/10 | Strong grid, but thin category buttons and a long undifferentiated shelf. |
| Finding and intent search | 4/10 | 9/10 | Submit-only substring search; no predictive, typo-tolerant, or goal-oriented search. |
| Exploration and serendipity | 4/10 | 10/10 | Recommendations exist, but no theater, constellation, deck builder, shuffle, or media trails. |
| Product decision and trust | 6/10 | 10/10 | Offers and provenance are sound; mixed media, compatibility, party dossiers, and exact stock composition are not. |
| Buying and ownership | 6/10 | 9/10 | Safe complete flow; cart/checkout/entitlement presentation remains sparse and transactional. |
| Logistics and stock legibility | 3/10 | 10/10 | Only aggregate media-backed availability reaches Storefront; no resolvability, transit, quarantine, restock, facility, or freshness story. |

## Source-backed media and inventory census

Read-only audit against the local application store:

| Media truth | Recorded assignable units | Products | Locally resolvable units | Resolvable products |
| --- | ---: | ---: | ---: | ---: |
| Image | 4,506 | 1,832 | 2,711 | 73 |
| Video | 3,408 | 69 | 1,675 | 64 |
| Model | 1 | 1 | 1 | 1 |
| **Total** | **7,915** | — | **4,387** | — |

Additional findings:

- **3,528 media records currently point to paths that the Storefront cannot resolve.** The media endpoint filters those records at projection time, but the availability calculation uses the unfiltered media-pool total (`src/domains/storefront.mjs:65-80,107`).
- **1,832 products are currently classified `in_stock`, while only 73 products have any locally resolvable media.** That creates 1,759 false-in-stock buyer projections until availability is reconciled to deliverability.
- **1,813 of 1,832 products with declared media have a declared-versus-resolvable count mismatch.** All 1,763 Dev Proto image references are stored relative to their source, but resolve when correctly anchored to the Worldbuilding Wiki root.
- Calder currently advertises **846 media-backed units** in the PDP capture, while the same product resolves 43 images and 760 of 803 video records. The 43 missing videos are still counted as sellable availability.
- The product gallery only receives 16 records and orders image → video → model (`src/domains/storefront.mjs:65-75,98`); Calder's first 16 records are therefore images despite having hundreds of videos.
- Video metadata already carries useful duration, width, height, byte size, tags, and requirement IDs, but there is no poster, captions, transcript, chapter, audio-presence, codec-quality, or playback-readiness contract.
- **1,662 of 1,675 playable videos already have a same-product, same-requirement image that can seed deterministic poster lineage.** The corpus is 86.4% portrait, making it unusually well suited to living vertical Card art.
- The server streams whole files with a 200 response and no `Range`/`Accept-Ranges`/`Content-Range` behavior (`src/server.mjs:1473-1485`). Seekable, bandwidth-conscious product video needs byte ranges and cache validators.
- The inventory model intentionally treats one media record as one unit (`src/domains/hapa-card-catalog-query.mjs:123-136`). The buyer UI should expose that unusual semantic clearly and distinguish recorded, resolvable, reserved, quarantined, in-transit, and sellable capacity.

## Priority findings

### P0 — truth and accessibility

1. **Sellable stock overstates resolvable media.** Availability uses the media-pool total while the delivery projection silently removes missing paths. A Card can therefore sell capacity that is not actually deliverable. Evidence: `src/domains/storefront.mjs:65-80,107`; audit census above.
2. **Video is inventory but not presentation.** `storefrontMedia()` handles only images; all video/model inventory becomes a generic placeholder. Evidence: `web/app.js:1022-1025`; PDP screenshot `docs/audits/assets/2026-07-10/storefront-product-detail-desktop.png`.
3. **Video delivery is not seekable or bandwidth-aware.** Whole-file streaming prevents robust scrubbing and efficient previews. Evidence: `src/server.mjs:1473-1485`.
4. **Timed-media accessibility is unmodeled.** There are no caption, transcript, description, chapter, poster, or audio-state fields. W3C WAI calls for captions, transcripts, visual description, and an accessible player where relevant: <https://www.w3.org/WAI/media/av/>.
5. **Catalog traversal silently stops at 500 products.** `catalog()` requests only the first 500 records, then applies Storefront offset in memory while returning the full total (`src/domains/storefront.mjs:121-140`). Buyers can be told that 1,832 products are available while later pages return no Cards.
6. **Entitlement manifests silently truncate at 100 assets.** Order creation calls `mediaForProduct(..., 100)` (`src/domains/storefront.mjs:329-334`); eight Cards lose 1,006 playable media units and Calder alone loses 703.
7. **Full originals are exposed as previews.** Any authenticated app user can request an assignable media record through the Storefront route; public preview derivatives and ownership-gated originals are not separated (`src/domains/storefront.mjs:369-371`; `src/server.mjs:1473-1485`).
8. **Concurrent checkout and idempotency ownership need hardening.** Quote validation occurs before `BEGIN IMMEDIATE`, allocation is not rechecked inside the transaction, and idempotency replay is looked up globally rather than scoped to the requesting buyer/session (`src/domains/storefront.mjs:303-345`).

### P1 — experience architecture

6. **The Storefront is one long shelf.** Home renders a hero, eight plain category buttons, 48 products, then bundle and recommendation rails (`web/app.js:914-945`). The full-page capture makes discovery feel exhaustive rather than curated.
7. **Two prominent discovery controls are inert.** Category-rail buttons and PDP media thumbnails are rendered with `data-sf-category` and `data-sf-media-index`, but no event handler consumes either attribute (`web/app.js:926,967,1028-1076`).
8. **The source knows “motion ready,” but the UI ignores it.** Merchandising returns `motion_ready` and `three_d_ready` IDs (`src/domains/storefront.mjs:430-437`); no screen consumes them.
9. **Search is submit-only substring matching.** Search scans basic text arrays (`src/domains/hapa-card-catalog-query.mjs:69-81`) and the header waits for submit (`web/app.js:1087-1093`). Predictive search should suggest Cards, collections, and queries as a buyer types; Shopify's current official contract explicitly returns all three: <https://shopify.dev/docs/api/storefront/latest/queries/predictiveSearch>.
10. **Inventory composition is buried.** Cards say Available or Only N, while recorded/resolvable/reserved/quarantined types, byte sizes, freshness, facility, transit, and expected restock never reach the buyer.
11. **Entity trust is visually hard-coded.** The projection includes offer parties (`src/domains/storefront.mjs:81-97`), but PDP and compare copy always says The Hapa Protocol (`web/app.js:969-973,979-984`). This will misrepresent products when Brand, Manufacturer, Distributor, Seller, and rights owner diverge.
12. **Gallery order is mechanical, not editorial.** The first primary image wins; no hero score, poster, requirement coverage, narrative arc, or media quality tier drives selection.
13. **Commerce screens lose the world-building energy.** Cart and checkout are clear, but visually sparse and disconnected from Card media, collection progress, delivery manifests, and ownership outcomes. Evidence: cart/checkout captures in `docs/audits/assets/2026-07-10/`.

### P2 — refinement and operational depth

14. Product cards need explicit media-type signals, preview duration, richer stock composition, quick-view, and stronger selected/saved/compare feedback.
15. Mobile needs a buyer utility dock, swipeable theater, sticky offer/add controls, compact filters, and position-preserving return to results (`web/styles.css:2337-2381`).
16. Browse needs progressive rendering or virtualization; 48 full Cards plus recommendations create a very long initial document.
17. Recommendation reasons need intent—related, complementary, substitute, continue-this-story—and named merchandising-agent attribution, not only one generic reason.
18. The entitlement library needs to become the satisfying payoff: playable media, manifest filters, license status, versions, updates, download size, and “equip/use this Card” guidance.
19. Funnel events exist but do not yet produce a buyer/agent-readable merchandising scorecard (`src/domains/storefront.mjs:56-59,365-367`).

## What “magical” should mean here

1. **Showcase:** motion is visible before the buyer opens a PDP, but never steals audio, bandwidth, focus, or accessibility control.
2. **Browse:** the catalog becomes themed rooms—Motion Ready, First Edition, Protocol Engines, Avatar Identities, Restocked, Deep Cuts—not a warehouse dump.
3. **Find:** the buyer can type “a video-rich tactical avatar for a five-seat team” and see how every result matched.
4. **Explore:** every Card is a portal into a constellation, collection, media trail, comparison, or buildable deck.
5. **Buy:** exact offer, license, party, price, stock composition, freshness, and fulfillment truth remain resident at decision time.
6. **Own:** the receipt resolves into a living Card library, not a dead order record.
7. **Operate:** named merchandising agents can author shelves, observe outcomes, and explain changes without creating UI-only truth.

## Target experience architecture

### Home: Card Theater

- A full-bleed, muted, poster-first hero sequence sourced from motion-ready Cards.
- Explicit Play/Pause, Mute, Captions, Reduce Motion, and Reduce Data controls with persisted local preferences.
- Curated portals: Motion Ready, New Signals, Restocked, Avatar Identities, Protocol Engines, Deep Cuts, Build a Deck.
- A visible “why this shelf exists” line and source/agent attribution for each rail.

### Browse: Atelier rooms

- Predictive search with products, collections, and query suggestions.
- Multi-select chips for category, topic, team, seller, license, price, media, availability, and logistics state.
- Product Cards with poster → muted preview, media counts, exact stock composition, quick view, save, compare, and add.
- A constellation graph, deck builder, synchronized media compare, and Shuffle portal for non-linear exploration.

### PDP: Living Card dossier

- Mixed-media gallery that guarantees representative image/video/model coverage.
- Fullscreen Card Theater with poster, chapters, scrub contact sheet, captions/transcript, playback quality, and provenance/spec drawer.
- Offer/license matrix with separate party roles, territory, compatibility, stock pool, reserved quantity, freshness, and fulfillment manifest.
- Related/complementary/alternative rails with explicit reasons and named merch-agent provenance.

### Cart → entitlement

- Persistent mini-cart with media/offer truth and a real reservation-state contract.
- Quieter but still authored checkout with persistent progress and recovery.
- Order success as a triumphant deck reveal; entitlement library supports play, inspect, filter, download, version, and equip/use flows.

## Official implementation guidance incorporated

- Use `<video>` with poster, preload, plays-inline, captions/tracks, and user-controlled playback; MDN documents these primitives: <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video>.
- Use poster-first and lazy/intersection-aware loading away from the LCP hero; Google's current video-performance guidance covers `preload`, posters, and lazy loading: <https://web.dev/learn/performance/video-performance> and <https://web.dev/articles/lazy-loading-video>.
- Treat preview images, video sources, dimensions, alt text, and media type as first-class product media fields; Shopify's current media contract provides the same separation: <https://shopify.dev/docs/api/storefront/latest/interfaces/media>.
- Preserve logical focus order and minimum target size when theater, predictive search, carousels, and sticky controls are introduced: <https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html> and <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>.

## Roadmap and execution policy

The implementation backlog is defined in `docs/audits/2026-07-10-storefront-magical-commerce-roadmap.json` as **HCAT-496 through HCAT-560**.

- HCAT-496..508 are Ready: truth, path healing, sellable-unit semantics, stock/logistics, streaming, posters, accessibility, preview/original access, atomic allocation, session privacy, full-catalog paging, and contract parity.
- HCAT-509..555 are Backlog: cinematic showcase, discovery, logistics/trust, purchase, and ownership evolution.
- HCAT-556..560 are Backlog: responsive accessibility, performance, telemetry/agent operations, regression proof, and final re-audit.
- Human review can provide direction, but no human gate is encoded as a project blocker.
- Real payment, external messaging, and external publishing remain separate authority boundaries; the roadmap preserves zero external financial writes by default.

## Expected re-audit bar

The pass is complete only when:

- Resolvable and sellable media inventory reconcile at product and portfolio levels.
- Real video appears in home, card preview, PDP, compare, and entitlement journeys.
- Playback is seekable, caption/transcript capable, keyboard operable, reduced-motion/data aware, and bounded by performance budgets.
- Buyer-visible stock includes typed on-hand/resolvable/reserved/quarantined/in-transit/restock/freshness truth where available.
- Search, collections, constellation, deck builder, compare, cart, checkout, and ownership journeys have desktop/tablet/mobile visual evidence.
- API, CLI, UI, Electron, static showcase, and analytics projections agree.
- The final audit reaches 10/10 Hapa Neoblade compliance and a minimum 9/10 on every commerce-maturity dimension above.
