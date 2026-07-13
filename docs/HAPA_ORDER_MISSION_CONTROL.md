# Order Mission Control

`hapa.analytics.order-mission-control.v1` projects the existing immutable Storefront order, receipt, payment, reservation, fulfillment, and entitlement spine into exact order-line timelines. Evidence-only lifecycle facts add shipment, return, refund, entitlement-delivery, and exception observations without gaining payment, refund, fulfillment, or entitlement execution authority.

Every fact binds an order, stable line key, reference ID, state, quantity or amount where relevant, requested/promised/actual time, and explicit truth class. Quantity cannot exceed the receipt line; refund evidence cannot exceed the immutable line total; orphan line facts fail closed. Derived digital shipment and entitlement-delivery facts retain their source authority. Buyer identity is removed before the analytic projection.

Order Mission Control presents deterministic-test/production context, lifecycle KPIs, checkout and payment failures, six-stage order swimlanes, an exception queue, exact line/receipt table, and resident evidence dossier. Visual, Narrative, Table, JSON, and Explain views share the same projection. Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states remain explicit.

No external charge or refund occurs. The lifecycle fact endpoint is append-only, idempotent, buyer-session scoped, and evidence-only. It cannot mutate source Cards, orders, receipts, payment snapshots, reservations, fulfillment snapshots, or entitlements.
