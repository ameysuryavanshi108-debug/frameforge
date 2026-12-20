import React from 'react';
import {angles,coverage,placeShot} from './shots.js';

import './shots.css';

export function ShotDesk({scene,visible,names,direct,locked,edit,scrub,seek,shorts}){
 const items=scene.shots||[],d=scene.duration,t=scrub/d;
 const i=items.findLastIndex(c=>c.at<=t+1e-8),selected=items[i];
 function save(shots,time=scrub){
   edit({shots});seek(time);
 }
 function set(patch){
   save(items.map((c,j)=>j===i?{...c,...patch}:c));
 }
 const gap=.12/d;
 const allowed=t<1-gap&&items.every(c=>Math.abs(c.at-t)>=gap)&&items.length<16;
 return <details className="v7 desk12">
  <summary>Shot studio · {shorts?'Soundscape':items.length?items.length+' shots':'Single take'}</summary>
  {!shorts&&<fieldset disabled={locked}>
   <button className="full12" onClick={direct}>Auto-direct unedited scenes</button>
   <small className="full12">Keeps custom cameras, short scenes, greetings and ball actions unchanged.</small>
   <div className="full12">Replace this scene’s shots with a preset</div>
   <div className="presets12 full12">{['Conversation','Adventure','Reveal'].map(s=>
    <button key={s} onClick={()=>save(coverage(s,d),0)}>{s}</button>)}</div>
   <div className="strip12 full12">{items.map((c,j)=>
     <button key={j} aria-pressed={j===i} onClick={()=>seek(c.at*d)}>{c.angle}<small>{(d*c.at).toFixed(2)}s</small></button>)}</div>
   <label className="full12">Shot playhead · {scrub.toFixed(2)}s of {Number(d).toFixed(2)}s
    <input aria-label="Shot playhead" type="range" min="0" max={d} step=".01" value={scrub} onChange={e=>seek(+e.target.value)}/></label>
   <button disabled={!allowed} onClick={()=>save(placeShot(items,{at:t,angle:'Portrait',subject:-1}))}>Add cut here</button>
   <button disabled={!selected} onClick={()=>save(items.filter((_,j)=>j!==i))}>Remove cut</button>
   {selected&&<>
    <label>Shot type<select aria-label="Shot type" value={selected.angle} onChange={e=>set({angle:e.target.value})}>{angles.map(a=><option key={a}>{a}</option>)}</select></label>
    <label>Frame character<select aria-label="Frame character" disabled={selected.angle==='Master'} value={visible[selected.subject]?selected.subject:-1} onChange={e=>set({subject:+e.target.value})}>
     <option value={-1}>{selected.angle==='Reaction'?'Listener':'Speaker or actor'}</option>
     {names.map((n,j)=>visible[j]&&<option key={n} value={j}>{n}</option>)}</select></label>
    <label>Entry<select aria-label="Entry" value={selected.glide?'Glide':'Cut'} onChange={e=>set({glide:e.target.value==='Glide'})}><option>Cut</option><option>Glide</option></select></label>
    <button disabled={t<=(items[i-1]?.at??-gap)+gap||t>=(items[i+1]?.at??1)-gap||Math.abs(t-selected.at)<.0001}
     onClick={()=>save(placeShot(items.filter((_,j)=>j!==i),{...selected,at:t}))}>Move cut here</button>
   </>}
   <button className="full12" disabled={!items.length} onClick={()=>save([])}>Restore single take</button>
  </fieldset>}
  <fieldset disabled={locked}>
   <label>Scene ambience<select aria-label="Scene ambience" value={scene.ambience||'Off'} onChange={e=>{edit({ambience:e.target.value});seek(scrub)}}>
    {['Off','Surf','Rainfall','Wind'].map(a=><option key={a}>{a}</option>)}</select></label>
   <label>Ambience · {scene.ambienceLevel??35}%<input type="range" min="0" max="100" disabled={!scene.ambience||scene.ambience==='Off'} value={scene.ambienceLevel??35} onChange={e=>{edit({ambienceLevel:+e.target.value});seek(scrub)}}/></label>
  </fieldset>
  <p>{!shorts&&'Choose a cut to edit it. Master uses your scene camera. Leave at least 0.12s between cuts. '}Ambience follows the scene and the Music mix level. Cuts retime with narration.</p>
 </details>;
}
