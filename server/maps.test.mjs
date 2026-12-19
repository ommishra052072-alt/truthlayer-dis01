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

test('map endpoints expose only availability until preview is requested',async()=>{
  const {apiMiddleware}=await import('./verify.mjs');
  const previous=process.env.GOOGLE_MAPS_EMBED_API_KEY;
  process.env.GOOGLE_MAPS_EMBED_API_KEY=key;
  async function request(url) {
    let status,body;
    await apiMiddleware({url,method:'GET',headers:{host:'localhost'}},{
      writeHead(code){status=code;},end(data){body=JSON.parse(data);}
    },()=>{throw Error('Unexpected pass-through');});
    return {status,body};
  }
  try {
    const settings=await request('/api/map-settings');
    assert.deepEqual(settings,{status:200,body:{googleMapsEmbedAvailable:true}});
    assert.equal((await request('/api/map-embed?lat=91&lon=0')).status,400);
    const preview=await request('/api/map-embed?lat=19&lon=72');
    assert.equal(preview.status,200);
    assert.equal(new URL(preview.body.url).searchParams.get('q'),'19,72');
  } finally {
    if(previous===undefined) delete process.env.GOOGLE_MAPS_EMBED_API_KEY;
    else process.env.GOOGLE_MAPS_EMBED_API_KEY=previous;
  }
});