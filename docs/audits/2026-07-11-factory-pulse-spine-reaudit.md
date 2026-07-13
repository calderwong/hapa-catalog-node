# HCAT-648 Factory Pulse Spine — rendered re-audit

Date: 2026-07-11  
Surface: `web/factory-pulse-spine.html`  
Contract: `hapa.analytics-production-operations.v1`

## Outcome

The Factory Pulse Spine creates one human- and agent-readable manufacturing topology across product, facility, line, shift, production order, operation, materials, WIP, schedule, capacity, cost, completion risk, evidence, and stable result cells. Contract and rendered gates pass with zero operational or external writes and proposal execution authority `none`.

## Visual and usability findings

- The first visual pass exposed compressed Gantt bars caused by invalid percentage arithmetic. The schedule now uses wide, legible planned/actual bars with explicit downtime and changeover overlays; rendered proof requires the selected bar to retain useful width.
- The same pass caught cross-selection identity drift: PO-2 updated its label while retaining PO-1's product identifier and material copy. Order selection now updates the exact product ID, line ID, operation cells, materials, receipt, cost, risk, dossier cells, and trace together. Browser proof locks PO-2 to `product:avatar` and Holo film.
- The selected order illuminates one continuous product → facility → line → order → operation → material/evidence path. Schedule, queue, capacity loss, trace, and pinned dossier remain visible at desktop depth.
- The 390px composition reflows the Gantt, trace, operation chain, and dossier into a readable single-column narrative. Tablet and true 200% zoom retain all truth labels and recovery actions without horizontal document overflow.
- Risk uses text plus color; forced colors preserve structure; reduced motion removes choreography without delaying the selection consequence.

## Contract and authority proof

- Planned, completed, good, scrap, and WIP quantities reconcile before rendering.
- Run, downtime, changeover, available capacity, and operation actual minutes reconcile before rendering.
- Tenant, manufacturing role, hierarchy references, citations, and selection fail closed with typed errors.
- Reschedule and material review are proposals only. Operational writes: `0`. External writes: `0`.

## Evidence

- Desktop: `docs/audits/assets/2026-07-11/factory-pulse-spine/factory-pulse-desktop.png`
- Mobile / forced colors: `docs/audits/assets/2026-07-11/factory-pulse-spine/factory-pulse-mobile.png`
- Domain tests: `test/analytics-production-operations.test.mjs`
- Rendered smoke: `scripts/factory-pulse-spine-web-smoke.mjs`
