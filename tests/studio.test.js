import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,compile} from '../src/motion.js';
import {voiceLine,direct,heightAfterDrop,defaults,score,retime} from '../src/studio.js';

function storyboard(lines){
 const scenes=lines.map(text=>({text,duration:4}));
 const plans=lines.map(()=>({location:'classroom',named:true,ballType:'football'}));
 const seq=compile(plans,lines.map(line=>parse(line,4)));
 seq.forEach((s,i)=>s.offset=4*i);
 direct(plans,seq,scenes);
 return {seq,scenes};
}
test('carry across a reaction, drop and leave the ball behind',()=>{
 const {seq}=storyboard(['Blue walked into the classroom carrying a football.','Red looked surprised, stood up and pointed at Blue.','Blue dropped the ball and ran outside.','Red waved.']);
 assert.equal(seq[0].tracks[0][0].action,'walk');
 assert.equal(seq[1].cues[0].held,0);
 assert.deepEqual(seq[1].tracks[1].map(e=>e.action),['look','stand','point']);
 assert.equal(seq[2].cues.at(-1).held,null);
 assert.equal(seq[3].cues[0].rest.time,8);
 assert.ok(seq[3].cues[0].rest.x!==seq[3].start[0].x);
});
test('gravity, restitution and settling remain deterministic',()=>{
 assert.equal(heightAfterDrop(0,false),1.58);
 assert.ok(heightAfterDrop(.8,true)>heightAfterDrop(.8,false));
 for(const basket of [true,false]){
   for(let k=0;k<=1000;k++)assert.ok(heightAfterDrop(k/100,basket)>=0);
   assert.equal(heightAfterDrop(10,basket),0);
 }
});
test('neural casting, pacing and overrides',()=>{
 const {seq,scenes}=storyboard(['Red replied.']);
 assert.deepEqual(voiceLine(scenes[0],seq[0].tracks,'sad',defaults).synthesis,{voice:'af_heart',speed:.84});
 assert.deepEqual(voiceLine({neural:'af_bella',tone:'neutral'},seq[0].tracks,'happy',defaults).synthesis,{voice:'af_bella',speed:1});
});
test('score defaults to off and stays inside the scene timeline',()=>{
 const {seq,scenes}=storyboard(['Blue runs.','Red jumps.']);
 assert.deepEqual(score(defaults,seq,scenes),[]);
 const notes=score({...defaults,music:'Glow',effects:true},seq,scenes);
 assert.ok(notes.some(n=>n.at===7.2));
 assert.ok(notes.every(n=>n.at>=0&&n.at<8));
});
test('beat edits keep parallel performers aligned when narration changes duration',()=>{
 const e=parse('Blue runs while Red waves, then Blue jumps.',4);
 const out=retime(e,[.7],10);
 assert.equal(out[0].end,7);assert.equal(out[1].end,7);assert.equal(out[2].start,7);assert.equal(out[2].end,10);
 assert.equal(retime(e,[1.2],4),e);
});
