import test from 'node:test';
import assert from 'node:assert/strict';
import {parse,resolveActions,compile,sampleCast,ballPath,actions,ids,poseRig} from '../src/motion.js';
import {Group} from 'three';
const build=(text,patch={})=>compile([{location:'sports',named:true,extras:0}],[resolveActions({text,duration:4,...patch},parse(text,4))])[0];
test('compound directions, quoted speech and negation',()=>{
 const events=parse('Blue runs while Red waves, then Green jumps');
 assert.deepEqual(events.map(e=>e.actor),['lead','other','extra0']);
 assert.equal(events[0].end,events[1].end);assert.equal(events[1].end,events[2].start);
 assert.deepEqual(parse('Purple said, "Run and jump!"').map(e=>e.action),['talk']);
 assert.deepEqual(parse('Red did not run but waved').map(e=>[e.actor,e.action]),[['other','wave']]);
 assert.equal(parse('Green and Yellow clap').length,2);
});
test('five independent tracks share a clock',()=>{
 const seq=build('Blue runs while Red waves while Green jumps while Yellow nods while Purple claps.');
 const poses=sampleCast(seq,2);
 assert.deepEqual(poses.map(s=>s.e.action),['run','wave','jump','nod','clap']);
 assert.ok(poses[0].distance>0);assert.equal(poses[1].distance,0);
 assert.deepEqual(sampleCast(seq,2),poses);
});
test('targeted pass arrives at the named player, even when moving',()=>{
 const seq=build('Green passes the football to Purple while Purple runs right.');
 const s=sampleCast(seq,3.8),ball=ballPath(s,s[2].e,.22,false);
 assert.equal(s[2].e.target,4);
 assert.ok(Math.abs(Math.hypot(ball.x-s[4].x,ball.z-s[4].z)-1.12)<1e-6);
});
test('manual target and partner overrides',()=>{
 const seq=build('Blue walked.',{action:'pass',targetOverride:'extra1',partnerActor:'extra0',partnerAction:'wave'});
 assert.equal(seq.tracks[0][0].target,3);assert.equal(seq.tracks[3][0].action,'receive');
 assert.equal(seq.tracks[2][0].action,'wave');
});
test('a transition preserves the ending position and yaw',()=>{
 const sequence=build('Red ran then waved.');
 const t=sequence.tracks[1][0].end;
 const a=sampleCast(sequence,t-.0001)[1],b=sampleCast(sequence,t)[1];
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001);
 assert.ok(Math.abs(Math.sin(a.yaw-b.yaw))<.001);
});
test('all rig transforms are finite at every export frame rate',()=>{
 const limb=()=>Object.assign(new Group(),{elbow:new Group(),wrist:new Group()});
 const rig={group:new Group(),spine:new Group(),headGroup:new Group(),leftArm:limb(),rightArm:limb(),leftLeg:limb(),rightLeg:limb()};
 for(const action of actions){
   const seq=build('Blue walks.',{action});
   for(const fps of [24,30,60,90,100])for(let frame=0;frame<=4*fps;frame++){
     const time=frame/fps;
     poseRig(rig,sampleCast(seq,time)[0],time,0,.22);
     for(const group of Object.values(rig)){
       assert.ok(group.position.toArray().every(Number.isFinite));
       assert.ok(group.quaternion.toArray().every(Number.isFinite));
       if(group.elbow)assert.ok(Number.isFinite(group.elbow.rotation.x));
     }
   }
 }
});
