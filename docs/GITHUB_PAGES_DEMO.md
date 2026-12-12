# GitHub Pages Demo

The hosted demo was a one-time, read-only snapshot. The [project page](https://calderwong.github.io/hapa-catalog-node/) points to [Catalog source and setup](https://github.com/calderwong/hapa-catalog-node). On public `main`, `docs/index.html` is the project page and `docs/demo.html` is the archived template. Older owner checkouts may still use `docs/index.html` as a local template. Preserve the public landing page when preparing new source updates.

## What the demo showed

- 100+ SKU item master browsing with category, brand, status, and text filters.
- A labeled board-release snapshot. Counts belong to the build that produced `demo-data.json`; current board state remains the append-only event log and can include later tranches.
- Hapa Avatar and Protocol card placement examples.
- Forecast dashboard snapshot with filters, hybrid actuals/forecast table, YoY rows, supply metrics, graph series, overrides, assumptions, and experimentation comparisons.
- Forecast run, fixture diversity, inventory, and operations telemetry.
- Documentation manifest with API, CLI, web, desktop, and board traceability.

## What Requires The Local Node

GitHub Pages cannot run the loopback API, SQLite store, bearer-token writes, Electron wrapper, or live market retrieval. Use the local node for:

```bash
npm install
npm start
```

Then open:

```text
http://127.0.0.1:8770
```

## Historical local build and verification

These commands require the owner’s data and an isolated checkout. Keep the generated snapshot and captured assets local.

```bash
npm run pages:build
npm run pages:smoke
npm test
npm run web:e2e
```

The build writes `docs/demo-data.json` and refreshes the board screenshot asset when the local screenshot exists.
