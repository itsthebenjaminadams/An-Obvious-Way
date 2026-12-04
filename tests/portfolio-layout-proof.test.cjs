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
  assert.match(proof, /href="\/contact\/\?project=one-page#quote-web">Discuss a fix for your site/);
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
    document:{addEventListener() {}, querySelector: s => s === '[data-fold-proof]' ? proof : null}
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
  const stages = [['before','674','722'],['after','343','391']].map(([foldStage,buttonTop,buttonBottom])=>{
    const stage = node({foldStage,buttonTop,buttonBottom});
    stage.caption = node();
    stage.querySelector = ()=>stage.caption;
    return stage;
  });
  const controls = node(), status = node(), slider = node(), label = node(), resize = node(), proof = node();
  const fitChoices = ['before','after'].map(foldFit=>node({foldFit}));
  const group = node(); group.hidden = true; group.querySelectorAll = ()=>fitChoices;
  slider.min = '300'; slider.max = '820'; slider.value = '537';
  resize.querySelector = s => ({'input[type="range"]':slider,'[data-fold-height-label]':label,'[data-fold-fit-points]':group})[s];
  resize.querySelectorAll = ()=>presets;
  proof.classList = {add(){}};
  proof.querySelector = s => ({'.fold-proof-switch': controls, '.fold-proof-status': status, '[data-fold-resize]': resize})[s];
  proof.querySelectorAll = s => s === '[data-fold-select]' ? choices : stages;
  const history = {
    state:{otherWidget:true},
    replaceState(state, unused, url) { assert.equal(url, undefined); this.state = state; }
  };
  const navigation = {type:'navigate'};
  const window = {history, performance:{getEntriesByType:()=>[navigation]}, location:{hash:''}, addEventListener(){}};
  function activate() {
    vm.runInNewContext(read('assets/portfolio-storefront.js'), {
      window, document:{addEventListener(){}, querySelector: s => s === '[data-fold-proof]' ? proof : null}
    });
  }
  activate();
  assert.equal(history.state.aowLaptopComparison, undefined);
  assert.equal(group.hidden, false);
  assert.deepEqual(fitChoices.map(b => b.textContent), ['Before fits at 722 px', 'After fits at 391 px']);
  fitChoices[0].bindings.click();
  assert.equal(slider.value, '722');
  assert.equal(stages[0].dataset.foldVisibility, 'full');
  assert.deepEqual(fitChoices.map(b=>b.attributes['aria-pressed']), ['true','false']);
  fitChoices[1].bindings.click();
  assert.equal(slider.value, '391');
  assert.equal(stages[1].dataset.foldVisibility, 'full');
  assert.deepEqual(fitChoices.map(b=>b.attributes['aria-pressed']), ['false','true']);
  presets[1].bindings.click();
  assert.match(stages[1].caption.textContent, /194 px above.*Whole button visible/);
  choices[0].bindings.click();
  assert.match(status.textContent, /^Before: 537 px window.*137 px below/);
  presets[2].bindings.click();
  assert.match(stages[0].caption.textContent, /86 px above/);
  choices[1].bindings.click();
  assert.match(slider.attributes['aria-valuetext'], /^760 pixels.*417 px above/);
  slider.value = '343';
  slider.bindings.input();
  assert.equal(stages[1].dataset.foldVisibility,'hidden');
  assert.match(stages[1].caption.textContent,/right at the bottom edge/);
  assert.equal(status.textContent, '');
  assert(presets.every(p=>p.attributes['aria-pressed'] === 'false'));
  assert.equal(proof.style['--viewport-bottom'],stages[1].style['--button-top']);
  for (const [height, state, pct] of [[344,'partial',`${1/48*100}%`],[367,'partial','50%'],[390,'partial',`${47/48*100}%`],[391,'full','100%']]) {
    slider.value = String(height);
    slider.bindings.input();
    assert.equal(stages[1].dataset.foldVisibility,state);
    assert.equal(stages[1].style['--button-visible'],pct);
    assert.match(slider.attributes['aria-valuetext'],state === 'full' ? /Whole button visible/ : /Partly visible.*Scroll/);
  }
  choices[0].bindings.click();
  assert.equal(stages[0].dataset.foldVisibility,'hidden');
  slider.value = '721';
  slider.bindings.input();
  assert.match(stages[0].caption.textContent,/47 of 48 px/);
  slider.value = '722';
  slider.bindings.input();
  assert.equal(stages[0].dataset.foldVisibility,'full');
  slider.bindings.change();
  assert.equal(history.state.aowLaptopComparison.layout, 'before');
  assert.equal(history.state.aowLaptopComparison.height, 722);
  assert.equal(history.state.otherWidget, true);
  slider.value = '537';
  navigation.type = 'back_forward';
  activate();
  assert.equal(slider.value, '722');
  assert.equal(choices[0].attributes['aria-pressed'], 'true');
  assert.equal(label.textContent, '722 px');
  history.state.aowLaptopComparison.height = 999;
  slider.value = '537';
  activate();
  assert.equal(slider.value, '537');
  assert.equal(choices[1].attributes['aria-pressed'], 'true');
});

test('shared proof uses a dedicated local copy control and leaves the native link path alone', () => {
  const portfolio = read('portfolio/index.html');
  assert.match(portfolio, /portfolio-storefront\.js\?v=15/);
  assert.match(portfolio, /<div class="section-share" data-fold-share hidden>/);
  assert.match(portfolio, /<input id="fold-share-url" type="url" readonly data-fold-share-url>/);
  assert.match(portfolio, /href="\/contact\/\?project=one-page#quote-web">Discuss a fix for your site/);
});

test('phone proof carries one-page scope, while the general quote link stays unscoped', () => {
  const portfolio = readFileSync(join(__dirname, '../public/portfolio/index.html'), 'utf8');
  assert.match(portfolio, /href="\/contact\/\?project=one-page#quote-web">Discuss a mobile fix for your site/);
  assert.match(portfolio, /href="\/contact\/#quote-web">Get a quote for your site/);
});
