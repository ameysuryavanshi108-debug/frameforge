// Fractions survive automatic speech timing, scene edits and frame-rate changes.
export const angles=['Master','Portrait','Follow','Reaction','Orbit','Overhead'];
export function coverage(style,duration){
 const plan={
   Conversation:['Master','Portrait','Reaction','Portrait'],
   Adventure:['Overhead','Follow','Orbit','Master'],
   Reveal:['Orbit','Portrait','Master']
 }[style];
 if(!plan)return [];
 const n=Math.max(1,Math.min(plan.length,Math.floor(duration/.85)));
 return plan.slice(0,n).map((angle,i)=>({angle,at:i/n,subject:-1}));
}
export function placeShot(items,shot){
 const at=Math.max(0,Math.min(.999,shot.at));
 const next=items.filter(c=>Math.abs(c.at-at)>.000001);
 return [...next,{...shot,at}].sort((a,b)=>a.at-b.at);
}
export function splitShots(items,f){
 if(!items?.length||f<=0||f>=1)return [items,undefined];
 const left=items.filter(c=>c.at<f).map(c=>({...c,at:c.at/f}));
 const carry=items.findLast(c=>c.at<=f);
 const right=items.filter(c=>c.at>f).map(c=>({...c,at:(c.at-f)/(1-f)}));
 if(carry)right.unshift({...carry,at:0});
 return [left,right];
}
export function subjectFor(visible,speaker,actor,shot){
 const primary=[speaker,actor,visible.indexOf(true)].find(i=>visible[i]);
 if(visible[shot.subject])return shot.subject;
 const other=visible.findIndex((v,i)=>v&&i!==primary);
 return shot.angle==='Reaction'&&other>=0?other:primary;
}
// Recompute both ends of a glide from the current pose so seeking and export agree.
export function frameShot(items,t,duration,visible,speaker,actor,cast,position,target,aspect){
 const index=items?.findLastIndex(c=>c.at<=t+1e-8)??-1;
 if(index<0)return false;
 function frame(shot){
   const pos=position.clone(),aim=target.clone();
   const i=shot&&subjectFor(visible,speaker,actor,shot);
   if(i==null||shot.angle==='Master')return [pos,aim];
   const c=cast[i],p=c.group.position,k=c.group.scale.y;
   const x=p.x,z=p.z,h=p.y+2.75*k;
   const side=x<target.x?-1:1;
   const width=Math.max(1,.56/aspect);
   switch(shot.angle){
     case 'Portrait':case 'Reaction':
       aim.set(x,h-.28*k,z);
       pos.set(x-side*.56*k,h+.08*k,z+3.35*k*width);break;
     case 'Follow':
       aim.set(x,h-.92*k,z);
       pos.set(x+side*1.3*k,h+.6*k,z+5.6*k*width);break;
     case 'Orbit':{
       const a=(t-.5)*1.42;
       aim.set(x,h-.95*k,z);
       pos.set(x+Math.sin(a)*6*k*width,h+.35*k,z+Math.cos(a)*6*k*width);break;
     }
     case 'Overhead':
       aim.set(x,h-1.2*k,z);
       pos.set(x+1.2*k,h+7*k,z+4*k);break;
   }
   return [pos,aim];
 }
 const shot=items[index],[pos,aim]=frame(shot);
 const length=Math.min(.42,((items[index+1]?.at??1)-shot.at)*duration*.7);
 const u=Math.max(0,(t-shot.at)*duration/length);
 if(shot.glide&&u<1){
   const [a,b]=frame(items[index-1]),fade=1-u*u*(3-2*u);
   pos.lerp(a,fade);aim.lerp(b,fade);
 }
 position.copy(pos);target.copy(aim);return true;
}

// Preserve choreographed camera tracks and keep both hands or the ball in view.
export function suggestShots(scene,plan,seq){
 if(scene.shots?.length||scene.follow||scene.cameraOverride||scene.keys?.Camera?.length||
    scene.look?.motion||scene.duration<1.8)return scene;
 const events=seq.tracks.flat();
 if(events.some(e=>['kick','pass','dribble','shoot','bounce','catch','high-five','handshake'].includes(e.action)))return scene;
 const walking=events.some(e=>['walk','approach','run'].includes(e.action));
 let angles;
 if(walking)angles=['Master','Follow','Orbit'];
 else if(plan.speaker>=0||plan.shot==='dialogue'){
   angles=seq.visible.filter(Boolean).length>1?['Master','Portrait','Reaction','Portrait']:['Master','Portrait'];
 }else angles=plan.shot==='reaction'?['Portrait','Master']:['Master','Orbit'];
 const count=Math.min(angles.length,Math.floor(scene.duration/.9));
 return {...scene,shots:angles.slice(0,count).map((angle,i)=>({angle,subject:-1,at:i/count,glide:i>0&&angle==='Orbit'}))};
}
