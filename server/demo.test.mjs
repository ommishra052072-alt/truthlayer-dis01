import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoClaim,demoUrl} from '../src/demo-example.mjs';
import {extractImage} from './ocr.mjs';
test('historical demo card is readable by the OCR engine',async()=>{
  const image=readFileSync(new URL('../src/assets/historical-demo.png',import.meta.url));
  const text=await extractImage(image.toString('base64'));
  assert.match(text,/26 December 2004/);
  assert.match(text,/magnitude 9\.1/);
  assert.match(text,/tsunami in the Indian Ocean/);
  assert.match(demoClaim,/northern Sumatra/);
  assert.equal(new URL(demoUrl).protocol,'https:');
});
