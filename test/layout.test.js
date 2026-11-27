import test from 'node:test'; import assert from 'node:assert/strict';
import {layoutRows,wordPose,VARIANTS} from '../lib/layout.js';
const w=t=>t.split(' ').map((text,start)=>({text,start}));
test('rows keep order with one hero word on its own row',()=>{
 const r=layoutRows(w('we are dancing in the light'));
 assert.equal(r.flat().map(x=>x.text).join(' '),'we are dancing in the light');
 assert.equal(r.flat().filter(x=>x.hero).length,1);
 assert.deepEqual(r.find(x=>x[0].hero).map(x=>x.text),['dancing']);
 assert.deepEqual(layoutRows([]),[]);});
test('every entrance starts hidden and ends at rest',()=>{
 for(let v=0;v<VARIANTS;v++){assert.equal(wordPose(v,0,0).o,0);
  assert.deepEqual(wordPose(v,1,0),{x:0,y:0,z:0,rx:0,ry:0,rz:0,o:1});}});
test('at least ten distinct entrances',()=>{
 assert.ok(VARIANTS>=10);
 const seen=new Set([...Array(VARIANTS).keys()].map(v=>JSON.stringify([wordPose(v,.3,0),wordPose(v,.3,1)])));
 assert.equal(seen.size,VARIANTS);});
