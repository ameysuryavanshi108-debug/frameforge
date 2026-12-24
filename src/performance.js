import {Vector3,Quaternion,MathUtils} from 'three';

export const paired=new Set(['high-five','handshake']);
const smooth=(x,a,b)=>MathUtils.smoothstep(x,a,b);
const down=new Vector3(0,-1,0);

// Two-bone arm solver. Convert the hand target into the shoulder parent's
// coordinates and construct the elbow on the intersection of two spheres.
export function reachHand(arm,world,weight){
 if(weight<=0)return;
 const target=arm.parent.worldToLocal(world.clone()).sub(arm.position);
 const upper=-arm.elbow.position.y,lower=-arm.wrist.position.y+.1;
 const distance=MathUtils.clamp(target.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
 if(target.lengthSq()<1e-8)return;
 const axis=target.normalize(),pole=new Vector3(Math.sign(arm.position.x)*.38,-1,-.35);
 pole.addScaledVector(axis,-pole.dot(axis));
 if(pole.lengthSq()<1e-9)pole.crossVectors(axis,new Vector3(1,0,0));
 const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
 const joint=pole.normalize().multiplyScalar(Math.sqrt(Math.max(0,upper*upper-along*along))).addScaledVector(axis,along);
 const lowerDir=axis.multiplyScalar(distance).sub(joint).normalize();
 const shoulder=new Quaternion().setFromUnitVectors(down,joint.normalize());
 const elbow=shoulder.clone().invert().multiply(new Quaternion().setFromUnitVectors(down,lowerDir));
 arm.quaternion.slerp(shoulder,weight);
 arm.elbow.quaternion.slerp(elbow,weight);
 arm.wrist.quaternion.slerp(new Quaternion(),weight);
}

export function greet(cast,states,ground){
 for(const {e,u} of states){
   if(!paired.has(e?.action)||!e.linked)continue;
   const a=cast[e.n],b=cast[e.target];
   const wave=e.action==='high-five';
   const mix=smooth(u,.12,.46)*(1-smooth(u,.64,.94));
   if(mix<=0)continue;
   const mid=a.group.position.clone().lerp(b.group.position,.5);
   mid.y=ground+(wave?3.42+.12*Math.sin(Math.PI*u):2.11+.105*Math.sin(8*Math.PI*u));
   const axis=b.group.position.clone().sub(a.group.position).normalize();
   for(const [actor,sign] of [[a,1],[b,-1]]){
     const aim=mid.clone().addScaledVector(axis,-sign*.145);
     const side=actor.group.worldToLocal(aim.clone()).x;
     reachHand(side>=0?actor.rightArm:actor.leftArm,aim,mix);
   }
 }
}

// Sweep the actor centre against expanded, rotated footprints. Evaluated
// during compilation, so a long stride cannot skip a narrow obstacle.
const bounds={Cottage:[2.5,2],Tower:[2.5,2],Pine:[.28,.28],Bench:[1.5,.52],Chest:[.8,.5],
 Mailbox:[.61,.58],Lantern:[.46,.46],Beacon:[.16,.16],Gate:[2.16,.24],Lever:[.4,.34],Switch:[.48,.4],Windmill:[.4,.4],Crate:[.7,.7]};
export function limitPath(from,to,anchor,props,start,end,duration){
 let limit=1;
 for(const p of props||[]){
   const shape=bounds[p.type];
   if(!shape)continue;
   const a=(p.angle||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   const x=from.x-anchor[0]-p.x,z=from.z-anchor[1]-p.z,dx=to.x-from.x,dz=to.z-from.z;
   const axes=[[x*c-z*s,dx*c-dz*s],[x*s+z*c,dx*s+dz*c]];
   let enter=-Infinity,exit=Infinity;
   for(let j=0;j<2;j++){
     const [v,d]=axes[j],radius=shape[j]*(p.size||1)+.78;
     if(Math.abs(d)<1e-8){if(Math.abs(v)>radius)exit=-Infinity;continue;}
     const near=(-radius-v)/d,far=(radius-v)/d;
     enter=Math.max(enter,Math.min(near,far));exit=Math.min(exit,Math.max(near,far));
   }
   if(enter<0||enter>exit||enter>limit)continue;
   if(p.type==='Gate'&&(p.trigger===-2||p.trigger>=0&&(start+(end-start)*enter)/duration>=p.trigger+.14)){
     const lateral=axes[0][0]+axes[0][1]*enter;
     if(Math.abs(lateral)<1.8*p.size-.78)continue;
   }
   limit=Math.max(0,enter-.002);
 }
 to.x=from.x+(to.x-from.x)*limit;
 to.z=from.z+(to.z-from.z)*limit;
 return limit;
}

export function articulation(levels,brightness,time){
 const i=Math.floor(time*50);
 if(levels?.[i]==null)return null;
 let amplitude=0,edge=0;
 for(let k=-2;k<=2;k++){
   const weight=[1,2,4,2,1][k+2]/10;
   amplitude+=(levels[i+k]||0)*weight;
   edge+=(brightness?.[i+k]||0)*weight;
 }
 return {energy:Math.min(1,amplitude*8),bright:brightness?Math.min(1,edge*3/(amplitude+.001)):.55};
}

export function blinkAt(time,index,action){
 if(action==='wink')return 1;
 const phase=(time+1.17+index*1.14)%(3.64+index*.19);
 const blink=t=>1-.94*smooth(t,0,.058)*(1-smooth(t,.074,.165));
 return blink(phase)*(index%2?blink(phase-.29):1);
}
