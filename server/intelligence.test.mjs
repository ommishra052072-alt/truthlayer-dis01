import test from 'node:test';
import assert from 'node:assert/strict';
import {locatedReports,locationGroups,comparisonRows,timelineEvents} from '../src/intelligence-data.mjs';
test('map excludes demos and invalid coordinates',()=>{
  const valid={id:'a',location:{lat:0,lon:0}};
  assert.deepEqual(locatedReports([valid,{...valid,demo:true},{location:{lat:91,lon:2}},{location:{lat:null,lon:2}}]),[valid]);
});
test('comparison preserves unassessed sources without inventing relations',()=>{
  const rows=comparisonRows({sources:[{id:'S1'},{id:'S2'}],evidence:[{id:'S1',relation:'supports'},{id:'X',relation:'supports'}]});
  assert.equal(rows[0].assessments.length,1);
  assert.equal(rows[1].assessments.length,0);
});
test('timeline orders dated events and deduplicates sources',()=>{
  const source={url:'https://example.org/a',publishedAt:'2025-01-01',kind:'Related headline'};
  const events=timelineEvents([{id:'1',createdAt:'2025-01-03',sources:[source]},{id:'2',createdAt:'2025-01-02',sources:[source]},{id:'demo',demo:true,createdAt:'2025-01-04'}]);
  assert.deepEqual(events.map(e=>e.type),['report','report','published']);
});

test('coincident locations share a marker',()=>{
  const location={lat:19,lon:72};
  assert.deepEqual(locationGroups([{id:'1',location},{id:'2',location},{id:'3',location:{lat:20,lon:72}}]).map(g=>g.length),[2,1]);
});
test('demo timeline entries require explicit inclusion',()=>{
  const reports=[{id:'demo',demo:true,createdAt:'2026-01-01'}];
  assert.equal(timelineEvents(reports).length,0);
  assert.equal(timelineEvents(reports,{includeDemo:true})[0].type,'report');
});