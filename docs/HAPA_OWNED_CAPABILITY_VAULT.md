# Hapa Owned Capability Vault

The Storefront Own destination implements `hapa.owned-capability-vault.v1`, turning immutable local test-order entitlements into useful Card capabilities without modifying entitlement, rights, source, or upstream equipment records.

The Vault preserves seven distinct states:

- owned: an active entitlement snapshot exists;
- discoverable: a related Card is visible without ownership evidence;
- source-only: entitlement identity remains but the current buyer product projection is unresolved;
- equipped proposal: the buyer staged the Card locally, which is not source-equipped evidence;
- source-equipped evidence: an explicit upstream observation exists and is never inferred;
- outdated edition: the owned SKU snapshot differs from the current qualified SKU;
- unavailable: the owned Card remains usable while no current offer is available.

Each owned record exposes its complete entitlement manifest, license terms, snapshot/current edition comparison, source identity and contract, receipt, immutable party truth, and safe next actions. Large manifests are complete but progressively paged in 60-record windows so hundreds of assets do not create unbounded focusable DOM.

Owned Cards can seed a buyer-local named Deck, become the selected candidate in the Equip Chamber, or fill a compatible Scene Cast or Tarot Reading role. These operations change only local buyer composition state. They do not change rights, ownership, source data, canon, or source-equipped evidence.

Cross-surface access:

- API: `GET /v1/storefront/owned?session_key=…`
- CLI: `hapa-catalog storefront owned --session-key …`
- UI: Storefront → Own

Verification:

- `node --test test/owned-capability-vault.test.mjs test/owned-capability-vault-parity.test.mjs`
- `node scripts/owned-capability-vault-web-smoke.mjs`

Rendered evidence is under `docs/audits/assets/2026-07-11/owned-capability-vault/` for ownership context, full manifest paging, license/edition/source/receipt proof, desktop, tablet, 200% text, 390px, keyboard, semantic landmarks, reduced data/motion, forced colors, and zero console errors.
