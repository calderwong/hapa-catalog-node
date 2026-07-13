# HCAT-632 · Capital Reservoir

Status: verified local evidence · 2026-07-12

Capital Reservoir keeps inventory, reserved, committed, in-transit, and payable cash as independently timestamped, evidence-backed pools. It exposes inventory value, age/excess, turns, GMROI, open-to-buy, PO/shipment/receipt traces, and payable timing without collapsing their states or observation times.

Release-excess and protect-service scenarios render as translucent comparison layers. Their capital release, OTB, service, and margin consequences change while the actual digest, pool values, commitments, and inventory remain identical.

Verification: domain failure-boundary tests; 29 rendered checks; five representation twins; all operational states; desktop, tablet, mobile, 200% zoom, keyboard/screen-reader structure, reduced motion, forced colors, and static evidence. Assets live in `docs/audits/assets/2026-07-12/capital-reservoir/`; static evidence is `docs/capital-reservoir.html`. Actual, inventory, commitment, payment, and external-write counters remain zero.
