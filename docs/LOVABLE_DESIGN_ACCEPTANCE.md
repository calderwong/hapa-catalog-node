# Lovable Agent Product Design Acceptance

Status: verified fixture-product evidence. This document does not claim live integration or production outcome evidence.

## Product hierarchy

The first screen answers business questions before exposing system internals:

1. How many accountable agents are operating, and which are active now?
2. Where are the important scope gaps, overlaps, and handoffs?
3. What does the council recommend, dissent from, and retain as an alternative?
4. How much capital is allocated, reserved, committed, actual, released, and remaining?
5. What changes under a named scenario, and which agents are affected?
6. What was expected, what was realized, and what did the business learn?

Advanced evidence and JSON remain available on demand in the inspector. Six redundant labels distinguish facts, assumptions, recommendations, committed actions, acknowledged writes, and measured outcomes while truth class remains a separate maturity dimension.

## Hapa visual semantics

- Hue is derived deterministically from Registry agent identity.
- Motion indicates live activity; paused and retired states stop moving.
- Intensity indicates priority through border/underlight strength and text.
- Every visual state has an accessible text label. Color is never the only carrier.
- `prefers-reduced-motion` disables activity animation.

## State acceptance

| State | Product behavior | Verification |
| --- | --- | --- |
| First run / empty | Explains the sparse-team model and offers demo, empty, and import-preview paths. | Chrome golden path and screenshot capture script |
| Loading | Buttons disclose progress and disable duplicate submissions. | Onboarding and demo-seed browser path |
| Error | The inspector shows a redacted operation error without losing the surrounding workspace. | Auth error/recovery browser path |
| Offline | The list changes to `Unavailable`; the prior shell and reconnect affordances remain intelligible. | `lovable-offline-recovery-state.png` capture assertion |
| Keyboard | Identity cards use button semantics, focus visibility, Enter, and Space. | Rendered Chrome test |
| Contrast | Primary and muted text are programmatically checked at or above WCAG AA; primary text exceeds 7:1. | Rendered Chrome test |
| Reduced motion | Agent orbit animation resolves to `none`. | Rendered Chrome test |
| Responsive | The command center remains visible at a 760×900 viewport and reorganizes to one column. | Rendered Chrome test and mobile screenshot |
| Large data | The same session imports and renders the 100-SKU fixture after completing the agent workflow. | Rendered Chrome test |
| Truth | Every reference action reports zero external writes; synthetic stories stay labeled. | Core/API/Chrome/Pages tests |

## Screenshot evidence

![Agent operating room](assets/lovable-agent-operating-room.png)

![Council decision room](assets/lovable-council-decision-room.png)

![Responsive scenario sandbox](assets/lovable-scenario-mobile.png)

![Offline recovery state](assets/lovable-offline-recovery-state.png)

Regenerate with `npm run screenshots:lovable`.
