# Avatar Node media-lineage enrichment adapter

HCAT-687 consumes Avatar Node export bundles as read-only evidence. The adapter accepts only the registered `provider:hapa-avatar-node-media` identity, explicit Card provider/source IDs, and timestamped evidence. It never calls generation, changes media, updates Avatar Node, or writes externally.

Buyer and analytics projections preserve media variant, parent, variant-of, export ID/version/time/checksum, and evidence. Unknown Card IDs and mismatched record provider IDs are quarantined. Missing parent and variant media IDs remain explicit unresolved lineage references rather than guessed links.

Sanitization is recursive for both audiences. Prompt fields, filesystem paths, private seeds, credentials, tokens, secrets, API keys, generation controls, samplers, steps, CFG settings, workflows, and command payloads are removed. Local-path and credential-shaped string values are removed even under unfamiliar keys. The included privacy scanner must return zero findings before a projection is accepted downstream.

All inputs are defensively cloned. Results report `generation_invocations: 0`, `media_mutations: 0`, `external_writes: 0`, and `source_mutated: false`.
