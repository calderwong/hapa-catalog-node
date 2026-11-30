const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const toast = (message) => {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  setTimeout(() => node.classList.remove('show'), 1200);
};

const skus = {
  'sku:blade': {
    title: 'NeonBlade Card',
    story: 'Core lifecycle SKU at market parity with 100 eligible source units and 35.8% current landed margin.',
    history: 'NeonBlade · observed 110 → 115 → 120',
    historyLabel: 'NeonBlade price history rose from 110 to 120; MAP 100; market signals 118 and 122',
    price: ['$120 / $120', '$100', 'Protocol Direct', '100', '$77', '35.8%', 'Core'],
    ladder: ['$100', '$120', '$118–122'],
    gate: ['$100 minimum', 'ALLOWED', 'US · marketplace · reprice yes'],
    sources: [
      ['PROTOCOL DIRECT', '100 units · $77 landed', '7d · rights allowed · fresh'],
      ['PARTNER SUPPLY', '50 units · $77 landed', '7d · rights review · fresh'],
    ],
    currentMeta: '35.8% margin · 100 available',
    scenario: 'scenario:blade-up',
    cells: ['cell:sku:blade:price', 'cell:sku:blade:margin', 'cell:sku:blade:rights', 'cell:rec:blade'],
  },
  'sku:avatar': {
    title: 'Avatar Builder Card',
    story: 'Growth SKU is under market, below MAP, under rights review, and has zero eligible source units.',
    history: 'Avatar · observed 86 → 88 → 90',
    historyLabel: 'Avatar price history rose from 86 to 90; MAP 95; market signals 100 and 110',
    price: ['$90 / $105', '$95', 'None eligible', '0', 'Unavailable', 'Unavailable', 'Growth'],
    ladder: ['$95', '$90', '$100–110'],
    gate: ['$95 minimum', 'REVIEW', 'US · marketplace · reprice no'],
    sources: [
      ['PROTOCOL DIRECT', '0 eligible · landed unavailable', '14d · out of stock · fresh'],
      ['PARTNER SUPPLY', '100 units · $60 landed', '9d · rights review · fresh'],
    ],
    currentMeta: 'margin unavailable · 0 eligible',
    scenario: 'scenario:avatar-source',
    cells: ['cell:sku:avatar:price', 'cell:sku:avatar:margin', 'cell:sku:avatar:rights', 'cell:rec:avatar'],
  },
};

const scenarios = {
  'scenario:blade-up': {
    sku: 'sku:blade', status: 'PASS', ghost: 'NeonBlade · $125',
    impact: '38.4% margin · 100 available · demand −4%', gate: ['PASS', 'MAP + rights + source'],
    text: '$125 · Protocol Direct<br>PASS · reversible · simulate<br>Demand −4% · cannibalization 10%',
    assumptions: 'Demand elasticity −0.8<br>No competitor response<br>Evidence fresh · age 30s',
    rec: 'Reprice NeonBlade to $125',
    rationale: 'Restore parity and improve landed margin. Assumes demand elasticity −0.8 and no competitor response.',
  },
  'scenario:blade-below-map': {
    sku: 'sku:blade', status: 'STOP', ghost: 'NeonBlade · $90',
    impact: '14.4% margin · 100 available · demand +20%', gate: ['STOP', 'below MAP $100'],
    text: '$90 · Protocol Direct<br>STOP · below MAP · simulate<br>Demand +20% · cannibalization 15%',
    assumptions: 'Temporary price test<br>MAP evidence fresh · age 30s',
    rec: 'Do not stage below-MAP price',
    rationale: 'The reversible scenario remains visible, but the MAP gate prevents recommendation staging.',
  },
  'scenario:avatar-source': {
    sku: 'sku:avatar', status: 'STOP', ghost: 'Avatar · $105',
    impact: '42.9% margin · 100 partner units · demand +10%', gate: ['STOP', 'rights gate + source blocked'],
    text: '$105 · Partner Supply<br>STOP · rights review · recommend<br>Demand +10% · cannibalization 30%',
    assumptions: 'Partner rights become allowed<br>Evidence fresh · age 30s',
    rec: 'Review Avatar source rights',
    rationale: 'Resolve source rights and availability before any source-change recommendation can execute.',
  },
};

let activeSku = 'sku:blade';
let activeScenario = 'scenario:blade-up';

function renderSku(id, focus = false) {
  activeSku = id;
  const data = skus[id];
  $$('[data-sku]').forEach((node) => node.classList.toggle('selected', node.dataset.sku === id));
  $('#title').textContent = data.title;
  $('#story').textContent = data.story;
  $('#historyTitle').textContent = data.history;
  $('.history svg').setAttribute('aria-label', data.historyLabel);
  ['dprice', 'dmap', 'dsource', 'davailable', 'dlanded', 'dmargin', 'dlifecycle']
    .forEach((key, index) => { $(`#${key}`).textContent = data.price[index]; });
  ['mapPrice', 'ourPrice', 'marketPrice']
    .forEach((key, index) => { $(`#${key}`).textContent = data.ladder[index]; });
  ['mapGate', 'rightsGate', 'rightsScope']
    .forEach((key, index) => { $(`#${key}`).textContent = data.gate[index]; });
  ['A', 'B'].forEach((letter, index) => {
    $(`#source${letter}Title`).textContent = data.sources[index][0];
    $(`#source${letter}Value`).textContent = data.sources[index][1];
    $(`#source${letter}Meta`).textContent = data.sources[index][2];
  });
  $('#gateStatus').textContent = `${data.title.split(' ')[0]} · ${data.gate[1].toLowerCase()}`;
  selectScenario(data.scenario, false, true);
  toast(`${data.title} synchronized across quadrant, price, source, rights, scenario, gaps, and evidence`);
  if (focus) $(`.skuRail [data-sku="${id}"]`).focus();
}

function selectScenario(id, announce = true, fromSku = false) {
  const data = scenarios[id];
  if (!fromSku && data.sku !== activeSku) {
    activeSku = data.sku;
    renderSku(data.sku, false);
  }
  activeScenario = id;
  $$('[data-scenario]').forEach((node) => node.classList.toggle('selected', node.dataset.scenario === id));
  $('#currentGhost').textContent = `${skus[data.sku].title.split(' Card')[0]} · ${skus[data.sku].price[0].split(' /')[0]}`;
  $('#currentGhostMeta').textContent = skus[data.sku].currentMeta;
  $('#ghostTitle').textContent = data.ghost;
  $('#ghostImpact').textContent = data.impact;
  $('#ghostGate').toggleAttribute('data-good', data.status === 'PASS');
  $('#ghostGate').toggleAttribute('data-risk', data.status === 'STOP');
  $('#ghostGate').querySelector('b').textContent = data.gate[0];
  $('#ghostGate').querySelector('small').textContent = data.gate[1];
  $('#status').textContent = data.status;
  $('#status').style.color = data.status === 'PASS' ? 'var(--green)' : 'var(--pink)';
  $('#scenarioText').innerHTML = data.text;
  $('#assumptions').innerHTML = data.assumptions;
  $('#recTitle').textContent = data.rec;
  $('#recRationale').textContent = data.rationale;
  $('#cells').innerHTML = [...skus[data.sku].cells.slice(0, 3), `cell:${id}`, skus[data.sku].cells[3]].join('<br>');
  if (announce) toast(`${data.ghost} simulated · ${data.gate.join(' · ')} · reversible`);
}

const skuButtons = $$('.skuRail [data-sku]');
$$('[data-sku]').forEach((node) => { node.onclick = () => renderSku(node.dataset.sku); });
skuButtons.forEach((button, index) => {
  button.onkeydown = (event) => {
    if (event.key === 'ArrowRight') renderSku(skuButtons[Math.min(index + 1, skuButtons.length - 1)].dataset.sku, true);
    if (event.key === 'ArrowLeft') renderSku(skuButtons[Math.max(index - 1, 0)].dataset.sku, true);
  };
});
$$('[data-scenario]').forEach((node) => { node.onclick = () => selectScenario(node.dataset.scenario); });
$('#sources').onclick = () => toast('Protocol and partner sources compared by landed cost, availability, lead time, rights, and freshness');
let filtered = false;
$('#filters').onclick = () => {
  filtered = !filtered;
  $('#filters').textContent = `Filters: ${filtered ? 'rights allowed' : 'all'}`;
  toast(filtered ? 'Rights-review and blocked sources remain visible as excluded' : 'All lifecycle and rights states restored');
};
const stage = () => toast(scenarios[activeScenario].status === 'PASS'
  ? 'Recommendation staged locally · execution authority none'
  : 'Scenario blocked · no recommendation staged');
$('#stage').onclick = stage;
$('#recommend').onclick = stage;
$('#reset').onclick = () => {
  renderSku('sku:blade');
  toast('Scenario reset to current source and governed $125 preview');
};
$('#evidence').onclick = () => toast('Exact market, MAP, rights, source, and freshness receipts opened');
$('#preview').onclick = () => toast('Source consequences previewed · inventory and rights remain unmutated');
const dialog = $('#stateDialog');
$('#states').onclick = () => dialog.showModal();
$('#close').onclick = () => { dialog.close(); $('#states').focus(); };
const faces = {
  visual: '<p><b>Visual Assortment Forge active.</b> SKU, price, source, rights, scenario, recommendation, and evidence share exact identities.</p>',
  narrative: '<p><b>Narrative.</b> NeonBlade is at market parity with 35.8% landed margin and 100 eligible units. A reversible $125 scenario raises margin to 38.4% and passes MAP/rights/source gates. Avatar is under market but blocked by rights and availability.</p>',
  table: '<table><tr><th>SKU</th><th>Price</th><th>Market</th><th>MAP</th><th>Source</th><th>Available</th><th>Margin</th><th>Rights</th><th>Lifecycle</th></tr><tr><td>NeonBlade</td><td>$120</td><td>$120</td><td>$100</td><td>Protocol</td><td>100</td><td>35.8%</td><td>Allowed</td><td>Core</td></tr><tr><td>Avatar</td><td>$90</td><td>$105</td><td>$95</td><td>None</td><td>0</td><td>Unavailable</td><td>Review</td><td>Growth</td></tr></table>',
  json: '<pre>{"skus":2,"price_risks":1,"rights_blocks":1,"source_gaps":1,"assortment_gaps":2,"cannibalization_risks":1,"scenarios":3,"executable_scenarios":1,"execution_authority":"none","writes":0}</pre>',
  explain: '<p><b>Explain.</b> Price parity compares current price to sourced market median. Landed margin uses the cheapest eligible allowed source. Scenarios cannot pass below MAP, outside rights, or without source availability. Recommendations retain assumptions, reversibility, authority, and freshness.</p>',
};
$$('[data-face]').forEach((button) => {
  button.onclick = () => {
    $$('[data-face]').forEach((node) => node.setAttribute('aria-selected', 'false'));
    button.setAttribute('aria-selected', 'true');
    $('#twin').innerHTML = faces[button.dataset.face];
  };
});
renderSku('sku:blade');
window.__assortmentProof = {
  contract_id: 'hapa.analytics-pricing-assortment-sourcing.v1', skus: 2, scenarios: 3,
  executable: 1, rights_blocks: 1, source_gaps: 1, faces: 5, states: 8,
  execution_authority: 'none', operational_writes: 0, external_writes: 0,
};
