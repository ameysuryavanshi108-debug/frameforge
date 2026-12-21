import {MathUtils} from 'three';

const moods={laugh:'happy',smile:'happy',wink:'happy',cry:'sad',gasp:'surprised',flinch:'scared',sigh:'sad'};
export const actionMood=action=>moods[action];
const smooth=MathUtils.smoothstep;

// Return a pose directly from beat time. No accumulated state when scrubbing backwards.
export function acting(action,u){
 const w=smooth(u,0,.18)*(1-smooth(u,.75,1));
 switch(action){
   case 'gasp':case 'flinch':{
     const start=smooth(u,0,.11)*(1-smooth(u,.24,.85));
     return {lean:-.24*start,tilt:-.17*start,reach:start,eyes:1+.22*start};
   }
   case 'laugh':{
     const pulse=w*(.5-.5*Math.cos(8*Math.PI*u));
     return {lean:.14*pulse,tilt:-.24*w+.14*pulse,reach:.7*w,eyes:1-.75*w,bounce:.06*pulse};
   }
   case 'wink':return {roll:.15*w,wink:smooth(u,.18,.38)*(1-smooth(u,.49,.7))};
   case 'sigh':return {tilt:.31*w,eyes:1-.84*w,lean:.12*w,bounce:.09*Math.sin(2*Math.PI*u)*w};
   case 'cry':return {tilt:.19*w,roll:.08*w*Math.sin(5*Math.PI*u),lean:.16*w,eyes:1-.6*w,tear:w};
   default:return {};
 }
}
export function react(c,action,u,speaker,listener,progress){
 const a=acting(action,u);
 const nod=listener?smooth(progress,.25,.48)*(1-smooth(progress,.48,.77)):0;
 c.headGroup.rotation.x+=(a.tilt||0)+.11*nod;
 c.headGroup.rotation.z+=a.roll||0;
 c.leftEye.scale.y*=(a.eyes??1)*(1-.96*(a.wink||0));
 c.rightEye.scale.y*=a.eyes??1;
 if(a.tear){
   c.tear.visible=true;
   c.tear.position.y=-.015-.31*((u*2)%1);
   c.tear.scale.setScalar(a.tear);
 }
 if(!speaker&&action==='laugh'){
   c.mouth.visible=true;c.smile.visible=false;
   c.mouth.scale.set(.86,1+3.2*Math.sin(4*Math.PI*u)**2,1);
 }
}
