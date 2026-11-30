# Management Constellation release packet

Release: `.hapaCatalog Management Constellation UI/UX Evolution` · Status: lovable local-first release candidate · Project blockers: 0

- Architecture: [Management Constellation design](MANAGEMENT_CONSTELLATION_DESIGN_ARCHITECTURE.md)
- Contracts: [contracts directory](contracts/), [information architecture](MANAGEMENT_CONSTELLATION_INFORMATION_ARCHITECTURE.md)
- Design governance: [adoption rules](MANAGEMENT_CONSTELLATION_DESIGN_SYSTEM_ADOPTION.md), [component showcase](MANAGEMENT_CONSTELLATION_SHOWCASE.md)
- Operator guidance: [operator guide](OPERATOR_GUIDE.md), [golden walkthroughs](audits/2026-07-10-management-constellation-golden-walkthroughs.md)
- Before/after: [original audit](audits/2026-07-10-hapa-catalog-management-constellation-ui-ux-audit.md), [Grade A re-audit](audits/2026-07-10-management-constellation-neonblade-reaudit.md)
- Verification: `npm test` (84/84), `npm run web:e2e`, `npm run desktop:smoke`, `npm run pages:smoke`
- Visual evidence: `docs/audits/assets/2026-07-10/`

Truth boundary: local fixture and scenario evidence demonstrates workflows but does not claim production accuracy or pilot outcomes. Every production-unavailable value remains explicit. UI-only perspective, density, filter, and saved-workspace changes carry zero authority and zero external writes. Mutations remain governed through the same API/action contracts used by CLI, web, and Electron; Pages remains read-only.
