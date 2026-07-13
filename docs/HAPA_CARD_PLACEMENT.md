# Hapa Card Placement

`.hapaCatalog` treats playable Hapa Cards as specialized products and governance objects. Avatar Cards and Protocol Cards can be placed over roles, catalog/SKU domains, specific processes, specific SKUs, identities, or global governance.

Specialized product identity means the Card is a named, reusable Hapa object. It does not by itself create a commerce product, SKU, offer, stock position, entitlement, or media relationship.

## Registry

Cards live in `hapa_cards` with:

- `card_kind`: `avatar`, `protocol`, or another Hapa card kind.
- `owner_identity_id`: the person or identity that owns the card.
- `source_node` and `card_ref`: pointers back to Hapa Avatar, Hapa Dev Proto, or another card source.
- `skills`, `context`, and `tags`: the execution context that will be attached when the card is routed.

Seeded cards:

- `card-avatar-inventory-governor`
- `card-avatar-forecast-friend`
- `card-protocol-source-truth`

## Specialized Product Projection

`GET /v1/hapa-cards` and Card identities returned by create, placement, decision-context, and decision-run surfaces carry an additive `product_identity` envelope:

- `contract_id`: `hapa.specialized-card-product-identity.v1`.
- `identity_class`: `specialized_hapa_card_product`.
- `name`, `card_id`, `card_kind`, `source_node`, and `card_ref`: the Card's own identity and source pointers.
- `governance_identity.local_id`: the collision-safe `governance-card/<card-id>` identity. `distinct_from_commerce_product` remains `true`.
- `commerce`: the explicit commerce-link state. Current governance Cards report `link_state=unlinked`, `projection_state=not_projected`, and `product_id` / `sku` as `null`.
- `primary_media`: the safe identity-art descriptor. It is currently `null` because no explicit governance-Card-to-commerce-product relationship has been published.

`source_node` plus `card_ref` locate the source claim; they are not proof of a commerce or media join. A future source-art projection must use an explicit, exact relationship and a publishable safe descriptor. Similar titles, aliases, and fuzzy search results must never attach artwork. Until an exact relationship exists, live and static interfaces render a deterministic Card-kind glyph beside the visible Card name.

## Placements

Placements live in `hapa_card_placements`.

Supported target patterns:

- `target_type=role`: governance role placement such as `inventory_planner` or `demand_planner`.
- `target_type=catalog_domain`: catalog/SKU governance domains such as `in-stock`, `forecasting`, and `sku-governance`.
- `target_type=process`: repeating process keys such as `forecast.cycle`.
- `target_type=sku`: SKU-specific override or review context.
- `target_type=identity`: identity-specific advisory context.
- `target_type=governance` with `target_id=all-decisions`: global protocol context.

`decision_mode=context` attaches card context to execution. `decision_mode=review_required` routes the decision through that card before commit.

## Decision Context

`GET /v1/hapa-decision-context?process_key=forecast.cycle` resolves active placements by:

- direct process placement,
- inferred catalog domain,
- inferred governance role,
- matching SKU or identity,
- global protocol placement.

The response includes routed cards, required reviews, execution notes, and the full card context bundle.

## Repeating Processes

Repeating process definitions live in `hapa_repeating_processes`. `POST /v1/hapa-processes/run-due` runs enabled due processes through the decision router and records `hapa_decision_runs`.

Seeded processes:

- `inventory.instock.cycle`
- `forecast.cycle`
- `catalog.sku.review`

The Cards web tab exposes the same model with draggable Card rows and drop zones for governance roles, catalog/SKU domains, and repeating process slots. Library, placement, process-route, and inspector identities keep a compact source-art-or-glyph marker beside the Card name without implying commerce eligibility.
