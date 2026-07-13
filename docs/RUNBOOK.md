# .hapaCatalog Runbook

Set `$HAPA_CATALOG_ROOT` to this checkout and `$HAPA_CATALOG_STATE_ROOT` to external mutable state. Keep databases, tokens, logs, imports, caches, generated projections, and raw verification artifacts outside Git.

## Install

```bash
npm install
```

## Verify

```bash
npm test
npm run docs:surfaces
npm run docs:check
npm run repo:check
npm run web:e2e
npm run desktop:smoke
npm run performance:smoke
NODE_NO_WARNINGS=1 node bin/hapa-catalog.mjs self-test
```

The verification layers are distinct: Node unit/API integration, Playwright-driven rendered Chrome workflows, actual Electron main-process/`BrowserWindow` launch, performance smoke, and the CLI self-test. Browser and Electron failures print a redacted temporary artifact path for diagnosis.

## Start Web/API

```bash
HAPA_CATALOG_TOKEN=test-token npm start
```

Open:

```text
http://127.0.0.1:8770
```

The first-party UI signs in automatically as the primary credential-bound identity through an HttpOnly same-origin loopback session. Protected features share one recovery protocol: an expired or lost session reconnects once and resumes the rejected request; concurrent failures share the handshake. Connection loss never becomes false zero/empty data, and ambiguous failures are not replayed. Use Sign Out to suppress automatic recovery across reload and Reconnect to resume explicitly. `test-token` remains available to CLI/API callers but is never entered into or displayed by the UI. See [Hapa UI Session Recovery Protocol](HAPA_UI_SESSION_RECOVERY_PROTOCOL.md).

## Persistent macOS Service

The owned LaunchAgent template is `ops/ai.hapa.catalog.plist`. Render it with local source, state, and Node paths; the generated plist lives outside the repository.

```bash
npm run launch-agent:install
plutil -lint "$HOME/Library/LaunchAgents/ai.hapa.catalog.plist"
launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/ai.hapa.catalog.plist"
launchctl kickstart -k "gui/$(id -u)/ai.hapa.catalog"
```

Inspect or stop it with:

```bash
launchctl print "gui/$(id -u)/ai.hapa.catalog"
launchctl bootout "gui/$(id -u)/ai.hapa.catalog"
```

## Start Desktop

```bash
npm run desktop
```

The desktop wrapper starts the loopback server and loads the same web operator UI.

Browser and Electron session recovery are intentionally identical. `npm run multiverse:web-smoke`, `npm run web:e2e`, and `npm run desktop:smoke` cover pending-auth rendering, dropped-session singleflight recovery, protected mutation recovery, explicit sign-out persistence, and the Electron path.

## Sample Import

```bash
node bin/hapa-catalog.mjs import --file data/fixtures/sample_catalog.csv --dry-run
node bin/hapa-catalog.mjs import --file data/fixtures/sample_catalog.csv
```

## Demo Catalog Import

```bash
node bin/hapa-catalog.mjs fixtures demo-catalog --limit 100
node bin/hapa-catalog.mjs fixtures import-demo-catalog --limit 100
```

The same fixture is available in the web and desktop top bar through `Import 100 SKUs`, and over API through `/v1/fixtures/demo-catalog-100` plus `/v1/fixtures/demo-catalog-100/import`.

## Forecast

```bash
node bin/hapa-catalog.mjs forecast run --sku ALPHA-RING-9 --location main-bin
node bin/hapa-catalog.mjs forecast dashboard --increment weeks --granularity category --sort-by supply_time_units
node bin/hapa-catalog.mjs forecast assumptions
node bin/hapa-catalog.mjs forecast purchase-orders --sku ALPHA-RING-9
node bin/hapa-catalog.mjs forecast override --sku ALPHA-RING-9 --bucket-start 2026-07-19 --field projected_units --value 42 --reason-code pilot_adjustment --rationale "Design partner expects promo lift"
node bin/hapa-catalog.mjs forecast experiment --sku ALPHA-RING-9 --methods baseline seasonal promotion --assumption-set-id assumption-seasonal-promo
node bin/hapa-catalog.mjs forecast subscriber-payload --increment weeks --granularity sku
```

The Forecast view in web and desktop exposes the same data as `forecast dashboard`: category, brand, state, and SKU filters; increment/granularity controls; trailing actuals; projected forecast buckets; YoY comparison rows; inventory, demand, revenue, and COGS graph bars; inline override capture with rationale; time-unit supply; supply on order; and experiment/comparison panels.

Forecast runs record lineage in `explanation.lineage`: timestamp created, source data references, app/process/agent, assumption set, methodology, granularity, and scope. Overrides preserve the original value, effective value, reason, actor, and revert status, and are included in subscriber payloads for downstream in-stock and planning processes.

## Workbench And Quality

```bash
node bin/hapa-catalog.mjs connectors validate
node bin/hapa-catalog.mjs performance report --measured-skus 1000 --measured-events 5000
node bin/hapa-catalog.mjs mdm detect --threshold 0.5
node bin/hapa-catalog.mjs forecast quality
```

## Board Review

Canonical board:

```text
$HAPA_OVERWATCH_KANBAN_ROOT/data/hapa-app-hapa-catalog-node/events.ndjson
```

The board endpoint and web Board tab reconstruct cards from the append-only event log. Each drain is a bounded immutable tranche: later cards do not retroactively reopen an earlier release receipt.

## Historical Parity Drain

```bash
node bin/hapa-catalog.mjs next-cycle run --phase parity-docs-ui --actor cli
node bin/hapa-catalog.mjs next-cycle artifacts --phase "Phase 49"
node bin/hapa-catalog.mjs next-cycle tests --status passed
```

This command documents the historical HCAT-260..284 scaffold and is frozen unless `HAPA_CATALOG_ENABLE_LEGACY_DRAIN=1` is explicitly set for controlled migration tests. Current work is coordinated directly through the append-only board and verified with the source-backed documentation/repository gates.

## GitHub Pages Demo

Build the public static demo from the local node state:

```bash
npm run pages:build
npm run pages:smoke
```

Publish with GitHub Pages configured to serve the `main` branch from `/docs`. The hosted demo is intentionally read-only. Use the loopback app for token-gated API writes, imports, market retrieval, forecast creation, and board drain operations.
