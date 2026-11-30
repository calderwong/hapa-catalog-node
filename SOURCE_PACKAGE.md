# Catalog native source snapshot

This package preserves the Catalog application source from native
`ccc5146`. Generated Pages data, captured imagery, raw audits and local
board/operational files remain with the owner. Some historical documentation
links refer to those retained artifacts. The source package is not a Pages
deployment or storefront release.

Use the README for local source setup. To read the optional productivity
dashboard, configure `HAPA_PRODUCTIVITY_DASHBOARD_PATH` explicitly. The
server does not use a workstation-specific fallback. Source verification
covers CLI help and selected temporary-state tests.

The tracked data directory contains checked-in fixtures. The marketplace
connector example uses a fictional listing and a reserved example domain.
The avatar media lineage fixture includes intentionally synthetic private
fields so projection tests can verify their exclusion.
