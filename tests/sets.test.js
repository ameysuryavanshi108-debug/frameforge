import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group} from 'three';
import {locations,inferLocation} from '../src/locations.js';
import {setSwitcher} from '../src/sets.js';
import {compile,parse} from '../src/motion.js';

test('each location has a working stage and a matching script cue',()=>{
 const scene=new Scene(),town=new Group(),switchTo=setSwitcher(scene,[town]);
 const lines=['beach','forest','snowy mountains','canyon','rooftop','arcade','castle','on the moon','train station','cherry blossom','marina','telescope','aquarium','theme park','castle street','supermarket'];
 locations.forEach(([id],i)=>{
   assert.equal(inferLocation('Blue waves at the '+lines[i]),id);
   switchTo(id);
   const visible=scene.children.filter(o=>o.visible);
   assert.equal(visible.length,1);assert.equal(town.visible,false);
   const [set]=visible;
   const [seq]=compile([{location:id}],[parse('Blue runs')]);
   assert.ok(Math.abs(seq.start[0].x-set.position.x)<5);
   assert.equal(seq.start[0].z,set.position.z);
   assert.ok(set.children.length>0&&set.children.length<=6);
   for(const mesh of set.children)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
 });
 switchTo('road');assert.equal(town.visible,true);
 assert.equal(scene.children.some(o=>o.visible),false);
 switchTo('beach');assert.equal(scene.children.length,locations.length);
});
