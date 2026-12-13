# Catalog source reconciliation

This records the first isolated reconciliation checkpoint, not a claim that the original Nexus checkouts, GitHub main, installed app, or Pages are in sync.

- Public source already contains the Storefront buyer-safe projection, Tarot and song listing/proposal behavior, and Stargate return/subscriber code found in the Nexus Storefront checkout. The compared Storefront, subscriber, store, web and CLI source paths have no content delta at those checkpoints. Keeping the public tree avoids replaying duplicate changes merely to make commit IDs match.
- Public source maintains canonical static file confinement, credential-bound identity, and first-party loopback sessions. The historical hardening branch should not replace newer runtime config or introduce older defaults. Retain historical evidence locally without relying on it to certify the live service.
- The Scene/World adapter retains the unresolved reference as evidence without producing an edge to a nonexistent node. A synthetic fixture verifies that this does not change valid links. Owner-census constants and live machine paths were not needed for this fix and were not imported.
- Keep public source portable: use explicit configuration for optional productivity evidence and owner-specific baselines. Historical operations files, fixtures that embed private payloads, generated demo data and any deployment manifests need independent disposition. No historical demo or private owner corpus is part of this branch.
- Verification: isolated fixture tests exercised Stargate source-only custody, subscriber rebuilding, public health and first-party bootstrap. They did not deploy or test the running app with owner data.

The source census also accepts an explicitly provided, operator-supplied baseline with `node scripts/hapa-card-source-census.mjs --baseline /path/to/private-baseline.json`. The JSON uses `schema: "hapa.card-census-baseline.v1"`, a versioned `id`, and optionally `counts` and `fingerprints` for known census keys. Unspecified values use the stable published baseline; the existing public default is unchanged. The command returns local evidence and does not publish or import it. Keep baseline values outside Git. This is a census adapter, not verification of a new owner's data or a new Scene/World edition.

## December follow-up: retain native evidence without replaying equivalent changes

- Native discovery metadata from `9fe5cdd` is already present in the integration manifest. The native custody guidance from `ccc5146` is superseded by the current readiness guide; do not restore machine-specific custody notes to public documentation.
- The deterministic outcome timestamps and provider certification fixture from `70defc5` are byte-identical here, as are its lockfile and six feature, handoff, and runbook documents. Keep the integration README and generated surface census rather than replaying the older versions. The earlier verification-limit clarification from `e4615da` is represented by the current prototype label and repository readiness/parity documentation, not a new execution claim.
- The explicit census baseline was exercised over synthetic empty JSON sources and an isolated SQLite projection. The override reached its named comparison, other mismatches still failed the report, and source-mutation and external-write indicators stayed false. Resolver tests passed. The default run on present Nexus inputs still reports drift; the new option does not bless a different snapshot automatically.
- Remaining review: classify source-independent release packaging, generated surface evidence and optional Scene/World portability. Keep untracked Graphify output outside sync until classified. These checks do not change a running service or establish parity for either native checkout.

Scene/World can now receive an operator-supplied `sourceBaseline` in the adapter options with schema `hapa.scene-world-source-baseline.v1`, a labeled `id`, the source SHA-256, and all contract count keys. It rejects fingerprint or count drift, partial baselines, and attempts to supply a baseline while disabling enforcement. Published defaults and the no-products browse policy are unchanged. Keep baseline values and source data outside Git. The synthetic fixture tests do not qualify a new live owner edition.

### Native-only packaging disposition

The current storefront checkout has 100 additional audit documents, seven
documentation assets, and an owner demo-data file outside the source package,
plus its operating board, launch configuration, and owner census baseline.
Retain these in the original native evidence lane; do not import them wholesale
to the GitHub source package. The one differing connector fixture changes only
example listing identifiers, title and image URL; the portable synthetic
fixture remains the public default. This is an evidence/source split, not a
second checkout or a reason to withhold the application from GitHub.
