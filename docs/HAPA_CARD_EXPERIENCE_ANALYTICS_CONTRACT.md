# Card Experience Event and Analytics Fact Contract

`hapa.card-experience-analytics.v1` is the single bridge from Card Multiverse experience activity to governed analytics facts. It carries two record kinds—an immutable `experience_event` and a replayable `analytics_fact`—through the same identity, truth, freshness, privacy, lineage, retry, and idempotency envelope.

This contract does not create another analytics stack. Every record embeds the canonical `hapa.analytics-context.v1` envelope and points to a versioned object in `hapa.analytics-object-model.v1`. Context effects remain `none` for permission, truth, and authority. The metric definition, semantic query, result cell, cache policy, authorization decision, and dashboard presentation continue to belong to the shared analytics spine.

## Identity and grain

Identity keys are explicit even when a dimension is not applicable and therefore `null`. The envelope names Card, source/source-family, form, source lineage, shelf, query, comparison, Deck, Equip, commerce, and ownership identities. Commerce covers product, SKU, offer, cart, order, line item, and entitlement. Ownership separately covers the owner/rights-owner, Brand, Manufacturer, Distributor, Seller, and customer parties so party substitutions never change the Card identity.

An event is unique at `event_id` grain. Its stable `hapa://card-analytics/event/...` ID is also its idempotency key. A fact declares its metric, complete dimension set, and time window as uniqueness dimensions and carries stable metric, query, result-cell, and `hapa://card-analytics/fact/...` references. Event IDs are produced at the source boundary, not from UI render timing or delivery attempts.

## Strategy, replay, retry, and dedupe

Capture and projection behavior is identified by a stable strategy ID and semantic version. Lineage repeats the strategy ID/version and adds source references, upstream event IDs, transform reference, transform digest, and ingest receipt. A retry changes only delivery state and attempt metadata; it never changes the event ID, idempotency key, dedupe key, or business payload.

The dedupe key is versioned SHA-256 input over the declared grain. Duplicate bytes collapse to the already-accepted record. A key collision with different payload or lineage is quarantined under `quarantine_conflict_never_sum`; it is never merged or summed. Live consumption, retry, replay, and backfill therefore address the same record identity.

## Truth, freshness, and privacy

Truth and freshness use the same shapes as `hapa.analytics-object-model.v1`: class/observation/completeness/confidence plus status/as-of/policy. Privacy declares classification, consent basis, subject-key mode, suppressed fields, and suppression reason. Suppression requires both `truth.completeness=suppressed` and, for facts, `value_kind=suppressed`. Unauthorized values are represented by state only and must never be materialized into payloads, logs, caches, exports, screenshots, the DOM, or the accessibility tree.

## Non-negotiable boundaries

UI-only calculations are forbidden. Browser, desktop, static, export, narrative, table, chart, and agent views consume the same governed result cells; a view may format a value but may not invent, aggregate, reclassify, or cache a metric result.

A parallel metric, query, cache, or governance system is forbidden. New Card analytics must register definitions and queries in `hapa.analytics-object-model.v1`, use the universal analytics context, pass the established authorization and privacy boundary, and project facts from this event contract. This bridge grants no purchase, publish, payment, ownership, Equip, Deck, or external-write authority.

## Reference artifacts

- Schema: `docs/contracts/hapa.card-experience-analytics.v1.schema.json`
- Event and fact examples: `docs/contracts/examples/hapa.card-experience-analytics.v1.example.json`
- Semantic validator: `src/domains/card-analytics/contracts.mjs`
- Contract tests: `test/hapa-card-experience-analytics.test.mjs`
