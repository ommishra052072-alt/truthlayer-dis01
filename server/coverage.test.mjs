import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceCoverage } from '../src/evidence-coverage.mjs';
test('coverage counts distinct readable source hosts up to two',()=>{
  assert.equal(evidenceCoverage().percent,0);
  const sources=[{url:'https://www.example.com/a',readable:true},{url:'https://example.com/b',readable:true},{url:'invalid',readable:true},{url:'https://other.test',readable:false}];
  assert.equal(evidenceCoverage(sources).percent,50);
  assert.equal(evidenceCoverage([...sources,{url:'https://other.test/a',readable:true}]).percent,100);
});
