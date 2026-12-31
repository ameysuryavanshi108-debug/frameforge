import {scriptItems,catalogue} from './catalog.js';
import {actionMood} from './acting.js';
import {parse,resolveActions,compile,ids,names,sports} from './motion.js';
import {inferLocation,extraLocations} from './locations.js';
import {direct,retime,speakerIndex} from './studio.js';
import {performanceEvents} from './stage.js';
import {stageDirections} from './director.js';
function classifyExpression(text){const t=text.toLowerCase();if(['terrified','scared','afraid','fear','panic','horror','scream','do not let him','ran away','chased','behind me'].some(x=>t.includes(x)))return 'scared';if(['surprise','surprised','shock','shocked','astonished','stunned','wide-eyed','suddenly','gasp','blank face','completely blank','could not believe','couldn\'t believe','no username','appeared'].some(x=>t.includes(x)))return 'surprised';if(['angry','furious','mad','annoyed','rage'].some(x=>t.includes(x)))return 'angry';if(['happy','happily','smiled','laugh','excited','joy'].some(x=>t.includes(x)))return 'happy';if(['sad','cry','upset','disappointed'].some(x=>t.includes(x)))return 'sad';return 'neutral';}
function planStory(scenes,analyses){
 let location='road',lighting=null,extras=0,ballType='football';
 return scenes.map((scene,i)=>{
 const t=(scene.direction||scene.text).toLowerCase().replace(/^(blue|red|green|yellow|purple)\s*:.*$/,'').replace(/["“][^"”]*["”]/g,'');
 const previous=location;

 if(/\bbasketball\b/.test(t))ballType='basketball';else if(/\b(?:football|soccer)\b/.test(t))ballType='football';
 if(/\b(?:five friends|four friends|three friends|group of friends|crowd|classmates|teammates)\b/.test(t))extras=3;
 else if(/\b(?:another friend|third character|third friend)\b/.test(t))extras=Math.max(extras,1);
 const food=/\b(?:food|pizza|burger|sandwich|lunch|dinner|breakfast|restaurant|cafe|eat|ate|eating)\b/.test(t);
 const sport=/\b(?:football|soccer|basketball|sports|kick|kicked|ball|match)\b/.test(t);
 const detected=inferLocation(t);
 if(detected)location=detected;
 else if(/\b(?:bedroom|living room|kitchen|inside the house|inside my house)\b/.test(t))location='interior';
 else if(/\b(?:classroom|school)\b/.test(t))location='classroom';
 else if(/\b(?:outside|street|road)\b/.test(t)&&!/house/.test(t)&&!/drop/.test(t))location='road';
 else if(sport&&!Object.hasOwn(extraLocations,location)&&!/\b(?:carry|carrying|carried|hold|held|drop|drops|dropped|picked)\b/.test(t))location='sports';
 else if(food)location='cafe';
 else if(/\b(?:park|playground|fountain)\b/.test(t))location='park';
 else if(/\b(?:shop|store|market)\b/.test(t))location='shop';
 else if(/\b(?:house|home|front door)\b/.test(t))location='house';
 else if(/\b(?:road|street|intersection)\b/.test(t))location='road';
 if(/\b(?:night|midnight|[1-5]\s*a\.?m\.?)\b/.test(t))lighting='night';
 else if(/\b(?:sunset|evening|dusk)\b/.test(t))lighting='sunset';
 else if(/\b(?:morning|daylight|noon|sunrise)\b/.test(t))lighting='day';
 const events=analyses[i].events;
 const shot=/\b(?:blank face|completely blank|surprise|shocked|terrified)\b/.test(t)?'reaction':events.some(e=>e.action==='talk')?'dialogue':events.some(e=>e.action==='run')?'movement':i===0||location!==previous?'establish':'pair';
 const here=scene.locationOverride||location;
 if(/\b(?:ran|runs|walked|walks) outside\b/.test(t))location='road';
 return {location:here,lighting,shot,extras,food,sport,ballType};
 });
}
// Cache unchanged scene objects; parse each edited scene only once.
const sceneAnalysisCache=new WeakMap();
function legacy(scenes){
 const analyses=scenes.map(item=>{
  let result=sceneAnalysisCache.get(item);
  if(!result){
   const text=(item.direction||item.text).toLowerCase();
   const source=item.direction||item.text.replace(/^(blue|red|green|yellow|purple)\s*:\s*(.*)$/i,'$1 said "dialogue"');
   result={events:parse(source,item.duration),expression:classifyExpression(item.direction||item.text),
    blank:['completely blank','blank face','no face','faceless','without a face'].some(phrase=>text.includes(phrase))};
   sceneAnalysisCache.set(item,result);
  }
  return result;
 });
 let blankFaceEstablished=false;
 const plan=planStory(scenes,analyses);
 let subject='lead';
 const actions=scenes.map((item,i)=>{
   const continuation=!item.direction&&/^(?:then |next )?(?:he|she)\b/i.test(item.text)&&i>0;
   const events=continuation?parse(item.text.replace(/^(?:then |next )?(he|she)\b/i,names[ids.indexOf(subject)]),item.duration):analyses[i].events;
   const resolved=performanceEvents(item.beats,item.duration)||resolveActions(item,events);
   subject=resolved.at(-1).actor;
   const faces={};
   for(const chunk of (item.direction||item.text).split(/\b(?:while|then|and|but)\b|[,;]/i)){
     const id=names.findIndex(name=>new RegExp('\\b'+name+'\\b','i').test(chunk));
     const kind=classifyExpression(chunk);
     if(id>=0&&kind!=='neutral')faces[id]=kind;
   }
   plan[i].faces=faces;plan[i].marks=item.marks;plan[i].speaker=speakerIndex(item);
   return retime(resolved,item.cuts,Number(item.duration));
 });
 let ballType='football';
 plan.forEach((p,i)=>{
   if(/basketball/i.test(scenes[i].direction||scenes[i].text)||actions[i].some(e=>['shoot','bounce'].includes(e.action)))ballType='basketball';
   else if(/football|soccer/i.test(scenes[i].direction||scenes[i].text)||actions[i].some(e=>e.action==='kick'))ballType='football';
   p.ballType=ballType;
   p.named=!!scenes[i].beats||!!scenes[i].actorOverride||/\b(blue|red|green|yellow|purple)\b/i.test(scenes[i].direction||scenes[i].text);

   if(!Object.hasOwn(extraLocations,p.location)&&!scenes[i].locationOverride&&actions[i].some(e=>sports.has(e.action)))p.location='sports';
 });
 let offset=0;
 const sequences=compile(plan,actions);
 sequences.forEach((sequence,i)=>{sequence.offset=offset;offset+=Number(scenes[i].duration);});
 direct(plan,sequences,scenes);
 return {
  plan,events:actions,actions:sequences,
  expressions:scenes.map((item,i)=>item.expression&&item.expression!=='auto'?item.expression:analyses[i].expression),
  blankFaces:analyses.map(item=>{blankFaceEstablished=blankFaceEstablished||item.blank;return blankFaceEstablished;})
 };
}

const prefix=/^([A-Za-z][\w'-]{0,23})\s*:\s*(.*)$/s;
const canonical=names.map(n=>n.toLowerCase());
const person=name=>canonical.indexOf(name.toLowerCase());
const ballAction=e=>sports.has(e.action)||e.action==='carry'||e.action==='drop'||e.ball;
const label=id=>names[ids.indexOf(id)];
const advancedEmotion=text=>{
 if(/\b(?:relieved|calmed down|relaxed|safe again|took a deep breath)\b/i.test(text))return 'calm';
 if(/\b(?:trembl\w*|shiver\w*|flinch\w*|petrified|froze in terror|nervous|footsteps behind)\b/i.test(text))return 'scared';
 if(/\b(?:cried|crying|cries|heartbroken|lonely|tears|sobb\w+|griev\w+|missed you)\b/i.test(text))return 'sad';
 if(/\b(?:laugh\w*|giggl\w*|chuckl\w*|delighted|grin\w*|celebrat\w*|won|joyful|thrilled|smiles?)\b/i.test(text))return 'happy';
 if(/\b(?:fuming|rage|outraged|yelled)\b/i.test(text))return 'angry';
 if(/\b(?:gasp\w*|stunned|speechless|amazed)\b/i.test(text))return 'surprised';
 return classifyExpression(text);
};

// Reserve explicit assignments first. Speaker labels can then fill unused cast slots.
function castList(scenes,settings){
 const lookup=new Map(canonical.map((key,i)=>[key,i]));
 const cast=names.slice(),used=new Set(),warnings=[];
 for(let i=0;i<5;i++){
   const entry=settings.aliases?.[i]?.trim();
   if(!entry)continue;
   if(!/^[A-Za-z][\w'-]{0,23}$/.test(entry)||lookup.has(entry.toLowerCase())){
     warnings.push('Choose a unique one-word name for '+names[i]+'.');continue;
   }
   used.add(i);lookup.set(entry.toLowerCase(),i);cast[i]=entry;
 }
 for(const scene of scenes){
   const words=(scene.direction||scene.text).match(/\b(?:Blue|Red|Green|Yellow|Purple)\b/gi)||[];
   for(const word of words)used.add(person(word));
   if(!scene.direction&&/^I\b/i.test(scene.text))used.add(0);
 }
 for(const scene of scenes){
   const key=scene.text.match(prefix)?.[1];
   if(!key||lookup.has(key.toLowerCase())||/^(?:narrator|scene|note|time|title|warning|voiceover)$/i.test(key))continue;
   const n=ids.findIndex((_,i)=>!used.has(i));
   if(n<0)continue;
   lookup.set(key.toLowerCase(),n);used.add(n);cast[n]=key;
 }
 // Names from the spoken cast take priority over names used only in directions.
 for(const scene of scenes){
   for(const [,key] of (scene.direction||'').matchAll(/(?:^|while |then |and )([A-Z][a-z]+) (?:holds|grabs|checks|sips|drinks|eats|swings|answers|carries)\b/g)){
     if(lookup.has(key.toLowerCase())||/^(?:He|She|They|It|Someone)$/.test(key))continue;
     const n=ids.findIndex((_,i)=>!used.has(i));
     if(n>=0){lookup.set(key.toLowerCase(),n);cast[n]=key;used.add(n);}
   }
 }
 return {lookup,cast,warnings};
}

function normalize(scene,cast){
 const match=scene.text.trim().match(prefix);
 const speaker=match?cast.lookup.get(match[1].toLowerCase()):undefined;
 const spoken=match&&(speaker!=null||/^narrator$/i.test(match[1]))?match[2]:scene.text;
 const source=scene.direction||(speaker!=null?names[speaker]+' said "dialogue"':spoken);
 const script=source.replace(/["“][^"”]*["”]/g,' "dialogue" ')
   .replace(/\b[A-Za-z][\w'-]*/g,w=>names[cast.lookup.get(w.toLowerCase())]||w)
   .replace(/\b(?:rushed|dashed|bolted|hurried|raced)\b/gi,'ran')
   .replace(/\b(?:wandered|tiptoed|crept)\b/gi,'slowly walked')
   .replace(/\b(?:waved goodbye|greeted)\b/gi,'waved')
   .replace(/\b(?:handed|tossed|threw)\s+(?:the |a )?(basketball|football|ball|it)\s+to\b/gi,'passed $1 to')
   .replace(/\bat the same time\b/gi,'while')
   .replace(/\b(?:after that|a moment later)\b,?/gi,'then')
   .replace(/\b(?:picks?|picked) up (?:the |a )?(basketball|football|ball)\b/gi,'carries $1');
 return {script,spoken,speaker,unknown:match&&speaker==null&&!/^narrator$/i.test(match[1])?match[1]:null};
}

function validate(scene,p,seq){
 const notes=p.notes;
 if(!scene.text.trim()||!p.spoken.trim())notes.push('Add narration text before generating a voice.');
 if(scene.follow&&!seq.visible[ids.indexOf(scene.follow)])notes.push('Camera subject is off stage. Automatic framing is active.');
 if(scene.actorOverride&&scene.actorOverride===scene.targetOverride)notes.push('Self-target removed. Choose another actor.');
 if(scene.partnerAction&&scene.partnerAction!=='auto'&&scene.partnerActor===scene.actorOverride)notes.push('Partner and lead are the same. Choose a different partner.');
 if(scene.beats&&scene.action&&scene.action!=='auto')notes.push('Manual beats take priority over the Action menu.');
 for(let i=0;i<5;i++)for(let j=0;j<i;j++){
   if(!seq.visible[i]||!seq.visible[j])continue;
   const a=seq.start[i],b=seq.start[j];
   if(Math.hypot(a.x-b.x,a.z-b.z)<1.7)notes.push(names[i]+' and '+names[j]+' overlap. Adjust their starting marks.');
 }
 for(const e of seq.tracks.flat())if(['high-five','handshake'].includes(e.action)){
   if(!e.linked)notes.push('Your partner has a simultaneous cue. Give the greeting its own beat.');
   else if(Math.hypot(e.from.x-seq.tracks[e.target].find(c=>c.start===e.start).from.x,e.from.z-seq.tracks[e.target].find(c=>c.start===e.start).from.z)>4.2)notes.push('Partners may be out of reach. Move them closer or add an approach beat.');
 }
 if(p.speaker>=0&&!seq.visible[p.speaker])notes.push(names[p.speaker]+' speaks off screen.');
 if(scene.props&&stageDirections({...scene,props:undefined,direction:p.source}).props?.some(prop=>!scene.props.some(item=>item.type===prop.type)))notes.push('The direction refers to a missing prop. Add it in World.');
 if(seq.tracks.some(t=>t.some(e=>e.end-e.start<.22)))notes.push('An action lasts under 0.22 seconds. Extend the scene or simplify its beats.');
}

export function analyzeScenes(scenes,settings={}){
 if(settings?.enabled===false)return legacy(scenes);
 settings=settings||{};
 const cast=castList(scenes,settings),notes=[];
 const rows=scenes.map(s=>normalize(s,cast));
 const normalized=scenes.map((scene,i)=>({...scene,direction:rows[i].script}));
 const plan=planStory(normalized,rows.map(()=>({events:[]})));
 const memory=new Map(),sets=new Map(),actions=[],expressions=[],blankFaces=[];
 let subject=null,listener=null,owner=null,basket=false,blank=false,previousSpeaker=-1;
 for(const [i,scene] of scenes.entries()){
   const p=plan[i],row=rows[i],last=plan[i-1],issues=[];
   p.notes=issues;p.source=row.script;p.spoken=row.spoken;p.marks=scene.marks;
   if(row.unknown)issues.push('Unassigned speaker '+row.unknown+'. Check the five cast slots.');
   const assigned=speakerIndex(scene);
   p.speaker=assigned>=0?assigned:row.speaker??-1;
   let line=row.script;
   const cutInTime=/\b(?:later that|next (?:morning|day|week)|hours later|years later|flashback|meanwhile)\b/i.test(line);
   if(cutInTime){memory.clear();subject=null;listener=null;previousSpeaker=-1;}
   const continuation=/^(?:(?:then|next|suddenly|finally)[,\s]+)?(he|she|they)\b/i.exec(line);
   if(continuation){
     if(!subject)issues.push('Unclear pronoun. Name the actor or set Actor.');
     else if(continuation[1].toLowerCase()!=='they'||!listener)line=line.replace(/\b(he|she|they)\b/i,label(subject));
     else line=line.replace(/\bthey\b/i,label(subject)+' and '+label(listener));
   }
   if(/^(?:then|next)\s+/i.test(line)&&subject&&!/^(?:then|next)\s+(?:Blue|Red|Green|Yellow|Purple|I|we|they)\b/i.test(line))line=line.replace(/^(?:then|next)\s+/i,label(subject)+' ');
   const first=line.match(/\b(?:Blue|Red|Green|Yellow|Purple)\b/i)?.[0];
   const firstId=first?ids[person(first)]:null;
   const peer=/^I\b/i.test(line)&&subject==='lead'?listener:subject&&firstId!==subject?subject:listener;
   if(peer)line=line.replace(/\b(him|her)(?=\s*[,!.?;]|\s*$)/gi,label(peer));
   const manual=!!scene.beats||!!(scene.action&&scene.action!=='auto')||!!scene.partnerAction&&scene.partnerAction!=='auto';
   let events=performanceEvents(scene.beats,scene.duration)||resolveActions(scene,parse(line,scene.duration));
   if(!manual&&!scene.actorOverride&&!scene.targetOverride&&p.speaker>=0&&!scene.direction&&row.speaker!=null){
     const actor=scene.actorOverride||ids[p.speaker];
     const other=previousSpeaker>=0&&previousSpeaker!==p.speaker?ids[previousSpeaker]:peer;
     events=[{actor,action:'talk',start:0,end:scene.duration}];
     if(other&&actor!==other)events.push({actor:other,action:'look',target:actor,start:0,end:scene.duration});
   }
   if(p.speaker>=0)previousSpeaker=p.speaker;
   const moodText=(scene.direction||'')+' '+row.spoken;
   const forced=scene.expression&&scene.expression!=='auto';
   const expressive=events.filter(e=>actionMood(e.action));
   const mood=forced?scene.expression:advancedEmotion(expressive.length&&scene.direction?row.spoken:moodText);
   const primary=events[0].actor;
   const who=p.speaker>=0?ids[p.speaker]:primary;
   p.faces={};
   if(forced||mood!=='neutral'&&(!expressive.length||scene.direction))memory.set(who,{mood,until:i+2});
   for(const chunk of line.split(/\b(?:while|then|and|but)\b|[,;]/i)){
     const name=chunk.match(/\b(?:Blue|Red|Green|Yellow|Purple)\b/i)?.[0],kind=advancedEmotion(chunk);
     if(name&&kind!=='neutral'&&!forced)memory.set(ids[person(name)],{mood:kind,until:i+2});
   }
   if(!forced)for(const e of expressive){
     memory.set(e.actor,{mood:actionMood(e.action),until:i+2});
   }
   for(const [id,value] of memory)if(value.until>=i)p.faces[ids.indexOf(id)]=value.mood==='calm'?'neutral':value.mood;
   const emotion=scene.faces?.[who]||(memory.get(who)?.until>=i?memory.get(who).mood:'neutral');
   expressions.push(emotion);
   if(!manual&&!scene.actorOverride&&!scene.beats&&events.length===1&&events[0].action==='idle'&&!/\b(stop|stopped|wait|stood|still|not|never)\b/i.test(line)){
     const gesture={happy:'cheer',surprised:'look',sad:'bow',scared:'shake',angry:'shake',calm:'nod'}[mood];
     if(gesture)events=[{...events[0],actor:firstId||who,action:gesture}];
   }
   if(/\bbasketball\b/i.test(line)||events.some(e=>['bounce','shoot'].includes(e.action)))basket=true;
   else if(/\b(football|soccer)\b/i.test(line)||events.some(e=>e.action==='kick'))basket=false;
   p.ballType=basket?'basketball':'football';
   const explicit=inferLocation(line)||/\b(park|road|house|school|classroom|cafe|restaurant|bedroom|shop|street|playground|sports|court|stadium|pitch|outside|home|kitchen|store)\b/i.test(line);
   if(!scene.locationOverride){
     if(/\b(court|stadium|pitch)\b/i.test(line))p.location='sports';
     else if(last&&!explicit)p.location=last.location;
     else if(!last&&!explicit&&events.some(e=>sports.has(e.action)))p.location='sports';
     if(/\bpark\b/i.test(line)&&!inferLocation(line))p.location='park';
   }
   const outdoors=/\b(?:outside|outdoors|traffic|intersection|drive|driving|train|airplane|car)\b/i.test(line);
   p.defaultStreet=p.location==='road'&&!scene.locationOverride&&!explicit&&!outdoors&&(!last||last.defaultStreet);
   const changed=last&&p.location!==last.location;
   if(changed&&!basket)owner=null;
   if(/\b(next morning|sunrise|daylight|noon)\b/i.test(line))p.lighting='day';
   else if(/\b(moonlight|after dark|pitch black)\b/i.test(line))p.lighting='night';
   else if(/\b(twilight|golden hour)\b/i.test(line))p.lighting='sunset';
   else if(last&&!/\b(night|midnight|[1-5]\s*a\.?m\.?|sunset|dusk|evening|morning|daylight|noon|sunrise)\b/i.test(line))p.lighting=last.lighting;
   if(['observatory','carnival','aquarium'].includes(p.location)&&last?.location!==p.location&&!/\b(day|morning|daylight|noon|sunset|evening)\b/i.test(line))p.lighting='night';
   if(scene.light)p.lighting=scene.light;
   p.named=!!scene.beats||!!scene.actorOverride||!!first||!!continuation;
   const occupied=new Set();
   events=events.map(event=>{
     const e={...event};
     if(!ballAction(e))return e;
     if(occupied.has(e.start)){
       issues.push(manual?'Two actions use the same ball. Separate the beats.':'Conflicting ball action replaced with a reaction.');
       return manual?e:{...e,action:'idle',ball:false,target:undefined};
     }
     occupied.add(e.start);
     if(!manual&&!scene.actorOverride&&owner&&continuation&&/\bit\b/i.test(line)&&events.length===1)e.actor=owner;
     if(e.action==='drop'&&!owner){
       issues.push(manual?'Drop has no previous pickup.':'Missing pickup. Inserted a hold before the drop.');
       if(!manual)e.pickup=true;
     }else if(owner&&e.actor!==owner&&!['carry','catch'].includes(e.action))issues.push(label(e.actor)+' uses the ball last held by '+label(owner)+'. Check the handoff.');
     if(e.action==='pass'){
       if(!e.target&&peer&&peer!==e.actor&&!manual)e.target=peer;
       if(e.target===e.actor)e.target=undefined;
       owner=e.target||(e.actor==='lead'?'other':'lead');
     }else owner=['drop','kick','shoot'].includes(e.action)?null:e.actor;
     return e;
   });
   events=events.flatMap(e=>e.pickup?[{...e,action:'carry',end:e.start+(e.end-e.start)*.35},{...e,start:e.start+(e.end-e.start)*.35}]:[e]);
   p.owner=owner;
   const focus=events.find(e=>e.action==='pass')||events.find(e=>e.action==='talk')||events.at(-1);
   subject=focus.action==='pass'?owner||focus.actor:focus.actor;
   listener=focus.action==='pass'?focus.actor:focus.target||events.find(e=>e.actor!==subject)?.actor||peer;
   // For first-person narration, the next third-person pronoun refers
   // to the other participant of the encounter, not the narrator.
   if(/^I\b/i.test(line)&&/\b(him|her|friend|noob|stranger)\b/i.test(line)&&focus.action!=='pass'){
     const addressed=events.find(e=>e.target&&e.target!=='lead')?.target;
     subject=addressed||(peer&&peer!=='lead'?peer:'other');listener='lead';
   }
   if(listener===subject)listener=null;
   p.shot=changed||cutInTime?'establish':events.some(e=>e.action==='talk')?'dialogue':
     ['surprised','scared','sad'].includes(emotion)?'reaction':events.some(e=>['run','walk','approach'].includes(e.action))?'movement':i?'pair':'establish';
   p.transition=cutInTime?'Fade':changed?'Iris':'Cut';
   if(last)last.outgoing=p.transition;
   const existing=sets.get(p.location)||[];
   const pull=events.find(e=>e.action==='pull-lever');
   const inferred=scriptItems(line);
   const placed=(scene.props??stageDirections(normalized[i]).props)?.map(prop=>{
     if(prop.inferred){
       const item=inferred.find(a=>a.type===prop.type);
       if(item)inferred.splice(inferred.indexOf(item),1);
       return item?{...prop,owner:item.owner,use:item.use}:prop;
     }
     if(prop.type!=='Lever'||!prop.autoTrigger||!pull)return prop;
     const trigger=(pull.start+(pull.end-pull.start)*.36)/scene.duration;
     return {...prop,trigger:Math.min(.86,trigger)};
   });
   p.props=placed===undefined?existing:!placed.length?[]:
     [...placed,...existing.filter(a=>!placed.some(b=>b.type===a.type))].slice(0,16);
   sets.set(p.location,p.props.filter(a=>!Object.hasOwn(catalogue,a.type)).map(prop=>prop.trigger>=0?{...prop,trigger:-2}:prop));
   blank=blank||/\b(completely blank|blank face|no face|faceless|without a face)\b/i.test(line);
   if(/\b(face returned|face reappeared|face was back)\b/i.test(line))blank=false;
   blankFaces.push(blank);
   actions.push(retime(events,scene.cuts,Number(scene.duration)));
 }
 const sequences=compile(plan,actions);
 let offset=0;
 sequences.forEach((seq,i)=>{seq.offset=offset;offset+=Number(scenes[i].duration);});
 direct(plan,sequences,normalized);
 sequences.forEach((seq,i)=>{
   for(const prop of plan[i].props)if(Number.isInteger(prop.owner)&&ids[prop.owner])seq.visible[prop.owner]=true;
   validate(scenes[i],plan[i],seq);
   for(const message of new Set(plan[i].notes))notes.push({i,message});
 });
 return {plan,events:actions,actions:sequences,expressions,blankFaces,cast:cast.cast,warnings:cast.warnings,notes};
}
