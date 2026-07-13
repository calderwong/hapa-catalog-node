# Selected-offer party truth

HCAT-572 introduces a buyer-safe projection for the selected offer's commercial custody chain. Brand, Manufacturer, Distributor, and Seller remain four independent offer roles. Rights owner is a separate product-right fact. Eligibility is an evaluated offer fact. Source authorship is provenance and never becomes a commercial role or ownership claim by inference.

Every role and fact carries timestamped evidence. `known`, `unknown`, and `divergent` are first-class states: an unknown role has no implied entity, while a divergent role preserves all candidates without silently choosing one. Replacing one role returns a new validated truth object and changes no sibling role, rights, eligibility, or authorship fact.

The same contract projects into compare, cart, checkout, receipt, entitlement, static showcase, and exported Deck quote surfaces. Receipt, entitlement, and Deck quote projections are immutable snapshots with deterministic truth checksums. The static helper emits accessible semantic HTML with roles, states, and evidence timestamps; it does not install itself into the storefront. Deck quote exports embed one selected-offer snapshot per selection.

Provider records are defensively cloned. All projections report `source_mutated: false` and `external_writes: 0`.
