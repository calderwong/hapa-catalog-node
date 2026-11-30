# Truth-safe analytic result cells

Contract: `hapa.analytics-result-cell.v1`  
Owner: HCAT-610  
Authority effect: none  
External writes: zero

An analytic number is not trustworthy when its origin disappears during aggregation. This contract makes truth, freshness, quality, confidence, completeness, lineage, and privacy part of the result cell rather than UI decoration.

## Contribution contract

Every contribution supplies:

- one metric reference and one complete coordinate object;
- a value plus truth kind and truth class;
- observed and ingested timestamps, declared freshness, and maximum age;
- quality status, score, and issue codes;
- confidence eligibility, optional score, and reasons;
- completeness;
- one or more source/transform/fingerprint lineage records; and
- an explicit privacy allow/suppress decision and policy reference.

Supported truth kinds are `fixture`, `production`, `forecast`, `scenario`, and `missing`. Missing is a first-class state with a null value; it is never coerced to zero.

## No silent mixing

The aggregator rejects mixed truth kinds unless `allow_mixed_truth: true` is supplied. It independently rejects mixed fresh/stale inputs unless `allow_mixed_freshness: true` is supplied. This makes the caller acknowledge each boundary rather than accidentally summing fixture, production, forecast, scenario, missing, fresh, and stale records.

An explicitly mixed cell exposes:

- every contributing truth kind and truth class;
- every fresh/stale state;
- every contributing source reference;
- complete/partial/missing states;
- per-contributor observed and ingested times;
- per-contributor quality state and confidence eligibility;
- aggregate oldest/newest observed and ingested times;
- worst quality, unioned issue codes, and conservative confidence.

Missing contributions do not enter arithmetic. Their presence makes the cell partial and confidence-ineligible. Stale contributions remain numerically visible only after explicit mixed-freshness acknowledgement and make the aggregate stale.

## Confidence and quality

Aggregate quality is fail-safe: the worst status wins, the lowest supplied score is retained, and all issue codes remain visible. Aggregate confidence is eligible only when every contribution is confidence-eligible, complete, and non-missing. Its score is the minimum eligible score rather than an inflated average.

Fixture values may be useful for deterministic proof but can declare themselves ineligible for production confidence. Forecast and scenario values retain their model-output and assumption truth classes instead of being relabeled actuals.

## Privacy suppression

Privacy is fail-closed. If any contribution is suppressed, the complete cell returns:

- `value: null` and `completeness: suppressed`;
- no contributor details, truth classes, source references, timestamps, quality details, or lineage;
- only the applicable privacy policy references and suppressed-contributor count; and
- confidence ineligible with reason `privacy_suppressed`.

Suppression happens before mixed-truth checks or arithmetic, preventing a caller from using aggregation errors or metadata to infer protected data.

## Determinism, immutability, and safety

Coordinate comparison and cell IDs use canonical JSON hashing, so object-key order and input order do not alter replay. Inputs are cloned and never mutated. Result cells are deeply frozen.

The module imports only Node's local hashing primitive. It has no HTTP, filesystem, database, provider, credential, action, or mutation path. Every cell reports `authority_effect: none` and `external_writes: 0`.

## Files

- `src/domains/analytics/result-cells.mjs`
- `docs/contracts/hapa.analytics-result-cell.v1.schema.json`
- `data/fixtures/hapa_analytics_result_cell_cases.json`
- `test/analytics-result-cells.test.mjs`
