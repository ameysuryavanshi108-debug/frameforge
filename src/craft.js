import {MathUtils} from 'three';

// Read adjacent 20 ms measurements so high frame rates don't hold a jaw pose.
// Suppress mouth opening in measured silence, even after the audio has ended.
export function lips(levels,brightness,time){
 if(!levels?.length)return null;
 const cursor=Math.max(0,time*50),i=Math.floor(cursor),f=cursor-i;
 const sample=(a,k)=>MathUtils.lerp(a?.[k]||0,a?.[k+1]||0,f);
 const amp=.64*sample(levels,i)+.24*sample(levels,i+1)+.12*sample(levels,i-1);
 const edge=.64*sample(brightness,i)+.24*sample(brightness,i+1)+.12*sample(brightness,i-1);
 const bright=brightness?Math.min(1,edge*3/(amp+.001)):.5;
 const energy=MathUtils.smoothstep(amp,.004,.126);
 return {energy,bright,width:.61+.65*bright+.11*energy,open:.58+energy*(4.08-1.8*bright)};
}

export function secondary(rig,time,index,phase,gait,run,jump,gesture){
 const cycle=phase*2*Math.PI,wind=Math.sin(2.1*time+index*1.9);
 const weight=gait*(.55+.45*run);
 if(rig.locks){
   const sway=rig.locks.morphTargetInfluences;
   sway[0]=.08*wind+weight*.51*Math.sin(cycle-.62)+gesture*.18;
   sway[1]=jump*.84+weight*(.48-.44*Math.cos(2*cycle-.9));
 }
 if(rig.hem){
   rig.hem.rotation.x=-.09-.034*wind-.24*weight-.14*jump-.092*weight*Math.sin(2*cycle-1);
   rig.hem.rotation.z=.04*wind+.15*weight*Math.sin(cycle-.75);
 }
}

export function trackMove(state,aspect){
 const {e,u}=state;
 if(!e?.from||!e.to||!['run','walk','approach'].includes(e.action))return null;
 const dx=e.to.x-e.from.x,dz=e.to.z-e.from.z;
 const amount=Math.sin(Math.PI*u)**2*Math.min(1,Math.hypot(dx,dz)/2);
 const lead=amount*Math.tanh(dx*.54)*Math.min(.78,.64*aspect);
 return {lead,lower:amount*(e.action==='run'?.82:.38),arc:amount*Math.tanh(dz*.4)*.73};
}

// Dialogue direction can select a listening glance while the prop is triggered.
export function canReach(type,action){
 return (type==='Mailbox'||type==='Lantern')&&['idle','look','turn','talk'].includes(action);
}
