import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Box3} from 'three';
import {objects,worldLayer} from '../src/world.js';
import {catalogue,newItem,scriptItems} from '../src/catalog.js';
import {stageDirections} from '../src/director.js';
import {analyzeScenes} from '../src/story.js';
const plan=direction=>analyzeScenes([stageDirections({direction,duration:3,text:'Hello!'})]);
test('every catalogue item has a finite model, rewinds and can be removed',()=>{
 const scene=new Scene(),show=worldLayer(scene);
 assert.equal(Object.keys(catalogue).length,17);
 for(const type of Object.keys(catalogue)){
   assert.ok(objects.includes(type));
   const p={...newItem(type),trigger:.1};
   const sample=t=>new Box3().setFromObject(show([p],[0,0],0,t,t)[0]);
   const initial=sample(0);assert.ok(!initial.isEmpty()&&initial.max.toArray().every(Number.isFinite));
   sample(.7);assert.ok(initial.equals(sample(0)),type);
 }
 assert.equal(show([],[0,0],0,0).length,0);
});
test('distinct handheld objects attach to named performers without a default meal',()=>{
 const a=plan('Maya holds a phone while Leo drinks water');
 assert.deepEqual(a.plan[0].props.map(p=>[p.type,p.owner,p.use]),[['Phone',0,'hold'],['Water bottle',1,'sip']]);
 assert.ok(a.actions[0].visible[1]);
 assert.ok(a.actions[0].cues.every(c=>!c.food.length));
 assert.equal(plan('Red eats pizza').plan[0].props[0].owner,1);
});
test('transport directions do not initiate sports, and sports keep their original ball',()=>{
 const a=plan('A train passes the station');
 assert.equal(a.plan[0].props[0].type,'Train');
 assert.ok(a.events[0].every(e=>e.action!=='pass'));
 assert.equal(plan('Blue kicks a football').plan[0].props.length,0);
 assert.equal(plan('Blue passes a basketball to Red').events[0][0].action,'pass');
 assert.deepEqual(scriptItems('A bat and ball are on the ground').map(p=>p.type),['Cricket bat','Ball']);
});
test('ordinary dialogue and background references do not generate items',()=>{
 for(const text of ['Blue: Check your phone','Red never opens a laptop','Blue waits at the train station','Blue looks across the water','He said "Open my laptop"'])assert.equal(stageDirections({text}).props,undefined);
 assert.equal(scriptItems('Blue opens a laptop')[0].type,'Laptop');
});
