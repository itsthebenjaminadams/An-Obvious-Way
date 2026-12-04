const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const read=(path)=>readFileSync(join(__dirname,'../public',path),'utf8');

test('support and automation offer worked examples on both service entry paths',()=>{
  const services=read('services/index.html');
  const portfolio=read('portfolio/index.html');
  for(const [id,label,disclosure] of [
    ['worked-wifi','See a worked Wi-Fi diagnosis','support'],
    ['worked-report','See a worked report cleanup','report']
  ]){
    assert.equal(services.split('href="/portfolio/#'+id+'">'+label).length-1,2);
    assert.equal(portfolio.split('id="'+id+'" tabindex="-1"').length-1,1);
    const written=portfolio.split('data-'+disclosure+'-worked>')[1].split('</details>')[0];
    assert.ok(written.includes('id="'+id+'"'));
  }
  assert.match(portfolio,/fictional data and have optional interactive demos/);
});
