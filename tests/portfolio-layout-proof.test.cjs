const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const read = p => readFileSync(join(__dirname, '../public', p), 'utf8');

test('Homepage links to an interactive real proof without making the quote action a demo', () => {
  const home = read('index.html');
  assert.match(home, /href="\/contact\/#quote-choices">Request a quote/);
  assert.match(home, /class="text-link hero-proof-link" href="\/portfolio\/#short-laptop-proof"/);
  const portfolio = read('portfolio/index.html');
  const proof = portfolio.slice(portfolio.indexOf('id="short-laptop-proof"'), portfolio.indexOf('id="recovery-proof"'));
  assert.match(proof, /class="fold-proof-switch"[^>]* hidden/);
  assert.match(proof, /data-fold-stage="before"[^>]*>\s*<dt>Before · Button starts at 674 px/);
  assert.match(proof, /data-fold-stage="after"[^>]*>\s*<dt>After · Button starts at 343 px/);
  assert.match(proof, /href="\/contact\/#quote-web">Discuss a fix for your site/);
  assert.doesNotMatch(proof, /mailto:/);
});

test('Switch updates both the visible diagram and accessible state; can be reversed', () => {
  const bindings = [];
  const buttons = ['before','after'].map(foldSelect => ({
    dataset: {foldSelect}, setAttribute(name, value) { assert.equal(name,'aria-pressed'); this.pressed = value; },
    addEventListener(name, handler) { assert.equal(name,'click'); bindings.push(handler); }
  }));
  const stages = ['before','after'].map(foldStage => ({dataset:{foldStage}, hidden:false}));
  const controls = {hidden:true};
  const status = {textContent:''};
  const proof = {
    querySelector: s => ({'.fold-proof-switch': controls, '.fold-proof-status': status})[s],
    querySelectorAll: s => s === '[data-fold-select]' ? buttons : stages,
    classList: {add: s => assert.equal(s,'is-interactive')}
  };
  vm.runInNewContext(read('assets/portfolio-storefront.js'), {
    window:{location:{hash:''}, addEventListener() {}},
    document:{addEventListener() {}, querySelector: () => proof}
  });
  assert.equal(controls.hidden,false);
  for (const index of [1,0,1]) {
    bindings[index]();
    assert.deepEqual(buttons.map(b => b.pressed), index === 0 ? ['true','false'] : ['false','true']);
    assert.deepEqual(stages.map(b => b.hidden), index === 0 ? [false,true] : [true,false]);
    assert.match(status.textContent, index === 0 ? /^Before:/ : /^After:/);
  }
});

test('Measured window model holds the height when changing layouts and handles exact edge', () => {
  const node = dataset => ({dataset, hidden:false, textContent:'', bindings:{}, attributes:{},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, fn) { this.bindings[name] = fn; },
    style: {setProperty(name,value) { this[name] = value; }}
  });
  const presets = ['420','537','760'].map(foldHeight=>node({foldHeight}));
  const choices = ['before','after'].map(foldSelect=>node({foldSelect}));
  const stages = [['before','674'],['after','343']].map(([foldStage,buttonTop])=>{
    const stage = node({foldStage,buttonTop});
    stage.caption = node();
    stage.querySelector = ()=>stage.caption;
    return stage;
  });
  const controls = node(), status = node(), slider = node(), label = node(), resize = node(), proof = node();
  slider.value = '537';
  resize.querySelector = s => s === 'input[type="range"]' ? slider : label;
  resize.querySelectorAll = ()=>presets;
  proof.classList = {add(){}};
  proof.querySelector = s => ({'.fold-proof-switch': controls, '.fold-proof-status': status, '[data-fold-resize]': resize})[s];
  proof.querySelectorAll = s => s === '[data-fold-select]' ? choices : stages;
  vm.runInNewContext(read('assets/portfolio-storefront.js'), {
    window:{location:{hash:''}, addEventListener() {}},
    document:{addEventListener() {}, querySelector: () => proof}
  });
  assert.match(stages[1].caption.textContent, /194 px above.*Whole button visible/);
  choices[0].bindings.click();
  assert.match(status.textContent, /^Before: 537 px window.*137 px below/);
  presets[2].bindings.click();
  assert.match(stages[0].caption.textContent, /86 px above/);
  choices[1].bindings.click();
  assert.match(slider.attributes['aria-valuetext'], /^760 pixels.*417 px above/);
  slider.value = '343';
  slider.bindings.input();
  assert.equal(stages[1].dataset.foldVisibility,'edge');
  assert.match(stages[1].caption.textContent,/right at the bottom edge/);
  assert.equal(status.textContent, '');
  assert(presets.every(p=>p.attributes['aria-pressed'] === 'false'));
  assert.equal(proof.style['--viewport-bottom'],stages[1].style['--button-top']);
});

test('shared proof uses a dedicated local copy control and leaves the native link path alone', () => {
  const portfolio = read('portfolio/index.html');
  assert.match(portfolio, /portfolio-storefront\.js\?v=5/);
  assert.match(portfolio, /<div class="section-share" data-fold-share hidden>/);
  assert.match(portfolio, /<input id="fold-share-url" type="url" readonly data-fold-share-url>/);
  assert.match(portfolio, /href="\/contact\/#quote-web">Discuss a fix for your site/);
});
