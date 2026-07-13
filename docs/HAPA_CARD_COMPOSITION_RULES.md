# Versioned Card Composition and Compatibility Rules

The pure composition engine evaluates versioned Deck roles, Avatar hardpoints, capacity, recipes, conflicts, substitutes, and unknown compatibility. Every placement returns `accepted`, `rejected`, `conflicting`, or `unknown`, plus rule ID/version/checksum, provider source versions, Card source version, reason codes, and evidence references.

Source Deck/set membership, buyer Deck composition, Avatar inventory, currently equipped state, cart bundle, and entitlement are six independent snapshots with their own checksums. Availability is reported beside compatibility but never decides it: owning a Card does not make it compatible, placing a Card in a cart does not grant ownership, and a source set is not a buyer Deck.

Validation is deterministic and read-only. It neither mutates caller inputs nor grants authority, ownership, commerce eligibility, or upstream Equip state. The same contract is available through core, API, CLI, and the shared web/Electron runtime.
