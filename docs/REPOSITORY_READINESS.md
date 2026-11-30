# Repository and Remote Readiness

## Current posture

- Repository: valid Git worktree on `feat/tarot-song-storefront-products`.
- Remote: `origin` is `https://github.com/calderwong/hapa-catalog-node.git`.
- Remote visibility: public at the time of the 2026-07-12 audit.
- At the November 30, 2026 review, the native checkout was at `716ce7e`. Public `main` remained at `7850f7f`. The legacy defensive update was published separately at `54087e3` on `source/catalog-hardening-20261130`.
- The native repository and documentation checks passed. A native source package still needs staged-file and fixture provenance review, including the generated Pages projection. The check itself performs no commit or push.
- Release meaning: “ready to push” means source, documentation, hygiene, tests, and staged-file policy pass review. A maintainer still chooses the final staged set and explicitly authorizes the commit/push.

## Inclusion policy

Track:

- application source, tests, source-safe fixtures, package metadata, CI, and operating templates;
- canonical narrative documentation, protocol schemas/examples, generated surface references, and compact redacted acceptance records;
- curated static demo assets whose licenses and provenance are known.

Do not track:

- tokens, credentials, `.env` files, SQLite databases, logs, caches, imports, mutable runtime state, or private source payloads;
- `data/generated/` catalog projections, which are reproducible through `npm run cards:generate`;
- raw screenshot/browser/runtime evidence under `docs/audits/assets/`; retain it locally or publish it through a governed release-artifact channel;
- temporary paths, machine usernames, or absolute workstation roots.

## Public documentation boundary

`docs/` is both a loopback static tree and the GitHub Pages publication root. Every committed file beneath it must therefore be public-review safe. Generated JSON must redact database/data directories, temp paths, tokens, private payloads, and raw source paths before write. The repository gate rejects machine-specific path leaks in the publication tree and source-safe manifests.

## Automated gates

```bash
npm run docs:surfaces       # regenerate API/CLI/UI/contract census
npm run docs:check          # generated drift, core links, concepts, Git identity
npm run repo:check          # duplicates, runtime files, local paths, sizes, metadata
npm run security:audit      # dependency advisories at high severity or above
npm test                    # core and HTTP behavior
npm run web:e2e             # rendered web workflows
npm run desktop:smoke       # Electron wrapper and loopback service
npm run pages:build
npm run pages:smoke         # read-only public projection
```

GitHub Actions runs the deterministic documentation/repository gates and Node test suite on pull requests and `main`. Branch protection remains a repository-owner setting: require the workflow and reviewed changes before enabling it.

## Pre-push review

1. Run `git status --short` and classify every path as source, fixture, generated output, runtime state, or curated evidence.
2. Run all automated gates above that apply to the change.
3. Inspect `git diff --check`, then review the staged diff and staged file sizes. Do not use blanket add on a mixed working tree.
4. Confirm no credential, private path, runtime DB, generated corpus, or raw evidence is staged.
5. Confirm manifests, `capabilities()`, `/v1/docs`, API/CLI references, UI Guide, Wiki, Second Brain, and Overwatch describe the same implemented surface.
6. Commit on a focused preparation branch when practical. Push only with explicit maintainer authorization.

## Known remote-owner actions

- Review the MIT license selection and repository metadata.
- Enable required-status branch protection after the first green CI run.
- Decide whether ignored companion Wiki pages become tracked curated content or remain locally rebuilt projections.
- Choose a governed artifact destination if raw screenshots are needed for external release evidence.

These owner actions do not change local implementation truth and are not silently performed by the node or its documentation tools.
