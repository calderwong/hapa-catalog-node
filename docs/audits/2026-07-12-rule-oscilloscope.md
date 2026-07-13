# HCAT-660 · Rule Oscilloscope rendered acceptance

Verified 2026-07-12 against the local `.hapaCatalog` runtime.

- Declares all twelve supported deterministic watch families: threshold, target variance, rate of change, robust MAD, seasonal anomaly, forecast drift, stockout, margin erosion, conversion drop, supplier delay, agent cost, and freshness.
- Every trigger preserves formula, versioned baseline, threshold, current value and cells, consequence, owner, time, and false-positive outcome.
- Create/edit historical preview, enable/disable proposal, time scrub, cell inspection, and append-only false-positive learning are keyboard-operable and report zero canonical, trigger, metric, or external mutations.
- The visual order is evaluation context → status cards → rule library → signal/baseline trace → trigger history → resident dossier. A boundary crossing snaps its contributing cells into the dossier; reduced motion replaces the diamond with a static boundary marker.
- Rendered proof covers desktop, tablet, 390px mobile, 200% zoom, forced colors, reduced motion, screen-reader landmarks, operational states, all five representations, static twin, same-origin traffic, and zero console errors.

Proof: `docs/audits/assets/2026-07-12/rule-oscilloscope/`
