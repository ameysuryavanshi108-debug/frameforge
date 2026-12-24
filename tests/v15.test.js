import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene} from 'three';
import {lips,trackMove,secondary} from '../src/craft.js';
import {sculptHair} from '../src/sculpt.js';
import {worldLayer} from '../src/world.js';
import {stageDirections} from '../src/director.js';

test('voice interpolates between measurements and rests in silence',()=>{
 const levels=[0,0,.08,.14,0,0,0];
 const at=t=>lips(levels,null,t);
 assert.equal(at(0).energy,0);
 assert.ok(at(.045).energy>at(.04).energy);
 assert.equal(at(.12).energy,0);
 assert.equal(at(2).energy,0);
 assert.equal(lips(null,null,0),null);
 const dark=lips(levels,levels.map(()=>0),.06),bright=lips(levels,levels,.06);
 assert.ok(dark.open>bright.open&&dark.width<bright.width);
});
test('hair roots stay fixed and secondary motion is seekable',()=>{
 const head=new Group();sculptHair(head,'Curtains','#45301a',false);
 const locks=head.children[0],rig={locks,hem:new Group()};
 for(const a of locks.geometry.morphAttributes.position){
   assert.equal(a.count,locks.geometry.attributes.position.count);
   assert.ok(a.array.every(Number.isFinite));
   for(let i=0;i<a.count;i+=80)assert.equal(Math.hypot(a.getX(i),a.getY(i),a.getZ(i)),0);
 }
 function sample(t){
   secondary(rig,t,1,t,1,.9,0,0);
   return [...locks.morphTargetInfluences,rig.hem.rotation.x,rig.hem.rotation.z];
 }
 const first=sample(.36);assert.notDeepEqual(sample(.9),first);assert.deepEqual(sample(.36),first);
});
test('tracking leaves space ahead of the runner and eases at either end',()=>{
 const move=(u,x)=>trackMove({e:{action:'run',from:{x:0,z:0},to:{x,z:1}},u},.5625);
 assert.ok(move(.5,-4).lead<0&&move(.5,4).lead>0&&move(.5,4).lead<.37);
 assert.equal(move(0,5).lead,0);assert.ok(move(1,5).lower<.00001);
 assert.equal(trackMove({e:null},1),null);
});
test('mailbox and lantern respond to directions, rewind and stay open across scenes',()=>{
 const {props}=stageDirections({text:'Blue opens the mailbox and lights the lantern.'});
 assert.deepEqual(props.map(p=>p.type),['Mailbox','Lantern']);
 assert.equal(stageDirections({text:'Blue: Open the mailbox.'}).props,undefined);
 const scene=new Scene(),render=worldLayer(scene);
 const state=(t,list=props)=>{
   render(list,[0,0],0,t,2);
   const [mail,lamp]=scene.children[0].children;
   return [mail.children.find(o=>o.isGroup).rotation.x,lamp.children.find(o=>o.material.emissive.getHex()).material.emissiveIntensity];
 };
 const closed=state(0),open=state(1);
 assert.ok(open.every(x=>x>1));assert.deepEqual(state(0),closed);
 assert.deepEqual(state(0,props.map(p=>({...p,trigger:-2}))),open);
});
import {canReach} from '../src/craft.js';
import {dialogue} from '../src/stage.js';
import {analyzeScenes} from '../src/story.js';
test('spoken scenes with an automatic glance can reach the handle',()=>{
 const scenes=['[Maya opens the mailbox in the park] Maya: Wait for me. I have a surprise for you!','[Maya runs right on castle street] Maya: Let’s go!'].map(line=>({...dialogue(line),duration:2,speaker:'narrator',action:'auto',expression:'auto'}));
 const story=analyzeScenes(scenes);
 assert.ok(canReach(story.plan[0].props[0].type,story.events[0][0].action));
 assert.equal(canReach('Mailbox','run'),false);
});
