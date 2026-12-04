'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'assets', 'quick-find.js'), 'utf8');
const indexStart = source.indexOf('  // Path, label');
const uiStart = source.indexOf('  function make(');
assert(indexStart >= 0 && uiStart > indexStart, 'Locate the unchanged search-engine boundaries');
const search = vm.runInNewContext(source.slice(indexStart, uiStart) + '\nsearch');
const first = new Map([
  ['quote', '/contact/#quote-choices'],
  ['quotes', '/contact/#quote-choices'],
  ['get a quote', '/contact/#quote-choices'],
  ['request a quote', '/contact/#quote-choices'],
  ['describe your project', '/contact/#quote-general'],
  ['prepare a quote request', '/contact/#preflight-title'],
  ['Wi-Fi keeps dropping', '/services/#tech-support'],
  ['my wifi keeps dropping', '/services/#tech-support'],
  ['Wi-Fi keeps dropping quote', '/contact/#quote-support'],
  ['website redesign', '/services/#web-development'],
  ['spreadsheet cleanup', '/services/#workflow-automation'],
  ['fix my spreadsheet', '/services/#workflow-automation'],
  ['automate a weekly report', '/services/#workflow-automation'],
  ['weekly report automation', '/services/#workflow-automation'],
  ['report', '/services/#workflow-automation'],
  ['new website quote', '/contact/#quote-web'],
  ['website quote', '/contact/#quote-web'],
  ['small-business website quote', '/contact/#quote-web'],
  ['small business websites quote', '/contact/#quote-web'],
  ['website pricing', '/services/#web-development'],
  ['small business website pricing', '/services/#web-development'],
  ['small-business website prices', '/services/#web-development'],
  ['website redesign cost', '/services/#web-development'],
  ['small business website quote', '/contact/#quote-web'],
  ['website prices', '/services/#web-development'],
  ['website price', '/services/#web-development'],
  ['website case study', '/portfolio/#featured-project'],
  ['Wi-Fi quote', '/contact/#quote-support'],
  ['computer repair quote', '/contact/#quote-support'],
  ['repair', '/services/#tech-support'],
  ['Wi-Fi diagnostic price', '/services/#tech-support'],
  ['computer diagnostic price', '/services/#tech-support'],
  ['diagnostic cost', '/services/#tech-support'],
  ['how much is a Wi-Fi diagnostic', '/services/#tech-support'],
  ['tech support pricing', '/services/#tech-support'],
  ['support rates', '/services/#tech-support'],
  ['Wi-Fi repair cost', '/services/#tech-support'],
  ['automation pricing', '/services/#workflow-automation'],
  ['spreadsheet cleanup pricing', '/services/#workflow-automation'],
  ['report automation pricing', '/services/#workflow-automation'],
  ['spreadsheet cleanup quote', '/contact/#quote-automation'],
  ['weekly report quote', '/contact/#quote-automation'],
  ['Wi-Fi diagnostic quote', '/contact/#quote-support'],
  ['pricing', '/services/#all-services'],
  ['dropping call', '/portfolio/#support-puzzle'],
  ['report repair lab', '/portfolio/#report-demo-title'],
  ['report repair challenge', '/portfolio/#report-demo-title'],
  ['demo', '/portfolio/#report-demo-title'],
]);
for (const [query, url] of first) assert.equal(search(query)?.[0]?.url, url, query);
for (const query of ['phone screen pricing', 'Mac support pricing', 'website hosting pricing', 'hosting pricing', 'free website', 'Mac repair', 'WordPress website', 'iPhone screen repair', 'unrelated fictitious need']) {
  assert.equal(search(query)?.length, 0, query);
}
const pricingUrls = Array.from(search('pricing'), result => result.url);
for (const service of ['tech-support', 'web-development', 'workflow-automation']) {
  assert(pricingUrls.includes('/services/#' + service), 'Generic pricing includes ' + service);
}
const spokenFirst = new Map([
  ['How much does it cost to fix my Wi-Fi?', '/services/#tech-support'],
  ['How much would a new website cost?', '/services/#web-development'],
  ['Can you help me with my Wi-Fi?', '/services/#tech-support'],
  ['Can you clean up my spreadsheet?', '/services/#workflow-automation'],
  ['clean up my spreadsheet', '/services/#workflow-automation'],
  ['What does a website cost?', '/services/#web-development'],
  ['Can someone help with a laptop?', '/services/#tech-support'],
  ['I need someone to fix my Wi-Fi', '/services/#tech-support'],
  ['Can you help with my website?', '/services/#web-development'],
  ['Can you help me with a website quote?', '/contact/#quote-web'],
]);
for (const [query, url] of spokenFirst) assert.equal(search(query)?.[0]?.url, url, query);
for (const query of [
  'clean up my registry', 'clean up my spreadsheet without Excel',
  'Can you help with car brakes?', 'Can someone help with my fridge?', 'Can you help with pancakes?',
  'Can you help with Mac support?', 'Can you help with my website without hosting?',
  'Can you help with my Wi-Fi but not a website?', 'Can you help with my Wi-Fi instead of my website?',
  'Can you help with my website? I don’t want hosting.', 'Can you help with my Wi-Fi except at night?',
  'Can you help with my website?' + ' '.repeat(65) + ' except hosting',
]) assert.equal(search(query)?.length, 0, query);

if (process.argv[2]) {
  const prior = fs.readFileSync(process.argv[2], 'utf8');
  const previousSearch = vm.runInNewContext(prior.slice(prior.indexOf('  // Path, label'), prior.indexOf('  function make(')) + '\nsearch');
  for (const query of first.keys()) {
    const urls = (fn) => Array.from(fn(query), result => result.url);
    assert.deepEqual(urls(search), urls(previousSearch), 'Full result order: ' + query);
  }
  console.log('All ' + first.size + ' established positive queries keep their full original result order.');
}
for (const dash of ['\u2010', '\u2011', '\u2012', '\u2013', '\u2014', '\u2015']) {
  for (const topic of ['Wi-Fi', 'Wi-Fi quote', 'Wi-Fi keeps dropping', 'Mac Wi-Fi repair', 'Wi-Fi without router']) {
    assert.deepEqual(Array.from(search(topic.replace('-', dash), x => x.url), x => x.url),
      Array.from(search(topic), x => x.url), topic + ': ' + dash);
  }
}
for (const query of ['My Wi‑Fi keeps disconnecting', 'My network keeps disconnecting', 'My PC keeps disconnecting',
  'My Windows laptop keeps disconnecting', 'My internet keeps disconnecting']) {
  assert.equal(search(query)?.[0]?.url, '/services/#tech-support', query);
}
assert.equal(search('My Wi‑Fi keeps disconnecting quote')?.[0]?.url, '/contact/#quote-support');
for (const query of ['disconnecting', 'keeps disconnecting', 'My iPhone keeps disconnecting',
  'My Bluetooth headphones keep disconnecting', 'My Wi‑Fi keeps disconnecting without a router',
  'My Wi‑Fi keeps disconnecting and need hosting', 'My Ethernet keeps disconnecting']) {
  assert.equal(search(query)?.length, 0, query);
}
console.log('75 existing regressions plus symptom and punctuation cases passed.');

for (const [query, expected] of [
  ['What should I include in a quote request?', '/contact/#preflight-title'],
  ['What information do you need for a quote?', '/contact/#preflight-title'],
  ['What happens after I email you?', '/contact/#after-email'],
  ['What happens after I request a quote?', '/contact/#after-email'],
  ['Contact email address', '/contact/#contact-email'],
  ['Where do I send my email?', '/contact/#contact-email']
]) assert.deepEqual(Array.from(search(query), result => result.url), [expected], query);
for (const query of ['what happens after I email outside business hours',
  'what should I include in a quote request for Mac support', 'what is your email address for payroll',
  'what happens after I email' + ' '.repeat(60) + ' about warranties']) {
  assert.equal(search(query)?.length, 0, query);
}

for(const query of ['service finder', 'Which service do I need?', 'Help me choose a service']) {
  assert.deepEqual(Array.from(search(query), result => result.url), ['/services/#service-finder'], query);
}

for (const [query, url] of [
  ['Diagnostic scope', '/services/#tech-support'],
  ['What does a diagnostic cover?', '/services/#tech-support'],
  ['What’s included in the $49 diagnostic?', '/services/#tech-support'],
  ['Is $49 the repair price?', '/services/#tech-support'],
  ['Diagnostic vs. repair', '/services/#tech-support'],
  ['Does requesting a quote book a diagnostic?', '/contact/#quote-support'],
  ['Does requesting a quote approve a repair?', '/contact/#quote-support']
]) assert.deepEqual(Array.from(search(query), result => result.url), [url], query);
for (const query of ['what does a diagnostic cover for a Mac', 'what does a diagnostic cover for iPhone',
  'does a quote book a diagnostic on weekends', 'what does a diagnostic cover except Wi-Fi',
  'what does a diagnostic cover' + ' '.repeat(60) + ' for Mac']) {
  assert.equal(search(query)?.length, 0, query);
}

for (const [queries, url] of [
  [['Workload calculator', 'workflow estimate', 'Estimate time spent on a task', 'How much time does that task take?'], '/services/#workflow-time'],
  [['Quote walkthrough', 'Try the quote flow yourself', 'Try the live quote chooser'], '/portfolio/#live-quote-proof'],
  [['Project handoff', 'What does a project handoff include?', 'See what a project handoff includes'], '/about/#handoff-check']
]) {
  for (const query of queries) assert.deepEqual(Array.from(search(query), result => result.url), [url], query);
}
for (const query of ['workload calculator for payroll', 'quote walkthrough without email app',
  'project handoff with guaranteed maintenance', 'project handoff' + ' '.repeat(65) + ' for payroll']) {
  assert.equal(search(query)?.length, 0, query);
}

for (const [query, expected] of [
  ["Customers can't find my quote button", '/services/#web-development'],
  ["Customers can’t request a quote on my website", '/services/#web-development'],
  ['Make my quote button easier to find', '/services/#web-development'],
  ['My website is hard to use on a phone', '/services/#web-development'],
  ['Fix my website on mobile', '/services/#web-development'],
  ['Customers call instead of using my website', '/services/#web-development'],
  ['Existing website improvements', '/services/#web-development'],
  ['Quote button below the fold', '/portfolio/#short-laptop-proof'],
  ['See the layout change', '/portfolio/#short-laptop-proof'],
  ['Try missing-page recovery', '/portfolio/#recovery-proof']
]) assert.deepEqual(Array.from(search(query), result => result.url), [expected], query);
for (const query of [
  'fix my website on mobile without changing its hosting',
  'quote button below the fold in Shopify',
  'missing page recovery on WordPress'
]) assert.equal(search(query)?.length, 0, query);


const namedActions = new Map([
  ['Download worksheet', '/about/#handoff-check'],
  ['download project handoff worksheet', '/about/#handoff-check'],
  ['copy layout comparison link', '/portfolio/#short-laptop-proof'],
  ['Copy link to this layout view', '/portfolio/#short-laptop-proof'],
  ['share the portfolio before and after', '/portfolio/#short-laptop-proof'],
  ['Build a short quote draft', '/contact/#quote-compose-title'],
  ['private quote builder', '/contact/#quote-compose-title'],
  ['Use this written draft in webmail', '/contact/#quote-compose-title'],
  ['Build a website draft here', '/contact/#quote-web'],
  ['Build a tech support draft here', '/contact/#quote-support'],
  ['Build an automation draft here', '/contact/#quote-automation'],
  ['website webmail', '/contact/#webmail-web'],
  ['copy quote template', '/contact/#webmail-general']
]);
for (const [query, url] of namedActions) assert.deepEqual(Array.from(search(query), item => item.url), [url], query);
for (const query of ['download worksheet without a checklist', 'build a short quote draft without email', 'copy layout comparison link for a WordPress site']) {
  assert.equal(search(query)?.length, 0, query);
}

// Natural symptom wording should lead to a service, not the optional dropping-call lab.
for (const query of [
  'My Wi-Fi keeps dropping on calls', 'wi‑fi keeps dropping on calls',
  'My Wi-Fi keeps dropping during video calls', 'wifi keeps disconnecting during video calls',
  'Video calls keep freezing!', 'My video calls keep freezing', 'Unstable video calls',
  'Diagnose Wi-Fi', 'diagnose my wifi'
]) {
  const results = Array.from(search(query), item => [item.url, item.title]);
  assert.deepEqual(results, [['/services/#tech-support', 'Get help with Wi-Fi or video calls']], query);
}
for (const query of [
  'video calls keep freezing on iPhone', 'calls keep freezing', 'my cell calls keep dropping',
  'video calls do not keep freezing', 'my Wi-Fi keeps dropping on calls except at work',
  'diagnose wifi without a router', 'video calls keep freezing' + ' '.repeat(60) + ' on iPhone'
]) assert.equal(search(query)?.length, 0, query);

const qualifiedSearch = 'I need a website quote for my small business and a mobile website design quote, but I only need a hosting transfer.';
assert.equal(search(qualifiedSearch)?.length, 0);
assert.equal(search(qualifiedSearch.slice(0, 80))?.[0]?.url, '/contact/#quote-web');
assert.equal(search(qualifiedSearch.slice(0, 81))?.length, 0);
const boundary = vm.runInNewContext(source.slice(indexStart, uiStart) + '\nexceedsQueryLimit');
assert.equal(boundary('é'.repeat(80)), false);
assert.equal(boundary('e\u0301'.repeat(80)), false);
assert.equal(boundary('👩‍💻'.repeat(81)), true);
assert.equal(boundary(' '.repeat(81)), true);

for (const phrase of ['Copy workload summary', 'Carry this summary to a quote']) {
  const matches = search(phrase);
  assert.equal(matches.length, 1, phrase);
  assert.equal(matches[0].url, '/services/#workflow-time', phrase);
  assert.match(matches[0].description, /Calculate your current workload first/, phrase);
}
for (const phrase of ['copy workload summary to payroll', 'carry this summary to a quote and send it automatically']) {
  assert.equal(search(phrase)?.length, 0, phrase);
}


// A buyer knows the task or frustration, but doesn't need the service name.
for (const query of ['I spend too much time on weekly reports', 'My weekly report takes too long',
  'I rebuild the same spreadsheet every week', 'How much time do I spend on my weekly report?']) {
  const answer = search(query);
  assert.equal(answer.length, 1, query);
  assert.equal(answer[0].url, '/services/#workflow-time', query);
  assert.match(answer[0].description, /not projected savings/);
}
for (const query of ['Can you automate my weekly reports?', 'Can you automate my monthly report?',
  'Can you automate a spreadsheet I use every week?']) {
  const answer = search(query);
  assert.equal(answer.length, 1, query);
  assert.equal(answer[0].url, '/services/#workflow-automation', query);
}
for (const query of ['I spend too much time on weekly reports in Salesforce',
  'Can you automate my weekly reports without spreadsheets?',
  'Can you automate my weekly reports and host my website?',
  'I rebuild the same spreadsheet every week in QuickBooks']) {
  assert.equal(search(query).length, 0, query);
}
assert.equal(search('weekly report pricing')[0].url, '/services/#workflow-automation');
assert.equal(search('weekly report quote')[0].url, '/contact/#quote-automation');
assert.equal(search('report repair challenge')[0].url, '/portfolio/#report-demo-title');


// Quote guidance answers what to confirm, not what any price includes.
for (const query of ['Who owns my website after launch?', 'Who pays for hosting?',
  'What to confirm about ownership and hosting']) {
  assert.equal(search(query).length, 1, query);
  assert.equal(search(query)[0].url, '/services/#website-quote-check', query);
}
for (const query of ['who owns my website after launch in Wix', 'website hosting pricing', 'free website hosting']) {
  assert.equal(search(query).length, 0, query);
}
require('node:test').test('common ownership, editing, and recurring-bill questions lead to quote guidance only', () => {
  for (const query of ['I already have a domain', 'Can I keep my domain?', 'Can I keep my domain name?',
    'Can I use my existing domain?', 'Can I update my website myself?', 'Can I edit the site myself?',
    'Can I edit my website myself?', 'What will I be able to edit?', 'Are there monthly fees?',
    'Are there monthly website fees?', 'What website costs are recurring?']) {
    assert.deepEqual(Array.from(search(query), result => result.url), ['/services/#website-quote-check'], query);
  }
  for (const query of ['Can I keep my domain name and get free unlimited hosting?',
    'Can I edit my website myself in Wix?', 'Are there monthly website fees with free hosting?']) {
    assert.equal(search(query).length, 0, query);
  }
  assert.equal(search('website price')[0].url, '/services/#web-development');
});

const servicesMarkup=fs.readFileSync(path.join(__dirname,'../public/services/index.html'),'utf8');
const contactMarkup=fs.readFileSync(path.join(__dirname,'../public/contact/index.html'),'utf8');
assert.match(servicesMarkup, /id="website-quote-check" tabindex="-1"/);
assert.match(servicesMarkup, /whose account holds the domain name/);
assert.match(servicesMarkup, /which charges are one-time, which recur/);
assert.match(contactMarkup, /href="\/services\/#website-quote-check"/);

require('node:test').test('worked report opens its own proof without repointing other demo or buyer intents', () => {
  for (const query of ['worked report', 'See the worked report: before and after', 'report before and after', 'Copy link to the worked report']) {
    assert.deepEqual(Array.from(search(query), result => result.url), ['/portfolio/#worked-report']);
  }
  assert.equal(search('report repair challenge')[0].url, '/portfolio/#report-demo-title');
  assert.equal(search('website before and after')[0].url, '/portfolio/#featured-project');
  assert.equal(search('worked report without spreadsheets').length, 0);
});

const phoneProof = '/portfolio/#short-phone-proof';
const exactPhoneProof = ['Compare phone layouts', 'See the phone quote button before and after',
  'Phone quote button before and after', 'Phone layout before and after', 'Mobile layout before and after',
  'Mobile website case study', 'Phone website case study', 'Mobile quote button example',
  'Phone quote button example', 'The whole quote button fits on a short phone screen'];
for (const query of exactPhoneProof) assert.deepEqual(Array.from(search(query), hit => hit.url), [phoneProof], query);
for (const query of ['compare phone layouts for a WordPress site', 'mobile website case study for Shopify',
  'iPhone screen repair', 'phone screen pricing']) {
  assert.equal(search(query).length, 0, query);
}
const serviceHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'services', 'index.html'), 'utf8');
assert.match(serviceHtml, /href="\/portfolio\/#short-phone-proof">see the phone quote button before and after<\/a>/);

require('node:test').test('visible handoff and worked example labels find exact locations without guessing at unsupported services', () => {
  for (const [query, path, label] of [
    ['Check the result', '/about/#handoff-check', 'Know how to check the result'],
    ['Know how to check the result', '/about/#handoff-check', 'Know how to check the result'],
    ['Before calling the work done', '/about/#handoff-check', 'Know how to check the result'],
    ['Example checks by service', '/about/#handoff-check', 'Know how to check the result'],
    ['How do I test the result?', '/about/#handoff-check', 'Know how to check the result'],
    ['How do I check if my repair worked?', '/about/#handoff-check', 'Know how to check the result'],
    ['How do I test my new website?', '/about/#handoff-check', 'Know how to check the result'],
    ['View worksheet text', '/about/#handoff-check', 'View worksheet text'],
    ['Try the sample Wi-Fi diagnostic', '/portfolio/#support-puzzle', 'Try the sample Wi-Fi diagnostic'],
    ['Try a real website check', '/portfolio/#live-quote-proof', 'Try the quote flow yourself'],
    ['Compare a sample report before and after', '/portfolio/#worked-report', 'See the worked report: before and after'],
  ]) {
    const rows = search(query);
    assert.equal(rows.length, 1, query);
    assert.equal(rows[0].url, path, query);
    assert.equal(rows[0].title, label, query);
  }
  for (const query of ['onsite repair warranty','Shopify quote checkout repair','cloud payroll report certification']) assert.equal(search(query).length, 0, query);
});

require('node:test').test('everyday buyer questions route to existing scope, proof and quote guidance', () => {
  const cases = [
    ['Customers can’t find my contact button','/services/#web-development'],
    ['Fix one page on my site','/services/#web-development'],
    ['My old site is broken','/services/#web-development'],
    ['Can I keep my current website address?','/services/#website-quote-check'],
    ['Will I be able to edit my site myself?','/services/#website-quote-check'],
    ['What do I own when the website is finished?','/services/#website-quote-check'],
    ['I have to make the same spreadsheet every Monday','/services/#workflow-automation'],
    ['Copy rows from one sheet into another every week','/services/#workflow-automation'],
    ['My laptop drops video calls when I move rooms','/services/#tech-support'],
    ["I don't know what service I need",'/services/#service-finder'],
    ['What should I send for a quote?','/contact/#preflight-title'],
    ['Does building a draft send it?','/contact/#quote-compose-title'],
    ['Do you have any real examples of your work?','/portfolio/#featured-project'],
    ['Show a comparison for a sideways phone','/portfolio/#phone-proof-844'],
    ['Copy link to this phone comparison','/portfolio/#short-phone-proof']
  ];
  for (const [q,u] of cases) assert.deepEqual(Array.from(search(q), x=>x.url),[u],q);
  for (const q of ['Can I keep my current website address with guaranteed free hosting','Do you have any real examples of your work with guaranteed sales growth','Will you fix my printer at my house','Show a comparison for a sideways phone with banking compliance']) assert.equal(search(q).length,0,q);
  assert.match(search('Compare phone layouts')[0].description,/four measured phone sizes/);
});
