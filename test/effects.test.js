import test from 'node:test'; import assert from 'node:assert/strict';
import {createMixer,EFFECTS} from '../lib/effects.js';
const settle=(m,c,from,to)=>{let w;for(let t=from;t<=to;t+=100)w=m(c,t);return w;};
test('chosen effect fades in and the others switch fully off',()=>{const m=createMixer();
 settle(m,'smoke',0,100);const half=m('waves',200);assert.ok(half[EFFECTS.indexOf('waves')]<1);
 const w=settle(m,'waves',300,4000);assert.deepEqual(w,EFFECTS.map(e=>e==='waves'?1:0));});
test('auto visits every effect, 18 s each',()=>{const m=createMixer();const seen=[];
 for(let i=0;i<EFFECTS.length;i++){const w=settle(m,'auto',i*18000,i*18000+17900);seen.push(EFFECTS[w.indexOf(1)]);}
 assert.deepEqual(seen,EFFECTS);});
