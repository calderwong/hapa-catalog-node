# HCAT-696 · Integrated shadow-cutover gate

The gate reconciles v1/v2 identity, offer, stock, entitlement, route, universal context, and analytics outputs before staged rollout. V2 remains additive; v1 product/SKU, commerce, cart, order, and entitlement identities remain unchanged and rollback-safe.

Failure drills pass for:

- corrupt or breaking source → quarantine and labeled last-known-good;
- revoked evidence → explicit revoked projection without identity/commerce mutation;
- private leak → rejection before projection, cache, DOM, accessibility tree, or export;
- replay lag → watermark, pending range, and acknowledgement visibility;
- index/cache loss → deterministic miss and rebuild from certified facts;
- concurrent edits → ETag conflict plus three-way diff without branch loss;
- offline restart → durable local state and last-known-good recovery;
- disabled provider → provider-scoped degradation without cross-provider removal;
- backup/restore → SQLite integrity and exact snapshot match;
- v1 rollback → v2-only rollback preserving legacy catalog and commerce state.

The existing cross-cutting security/accessibility/performance gate, Storefront pack, Analytics role-suite pack, v2 release acceptance, and full regression remain required inputs. Destructive migrations, source mutation, and unauthorized external writes remain zero.

Machine evidence: `docs/audits/2026-07-12-integrated-shadow-cutover-gate.json`.
