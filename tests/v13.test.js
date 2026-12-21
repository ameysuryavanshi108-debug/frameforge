import {blinkAt} from '../src/performance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {parse} from '../src/motion.js';
import {acting,react} from '../src/acting.js';
import {analyzeScenes} from '../src/story.js';
import {stageDirections} from '../src/director.js';
import {setSwitcher} from '../src/sets.js';
import {worldLayer} from '../src/world.js';
import {batchTown} from '../src/batch.js';
import {phrases} from '../src/delivery.js';
import {styleAvatar} from '../src/looks.js';

test('idioms and simultaneous reactions map to distinct performers',()=>{
 const cues=parse('Blue bursts into laughter then winks while Red bursts into tears.');
 assert.deepEqual(cues.map(e=>e.action),['laugh','wink','cry']);
 assert.equal(cues[1].start,cues[2].start);
 assert.deepEqual(cues.map(e=>e.actor),['lead','lead','other']);
 assert.equal(parse('Blue did not laugh.')[0].action,'idle');
 assert.deepEqual(parse('After Blue smiles, Red flinches.').map(e=>e.action),['smile','flinch']);
});
test('dialogue reactions belong to their actor and the last expression persists',()=>{
 const result=analyzeScenes([{text:'Maya: Ready?',direction:'Maya pulls the lever at the aquarium while Leo gasps',duration:3},
   {text:'Leo: Yes!',direction:'Leo cries then smiles',duration:2},
   {text:'Leo: Hello.',duration:2}]);
 assert.equal(result.expressions[0],'neutral');
 assert.equal(result.plan[0].faces[1],'surprised');
 assert.equal(result.plan[2].faces[1],'happy');
});
test('wink closes one eye, tears scale out, gasp settles',()=>{
 const rig={headGroup:new T.Group(),leftEye:new T.Group(),rightEye:new T.Group(),tear:new T.Group()};
 react(rig,'wink',.4,false,false,.4);
 assert.ok(rig.leftEye.scale.y<.1);assert.equal(rig.rightEye.scale.y,1);
 assert.equal(acting('cry',1).tear,0);
 assert.ok(acting('gasp',.2).lean<0);assert.equal(Math.abs(acting('gasp',1).lean),0);
});
test('conversational spacing distinguishes questions and speaker changes',()=>{
 const style={style:'Conversational'};
 const lines=phrases('Wait! Meet me at 3:05 PM. Ready?',style);
 assert.equal(lines.length,3);
 assert.match(lines.map(p=>p.text).join(' '),/3 oh 5 P M/);
 assert.ok(lines.every(p=>p.speed>=.78&&p.speed<=1.19));
 assert.ok(phrases('Ready?',{...style,change:true})[0].pause<phrases('Ready?',style)[0].pause);
 assert.equal(phrases('GPS at 3:00 pm!',style)[0].text,'G P S at 3 P M!');
 assert.equal(phrases('GPS at 3:00 pm!',{style:'Classic'})[0].text,'GPS at 3:00 pm!');
});
test('lever follows its own beat, respects manual timing and ignores dialogue',()=>{
 const scene={duration:5,text:'Blue waves then pulls the lever at the aquarium.'};
 const [prop]=analyzeScenes([scene]).plan[0].props;
 assert.equal(prop.type,'Lever');assert.ok(prop.trigger>.5);
 const manual={...prop,trigger:.07,autoTrigger:false};
 assert.equal(analyzeScenes([{...scene,props:[manual]}]).plan[0].props[0].trigger,.07);
 for(const text of ["Red doesn't pull the lever.",'Maya: Pull the lever!','He said "Pull the lever"'])assert.equal(stageDirections({text}).props,undefined);
 const stage=new T.Scene(),draw=worldLayer(stage);
 draw([prop],[0,0],0,0);
 const pivot=stage.children[0].children[0].children.find(o=>o.isGroup);
 assert.ok(pivot.rotation.x<0);draw([prop],[0,0],0,1);assert.ok(pivot.rotation.x>0);
});
test('aquarium and carnival rewind and power deterministically',()=>{
 const stage=new T.Scene(),show=setSwitcher(stage,[]);
 for(const [id,name] of [['aquarium','bubbles'],['carnival','wheel']]){
   show(id,1,0);
   const mesh=stage.getObjectByName(name);
   const base=mesh.instanceMatrix.array.slice(),brightness=mesh.material.color.r;
   show(id,1,1);
   if(id==='aquarium')assert.ok(mesh.instanceMatrix.array[0]>base[0]);
   else assert.ok(mesh.material.color.r>brightness);
   show(id,3,0);assert.notDeepEqual(mesh.instanceMatrix.array,base);
   show(id,1,0);assert.deepEqual(mesh.instanceMatrix.array,base);
 }
});
test('town batching preserves transformed geometry and dynamic window material',()=>{
 const scene=new T.Scene(),glass=new T.MeshStandardMaterial();
 for(let i=0;i<8;i++){
   const m=new T.Mesh(new T.BoxGeometry(2,3,4),i<4?glass:new T.MeshStandardMaterial({color:'#ff8245'}));
   m.position.x=i;m.rotation.y=Math.PI/2;scene.add(m);
 }
 batchTown(scene,scene.children.slice(),glass);
 assert.equal(scene.children.length,2);assert.equal(scene.children[0].material,glass);
 const matrix=new T.Matrix4();scene.children[0].getMatrixAt(3,matrix);
 assert.equal(matrix.elements[12],3);assert.equal(matrix.elements[2],-2);
});
test('new wardrobe models attach to the head and torso',()=>{
 for(const [style,accessory,outfit] of [['High fade','Aviators','Field coat'],['Layered fringe','Studio headset','Techwear']]){
   const head=new T.Group(),torso=new T.Group();
   styleAvatar({style,accessory,outfit},0,head,torso,'#444444','#123456');
   assert.ok(head.children.length>10&&torso.children.length>6);
 }
});
test('intentional wink takes priority over the scheduled blink',()=>{
 assert.ok(blinkAt(5.41,1)<.2);
 assert.equal(blinkAt(5.41,1,'wink'),1);
});
