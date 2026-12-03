const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const page = name => readFileSync(join(__dirname, '../public', name, 'index.html'), 'utf8');
test('customers can go from Services to project handoff guidance to the real case study without a script', () => {
  assert.match(page('services'), /<a class="text-link" href="\/about\/#handoff-check">See what a project handoff includes/);
  const about = page('about');
  assert.match(about, /<h2 id="how-we-work">/);
  const handoff = about.match(/<details>\s*<summary><strong>Understand the handoff\.<\/strong>[\s\S]*?<\/details>/)?.[0];
  assert.ok(handoff, 'Handoff stays a native disclosure');
  assert.match(handoff, /<h3 id="handoff-check" tabindex="-1">Know how to check the result<\/h3>/);
  assert.match(handoff, /<a class="text-link" href="\/portfolio\/#live-quote-proof">Try a real website check/);
  assert.match(page('portfolio'), /id="live-quote-proof"/);
});

test('the exact handoff fragment opens its disclosure without stealing focus or overriding cached history', () => {
  const { runInNewContext } = require('node:vm');
  const source = readFileSync(join(__dirname, '../public/assets/about-process.js'), 'utf8');
  assert.match(page('about'), /<script src="\/assets\/about-process\.js\?v=4" defer><\/script>/);

  const start = hash => {
    const listeners = {};
    const disclosure = { open: false };
    const window = { location: { hash }, addEventListener(name, handler) { listeners[name] = handler; } };
    const target = {
      closest: selector => selector === 'details' ? disclosure : null,
      focus: () => assert.fail('Use native fragment focus, not scripted focus'),
      scrollIntoView: () => assert.fail('Use native fragment scrolling')
    };
    const document = { getElementById: id => id === 'handoff-check' ? target : null };
    runInNewContext(source, { document, window });
    return { disclosure, window, listeners };
  };

  for (const hash of ['', '#how-we-work']) assert.equal(start(hash).disclosure.open, false);
  const current = start('#handoff-check');
  assert.equal(current.disclosure.open, true);
  current.disclosure.open = false;
  assert.deepEqual(Object.keys(current.listeners), ['hashchange']);
  current.window.location.hash = '#how-we-work';
  current.listeners.hashchange();
  assert.equal(current.disclosure.open, false);
  current.window.location.hash = '#handoff-check';
  current.listeners.hashchange();
  assert.equal(current.disclosure.open, true);
});

test('worksheet controls are local, script-gated, and do not replace the checklist', () => {
  const about = page('about');
  assert.match(about, /about-process\.css\?v=4/);
  const fieldset = about.match(/<fieldset class="handoff-checklist"[\s\S]+?<\/fieldset>/)?.[0];
  assert.ok(fieldset);
  assert.match(fieldset,/type="button" data-handoff-download[^>]* hidden>Download worksheet/);
  assert.match(fieldset,/type="button" data-handoff-reset hidden>Reset checks/);
  assert.match(fieldset, /data-handoff-text-toggle aria-expanded="false" aria-controls="handoff-worksheet-text-panel"[^>]* hidden>/);
  assert.match(fieldset, /id="handoff-worksheet-text-panel" hidden>/);
  assert.match(fieldset, /id="handoff-worksheet-text"[^>]* readonly/);
  assert.equal(fieldset.match(/type="checkbox"/g).length,3);
  assert.doesNotMatch(fieldset,/type="submit"|mailto:|formaction=/);
});

test('the handoff gives buyers an actionable check and exact native example for each service', () => {
  const about = page('about');
  const portfolio = page('portfolio');
  const examples = about.match(/<dl class="handoff-examples"[\s\S]*?<\/dl>/)?.[0];
  assert.ok(examples);
  for (const [label, rule, id] of [
    ['Tech support', 'diagnostic only', 'support-puzzle'],
    ['Website', 'on a phone', 'live-quote-proof'],
    ['Workflow automation', 'known totals', 'worked-report'],
  ]) {
    assert.match(examples, new RegExp('<dt>' + label + '<\\/dt><dd>[^<]*' + rule + '[^<]*<a class="text-link" href="/portfolio/#' + id + '"', 'i'));
    assert.ok(portfolio.includes('id="' + id + '"'));
  }
  assert.doesNotMatch(examples, /mailto:|target="_blank"|<button/);
});
