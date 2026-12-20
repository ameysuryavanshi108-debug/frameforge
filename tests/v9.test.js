import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogue,performanceEvents,beatsFrom,stageMap,place,splitBeats,shotOptions,estimate} from '../src/stage.js';
import {parse,compile,ids,sampleCast} from '../src/motion.js';
import {voiceLine,defaults,retime} from '../src/studio.js';
import {composite} from '../src/finish.js';

test('bracket directions stay out of spoken text, preserving other brackets',()=>{
 assert.deepEqual(dialogue('[Red waves in the metro] Where are you?'),{direction:'Red waves in the metro',text:'Where are you?'});
 assert.equal(dialogue('[Red dances]').text,'[Red dances]');
 assert.equal(dialogue('Look [up]').text,'Look [up]');
});
test('all five independent cues compile in parallel and survive a voice duration change',()=>{
 const verbs=['cheer','shrug','dance','duck','bow'];
 const actors=Object.fromEntries(ids.map((id,i)=>[id,{action:verbs[i]}]));
 const beats=[{weight:1,actors},{weight:2,actors:{other:{action:'wave'}}}];
 const a=performanceEvents(beats,6);
 const b=performanceEvents(beatsFrom(a,6),12);
 assert.equal(b[5].start,4);
 const [seq]=compile([{location:'garden',named:true}],[b]);
 assert.deepEqual(sampleCast(seq,2).map(s=>s.e.action),verbs);
 assert.equal(sampleCast(seq,5)[1].e.action,'wave');
 assert.ok(seq.visible.every(Boolean));
});
test('new gestures resolve from scripts and use retimed cuts',()=>{
 const events=parse('Blue bows then shrugs then cheers then dances then ducks.',5);
 assert.deepEqual(events.map(e=>e.action),['bow','shrug','cheer','dance','duck']);
 const timed=retime(events,[.1,.2,.4,.9],5);
 const beats=beatsFrom(timed,5);
 assert.equal(performanceEvents(beats,10)[1].start,1);
 const [left,right]=splitBeats(beats,.3);
 assert.equal(left.length,3);assert.equal(right.length,3);
 assert.equal(performanceEvents(left,3).at(-1).end,3);
 assert.equal(performanceEvents(right,7)[0].start,0);
});
test('floor placement rejects collisions and carries only across matching locations',()=>{
 const marks={lead:{x:0,z:2}};
 const [a,b,c]=compile([{location:'metro',marks},{location:'metro'},{location:'forest'}],Array.from({length:3},()=>parse('Blue waves.')));
 assert.equal(stageMap(a)[0].z,2);
 assert.deepEqual(b.start,a.start);
 assert.notEqual(stageMap(c)[0].z,2);
 assert.equal(place(stageMap(a),'other',.5,7/12),null);
 assert.deepEqual(place([],'lead',1,0),{x:7,z:-4});
});
test('explicit actor voice wins over staged actions',()=>{
 const studio={...defaults,cast:ids.map((id,i)=>({voice:'v'+i}))};
 const line={text:'Purple: Hi',direction:'Green waves'};
 assert.equal(voiceLine(line,[],null,studio).synthesis.voice,'v4');
 assert.equal(voiceLine({...line,speaker:'extra1'},[],null,studio).synthesis.voice,'v3');
});
test('scene grades inherit project weather without changing other shots',()=>{
 const global={grade:'Dusk',weather:'Snow'};
 assert.deepEqual(shotOptions({look:{grade:'Amber'}},global),{grade:'Amber',weather:'Snow'});
 assert.equal(shotOptions({},global).grade,'Dusk');
 assert.equal(estimate(480,30,6).frames,180);
 assert.ok(estimate(1080,60,6).mb>estimate(480,30,6).mb);
});
test('classic captions reach the last words and a separate title cannot replace captions',()=>{
 const words=[];
 const ctx={canvas:{width:480,height:854},save(){},restore(){},translate(){},fillRect(){},
  fillText(t){words.push(t)},measureText(t){return {width:t.length*80}}};
 const scene={text:'one two three four five six seven',duration:4,headline:'Train'};
 composite(ctx,scene,3.99,3.99,0,1,false,true);
 assert.ok(words.includes('seven'));assert.ok(words.includes('Train'));
 assert.ok(!words.includes('one'));
});
