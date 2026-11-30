# Hapa Card Storefront

The Storefront is the prospective-buyer experience appended to `.hapaCatalog`. It is intentionally separate from **Card Shop**, which remains the internal catalog-generation, import, quarantine, and ownership operations console.

## Product Principle

**Two modes, one truth.** Storefront and Card Shop read the same canonical Card product, offer, party, media-inventory, taxonomy, collection, and provenance records. Storefront publishes a sanitized buyer projection and never exposes source filesystem paths or operator mutations.

The visual thesis is a premium card atelier inside the Hapa NeonBlade universe: cinematic discovery, exact offer/license/availability truth, a calm cart and checkout, and a restrained triumphant receipt.

## Buyer Journey

1. Open **Storefront** from the Business node group.
2. Browse featured Cards and curated category paths, or search and filter by category, media type, availability, and sort order.
3. Open a Card to inspect its typed media gallery, story, offers, license seats, seller, availability, ownership, provenance, and fixture-reference price truth.
4. Save Cards locally, compare up to four, or follow deterministic recommendations that always explain the match.
5. Add a selected offer to cart. Cart revalidates product, offer, license, price, quantity, seller, and media inventory on every edit and checkout entry.
6. Enter minimal purchaser/receipt information and review exact lines, fixture tax, total, digital fulfillment, and truth labels.
7. Complete the deterministic test checkout. No payment secret is collected and no external charge occurs.
8. Inspect the idempotent order receipt and local entitlement library with exact license and media manifests.

## Truth and Safety

- Product and accepted media records are source backed.
- Pricing and tax are `fixture_reference` and are not approved live selling terms.
- Default payment provider is `hapa-deterministic-test`; external financial writes are always `0`.
- Success, decline, timeout, stale price, missing offer, and insufficient inventory are explicit states.
- Order submission requires an idempotency key. Replays return the original order and cannot duplicate reservations or entitlements.
- Buyer state is local, can be cleared, and stores no payment credentials.
- Availability reminders are local wishlist state; they do not send email or external messages.
- Static `docs/storefront.html` is a read-only showcase. It cannot create carts, orders, charges, reservations, or entitlements.

## API

All routes use the existing bearer or same-origin loopback session:

- `GET /v1/storefront/contract`
- `GET /v1/storefront/catalog`
- `GET /v1/storefront/predictive-search`
- `POST /v1/storefront/products/hydrate`
- `GET /v1/storefront/constellation/:id`
- `GET /v1/storefront/products/:id`
- `GET /v1/storefront/products/:id/media`
- `GET /v1/storefront/recommendations`
- `GET /v1/storefront/session`
- `GET /v1/storefront/decks`
- `POST /v1/storefront/decks/commands`
- `POST /v1/storefront/decks/compare`
- `GET /v1/storefront/owned`
- `GET|POST /v1/storefront/listing-proposals`
- `POST /v1/storefront/listing-proposals/:id/withdraw`
- `GET /v1/storefront/source-reveals`
- `GET /v1/storefront/merchandising-outcomes`
- `GET /v1/storefront/quote`
- `POST /v1/storefront/cart`
- `POST /v1/storefront/compare`
- `POST /v1/storefront/wishlist`
- `POST /v1/storefront/checkout`
- `GET|POST /v1/storefront/orders`
- `GET /v1/storefront/orders/:id`
- `GET /v1/storefront/media/:id`
- `GET /v1/storefront/events`

## CLI

```bash
node bin/hapa-catalog.mjs storefront contract
node bin/hapa-catalog.mjs storefront catalog --stock-state in_stock --sort featured
node bin/hapa-catalog.mjs storefront get --id HCARD-AVATAR-RED-REAPER --session-key local-buyer
node bin/hapa-catalog.mjs storefront recommendations --product-id hapa-card:avatar-builder:red-reaper
node bin/hapa-catalog.mjs storefront session --session-key local-buyer
node bin/hapa-catalog.mjs storefront decks --session-key local-buyer
node bin/hapa-catalog.mjs storefront deck-compare --file deck-compare.json
node bin/hapa-catalog.mjs storefront owned --session-key local-buyer
node bin/hapa-catalog.mjs storefront source-reveals
node bin/hapa-catalog.mjs storefront cart --file cart-action.json
node bin/hapa-catalog.mjs storefront checkout --file checkout.json
node bin/hapa-catalog.mjs storefront place-order --file test-order.json
node bin/hapa-catalog.mjs storefront orders --session-key local-buyer
node bin/hapa-catalog.mjs storefront propose-listing --file listing-proposal.json
node bin/hapa-catalog.mjs storefront listing-proposals --session-key local-buyer
node bin/hapa-catalog.mjs storefront withdraw-listing --id storefront_listing_proposal_… --session-key local-buyer
```

Mutation JSON uses the same body as the HTTP route and must include `session_key`. `place-order` also requires `idempotency_key`; `payment_scenario` is `success`, `declined`, `timeout`, or `cancelled` in the lovable local version.

## Verification

```bash
npm test
npm run web:e2e
npm run desktop:smoke
npm run screenshots:storefront
npm run pages:storefront
```

The browser suite completes discovery, PDP/offer selection, cart revalidation, declined-payment recovery, successful checkout, receipt/entitlement, compare, wishlist, and 390px mobile journeys. Electron smoke renders discovery and PDP truth in the real `BrowserWindow`.

Release evidence: [Storefront release packet](STOREFRONT_RELEASE_PACKET.md) and [Grade A NeonBlade re-audit](audits/2026-07-10-hapa-catalog-storefront-neonblade-reaudit.md).

## Storefront 2.0 evolution

The deeper media, inventory, logistics, interaction, and commerce-truth pass is archived in the [Magical Commerce Evolution Audit](audits/2026-07-10-storefront-magical-commerce-evolution-audit.md). Its implementation-ready [HCAT-496..HCAT-560 roadmap](audits/2026-07-10-storefront-magical-commerce-roadmap.json) is appended to the canonical `.hapaCatalog` board.

The new audit supersedes the earlier visual score for planning purposes: the prior pass verified the lovable visual shell and golden checkout, while the Storefront 2.0 audit also inspects resolvable media, full-catalog traversal, video transport, entitlement completeness, session/concurrency safety, and buyer-facing logistics truth.

### Storefront 2.0 implemented surfaces

- The Atelier now includes predictive Card/collection/query search, curated portals, living motion rails, resumable recent exploration, complete pagination, and qualified-stock-aware recommendations.
- Motion Wall, Constellation Atlas, Capability Deck Builder, type-balanced PDP galleries, Constellation Theater, and Stock Lens expose the same catalog at different buyer abstractions.
- Registered, accessible, preview-ready, licenseable, held, purchased, and unresolved media are separate facts. One qualified accessible media record backs one Card-license capacity unit; purchasing one unit grants the selected license to the complete versioned media manifest.
- Buyer-safe previews are distinct from entitlement-gated originals. Media delivery supports `HEAD`, byte ranges, validators, and poster/preview variants.
- Cart changes create local expiring holds. Checkout revalidates stock inside an atomic transaction, prevents cross-session idempotency-key reuse, and keeps payment in deterministic test mode with zero external writes.
- Brand, Manufacturer, Distributor, Seller, rights, eligibility, territory, availability freshness, and fulfillment scope are projected from commerce data instead of buyer-copy constants.

Run `npm run storefront:v2:acceptance` after `npm run screenshots:storefront` for the complete Storefront 2.0 release gate.

## Storefront 3.0 Card Multiverse

The all-source Card Multiverse expansion defined by the [Card Multiverse Design Audit](audits/2026-07-10-storefront-card-multiverse-design-audit.md) and HCAT-561..HCAT-599 is implemented in the current working tree and represented in the [generated surface census](SURFACE_CENSUS.md). It is verified local/internal-pilot truth until the release-preparation diff is reviewed, committed, and pushed; the public `main` branch may trail it.

The [converged Card Multiverse + Analytic Constellation architecture](audits/2026-07-10-card-multiverse-analytic-constellation-architecture.md) and [HCAT-672..HCAT-697 architecture roadmap](audits/2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json) now connect this experience to provider lifecycle, Card v2 migration, replayable projections, commerce isolation, composition rules, cross-node evidence, governed analytics, staged rollout, and the Board Drain v1 release gate.

Storefront 3.0 broadens the original two-form projection into a source-native Card system spanning Avatar, Item, Object, Scene, Place, Episode, Volume, Tarot, Song, Set, Deck, Skill, Node, Protocol, Quest, Hell Week semantic types, media derivatives, pointers, and unknown forms. It preserves source family, schema kind, semantic type, media subtype, forge state, lineage, source set, buyer Deck, rarity, and commerce eligibility as separate facts.

The buyer experience includes typed lineage and history, schema-aware comparison, guided and named Deck construction, Avatar hardpoint equipment, an Owned capability vault, source portals, collection rooms, relationship trails, forge reveals, Scene and Tarot presentations, honest blank-art identities, and accessible mobile/static/reduced-motion alternatives. Discovery never implies sellability, and source projections remain read-only and sanitized.

The source query and composition layer is exposed under `/v2/card-query`, `/v2/card-compositions`, `/v2/card-capabilities`, `/v2/card-providers`, and `/v2/card-merchandising`. These routes share the authenticated loopback boundary. HCAT-561..HCAT-599 are closed in the immutable Board Drain v1 receipt; later documentation work is a separate tranche and does not rewrite that release history.

## Listing proposals

An owner can propose one of their Cards for sale. A listing proposal records the Card, the asking price and the seller's name, and nothing else happens: no sale, no payment, no change of ownership, no offer shown to any buyer. An operator reviews proposals outside this flow; no review, publishing or settlement route exists.

`POST /v1/storefront/listing-proposals` takes `{session_key, product_id, asking_price_minor, seller: {display_name}, idempotency_key}`, with an optional `currency` that must match the currency the Card was bought in.

- The session must hold an active entitlement for the Card (`listing_requires_ownership`).
- The asking price is a whole number of minor units from 100 to 10,000,000 (`listing_price_invalid`). It is the seller's figure, recorded as `seller_asking_price_unverified`.
- Only the seller's display name is kept; any other seller field is dropped.
- The idempotency key is at least 8 characters. Repeating it returns the first proposal unchanged; another session using it is refused.
- A Card has at most one open proposal (`listing_conflict_already_proposed`, HTTP 409, with the open proposal). Withdraw it to propose again.

A proposal has `id`, `proposal_number` (`LIST-…`), `status` (`proposed` or `withdrawn`), `product_id`, `sku`, `name`, `entitlement_id`, `seller`, `asking_price`, `license`, `requires`, `truth`, `created_at` and `updated_at`. `truth` states `sale: none`, `settlement: none`, `money_moved: false`, `ownership_changed: false` and `published: false`.

The current individual and team licences are not transferable. A proposal for such a Card is still recorded, and says so: `license.transferable` is `false` and `requires` lists `license_transfer_permission` before `operator_review`.

`GET /v1/storefront/listing-proposals?session_key=…` lists a session's proposals, newest first. `POST /v1/storefront/listing-proposals/:id/withdraw` with `{session_key}` withdraws one; withdrawing twice is harmless. Proposing and withdrawing record `listing_proposed` and `listing_withdrawn` storefront events.
