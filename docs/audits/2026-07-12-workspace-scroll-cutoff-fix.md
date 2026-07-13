# Workspace scroll-cutoff fix

Date: 2026-07-12  
Scope: shared desktop shell for all non-Storefront management views  
Authority effect: none  
External writes: 0

## Problem

The left navigation determined the height of the shared workspace row. Its long node list stretched the middle and inspector panels to roughly 1,602 px, while their actual scroll regions remained fixed to `calc(100vh - 320px)`—780 px in the supplied 1,640 × 1,100 screenshots. After the document moved, the useful panes ended above the fold and the stretched panel backgrounds continued as a large inert region.

## Fix

- Bound the desktop application shell to one viewport.
- Give the workspace the remaining `minmax(0, 1fr)` row.
- Make the left navigation, primary workspace, and inspector independent scroll regions.
- Size list and inspector panels as header plus `minmax(0, 1fr)` content.
- Remove the viewport-subtraction height and 420 px minimum from desktop pane scrollports.
- Preserve the Storefront's full-page scrolling and the existing stacked flow at widths of 980 px or less.
- Reserve stable scrollbar gutters so each pane's scroll boundary remains visually discoverable.

## Verification

- Static scroll contract: pass.
- Cross-view runtime smoke: pass on Guide, Card Shop, Control Tower, Data Health, Board, Items, and Storefront.
- Viewports: 1,640 × 1,100; 1,280 × 640; 1,024 × 768.
- Document-level competing scroll on non-Storefront desktop views: 0 px.
- Sidebar, main view, and inspector each reach their independent scroll end.
- Storefront natural page-scroll exception remains intact.
- Console/page errors: 0.
- External requests and writes: 0.

## Evidence

- `docs/audits/assets/2026-07-12/workspace-independent-scrollports.png`
- `test/workspace-scroll-contract.test.mjs`
- `scripts/workspace-scroll-regression-smoke.mjs`
