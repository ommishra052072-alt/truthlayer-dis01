import test from 'node:test';
import assert from 'node:assert/strict';
import {validCoordinates,googleMapsUrl,googlePlaceSearch} from '../src/map-utils.mjs';
test('Google Maps links encode coordinates and place names',()=>{
  assert.equal(validCoordinates('',0),null);
  assert.equal(googleMapsUrl(91,0),null);
  const url=new URL(googleMapsUrl(19.07,72.87));
  assert.equal(url.searchParams.get('api'),'1');
  assert.equal(url.searchParams.get('query'),'19.07,72.87');
  assert.equal(new URL(googlePlaceSearch('Mumbai, India')).searchParams.get('query'),'Mumbai, India');
});
