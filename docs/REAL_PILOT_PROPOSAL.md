# .hapaCatalog Real Pilot Proposal

Status: `executed_and_accepted`

Human decision truth label: `human_review`. The approved workflow executed, the downstream projection was acknowledged, and Calder/CJ accepted the CJ recommendation on 2026-07-10.

## Human Approval

- Decision date: `2026-07-10` (`America/Los_Angeles`).
- Human owner: Calder/CJ.
- Exact approval: `Approve internal Hapa pilot`.
- Decision: use internal Hapa artifact/commerce inventory as the first reference deployment and first governed workflow inside the broader agent-native retail operating environment. Do not position this pilot as an independent enterprise PIM/MDM product.

## Recommended North Star

For this approved first deployment, `.hapaCatalog` is the internal Hapa artifact and commerce inventory node within the broader agent-native retail operating environment. Its primary user is the Hapa operator or creative producer who needs to know what assets exist, what is missing, what is ready for use, and which governed production action should happen next.

The first end-to-end workflow is:

1. Read a permissioned Hapa asset index.
2. Create canonical artifact items with source provenance.
3. Represent media-type counts as inventory positions.
4. calculate asset-completeness supply risk without inventing demand.
5. Route the highest-risk next-production decision through placed Hapa cards.
6. Record a human accept/reject/defer outcome.
7. Send a redacted projection and require acknowledgement from Lance or Overwind.

The name remains `.hapaCatalog`.

## In Scope

- Hapa-owned artifact metadata, versions, media availability, readiness, provenance, governed decisions, and downstream projections.
- Local-first browsing, validation, quality exceptions, supply/readiness risk, audit, and bounded planning signals.
- API, CLI, web, and Electron parity around one feature spine.

## Out Of Scope For This Pilot

- Independent enterprise PIM/MDM positioning.
- Supplier portals, multitenant SSO, autonomous publishing, marketplace crawling, or production demand forecasting.
- Image/video/model binaries, OCR text, dossiers, lookbooks, prompts, raw absolute media paths, personal notes, or secrets.
- Any claim that asset-completeness risk is commercial demand forecasting.

## Permissioned Candidate Source

Owner approval requested from Calder/CJ for the Hapa Avatar Dashboard index:

`$HAPA_AVATAR_DASHBOARD_ROOT/data/avatar-index.json`

Observed read-only snapshot on 2026-07-09:

- generated at: `2026-06-08T18:57:55.039Z`
- avatar records: 32
- images: 244
- videos: 10
- models/archives: 5
- documents: 0
- records with no video: 28
- records with no model: 31
- records with image, video, and model evidence: 1

The pilot will regenerate the index after approval and record the new timestamp and source checksum. The current snapshot is discovery evidence only.

## Bounded Five-Record Cohort

- `reaper`: complete-media control record.
- `bo`, `cj`, `red`, `blue`: four oldest non-placeholder records missing both video and model inventory in the observed snapshot.

The selection rule is fixed before import to prevent cherry-picking outcomes. The `unsorted` placeholder is excluded.

## Allowed Data Contract

Each source record may contribute only:

- stable avatar id;
- display name;
- latest modification timestamp;
- counts of images, videos, models, and documents;
- source snapshot timestamp and checksum;
- boolean completeness/risk flags derived from those counts.

Canonical SKU format: `HAPA-AVATAR-{UPPERCASE_ID}`.

Inventory locations: `images`, `videos`, `models`, and `documents`; `on_hand` is the corresponding count. No file contents or individual media paths enter the pilot database or projection.

## Approval, Retention, And Rollback

- Data owner: Calder/CJ; execution approval recorded on 2026-07-10.
- Operator/reviewer: Calder/CJ, with the authenticated `local_operator` identity recording the decision.
- Execution store: isolated temporary HapaCatalog state root, not the persistent 8770 database.
- Retention: seven days after the readout, unless the owner requests immediate deletion or promotion.
- Rollback: close the isolated service, preserve the redacted readout and board evidence, then delete the isolated database, token, and raw pilot artifacts. The canonical source index is read-only and unchanged.
- Promotion: no pilot rows move into the persistent catalog without a separate human decision.

## Success Metrics

- Exactly five canonical items imported from a freshly generated real source snapshot.
- Exactly twenty inventory positions derived from the four allowed media-count fields.
- No OCR, binary content, dossier text, absolute media path, bearer value, or secret appears in DB exports, logs, traces, screenshots, or projections.
- At least one asset-completeness risk is identified from real counts and explained without a demand forecast claim.
- One Hapa-card-governed next-production recommendation is produced.
- One credential-bound human outcome is recorded.
- One redacted Lance or Overwind projection is acknowledged.
- The isolated state is deleted or explicitly promoted within the approved retention window.
- Readout separates verified behavior, failures, manual steps, and next product decisions.

## Approval Phrase

To approve both HCAT-351 and this HCAT-352 pilot contract, the owner can reply:

`Approve internal Hapa pilot`

Any change to product identity, source, cohort, permitted fields, retention, or reviewer requires a revised human decision before execution.
