const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../public/assets/portfolio-storefront.js'), 'utf8');

test('Portfolio opens explicit demo links without reopening collapsed demos on history return', () => {
  const location = { hash: '#support-puzzle', href: 'https://site.example/portfolio/#support-puzzle' };
  const disclosure = { open: false };
  const scroll = [];
  const summary = {
    closest: (selector) => selector === 'details[data-portfolio-lab]' ? disclosure : null,
    scrollIntoView: (options) => scroll.push(options.block)
  };
  const events = {};
  const window = {
    location,
    requestAnimationFrame: (fn) => fn(),
    addEventListener: (type, listener) => { events[type] = listener; }
  };
  const document = {
    querySelector: () => null,
    getElementById: (id) => id === 'support-puzzle' || id === 'report-demo-title' ? summary : null,
    addEventListener: (type, listener) => { events[type] = listener; }
  };
  vm.runInNewContext(source, { window, document });
  assert.equal(disclosure.open, true);
  assert.deepEqual(scroll, ['start']);
  disclosure.open = false;
  events.pageshow?.({ persisted: true });
  assert.equal(disclosure.open, false);
  assert.deepEqual(scroll, ['start']);
  const target = { closest: () => ({ href: location.href }) };
  events.click({ button: 0, target, ctrlKey: true });
  assert.equal(disclosure.open, false);
  events.click({ button: 0, target });
  assert.equal(disclosure.open, true);
  disclosure.open = false;
  location.hash = '#report-demo-title';
  events.hashchange();
  assert.equal(disclosure.open, true);
});

test('phone comparison uses history only on Back and preserves an exact share link on a fresh visit', () => {
  const history = {
    state: { aowLaptopComparison: { layout: 'before', height: 721 } },
    replaceState(state, unused, url) { assert.equal(url, undefined); this.state = state; }
  };
  function load(type, hash) {
    const sizes = ['390','360','320','844'].map(width => ({
      id: 'phone-proof-' + width, dataset:{phoneSize:width, phoneHeight:'500', phoneBefore:'0'}
    }));
    const buttons = sizes.map(({id,dataset:{phoneSize}}) => ({
      dataset:{phoneSelect:phoneSize}, getAttribute:()=>id,
      setAttribute(k,v){assert.equal(k,'aria-pressed'); this.pressed=v;},
      addEventListener(type,fn){assert.equal(type,'click'); this.click=fn;}
    }));
    const controls = {querySelectorAll:()=>buttons, hidden:true};
    const status = {textContent:''};
    const proof = {querySelector:s=>s==='[data-phone-status]'?status:controls,querySelectorAll:()=>sizes,closest:()=>null};
    const window = {history, location:{hash}, performance:{getEntriesByType:()=>[{type}]}, requestAnimationFrame(){}, addEventListener(){}};
    const document = {querySelector:s=>s==='[data-phone-proof]'?proof:null, addEventListener(){}};
    vm.runInNewContext(source,{window,document});
    assert.equal(controls.hidden,false);
    return {buttons, active:()=>buttons.find(b=>b.pressed==='true').dataset.phoneSelect};
  }
  const first = load('navigate','#phone-proof-320');
  assert.equal(first.active(),'320');
  first.buttons[3].click();
  assert.equal(first.active(),'844');
  assert.equal(history.state.aowPhoneComparison,'844');
  assert.equal(history.state.aowLaptopComparison.height,721);
  assert.equal(load('back_forward','#phone-proof-320').active(),'844');
  assert.equal(load('reload','#phone-proof-320').active(),'320');
  history.state.aowPhoneComparison = '777';
  assert.equal(load('back_forward','#phone-proof-320').active(),'320');
});
