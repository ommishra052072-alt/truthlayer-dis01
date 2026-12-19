import test from 'node:test';
import assert from 'node:assert/strict';
import {locationCoordinates,locationErrorMessage} from '../src/location-utils.mjs';
test('formats valid coordinates and rejects invalid locations',()=>{
  assert.deepEqual(locationCoordinates({latitude:19.076,longitude:72.8777}),{lat:'19.076000',lon:'72.877700'});
  assert.throws(()=>locationCoordinates({latitude:91,longitude:0}));
  assert.throws(()=>locationCoordinates({latitude:NaN,longitude:0}));
});
test('location errors offer manual entry',()=>{
  for(const code of [1,2,3,0]) assert.match(locationErrorMessage({code}),/manually/);
});
