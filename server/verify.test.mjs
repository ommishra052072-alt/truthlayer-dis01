import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, validateInput, verify } from './verify.mjs';

test('rejects invalid inputs and unsafe URL schemes', () => {
  assert.ok(validateInput(null));
  assert.ok(validateInput({inputType:'url',content:'javascript:alert(1)'}));
  assert.ok(validateInput({inputType:'text',content:' '}));
  assert.equal(validateInput({inputType:'url',content:'https://example.com'}),null);
});
test('parses only HTTPS headline links', () => {
  const feed='<item><title>Flood &amp; rain</title><link>https://example.com/a</link><source>News</source></item><item><title>Bad</title><link>javascript:bad</link></item>';
  const sources=parseFeed(feed);
  assert.equal(sources.length,1);
  assert.equal(sources[0].name,'Flood & rain');
});
test('retrieval failure remains unverified without invented sources', async () => {
  const result=await verify({inputType:'text',content:'Flood report'},async()=>{throw Error('offline');});
  assert.equal(result.status,'Unverified');
  assert.equal('confidence' in result,false);
  assert.deepEqual(result.sources,[]);
});
test('retrieved headlines remain unverified', async () => {
  const result=await verify({inputType:'text',content:'Flood report'},async()=>new Response('<rss><item><title>Flood</title><link>https://example.com/news</link></item></rss>'),async()=>({url:'https://example.com/news',text:'Article text for review.'}));
  assert.equal(result.sources.length,1);
  assert.equal(result.status,'Unverified');
});
