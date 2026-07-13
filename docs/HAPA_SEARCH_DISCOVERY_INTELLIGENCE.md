# Hapa Search and Discovery Intelligence

HCAT-638 turns onsite search evidence into a governed, read-only explanation of buyer demand. It covers submitted and unique queries, zero results, reformulation, suggestions, suggestion/result click-through, conversion, filters, session paths, unmet demand, taxonomy gaps, and affected products.

## Truth and authority boundary

- Query text is normalized deterministically; private query text is rejected before analytics.
- Every event retains session, type, truth class, and freshness. Duplicate or unknown events fail closed.
- Dark zones and low-conversion phrases remain visible even when affected products are unavailable.
- Repair proposals require an actor and reason, remain local drafts, and have no catalog, taxonomy, merchandising, or external write authority.
- The built-in demonstration is labeled `fixture_reference`; it is never presented as observed production traffic.

## Discovery Radar

The view orders context and coverage, KPIs, demand skyline, query path, unmet-demand matrix, resident dossier, governance seal, and five equivalent representations. The selected query stays synchronized across clusters, path evidence, taxonomy gaps, product evidence, and proposal staging.

Run `node --test test/analytics-search-discovery.test.mjs`, `npm run pages:build`, and `npm run analytics:discovery-radar-smoke` for domain, static, interaction, accessibility, and zero-write proof.
