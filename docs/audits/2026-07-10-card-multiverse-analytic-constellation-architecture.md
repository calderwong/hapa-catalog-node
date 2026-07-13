# .hapaCatalog Converged Architecture — Card Multiverse + Analytic Constellation

**Date:** 2026-07-10  
**Decision scope:** Canonical `.hapaCatalog` board drain v1  
**Input programs:** Storefront Card Multiverse HCAT-561..599 and Admin Analytic Constellation HCAT-600..671  
**Architecture wave:** HCAT-672..697  
**Owning node:** `hapa-catalog-node`

## Executive decision

The Storefront and Analytics roadmaps must be delivered as one architecture, not as two adjacent feature programs.

The Storefront introduces a polymorphic Card model, typed lineage, source-native discovery, Decks, Avatar Equip, merchandising, and buyer ownership. Analytics introduces governed facts, metrics, queries, visualizations, role dashboards, reports, privacy, and data health. Their shared contract is the Card/commerce/composition event spine: the same stable identities, source authority, context, truth class, and lineage must drive buyer experiences and operator analysis.

`.hapaCatalog` owns the local commerce, composition, buyer, analytic, and read-projection state. It does not become the master authoring system for Avatar Builder, Dev Proto, Avatar Node, Lore, Anvil, Consul, or archived OG evidence.

## Board Drain v1 checkpoint

The architecture checkpoint was captured before this wave was appended:

- Board event sequence: 1,725.
- Board state: 671 tasks; 561 Done; 110 unfinished; seven Ready; zero Blocked.
- Existing unfinished scope: HCAT-561..599 and HCAT-601..671. HCAT-600 was already Done.
- Source commit: `7850f7fc93d0f723a77a9d85850c2710166b0cc9`.
- Source worktree: 100 pre-existing/concurrent changes. They are preserved as user/agent work and are not reset, stashed, or overwritten by this planning pass.
- Runtime health: healthy on loopback at `127.0.0.1:8770`.
- Runtime census at checkpoint: 2,039 products, 2,130 SKUs, 4,042 Card offers, 7,915 Card media units, 2,021 Card media pools, and two quarantined Card media records.
- External Card sources remain read-only. The legacy synthetic roadmap drain remains frozen.

Future cards are outside Board Drain v1 unless a later append-only scope checkpoint explicitly adopts them.

## Target context architecture

```mermaid
flowchart LR
  subgraph P["Native Card providers — claim authority"]
    AB["Avatar Builder\nAvatar · Item · Scene · Tarot · Song · Inventory"]
    DP["Dev Proto\nCards · runs · forge history · Wormhole"]
    AV["Avatar Node\nmedia variants · lineage exports"]
    LO["Lore\ncanon and chronicle claims"]
    AC["Anvil / Consul\nevaluations and attestations"]
  end

  subgraph C[".hapaCatalog — local bounded contexts"]
    PR["Provider registry\nversions · roles · fingerprints · cursors"]
    IN["Ingestion and reconciliation\nsnapshots · deltas · tombstones · quarantine"]
    ID["Identity and lineage\nprojections · editions · typed edges · history"]
    CO["Catalog and commerce\nproducts · SKUs · offers · stock · orders · entitlements"]
    CP["Composition\nDecks · builds · recipes · Equip proposals"]
    EX["Experience\nStorefront · search · compare · merchandising · owned"]
    AN["Analytics\nfacts · metrics · query · charts · role dashboards"]
    OP["Governance and operations\nprivacy · flags · health · replay · rollback"]
  end

  AB --> PR
  DP --> PR
  AV --> PR
  LO --> PR
  AC --> PR
  PR --> IN --> ID
  ID --> CO
  ID --> CP
  CO --> EX
  CP --> EX
  ID --> AN
  CO --> AN
  CP --> AN
  EX --> AN
  OP -. governs .-> PR
  OP -. governs .-> IN
  OP -. governs .-> CO
  OP -. governs .-> CP
  OP -. governs .-> AN
```

## Bounded-context responsibilities

| Context | Owns | Must not own |
| --- | --- | --- |
| Native providers | Native Card content, native schemas, assets, equipped state, forge/run history, lore/canon claims, evaluations, attestations | `.hapaCatalog` offers, buyer Decks, orders, entitlements, or analytics |
| Provider registry | Provider role, datum authority, schema/adapter versions, capabilities, fingerprints, freshness, cursors, privacy class, mutation mode | Native Card meaning or commerce eligibility |
| Ingestion and reconciliation | Read-only snapshots, deltas, checkpoints, tombstones, replay, quarantine, drift | Upstream mutation or disappearance-as-deletion |
| Identity and lineage | Catalog-local stable IDs, projection mappings, editions, typed relationships, reversible identity decisions | Title-only merges or global identity authority outside Storefront scope |
| Catalog and commerce | Products, SKUs, offers, parties, eligibility, stock, carts, orders, receipts, entitlements | Native Card authoring, canon, Anvil quality, or Consul proof |
| Composition | Buyer Decks, Deck revisions, recipes, compatibility results, local Equip proposals | Avatar Builder inventory/equipped-state mutation without a separate authorized action contract |
| Experience | Sanitized buyer projections, navigation, compare, merchandising, source-native presentations | UI-only calculations, fabricated lineage/rarity/canon, or automatic sellability |
| Analytics | Side-effect-free facts, dimensions, metrics, queries, charts, dashboards, watches, reports | Commerce or source mutations; causal claims unsupported by evidence |
| Governance and operations | Authorization, privacy, feature flags, health, replay, conformance, backup/restore, staged rollout, rollback | Secret payloads, silent authority promotion, or external writes |

## Datum-level authority

1. Native Card, asset, equipment, forge, run, and source relationship claims remain owned by the provider that emitted them.
2. Cross-source identity is a reversible, evidence-backed `.hapaCatalog` mapping for Storefront scope; it is not a declaration of universal identity.
3. Lore and canon remain attributed claims. Missing, disputed, provider-specific, and superseded claims remain distinguishable.
4. Anvil evaluation, Consul attestation, and `.hapaCatalog` commerce acceptance are three separate decisions.
5. Sellability, parties, reference price, inventory, order, ownership, and entitlement are `.hapaCatalog` facts.
6. Source deck/set membership, buyer Deck composition, Avatar inventory, cart bundles, and entitlements are independent concepts.
7. Proposed Name-Card Identity, Card Library, and Wormhole Ingestion nodes remain non-blocking scaffolds. No runtime dependency is created until an explicit extraction ADR proves multi-consumer need and migration safety.

## Provider contract

`hapa.card-provider.v1` must declare:

- provider ID, owner, datum authority scopes, source role (`authority`, `mirror`, `projection`, `archive`, or `evidence`), and mutation mode;
- supported entity/schema versions, adapter version, compatibility range, and deprecation state;
- snapshot and optional event interfaces, cursor/watermark, fingerprint, freshness, tombstone behavior, and replay semantics;
- privacy classes, prohibited buyer fields, supported relationships, and conformance status;
- capability negotiation and kill-switch behavior.

Unsupported or breaking schemas fail closed into typed quarantine. Archives, mirrors, rebuildable projections, and evidence stores cannot silently become authority, commerce inventory, or identity masters.

## Event and projection spine

The existing event-envelope and projection-checkpoint infrastructure is extended rather than replaced.

- State and outbox commit atomically.
- Events carry contract version, aggregate ID/version/sequence, event ID, provider cursor, payload fingerprint, correlation, causation, truth class, and sanitization class.
- Required families include Card observed/resolved/related/eligible, identity decision, Deck revision, Equip proposal, shelf publication, search/recommendation/compare interaction, cart/order/entitlement, and provider-health changes.
- Consumers are idempotent and replayable. Duplicate, stale, out-of-order, and offline events cannot duplicate products, offers, inventory, relationships, compositions, facts, or entitlements.
- Operational browse, dossier, graph, compare, compatibility, merchandising, and owned read models remain distinct from the governed analytic fact/query cache.

## Cross-program bridge

The unified experience/analytic contract maps stable Card, source, form, semantic type, lineage, shelf, query, relation, compare, Deck, Equip, offer, order, and entitlement IDs into governed fact/dimension records. It reuses the Analytics context, metric registry, semantic planner, cache, privacy, and data-health contracts rather than creating a second telemetry stack.

Every Storefront event must expose its named strategy/version and truth class. Analytics replay/backfill must be idempotent and must not double-count session retries, repeated impressions, order replays, or source projections.

## Rollout and writeback policy

- Card v2 storage is additive and backfilled behind server-governed feature flags.
- Shadow v1/v2 reads reconcile identity, offer, stock, entitlement, and route output before cutover.
- Provider kill switches degrade to last-known-good, stale-labeled projections; an outage never becomes a tombstone.
- Rollback disables v2 reads/providers without deleting v2 data or changing historical carts, orders, receipts, entitlements, or local compositions.
- Reverse flows are inert proposals or dry-run commands by default. Any upstream action requires the existing Action Contract boundary, actor authority, version precondition, idempotency, expiry, acknowledgement, reconciliation, and rollback/supersession evidence.
- No card in this roadmap authorizes payment, supplier contact, public publishing, external messaging, or upstream Card mutation.

## Required dependency repairs

The append-only board update must:

- make HCAT-562 depend on the authority ADR;
- make HCAT-563..566 depend on the provider registry;
- put ingestion before HCAT-567 and reversible identity governance before HCAT-568;
- put migration, event/outbox, operational projections, and the commerce anti-corruption layer before HCAT-573;
- put composition persistence/rules before Deck Builder and Avatar Equip;
- put the merchandising control plane before Home/WOW modules;
- make HCAT-597 and the analytic fact store consume the unified experience/analytic contract;
- make Card-specific ecommerce/search/catalog analytics consume the replayable Card fact projection;
- make HCAT-599 include starter builds, build/cart diff, and the complete Storefront acceptance pack;
- make Analytics role golden journeys and HCAT-671 downstream of the complete role-suite acceptance matrix.

## Architecture wave

- **HCAT-672..675 — Scope and operating safety:** immutable scope, authority decisions, drain protocol, characterization/restore baseline.
- **HCAT-676..690 — Card runtime architecture:** provider lifecycle, migration, ingestion, events, identity governance, projections, commerce isolation, composition, merchandising, rollout, cross-node evidence, and provider conformance.
- **HCAT-691..692 — Analytics bridge:** shared event/fact contract and replayable semantic projection.
- **HCAT-693..697 — Acceptance and closure:** Storefront source gate, Storefront experience/build pack, Analytics role-suite pack, integrated non-functional/cutover gate, internal-pilot release and closure receipt.

The machine-readable task definitions and dependency repairs are in `2026-07-10-card-multiverse-analytic-constellation-architecture-roadmap.json`.

## Drain completion contract

Board Drain v1 is complete only when every scoped task is Done, all non-Done columns are empty, dependency and board smoke checks pass, and HCAT-697 records the immutable closure receipt. Required evidence includes unit/API/self-test, browser, Electron, Pages/static, performance, migration/backfill/restore, privacy/security, accessibility, source drift, sanitization, replay, provider outage, feature rollback, and cross-surface parity.

Fixture or scaffold evidence may prove product shape, but it cannot satisfy live integration, internal-pilot, human-review, or production claims. The goal must not enable the frozen legacy synthetic roadmap generator.
