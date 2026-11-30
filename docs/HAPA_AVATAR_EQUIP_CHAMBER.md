# Hapa Avatar Equip Chamber

The Storefront Equip destination is a buyer-local composition surface governed by `hapa.avatar-equip-chamber.v1`.

It anchors one Avatar and stages Cards across six canonical hardpoint families: Node/Ship, Protocols, Skills, Items, Location, and Equipment. Each family declares accepted source kinds and capacity. Every staged placement resolves to `accepted`, `rejected`, `over_capacity`, or `unknown` with an explanation.

The Chamber deliberately separates three concepts:

- source/current equipped state, which is shown as not observed when the commerce projection has no evidence;
- buyer Deck membership, which is related composition evidence but never treated as equipped;
- the buyer-local loadout proposal, which may be saved in browser storage or rendered as an attach-pack preview.

The Foundation starter recipe selects the first stable locally loaded candidate matching each hardpoint. It reports missing roles and never auto-equips upstream. Save and export retain zero Avatar Builder writes, zero source mutation, zero canon assertion, zero entitlement creation, and zero external writes.

Schema resolution is owned by `src/domains/avatar-equip-chamber.mjs`. Known source aliases map before compatibility enforcement; unresolved hardpoint schema drift leaves enforcement unknown instead of fabricating compatibility.

Verification:

- `node --test test/avatar-equip-chamber.test.mjs`
- `node scripts/avatar-equip-chamber-web-smoke.mjs`

Visual evidence is stored under `docs/audits/assets/2026-07-11/avatar-equip-chamber/` for desktop, validation-rail, 390px, reduced-motion, and forced-colors coverage.
