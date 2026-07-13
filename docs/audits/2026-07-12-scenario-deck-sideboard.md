# HCAT-656 · Scenario Deck and Sideboard

Status: verified local evidence · 2026-07-12

The planning studio anchors canonical, upside, downside, and custom branches to one immutable, content-addressed actual. Every scenario retains assumptions, actor, creation time, query version, outcome values, prior/next diffs, proposed actions, and an exact digest across demand, stock, service, revenue, margin, cash, capacity, and spend.

Editing assumptions produces a new immutable child digest and a visible consequence ripple while the actual values remain ghosted and unchanged. Promotion produces a plan proposal only with no operational authority. Rollback selects an exact prior digest. Neither path mutates actuals or executes an action.

Verification:

- Domain and failure-boundary tests: `test/analytics-scenario-planning-studio.test.mjs`.
- Rendered proof: 28 checks for four-card comparison, assumption recompute, eight-metric ripple, proposal-only promotion, exact-digest rollback, keyboard/screen-reader structure, five representations, all operational states, desktop, tablet, mobile, 200% zoom, reduced motion, and forced colors.
- Static evidence: `docs/scenario-sideboard.html`.
- Rendered assets: `docs/audits/assets/2026-07-12/scenario-sideboard/`.
- Effects: zero actual mutations, plan execution, operational actions, and external writes.
