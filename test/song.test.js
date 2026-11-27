import test from 'node:test'; import assert from 'node:assert/strict';
import {createSongTracker} from '../lib/song.js';
const s=(title,duration,ad=false)=>({title,artist:'a',duration,ad});
test('waits for stable length, reloads if it changes',()=>{const f=createSongTracker();
 let r=f(s('one',200),0); assert.equal(r.reset,true); assert.equal(r.load,false);
 assert.equal(f(s('one',200),500).load,true); assert.equal(f(s('one',200),750).load,false);
 r=f(s('two',200),1000); assert.equal(r.reset,true); // old length still reported
 assert.equal(f(s('two',200),1500).load,true);
 assert.equal(f(s('two',310),1750).load,false);
 r=f(s('two',310),2250); assert.equal(r.load,true); assert.equal(r.reset,false);});
test('clears at once without a length; ignores adverts',()=>{const f=createSongTracker();
 assert.equal(f(s('one',0),0).reset,true); assert.equal(f(s('one',0),900).load,false);
 assert.deepEqual(f(s('ad',15,true),1000),{reset:false,load:false});
 assert.equal(f(s('one',15),1250).load,false); assert.equal(f(s('one',15),1900).load,false);
 f(s('one',200),2100); assert.equal(f(s('one',200),2600).load,true);});
