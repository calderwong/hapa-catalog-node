# Named Buyer Deck aggregate

HCAT-585 defines a portable persistent aggregate for buyer-authored compositions. A Deck has a stable ID and name, Active/Sideboard/Library zones, ordered role-bearing entries, immutable revisions, append-only history, named human/agent provenance, archive state, and deterministic checksums.

The pure command boundary supports create, rename, clone, reorder, explicit version, archive, source-set/run seed import, and restore. Restore never rewrites history: it creates a new revision copied from the selected prior revision. Revision comparison is a side-effect-free operation over added, removed, moved, reordered, or role-changed Cards.

A buyer Deck is never a source-forged set, Tarot source deck, Avatar inventory, equipped loadout, or cart. Those remain distinct record kinds connected only by typed evidence relations. Seed import copies Card identity references into a new buyer-local revision and does not alter the source set or run.

Every transition reports that no purchase, source mutation, canon assertion, entitlement, or commercial-eligibility change occurred. Inputs are defensively cloned, command replay is idempotent and deterministic, and external writes remain zero.
