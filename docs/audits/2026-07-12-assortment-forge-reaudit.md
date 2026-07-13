# HCAT-652 Assortment Forge Reaudit

Date: 2026-07-12  
Surface: `web/assortment-forge.html` / `docs/assortment-forge.html`

## Outcome

The Assortment Forge passes the Hapa analytics presentation contract as a dense, legible decision instrument rather than a decorative dashboard. It preserves the ordered operating story from market context through governed recommendation, while making price, source, rights, lifecycle, availability, and evidence readable at a glance.

## Selection integrity repair

The first rendered audit found cross-panel drift: selecting Avatar updated the resident dossier but left NeonBlade source cards, current-state metadata, chart semantics, and scenario result cells behind. The completed repair binds all of those regions to one SKU/scenario state. Browser regression assertions now prove both SKU paths and all three scenario paths.

## Visual and interaction findings

- Desktop hierarchy is clear: risk strip, SKU rail, analytical workbench, resident dossier, governance seal, and representation twins scan in that order.
- The reversible ghost SKU is the signature visual and explicitly distinguishes PASS from STOP; blocked scenarios remain visible and cannot be staged.
- Cyan denotes active analytic structure, green denotes passed governance, magenta denotes blocked or risky truth, and amber remains reserved for observed market signals.
- Mobile collapses into a coherent reading order without hiding the text-deep evidence record.
- Controls remain keyboard reachable; SKU cards support arrow traversal; the operational-state dialog returns focus to its trigger.
- Five faces share the same seal and exact measures. Eight explicit operating states cover loading, empty, partial, stale, offline, error, mixed-truth, and privacy-suppressed conditions.

## Accessibility and resilience proof

Automated browser proof covers semantic landmarks and labels, 390 px width, tablet width, true 200% zoom, forced colors, reduced motion, no horizontal document overflow, static-build parity, zero console errors, and zero operational/external writes.

Evidence:

- `docs/audits/assets/2026-07-12/assortment-forge/assortment-forge-desktop.png`
- `docs/audits/assets/2026-07-12/assortment-forge/assortment-forge-mobile.png`
- `docs/audits/assets/2026-07-12/assortment-forge/assortment-forge-high-contrast.png`

## Residual boundary

This surface stages governed recommendations only. It intentionally does not mutate price books, purchase orders, rights grants, source allocations, catalog records, or inventory.
