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
    querySelector: s => s === '.fold-proof-switch' ? controls : status,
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
