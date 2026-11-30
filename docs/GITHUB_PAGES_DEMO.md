# GitHub Pages Demo

The GitHub Pages demo was a one-time, read-only `.hapaCatalog` snapshot. The project page now links to the current source and local setup. The demo template is retained as `docs/demo.html` for local snapshot builds. The generated demo data is excluded from the source package.

## Project Page

- Project URL: <https://calderwong.github.io/hapa-catalog-node/>
- Repository: <https://github.com/calderwong/hapa-catalog-node>
- Source: `docs/`

## What The Demo Showed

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

## Build And Verify

```bash
npm run pages:build
npm run pages:smoke
npm test
npm run web:e2e
```

The build writes `docs/demo-data.json` and refreshes the board screenshot asset when the local screenshot exists.
