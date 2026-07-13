# Mobile Buyer / Builder Utility

The Storefront mobile contract is `hapa.storefront.mobile-buyer-builder-utility.v1`.

Its order is fixed: compact context header, readable one-Card or compact two-Card results, full-screen filters, selected detail, and a thumb-reachable Save / Compare / Deck / Equip / Cart dock. The selected Card remains resident while the buyer moves between its dossier, full media, lineage, comparison, Deck, Equip, Owned Vault, and exact-offer cart review.

Browse memory is buyer-local. It restores filters, search, density, scroll position, and selected Card without replaying route motion. Sheet entry lasts 400 ms and dock acknowledgement 220 ms; reduced-motion mode uses direct state changes. No browse, Deck, or Equip interaction mutates source Cards or creates commerce truth.

The filter sheet renders Visual, Narrative, Table, JSON, and Explain representations of the same contract and explicitly names loading, empty, partial, stale, offline, error, mixed-truth, privacy, reduced-data, and reduced-motion behavior.
