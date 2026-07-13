# Expanded-Catalog Performance Budgets

`hapa.storefront.expanded-catalog-performance.v1` keeps scale changes in interaction and rendering, never in truth.

Budgets: local projection 5,000 ms; first result 1,500 ms; filter 2,500 ms; detail 1,200 ms; relation expansion 2,000 ms; compare 1,200 ms; builder 1,500 ms; memory restore 8 ms. Rendered pages hold 24 desktop or 12 mobile results, hydration accepts at most 200 unique identities, media manifests page at 72, the Atlas renders at most 160 level-of-detail nodes, the DOM holds at most 3,500 nodes and 320 focusables, and only one intentional media decoder may run.

Static budgets are 600 KB application JavaScript, 260 KB Storefront CSS, and 16 MB for the complete read-only projection payload. Exact product/SKU lookup and all media, readiness, offer, and group joins use database indexes. Complete facets are computed before deterministic page slicing; expensive buyer media hydration occurs only after slicing. Lazy images, preload-none video, reduced-data posters, off-card playback cancellation, paged manifests, and bounded graph layout keep presentation finite while totals and final records remain explicit.

The scale harness uses the complete imported source population. It fails on timing or size overruns, duplicate identities, population gaps, a hidden final record, duplicate page membership, media cancellation leaks, graph truth truncation, excess DOM, or unbounded focusables.
