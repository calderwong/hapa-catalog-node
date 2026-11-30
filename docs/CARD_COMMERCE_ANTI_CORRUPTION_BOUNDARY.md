# Card-to-commerce anti-corruption boundary

HCAT-682 establishes a pure, one-way translation boundary between Card truth and commerce. A native provider identity, catalog projection, commerce product, SKU, offer, stock pool, cart/order/receipt snapshot, and entitlement are separate typed records connected by explicit references. None shares an ID or becomes a mutable alias for another.

Commerce creation requires both `truth_axes.sellability.state = eligible` and a timestamped decision from a named, checksummed, versioned eligibility policy. Discovery, compatibility, and ownership remain independent observations: discoverable, compatible, or owned Cards are not sellable by implication. An ineligible or unknown sellability decision creates no mapping, product, SKU, offer, or stock record.

The boundary is an immutable state transition: `applyCommerceBoundaryCommand(previousState, command)` returns a new state. Provider inputs are cloned, never written. Every command requires an idempotency key; identical replay returns the original result without adding records, while key/content conflicts fail closed.

Cart, order, receipt, and entitlement captures embed detached copies of all mapped records and their eligibility attestation. Their payload checksums and canonical JSON bytes remain stable when a live source version, identity decision, edition, offer price/status, or later offer changes. Snapshot keys are semantically idempotent across command keys and fail closed if reused for different bytes. Entitlements are distinct records derived from an eligible mapping and carry the policy decision reference.

The local implementation performs `external_writes: 0`.
