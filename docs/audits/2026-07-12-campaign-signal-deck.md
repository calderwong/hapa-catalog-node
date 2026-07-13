# HCAT-640 — Campaign Signal Deck

Status: verified local implementation  
Contract: `hapa.analytics.marketing-creative-performance.v1`  
Authority: fixture-reference analytics; campaign, spend, catalog, and external writes 0

## Outcome

Campaign Signal Deck connects campaign spend and creative evidence to impressions, clicks, CTR, CPC, CPM, conversions, acquired customers, CAC, attributed revenue, ROAS, total revenue, MER, incrementality eligibility, media fatigue, geography, connector health, and stock exposure.

Attribution and incrementality remain separate. Attributed outcomes are always descriptive. An incremental value appears only when experiment, holdout, and method evidence are all present. Unsupported campaigns terminate at a labeled `STOP` node and retain a null incremental value.

## Experience

The rendered deck provides:

- healthy, stale, and missing connector context;
- campaign, creative, audience, geography, and channel selection/filtering;
- portfolio Spend, Impressions, CTR, CPC, CPM, CAC, ROAS, and MER;
- selectable muted/static creative Cards;
- a spend → attention → conversion → attribution → incrementality evidence beam;
- frequency/CTR fatigue multiples;
- geography and stock constraints;
- attributed versus incremental comparison;
- resident creative, formula, connector, fatigue, stock, and truth dossier;
- Visual, Narrative, Table, JSON, and Explain twins;
- loading, empty, partial, stale, offline, error, mixed-truth, and privacy states.

Video creative evidence is represented by a static muted twin with no autoplay audio. The selected Scene Cast Portal simultaneously shows its missing Partner connector, fatigued creative, blocked stock, descriptive attributed outcome, and unsupported incremental stop.

## Verification

- Domain tests: 4/4 pass.
- Full repository regression: 616/616 pass.
- Rendered gate: 30/30 checks pass, including all five campaign/creative/audience/geography/channel filters, exact KPI formatting, media/formula/stock actions, eight-state focus recovery, and static asset parity.
- Rendered coverage: 1440px, tablet, 390px, true 200% zoom, keyboard selection, screen-reader snapshot, forced colors, reduced motion/data, zero overflow, zero console errors, and zero external requests.
- Desktop and 390px mobile proofs visually inspected with filter bar, KPI strip, selected creative, stopped evidence beam, fatigue, geography/stock, formulas, resident dossier, governance seal, and Visual twin visible together.
- Static parity files: `docs/campaign-signal-deck.html`, `docs/campaign-signal-deck.css`, `docs/campaign-signal-deck.js`, and `docs/campaign-signal-filters.js`.

Evidence: `src/domains/analytics/marketing-creative-performance.mjs`, `test/analytics-marketing-creative-performance.test.mjs`, `web/campaign-signal-deck.html`, `scripts/campaign-signal-deck-web-smoke.mjs`, and `docs/audits/assets/2026-07-12/campaign-signal-deck/`.
