# Demand Command Center

`hapa.analytics.demand-command-center.v1` replaces synthesized dashboard “actuals” with typed `forecast_actuals` observations. Every actual now carries `truth_class`, `source_ref`, and `observed_at`. Records without an explicit truth class remain `fixture_reference`; `observed_actual` fails closed without a source reference.

The Uncertainty Horizon combines observed actuals with baseline and P10/P50/P90 model output, drivers, governed override markers, inventory supply observations, purchase-order context, and forecast quality evidence. WAPE, bias, interval coverage, forecast value add, and confidence calculate only from `observed_actual` cells. Fixture demonstrations retain their own separate metric block and never contribute to observed performance.

Portfolio periods are recomputed as exact sums of stable SKU cells. The visible reconciliation counter must remain zero; any variance is a blocking exception. Grain/SKU switching, brush/zoom, driver/supply/override toggles, resident period evidence, and Visual/Narrative/Table/JSON/Explain twins operate over one projection. Loading, empty, partial, stale, offline, error, mixed-truth, and privacy states remain explicit.

This surface is analytic and read-only. It does not mutate actuals or forecast runs, apply overrides, execute purchase orders, or write externally.
