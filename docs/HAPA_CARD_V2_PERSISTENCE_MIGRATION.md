# Card Catalog v2 Persistence Migration

Migration: `hapa-card-catalog-v2-001`  
Implementation: `src/domains/hapa-card-v2-persistence.mjs`

The migration is additive. It creates four v2-owned tables for normalized envelopes, exact v1 compatibility mappings, unknown-field quarantine, and idempotent backfill receipts. Existing products, SKUs, offers, media stock, Storefront sessions/carts, orders, and entitlements are never rewritten.

`backfillCardCatalogV2` projects accepted v1 records through the v2 compatibility layer, upserts by the unchanged product identity, records the unchanged SKU identity/code, and checksums both source and identity. A second identical run produces one receipt and no duplicate envelopes, compatibility rows, or quarantine rows.

Unknown top-level provider fields are removed from the persisted known envelope and quarantined by JSON pointer plus payload digest. Unsupported contract, adapter, or entity major versions fail closed before writing projection rows.

Rollback drops only the four `card_v2_*` projection tables and its migration receipt. Backup/restore verification starts from a SQLite `VACUUM INTO` copy, restores into an isolated database, checks integrity, and proves the complete legacy commerce fingerprint is unchanged. Old-client queries continue to read the v1 product, offer, stock, cart, order, and entitlement surfaces throughout migration.
