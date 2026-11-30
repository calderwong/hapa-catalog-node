# Contributing to .hapaCatalog

Start with [AGENTS.md](AGENTS.md), the [documentation index](docs/INDEX.md), and the [repository-readiness policy](docs/REPOSITORY_READINESS.md).

## Change contract

1. Keep the API, CLI, web, Electron, static-demo, tests, and documentation surfaces on the same feature spine.
2. Preserve Card identity/history ownership in Overwind; Catalog owns commerce, merchandising, composition, entitlement, and governed analytic projections.
3. Keep the service loopback-first. Never commit credentials, runtime databases, private source payloads, local paths, or generated projections.
4. Label fixture, scenario, proposal, local-test, live-integration, human-review, and production evidence explicitly.
5. Record scoped work on the append-only Hapa board; never rewrite its event history.

## Before review

```bash
npm install
npm run docs:surfaces
npm run docs:check
npm run repo:check
npm test
```

Run the focused browser, desktop, Pages, or release gate for the surface you changed. Do not stage generated catalog data or raw screenshot/runtime evidence. A maintainer must review the final staged diff before any push.

## Commit shape

Prefer a focused branch and small, descriptive commits. Include the owning HCAT card and verification evidence in the change description. Do not mix unrelated workspace changes into a release-preparation commit.
