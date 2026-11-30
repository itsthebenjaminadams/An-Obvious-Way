const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'../public',p),'utf8');
const node=(props={})=>({
 value:'',hidden:true,textContent:'',handlers:{},focus(){},scrollIntoView(){},
 addEventListener(key,fn){this.handlers[key]=fn;}, ...props
});
test('all four topics offer a progressive native link to the optional quote composer',()=>{
 const html=read('contact/index.html');
 for(const topic of ['general','support','web','automation']){
  const article=html.split('id="quote-'+topic+'"')[1].split('</article>')[0];
  assert.match(article,new RegExp('href="#quote-compose-title" data-draft-entry data-draft-topic-link="'+topic+'" hidden'));
  assert.match(article,/href="mailto:contact@anobviousway\.com\?/);
 }
});
test('link, return, reset, and workload keep the chosen service without discarding text',()=>{
 const keys=['topic','need','result','import','workload','remove','preview','text','status','copy','save','return'];
 const fields=Object.fromEntries(keys.map(x=>[x,node()]));
 fields.topic.value='general';
 const entries=['general','support','web','automation','invalid'].map(draftTopicLink=>node({dataset:{draftTopicLink}}));
 const form=node();
 const imported='Current workload for one person: 90 minutes per run, 1 run per month (1 hour 30 minutes per month). Estimate of time spent today, not savings.';
 let consumed=false, prevention=0;
 const section={querySelector:s=>s==='form'?form:fields[s.match(/data-draft-([^\]]+)/)?.[1]]};
 const document={querySelector:s=>s==='[data-private-quote]'?section:null,querySelectorAll:()=>entries};
 vm.runInNewContext(read('assets/private-quote-draft.js'),{document,URLSearchParams,
  location:{hash:'#quote-automation',search:'?from=workload'},
  sessionStorage:{getItem:()=>imported,removeItem(){consumed=true;}}
 });
 assert(consumed);assert.equal(fields.topic.value,'automation');assert.equal(fields.import.hidden,false);
 fields.need.value='Make a quote button usable.';
 entries[2].handlers.click({button:0,metaKey:true});
 assert.equal(fields.topic.value,'automation');
 entries[2].handlers.click({button:0});
 assert.equal(fields.topic.value,'web');assert.equal(fields.return.href,'#quote-web');assert.equal(fields.import.hidden,true);
 form.handlers.submit({preventDefault(){prevention++;}});
 assert.match(fields.text.value,/Subject: AOW quote request: Web development/);
 assert.doesNotMatch(fields.text.value,/Current workload/);
 entries[2].handlers.click({button:0});
 assert.equal(fields.preview.hidden,false);
 entries[3].handlers.click({button:0});
 assert.equal(fields.need.value,'Make a quote button usable.');
 assert.equal(fields.import.hidden,false);assert.equal(fields.preview.hidden,true);
 form.handlers.reset({preventDefault(){prevention++;}});
 assert.equal(fields.topic.value,'automation');assert.equal(fields.need.value,'');assert.equal(fields.import.hidden,true);assert.equal(prevention,2);
});

test('prepared mail draft separates subject and body and never leaves a stale link',()=>{
 const keys=['topic','need','result','import','workload','remove','preview','text','status','copy','save','open','email-note'];
 const fields=Object.fromEntries(keys.map(x=>[x,node()]));
 fields.open.removeAttribute = function(name) { delete this[name]; };
 fields.topic.value='web';
 const form=node();
 const section={querySelector:s=>s==='form'?form:fields[s.match(/data-draft-([^\]]+)/)?.[1]]};
 const document={querySelector:()=>section,querySelectorAll:()=>[]};
 vm.runInNewContext(read('assets/private-quote-draft.js'),{document,location:{hash:'',search:''}});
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
 fields.need.value='界'.repeat(400);
 submit();
 assert.equal(fields.open.href,undefined);
 assert.match(fields['email-note'].textContent,/Copy draft or Save text file/);
 assert.match(fields.text.value,/界{400}/);
});

test('written webmail fields are readonly, named individually, and reuse the private template UI',()=>{
 const html=read('contact/index.html');
 assert.match(html,/contact-affordances\.js\?v=9/);
 assert.match(html,/private-quote-draft\.js\?v=4/);
 const details=html.match(/<details class="quote-template" data-quote-template data-draft-webmail>[\s\S]*?<\/details>/)?.[0];
 assert.ok(details);
 for (const id of ['to','subject','body']) {
  assert.match(details,new RegExp('<label[^>]+for="draft-webmail-'+id+'"'));
  assert.match(details,new RegExp('id="draft-webmail-'+id+'"[^>]+ readonly'));
  assert.match(details,new RegExp('type="button" data-copy-field="draft-webmail-'+id+'"'));
 }
 assert.doesNotMatch(details,/type="submit"|action=|mailto:/);
});
