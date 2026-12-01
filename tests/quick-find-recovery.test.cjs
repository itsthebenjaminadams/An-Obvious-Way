'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let active;
let followed;
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.events = {}; this.attributes = {}; this.hidden = false; }
  setAttribute(key, value) { this.attributes[key] = value; }
  removeAttribute(key) { delete this.attributes[key]; }
  append(...children) { for (const child of children) child.parent = this; this.children.push(...children); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  addEventListener(key, listener) { this.events[key] = listener; }
  focus() { active = this; }
  click() {
    const event = {button: 0, target: this};
    for (let node = this; node; node = node.parent) node.events.click?.(event);
    followed = this.href;
  }
  showModal() { this.open = true; }
  close() { this.open = false; this.events.close(); }
  closest(selector) { return selector === 'a[href]' && this.tag === 'a' ? this : null; }
}
const opener = new Element('button');
const document = {querySelector: () => opener, createElement: tag => new Element(tag), body: new Element('body')};
const code = fs.readFileSync(path.join(__dirname, '../public/assets/quick-find.js'), 'utf8');
vm.runInNewContext(code, {document, window: {}});
const [dialog] = document.body.children;
const [header, , input, clear, , examples, status, hits, empty, recovery] = dialog.children;
const open = () => opener.events.click();
const type = value => { input.value = value; input.events.input(); };
const click = (target, options = {}) => recovery.events.click({button: 0, target, ...options});
open();
assert.equal(active, input);
assert(recovery.hidden);
type('and the');
assert(recovery.hidden);
assert.equal(status.textContent, 'Enter a topic to search');
type('website quote');
assert(recovery.hidden);
assert.equal(hits.children[0].children[0].href, '/contact/#quote-web');
type('unrelated fictitious need');
assert(!recovery.hidden && hits.hidden && !empty.hidden);
assert.equal(status.textContent, 'No matches');
const links = recovery.children.map(li => li.children[0]);
assert.deepEqual(links.map(link => [link.textContent, link.href]), [
  ['Compare all services', '/services/#all-services'],
  ['Describe your project', '/contact/#quote-general']
]);
for (const link of links) assert.equal(link.tag, 'a');
for (const mod of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'defaultPrevented']) {
  click(links[0], {[mod]: true});
  assert(dialog.open);
}
click(links[0], {button: 1}); assert(dialog.open);
click(links[0]); assert(!dialog.open && active !== opener && input.value === '');
open(); type('nonsense webpage fishing');
click(links[1]); assert(!dialog.open && active !== opener);
open(); header.children[1].events.click(); assert(!dialog.open && active === opener);
open(); dialog.close(); assert(!dialog.open && active === opener);
console.log('PASS: Quick Find recovery visibility, native static URLs, activation/modifiers, modal focus and close.');

const enter = (options = {}) => {
  let prevented = false;
  input.events.keydown({key: 'Enter', preventDefault: () => { prevented = true; }, ...options});
  return prevented;
};
open();
assert.equal(input.enterKeyHint, 'go');
assert.equal(enter(), false); // Featured links are not search matches.
type('unrelated fictitious need');
assert.equal(enter(), false); // Don't guess a destination when there's no match.
type('pricing');
assert(hits.children.length > 1);
assert.equal(enter(), false); // Don't silently choose among multiple matches.
type('website webmail');
assert.equal(hits.children.length, 1);
for (const mod of ['ctrlKey', 'metaKey', 'altKey', 'shiftKey', 'defaultPrevented', 'repeat', 'isComposing']) {
  assert.equal(enter({[mod]: true}), false);
  assert(dialog.open && active === input);
}
assert.equal(enter({keyCode: 229}), false);
assert.equal(enter({key: 'Tab'}), false);
assert.equal(enter(), true);
assert(!dialog.open);
assert.equal(followed, '/contact/#webmail-web');
assert.equal(enter(), false);
open(); type('website webmail'); type('pricing');
assert.equal(enter(), false); // A changed query cannot activate a stale link.
dialog.close();

// A prospect can enter a problem in their own words or ask for concrete proof.
// Exercise the actual input and Enter handlers, not just the search index.
for (const [query, target, heading] of [
  ["Customers can't find my quote button", '/services/#web-development', 'Web development'],
  ['Fix my website on mobile', '/services/#web-development', 'Web development'],
  ['See the layout change', '/portfolio/#short-laptop-proof', 'The quote button fits on a shorter laptop screen'],
  ['Try missing-page recovery', '/portfolio/#recovery-proof', 'An outdated link doesn’t have to end the visit']
]) {
  open();
  type(query);
  assert.equal(hits.children.length, 1);
  assert.equal(enter(), true);
  assert(!dialog.open);
  assert.equal(followed, target);
  const [route, id] = target.slice(1).split('#');
  const page = fs.readFileSync(path.join(__dirname, '../public', route, 'index.html'), 'utf8');
  assert(page.includes('id="' + id + '" tabindex="-1"'));
  assert(page.includes(heading));
}

open();
assert.equal(examples.hidden, false);
assert.equal(clear.hidden,true);
const sample = examples.children[2];
sample.events.click();
assert.equal(active,input);
assert.equal(input.value,'Fix my website on mobile');
assert.equal(hits.children[0].children[0].href,'/services/#web-development');
assert(examples.hidden && !clear.hidden);
clear.events.click();
assert.equal(active,input);
assert.equal(input.value,'');
assert(!examples.hidden && clear.hidden);
type('website quote');
let escaped = false;
dialog.events.keydown({key:'Escape', isComposing:true});
assert(dialog.open);
dialog.events.keydown({key:'Escape', preventDefault() { escaped = true; }});
assert(escaped && !dialog.open && active === opener);

open();
assert.equal(input.maxLength, undefined);
type('website webmail');
assert.equal(hits.children.length, 1);
const longPaste = 'website webmail'.padEnd(80, ' ') + 'not hosting';
type(longPaste);
assert.equal(input.value, longPaste);
assert.equal(input.attributes['aria-invalid'], 'true');
assert.match(status.textContent, /too long.*80 characters/);
assert(hits.hidden && !recovery.hidden && empty.hidden);
assert.equal(enter(), false);
assert(dialog.open);
type(longPaste.slice(0, 80));
assert.equal(input.attributes['aria-invalid'], undefined);
assert.equal(enter(), true);
assert.equal(followed, '/contact/#webmail-web');
