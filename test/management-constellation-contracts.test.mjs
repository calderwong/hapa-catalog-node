import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const schemaNames = [
  'hapa.management-perspective.v1',
  'hapa.operational-card.v1',
  'hapa.management-sphere-assignment.v1',
  'hapa.management-work-graph.v1',
  'hapa.management-node-lattice.v1',
  'hapa.management-context.v1',
  'hapa.retail-performance-metric.v1'
];

test('Management Constellation schemas are draft 2020-12 contracts with stable Hapa ids', () => {
  for (const name of schemaNames) {
    const schema = readJson(`docs/contracts/${name}.schema.json`);
    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.equal(schema.$id, `https://hapa.local/contracts/${name}.schema.json`);
    assert.equal(schema.type, 'object');
    assert.equal(schema.additionalProperties, false);
  }
});

test('four perspectives are presentation-only and expose fields, metrics, actions, focus, and URL state', () => {
  const example = readJson('docs/contracts/examples/hapa.management-perspectives.v1.example.json');
  assert.deepEqual(example.perspectives.map(item => item.perspective).sort(), ['agent', 'evidence', 'executive', 'operator']);
  for (const perspective of example.perspectives) {
    assert.equal(perspective.contract, 'hapa.management-perspective.v1');
    assert.equal(perspective.presentation_only, true);
    assert.equal(perspective.mutates_truth, false);
    assert.equal(perspective.mutates_authority, false);
    assert.ok(perspective.visible_fields.length >= 10);
    assert.ok(perspective.default_metrics.length >= 3);
    assert.ok(perspective.available_actions.length >= 4);
    assert.match(perspective.keyboard.url_state, new RegExp(`perspective=${perspective.perspective}`));
  }
});

test('universal operational Card keeps canonical granularity and redundant state truth', () => {
  const schema = readJson('docs/contracts/hapa.operational-card.v1.schema.json');
  assert.deepEqual(schema.properties.granularity.enum, ['chip', 'mini', 'standard', 'detail', 'hero']);
  assert.ok(schema.properties.presentation_context.enum.includes('panorama'));
  for (const field of ['id', 'object_kind', 'card_type', 'state', 'state_label', 'state_icon', 'priority', 'owner', 'provenance', 'authority', 'next_action', 'data_ref', 'updated_at']) {
    assert.ok(schema.required.includes(field), `${field} must be required`);
  }
  assert.equal(schema.properties.authority.properties.implicit_writes.const, 0);
});

test('sphere assignment separates actor type and role and preserves coverage and escalation lineage', () => {
  const schema = readJson('docs/contracts/hapa.management-sphere-assignment.v1.schema.json');
  const assignment = schema.properties.assignments.items.properties;
  assert.deepEqual(assignment.actor_type.enum, ['human', 'ai', 'council', 'reviewer']);
  assert.deepEqual(assignment.role.enum, ['accountable', 'consulted', 'reviewer', 'evaluator']);
  assert.ok(schema.properties.sphere.properties.selectors.items.properties.dimension.enum.includes('geography'));
  assert.ok(schema.properties.sphere.properties.selectors.items.properties.dimension.enum.includes('brand'));
  assert.ok(schema.properties.sphere.properties.selectors.items.properties.dimension.enum.includes('operation'));
  assert.deepEqual(schema.properties.coverage.properties.state.enum, ['covered', 'gap', 'overlap', 'overloaded', 'handing_off', 'degraded']);
  assert.equal(assignment.review_policy.properties.project_blocker.const, false);
  assert.equal(schema.properties.escalation.properties.preserve_prior_owner.const, true);
  assert.equal(schema.properties.escalation.properties.preserve_evidence.const, true);
  assert.equal(schema.properties.escalation.properties.preserve_decision_lineage.const, true);
});

test('work graph covers the full loop and explicit exception paths from one stable payload', () => {
  const example = readJson('docs/contracts/examples/hapa.management-work-graph.v1.example.json');
  assert.deepEqual([...new Set(example.nodes.map(node => node.stage))].sort(), ['acknowledgement', 'action', 'allocation', 'analysis', 'council', 'forecast', 'learning', 'outcome', 'proposal', 'signal', 'simulation']);
  for (const node of example.nodes) {
    for (const key of ['id', 'stage', 'object_ref', 'owner_assignment_ref', 'state', 'state_label', 'state_icon', 'input_refs', 'output_refs', 'deadline', 'receipt_refs', 'provenance', 'next_transition_ids']) assert.ok(Object.hasOwn(node, key), `${node.id} missing ${key}`);
  }
  const transitions = new Set(example.edges.map(edge => edge.transition));
  for (const transition of ['advance', 'exception', 'dissent', 'rollback', 'supersede', 'handoff']) assert.ok(transitions.has(transition));
  assert.deepEqual(example.render_contract.presentations.sort(), ['graph', 'json', 'table', 'timeline']);
  assert.equal(example.render_contract.same_truth_all_presentations, true);
  assert.equal(example.truth_boundary.human_gate_project_blocker, false);
});

test('node lattice contains nine modules and separates technical health from business performance', () => {
  const example = readJson('docs/contracts/examples/hapa.management-node-lattice.v1.example.json');
  assert.deepEqual(example.nodes.map(node => node.node_type).sort(), ['catalog', 'demand', 'ecommerce', 'evidence', 'governance', 'inventory', 'logistics', 'marketing', 'purchasing']);
  for (const node of example.nodes) {
    assert.ok(node.health.status);
    assert.ok(node.health.label);
    assert.ok(node.health.icon);
    assert.ok(node.business_performance.status);
    assert.ok(Array.isArray(node.business_performance.metric_refs));
    assert.ok(node.evidence_ref);
  }
  assert.ok(example.dependencies.length >= 6);
  assert.ok(example.integration_edges.length >= 1);
  assert.ok(example.integration_edges.every(edge => edge.embedded_console === false));
});

test('management context persists perspective, sphere, time, truth, selection, filters, and visible detail behavior', () => {
  const example = readJson('docs/contracts/examples/hapa.management-context.v1.example.json');
  assert.equal(example.contract, 'hapa.management-context.v1');
  for (const field of ['perspective', 'scope_refs', 'agent_refs', 'sphere_ref', 'scenario_ref', 'active_node_ids', 'time_horizon', 'truth_classes', 'selected_object_ref', 'density', 'filters']) assert.ok(example.route.serialized_fields.includes(field));
  assert.equal(example.selection_behavior.desktop_resident, true);
  assert.equal(example.selection_behavior.stacked_reveal, true);
  assert.equal(example.selection_behavior.reset_inspector_scroll, true);
  assert.equal(example.selection_behavior.keyboard_reachable, true);
  assert.equal(example.presentation_only, true);
  assert.equal(example.mutates_truth, false);
  assert.equal(example.mutates_authority, false);
  assert.match(example.route.agent_address, /^hapa:\/\//);
});

test('retail metric keeps formula, unit, grain, owner, freshness, value kinds, and full drilldown explicit', () => {
  const example = readJson('docs/contracts/examples/hapa.retail-performance-metric.v1.example.json');
  assert.equal(example.contract, 'hapa.retail-performance-metric.v1');
  assert.ok(example.formula.expression);
  assert.ok(example.unit.kind);
  assert.ok(example.grain);
  assert.ok(example.owner_ref);
  assert.ok(example.freshness.status);
  assert.deepEqual(example.values.map(value => value.kind).sort(), ['actual', 'fixture', 'forecast', 'production', 'scenario']);
  assert.deepEqual(example.drilldown, ['business_outcome', 'domain_node', 'management_sphere', 'cohort', 'object', 'owner', 'action', 'receipt', 'evidence']);
  assert.equal(example.truth_boundary.separate_value_kinds, true);
  assert.equal(example.truth_boundary.no_ui_only_claims, true);
});

test('seven golden journeys own every requested lens without a human project gate', () => {
  const document = readFileSync('docs/MANAGEMENT_CONSTELLATION_GOLDEN_JOURNEYS.md', 'utf8');
  for (let index = 1; index <= 7; index += 1) assert.match(document, new RegExp(`GJ-0${index}`));
  for (const requirement of ['UX-LENS-1', 'UX-LENS-2', 'UX-LENS-3', 'UX-LENS-4', 'NeonBlade identity', 'Accessibility and visible consequence', 'Truth, authority, and parity']) assert.match(document, new RegExp(requirement));
  assert.match(document, /None is assigned only to a Human review gate/);
});
