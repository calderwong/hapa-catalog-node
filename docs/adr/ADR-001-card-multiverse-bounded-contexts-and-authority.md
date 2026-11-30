# ADR-001: Card Multiverse Bounded Contexts and Datum-Level Authority

**Status:** Accepted  
**Date:** 2026-07-11  
**Task:** HCAT-673  
**Decision owner:** `.hapaCatalog` architecture / Board Drain v1  
**Evidence:** HCAT-561 read-only census and HCAT-672 architecture checkpoint

## Context

The Card Multiverse spans native Avatar Builder stores, Dev Proto/Hypercore history, wiki mirrors, a rebuildable SQLite projection, Avatar Node media lineage, Lore claims, Anvil evaluations, Consul attestations, `.hapaCatalog` commerce, buyer compositions, Storefront experiences, and governed Analytics.

A single global “source of truth” would erase important distinctions: native content versus projections, identity versus products, source sets versus buyer Decks, compatibility versus sellability, canon claims versus proof, and fixture behavior versus live evidence.

## Decision

Authority is assigned per datum and command. `.hapaCatalog` owns its local projections, commerce, composition, experience state, and analytics. Native providers retain authority for the records they author. Cross-source identity is a reversible Catalog mapping for Storefront scope, not universal identity canon.

The machine contract is [`hapa.card-authority-map.v1`](../contracts/hapa.card-authority-map.v1.schema.json), with the accepted map in [`hapa_card_authority_map.json`](../../data/fixtures/hapa_card_authority_map.json).

## Bounded contexts

| Context | System of record | Transaction / consistency | Writes |
| --- | --- | --- | --- |
| Native providers | Avatar Builder, Dev Proto/Hypercore, Avatar Node, Lore, Anvil, Consul | Provider-native; observed through versioned snapshots/events | Provider-owned only; Catalog reads |
| Provider registry and ingestion | `.hapaCatalog` | Local registry transaction; eventual provider observation with cursors and replay | Catalog registry/checkpoint/quarantine only |
| Identity and lineage | `.hapaCatalog` projection | Local append-only identity decisions and typed-edge history | Reversible Catalog mappings; never title-only upstream edits |
| Catalog and commerce | `.hapaCatalog` | Strong local transaction for product/offer/stock/order/entitlement state | Catalog database only |
| Composition | `.hapaCatalog` | Revisioned local Deck/build/Equip aggregates | Local compositions; upstream changes remain proposals |
| Experience and merchandising | `.hapaCatalog` | Versioned read models and publication manifests | Local buyer state and governed shelf publication |
| Analytics | `.hapaCatalog` | Side-effect-free, replayable, eventually consistent facts and read models | Analytic facts/cache/snapshots only |
| Governance and operations | `.hapaCatalog` | Append-only audit, flags, health, backup/restore, rollback | Local control state only |

## Datum authority

1. Avatar, Item, Scene, Tarot, Song, inventory, equipped-state, and native asset claims: Avatar Builder.
2. Hell Week Card, run, forge, Hypercore history, and Wormhole output claims: Dev Proto/Hypercore. The wiki is an accepted mirror; SQLite is a rebuildable drift projection.
3. Generated Avatar media variants and lineage exports: Avatar Node.
4. Lore and canon statements: attributed Lore/provider claims. Disagreement remains visible.
5. Standard evaluation: Anvil. Artifact proof/attestation: Consul. Neither is commerce acceptance.
6. Catalog-local cross-source identity decisions and projections: `.hapaCatalog`, with evidence and reversible governance.
7. Products, SKUs, offers, parties, eligibility, stock, carts, orders, receipts, ownership, and entitlements: `.hapaCatalog`.
8. Buyer Decks, build revisions, recipes, compatibility results, and Equip proposals: `.hapaCatalog` composition context.
9. Facts, metrics, queries, charts, reports, and analytic snapshots: `.hapaCatalog` Analytics, derived from governed events without mutation authority.

## Anti-corruption boundaries

- Native Card ID ≠ Catalog projection ID ≠ product ID ≠ SKU ≠ offer ≠ inventory pool ≠ entitlement.
- Source deck/set ≠ buyer Deck ≠ Avatar inventory ≠ cart bundle.
- Recommendation similarity ≠ typed lineage.
- Provider disappearance/outage ≠ tombstone/deletion.
- Lore/canon claim ≠ Anvil quality evaluation ≠ Consul proof ≠ commerce eligibility.
- Discovery ≠ compatibility ≠ sellability ≠ ownership.
- Analytics observation ≠ authorization to act.

Only a versioned eligibility policy may create commerce records. Historical carts, orders, receipts, and entitlements retain their recorded identities and terms when a source, edition, identity decision, or offer changes.

## Command and event boundary

Source observations flow inward through the provider registry and read-only ingestion. Catalog changes emit versioned local events and projections. Reverse flows are inert proposals or dry-run commands by default. Any real upstream command must use the existing Action Contract boundary with actor authority, version precondition, credential reference, idempotency, expiry, acknowledgement, reconciliation, and rollback/supersession evidence.

No Board Drain card itself authorizes an upstream mutation, payment, supplier contact, message, or public publish.

## Proposed nodes

Name-Card Identity Node, Card Library Node, and Wormhole Ingestion Node remain non-blocking proposed scaffolds. No current context depends on them. Extraction requires:

- demonstrated independent multi-consumer demand;
- a lifecycle, SLA, security, or scaling boundary not met by the current owner;
- an ID-preserving migration and rollback plan;
- explicit authority transfer approved in a later ADR.

## Consequences

- Card Catalog v2 can be polymorphic without claiming every provider record is commerce inventory.
- Provider failures and conflicts remain visible instead of being normalized into false certainty.
- Identity reconciliation requires a governance queue and impact preview.
- Deck/Equip and Analytics can share stable IDs and events while retaining separate transaction boundaries.
- Provider registry, migrations, ingestion, sanitization, parity, and acceptance remain required before Storefront expansion.

## Verification

```bash
NODE_NO_WARNINGS=1 node --test test/hapa-card-authority-map.test.mjs
NODE_NO_WARNINGS=1 npm run cards:source-census
npm run board-drain:smoke
```

This ADR is superseded only by a later versioned ADR and authority-map migration. It is not silently modified by provider discovery.
