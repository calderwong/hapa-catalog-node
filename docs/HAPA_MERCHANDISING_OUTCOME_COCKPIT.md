# Merchandising Outcome Cockpit

The `hapa.storefront.merchandising-outcomes.v1` cockpit turns privacy-safe local Storefront observations into an explainable learning surface. It covers source-universe and shelf impressions/actions, recommendation and search reasons, relationship traversal, comparison decisions, Deck edits, Equip validation, recipe use, exact-cart handoff, owned payoff, and human local annotations.

Every outcome event carries a deterministic strategy ID and version, source family and population, truth class, object reference, and observed time. Buyer/session identity, contacts, names, payment fields, tokens, prompts, lyrics, source paths, and nested private structures are stripped before persistence. The cockpit exposes Visual, Narrative, Table, JSON, and Explain twins; loading, empty, partial, stale, offline, error, mixed-truth, and privacy states; and an exact resident evidence dossier.

The learning boundary is firm: local events may describe a path but do not prove causality, incrementality, or that a shelf caused a build, cart, order, or owned outcome. Retention defaults to 30 days as policy guidance, while deletion is an explicit local action affecting only merchandising outcome events. It never mutates source Cards, commerce, Decks, Equip proposals, orders, entitlements, or external systems.
