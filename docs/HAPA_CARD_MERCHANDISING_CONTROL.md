# Governed Merchandising Publication

Authored shelves and campaigns move through Draft → Preview → Validated → Scheduled → Published → Expired or Superseded. Every version preserves ordered membership, deterministic Card reason, strategy ID/version, curator/agent identity, eligibility evidence, form balance, fallback, schedule, approval, and membership checksum.

Validation freezes membership only when every Card is explicitly eligible with evidence, the shelf has at least two forms, and a fallback is verified. Agents can create, reorder, preview, validate, and schedule proposals, but publication requires a separate explicit human approval and cannot be silently self-published.

Published/frozen versions cannot be edited. Expire, supersede, publish, and compensating rollback append cache invalidations and audit events. Rollback creates a new Draft from a recorded version; it never mutates history or destroys schema. All operations remain local with zero external writes.
