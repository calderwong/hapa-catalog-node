# Catalog native source snapshot

This package preserves the Catalog application source from native
`ccc5146`. Generated Pages data, captured imagery, raw audits and local
board/operational files remain with the owner. Some historical documentation
links refer to those retained artifacts. The source package is not a Pages
deployment or storefront release.

Use the README for local source setup. To read the optional productivity
dashboard, configure `HAPA_PRODUCTIVITY_DASHBOARD_PATH` explicitly. The
server does not use a workstation-specific fallback. The source test runner uses a
single temporary collection with fictional
records and small byte fixtures for media transfers. No original media is
included. See [verification](README.md#verification).

The tracked data directory contains checked-in fixtures. The marketplace
connector example uses a fictional listing and a reserved example domain.
The avatar media lineage fixture includes intentionally synthetic private
fields so projection tests can verify their exclusion.

## Source and owner test modes

Run `npm test` to use the [global fixture setup](test-support/catalog-source-setup.mjs).
For an individual file use `npm test -- test/storefront.test.mjs` so the setup
still runs. It generates 2,021 products through the real catalog generator,
checks 7,915 typed media references, includes empty stock and unresolved
relationships, and computes source hashes before the adapters read the files.
These counts test the historical contract. They do not describe today's owner
data, prove past content, or establish permission to publish it.

The three concurrent test workers share one source tree. Allow 2 GiB of local
scratch space per run for temporary metadata, SQLite databases and journals,
test output and logs. Global teardown removes the run's temporary tree after
the suite exits. After an interrupted run, inspect the remaining temporary
directory before repeating. Never copy production records into a fixture.

An owner checkout without `SOURCE_PACKAGE.md` keeps the original data path
and pinned fingerprint checks. Explicit strict mode with
`HAPA_CATALOG_REQUIRE_OWNER=1 npm test` also requires the two historical audit
records. Use it only with the corresponding approved evidence in place.
