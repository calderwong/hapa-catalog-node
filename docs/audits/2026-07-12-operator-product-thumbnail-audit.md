# Operator Product Identity Thumbnail Audit

Date: 2026-07-12  
Scope: live web/Electron management shell, Card Shop, dense operational product rows, secondary operator consoles, and static projections  
Truth boundary: thumbnails aid recognition; stable identity, source, SKU/product ID, and evidence remain authoritative

## Shipped first wave

- Card Multiverse visual grid/list, complete table, and resident inspector.
- Card product detail and the compatible product-tile renderer.
- Item Master rows and item inspector.
- Universal Command product results, including the corrected `product_name` / `sku_name` preference.
- Market listing and price-snapshot rows using already-loaded listing media.
- Singular-SKU Inventory and Forecast rows.
- SKU-backed Quality rows, including paired duplicate-candidate markers.
- Product-specific Forecast, Pricing, Lifecycle, and Ledger rows in Ops.
- Specialized Hapa Card library rows, resident inspector identities, placement controls, and process-route Card names. Current unlinked Cards use typed deterministic glyphs rather than guessed source art.

The implementation uses an aligned compact identity grammar: a fixed-size marker or preview well, readable name, stable source/identity context, decorative image alternative text when source art exists, and a deterministic unavailable marker. Commerce-product rows retain SKU/product identity and lazy safe previews. Specialized Hapa Cards retain Card id/kind/source and a typed glyph until an exact media relationship exists. Neither path performs name-based joins. Agents, roles, board tasks, mappings, audit events, aggregate analytics rows, and other non-product identities remain unchanged.

## Data and recovery design

`GET /v1/card-products?include_thumbnail=true` adds an optional page-bounded `primary_media` descriptor selected by one batch query after filtering and pagination. Image records win deterministically. The descriptor allows media identity/type, readiness, a same-origin protected preview URL, observation time, and allowlisted orientation/dimensions/duration only. It excludes filesystem paths, originals, arbitrary attributes, and provenance payloads.

An unavailable descriptor renders a generated identity marker. A failed protected preview is not blindly retried. The shared session gateway proves the first-party session through `/auth/session`; only a typed authentication-stage rejection that successfully reconnects permits one replay of the same image. Network, 404, 403, and 5xx failures remain fallback state.

`GET /v1/hapa-cards` uses the separate additive `hapa.specialized-card-product-identity.v1` contract. The same `product_identity` is projected on created Cards and embedded Card identities returned by placement and decision surfaces. Its collision-safe governance identity is `governance-card/<card-id>` and remains distinct from commerce products. At this audit point all governance Cards report `commerce.link_state=unlinked`, `commerce.projection_state=not_projected`, `product_id=null`, `sku=null`, and `primary_media=null`.

This is intentional, not missing-data concealment. Hapa Cards are specialized products, but that classification does not automatically create a commerce product, SKU, offer, stock position, entitlement, or media pool. `source_node` and `card_ref` identify the source claim only. Source art requires an explicit exact product/media relationship and a safe publishable descriptor; fuzzy names and aliases are never enough. The UI therefore preserves a compact Card-kind glyph beside each visible Card name, including process-route names, until that relationship exists.

## Audited next candidates

These secondary consoles benefit from the same grammar after their read models expose an explicit product-to-preview relationship:

- Catalog Readiness Constellation product rail, relationship graph, price ladder, and dossier.
- Replenishment Forge proposals, timeline, need-by queue, and dossier.
- Merchandising Flight Deck source/candidate pairs.
- Order Mission Control receipt-safe line snapshots.
- Discovery Radar product paths and affected-product chips.
- Demand Command Center selected SKU and supply rows.
- Identity Arbitration, Revision Forge, and Shelf Flight Deck.
- Static Card Shop samples after sanitized publishable derivatives are deliberately copied into the Pages build.

No secondary surface may fetch one product at a time, expose local paths, use remote originals, infer artwork from a title, or place a singular thumbnail on a multi-product aggregate. Static Pages use deterministic sigils unless a publishable derivative is explicitly part of the generated snapshot.

## Acceptance

- Source art and generated fallback together cover every rendered product identity without layout collapse.
- Duplicate and near-duplicate names retain source plus stable SKU/product ID in visible and accessible identity.
- Images are lazy, decorative beside text, same-origin in the live app, and bounded to one descriptor per result.
- Grid/list/table/inspector selection and keyboard behavior remain unchanged.
- Browser and Electron share the same renderer and recovery protocol.
- Specialized Hapa Card list/create/placement/decision projections retain the same versioned product-identity envelope without exposing paths or inventing media.
- External writes remain zero.
