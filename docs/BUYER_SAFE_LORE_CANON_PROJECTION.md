# Buyer-Safe Lore and Canon-Claim Projection

HCAT-688 projects attributed Lore and canon claims into a buyer-safe read model without converting fluent language, a search hit, or a local mirror row into universal truth. The projection recognizes five non-interchangeable states: missing, disputed, provider-specific, superseded, and unreviewed. Every state retains a provider/source, observation time, actor/role, and reference-only evidence.

## Authority roles stay separate

Archive Markdown is the authoritative record that a particular actor or provider made a particular claim at a particular revision. It is not proof that the claim is universally canonical. The SQLite/query mirror is a rebuildable search index over those records. It has no independent content, canon, or commerce authority. `.hapaCatalog` emits only a buyer-safe presentation projection.

The contract makes these roles machine-visible as `authoritative_record_of_attributed_claim`, `rebuildable_query_mirror`, and `buyer_safe_read_model`. Each projection also declares `canon: none`, `commerce: none`, `authority_effect: none`, and zero archive, query, source, canon, commerce, external, or other writes. Lore/canon claims remain separate from identity resolution, Anvil evaluation, Consul proof, product eligibility, offers, inventory, checkout, ownership, and entitlements.

## State language

- Missing means the cited observation contains no attributed claim. The projector cannot invent replacement prose.
- Disputed preserves the conflicting claim references and explicitly refuses a universal conclusion.
- Provider-specific limits the statement to its named provider.
- Superseded preserves historical wording and names the replacement claim.
- Unreviewed identifies the attributed statement and its pending review state.

The buyer display copy always includes the state qualifier. A smooth sentence remains an attributed statement; fluency does not increase its canon or commerce authority.

## Sanitization and deterministic replay

The projector is a strict whitelist. It emits only stable identity, attribution, time, reference/digest evidence, authority roles, qualified display copy, effects, and lineage. It ignores prompts, private notes, local paths, raw evidence bodies, tokens, credentials, and unknown source fields. Markdown links are flattened, HTML and code blocks are removed, local paths and credential-like fragments are redacted, control characters are stripped, whitespace is normalized, and buyer text is bounded.

Projection has no clock and accepts an explicit projected time. Canonical ordering and SHA-256 digests make replay deterministic. Inputs are fingerprinted, never mutated, and detached from the deeply frozen output. Repeated projection of identical content produces the same projection ID, body, and digest with zero writes.

Reference artifacts:

- `docs/contracts/hapa.buyer-safe-lore-claim.v1.schema.json`
- `docs/contracts/examples/hapa.buyer-safe-lore-claims.v1.example.json`
- `src/domains/lore-canon-projection/schema.mjs`
- `src/domains/lore-canon-projection/projector.mjs`
- `test/buyer-safe-lore-canon-projection.test.mjs`
