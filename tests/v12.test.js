import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3,Group} from 'three';
import {coverage,placeShot,splitShots,subjectFor,frameShot,suggestShots} from '../src/shots.js';
import {score,voiceLine} from '../src/studio.js';
import {analyzeScenes} from '../src/story.js';
import {composite} from '../src/finish.js';

const shots=coverage('Conversation',4);
test('short clips avoid strobing and long conversations reach the listener',()=>{
 assert.equal(coverage('Adventure',.8).length,1);
 assert.deepEqual(shots.map(s=>s.at),[0,.25,.5,.75]);
 assert.equal(shots[2].angle,'Reaction');
});
test('adding or replacing cuts preserves chronological order and source',()=>{
 const added=placeShot(shots,{at:.4,angle:'Orbit'});
 assert.deepEqual(added.map(s=>s.at),[0,.25,.4,.5,.75]);
 assert.equal(placeShot(added,{at:.4,angle:'Follow'}).length,5);
 assert.equal(shots.length,4);
});
test('scene splitting rebases cuts and carries the active camera',()=>{
 const [a,b]=splitShots(shots,.625);
 assert.deepEqual(a.map(s=>s.at),[0,.4,.8]);
 assert.equal(b[0].angle,'Reaction');assert.equal(b[0].at,0);
 assert.equal(b[1].at,1/3);
 assert.equal(splitShots(shots,.5)[1].length,2);
 assert.deepEqual(splitShots(shots.slice(1),.2)[1].map(s=>s.angle),['Portrait','Reaction','Portrait']);
});
test('reaction, offscreen speaker and explicit character overrides',()=>{
 const visible=[false,true,true];
 assert.equal(subjectFor(visible,1,1,shots[2]),2);
 assert.equal(subjectFor(visible,0,2,shots[1]),2);
 assert.equal(subjectFor(visible,1,2,{subject:2}),2);
 assert.equal(subjectFor([true],0,0,shots[2]),0);
});
test('glide is reproducible while scrubbing, even with a moving subject',()=>{
 const cast=[0,1].map(i=>{const group=new Group();group.position.x=i*4;return {group}});
 const lane=shots.map((s,i)=>({...s,glide:i===2}));
 function sample(t){
   const pos=new Vector3(0,4,10),target=new Vector3();
   frameShot(lane,t,4,[true,true],0,0,cast,pos,target,.56);
   return target.x;
 }
 assert.equal(sample(.5),0);assert.equal(sample(.7),4);
 const mid=sample(.55);assert.ok(mid>0&&mid<4);
 sample(.05);assert.equal(sample(.55),mid);
 cast[1].group.position.x=8;assert.equal(sample(.7),8);
});
test('ambience respects boundaries, global mute and scene mute',()=>{
 const scenes=[{duration:2},{duration:3,ambience:'Wind'},{duration:1,ambience:'Surf',ambienceLevel:0}];
 assert.equal(score({volume:0},[],scenes).length,0);
 const notes=score({volume:50},[],scenes);
 assert.equal(notes.length,1);assert.equal(notes[0].at,2);assert.equal(notes[0].length,3);
 assert.equal(notes[0].kind,'Wind');
});
test('shot metadata survives speech preparation without changing dialogue',()=>{
 const scene={text:'Blue: Hello!',direction:'Blue waves',duration:4,shots};
 const a=analyzeScenes([scene]);
 const result=voiceLine(scene,a.actions[0].tracks,a.expressions[0],{cast:[]},a.plan[0]);
 assert.equal(result.synthesis.spoken,'Hello!');assert.deepEqual(result.shots,shots);
});
test('particle and mist overlays replay identically for a given timestamp',()=>{
 function draw(weather,time){
   const calls=[],ctx=new Proxy({canvas:{width:480,height:854}},{get:(o,k)=>o[k]??((...args)=>{calls.push([k,...args]);return {addColorStop(){}}})});
   composite(ctx,{duration:4},time,time,0,1,false,false,{weather});
   return calls;
 }
 for(const weather of ['Fireflies','Petals','Mist']){
   assert.deepEqual(draw(weather,2),draw(weather,2));
   assert.notDeepEqual(draw(weather,1),draw(weather,2));
 }
});
test('auto direction respects manual cameras, paired actions and short clips',()=>{
 const seq={visible:[true,true],tracks:[[{action:'talk'}]]};
 const scene={duration:4},plan={speaker:0};
 const edited=suggestShots(scene,plan,seq);
 assert.equal(edited.shots[2].angle,'Reaction');
 for(const s of [edited,{...scene,follow:'lead'},{...scene,keys:{Camera:[{}]}},{duration:1}]){
   assert.equal(suggestShots(s,plan,seq),s);
 }
 seq.tracks[0][0].action='run';
 assert.equal(suggestShots(scene,plan,seq).shots[1].angle,'Follow');
 for(const action of ['kick','handshake','high-five']){
   seq.tracks[0][0].action=action;
   assert.equal(suggestShots(scene,plan,seq),scene);
 }
});
