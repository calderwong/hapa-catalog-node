# Buyer Projection Safety

Contract: `hapa.buyer-projection-safety.v1`  
Implementation: `src/domains/buyer-projection-safety.mjs`

Every buyer-facing projection is produced through a named, recursive, closed allowlist. Unknown keys are never copied, scalar slots reject objects and arrays, arrays apply the same child policy to every member, and the resulting projection is deeply frozen. This is deliberately stricter than deleting a handful of top-level path or secret fields.

The governed surfaces are products, media, relationships, history, search, compare, Deck, Equip, buyer events, errors, screenshot evidence, static exports, and board evidence. Each policy retains useful identity, commerce, lineage, composition, provenance, and explicit truth fields while excluding private notes, prompts, raw provider bodies, credentials, contact/payment fields, local paths, and ungoverned nested data.

A second recursive scanner fails closed on forbidden key families and secret/path value shapes after projection. Tests inject hostile values at multiple depths into every surface, including bearer-shaped strings, local filesystem references, raw bodies, prompts, and private notes. No source is mutated and no external write occurs.
