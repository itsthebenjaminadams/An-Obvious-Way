'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const code = readFileSync(join(__dirname, '../public/assets/private-quote-draft.js'), 'utf8');
const start = code.indexOf("  copy.addEventListener('click'");
const end = code.indexOf('  const linkedTopics', start);
function setup() {
  const copy = {}, document = {activeElement:copy}, save = {}, status={textContent:'Draft ready.'};
  const output={value:'Complete draft', selected:false,
    focus(){document.activeElement=this;}, select(){this.selected=true;}};
  const navigator={clipboard:{writeText(value){
    assert.equal(value,output.value);
    return new Promise((_,reject)=>{navigator.fail=reject;});
  }}};
  for (const node of [copy,save]) node.addEventListener=(_,fn)=>{node.click=fn;};
  runInNewContext("let operation = 0;\n" + code.slice(start,end),{
    copy,document,save,status,output,navigator,Blob,URL:{createObjectURL(){throw Error('Unavailable');}}
  });
  return {copy,document,save,status,output,navigator};
}
test('failed copy selects the draft when focus did not move', async () => {
  const {copy,document,status,output,navigator}=setup();
  const done=copy.click();navigator.fail();await done;
  assert.equal(document.activeElement, output);
  assert.equal(output.selected,true);
  assert.match(status.textContent,/selected draft/);
});
test('late clipboard denial does not steal focus after Tab', async () => {
  const {copy,document,save,status,output,navigator}=setup();
  const done=copy.click();document.activeElement=save;navigator.fail();await done;
  assert.equal(document.activeElement,save);
  assert.equal(output.selected,false);
  assert.match(status.textContent,/Select and copy the text in Draft preview/);
});
test('a later save result is not overwritten by a pending copy', async () => {
  const {copy,save,status,navigator}=setup();
  const done=copy.click();save.click();navigator.fail();await done;
  assert.match(status.textContent,/Could not start the download/);
});
