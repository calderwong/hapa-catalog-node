# Hapa Card Identity Resolution

Contract: `hapa.card-identity-resolution.v1`  
Implementation: `src/domains/hapa-card-identity-resolution.mjs`

Identity resolution preserves every provider source ID and existing product/SKU key. It creates catalog-local identity groups only from explicit `same_as` or `projection_of` decisions backed by evidence, confidence, actor, reason, and source versions. Curator overrides are explicit inputs with an identity actor; durable governance and compensating reversal remain owned by HCAT-680.

Normalized title similarity never changes identity. It emits recommendation-only edition candidates with `identity_effect: none`, and the decision validator rejects `same_as` or `projection_of` when all submitted evidence is title similarity. `variation_of`, `distinct_from`, and `no_merge` relationships keep separately forged editions—such as the verified Continental Heap variants—distinct but explorable. When both records carry different verified `independent_forge_id` values, even a curator-authored link fails closed. Conflicting merge/no-merge decisions and projection cycles also fail closed.

The accepted Avatar Builder evidence produces 176 exact Item/Tarot projection groups and leaves 19 Tarot-only identities independent. The five duplicate Place Card IDs remain unresolved conflicts rather than silent merges.

For commerce consumers, each identity exposes one deterministic commerce-owner product key. Cart lines, stock pools, offers, and entitlements deduplicate by that key plus their native logical reference; projection duplicates are suppressed with an evidence row rather than silently double-counted. This identity service does not create offers or change historical commerce records.
