const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const root=join(__dirname,'../public');
const html=readFileSync(join(root,'portfolio/index.html'),'utf8');
const code=readFileSync(join(root,'assets/portfolio-storefront.js'),'utf8');
test('optional labs do not ship on the initial HTML request and keep their native explanations', () => {
 assert.doesNotMatch(html, /<script[^>]+(?:support-puzzle|report-demo)\.js/);
 for (const kind of ['support','report']) assert.match(html,new RegExp('data-lab-loader="'+kind+'" hidden'));
 for (const tag of ['data-support-worked','data-report-worked','/contact/#quote-support','/contact/#quote-automation']) assert.ok(html.includes(tag));
 assert.match(code, /\/assets\/support-puzzle\.js\?v=2/);
 assert.match(code, /\/assets\/report-demo\.js\?v=7/);
});
