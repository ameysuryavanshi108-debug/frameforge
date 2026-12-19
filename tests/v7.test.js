import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {worldLayer,objects} from '../src/world.js';
import {keyed,sampleKeys,suggest,applyPlan} from '../src/director.js';
import {score,defaults} from '../src/studio.js';
test('camera and actor keys interpolate, replace, clamp and seek',()=>{
 const lane=keyed(keyed([],1,[2,4,6]),0,[0,0,0]);
 assert.deepEqual(sampleKeys(lane,.5),[1,2,3]);
 assert.deepEqual(sampleKeys(lane,1.2),[2,4,6]);
 assert.equal(keyed(lane,0,[2,2,2]).length,2);
 assert.deepEqual(sampleKeys([],0),[0,0,0]);
});
test('AI shot plans cannot replace dialogue, manual controls or inject fields',()=>{
 const line={text:'Hello',action:'run',duration:4};
 assert.deepEqual(applyPlan([line],[{action:'idle',text:'no',locationOverride:'bad',light:'night',duration:1}]),[{...line,light:'night'}]);
 assert.throws(()=>applyPlan([line],[]));
});
test('local director infers casting and mood',()=>{
 const rows=suggest([{text:'Purple bolted in the moonlight.'}],{plan:[{shot:'establish'}],actions:[{tracks:[[{action:'idle'}]]}]});
 assert.deepEqual(rows,[{actorOverride:'extra2',action:'run',cameraOverride:'wide',light:'night'}]);
});
test('independent sound cues follow narration timing with music off',()=>{
 const notes=score(defaults,[],[{duration:4},{duration:6,keys:{Sound:[{at:.5,v:'Chime'}]}}]);
 assert.equal(notes.length,1);assert.equal(notes[0].at,7);
});
test('world props can be switched and animated without accumulating meshes',()=>{
 const scene=new Scene(),render=worldLayer(scene),root=scene.children[0];
 const props=objects.map(type=>({type,color:'#ff7700',size:1,x:1,z:0,angle:0,trigger:.3}));
 render(props,[35,65],.2,0);
 assert.equal(root.children.length,objects.length);
 const hinge=root.children[objects.indexOf('Gate')].children.at(-1);
 render(props,[35,65],.2,1);assert.ok(hinge.rotation.y>1);
 render(props,[35,65],.2,.1);assert.equal(hinge.rotation.y,0);
 render([]);assert.equal(root.children.length,0);
});
import {stageDirections} from '../src/director.js';
test('script props exclude dialogue and negation and preserve manual edits',()=>{
 const s=stageDirections({text:'Blue opened the treasure chest.'});
 assert.equal(s.props[0].type,'Chest');
 assert.equal(stageDirections(s),s);
 assert.equal(stageDirections({text:'Blue: Open the gate!'}).props,undefined);
 assert.equal(stageDirections({text:'Red did not open the gate.'}).props,undefined);
});
