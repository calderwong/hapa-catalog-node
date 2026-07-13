const scalar = true;
const provenance = Object.freeze({
  truth_class: scalar,
  source_id: scalar,
  source_label: scalar,
  source_version: scalar,
  observed_at: scalar,
  evidence_ref: scalar
});
const media = Object.freeze({
  id: scalar,
  kind: scalar,
  role: scalar,
  label: scalar,
  public_url: scalar,
  width: scalar,
  height: scalar,
  alt: scalar,
  readiness: scalar,
  provenance
});
const relationship = Object.freeze({
  id: scalar,
  type: scalar,
  direction: scalar,
  target_id: scalar,
  target_label: scalar,
  confidence: scalar,
  truth_class: scalar,
  evidence_ref: scalar,
  unresolved: scalar
});
const card = Object.freeze({
  id: scalar,
  slug: scalar,
  title: scalar,
  subtitle: scalar,
  description: scalar,
  card_type: scalar,
  universe: scalar,
  taxonomy: { kind: scalar, family: scalar, facets: { $items: scalar } },
  state: scalar,
  edition: scalar,
  rarity: scalar,
  price: { amount: scalar, currency: scalar, state: scalar, label: scalar },
  eligibility: { state: scalar, reasons: { $items: scalar }, evidence_ref: scalar },
  media: { $items: media },
  relationships: { $items: relationship },
  provenance
});
const composition = Object.freeze({
  id: scalar,
  title: scalar,
  revision: scalar,
  state: scalar,
  capacity: scalar,
  slots: { $items: { id: scalar, role: scalar, state: scalar, card } },
  conflicts: { $items: { code: scalar, message: scalar, card_id: scalar, slot_id: scalar } },
  provenance
});

export const BUYER_PROJECTION_SURFACES = Object.freeze([
  'products', 'media', 'relationships', 'history', 'search', 'compare',
  'deck', 'equip', 'events', 'errors', 'screenshots', 'static_exports', 'board_evidence'
]);

export const BUYER_SURFACE_ALLOWLISTS = Object.freeze({
  products: { items: { $items: card }, total: scalar, cursor: scalar, truth_class: scalar },
  media: { card_id: scalar, assets: { $items: media }, truth_class: scalar },
  relationships: { card_id: scalar, edges: { $items: relationship }, truth_class: scalar },
  history: { card_id: scalar, events: { $items: { id: scalar, sequence: scalar, event_type: scalar, occurred_at: scalar, summary: scalar, before_ref: scalar, after_ref: scalar, truth_class: scalar, evidence_ref: scalar } }, truth_class: scalar },
  search: { query: scalar, filters: { $items: { key: scalar, value: scalar, label: scalar } }, results: { $items: card }, total: scalar, cursor: scalar, truth_class: scalar },
  compare: { cards: { $items: card }, dimensions: { $items: { key: scalar, label: scalar, values: { $items: { card_id: scalar, value: scalar, truth_class: scalar } } } }, truth_class: scalar },
  deck: { deck: composition, recommendations: { $items: { card, reason: scalar, confidence: scalar, truth_class: scalar } }, truth_class: scalar },
  equip: { avatar: card, loadout: composition, compatibility: { $items: { card_id: scalar, slot_id: scalar, state: scalar, reasons: { $items: scalar }, truth_class: scalar } }, truth_class: scalar },
  events: { events: { $items: { id: scalar, event_type: scalar, aggregate_id: scalar, aggregate_sequence: scalar, occurred_at: scalar, summary: scalar, truth_class: scalar, sanitization_class: scalar } }, cursor: scalar, truth_class: scalar },
  errors: { ok: scalar, error: { code: scalar, message: scalar, retryable: scalar, correlation_id: scalar }, truth_class: scalar },
  screenshots: { captures: { $items: { id: scalar, surface: scalar, label: scalar, viewport: { width: scalar, height: scalar }, state: scalar, truth_class: scalar, checksum: scalar } }, truth_class: scalar },
  static_exports: { schema_version: scalar, generated_at: scalar, products: { $items: card }, navigation: { $items: { id: scalar, label: scalar, href: scalar, count: scalar } }, truth_class: scalar, checksum: scalar },
  board_evidence: { task_id: scalar, summary: scalar, truth_class: scalar, checks: { $items: { label: scalar, result: scalar, evidence_ref: scalar } }, external_writes: scalar, source_mutation: scalar }
});

const forbiddenKey = /(?:bearer|authorization|token|secret|password|private|journal|note|prompt|raw[_-]?(?:source|body|payload)|source[_-]?path|absolute[_-]?path|email|contact|payment)/i;
const forbiddenValue = /(?:\bBearer\s+[A-Za-z0-9._~+/=-]{6,}|\/Users\/|\/[A-Za-z0-9._-]+\/(?:home|private|Volumes)\/|[A-Za-z]:\\|file:\/\/|-----BEGIN [A-Z ]*PRIVATE KEY-----)/i;

function project(value, rule) {
  if (rule === true) return isSafeScalar(value) ? value : undefined;
  if (!rule || value === null || typeof value !== 'object') return undefined;
  if ('$items' in rule) {
    if (!Array.isArray(value)) return undefined;
    return value.map(item => project(item, rule.$items)).filter(item => item !== undefined);
  }
  if (Array.isArray(value)) return undefined;
  const output = {};
  for (const [key, childRule] of Object.entries(rule)) {
    if (!Object.hasOwn(value, key)) continue;
    const child = project(value[key], childRule);
    if (child !== undefined) output[key] = child;
  }
  return output;
}

function isSafeScalar(value) {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value);
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

export function scanBuyerProjection(value, path = '') {
  const findings = [];
  const visit = (node, at) => {
    if (Array.isArray(node)) return node.forEach((child, index) => visit(child, `${at}/${index}`));
    if (node && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) {
        const childPath = `${at}/${key}`;
        if (forbiddenKey.test(key)) findings.push({ code: 'forbidden_key', path: childPath });
        visit(child, childPath);
      }
      return;
    }
    if (typeof node === 'string' && forbiddenValue.test(node)) findings.push({ code: 'forbidden_value', path: at });
  };
  visit(value, path);
  return findings;
}

export function projectBuyerSurface(surface, input) {
  const rule = BUYER_SURFACE_ALLOWLISTS[surface];
  if (!rule) throw new Error(`Unsupported buyer projection surface: ${surface}`);
  const output = project(input, rule) ?? {};
  const findings = scanBuyerProjection(output);
  if (findings.length) throw new Error(`Buyer projection safety violation: ${findings.map(item => item.code).join(',')}`);
  return deepFreeze(output);
}

export function verifyBuyerSurface(surface, input) {
  const projected = projectBuyerSurface(surface, input);
  return Object.freeze({
    ok: true,
    surface,
    projection: projected,
    findings: Object.freeze([]),
    policy: 'recursive_closed_allowlist',
    external_writes: 0
  });
}
