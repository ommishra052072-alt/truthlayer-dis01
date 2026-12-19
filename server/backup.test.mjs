import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from './analysis.mjs';

test('Gemini retries a rate-limited primary with the server-side backup', async () => {
  const keys=[];
  const fetcher=async (_url,options)=>{
    keys.push(options.headers['x-goog-api-key']);
    if(keys.length===1) return {ok:false,status:429};
    return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({
      claim:'Flood',status:'Unverified',summary:'Insufficient evidence',evidence:[],uncertainty:[]
    })}]}}]})};
  };
  const result=await analyse('Flood',[],'English',fetcher,{
    TRUTHLAYER_ENABLE_AI:'true',GEMINI_API_KEY:'primary-test',GEMINI_BACKUP_API_KEY:'backup-test'
  });
  assert.deepEqual(keys,['primary-test','backup-test']);
  assert.equal(result.status,'Unverified');
});
