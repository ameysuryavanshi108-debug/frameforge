import React from 'react';
import {names,ids} from './motion.js';

export function StoryReview({analysis,settings={},change,active,select,locked}){
 const {cast,plan,events,notes=[],warnings=[]}=analysis;
 const count=notes.length+warnings.length;
 const shot=plan[active];
 const update=(i,value)=>{
   const aliases=[...(settings.aliases||[])];aliases[i]=value;
   change({...settings,aliases});
 };
 return <details className="v7 story10">
   <summary>Story intelligence · {cast?count?count+' to review':'Active':'Classic mode'}</summary>
   <fieldset disabled={locked}>
     <button className="span9" aria-pressed={!!cast} onClick={()=>change({...settings,enabled:!cast})}>
       {cast?'Use classic V9 direction':'Enable story intelligence'}
     </button>
     {cast&&<>
       <p className="span9">Start a line with a name like Maya: to assign a speaker. Pin a name below to keep its role when reordering scenes. Use one English name per actor.</p>
       {names.map((name,i)=><label key={name}>{name}<input aria-label={name+' story name'} value={settings.aliases?.[i]||''} placeholder={cast[i]===name?'Automatic':cast[i]} maxLength={24} onChange={e=>update(i,e.target.value)}/></label>)}
       {warnings.map((m,i)=><p className="span9 warning10" key={i}>{m}</p>)}
       {shot&&<section className="span9">
         <label>Inspect scene<select aria-label="Inspect scene" value={active} onChange={e=>select(+e.target.value)}>
           {plan.map((p,i)=><option key={i} value={i}>{i+1} · {p.location} · {p.shot}{p.notes.length?' • Check':''}</option>)}
         </select></label>
         <p>{shot.lighting||'Project light'} · {analysis.expressions[active]} · {shot.transition} suggested</p>
         <ol>{events[active].map((e,i)=><li key={i}>{e.start.toFixed(1)}s · {cast[ids.indexOf(e.actor)]} · {e.action}{e.target?' → '+cast[ids.indexOf(e.target)]:''}</li>)}</ol>
         {shot.owner&&<p>Ball control · {cast[ids.indexOf(shot.owner)]}</p>}
         {shot.props.length>0&&<p>Set props · {shot.props.map(p=>p.type).join(', ')}</p>}
       </section>}
       {!!notes.length&&<section className="span9"><b>Continuity checks</b>
        <div className="issues10">{notes.map(({i,message},j)=><button key={j} onClick={()=>select(i)}>Scene {i+1} · {message}</button>)}</div></section>}
       <p className="span9">Local script rules infer actions and flag possible conflicts. Manual beats take priority. You can override a shot in Director’s stage.</p>
     </>}
   </fieldset>
 </details>;
}
