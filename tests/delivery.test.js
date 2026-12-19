import test from 'node:test';
import assert from 'node:assert/strict';
import {phrases,spaceLine} from '../src/delivery.js';
import {defaults,voiceLine} from '../src/studio.js';

test('natural narration keeps scene and cast choices above narrator defaults',()=>{
 const studio={...defaults,narrator:'af_heart'};
 const scene={text:'Blue: Stop!'};
 const tracks=[[{action:'talk'}]];
 assert.equal(voiceLine(scene,tracks,'neutral',studio).synthesis.voice,'af_bella');
 assert.equal(voiceLine({...scene,neural:'af_heart'},tracks,'neutral',studio).synthesis.voice,'af_heart');
 assert.equal(voiceLine(scene,[],'neutral',studio).synthesis.voice,'af_heart');
});
test('pauses and pacing depend on punctuation and delivery',()=>{
 const [a,b]=phrases('Blue: Wait… did you hear that?');
 assert.equal(a.text,'Wait…');assert.equal(b.text,'did you hear that?');
 assert.ok(a.pause>b.pause);
 assert.ok(phrases('Hello!',{style:'Storyteller'})[0].speed<phrases('Hello!')[0].speed);
 assert.ok(phrases('Hello!',{change:true})[0].pause>phrases('Hello!')[0].pause);
 assert.deepEqual(phrases('Red: Wait… why?',{style:'Classic'},1.12),[{text:'Wait… why?',speed:1.12,pause:0}]);
});
test('only trim outer padding, preserve a breath, add silence without clipping',()=>{
 const s=new Float32Array(20000);
 s.fill(.2,3000,4000);s.fill(-.3,5300,6200);
 const out=spaceLine(s,6000,false);
 assert.equal(out.length,9200);
 assert.deepEqual(out.slice(960,4160),s.slice(3000,6200));
 assert.equal(out[0],0);assert.equal(out.at(-1),0);
 assert.throws(()=>spaceLine(new Float32Array(500),1200,true),/silence/);
});
