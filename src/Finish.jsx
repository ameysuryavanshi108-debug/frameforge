import React from 'react';
import {srt} from './finish.js';

export function Finish({options={},change,locked,shorts,cues}){
 const select=(label,key,values)=><label>{label}
   <select aria-label={label} value={options[key]||values[0]} onChange={e=>change({...options,[key]:e.target.value==='Automatic'?undefined:e.target.value})}>
    {values.map(value=><option key={value}>{value}</option>)}
   </select></label>;
 const check=(label,key)=><label>{label}<input type="checkbox" checked={!!options[key]}
    onChange={e=>change({...options,[key]:e.target.checked})}/></label>;
 function download(){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([srt(cues)],{type:'application/x-subrip;charset=utf-8'}));
   link.download='frameforge.srt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 return <details className="v7">
  <summary>Finishing studio · V12</summary>
  <fieldset disabled={locked}>
   {select('Studio lighting','lighting',['Natural','Softbox','Dramatic'])}
   {select('Lens','lens',['Clean','Vignette','Widescreen'])}
   {select('Atmosphere','weather',['Clear','Rain','Snow','Fireflies','Petals','Mist'])}
   {select('Colour grade','grade',['Original','Dusk','Amber'])}
   {select('Transition','transition',['Automatic','Cut','Fade','Iris','White'])}
   {select('Camera motion','motion',['Original','Rise','Arc','Push in'])}
   {shorts?select('Shorts layout','layout',['Stack','Headline','Punch','Ribbon']):
     select('Subtitle style','subtitles',['Classic','Ribbon','Punch'])}
   {shorts?check('Scene progress','progress'):select('Subtitle position','position',['Bottom','Top'])}
   <label>Accent<input type="color" value={options.accent||'#ffdc64'} onChange={e=>change({...options,accent:e.target.value})}/></label>
   {check('Duck music under AI voice','duck')}
   <button type="button" disabled={!cues.length} onClick={download}>Download SRT</button>
   <button type="button" onClick={()=>change({})}>Reset finish</button>
  </fieldset>
  <p>Applies across scenes. Scene word colours override the accent. Highlight timing is estimated. Generate narration before downloading subtitles for final scene times.</p>
 </details>;
}
