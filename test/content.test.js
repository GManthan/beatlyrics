import test from 'node:test'; import assert from 'node:assert/strict';
import vm from 'node:vm'; import fs from 'node:fs';
test('re-injection after extension reload listens again',()=>{
 const code=fs.readFileSync(new URL('../content.js',import.meta.url),'utf8');
 const listeners=[]; const g={addEventListener(){},removeEventListener(){},setInterval,clearInterval};
 g.window=g; const make=()=>({runtime:{id:'x',onConnect:{addListener:f=>listeners.push(f),removeListener(){}}}});
 vm.createContext(g); g.chrome=make(); vm.runInContext(code,g);
 g.chrome.runtime.id=undefined; g.chrome=make(); vm.runInContext(code,g);
 assert.equal(listeners.length,2);});
