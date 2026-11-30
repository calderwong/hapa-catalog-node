# Release Handoff Notes

The current agent-native lovable release packet is [`AGENT_NATIVE_V1_RELEASE_PACKET.md`](AGENT_NATIVE_V1_RELEASE_PACKET.md), with machine-readable acceptance evidence in [`release-acceptance.json`](release-acceptance.json).

The source-backed Hapa Card commerce release is documented in [`HAPA_CARD_COMMERCE_RELEASE.md`](HAPA_CARD_COMMERCE_RELEASE.md), with machine-readable acceptance evidence in [`hapa-card-commerce-release.json`](hapa-card-commerce-release.json).

## Current State

- Board Drain v1 closed HCAT-001..697 with an immutable scoped receipt. HCAT-698..707 is the later documentation/repository-readiness tranche and does not rewrite that release history.
- The 100-SKU demo fixture is available through API, CLI, web, and desktop.
- Web and desktop share item filters, grouped Ops actions, board inspection, Cards placement, and market lookup.
- Card Shop shares 2,021 products, 4,042 offers, 7,915 typed media units, four-role ownership views, generation/import receipts, and exact search/detail behavior across API, CLI, web, and Electron. Pages carries a labeled static snapshot.
- Card Multiverse v2 exposes cross-source query, composition, capability/provider governance, and merchandising surfaces; Storefront adds named Decks, Avatar Equip, Owned, lineage/history, source reveals, and merchandising outcomes.
- Governed analytics spans Control Tower, Query Studio, Metric Library, Watches, Reports, Data Health, role workspaces, semantic plans, cell evidence, privacy, and recovery.
- Guide is available in-app and as source/static documentation. The generated references currently enumerate the exact API, CLI, UI, contract, and script surfaces.

## Verification Commands

```bash
npm test
npm run docs:surfaces
npm run docs:check
npm run repo:check
npm run web:e2e
npm run desktop:smoke
npm run performance:smoke
node bin/hapa-catalog.mjs self-test
npm run pages:build
npm run pages:smoke
```

## Hosted Demo

- GitHub Pages source: `docs/`
- Demo entrypoint: `docs/index.html`
- Snapshot generator: `scripts/build-pages-demo.mjs`
- Smoke check: `scripts/pages-smoke.mjs`

The hosted site is static and read-only. `npm run repo:check` must pass before publication; it rejects workstation paths and runtime artifacts in the public documentation tree. The build must not include bearer tokens, SQLite files, raw browser artifacts, private source payloads, or runtime logs.

## Demo Data

```bash
node bin/hapa-catalog.mjs fixtures demo-catalog --limit 100
node bin/hapa-catalog.mjs fixtures import-demo-catalog --limit 100
node bin/hapa-catalog.mjs next-cycle run --phase parity-docs-ui
```

## Known Limits

- API/CLI bearer credentials and the UI's short-lived same-origin loopback session are local-first auth, not production SSO.
- Marketplace fetches remain provider-policy-safe and may store blocked retrieval evidence instead of scraped data.
- The demo fixture is deterministic local dummy data, not a supplier-certified taxonomy.

## Next Drain Criteria

Only set the next drain goal after a board refill is appended append-only, acceptance criteria are explicit, and the applicable verification commands pass.

## Git handoff

No documentation gate stages, commits, changes a remote, or pushes. Follow the reviewed inclusion policy and pre-push checklist in [repository readiness](REPOSITORY_READINESS.md); generated catalog data and raw screenshot/runtime evidence remain ignored.
