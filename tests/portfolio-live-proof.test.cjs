const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const page = path => readFileSync(join(__dirname, '../public', path, 'index.html'), 'utf8');

test('live portfolio walkthrough starts at the Contact chooser, not an email app', () => {
  const portfolio = page('portfolio');
  const start = portfolio.indexOf('Try the quote flow yourself');
  const end = portfolio.indexOf('id="short-laptop-proof"');
  assert.ok(start > 0 && end > start);
  const proof = portfolio.slice(start, end);
  assert.match(proof, /href="\/contact\/\?from=quote-walkthrough#quote-choices">Try the live quote chooser/);
  assert.doesNotMatch(proof, /mailto:/);
  assert.match(page('contact'), /id="quote-choices" tabindex="-1"/);
  assert.match(page('contact'), /href="#quote-choices">Choose another template/);
  assert.match(portfolio, /href="\/contact\/#quote-web">Get a quote for your site/);
});

test('the clearly labeled missing-page walkthrough offers a route back to quotes before the fictional labs', () => {
  const portfolio = page('portfolio');
  const start = portfolio.indexOf('id="recovery-proof"');
  const end = portfolio.indexOf('id="example-projects"');
  assert.ok(start > 0 && end > start);
  const proof = portfolio.slice(start, end);
  assert.match(proof, /opens a real missing address/);
  assert.match(proof, /href="\/portfolio\/old-quote-demo\/">Try the missing-page recovery example/);
  assert.doesNotMatch(proof, /mailto:/);
  const recovery = readFileSync(join(__dirname, '../public/404.html'), 'utf8');
  assert.match(recovery, /href="\/contact\/#quote-choices">Request a quote/);
});

test('case-study shortcuts sit outside the closable panel and reach focusable proof before the demos', () => {
  const portfolio = page('portfolio');
  const start = portfolio.indexOf('<nav class="service-chooser" id="proof-chooser" tabindex="-1" aria-label="Explore the live case study">');
  const finish = portfolio.indexOf('</nav>', start);
  const panel = portfolio.indexOf('data-window-panel="Featured project"');
  const examples = portfolio.indexOf('id="example-projects"');
  assert.ok(start > 0 && finish > start && panel > finish && examples > panel);
  const links = [...portfolio.slice(start, finish).matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(links, ['live-quote-proof', 'short-laptop-proof', 'short-phone-proof', 'recovery-proof']);
  const proof = portfolio.slice(panel, examples);
  for (const id of links) assert.match(proof, new RegExp('<h3 id="' + id + '" tabindex="-1">'));
});


test('walkthrough offers a fixed return to the exact proof without changing regular quote entry', () => {
  const { runInNewContext } = require('node:vm');
  const contact = page('contact');
  assert.equal([...contact.matchAll(/data-quote-walkthrough-return hidden href="\/portfolio\/#live-quote-proof"/g)].length, 6);
  const source = readFileSync(join(__dirname, '../public/assets/contact-affordances.js'), 'utf8');
  for (const [search, visible] of [
    ['?from=quote-walkthrough', true],
    ['', false],
    ['?from=pricing', false],
    ['?from=quote-walkthrough&from=other', false]
  ]) {
    const links = [{ hidden: true }, { hidden: true }];
    runInNewContext(source, {
      URLSearchParams,
      document: { querySelector: () => null, querySelectorAll: selector => selector === '[data-quote-walkthrough-return]' ? links : [], addEventListener() {} },
      window: { location: { search, hash: '#quote-choices' }, addEventListener() {} }
    });
    assert.deepEqual(links.map(link => !link.hidden), [visible, visible]);
  }
});

test('short-phone proof offers four exact measured results without JavaScript', () => {
  const portfolio = page('portfolio');
  const proof = portfolio.slice(portfolio.indexOf('data-phone-proof'), portfolio.indexOf('aria-labelledby="recovery-proof"'));
  const cases = [...proof.matchAll(/data-phone-size="(\d+)" data-phone-height="(\d+)" data-phone-before="(\d+)"[^>]*>([\s\S]*?)<\/figure>/g)];
  assert.deepEqual(cases.map(([, width, height, before]) => [width, height, before]), [['390', '500', '22'], ['360', '500', '32'], ['320', '480', '18'], ['844', '390', '0']]);
  for (const [tag, width, height, before, measurement] of cases) {
    assert.match(tag.split('>')[0], new RegExp('data-phone-size="' + width + '" data-phone-height="' + height + '" data-phone-before="' + before + '"$'));
    assert.match(measurement, new RegExp('<strong>' + before + ' of 48 px visible</strong>'));
    assert.match(measurement, /<strong>48 of 48 px visible<\/strong>/);
  }
  assert.match(proof, /data-phone-controls hidden/);
  assert.match(proof, /href="\/contact\/\?project=one-page#quote-web"/);
  assert.doesNotMatch(proof, /mailto:/);
});
