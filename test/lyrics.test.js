import test from 'node:test'; import assert from 'node:assert/strict';
import {cleanTitle,parseLRC,lineAt,fetchLyrics} from '../lib/lyrics.js';
test('cleanTitle',()=>{
 assert.deepEqual(cleanTitle('Arijit Singh - Kesariya (Official Video) | Sony','X'),{artist:'Arijit Singh',track:'Kesariya'});
 assert.deepEqual(cleanTitle('Blinding Lights ft. Someone','The Weeknd - Topic'),{artist:'The Weeknd',track:'Blinding Lights'});
});
test('parseLRC',()=>{
 const l=parseLRC('[ar:x]\n[00:10.00] hello big world\n[00:14.50] तुम ही हो');
 assert.equal(l[0].start,10); assert.equal(l[0].end,14.5); assert.equal(l[1].words.length,3);
 const s=l[0].words.map(w=>w.start); assert.ok(s[0]===10&&s[1]>s[0]&&s[2]>s[1]&&s[2]<14.5);
 assert.deepEqual(parseLRC(''),[]);
});
test('lineAt',()=>{const l=parseLRC('[00:05.00]a\n[00:09.00]b');
 assert.equal(lineAt(l,1),-1); assert.equal(lineAt(l,10),1); assert.equal(lineAt(l,6),0);});
test('fetchLyrics',async()=>{
 assert.equal(await fetchLyrics({artist:'a',track:'b',duration:100},()=>Promise.reject(new Error('off'))),null);
 const data=[{duration:200,syncedLyrics:'[00:01.00]far'},{duration:101,syncedLyrics:null},{duration:103,syncedLyrics:'[00:01.00]near'}];
 const r=await fetchLyrics({artist:'a',track:'b',duration:100},async()=>({ok:true,json:async()=>data}));
 assert.equal(r[0].text,'near');
});
test('cleanTitle keeps real words',()=>{
 for(const [i,o] of [['Lana Del Rey - Video Games','Video Games'],['Blur - Song 2 (Official Music Video)','Song 2'],['Elton John - Your Song','Your Song'],['Artist - Love Song','Love Song']])
  assert.equal(cleanTitle(i,'x').track,o);
 assert.equal(cleanTitle('Demo Song','A',true).track,'Demo Song');
 assert.equal(cleanTitle('Adele - Hello Official Video','x').track,'Hello');
 assert.equal(cleanTitle('Arijit - Kesariya Full Video Song','x').track,'Kesariya');
});
test('cleanTitle ft. in artist',()=>{
 assert.deepEqual(cleanTitle('Diljit Dosanjh ft. Sia - Hass Hass (Official Video)','x'),{artist:'Diljit Dosanjh',track:'Hass Hass'});
});
