import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene} from 'three';
import {analyzeScenes} from '../src/story.js';
import {styleSet,buildFace,autoPortrait,dialogueMood} from '../src/videoStyles.js';
import {setSwitcher} from '../src/sets.js';
import {styleAvatar} from '../src/looks.js';

test('keep explicit settings, inherited location, and the original town',()=>{
 const {plan}=analyzeScenes(['Blue: Hey','Red: Hello','We walk down the road','Blue: Wait','At the park'].map(text=>({text,duration:3})));
 assert.deepEqual(plan.map(p=>styleSet('film',p)),['skylineStudio','skylineStudio','road','road','park']);
 assert.deepEqual(plan.map(p=>styleSet('classic',p)),plan.map(p=>p.location));
 assert.equal(styleSet('voxel',plan[0]),'lanternHall');
 const manual=analyzeScenes([{text:'Hello',duration:2,locationOverride:'road'}]);
 assert.equal(styleSet('film',manual.plan[0]),'road');
});
test('sets are batched, reusable and restore the town',()=>{
 const scene=new Scene(),town=new Group(),swap=setSwitcher(scene,[town]);
 for(const id of ['lanternHall','skylineStudio','lanternHall']){
   swap(id);assert.equal(town.visible,false);
   const sets=scene.children.filter(s=>s.visible);
   assert.equal(sets.length,1);assert.ok(sets[0].children.length<=3);
   assert.ok(sets[0].children.every(m=>m.isInstancedMesh));
 }
 assert.equal(scene.children.length,2);swap('road');assert.equal(town.visible,true);
});
test('both faces support existing expression controls and distinct silhouettes',()=>{
 const profile={skin:'#cc8866',hair:'#302010',outfit:'Classic'};
 for(const mode of ['voxel','film']){
   const head=new Group(),torso=new Group();
   const face=buildFace(head,mode,profile,0);
   assert.equal(head.children[0].geometry.type,mode==='voxel'?'BoxGeometry':'SphereGeometry');
   styleAvatar(profile,0,head,torso,profile.hair,'#2156bb',mode);
   assert.equal(head.children.some(c=>c.isInstancedMesh),mode==='voxel');
   for(const k of ['leftEye','rightEye','leftBrow','rightBrow','mouth','smile'])assert.equal(face[k].parent,head);
 }
});
test('dialogue framing respects manual shots, action beats and prop interactions',()=>{
 const plan={speaker:0},can=(scene,action='talk')=>autoPortrait(scene,plan,action,'cinematic');
 assert.ok(can({}));
 for(const scene of [{follow:'other'},{shots:[{at:0}]},{keys:{Camera:[{}]}},{look:{motion:'Orbit'}}])assert.ok(!can(scene));
 assert.ok(!can({},'kick'));assert.ok(!can({},'walk'));
 assert.ok(!autoPortrait({},plan,'talk','wide'));
 plan.props=[{type:'Phone'}];assert.ok(!can({}));
});
test('offline dialogue classification abstains on unrelated lines',()=>{
 assert.equal(dialogueMood('Finally, we did it!'),'happy');
 assert.equal(dialogueMood('I miss you so much.'),'sad');
 assert.equal(dialogueMood('Take the train tomorrow.'),undefined);
});

test('installed model interface supplies only valid directions and releases the session',async t=>{
 const {aiPlan,applyPlan}=await import('../src/director.js');
 const scenes=[{text:'Blue: I have a message.',duration:3,cameraOverride:'wide'}];
 let closed=false;
 const original=globalThis.LanguageModel;
 t.after(()=>{if(original===undefined)delete globalThis.LanguageModel;else globalThis.LanguageModel=original;});
 globalThis.LanguageModel={availability:async()=>'available',create:async()=>({
   prompt:async()=>'[{"cameraOverride":"close","expression":"sad","locationOverride":"unknown"}]',
   destroy(){closed=true;}
 })};
 const data=analyzeScenes(scenes);
 const result=applyPlan(scenes,await aiPlan(scenes,new AbortController().signal,data));
 assert.equal(result[0].cameraOverride,'wide');
 assert.equal(result[0].locationOverride,undefined);
 assert.equal(result[0].expression,'sad');
 assert.ok(closed);
});
