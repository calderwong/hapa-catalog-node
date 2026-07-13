# Hapa temporal visual language

Contract: `hapa.analytics-temporal-visual.v1` · Surface: Chronoscope · Authority effect: none · Writes: 0

The Chronoscope gives commerce, inventory, forecast, agent, and operations dashboards one deterministic temporal grammar. It compiles into a sealed `hapa.analytics-card.v1`; charts do not recalculate or refetch the semantic result.

## Primitive set

| Primitive | Operator question | Required truth behavior |
| --- | --- | --- |
| Sparkline | Is direction or pulse changing? | Unit and observed truth remain adjacent. |
| Line | How does a metric change through time? | Missing periods are gaps, never zero. |
| Area | How much volume accumulates or changes? | Baseline and unit are explicit. |
| Stepped inventory | When did a stock position change? | Integer units and as-of steps only. |
| Actual versus forecast | Where does observation end and model output begin? | A named boundary, patterned forecast, and separate truth classes are mandatory. |
| Confidence band | What range surrounds the forecast? | P10 ≤ P50 ≤ P90 on forecast/scenario cells only. |
| Target line | How does performance compare with plan? | Target unit must equal metric unit. |
| Annotated timeline | What sourced event may explain a change? | Annotation period must exist and carry a source reference and truth class. |
| Small multiples | How do comparable scopes differ over the same time? | Two or more declared facets use a shared or explicitly independent scale. |

## Invariants

- Supported grains are minute, hour, day, week, month, quarter, and year. Event grain fails closed.
- Every point carries stable cell ID, ISO period, observed time, ingested time, value/null, truth class, and optional facet/confidence values.
- Ingested time cannot precede observed time. The dual-time channel names late cells without changing the metric series.
- Axis ticks are bounded to 2–12, endpoints are preserved, label collision strategy is explicit, and the minimum label gap is 48px.
- Forecast/scenario cells cannot appear before the forecast boundary. Actual-versus-forecast and confidence views require observed cells before it and model cells on/after it.
- Missing cells contain null and force partial state; a result with gaps cannot claim ready.
- Metric, target, axis, table, narrative, card footer, and visual share one unit and grain.
- Visual, Narrative, Table, JSON, and Explain keep one query fingerprint and stable cell set. Calculation layer, authority effect, operational writes, and external writes remain none/zero.

Compiler: `src/domains/analytics/temporal-primitives.mjs`  
Tests: `test/analytics-temporal-primitives.test.mjs`  
Live proof: `web/temporal-chronoscope.html`  
Static proof: `docs/temporal-chronoscope.html`
