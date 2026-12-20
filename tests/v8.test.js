import test from 'node:test';
import assert from 'node:assert/strict';
import {srt,dip,speechTime,wordIndex,composite} from '../src/finish.js';
import {defaults,score,voiceLine} from '../src/studio.js';
import {phrases} from '../src/delivery.js';

test('SRT clocks carry rounded milliseconds into the next minute and hour',()=>{
 const text=srt([{start:59.9997,end:3601.231,text:'Hello\n\n世界'}]);
 assert.equal(text,'1\n00:01:00,000 --> 01:00:01,231\nHello\n世界\n');
 assert.equal(srt([]),'');
});
test('scene dips meet at the cut without hiding the first or last frame',()=>{
 for(const duration of [.18,3,20]){
   assert.equal(dip(0,duration,0,2),0);
   assert.equal(dip(duration,duration,0,2),1);
   assert.equal(dip(0,duration,1,2),1);
   assert.equal(dip(duration/2,duration,1,3),0);
   assert.equal(dip(duration,duration,1,2),0);
 }
});
test('speech clock holds on pauses, respects scene offsets and falls back for silence',()=>{
 const track=new Float32Array(150);
 track.fill(.08,50,65);track.fill(.1,85,100);
 assert.equal(speechTime(track,1,1,.4),.5);
 assert.equal(speechTime(track,1,1,.69),.5);
 assert.equal(speechTime(track,0,1,.3),.3);
 assert.equal(speechTime(null,0,1,.6),.6);
 assert.equal(wordIndex(['wait','there'],1),1);
});
test('Expressive preserves speaker choice and varies timing at contrasts',()=>{
 const line=voiceLine({text:'Red: I looked, but nobody was there.',tone:'sad'},[],null,{...defaults,delivery:'Expressive'});
 const quiet=phrases(line.text,line.delivery,line.synthesis.speed);
 const urgent=phrases(line.text,{...line.delivery,tone:'angry'},1.14);
 assert.deepEqual(quiet.map(v=>v.text),['I looked,','but nobody was there.']);
 assert.ok(quiet[0].pause>urgent[0].pause&&quiet[1].speed<urgent[1].speed);
 assert.ok(quiet.every(v=>v.speed>=.78&&v.speed<=1.19));
});
test('ducking reduces music only during speech without shifting sound cues',()=>{
 const scenes=[{duration:3,keys:{Sound:[{at:.5,v:'Pulse'}]}}];
 const config={...defaults,music:'Glow',finish:{duck:true}};
 const track=new Float32Array(150);track.fill(.04,0,26);
 const clean=score(config,[],scenes),mixed=score(config,[],scenes,track);
 assert.deepEqual(mixed[0],clean[0]);
 assert.ok(mixed[1].gain<clean[1].gain);
 assert.deepEqual(mixed.at(-1),clean.at(-1));
});
test('cast and faceless compositors balance context state and honour caption switch',()=>{
 for(const shorts of [false,true])for(const layout of ['Headline','Stack','Punch','Ribbon']){
   let depth=0,words=[];
   const ctx={canvas:{width:480,height:854},save(){depth++},restore(){depth--},
     fillText(text){words.push(text)},measureText(text){return {width:text.length*16}},
     createLinearGradient(){return {addColorStop(){}}},translate(){},scale(){},fillRect(){},
     beginPath(){},moveTo(){},arc(){},rect(){},fill(){}};
   composite(ctx,{duration:2,text:'Hi again'},.05,2.05,1,2,shorts,false,
     {weather:'Snow',transition:'Iris',grade:'Dusk',layout});
   assert.equal(depth,0);assert.equal(words.length>0,shorts);
 }
});
