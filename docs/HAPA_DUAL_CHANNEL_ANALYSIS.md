# Hapa Dual-Channel Analysis contract

`hapa.analytics-dual-channel-interaction.v1` makes every analytic mark equally operable as a visual, table row, dynamic narrative, stable cell, source, and truth statement.

Focus, keyboard traversal, cross-highlighting, brushing, clear, focus mode, focus return, table mode, and high contrast share one selected cell. No value exists only in a tooltip. Visual reduction uses deterministic min/max buckets with explicit input and rendered counts; table output uses a bounded window with total count and selected-row position. Extrema, selection, units, truth, sources, and stable IDs survive reduction.

Default budgets are 500 visual marks and 100 mounted table rows. Invalid budgets, duplicate cells, non-finite values, unknown selection, unsupported mode, and cancellation fail closed with typed zero-write errors.
