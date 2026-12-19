import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccessControl } from './auth.mjs';
test('requires a strong password when access protection is required',()=>{
  assert.throws(()=>createAccessControl({TRUTHLAYER_REQUIRE_AUTH:'true'}));
  assert.throws(()=>createAccessControl({TRUTHLAYER_PASSWORD:'short'}));
});
test('protects routes and accepts the configured credentials',()=>{
  const guard=createAccessControl({TRUTHLAYER_REQUIRE_AUTH:'true',TRUTHLAYER_USERNAME:'reviewer',TRUTHLAYER_PASSWORD:'synthetic-test-password'});
  let status,passed=false;
  const res={setHeader(){},writeHead(s){status=s;},end(){}};
  const req={headers:{},socket:{remoteAddress:'test'}};
  guard(req,res,()=>{passed=true;});
  assert.equal(status,401); assert.equal(passed,false);
  req.headers.authorization='Basic '+Buffer.from('reviewer:synthetic-test-password').toString('base64');
  guard(req,res,()=>{passed=true;}); assert.equal(passed,true);
});
