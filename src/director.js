import {actions,ids,names} from './motion.js';
import {locations} from './locations.js';
const valid={
 cameraOverride:['wide','close','cinematic'],
 expression:['happy','surprised','scared','angry','sad','neutral'],
 locationOverride:['road','park','classroom','interior','house','shop','sports','cafe',...locations.map(l=>l[0])],
 light:['night','sunset','day'],actorOverride:ids,action:actions,targetOverride:ids
};
export function applyPlan(scenes,rows){
 if(!Array.isArray(rows)||rows.length!==scenes.length)throw Error('Incomplete shot list');
 return scenes.map((s,i)=>{
   const patch={};
   for(const [k,allowed] of Object.entries(valid)){
     const v=rows[i]?.[k];
     if(allowed.includes(v)&&(!s[k]||s[k]==='auto'))patch[k]=v;
   }
   return {...s,...patch};
 });
}
export function suggest(scenes,analysis){
 return scenes.map((s,i)=>{
   const p=analysis.plan[i],t=s.text.toLowerCase(),row={};
   const shot=p.shot;
   row.cameraOverride=shot==='reaction'||/close[- ]up|whisper|gasp/.test(t)?'close':
     shot==='establish'||/wide shot|landscape|crowd/.test(t)?'wide':'cinematic';
   if(/after dark|moonlight|pitch black/.test(t))row.light='night';
   if(/golden hour|twilight/.test(t))row.light='sunset';
   if(/in tears|heartbroken/.test(t))row.expression='sad';
   if(/froze in terror|trembl/.test(t))row.expression='scared';
   if(/grinn|beamed|cheer/.test(t))row.expression='happy';
   if(analysis.actions[i].tracks.flat().every(e=>e.action==='idle')){
     if(/rushed|dashed|bolted/.test(t))row.action='run';
     if(/made (?:his|her|their) way|wandered/.test(t))row.action='walk';
     if(/cheered|celebrated/.test(t))row.action='clap';
     if(/gestured toward/.test(t))row.action='point';
     const who=names.findIndex(name=>t.startsWith(name.toLowerCase()+' '));
     if(row.action&&who>=0)row.actorOverride=ids[who];
   }
   return row;
 });
}
export async function aiPlan(scenes,signal,analysis){
 const model=globalThis.LanguageModel;
 if(!model||await model.availability()!=='available')throw Error('No installed browser model');
 const session=await model.create({signal});
 const rows=[];
 try{
   for(let i=0;i<scenes.length;i+=6){
     const input=scenes.slice(i,i+6).map((s,n)=>({
       text:s.text.slice(0,500),direction:s.direction?.slice(0,240),
       location:analysis?.plan[i+n]?.location,emotion:analysis?.expressions[i+n],
       cues:analysis?.events[i+n]?.slice(0,10).map(({actor,action,target})=>[actor,action,target])
     }));
     const context={cast:analysis?.cast,prior:i?scenes[i-1].text.slice(-200):'',shots:input};
     const reply=await session.prompt('Return only a JSON array with one partial shot plan per line in order. Resolve pronouns and choose camera, expression and location. Omit uncertain fields and actions when multiple actions occur. Blue, Red, Green, Yellow, Purple map to lead, other, extra0, extra1, extra2. Allowed fields and values '+JSON.stringify(valid)+' Story data '+JSON.stringify(context),{signal});
     const batch=JSON.parse(reply.slice(reply.indexOf('['),reply.lastIndexOf(']')+1));
     if(!Array.isArray(batch)||batch.length!==input.length)throw Error('Incomplete plan');
     rows.push(...batch);
   }
   return rows;
 }finally{session.destroy();}
}
export function sampleKeys(keys,t){
 if(!keys?.length)return [0,0,0];
 const next=keys.findIndex(k=>k.at>=t);
 if(next<1)return keys[next<0?keys.length-1:0].v;
 const a=keys[next-1],b=keys[next],u=(t-a.at)/(b.at-a.at);
 return a.v.map((v,i)=>v+(b.v[i]-v)*u*u*(3-2*u));
}
export function keyed(keys=[],at,v){
 return [...keys.filter(k=>Math.abs(k.at-at)>.0001),{at,v}].sort((a,b)=>a.at-b.at);
}
export function titleCard(ctx,scene,t){
 const {width:w,height:h}=ctx.canvas;
 const words=(scene.captionOverride??scene.text).trim().split(/\s+/);
 const n=Math.min(words.length-1,Math.floor(t*words.length)),start=3*Math.floor(n/3);
 const font=Math.min(w*.099,h*.105);
 ctx.save();
 const shade=ctx.createLinearGradient(0,h*.24,0,h*.9);
 shade.addColorStop(0,'#08082200');shade.addColorStop(.58,'#080822b0');shade.addColorStop(1,'#08082200');
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#000b';ctx.shadowBlur=font*.14;
 const lines=words.slice(start,start+3);
 lines.forEach((word,i)=>{
   const hot=start+i===n;
   ctx.fillStyle=hot?(scene.highlight||'#ffdc64'):'#ffffff';
   ctx.font='900 '+font*(hot?1.11:1)+'px Arial,sans-serif';
   ctx.fillText(word.toUpperCase(),w/2,h*.6+(i-(lines.length-1)/2)*font*1.15,w*.89);
 });
 ctx.restore();
}

import {scriptItems} from './catalog.js';
// Only create props for explicit stage directions. Dialogue is never a trigger.
export function stageDirections(scene){
 if(scene.props?.length)return scene;
 if(!scene.direction&&/^[\w'-]+\s*:/.test(scene.text))return scene;
 const t=(scene.direction||scene.text).toLowerCase().replace(/^(blue|red|green|yellow|purple)\s*:.*$/,'').replace(/["“][^"”]*["”]/g,'');
 const props=[];
 for(const [pattern,type,x,z,color] of [
   [/\bopen(?:s|ed|ing)? (?:the |a )?mailbox\b/,'Mailbox',.04,.42,'#d84b44'],
   [/\b(?:lights?|lit|turn(?:s|ed)? on) (?:the |a )?lantern\b/,'Lantern',.12,.83,'#ffd080'],
   [/\b(?:pulls?|pulled|pulling|flips?|flipped) (?:the |a )?lever\b/,'Lever',-.48,.95,'#ff813e'],
   [/\b(?:press(?:es|ed|ing)?|push(?:es|ed|ing)?|flip(?:s|ped|ping)?) (?:the |a )?(?:button|switch)\b/,'Switch',.45,1,'#f94555'],
   [/\bopen(?:s|ed|ing)? (?:the |a )?(?:treasure )?chest\b/,'Chest',.45,1,'#955a39'],
   [/\bopen(?:s|ed|ing)? (?:the |a )?gate\b/,'Gate',0,-3,'#8f6261'],
   [/\b(?:activate[ds]?|lit|lights?) (?:the |a )?beacon\b/,'Beacon',1,-1,'#ffad49'],
   [/\b(?:lifted|lifts?|floating) (?:the |a )?crystal\b/,'Crystal',0,1,'#72adff']
 ]){
   const match=pattern.exec(t);
   if(match&&!/\b(?:never|not|didn't|doesn't|won't|don't)\s*$/.test(t.slice(0,match.index)))
     props.push({type,x,z,color,angle:type==='Mailbox'?-43:0,size:1,...(type==='Lever'?{autoTrigger:true}:{}),trigger:Math.min(.8,.18+.66*match.index/t.length)});
 }
 props.push(...scriptItems(t));
 return props.length?{...scene,props:props.slice(0,16)}:scene;
}
