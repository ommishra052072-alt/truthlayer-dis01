import test from 'node:test';
import assert from 'node:assert/strict';
import { publicIPv4, resolvePublic, extractText } from './article.mjs';
import { openStore, similarity, groupReports } from './store.mjs';
import { imageBytes } from './ocr.mjs';
import { analyse } from './analysis.mjs';
import { createLimiter } from './limits.mjs';
import { searchSources, relevant, parseBingFeed } from './search.mjs';

test('blocks private, reserved and rebinding DNS answers',async()=>{
  for(const ip of ['127.0.0.1','10.2.3.4','169.254.169.254','192.168.1.1','100.64.0.1','::1']) assert.equal(publicIPv4(ip),false);
  assert.equal(publicIPv4('8.8.8.8'),true);
  await assert.rejects(resolvePublic('https://example.com',async()=>[{address:'8.8.8.8'},{address:'127.0.0.1'}]));
  await assert.rejects(resolvePublic('https://127.0.0.1'));
  await assert.rejects(resolvePublic('http://example.com'));
});
test('extracts visible article text',()=>{
  assert.equal(extractText('<script>bad()</script><p>Flood &amp; rain</p>'),'Flood & rain');
});
test('persists and groups local reports',()=>{
  const db=openStore(':memory:');
  try {
    db.save({id:'1',createdAt:'2026-01-01',claim:'Flood warning Nagpur'});
    db.save({id:'2',createdAt:'2026-01-02',claim:'Flood warning Nagpur'});
    assert.equal(db.list().length,2);
    assert.equal(groupReports(db.list())[0].length,2);
    assert.equal(similarity('Flood warning Nagpur','Flood warning Nagpur'),1);
  } finally {db.close();}
});
test('rejects non-image payloads',()=>{
  assert.throws(()=>imageBytes(Buffer.from('<svg/>').toString('base64')));
  assert.ok(imageBytes(Buffer.from([137,80,78,71,13,10,26,10]).toString('base64')).length);
});
test('AI requires two cited independent article hosts',async()=>{
  const review={claim:'Flood',status:'Supported',summary:'Review',evidence:[{id:'S1',relation:'supports',reason:'Text'}],uncertainty:[]};
  const fetcher=async()=>Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(review)}]}}]});
  const sources=[{id:'S1',url:'https://example.com/a',text:'Text'}];
  assert.equal((await analyse('Flood',sources,'English',fetcher,{GEMINI_API_KEY:'test',TRUTHLAYER_ENABLE_AI:'true'})).status,'Unverified');
  review.evidence.push({id:'S2',relation:'supports',reason:'Text'});
  sources.push({id:'S2',url:'https://example.org/b',text:'Text'});
  assert.equal((await analyse('Flood',sources,'English',fetcher,{GEMINI_API_KEY:'test',TRUTHLAYER_ENABLE_AI:'true'})).status,'Supported');
  assert.equal(await analyse('Flood',sources,'English',fetcher,{GEMINI_API_KEY:'test'}),null);
  assert.equal(await analyse('Flood',sources,'English',fetcher,{}),null);
});
test('search filters unsafe result links',async()=>{
  const data={articles:[{title:'Flood',url:'https://example.com/a'},{title:'Bad',url:'file:///etc/passwd'}]};
  assert.equal((await searchSources('Flood',async()=>Response.json(data))).length,1);
});
test('filters unrelated headlines and excludes demos from groups',()=>{
  assert.equal(relevant('Hiking in Canada','Flood warning in Nagpur'),false);
  assert.equal(relevant('Nagpur flood warning','Flood warning in Nagpur'),true);
  const reports=[{id:'1',claim:'Flood warning Nagpur',demo:true},{id:'2',claim:'Flood warning Nagpur'},{id:'3',claim:'Flood warning Nagpur'}];
  assert.deepEqual(groupReports(reports).map(g=>g.length),[1,2]);
});
test('unwraps Bing links to original HTTPS articles',()=>{
  const xml='<item><title>Nagpur flood warning</title><link>http://www.bing.com/news/apiclick.aspx?url=https%3A%2F%2Fexample.com%2Fnews&amp;ref=rss</link><pubDate>2026-01-01</pubDate></item>';
  assert.equal(parseBingFeed(xml,'Nagpur flood warning')[0].url,'https://example.com/news');
});
test('limits concurrent requests and resets request windows',()=>{
  let time=0;
  const acquire=createLimiter({maxConcurrent:1,maxRequests:2,windowMs:100,now:()=>time});
  const release=acquire('local'); assert.equal(acquire('local'),null);
  release();release();acquire('local')();
  assert.equal(acquire('local'),null);
  time=101;assert.equal(typeof acquire('local'),'function');
});
