import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {styleAvatar,styles} from '../src/looks.js';
import {inferLocation} from '../src/locations.js';

test('all haircuts stay on the head with one finite indexed strand mesh',()=>{
 for(const style of styles)for(const outfit of ['Academy','Festival','Varsity']){
   const head=new Group(),body=new Group();
   styleAvatar({style,outfit},0,head,body,'#382a20','#143785');
   const hair=head.getObjectByName('Sculpted hair');
   assert.equal(hair.parent,head);
   assert.ok(hair.geometry.index.count<=9000);
   for(const attr of Object.values(hair.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
   assert.ok(body.children.length>0);
 }
});
test('castle courtyard remains distinct from the village and grocery aisles',()=>{
 assert.equal(inferLocation('They ran down Castle Street.'),'village');
 assert.equal(inferLocation('They met in the castle courtyard.'),'castle');
 assert.equal(inferLocation('They met in the grocery store.'),'market');
 assert.equal(inferLocation('They went to the corner shop.'),undefined);
});
