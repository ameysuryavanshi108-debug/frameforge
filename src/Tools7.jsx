import React,{useState,useEffect} from 'react';
import {objects} from './world.js';
import {keyed,sampleKeys} from './director.js';
import {names} from './motion.js';

import {storyPrefix as prefix} from './privacy.js';
export function Projects({store,temporary,snapshot,locked,change,newStory}){
 const [name,setName]=useState(''),[chosen,choose]=useState('');
 const [items,list]=useState(()=>{try{return store.names()}catch{return []}});
 const [message,notify]=useState('');
 function save(label){
   if(!label||locked)return;
   try{
     store.setItem(prefix+label,JSON.stringify(snapshot));
     list([...new Set([...items,label])].sort());choose(label);setName('');notify('Saved '+label);
   }catch{notify('Could not save. Check device storage.');}
 }
 function open(){
   try{
     const data=JSON.parse(store.getItem(prefix+chosen));
     if(!data||!Array.isArray(data.scenes))throw Error();
     change(data);notify('Opened '+chosen);
   }catch{notify('Unable to open this story.');}
 }
 return <details className="v7 projects7"><summary>My stories · {items.length} saved</summary>
 <fieldset disabled={locked}>
 <label>Story name<input value={name} maxLength={64} onChange={e=>setName(e.target.value)} placeholder="My first story"/></label>
 <button disabled={!name.trim()||items.includes(name.trim())} onClick={()=>save(name.trim())}>Save as new</button>
 <label>Saved stories<select value={chosen} onChange={e=>choose(e.target.value)}><option value="">Choose story</option>{items.map(k=><option key={k}>{k}</option>)}</select></label>
 <button disabled={!chosen} onClick={open}>Open</button>
 <button disabled={!chosen} onClick={()=>confirm('Replace “'+chosen+'” with this edit?')&&save(chosen)}>Update saved copy</button>
 <button disabled={!chosen} onClick={()=>{if(confirm('Delete saved copy “'+chosen+'”?')){store.removeItem(prefix+chosen);list(items.filter(k=>k!==chosen));choose('');notify('Saved copy removed');}}}>Delete copy</button>
 <button onClick={newStory}>Blank story</button>
 </fieldset><small role="status">{message}</small><p>{temporary?'Copies last only until reload or exit.':'Saved copies stay in this browser. The working draft autosaves separately.'} Reattach uploaded audio or regenerate narration when reopening.</p></details>;
}
function Choices({label,value,options,onChange}){
 return <label>{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{options.map(k=><option key={k}>{k}</option>)}</select></label>;
}
function Slider({label,value,min,max,step=.1,update}){
 return <label>{label} · {Number(value.toFixed(2))}<input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>update(+e.target.value)}/></label>;
}
export function Tools7({store,location,scene,locked,edit,all,scrub,seek,shorts,toggle}){
 const [sets,saveSets]=useState(()=>{try{return JSON.parse(store.getItem('ff-sets-7')||'[]')}catch{return []}});
 const [setName,nameSet]=useState('');
 const storeSets=next=>{try{store.setItem('ff-sets-7',JSON.stringify(next));saveSets(next);nameSet('');}catch{alert('Set could not be saved. Check browser storage.');}};
 const [tab,setTab]=useState('World'),[selected,select]=useState(0),[track,setTrack]=useState('Camera'),[kind,pick]=useState('Cottage');
 useEffect(()=>select(0),[scene.id]);
 const props=scene.props||[],index=Math.min(selected,props.length-1),prop=props[index];
 const patch=data=>edit({props:props.map((p,i)=>i===index?{...p,...data}:p)});
 const time=Math.min(1,scrub/scene.duration),keys=scene.keys||{},lane=keys[track]||[];
 const values=sampleKeys(lane,time);
 const put=frames=>edit({keys:{...keys,[track]:frames}});
 const labels=track==='Camera'?['Pan','Lift','Dolly']:['Across','Depth','Turn'];
 return <div className="v7">
 <nav>{['World','Tracks','Shorts'].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{k}</button>)}</nav>
 <fieldset disabled={locked}>
 {tab==='World'?<>
 <Choices label="Set piece" options={objects} value={kind} onChange={pick}/>
 <button disabled={props.length>=16} onClick={()=>{select(props.length);edit({props:[...props,{type:kind,x:(props.length%5-2)*1.8,z:['Chest','Crystal','Bench','Mailbox','Lantern'].includes(kind)?1:-5,size:1,angle:0,color:kind==='Pine'?'#379971':'#ed955b',trigger:-1}]})}}>Add to scene</button>
 {prop&&<>
 <label>Selected object<select value={index} onChange={e=>select(+e.target.value)}>{props.map((p,i)=><option key={i} value={i}>{i+1} · {p.type}</option>)}</select></label>
 <label>Paint<input type="color" value={prop.color} onChange={e=>patch({color:e.target.value})}/></label>
 {['x','z','size','angle'].map((k,i)=><Slider key={k} label={['Horizontal','Depth','Size','Rotation'][i]} value={prop[k]} min={[-14,-15,.25,-180][i]} max={[14,6,3,180][i]} step={i===3?5:.1} update={v=>patch({[k]:v})}/>)}
 {['Gate','Beacon','Chest','Crystal','Switch','Lever','Mailbox','Lantern'].includes(prop.type)&&<>
 <button onClick={()=>patch({autoTrigger:false,trigger:Math.min(.86,time)})}>Animate here</button>
 <button onClick={()=>patch({autoTrigger:false,trigger:-1})}>{prop.trigger<0?'Inactive':'Clear at '+(prop.trigger*scene.duration).toFixed(1)+'s'}</button></>}
 <button onClick={()=>edit({props:props.filter((_,i)=>i!==index)})}>Remove object</button>
 <button onClick={()=>all({props})}>Copy set to all</button>
 </>}
 <label>Location name<input placeholder="My location" maxLength={36} value={setName} onChange={e=>nameSet(e.target.value)}/></label>
 <button disabled={!setName.trim()||sets.some(s=>s.name===setName.trim())} onClick={()=>storeSets([...sets,{name:setName.trim(),props,location}])}>Save location</button>
 <section className="keys7">{sets.map(set=><span key={set.name}><button onClick={()=>edit({props:set.props,locationOverride:set.location})}>{set.name}</button><button aria-label={'Delete '+set.name} onClick={()=>confirm('Remove saved location?')&&storeSets(sets.filter(s=>s!==set))}>×</button></span>)}</section>
 </>:tab==='Tracks'?<>
 <Choices label="Track" options={['Camera',...names,'Sound']} value={track} onChange={setTrack}/>
 {track==='Sound'?<>
 <Choices label="Effect" options={['Chime','Impact','Sweep','Pulse']} value={scene.fx||'Chime'} onChange={fx=>edit({fx})}/>
 <button onClick={()=>put(keyed(lane,time,scene.fx||'Chime'))}>Add cue here</button>
 <Slider label="Cue level" min={0} max={100} step={1} value={scene.fxVolume??50} update={fxVolume=>edit({fxVolume})}/>
 </>:<>
 <button onClick={()=>put(keyed(lane,time,values))}>Add keyframe</button>
 {labels.map((l,i)=><Slider key={l} label={l} min={i===2&&track!=='Camera'?-180:-4} max={i===2&&track!=='Camera'?180:4} step={i===2&&track!=='Camera'?5:.1} value={values[i]} update={v=>put(keyed(lane,time,values.map((a,j)=>i===j?v:a)))}/>)}
 </>}
 <button disabled={!lane.length} onClick={()=>put([])}>Clear track</button>
 <section className="strip7">{lane.map(k=><button key={k.at} aria-label={'Seek to '+(k.at*scene.duration).toFixed(2)} style={{left:k.at*100+'%'}} onClick={()=>seek(k.at*scene.duration)}>◆</button>)}<i style={{left:time*100+'%'}}/></section>
 <section className="keys7">{lane.map(k=><span key={k.at}><button onClick={()=>seek(k.at*scene.duration)}>{typeof k.v==='string'?k.v+' ':''}{(k.at*scene.duration).toFixed(2)}s</button><button aria-label="Remove key" onClick={()=>put(lane.filter(a=>a!==k))}>×</button></span>)}</section>
 </>:<>
 <button aria-pressed={shorts} onClick={toggle}>{shorts?'Return to cast':'Faceless Shorts'}</button>
 <label>Word colour<input type="color" value={scene.highlight||'#ffdc64'} onChange={e=>edit({highlight:e.target.value})}/></label>
 </>}
 </fieldset>
 <p>{tab==='World'?'Place up to 16 objects. Use the playhead to trigger gates, chests, beacons and crystals. A lever lights the carnival wheel or boosts aquarium bubbles.':tab==='Tracks'?'Move the playhead above, then set offsets. Two keys create movement. Character tracks adjust visible performers.':'Vertical scenery, narration and animated titles. Words follow the scene duration. Edit Caption to change the title.'}</p>
 </div>;
}

export function Wardrobe({store,profile,apply,locked}){
 const [name,setName]=useState('');
 const [looks,setLooks]=useState(()=>{try{return JSON.parse(store.getItem('ff-looks-7')||'[]')}catch{return []}});
 const save=next=>{try{store.setItem('ff-looks-7',JSON.stringify(next));setLooks(next);setName('');}catch{alert('Could not save this look. Check browser storage.');}};
 return <fieldset disabled={locked}>
  <label>Look name<input aria-label="Look name" value={name} maxLength={30} onChange={e=>setName(e.target.value)}/></label>
  <button disabled={!name.trim()||looks.some(a=>a.name===name.trim())} onClick={()=>save([...looks,{name:name.trim(),profile}])}>Save look</button>
  <section className="keys7">{looks.map(l=><span key={l.name}><button onClick={()=>apply(l.profile)}>{l.name}</button><button aria-label={'Delete '+l.name} onClick={()=>confirm('Delete saved look?')&&save(looks.filter(a=>a!==l))}>×</button></span>)}</section>
 </fieldset>;
}
