# .hapaCatalog Agent-Native Operating Model

## Product north star

`.hapaCatalog` is the operating environment for a network of accountable agent-identities that understands local retail and distribution markets from the bottom up and turns that understanding into governed commercial action and learning.

The unit of work is an **Operator Shell**. A Shell can operate independently for a geography, product line, product type, brand, portfolio, channel, customer, supplier, or an intersection of those scopes. Councils combine Shell proposals into larger business understanding and resolve conflicts for inventory, purchasing, logistics, merchandising, marketing, ecommerce, catalog, and capital decisions.

## Identity boundary

The Hapa Agent Registry owns stable identity, display identity, runtime presence, and capability discovery. `.hapaCatalog` references that identity and owns the business-specific Shell:

- mission and role archetype;
- effective-dated business scope selectors;
- commercial capabilities and policies;
- autonomy mode and action authority;
- budget and capital envelope;
- working memory and market-thesis references;
- decisions, actions, acknowledgements, outcomes, attribution, and learning.

This split lets one agent identity carry portable trust and runtime history while adopting different governed operating assignments.

The discovery boundary is `hapa.registry-business-capability.v1`. `.hapaCatalog` projects only the canonical `agent_id`, name, owner/lifecycle, versioned capability labels, discoverable endpoints, supported action/artifact types, and Shell references. It explicitly excludes memory references, private thesis content, policies, budgets, decision rights, and credentials. The catalog projection remains locally searchable during Registry downtime, while the Registry's durable record remains usable during catalog downtime; the two nodes reconcile by the same canonical `agent_id` when both are online.

## Bottom-up operating loop

1. **Sense** local internal and external signals.
2. **Remember** claims, evidence, assumptions, and a versioned market thesis.
3. **Forecast** demand, supply, margin, and opportunity for the Shell's precise scope.
4. **Propose** a linked commercial intervention with alternatives and expected outcomes.
5. **Council** with overlapping geography, product, brand, and portfolio Shells.
6. **Allocate** scarce inventory, working capital, media, labor, and logistics capacity.
7. **Simulate** effects and policy constraints before any external write.
8. **Act** through a governed Action Contract and bounded adapter.
9. **Acknowledge** what the external system actually accepted.
10. **Measure** observed outcomes against the counterfactual and forecast.
11. **Learn** by updating memory, scorecards, and earned autonomy.

## Scope lattice

`hapa.operator-shell.v1` supports geography, product line, product type, brand, portfolio, channel, customer, and supplier dimensions. Scope records are effective-dated and may have parents. Resolving a Shell includes its selected scopes and active ancestors, producing a stable intersection key for analysis, council membership, budgets, and audit.

Sparse assignment is intentional. A business can begin with a portfolio Shell and a handful of high-value region, category, and brand Shells, then add specialists when the operating value justifies the cost.

## Platform boundary

`.hapaCatalog` coordinates commercial reasoning and governed execution; it does not rebuild systems of record and execution. WMS, TMS, ERP, order management, commerce, marketplace, retail-media, ad-platform, supplier-portal, and market-data capabilities connect through bespoke Action Contract adapters. Each adapter owns mapping, credential references, idempotency, simulation, bounded writes, acknowledgements, reconciliation, and rollback for its external platform.

The reference retail stack supplies 23 provider-neutral operations across purchasing/inventory, commerce/digital shelf, retail media, and logistics. It proves structured inputs, authority and business preconditions, idempotency, receipts, reconciliation, rollback/supersession, and budget actuals with zero external writes. Logistics exceptions preserve shipment, order, item, location, urgency, and evaluated cost/service/inventory/customer/downstream effects rather than pretending to be a TMS or WMS.

Supplier sourcing templates carry category intake, shortlist rules, bid rounds, award constraints, weighted cost/service/risk/sustainability/capacity/business-rule evaluation, and negotiation limits. Reference RFQs produce durable fixture awards without contacting suppliers. Portable marketplace packages declare publisher, provenance, compatibility, permissions, signals/tools, tests, and migrations; their lifecycle preserves Shell history and opaque secret references. A package never grants action authority by itself, whether signed or enabled.

## A2A interoperability boundary

The local conformance layer follows the official [A2A Protocol 1.0 specification](https://a2a-protocol.org/latest/specification/) for Agent Cards, HTTP+JSON message/task operations, `A2A-Version`, Task/TaskStatus/TaskState, Message/Part, Artifact, and status/artifact update objects. It advertises public Shell skills and scope references, not implementation details. A delegation grant is the intersection of the target's advertised scope, the client's requested scope, and the caller's authorized scope; `a2a:delegate`, a non-secret authenticated principal projection, a bounded cost, and a bounded timeout are required.

Messages carry communication and artifacts carry results. Artifacts retain task, target-agent, skill, source, and truth-class provenance. The reference implementation truthfully advertises no SSE or push support and exposes durable long-running updates through polling. Complete, failed, canceled, and working fixture tasks prove conformance shape without external agent calls, production evidence, private Shell memory, or credential values.

## Federated enterprise boundary

Retailer, distributor, supplier, and brand tenants collaborate through default-deny agreements, never a shared global memory. Each agreement names source and target tenants, agent identities, artifact types, scope keys, projected fields, permissions, expiry, reference signature, and explicit identity/memory/signals/budgets/proposals/actions/outcomes boundaries. Minimal artifacts carry a content digest, tenant and agent provenance, source references, and truth class. Revocation prevents new exchange but does not rewrite the agreement history or already received proof.

A delegated budget is a signed child limit backed by a reservation in the parent's real local ledger. It names the parent Shell/account, delegate tenant/agent, allowed action types and scopes, amount, spend, and remaining balance. The reference action must still pass the parent's independent authority rule (or carry an explicit recorded approval), then completes through A2A, posts parent commitment and actual ledger entries, emits a signed receipt, and reconciles delegated spend to the parent actual with zero variance. The four-party Northstar simulation performs no external writes and does not expose memory or credential values.

## Economic governance and retirement

Every compute, model, data, tool, adapter, and human-review cost can be allocated to an agent, Shell, scope, provider, period, and the run, decision, proposal, or action that incurred it. Economic scorecards compare that ledger with attributable realized value, show value net of operating cost, and surface evidence-backed potentially-duplicative, idle, and uneconomic flags. Fixture values remain fixture proof and cannot establish production economics.

Retirement is an executed control, not a cosmetic status. It rejects new forecasts, commercial decisions/proposals, inventory plans, adapter actions, sourcing events, daily briefs, action-inbox work, and inbound A2A delegation for the retired Shell. Existing tasks, receipts, outcomes, cost entries, and Shell history remain readable. Selected assignments, capabilities, and opaque memory references move into a new successor Shell version; raw memory never moves. Reserved/uncommitted budget is released or closed with ledger evidence, credential references are marked released without values, and the retirement record preserves the source snapshot, source history IDs, successor version, reason, actor, and ordered lifecycle history.

## Autonomy and truth

Autonomy modes are `observe`, `recommend`, `simulate`, and `execute_bounded`. Approval-required states remain valid operating controls, but no human gate is used as a software-project blocker. External adapters default to simulation until the required policy, credential reference, budget, idempotency, rollback, and acknowledgement conditions exist.

Fixture and demo records prove product shape only. They do not count as live integrations, human-reviewed decisions, or production outcomes. An outcome becomes evidence only when it is tied to an acknowledged action and a real source.

### Authority and capital

Each action type has its own authority rule: `observe`, `recommend`, `draft`, `approval_required`, or `execute_bounded`. Rules bind the Shell to explicit scope keys and may constrain amount, unit volume, minimum margin, maximum risk, and time windows. Missing rules default to deny. Violations create an operational review-queue item with `project_blocker=false`; they never block software delivery.

Capital is separated into inventory OTB, media, promotion, markdown, content, logistics, and experiment accounts. The append-only ledger tracks allocation, reservation, commitment, actual, release, and remaining balance by currency and period. Idempotency keys prevent duplicate entries, and neither direct transactions nor bounded actions may exceed the remaining envelope.

### Signals and subscriptions

Signals are governed products. Every registry definition declares its provider, license and usage boundary, business grain, scope coverage, freshness SLA, quality, cost, lineage, and truth class. Observations are idempotent, scoped, assumption-bearing evidence records. Shells subscribe through explicit include/exclude scope filters and receive calculated stale, missing, and below-quality warnings with every delivery.

The five truth classes remain distinct throughout the delivery path. Fixture and scaffold feeds may make the product understandable, but only acknowledged live integration, human review, or production evidence receives the corresponding readiness credit.

### Staged autonomy and replay

Each Shell/action pair begins in `shadow`, then may advance one step at a time through `recommend`, `approval_required`, and `execute_bounded`. Replay runs use an immutable as-of snapshot hash and categorically forbid external writes. Every run compares the recommendation and expected value with policy checks, the observed outcome, and explicit counterfactual limitations.

Promotion gates evaluate replay count, policy pass rate, directional accuracy, and eligible truth classes. Fixture evidence can demonstrate product shape and earn a recommendation-stage demo, but it cannot earn bounded execution. Any program may roll back to a lower stage; promotion and rollback events are append-only, versioned, audited, and synchronized to the per-action authority rule.

### Local market intelligence and thesis memory

Geography Shells receive a provider-neutral briefing assembled from source-backed market facts. Facts may describe market size/share, velocity, price, distribution, promotion, demographics, events, weather, competitors, audiences, demand drivers, and white space. Each fact preserves provider/signal lineage, observation time, coverage, confidence, entitlement boundary, truth class, and contradiction status.

An agent's local-market thesis is never edited in place. Every change creates a new version linked to the prior thesis and explicit evidence fact IDs; activating a version supersedes the previous active version without deleting history. Briefings expose source diversity, average confidence, contradictions, evidence classes, and the current thesis.

### Scoped probabilistic forecasts and ranked opportunities

Every completed forecast belongs to one Operator Shell and its resolved scope intersection. `hapa.shell-forecast-opportunity.v1` retains horizon, grain, p10/p50/p90 series and totals, methodology, assumptions, driver evidence, signal freshness, inventory and cash exposure, market-share gap, source, actor, and truth class. This makes a geographic, product, or brand Shell's reasoning inspectable instead of collapsing it into one portfolio number.

Forecasts generate ranked execution records rather than generic alerts. Each opportunity declares expected contribution, urgency, confidence, required spend, capacity needs, alternatives, conflicts, expiration, and evidence. Councils aggregate child runs bottom-up while preserving every child forecast, range, allocation weight, and dissent flag. Backtests record actuals, bias, MAE, MAPE, interval coverage, and limitations; fixture backtests prove workflow shape only and never receive production accuracy credit.

### Governed Action Contract SDK

`hapa.action-contract-sdk.v1` separates commercial intent from provider adapters. Each provider-neutral version declares input/output schemas, permissions, risk, idempotency, timeout, preconditions, dry-run support, reversibility, and rollback instructions. Secrets are rejected from payloads, board evidence, and Shell memory; only `hapa-keys:`, `provider-config:`, or equivalent credential references may cross the boundary.

Execution receipts preserve external identity, provider reference and timestamp, status, amount/quantity, reconciliation details, and retry lineage. The included reference sandbox always reports zero external writes while proving success, denial, partial completion, timeout, retry, duplicate replay, reconciliation, and rollback semantics. Live provider connections remain bespoke adapters implementing this same contract.

### Inventory and purchasing plans

Shell forecasts can become ranked buy, transfer, hold, and cancel plans without mutating an ERP, WMS, or supplier portal. Each plan considers service level, unit margin, carrying cost, lead time, MOQ, case pack, shelf life, supplier risk, on-order supply, transfer availability, cancellation cost, and remaining OTB. The winner retains its score and reasons alongside all rejected options.

A selected buy may reserve the Shell's local budget ledger idempotently while still reporting zero external writes. Plans keep the forecast, opportunity, budget, agent, scope, assumptions, source, and truth lineage needed to become governed proposals and later Action Contract runs.

### Cross-functional commercial proposal packs

Inventory, assortment, media, promotion, and content proposals share one pack contract and the same commercial-decision lifecycle. Every pack contains expected and net value, authority disposition, budget preview or reservation, alternatives, evidence, and eventual action/receipt/outcome linkage. Authority or business-rule violations create review work with `project_blocker=false`.

Assortment packs explicitly model add, keep, delist, localize, and demand transfer. Media and promotion packs retain inventory readiness, margin, incrementality, share gap, and saturation. Content packs carry brand, legal, locale, channel, and canonical product-truth constraints. This lets councils compare unlike commercial levers without erasing their domain-specific assumptions.

### Geography, product, brand, and portfolio councils

Councils are explicit Shell groups with a chair, members, scopes, policies, and durable sessions. Sessions embed structured child proposal snapshots rather than replacing them with opaque summaries. The conflict engine identifies double-counted demand, competing inventory claims, brand-versus-local policy, supplier capacity, and budget collisions.

Every council result retains consensus, named dissent and rationale, unresolved tradeoffs, selected actions, and rejected alternatives. A rejected proposal remains a first-class child record with its expected value, constraints, authority, budget, and evidence intact.

### Portfolio capital allocation

Allocation scenarios consume council proposal snapshots, hard constraints, soft-goal weights, uncertainty-scenario weights, and already reserved commitments. The deterministic governed solver exposes selected and rejected proposals, binding constraints, approximate shadow prices, expected contribution, weighted risk, selected spend, and unused budget.

Operator adjustments never overwrite a solver result. Force-include/exclude preferences and rationale create a child scenario linked to its parent, and hard constraints still bind the branch.

### Outcome attribution, scorecards, and earned autonomy

Attributed outcomes link an executed action to a baseline, comparison, proposal, costs, realized sales/margin/value, inventory effects, method, caveats, evidence, and truth class. Scorecards aggregate acceptance, reversal, unauthorized-action, forecast accuracy, evidence quality, realized/net value, latency, compute cost, and data cost by Shell and action type.

Autonomy changes are never inferred from a global reputation number. An explicit per-action policy evaluates one scorecard, records each check, and may apply an audited adjacent promotion or rollback through the staged-autonomy domain. Failed policies create a held decision with `project_blocker=false`.

### Daily brief and next-best-action ritual

Each Shell receives a concise as-of brief covering source-backed changes, stale/missing warnings, forecast and uncertainty, ranked opportunities, proposed spend/actions, and deadlines. Every sentence retains source/evidence, lineage, agent, scope, freshness, and uncertainty; it can be dismissed with a reason or linked to a governed proposal pack.

Portfolio briefs embed child summaries, preserve dissent, and deduplicate opportunity value by stable identity rather than summing opaque narratives.

### Explain-why evidence projection

`/v1/evidence/explain` normalizes source, assumptions, calculations, agent/scope, freshness, uncertainty, and prior decisions for market facts, forecasts, opportunities/proposals, allocation overrides, receipts, and outcomes. The UI labels each explanation as verified fact, model output, agent inference, operator override, external receipt, or measured outcome while keeping its truth class separate. Secret-shaped fields are removed from the projection.

### Governed action inbox

The inbox filters by urgency, value, risk, agent, scope, action type, budget, deadline, review mode, and status. Each item retains proposal value/risk/budget/conflicts and an append-only transition history. Simulate and execute route through the Action Contract SDK; reconcile and undo use its receipts and rollback policy. Approve, revise, reject, cancel, and supersede remain explicit states. Batch preview exposes combined spend and conflicts before any action.

### Digests, notifications, and exception rituals

Notification policy evaluates urgency, value, SLA, confidence, risk, authority, and operator preferences. Idempotent digests deep-link every item to its agent plus evidence, proposal, action, or council context. Delivery history retains delivered, read, snoozed, resolved, and suppressed states without duplicating a digest on regeneration.

## Lovable product promise

### Lovable workspace layer

`hapa.lovable-agent-workspaces.v1` is the product-facing composition of the governed operating records. It does not create a parallel source of truth. The agent operating room reads identity, effective scope, briefing, forecast, opportunities, capital, proposals, actions, receipts, outcomes, scorecards, memory references, and economics from their owning domains. Compare is read-only; constrain delegates to per-action authority; approve delegates to the action inbox; pause/resume/clone/reassign delegate to the Operator Shell lifecycle; replay delegates to staged autonomy; and retire delegates to economic governance.

The identity map makes the modular architecture visible: leaf Shells own sparse geography, product, brand, or cross-functional assignments; councils preserve child evidence while resolving overlap; and versioned handoffs retain source history. Hapa visual semantics are redundant rather than color-only: hue identifies an agent, motion indicates activity, intensity indicates priority, and every card also has a textual accessible label.

Onboarding has demo, empty, and import-preview paths with no external credentials. It previews the Shell/council organization and reports Cartesian explosion, overlap, uncovered scope, unsafe authority, and missing data before materializing recommend-only assignments. A committed setup lands on a source-backed first daily brief, even when the initial brief primarily reports missing signals and the next data action.

The council room, spend cockpit, and scenario sandbox preserve branches instead of overwriting decisions. Council constraints produce linked allocation scenarios with selected/removed proposal and metric diffs. Budget reallocations begin as downstream-conflict previews and require an explicit governed commit while leaving authority unchanged. Commercial scenarios retain the named as-of baseline, changed levers, assumptions, affected agents, and comparative forecast/contribution/service/inventory/cash/spend/risk results. Promotion creates only a draft proposal set: authority, budget, and Action Contract gates still bind.

The outcome story groups the full situation-to-postmortem ledger, compares expected with realized value, and exposes resulting memory-reference, scorecard, and authority changes. `synthetic_demo:true` remains visible in Northstar stories so a complete and emotionally legible demo cannot be mistaken for production performance evidence.

An operator should be able to meet the agents running the business, see the market each agent believes it is operating in, understand why each action is proposed, compare competing plans in a council, allocate spend, simulate the consequences, execute safely, and watch the business learn—without losing the evidence behind any conclusion.
