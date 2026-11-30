# Contract and Protocol Index

The source-safe manifests declare the interoperability contracts below. JSON schemas and examples live under `docs/contracts/`; the generated [surface census](SURFACE_CENSUS.json) records the full artifact list and fingerprints the owning manifests.

## Card plane and identity

| Contract | Purpose | Narrative owner |
| --- | --- | --- |
| `hapa.catalog.overwind-origin.v1` | Append Catalog-authored Card revisions to the acknowledged Card plane. | [Overwind origin](OVERWIND_CARD_ORIGIN.md) |
| `hapa.card.snapshot-delta-subscription.v1` | Consume canonical Card heads/history without creating an alternate head. | [Overwind subscriber](OVERWIND_CARD_SUBSCRIBER.md) |
| `hapa.card-multiverse-query.v2` | Query heterogeneous Card sources across orthogonal axes. | [Multiverse query](HAPA_CARD_MULTIVERSE_QUERY.md) |
| `hapa.card-composition-validation.v1` | Validate Deck, set, loadout, and hardpoint composition. | [Composition rules](HAPA_CARD_COMPOSITION_RULES.md) |
| `hapa.card-provider.v1` / `hapa.card-provider-conformance.v1` | Register, observe, certify, quarantine, and release providers. | [Provider registry](HAPA_CARD_PROVIDER_REGISTRY.md) |
| `hapa.card-merchandising-publication.v1` | Preview, validate, schedule, publish, expire, supersede, and roll back local shelves. | [Merchandising control](HAPA_CARD_MERCHANDISING_CONTROL.md) |
| `hapa.named-buyer-deck.v1` | Persist buyer-owned named Deck aggregates and comparisons. | [Named Deck aggregate](NAMED_BUYER_DECK_AGGREGATE.md) |

## Analytics

| Contract | Purpose | Narrative owner |
| --- | --- | --- |
| `hapa.analytics-api.v1` | Governed metadata, query, explanation, configuration, report, and cancellation surface. | [Analytics API](ANALYTICS_API.md) |
| `hapa.analytics-semantics.v1` | Metrics, dimensions, grains, joins, time, currency, truth, and ownership vocabulary. | [Analytics semantics](ANALYTICS_SEMANTICS.md) |
| `hapa.governed-metric.v1` | Versioned metric definition, owner, grain, formula, dimensions, verification, and lifecycle. | [Metric registry](GOVERNED_METRIC_REGISTRY.md) |

## Operator and commercial governance

The manifests also declare Operator Shell, authority/capital, signal registry, staged autonomy, market intelligence, Shell forecast, Action Contract SDK, inventory purchasing, proposal pack, agent council, allocation, outcome/autonomy, and daily brief contracts. Their owning description is the [agent-native operating model](AGENT_NATIVE_OPERATING_MODEL.md).

## UI connectivity

| Contract | Purpose | Narrative owner |
| --- | --- | --- |
| `hapa.catalog-ui-session-recovery.v1` | Coalesce first-party loopback session recovery, bound replay, preserve protected view truth, and respect explicit sign-out. | [UI session recovery protocol](HAPA_UI_SESSION_RECOVERY_PROTOCOL.md) |

## Rules

- Contract declaration is discoverability, not authority.
- Schema validation is necessary but does not prove source freshness, rights, availability, or production readiness.
- Provider and action contracts must retain actor, provenance, idempotency, preconditions, receipts, reconciliation, and rollback where applicable.
- Breaking changes require a new contract version and migration/compatibility evidence.
- Run `npm run docs:surfaces` after changing either manifest or `docs/contracts/`.
