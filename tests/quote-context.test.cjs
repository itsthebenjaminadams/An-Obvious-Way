const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
const node=(props={})=>({
 value:'',hidden:true,textContent:'',handlers:{},focus(){},scrollIntoView(){},
 addEventListener(key,fn){this.handlers[key]=fn;},
 setAttribute(key,value){this[key]=value;},removeAttribute(key){delete this[key];}, ...props
});
test('all four topics offer a progressive native link to the optional quote composer',()=>{
 const html=read('contact/index.html');
 for(const topic of ['general','support','web','automation']){
  const article=html.split('id="quote-'+topic+'"')[1].split('</article>')[0];
  const target=topic==='general'?'quote-compose-title':'quote-compose-'+topic;
  assert.match(article,new RegExp('href="#'+target+'" data-draft-entry data-draft-topic-link="'+topic+'" hidden'));
  assert.match(html,new RegExp('id="'+target+'"'));
  assert.match(article,/href="mailto:contact@anobviousway\.com\?/);
 }
});
test('link, return, reset, and workload keep the chosen service without discarding text',()=>{
 const keys=['topic','need','result','need-length','result-length','need-hint','result-hint','import','workload','remove','preview','text','status','copy','save','return'];
 const fields=Object.fromEntries(keys.map(x=>[x,node()]));
 fields.topic.value='general';
 const entries=['general','support','web','automation','invalid'].map(draftTopicLink=>node({dataset:{draftTopicLink}}));
 const form=node();
 const imported='Current workload for one person: 90 minutes per run, 1 run per month (1 hour 30 minutes per month). Estimate of time spent today, not savings.';
 let consumed=false, prevention=0;
 const section={querySelector:s=>s==='form'?form:fields[s.match(/data-draft-([^\]]+)/)?.[1]]};
 const importLink=node();
 const importNotice=node({querySelector:s=>s==='a'?importLink:null});
 const document={querySelector:s=>s==='[data-private-quote]'?section:s==='[data-draft-import-entry]'?importNotice:null,querySelectorAll:()=>entries};
 vm.runInNewContext(read('assets/private-quote-draft.js'),{document,URLSearchParams,window:{addEventListener(){}},
  location:{hash:'#quote-automation',search:'?from=workload'},
  sessionStorage:{getItem:()=>imported,removeItem(){consumed=true;}}
 });
 assert(consumed);assert.equal(fields.topic.value,'automation');assert.equal(fields.import.hidden,false);assert.equal(importNotice.hidden,false);
 assert.match(fields['need-hint'].textContent,/spreadsheet/);
 assert.match(fields['result-hint'].textContent,/flagged for review/);
 assert.equal(fields.need.value,'');
 fields.need.value='Make a quote button usable.';
 entries[2].handlers.click({button:0,metaKey:true});
 assert.equal(fields.topic.value,'automation');
 entries[2].handlers.click({button:0});
 assert.equal(fields.topic.value,'web');assert.equal(fields.return.href,'#quote-web');assert.equal(fields.import.hidden,true);
 assert.match(fields['need-hint'].textContent,/quote button/);
 assert.equal(fields.need.value,'Make a quote button usable.');
 form.handlers.submit({preventDefault(){prevention++;}});
 assert.match(fields.text.value,/Subject: AOW quote request: Web development/);
 assert.doesNotMatch(fields.text.value,/Current workload/);
 entries[2].handlers.click({button:0});
 assert.equal(fields.preview.hidden,false);
 importLink.handlers.click({button:0});
 assert.equal(fields.need.value,'Make a quote button usable.');
 assert.equal(fields.import.hidden,false);assert.equal(fields.preview.hidden,true);
 assert.equal(fields.topic.value,'automation');
 fields.remove.handlers.click();
 assert.equal(importNotice.hidden,true);assert.equal(fields.import.hidden,true);
 assert.equal(fields.need.value,'Make a quote button usable.');
 form.handlers.reset({preventDefault(){prevention++;}});
 assert.equal(importNotice.hidden,true);
 assert.equal(fields.topic.value,'automation');assert.equal(fields.need.value,'');assert.equal(fields.import.hidden,true);assert.equal(prevention,2);
});

test('prepared mail draft separates subject and body and never leaves a stale link',()=>{
 const keys=['topic','need','result','need-length','result-length','import','workload','remove','preview','text','status','copy','save','open','email-note'];
 const fields=Object.fromEntries(keys.map(x=>[x,node()]));
 fields.open.removeAttribute = function(name) { delete this[name]; };
 fields.topic.value='web';
 const form=node();
 const section={querySelector:s=>s==='form'?form:fields[s.match(/data-draft-([^\]]+)/)?.[1]]};
 const document={querySelector:()=>section,querySelectorAll:()=>[]};
 vm.runInNewContext(read('assets/private-quote-draft.js'),{document,location:{hash:'',search:''},window:{addEventListener(){}}});
 assert.equal(fields.open.hidden,true);
 const submit=()=>form.handlers.submit({preventDefault(){}});
 fields.need.value='Make quotes easier & help cafés.\n?cc=other@example.test';
 fields.result.value='A visible quote button.';
 submit();
 assert.equal(fields.open.hidden,false);
 const mail=new URL(fields.open.href);
 assert.equal(mail.pathname,'contact@anobviousway.com');
 assert.deepEqual([...mail.searchParams.keys()],['subject','body']);
 assert.equal(mail.searchParams.get('subject'),'AOW quote request: Web development');
 assert.match(mail.searchParams.get('body'),/cafés\.\r\n\?cc=other@example\.test/);
 assert.doesNotMatch(mail.searchParams.get('body'),/^To:/m);
 form.handlers.input();
 assert.equal(fields.open.href,undefined);
 assert.equal(fields.open.hidden,true);
 fields.need.value='🚀'.repeat(601);
 fields.result.value='X'.repeat(501);
 submit();
 assert.equal(fields.need.value,'🚀'.repeat(601));
 assert.equal(fields.result.value.length,501);
 assert.equal(fields.need['aria-invalid'],'true');
 assert.match(fields['need-length'].textContent,/601 \/ 600.*Remove 1 character /);
 assert.equal(fields.result['aria-invalid'],'true');
 assert.match(fields['result-length'].textContent,/501 \/ 500/);
 assert.equal(fields.preview.hidden,true);
 assert.match(fields.status.textContent,/Draft not built/);
 fields.need.value='A'.repeat(599)+'e\u0301';
 fields.result.value='B'.repeat(499)+'👩‍💻';
 submit();
 assert.equal(fields['need-length'].textContent,'600 / 600 characters.');
 assert.equal(fields['result-length'].textContent,'500 / 500 characters.');
 assert.ok(fields.text.value.includes(fields.need.value));
 assert.ok(fields.text.value.includes(fields.result.value));
 fields.result.value='X'.repeat(500);
 fields.need.value='界'.repeat(400);
 submit();
 assert.equal(fields.open.href,undefined);
 assert.match(fields['email-note'].textContent,/Copy draft or Save text file/);
 assert.match(fields.text.value,/界{400}/);
 assert.equal(fields.need['aria-invalid'],undefined);
 assert.equal(fields.result['aria-invalid'],undefined);
 assert.equal(fields['result-length'].textContent,'500 / 500 characters.');
});

test('written webmail fields are readonly, named individually, and reuse the private template UI',()=>{
 const html=read('contact/index.html');
 assert.match(html,/contact-affordances\.js\?v=9/);
 assert.match(html,/private-quote-draft\.js\?v=9/);
 const details=html.match(/<details class="quote-template" data-quote-template data-draft-webmail>[\s\S]*?<\/details>/)?.[0];
 assert.ok(details);
 for (const id of ['to','subject','body']) {
  assert.match(details,new RegExp('<label[^>]+for="draft-webmail-'+id+'"'));
  assert.match(details,new RegExp('id="draft-webmail-'+id+'"[^>]+ readonly'));
  assert.match(details,new RegExp('type="button" data-copy-field="draft-webmail-'+id+'"'));
 }
 assert.doesNotMatch(details,/type="submit"|action=|mailto:/);
});

test('draft limits are exposed without native paste clipping',()=>{
 const html=read('contact/index.html');
 for(const key of ['need','result']){
  const field=html.match(new RegExp('<textarea id="draft-'+key+'"[^>]*>'))?.[0];
  assert.ok(field);
  assert.doesNotMatch(field,/maxlength=/);
  assert.match(field,new RegExp('aria-describedby="draft-'+key+'-hint draft-'+key+'-length"'));
 }
});

test('fresh service fragments restore the selected service, but generic and unknown fragments do not',()=>{
 for(const [hash,chosen] of [['#quote-compose-web','web'],['#quote-compose-support','support'],['#quote-compose-automation','automation'],['#quote-compose-title','general'],['#quote-compose-other','general']]){
  const keys=['topic','need','result','need-length','result-length','import','workload','remove','preview','text','status','copy','save','return'];
  const fields=Object.fromEntries(keys.map(x=>[x,node()]));
  fields.topic.value='general';
  const form=node(), listeners={};
  const section={querySelector:s=>s==='form'?form:fields[s.match(/data-draft-([^\]]+)/)?.[1]]};
  const document={querySelector:()=>section,querySelectorAll:()=>[]};
  const location={hash,search:''};
  vm.runInNewContext(read('assets/private-quote-draft.js'),{document,location,window:{addEventListener:(key,fn)=>{listeners[key]=fn;}}});
  assert.equal(fields.topic.value,chosen);
  assert.equal(fields.return.href,'#quote-'+chosen);
  fields.need.value='Keep this text.';
  location.hash='#quote-compose-support';
  listeners.hashchange();
  assert.equal(fields.topic.value,'support');
  assert.equal(fields.need.value,'Keep this text.');
 }
});

test('website project links use fixed choices and retain a native website quote destination', () => {
  const services = read('services/index.html');
  const contact = read('contact/index.html');
  for (const key of ['one-page','redesign','first-site']) {
    assert(services.includes('/contact/?project=' + key + '#quote-web'));
    assert(contact.includes('<option value="' + key + '">'));
  }
  assert.match(contact, /data-draft-web-project-field hidden/);
  assert.match(contact, /<select id="draft-web-project" data-draft-web-project>/);
  assert.match(contact, /id="quote-web" tabindex="-1"/);
  assert.match(contact, /Open website quote draft/);
});
