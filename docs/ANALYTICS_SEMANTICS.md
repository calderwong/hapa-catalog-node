# Analytics time, currency, and aggregation semantics

Contract: `hapa.analytics-semantics.v1`  
Owner: HCAT-611  
Authority effect: none  
External writes: zero

This contract makes analytic results comparable before they reach a dashboard, agent, API, CLI, or export. It is a pure deterministic layer: callers supply records plus truth, freshness, and lineage; the module returns an immutable result carrying those fields forward.

## Calendar and timezone rules

- `gregorian` supports local day, week, month, quarter, and year buckets.
- `fiscal` supports the same grains with an explicit `fiscal_year_start_month`. Fiscal year labels use the calendar year in which the fiscal year starts: February 2026 through January 2027 is `FY2026`.
- Week start is explicit (`0` Sunday through `6` Saturday) and defaults to Monday.
- Bucket boundaries are local civil midnights resolved through an IANA timezone, then emitted as UTC instants. Durations are derived from those instants. A Los Angeles spring-forward day is therefore 23 hours and a fall-back day is 25 hours; neither is forced to 24 hours.
- Bucket keys include calendar and grain so fiscal and Gregorian values cannot silently collide.

## Inventory as-of rules

Inventory is semi-additive. The as-of evaluator sorts events by `occurred_at`, then stable `event_id`, includes only events at or before the requested instant, and applies `delta` or authoritative `set` operations. Future events do not leak into an earlier snapshot. Summing inventory across time is forbidden; use a point-in-time `last`/as-of value and sum only across compatible item/location dimensions.

## Currency normalization

Every conversion must name:

- ISO 4217 `base` and `quote` currencies;
- a positive numeric `rate`;
- the rate `as_of` instant; and
- the convention `one_base_equals_rate_quote`.

Money remains integer minor units. Results use nearest-minor-unit, half-away-from-zero rounding. No implicit latest rate, inverted convention, cross-rate, or UI-only conversion is allowed. The supplied lineage must identify the rate source.

## Ratios and non-additive measures

Weighted ratios are always `sum(numerator) / sum(denominator)`, never an average of row percentages. Rows with a null numerator or denominator are excluded and counted. A zero total denominator uses an explicit policy:

- `null`: result is unknown/not meaningful;
- `zero`: result is exactly zero by metric definition;
- `error`: evaluation fails closed.

Non-additive measures cannot use `sum`. Semi-additive measures declare forbidden dimensions, such as time for inventory balances, and reject a sum across those dimensions. Null measure values remain excluded and visible in result counts.

## Conversion windows and commerce scope

Conversion windows declare amount/unit and use inclusive start/end boundaries. A conversion must share both `session_id` and `item_id` with its exposure and occur on or after that exposure within the window.

- `event` scope: every qualifying exposure event is a denominator opportunity. Repeated views remain separate trials.
- `item` scope: each distinct `session_id + item_id` is one denominator opportunity, anchored at its first exposure.

This separation prevents event volume from masquerading as unique item/session reach. Both scopes apply the same explicit zero-denominator policy.

## Truth, freshness, lineage, and safety

Every result includes:

- a recognized truth class and completeness state;
- freshness status, analytic `as_of`, and source update instant;
- at least one immutable `source_ref + transform_ref` lineage record;
- `authority_effect: none`; and
- `external_writes: 0`.

The module contains no network, filesystem, database, provider, action, or mutation path. It does not grant commercial authority and cannot execute a recommendation.

## Files

- `src/domains/analytics/semantics.mjs`
- `docs/contracts/hapa.analytics-semantics.v1.schema.json`
- `data/fixtures/hapa_analytics_semantics.json`
- `test/analytics-semantics.test.mjs`
