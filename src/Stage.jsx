import React,{useState} from 'react';
import {actions,ids,names,sports} from './motion.js';
import {stageMap,place,estimate} from './stage.js';
import './stage.css';

export function Stage({scene,sequence,seed,edit,locked,shorts,still,seek}){
 const [member,select]=useState(0),[index,pick]=useState(0),[msg,notify]=useState('');
 const beats=seed,step=Math.min(index,beats.length-1),beat=beats[step];
 const actor=ids[member],role=beat.actors[actor],points=stageMap(sequence);
 const update=next=>edit({beats:next,cuts:undefined});
 const change=patch=>{
   const actors={...beat.actors};
   if(patch.action==='')delete actors[actor];
   else actors[actor]={...role,...patch};
   update(beats.map((b,i)=>i===step?{...b,actors}:b));
 };
 const setting=(title,key,values)=><label>{title}<select aria-label={title} value={scene.look?.[key]||''} onChange={e=>{
   const look={...scene.look};if(e.target.value)look[key]=e.target.value;else delete look[key];edit({look});
 }}><option value="">Project default</option>{values.map(v=><option key={v}>{v}</option>)}</select></label>;
 function mark(e){
   const box=e.currentTarget.getBoundingClientRect();
   const pos=place(points,actor,(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
   if(!pos)return notify('Too close to another actor. Tap an open spot.');
   notify('');edit({marks:{...scene.marks,[actor]:pos}});
 }
 return <details className="v7 stage9">
 <summary>Director’s stage · V9</summary>
 <fieldset disabled={locked}>
 <label className="span9">Scene title on screen<input aria-label="Screen title" maxLength={54} placeholder="Optional opening title" value={scene.headline||''} onChange={e=>edit({headline:e.target.value})}/></label>
 {setting('Scene weather','weather',['Clear','Rain','Snow','Fireflies','Petals','Mist'])}
 {setting('Scene grade','grade',['Original','Dusk','Amber'])}
 {setting('Scene motion','motion',['Original','Arc','Rise','Push in'])}
 <button disabled={!still} onClick={still}>Save frame PNG</button>
 {!shorts&&<>
 <label className="span9">Silent stage direction<input value={scene.direction||''} placeholder="Blue bows while Red waves" disabled={!!scene.beats} onChange={e=>edit({direction:e.target.value,cuts:undefined})}/></label>
 <label>Camera follows<select aria-label="Camera follows" value={scene.follow||''} onChange={e=>edit({follow:e.target.value})}><option value="">Auto framing</option>{ids.map((id,i)=><option key={id} value={id}>{names[i]}</option>)}</select></label>
 <label>Direct actor<select aria-label="Direct actor" value={member} onChange={e=>{select(+e.target.value);notify('')}}>{names.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
 <div className="span9">
 <p>Tap the floor to place {names[member]} at the start. The camera faces up the map. Positions carry into the next scene at this location.</p>
 <div className="floor9" onClick={mark} role="img" aria-label="Actor starting positions">
 {points.map(({id,x,z,visible},i)=>visible&&<span key={id} className={member===i?'chosen9':''} style={{left:Math.min(92,Math.max(8,(x+8)*6.25))+'%',top:Math.min(92,Math.max(8,(z+5)*100/12))+'%'}}>{names[i]}</span>)}
 </div>
 <small role="status">{msg||'Assign an action to bring an actor on stage.'}</small>
 </div>
 <button onClick={()=>{notify("");edit({marks:undefined})}}>Reset positions</button>
 <label>Face<select aria-label="Face" value={scene.faces?.[actor]||''} onChange={e=>edit({faces:{...scene.faces,[actor]:e.target.value}})}>
 <option value="">Automatic</option>{['neutral','happy','sad','angry','scared','surprised'].map(v=><option key={v}>{v}</option>)}</select></label>
 <nav className="span9">{beats.map((b,i)=><button key={i} aria-pressed={step===i} onClick={()=>{
    pick(i);const event=sequence.tracks.flat().filter(e=>e.action!=='receive').sort((a,b)=>a.start-b.start);
    const starts=[...new Set(event.map(e=>e.start))];seek((starts[i]+(starts[i+1]??scene.duration))/2);
 }}>Beat {i+1}</button>)}</nav>
 <label>{names[member]} action<select aria-label="Beat action" value={role?.action||''} onChange={e=>change({action:e.target.value,target:undefined,modifier:'',direction:'',ball:false})}>
 <option value="" disabled={!!role&&Object.keys(beat.actors).length===1}>No cue</option>
 {actions.map(a=><option key={a} disabled={sports.has(a)&&Object.entries(beat.actors).some(([id,c])=>id!==actor&&sports.has(c.action))}>{a}</option>)}</select></label>
 <label>Interact with<select aria-label="Interact with" disabled={!role} value={role?.target||''} onChange={e=>change({target:e.target.value})}><option value="">Auto</option>{ids.map((id,i)=>id!==actor&&<option key={id} value={id}>{names[i]}</option>)}</select></label>
 <label>Travel<select aria-label="Travel" disabled={!role} value={role?.direction||''} onChange={e=>change({direction:e.target.value,target:undefined})}><option value="">Auto</option>{['left','right','away'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Movement speed<select aria-label="Movement speed" disabled={!role} value={role?.modifier||''} onChange={e=>change({modifier:e.target.value})}><option value="">Normal</option><option value="slowly">Slow</option><option value="quickly">Fast</option></select></label>
 <button disabled={beats.length>=16} onClick={()=>{pick(beats.length);update([...beats,{weight:1/beats.length,actors:{[actor]:{action:'idle'}}}])}}>Add beat</button>
 <button disabled={beats.length<2} onClick={()=>{pick(Math.max(0,step-1));update(beats.filter((_,i)=>i!==step))}}>Remove beat</button>
 {scene.beats&&<button className="span9" onClick={()=>{pick(0);edit({beats:undefined,cuts:undefined})}}>Restore automatic actions</button>}
 <p className="span9">{scene.beats?'Manual beats override script actions. Change their duration in Beat timing above.':'Editing an action creates a manual sequence.'} Actors in one beat perform together. For a high-five or handshake, choose a partner under Interact with and leave their cue free. One ball is available.</p>
 </>}
 </fieldset></details>;
}

export function Presets({short,fps,seconds,apply,locked}){
 const {frames,mb}=estimate(short,fps,seconds);
 return <div className="v7"><b>Export presets</b>
 <fieldset disabled={locked}>{[['Mobile',480,30],['HD',720,30],['Full HD',1080,30],['Smooth',1080,60]].map(([title,s,r])=>
 <button key={title} aria-pressed={s===short&&r===fps} onClick={()=>apply(s,r)}>{title} · {s}p{r}</button>)}</fieldset>
 <p>{frames} frames · about {mb} MB at target bitrate. Generating voice may change the duration.</p>
 {short>=1080||fps>=60?<p>For phones with limited memory, use Mobile at 480p and 30 fps.</p>:null}</div>;
}
