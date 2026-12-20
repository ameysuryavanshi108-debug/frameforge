import {ids,actions,anchors} from './motion.js';

// A bracketed direction is private to the stage, never part of the spoken line.
export function dialogue(line){
 const match=line.match(/^\s*\[([^\]\n]+)\]\s*(\S.*)$/);
 return match?{direction:match[1].trim(),text:match[2].trim()}:{text:line};
}

export function beatsFrom(events,duration){
 const starts=[...new Set(events.map(e=>e.start))].sort((a,b)=>a-b);
 return starts.map((start,i)=>({
   weight:((starts[i+1]??duration)-start)/duration,
   actors:Object.fromEntries(events.filter(e=>e.start===start).map(({actor,start,end,...data})=>[actor,data]))
 }));
}

export function performanceEvents(beats,duration){
 if(!Array.isArray(beats)||!beats.length)return null;
 const total=beats.reduce((sum,b)=>sum+b.weight,0);
 if(!Number.isFinite(total)||beats.some(b=>!(b.weight>0)))return null;
 let tick=0;
 const events=[];
 for(const [i,beat] of beats.entries()){
   const start=tick;
   tick=i===beats.length-1?duration:tick+duration*beat.weight/total;
   const before=events.length;
   for(const actor of ids){
     const role=beat.actors?.[actor];
     if(!actions.includes(role?.action))continue;
     const target=ids.includes(role.target)&&role.target!==actor?role.target:undefined;
     events.push({...role,actor,target,start,end:tick});
   }
   if(events.length===before)return null;
 }
 return events;
}

export function stageMap(sequence){
 const [cx,cz]=anchors[sequence.location]||anchors.road;
 return sequence.start.map(({x,z},i)=>({id:ids[i],x:x-cx,z:z-cz,visible:sequence.visible[i]}));
}
export function place(points,id,u,v){
 const x=Math.round((u*16-8)*4)/4,z=Math.round((v*12-5)*4)/4;
 const mark={x:Math.max(-7,Math.min(7,x)),z:Math.max(-4,Math.min(6,z))};
 if(points.some(p=>p.visible&&p.id!==id&&Math.hypot(p.x-mark.x,p.z-mark.z)<2.16))return null;
 return mark;
}

export function splitBeats(beats,fraction){
 if(!beats?.length)return [undefined,undefined];
 const sum=beats.reduce((s,b)=>s+b.weight,0);
 const left=[],right=[];
 let start=0;
 for(const b of beats){
   const end=start+b.weight/sum;
   if(start<fraction-1e-8)left.push({...b,weight:Math.min(fraction,end)-start});
   if(end>fraction+1e-8)right.push({...b,weight:end-Math.max(fraction,start)});
   start=end;
 }
 return [left,right];
}

export function shotOptions(scene,global,plan){
 if(plan?.transition&&!global?.transition)return {...global,transition:plan.transition,outgoing:plan.outgoing,...scene.look};
 return scene.look?{...global,...scene.look}:global||{};
}

export function estimate(short,fps,seconds){
 const pixels=short*Math.round(short*16/9/2)*2;
 const rate=pixels*.14*Math.min(fps,Math.sqrt(60*fps));
 return {frames:Math.ceil(seconds*fps-1e-7),mb:Math.ceil((rate+128000)*seconds/8000000)};
}
