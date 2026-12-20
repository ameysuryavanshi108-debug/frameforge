import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {articulation,blinkAt,greet,limitPath} from '../src/performance.js';
import {poseRig,sampleCast} from '../src/motion.js';
import {analyzeScenes} from '../src/story.js';
import {worldLayer} from '../src/world.js';
import {setSwitcher} from '../src/sets.js';

function rig(scale){
 const group=new Group(),spine=new Group(),headGroup=new Group();
 group.scale.setScalar(scale);group.add(spine);spine.position.y=1.02;spine.add(headGroup);
 function limb(side,arm){
   const pivot=new Group(),elbow=new Group(),wrist=new Group();
   const h=arm?1.15:.95;
   (arm?spine:group).add(pivot);pivot.position.set((arm?.77:.27)*side,arm?1.16:1.02,0);
   pivot.add(elbow);elbow.position.y=-h*.54;elbow.add(wrist);wrist.position.y=-h*.46;
   return Object.assign(pivot,{elbow,wrist});
 }
 return {group,spine,headGroup,leftArm:limb(-1,true),rightArm:limb(1,true),leftLeg:limb(-1,false),rightLeg:limb(1,false)};
}
const story=text=>analyzeScenes([{text,duration:4}]);
for(const action of ['high-fives','shakes hands with'])test(action+' pairs two actors and contacts palms at different heights',()=>{
 const seq=story('Blue '+action+' Red at the harbor.').actions[0];
 const cast=[rig(1.35),rig(1.2)];
 function handGap(t){
   const states=sampleCast(seq,t);
   cast.forEach((c,i)=>poseRig(c,states[i],t,i,0));
   greet(cast,states,0);
   const hand=arm=>arm.wrist.localToWorld(new Vector3(0,-.1,0));
   return hand(cast[0].rightArm).distanceTo(hand(cast[1].leftArm));
 }
 const contact=handGap(2);
 assert.ok(contact>.23&&contact<.39,'palm separation '+contact);
 assert.ok(handGap(.1)>1);
 assert.ok(Math.abs(handGap(2)-contact)<.0001);
});
test('manual partner actions win over automatic greetings',()=>{
 const a=story('Blue high-fives Red while Red jumps.');
 assert.equal(a.actions[0].tracks[1][0].action,'jump');
 assert.equal(a.actions[0].tracks[0][0].linked,false);
 assert.ok(a.notes.some(n=>n.message.includes('simultaneous cue')));
});
test('swept paths stop before rotated props and can pass through an open gate',()=>{
 const wall={x:1,z:0,size:1,angle:90,type:'Bench'};
 const walk=props=>{const end={x:6,z:0};limitPath({x:-6,z:0},end,[0,0],props,0,4,4);return end.x};
 assert.ok(walk([wall])<-.29);
 assert.equal(walk([{...wall,type:'Gate',trigger:-2}]),6);
 assert.ok(walk([{...wall,type:'Gate',trigger:-1}])<0);
});
test('switch and windmill are deterministic after seeking',()=>{
 const a=story('Blue presses the button.');
 const p=a.plan[0].props[0];assert.equal(p.type,'Switch');
 const scene=new Scene(),show=worldLayer(scene),props=[p,{...p,type:'Windmill'}];
 show(props,[0,0],0,0,1);
 const [panel,wind]=scene.children[0].children;
 const height=panel.children[2].position.y,hub=wind.children.at(-1),angle=hub.rotation.z;
 show(props,[0,0],0,1,2);
 assert.ok(panel.children[2].position.y<height);assert.notEqual(hub.rotation.z,angle);
 show(props,[0,0],0,0,1);assert.equal(hub.rotation.z,angle);
});
test('ocean surface moves with timeline and revisits reuse the same stage',()=>{
 const scene=new Scene(),switchTo=setSwitcher(scene,[]);
 switchTo('harbor',0);
 const mesh=scene.children[0].children.find(m=>m.count===95);
 const first=mesh.instanceMatrix.array[12];
 switchTo('harbor',1);assert.notEqual(mesh.instanceMatrix.array[12],first);
 switchTo('observatory',1);switchTo('harbor',0);
 assert.equal(mesh.instanceMatrix.array[12],first);assert.equal(scene.children.length,2);
 assert.equal(story('We arrive at the observatory.').plan[0].lighting,'night');
});
test('speech envelope smooths peaks, preserves silence and desynchronizes blinking',()=>{
 const levels=new Float32Array(20);levels[10]=.16;
 assert.equal(articulation(levels,null,0).energy,0);
 assert.ok(articulation(levels,null,.18).energy>0);
 assert.ok(articulation(levels,null,.2).energy<1);
 assert.equal(articulation(null,null,0),null);
 assert.ok(blinkAt(2.53,0)<.2&&blinkAt(2.53,1)>.9);
});
test('walking into a run keeps moving and blends limb angles across the cut',()=>{
 const seq=story('Blue walks right then runs right.').actions[0];
 const edge=seq.tracks[0][0].end;
 function at(t){
   const c=rig(1.35),state=sampleCast(seq,t)[0];
   poseRig(c,state,t,0,0);
   return {x:state.x,arm:c.leftArm.quaternion,leg:c.rightLeg.quaternion};
 }
 const a=at(edge-.00001),b=at(edge+.00001);
 assert.ok(b.x-a.x>.00001);
 assert.ok(a.arm.angleTo(b.arm)<.001);
 assert.ok(a.leg.angleTo(b.leg)<.001);
});
