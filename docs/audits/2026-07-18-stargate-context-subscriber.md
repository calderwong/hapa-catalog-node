# Stargate Context subscriber audit

Verified: 2026-07-18  
Task: `HCAT-711` companion to Build Week `CAT-GATE-001`

`.hapaCatalog` now consumes acknowledged Avatar Builder Stargate Context Cards through its existing Overwind subscriber. It stores one exact read projection keyed by the global Card ID and never creates a new Card head. Safe projection requires the Avatar Builder origin, the v1 Stargate Context schema, and the fresh-Pass connection policy. Secret-bearing fields, full private addresses, and local paths are quarantined.

The API and CLI expose exact revision/event/digest/watermark/freshness status. Commerce remains independent: a projected Stargate Card is source-only, has zero inferred offers, and is not sellable without a later governed action. The focused subscriber tests prove exact projection, revision mismatch, quarantine, no second head, and unchanged commerce counts.
