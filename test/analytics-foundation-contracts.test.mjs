import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const matrix = readJson('docs/contracts/examples/hapa.operating-question-matrix.v1.example.json');
const graph = readJson('docs/contracts/examples/hapa.performance-drill-graph.v1.example.json');

test('analytics foundation schemas are closed draft 2020-12 Hapa contracts', () => {
  for (const name of ['hapa.operating-question-matrix.v1', 'hapa.performance-drill-graph.v1']) {
    const schema = readJson(`docs/contracts/${name}.schema.json`);
    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.equal(schema.$id, `https://hapa.local/contracts/${name}.schema.json`);
    assert.equal(schema.type, 'object');
    assert.equal(schema.additionalProperties, false);
  }
});

test('HCAT-601 defines daily, weekly, and monthly questions for exactly four business roles', () => {
  assert.equal(matrix.contract, 'hapa.operating-question-matrix.v1');
  assert.deepEqual(matrix.roles.map(({ role }) => role).sort(), ['distributor', 'ecommerce', 'manufacturer', 'reseller']);

  const ids = new Set();
  for (const role of matrix.roles) {
    assert.deepEqual(Object.keys(role.cadences).sort(), ['daily', 'monthly', 'weekly']);
    for (const cadence of ['daily', 'weekly', 'monthly']) {
      assert.ok(role.cadences[cadence].length >= 2, `${role.role}/${cadence} needs an operating set`);
      for (const question of role.cadences[cadence]) {
        assert.equal(ids.has(question.id), false, `duplicate question id ${question.id}`);
        ids.add(question.id);
        assert.match(question.question, /\?$/);
        assert.ok(question.metric_refs.length >= 1, `${question.id} needs metrics`);
        assert.ok(question.dimensions.length >= 1, `${question.id} needs dimensions`);
        assert.deepEqual(question.drill_path_ref, { contract: 'hapa.performance-drill-graph.v1', id: 'drill:outcome-to-evidence' });
        assert.equal(question.decision.owner_role, role.role);
        assert.ok(question.decision.prompt);
        assert.ok(question.action_refs.length >= 1, `${question.id} needs governed action candidates`);
        assert.ok(question.evidence_requirements.length >= 1, `${question.id} needs evidence`);
      }
    }
  }
  assert.equal(ids.size, 24);
});

test('HCAT-601 makes shared and legitimately role-specific concepts explicit', () => {
  const shared = new Set(matrix.shared_concepts.map(({ id }) => id));
  const roleSpecific = new Map(matrix.role_specific_concepts.map(concept => [concept.id, concept.role]));
  assert.deepEqual([...shared].sort(), ['concept:evidence-freshness', 'concept:plan-versus-actual', 'concept:profitable-demand', 'concept:service-and-availability']);

  for (const role of matrix.roles) {
    assert.ok(role.shared_concept_refs.every(ref => shared.has(ref)));
    assert.ok(role.role_specific_concept_refs.every(ref => roleSpecific.get(ref) === role.role));
    const questions = Object.values(role.cadences).flat();
    assert.ok(questions.some(question => question.shared), `${role.role} must participate in shared analysis`);
    assert.ok(questions.some(question => !question.shared), `${role.role} must preserve role-specific mechanics`);
    for (const question of questions) {
      for (const ref of question.concept_refs) {
        assert.ok(shared.has(ref) || roleSpecific.get(ref) === role.role, `${question.id} crosses a role-specific boundary`);
      }
    }
  }

  assert.deepEqual(matrix.truth_boundary, {
    questions_are_decision_support: true,
    actions_require_authority_evaluation: true,
    evidence_required: true,
    implicit_writes: 0,
    shared_does_not_mean_identical: true
  });
});

test('HCAT-604 encodes the exact outcome-to-evidence descent with stable unique refs', () => {
  const expected = ['outcome', 'node', 'sphere', 'cohort', 'sku_or_operation', 'actor', 'action', 'receipt', 'evidence'];
  assert.equal(graph.contract, 'hapa.performance-drill-graph.v1');
  assert.deepEqual(graph.stage_order, expected);
  assert.deepEqual(graph.nodes.map(({ stage }) => stage), expected);
  assert.match(graph.path_ref, /^hapa:\/\/analytics\/drill\//);

  for (const key of ['id', 'stable_ref']) {
    const values = graph.nodes.map(node => node[key]);
    assert.equal(new Set(values).size, values.length, `node ${key}s must be stable and unique`);
  }
  assert.ok(graph.nodes.every(node => node.stable_ref.startsWith('hapa://')));
  assert.ok(graph.nodes.every(node => node.dossier_ref?.contract === 'hapa.dossier.v1'));
});

test('HCAT-604 every forward drill edge has a reverse edge and supports complete traversal', () => {
  const byId = new Map(graph.nodes.map(node => [node.id, node]));
  const forward = graph.edges.filter(edge => edge.direction === 'forward');
  const reverse = graph.edges.filter(edge => edge.direction === 'reverse');
  assert.equal(forward.length, graph.stage_order.length - 1);
  assert.equal(reverse.length, graph.stage_order.length - 1);

  for (const edge of forward) {
    assert.ok(byId.has(edge.from));
    assert.ok(byId.has(edge.to));
    assert.ok(reverse.some(candidate => candidate.from === edge.to && candidate.to === edge.from), `${edge.id} is not reversible`);
  }

  let cursor = graph.nodes[0].id;
  for (const expectedNode of graph.nodes.slice(1)) {
    const edge = forward.find(candidate => candidate.from === cursor);
    assert.equal(edge?.to, expectedNode.id);
    cursor = edge.to;
  }
  assert.equal(cursor, graph.nodes.at(-1).id);
});

test('HCAT-604 specifies breadcrumbs, history, clear, dossier, compare, and stable path copy', () => {
  assert.equal(graph.navigation.stable_refs, true);
  assert.deepEqual(graph.navigation.breadcrumbs, { pinned: true, all_levels_addressable: true, current_aria_current: true });
  assert.deepEqual(graph.navigation.history, { back: true, forward: true, preserves_branch_state: true });
  assert.deepEqual(graph.navigation.clear, { to_any_level: true, removes_descendants_only: true });
  assert.deepEqual(graph.navigation.copy_stable_path, { enabled: true, includes_node_refs: true, includes_context_fingerprint: true });
  assert.equal(graph.resident_dossier.desktop_viewport_resident, true);
  assert.equal(graph.resident_dossier.selection_updates_same_page, true);
  assert.equal(graph.resident_dossier.mobile_auto_reveal, true);
  assert.deepEqual(graph.comparison, { enabled: true, max_branches: 2, independent_cursors: true, shared_context: true, difference_table: true });
});

test('HCAT-604 carries the complete rendered, state, accessibility, and authority contract', () => {
  assert.deepEqual(graph.render_contract.presentations.sort(), ['explain', 'json', 'narrative', 'table', 'visual']);
  assert.equal(graph.render_contract.same_truth_all_presentations, true);
  assert.equal(graph.render_contract.provenance_xray, true);
  assert.equal(graph.render_contract.motion, 'draw_forward_rewind_back');
  assert.equal(graph.render_contract.reduced_motion, 'immediate_state_and_focus');
  assert.deepEqual(Object.keys(graph.operational_states).sort(), ['empty', 'error', 'loading', 'mixed_truth', 'offline', 'partial', 'privacy_suppressed', 'stale']);
  assert.ok(Object.values(graph.operational_states).every(state => state.message && state.recovery));
  assert.equal(graph.accessibility.keyboard_traversal, true);
  assert.equal(graph.accessibility.ordered_tree_twin, true);
  assert.equal(graph.accessibility.zoom_200_percent, true);
  assert.ok(graph.accessibility.minimum_control_px >= 38);
  assert.deepEqual(graph.truth_boundary, {
    open_action_details_without_execution: true,
    implicit_writes: 0,
    unauthorized_values_enter_dom: false,
    evidence_refs_immutable: true
  });
});

test('analytics foundation documentation names both contracts and the full drill spine', () => {
  const document = readFileSync('docs/ANALYTICS_FOUNDATION_CONTRACTS.md', 'utf8');
  assert.match(document, /hapa\.operating-question-matrix\.v1/);
  assert.match(document, /hapa\.performance-drill-graph\.v1/);
  assert.match(document, /outcome → node → sphere → cohort → SKU\/operation → actor → action → receipt → evidence/);
  assert.match(document, /Execution remains an authority-evaluated action-contract operation/);
});
