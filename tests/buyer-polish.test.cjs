const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const read = path => readFileSync(join(__dirname,'../public',path),'utf8');
const routes = ['','services/','portfolio/','about/','contact/'];

test('footer navigation identifies the page and returns to a focusable heading', () => {
 for(const route of routes) {
  const page=read(route+'index.html');
  const footer=page.match(/<nav class="footer-routes" aria-label="Footer navigation">([\s\S]+?)<\/nav>/)?.[1];
  assert(footer,route);assert.equal([...footer.matchAll(/<a href="/g)].length,4);
  assert.match(footer,/<span aria-current="page">\w+<\/span>/);
  assert.match(page,/<h1 id="page-title" tabindex="-1"/);
  assert.match(page,/href="#page-title">Back to page title/);
 }
 assert.match(read('index.html'),/href="\/services\/#service-finder">Not sure which service fits/);
});

test('buyer service options have useful output, narrow routes, and a no-script decision aid', () => {
 const services=read('services/index.html');
 assert.equal([...services.matchAll(/class="deliverable-note"/g)].length,3);
 assert.match(services,/<details[^>]+id="website-project-options">/);
 assert.match(services,/data-workload-example>Try a 90-minute monthly example/);
 assert.match(services,/type="reset">Reset estimate/);
 assert.match(services,/href="\/contact\/\?from=workload#quote-automation" data-workload-continue/);
});

test('optional draft inputs are unnamed, without form submission endpoints or external persistence', () => {
 const contact=read('contact/index.html');
 const section=contact.match(/<section[^>]+data-private-quote hidden>[\s\S]*?<\/section>/)?.[0];
 assert(section);
 assert.doesNotMatch(section, /\s(action|name|formaction)=/);
 assert.doesNotMatch(section,/mailto:/);
 assert.match(section,/data-draft-save>Save text file/);
 const code=read('assets/private-quote-draft.js');
 assert.doesNotMatch(code,/fetch\(|XMLHttpRequest|\.sendBeacon|\.setItem\(|\.innerHTML/);
 assert.match(code,/sessionStorage\.removeItem\('aow-workload-handoff'\)/);
 assert.match(code,/event\.preventDefault\(\)/);
 assert.match(code,/URL\.createObjectURL\(new Blob/);
});

test('404 rehearsal is narrowly scoped and three case study sections have a usable return', () => {
 const portfolio=read('portfolio/index.html');
 assert.equal([...portfolio.matchAll(/href="#proof-chooser"/g)].length,3);
 assert.match(portfolio,/href="\/portfolio\/old-quote-demo\/"/);
 const recovery=read('404.html');
 assert.match(recovery,/data-recovery-demo hidden.*href="\/portfolio\/#recovery-proof"/);
 const effect=read('assets/recovery-example.js');
 assert.match(effect,/old-quote-demo/);
});
