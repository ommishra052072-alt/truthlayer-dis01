import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraDimensions,cameraErrorMessage} from '../src/camera-utils.mjs';
test('camera captures preserve aspect ratio and limit size',()=>{
  assert.deepEqual(cameraDimensions(4032,3024),{width:1600,height:1200});
  assert.deepEqual(cameraDimensions(480,640),{width:480,height:640});
  assert.throws(()=>cameraDimensions(0,100));
});
test('camera errors explain permission and device failures',()=>{
  assert.match(cameraErrorMessage({name:'NotAllowedError'}),/permission/i);
  assert.match(cameraErrorMessage({name:'NotFoundError'}),/No camera/);
  assert.match(cameraErrorMessage({name:'NotReadableError'}),/in use/);
});
