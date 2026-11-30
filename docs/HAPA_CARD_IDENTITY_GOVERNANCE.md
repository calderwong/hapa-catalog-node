# Hapa Card Identity Governance

Contract: `hapa.card-identity-governance.v1`  
Implementation: `src/domains/card-identity-governance.mjs`

The governance queue stores two-candidate identity cases with evidence, confidence, source versions, and downstream scope. Before a decision it calculates a read-only blast-radius preview across offers, stock/media pools, orders, entitlements, and relationship edges. Preview IDs and counts are retained with the decision so later evidence can explain what the curator saw.

Actions are link, unlink, same-as, projection, edition, and no-merge. A decision requires an `identity:` actor, reason, non-title evidence, confidence, and an exact source-version precondition. Stale inputs and title-only merge attempts fail closed.

Decisions are append-only. Reversal appends a compensating inverse decision and reopens the case; it never deletes history. This domain records governance intent only. Applying a resolution remains a separately controlled identity event, and provider sources, products, SKUs, stock, offers, orders, entitlements, and graph edges are not mutated.

## Identity Arbitration Chamber

`web/identity-arbitration.html` renders the case queue, side-by-side source/edition comparison, evidence and confidence rail, six decision choices, required reason, downstream impact preview, and append-only history with compensating reversal. Stale source versions freeze controls. Visual, Narrative, Table, JSON, and Explain views share one decision object; loading, empty, partial, stale, offline, error, mixed-truth, and privacy-suppressed states retain the case context. The static Pages build copies the same surface and labels it fixture proof.
