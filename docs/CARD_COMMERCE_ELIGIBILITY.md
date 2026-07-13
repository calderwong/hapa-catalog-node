# Card Commerce Eligibility

`hapa.card-commerce-eligibility.v1` separates discovery and compatibility truth from commerce permission. A newly discovered Card defaults to `source_only`; it may also be discoverable, Equip-only, bundle-included, offer-eligible, unavailable, or owned. These are explicit independent booleans rather than a single lifecycle ladder.

Offer eligibility is necessary but never sufficient. An offer preview requires a stable policy ID and positive version, rights-owner evidence, independently replaceable Brand/Manufacturer/Distributor/Seller party evidence, explicit fulfillment mode and delivery semantics, and an offer truth label (`fixture_reference`, `live_integration`, or `production_evidence`). Missing evidence produces typed reasons and no offer.

Browse and build projections always remain useful. A Card without an offer still exposes its source-backed title/form, current states, Equip slots, and bundle references. The evaluator creates preview data only, grants no authority, and performs zero external writes.
