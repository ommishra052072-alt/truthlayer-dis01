import test from 'node:test';
import assert from 'node:assert/strict';
import {mapsEmbedKey,mapsEmbedUrl} from './maps.mjs';
const key='AIza'+'x'.repeat(35);
test('maps embeds require a dedicated browser key and valid coordinates',()=>{
  const env={GOOGLE_MAPS_EMBED_API_KEY:key};
  const url=new URL(mapsEmbedUrl(19.07,72.87,env));
  assert.equal(url.hostname,'www.google.com');
  assert.equal(url.searchParams.get('q'),'19.07,72.87');
  assert.equal(mapsEmbedUrl(91,0,env),null);
  assert.equal(mapsEmbedUrl('',0,env),null);
  assert.equal(mapsEmbedKey({...env,GEMINI_API_KEY:key}),null);
  assert.equal(mapsEmbedKey({}),null);
});

test('removed map endpoints return 404',async()=>{
  const {apiMiddleware}=await import('./verify.mjs');
  for(const url of ['/api/map-settings','/api/map-embed?lat=19&lon=72']) {
    let status,body;
    await apiMiddleware({url,method:'GET',headers:{host:'localhost'}},{
      writeHead(code){status=code;},end(data){body=JSON.parse(data);}
    },()=>{throw Error('Unexpected pass-through');});
    assert.equal(status,404);
    assert.deepEqual(body,{error:'Not found.'});
  }
});