const n = (value) => Number(value || 0),
  round = (value) => Number(n(value).toFixed(4));
const FIXTURE = /fixture|demo|scaffold|synthetic/i,
  PRODUCTION = /production|observed|human_review|live_integration/i;
const truthOf = (value) =>
  String(
    value?.truth_class ||
      value?.source?.truth_class ||
      (value?.source?.fixture && "fixture_proof") ||
      "missing",
  );
const latest = (rows, fields = ["observed_at", "updated_at", "created_at"]) =>
  rows
    .map((row) =>
      fields.map((key) => Date.parse(row?.[key] || "")).find(Number.isFinite),
    )
    .filter(Number.isFinite)
    .sort((a, b) => b - a)[0] || null;
const age = (timestamp, asOf) =>
  timestamp == null
    ? null
    : Math.max(0, round((Date.parse(asOf) - timestamp) / 86400000));
const unique = (values) => [...new Set(values.filter(Boolean))];

export function buildAgentConstellationPerformance(input = {}) {
  const {
    shells = [],
    scopes = [],
    forecasts = [],
    backtests = [],
    proposals = [],
    decisions = [],
    actions = [],
    outcomes = [],
    scorecards = [],
    costs = [],
    economic_scorecards = [],
  } = input;
  const asOf = input.as_of || new Date().toISOString(),
    scopeById = new Map(scopes.map((scope) => [scope.id, scope]));
  const agents = shells.map((shell) => {
    const ownedScopes = (shell.scope_selectors?.scope_ids || [])
        .map((id) => scopeById.get(id))
        .filter(Boolean),
      sphere = ownedScopes[0]?.dimension || shell.archetype || "unscoped";
    const byShell = (rows) => rows.filter((row) => row.shell_id === shell.id),
      agentForecasts = byShell(forecasts),
      forecastIds = new Set(agentForecasts.map((row) => row.id)),
      agentBacktests = backtests.filter((row) =>
        forecastIds.has(row.forecast_run_id),
      ),
      agentProposals = byShell(proposals),
      agentDecisions = byShell(decisions),
      agentActions = byShell(actions),
      agentOutcomes = byShell(outcomes),
      agentScores = byShell(scorecards),
      agentCosts = byShell(costs),
      economic =
        [...byShell(economic_scorecards)].sort((a, b) =>
          String(b.period_end).localeCompare(String(a.period_end)),
        )[0] || null;
    const truthClasses = unique(
        [
          ...agentForecasts,
          ...agentBacktests,
          ...agentProposals,
          ...agentDecisions,
          ...agentActions,
          ...agentOutcomes,
          ...agentScores,
          ...agentCosts,
          economic,
        ]
          .filter(Boolean)
          .map(truthOf),
      ),
      productionEvidence = truthClasses.some((value) => PRODUCTION.test(value)),
      fixtureOnly =
        truthClasses.length > 0 &&
        !productionEvidence &&
        truthClasses.every((value) => FIXTURE.test(value));
    const evidenceTimestamp = latest(
      [
        ...agentForecasts,
        ...agentBacktests,
        ...agentProposals,
        ...agentDecisions,
        ...agentActions,
        ...agentOutcomes,
        ...agentScores,
        ...agentCosts,
        economic,
      ].filter(Boolean),
    );
    const mae = agentBacktests.length
        ? round(
            agentBacktests.reduce(
              (sum, row) => sum + n(row.metrics?.mape ?? row.metrics?.mae),
              0,
            ) / agentBacktests.length,
          )
        : null,
      calibration = agentBacktests.length
        ? round(
            agentBacktests.reduce(
              (sum, row) => sum + n(row.metrics?.within_p10_p90_rate),
              0,
            ) / agentBacktests.length,
          )
        : null;
    const realized = economic
        ? n(economic.realized_value)
        : round(
            agentOutcomes.reduce(
              (sum, row) =>
                sum + n(row.realized?.value ?? row.realized?.margin),
              0,
            ),
          ),
      operating = economic
        ? n(economic.operating_cost)
        : round(agentCosts.reduce((sum, row) => sum + n(row.amount), 0)),
      roi = operating ? round((realized - operating) / operating) : null;
    const proposalTimes = agentProposals
        .map((row) => Date.parse(row.created_at || ""))
        .filter(Number.isFinite),
      outcomeTimes = agentOutcomes
        .map((row) => Date.parse(row.observed_at || row.created_at || ""))
        .filter(Number.isFinite),
      cycle =
        proposalTimes.length && outcomeTimes.length
          ? round(
              (Math.max(...outcomeTimes) - Math.min(...proposalTimes)) /
                3600000,
            )
          : null;
    const path = [
      ...agentProposals.map((row) => ({
        id: row.id,
        kind: "proposal",
        status: row.status,
        truth_class: truthOf(row),
      })),
      ...agentDecisions.map((row) => ({
        id: row.id,
        kind: "decision",
        status: row.status,
        truth_class: truthOf(row),
      })),
      ...agentActions.map((row) => ({
        id: row.id,
        kind: "execution",
        status: row.status,
        truth_class: truthOf(row),
      })),
      ...agentActions
        .filter((row) => row.status === "rolled_back")
        .map((row) => ({
          id: `${row.id}:rollback`,
          kind: "rollback",
          status: "rolled_back",
          truth_class: truthOf(row),
        })),
      ...agentOutcomes.map((row) => ({
        id: row.id,
        kind: "outcome",
        status: "observed",
        truth_class: truthOf(row),
        caveats: row.caveats || [],
        attribution: row.attribution || {},
      })),
    ];
    return {
      id: shell.id,
      agent_id: shell.registry_agent_id,
      name: shell.name,
      sphere,
      archetype: shell.archetype,
      status: shell.status,
      autonomy_mode: shell.autonomy_mode,
      mission: shell.mission,
      scope_ids: ownedScopes.map((row) => row.id),
      scope_names: ownedScopes.map((row) => row.name),
      capabilities: shell.capabilities || [],
      coverage: ownedScopes.length,
      workload: {
        forecasts: agentForecasts.length,
        proposals: agentProposals.length,
        decisions: agentDecisions.length,
        executions: agentActions.length,
        rollbacks: agentActions.filter((row) => row.status === "rolled_back")
          .length,
        outcomes: agentOutcomes.length,
        total:
          agentForecasts.length +
          agentProposals.length +
          agentDecisions.length +
          agentActions.length +
          agentOutcomes.length,
      },
      evidence: {
        truth_classes: truthClasses,
        fixture_only: fixtureOnly,
        production_evidence: productionEvidence,
        last_observed_at: evidenceTimestamp
          ? new Date(evidenceTimestamp).toISOString()
          : null,
        age_days: age(evidenceTimestamp, asOf),
      },
      quality: {
        calibration,
        forecast_error: mae,
        confidence: agentScores.length
          ? round(
              agentScores.reduce(
                (sum, row) => sum + n(row.metrics?.evidence_score),
                0,
              ) / agentScores.length,
            )
          : null,
      },
      economics: {
        currency: economic?.currency || agentCosts[0]?.currency || "USD",
        cost: round(operating),
        realized_value: round(realized),
        net_value: round(realized - operating),
        roi,
      },
      cycle_time_hours: cycle,
      path,
    };
  });
  for (const agent of agents) {
    const peers = agents.filter(
      (peer) =>
        peer.id !== agent.id &&
        peer.sphere === agent.sphere &&
        peer.evidence.production_evidence ===
          agent.evidence.production_evidence &&
        peer.evidence.fixture_only === agent.evidence.fixture_only,
    );
    agent.comparability = {
      cohort_id: `${agent.sphere}:${agent.evidence.production_evidence ? "production" : agent.evidence.fixture_only ? "fixture" : "mixed"}`,
      eligible: agent.evidence.production_evidence && peers.length > 0,
      peer_ids: peers.map((peer) => peer.id),
      unranked_reason: agent.evidence.fixture_only
        ? "Fixture-only evidence cannot support ranking."
        : peers.length === 0
          ? "No evidence-equivalent peer exists in this sphere."
          : agent.evidence.production_evidence
            ? null
            : "Mixed or missing truth is not rankable.",
    };
  }
  const spheres = unique(agents.map((agent) => agent.sphere)).map((id) => ({
    id,
    agent_ids: agents
      .filter((agent) => agent.sphere === id)
      .map((agent) => agent.id),
  }));
  return Object.freeze({
    ok: true,
    contract_id: "hapa.analytics.agent-constellation-performance.v1",
    as_of: asOf,
    context: {
      agents: agents.length,
      spheres: spheres.length,
      fixture_only: agents.filter((agent) => agent.evidence.fixture_only)
        .length,
      rankable: agents.filter((agent) => agent.comparability.eligible).length,
    },
    spheres,
    agents,
    attribution_policy: {
      mode: "descriptive_bounded",
      causal_claims: false,
      rule: "Outcome links preserve recorded attribution and caveats; correlation is not presented as causation.",
    },
    representations: ["visual", "narrative", "table", "json", "explain"],
    states: [
      "loading",
      "empty",
      "partial",
      "stale",
      "offline",
      "error",
      "mixed_truth",
      "privacy",
    ],
    effects: {
      source_records_mutated: false,
      rankings_persisted: false,
      external_writes: 0,
    },
  });
}
