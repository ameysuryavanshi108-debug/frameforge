import {acting} from './acting.js';
import {paired,limitPath} from './performance.js';
import {secondary} from './craft.js';
import {extraLocations} from './locations.js';
// Compile once per edit. Runtime sampling never searches the script or simulates earlier frames.
export const ids=['lead','other','extra0','extra1','extra2'];
export const names=['Blue','Red','Green','Yellow','Purple'];
export const actions=['idle','pull-lever','smile','wink','laugh','cry','gasp','flinch','sigh','high-five','handshake','salute','think','stretch','bow','cheer','shrug','dance','duck','carry','drop','sit','stand','walk','run','approach','wave','point','nod','shake','jump','clap','talk','look','turn','hold','eat','kick','pass','dribble','shoot','bounce','catch','appear-behind'];
export const sports=new Set(['kick','pass','dribble','shoot','bounce','catch']);
const words={
 'pull-lever':'pulllever',
 smile:'smile smiles smiled smiling grin grins grinned grinning',
 wink:'wink winks winked winking',laugh:'laugh laughs laughed laughing giggle giggles giggled chuckle chuckles chuckled',
 cry:'cry cries cried crying sob sobs sobbed sobbing',gasp:'gasp gasps gasped gasping',
 flinch:'flinch flinches flinched flinching recoil recoils recoiled',sigh:'sigh sighs sighed sighing',
 'high-five':'highfive',handshake:'handshake',salute:'salute salutes saluting saluted',
 think:'think thinks thinking ponder ponders pondered',stretch:'stretch stretches stretching stretched',
 bow:'bow bows bowed bowing',cheer:'cheer cheers cheered cheering celebrate celebrates celebrated',
 shrug:'shrug shrugs shrugged shrugging',dance:'dance dances danced dancing',duck:'duck ducks ducked ducking crouch crouches crouched crouching',
 carry:'carryball',drop:'drop drops dropping dropped release released',sit:'sit sat sitting sits',stand:'standup',
 walk:'walk walks walked walking step steps stepped stepping went stroll strolled strolls strolling',
 run:'run runs running ran sprint sprints sprinted sprinting chase chases chased chasing fled escaped',
 approach:'approach approaches approached approaching', wave:'wave waves waved waving greet greets greeted',
 point:'point points pointed pointing', nod:'nod nods nodded nodding',shake:'shake shakes shook shaking',
 jump:'jump jumps jumped jumping leap leaps leaped leapt hop hops hopped', clap:'clap claps clapped clapping applaud applauded',
 talk:'ask asks asked asking say says said saying shout shouts shouted yell yelled whisper whispered call called reply replied replies speak speaks spoke talking talk talks tell tells told',
 look:'look looks looked looking stare stared stares watch watches watched saw see sees notice noticed',
 turn:'turn turns turned turning',hold:'hold holds held holding grab grabs grabbed carry carries carried carrying',
 eat:'eat eats ate eating bite bites bit biting',kick:'kick kicks kicked kicking',pass:'pass passes passed passing',
 dribble:'dribble dribbles dribbled dribbling',shoot:'shoot shoots shot shooting',bounce:'bounce bounces bounced bouncing',
 catch:'catch catches caught catching',idle:'stop stops stopped wait waits waited rest rests stood stands standing'
};
const verbs=new Map(Object.entries(words).flatMap(([key,list])=>list.split(' ').map(w=>[w,key])));
const aliases={blue:'lead',red:'other',green:'extra0',yellow:'extra1',purple:'extra2',i:'lead',me:'lead',myself:'lead',he:'other',she:'other',him:'other',her:'other',friend:'other',noob:'other'};
const tokens=/\b[a-z]+(?:'[a-z]+)?\b|[,;.!?]/g;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
const mix=(a,b,t)=>a+(b-a)*t;
const arc=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const moving=new Set(['approach','walk','run','dribble']);
export const anchors={...extraLocations,road:[0,7],house:[-30,40],park:[39,-32],shop:[4,-52],cafe:[-30,-56],sports:[35,65],interior:[-64,68],classroom:[-65,-60]};
const defaultTarget=id=>id==='lead'?'other':'lead';

export function parse(text,duration=4){
 const input=text.toLowerCase()
  .replace(/\b(train|plane|airplane|aeroplane|car|jet|taxi) (?:passes|passed|passing)\b/g,'$1 moves')
  .replace(/\b(?:pulls?|pulled|pulling|flips?|flipped) (?:the |a )?lever\b/g,'pulllever')
  .replace(/\b(?:burst|bursts|broke) (?:out laughing|into laughter)\b/g,'laughed')
  .replace(/\b(?:burst|bursts|broke) into tears\b/g,'cried')
  .replace(/\b(?:takes?|took) a deep breath\b/g,'sighed')
  .replace(/\b(?:after|once) (blue|red|yellow|green|purple) ([a-z]+),\s*/g,'$1 $2 then ')
  .replace(/\b(?:at the same time|at that moment)\b/g,'while')
  .replace(/\b(?:gives?|gave)\s+(blue|red|green|yellow|purple)\s+a\s+high[- ]five\b/g,'highfive $1')
  .replace(/\b(?:high[- ]?fives?|high[- ]?fived|high[- ]?fiving)\b/g,'highfive')
  .replace(/\b(?:shake|shakes|shook|shaking) hands?(?: with)?\b/g,'handshake')
  .replace(/\b(stood|stand|stands|standing) up\b/g,'standup')
  .replace(/\b(?:sit|sat|sits) down\b/g,'sit')
  .replace(/\b(?:hold|holds|held|holding|carry|carries|carried|carrying|grab|grabs|grabbed|picked up) (?:a |the |his |her )?(?:basketball|football|ball)\b/g,'carryball').replace(/[’]/g,"'").replace(/["“]([^"”]+)["”]/g,' dialogue ')
  .replace(/\b(?:came|moved) closer\b/g,'approached').replace(/standing behind/g,'behindpose')
  .replace(/\b(?:pick|picks|picked) up\b/g,'grabbed').replace(/\b(?:looked back|turned back)\b/g,'turned around');
 const list=input.match(tokens)||[], beats=[];
 let shared=null,subject='lead',pending=null,current=null,join='',negative=false,modifier='',together=false;
 for(let i=0;i<list.length;i++){
  const w=list[i],next=list[i+1];
  if(['while','as','meanwhile','simultaneously','and','then','before','afterwards','but',';',',','.','!','?'].includes(w)){
   if(w==='and'&&pending)shared=pending;
   if(w!=='and'||join!=='then')join=w;
   if(w!=='and')negative=false;
   pending=null;continue;
  }
  if(['never','not',"didn't","won't","don't","doesn't","can't"].includes(w)){negative=true;continue}
  if(['slowly','quickly','fast','gently'].includes(w)){modifier=w;continue}
  if(['both','they','we'].includes(w)){together=true;continue}
  if(w==='together')continue;
  if(Object.hasOwn(aliases,w)){
   if(w==='friend'&&aliases[list[i-1]])continue;
   if(current&&!join&&!pending&&aliases[w]!==subject){current.target=aliases[w];continue}
   pending=aliases[w];continue;
  }
  if(w==='left'||w==='right'||w==='away'||w==='around'){
   if(current&&!join)current.direction=w;continue;
  }
  let action=w==='behindpose'?'appear-behind':w==='dialogue'?'talk':verbs.get(w);
  if(!action)continue;
  if(action==='carry'&&current&&moving.has(current.action)&&!join&&!pending){current.ball=true;continue;}
  if(negative){subject=pending||subject;pending=null;continue;}
  if(w==='dialogue'&&current?.action==='talk')continue;
  if(action==='pass'&&['time','away','by'].includes(next))continue;
  if(action==='shoot'&&next==='video')continue;
  if(action==='walk'&&(next==='up'||(['towards','toward','to'].includes(next)&&list.slice(i+2,i+5).some(k=>Object.hasOwn(aliases,k)))))action='approach';
  if(action==='run'&&['toward','towards','to'].includes(next))modifier='toward';
  const actor=pending||subject;
  const parallel=['while','as','meanwhile','simultaneously'].includes(join)||join==='and'&&actor!==subject;
  if(!beats.length||!parallel||beats.at(-1).some(e=>e.actor===actor))beats.push([]);
  current={actor,action,modifier};beats.at(-1).push(current);
   if(paired.has(action)&&shared){current.target=shared;}
   else if(together||shared){
    const second=shared||defaultTarget(actor);
    if(second!==actor)beats.at(-1).push({...current,actor:second});
  }
  shared=null;
  subject=actor;pending=null;modifier='';join='';together=false;
 }
 if(!beats.length)beats.push([{actor:pending||subject,action:'idle'}]);
 const weights=beats.map(group=>Math.max(...group.map(e=>moving.has(e.action)?1.65:e.action==='talk'?1.4:1)));
 const total=weights.reduce((a,b)=>a+b,0);
 let cursor=0;
 return beats.flatMap((group,i)=>{
   const start=cursor;cursor=i===beats.length-1?duration:cursor+duration*weights[i]/total;
   return group.map(e=>({...e,start,end:cursor}));
 });
}

export function resolveActions(item,parsed){
 const forced=item.action&&item.action!=='auto';
 const primary=item.actorOverride||(item.speaker==='friend'?'other':ids.includes(item.speaker)?item.speaker:null);
 const events=forced?[{action:item.action,actor:primary||(item.action==='other-turn'?'other':item.action==='lead-turn'?'lead':parsed[0].actor),target:parsed[0].target,start:0,end:item.duration}]:parsed;
 const out=events.map(e=>{
   const actor=item.actorOverride&&e.actor===events[0].actor?item.actorOverride:
     item.actorOverride&&e.actor===item.actorOverride?events[0].actor:
     (e.action==='talk'&&item.speaker!=='narrator'&&primary)||e.actor;
   const target=item.targetOverride||e.target;
   return {...e,actor,action:e.action.endsWith('-turn')?'turn':e.action,target:target===actor?undefined:target};
 });
 if(item.partnerAction&&item.partnerAction!=='auto'){
   const actor=item.partnerActor||defaultTarget(out[0].actor);
   if(actor!==out[0].actor){
     const other=out.filter(e=>e.actor!==actor);
     return [...other,{actor,action:item.partnerAction,start:0,end:item.duration}];
   }
 }
 return out;
}

function formation(location,order){
 const [x,z]=anchors[location]||anchors.road;
 const slots=[[-1.75,0],[1.75,.12],[-4.6,-1.3],[4.6,-1.3],[0,-3.3]];
 return ids.map(id=>{
   const [dx,dz]=slots[order.indexOf(id)];
   return {x:x+dx,z:z+dz,yaw:-dx*.16};
 });
}
export function compile(plans,events){
 let previous,location,owner=null;
 return plans.map((plan,i)=>{
   const clips=events[i], tracks=ids.map(()=>[]);
   const same=previous&&location===plan.location;
   if(!same)owner=null;
   const participants=new Set();
   for(const clip of clips){
     participants.add(clip.actor);
     if(clip.target)participants.add(clip.target);
     else if(['approach','pass','look','point','appear-behind','high-five','handshake'].includes(clip.action))participants.add(defaultTarget(clip.actor));
   }
   const base=same?previous:formation(plan.location,[...new Set([...participants,...ids])]);
   const anchor=anchors[plan.location]||anchors.road;
   const start=base.map((pos,n)=>{
     const mark=plan.marks?.[ids[n]];
     return mark?{...pos,x:anchor[0]+mark.x,z:anchor[1]+mark.z}:pos;
   });
   const end=start.slice();
   const [cx,cz]=anchors[plan.location]||anchors.road;
   const visible=ids.map((id,n)=>participants.has(id)||(plan.extras>0&&n<2+plan.extras)||
     (!plan.named&&n<2));
   const initialOwner=owner;
   const duration=clips.reduce((t,e)=>Math.max(t,e.end),0);
   for(const e of clips){
     const n=ids.indexOf(e.actor),target=ids.indexOf(e.target||defaultTarget(e.actor));
     const from=end[n],to={...from},peer=end[target];
     const dx=peer.x-from.x,dz=peer.z-from.z,d=Math.hypot(dx,dz);
     const span=e.end-e.start;
     const run=e.action==='run',toward=e.action==='approach'||(e.modifier==='toward'&&e.target)||(e.target&&moving.has(e.action)&&e.direction!=='away');
     let linked=false;
     if(paired.has(e.action)){
       linked=!clips.some(c=>c.actor===ids[target]&&c.start<e.end&&c.end>e.start)&&
         !tracks[target].some(c=>c.start<e.end&&c.end>e.start);
       const angle=Math.atan2(dx,dz);
       to.yaw=angle*.42;
       if(linked){
         const facing={...peer,yaw:Math.atan2(-dx,-dz)*.42};
         tracks[target].push({actor:ids[target],action:'respond',n:target,target:n,start:e.start,end:e.end,from:peer,to:facing,distance:0});
         end[target]=facing;
       }
     }else if(moving.has(e.action)){
       const speed=(run?4.3:1.85)*(['gently','slowly'].includes(e.modifier)?.58:['quickly','fast'].includes(e.modifier)?1.35:1);
       let travel=Math.min(span*speed,run?8:4.6);
       let yaw=e.direction==='left'?-1.35:e.direction==='right'?1.35:e.direction==='away'?Math.atan2(-dx,-dz):n%2?0.62:-0.62;
       if(toward){yaw=Math.atan2(dx,dz);travel=Math.min(travel,Math.max(0,d-2.55));}
       const indoor=['interior','classroom'].includes(plan.location);
       const bound=indoor?5:8;
       if(!toward&&!e.direction&&Math.abs(from.z-cz)>=(indoor?1.8:6.8))yaw=Math.PI-yaw;
       to.x=cx+clamp(from.x-cx+Math.sin(yaw)*travel,-bound,bound);
       to.z=cz+clamp(from.z-cz+Math.cos(yaw)*travel,-4,indoor?2:7);
       // Stop before entering another performer's personal space.
       for(let j=0;j<end.length;j++){
         if(n===j||!visible[j])continue;
         const vx=to.x-from.x,vz=to.z-from.z,ox=end[j].x-from.x,oz=end[j].z-from.z;
         const len=Math.hypot(vx,vz);if(len<.01)continue;
         const along=(ox*vx+oz*vz)/len,side=Math.abs(ox*vz-oz*vx)/len;
         if(side<2.16&&along>0){
           const limit=clamp((along-Math.sqrt(2.16**2-side**2))/len);
           to.x=from.x+vx*limit;to.z=from.z+vz*limit;
         }
       }
       limitPath(from,to,anchor,plan.props,e.start,e.end,duration);
       if(Math.hypot(to.x-from.x,to.z-from.z)>.01)to.yaw=Math.atan2(to.x-from.x,to.z-from.z);
     }else if(e.action==='turn'&&!e.target)to.yaw+=e.direction==='left'?-Math.PI/2:e.direction==='right'?Math.PI/2:Math.PI;
     else if(e.action==='appear-behind'){to.x=peer.x;to.z=peer.z-2.5;to.yaw=0;}
     else if(['pass','look','point','turn'].includes(e.action)||e.target)to.yaw=Math.atan2(dx,dz);
     else if(e.action==='shoot'||e.action==='kick')to.yaw=Math.atan2(35-from.x,79-from.z);
     else if(['wave','eat','talk','clap','nod','shake'].includes(e.action))to.yaw=clamp(from.yaw,-.65,.65);
     if(e.action==='pass'&&!clips.some(c=>c.actor===ids[target]&&c.start<e.end&&c.end>e.start)){
       const facing={...peer,yaw:Math.atan2(-dx,-dz)};
       tracks[target].push({actor:ids[target],action:'receive',n:target,target:n,start:e.start,end:e.end,from:peer,to:facing,distance:0});
       end[target]=facing;
     }
     if(e.action==='sit')to.seated=true;
     else if(e.action==='stand'||moving.has(e.action)||e.action==='jump')to.seated=false;
     const clip={...e,n,target,linked,basket:plan.ballType==='basketball',from,to,distance:Math.hypot(to.x-from.x,to.z-from.z)};
     tracks[n].push(clip);end[n]=to;
     if(sports.has(e.action))owner=e.action==='pass'?target:['kick','shoot'].includes(e.action)?null:n;
   }
   // Carry stride phase through adjacent locomotion clips, even at a speed change.
   for(const track of tracks){
     let phase=0;
     for(let j=0;j<track.length;j++){
       const e=track[j],next=track[j+1];
       e.phase=phase;
       if(e.distance>0&&moving.has(e.action)){
         phase+=e.distance/(e.action==='run'?2.95:1.92);
         if(next?.distance>0&&moving.has(next.action)&&next.start===e.end&&
           (e.to.x-e.from.x)*(next.to.x-next.from.x)+(e.to.z-e.from.z)*(next.to.z-next.from.z)>0){
           next.fromRun=Number(e.action==='run');
           e.flowOut=true;next.flowIn=true;
         }
       }
     }
   }
   previous=end;location=plan.location;
   return {tracks,start,visible,initialOwner,location};
 });
}

export function sampleTrack(track,start,time){
 let pose=start;
 for(const e of track){
   if(time<e.start)break;
   if(time>=e.end){pose=e.to;continue}
   const span=e.end-e.start,u=clamp((time-e.start)/span);
   const ramp=Math.min(.22,.32/span);
   const enter=e.flowIn?0:ramp,exit=e.flowOut?0:ramp,norm=1-(enter+exit)/2;
   const p=u<enter?u*u/(2*enter):u>1-exit?norm-(1-u)**2/(2*exit):u-enter/2;
   const f=p/norm,w=ease(u/ramp)*ease((1-u)/ramp);
   return {seated:e.from.seated&&!moving.has(e.action)&&e.action!=='jump',gaitWeight:(e.flowIn?1:ease(u/ramp))*(e.flowOut?1:ease((1-u)/ramp)),
     x:mix(e.from.x,e.to.x,f),z:mix(e.from.z,e.to.z,f),yaw:arc(e.from.yaw,e.to.yaw,ease(u/Math.min(.45,.42/span))),e,u,w,distance:f*e.distance};
 }
 return {...pose,u:0,w:0,distance:0};
}

// Foot travel is driven by distance, so playback speed and frame rate do not change the stride.
export function poseRig(rig,state,time,index,ground,receiving=0){
 const {x,z,yaw,e,u,w,distance}=state,action=e?.action;
 const run=action==='run',stride=run?2.95:1.92;
 const speedMix=e?.flowIn?mix(e.fromRun,Number(run),ease(u*Math.max(2,(e.end-e.start)/.22))):Number(run);
 const gait=e?.distance>.01&&moving.has(action)?(state.gaitWeight??w):0;
 const phase=(e?.phase||0)+distance/stride+index*.5;
 const wave=Math.cos((phase-(mix(.29,.185,speedMix)))*Math.PI*2),breath=Math.sin(time*2.35+index*1.6);
 const emotion=acting(action,u);
 const air=clamp((u-.16)/.68);
 const jump=action==='jump'?4*air*(1-air):0;
 const seated=action==='sit'?ease(u*2):action==='stand'?1-ease(u*2):state.seated?1:0;
 const groove=action==='dance'?w*Math.sin(2*Math.PI*(time*1.15+index*.21)):0;
 const bow=action==='bow'?Math.sin(u*Math.PI)**2:0;
 const shrug=action==='shrug'?w*Math.sin(u*Math.PI):0;
 const cheer=action==='cheer'?w:0;
 const crouch=.5*(action==='duck'?w:0)+.09*groove*groove+seated*.44+(action==='jump'?Math.sin(Math.PI*u)**2*(1-jump)*.38:0);
 const scale=rig.group.scale.x;
 const bob=gait*((mix(.055,.13,speedMix))*wave*wave-.07);
 rig.group.position.set(x,ground+scale*(bob+jump*.94-crouch+(emotion.bounce||0)),z);
 rig.group.rotation.y=yaw;
 rig.spine.rotation.set(gait*(mix(.065,.22,speedMix))+crouch*.8+breath*.008,-wave*gait*.11,wave*gait*.045);
 rig.headGroup.rotation.set(breath*.018+(action==='nod'?w*.28*Math.sin(4*Math.PI*u):0),
   Math.sin(time*.78+index)*.055+(action==='shake'?w*.42*Math.sin(5*Math.PI*u):0),.018*breath);
 // The eyes and head lead a turn. The chest follows and settles as the feet plant.
 const shift=Math.sin(phase*Math.PI*2)*gait;
 rig.spine.rotation.z+=shift*(mix(.056,.04,speedMix));
 rig.headGroup.rotation.z-=shift*.035;
 rig.headGroup.rotation.y+=.085*shift;
 if(action==='think'){rig.headGroup.rotation.z+=w*.19;rig.headGroup.rotation.x+=w*.11;}
 if(action==='stretch')rig.spine.rotation.z+=w*.19*Math.sin(u*2*Math.PI);
 if(paired.has(action)||action==='respond')rig.spine.rotation.x+=.095*w;
 rig.spine.rotation.x+=bow*.88+(emotion.lean||0);
 rig.spine.rotation.z+=groove*.24+shrug*.055;
 rig.spine.rotation.y+=groove*.22;
 rig.headGroup.rotation.x+=bow*.22-cheer*.14;
 rig.headGroup.rotation.z-=shrug*.19+groove*.10;
 const delta=e?e.to.yaw-e.from.yaw:0;
 const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
 const lead=Math.sin(Math.PI*clamp(u/Math.min(.45,.42/((e?.end-e?.start)||1))));
 const stress=action==='talk'?w*Math.sin((u*3.5+index*.18)*Math.PI):0;
 rig.headGroup.rotation.y+=.14*turn*lead;
 rig.spine.rotation.y+=.065*turn*lead+stress*.07;
 rig.spine.rotation.z-=.038*turn*lead*gait;
 rig.headGroup.rotation.x+=.075*stress-.032*gait*wave;
 rig.headGroup.rotation.z-=.052*stress;
 const pulse=Math.sin(2*Math.PI*u);
 const gesture=['talk','wave','point'].includes(action)?w*pulse:0;
 secondary(rig,time,index,phase,gait,speedMix,jump,gesture);
 rig.spine.rotation.y+=.082*gesture;
 rig.headGroup.rotation.x-=.045*gesture+.022*gait*Math.sin(phase*4*Math.PI-.45);
 rig.spine.rotation.x+=.035*gait*Math.sin(phase*4*Math.PI);

 for(const side of [-1,1]){
   const leg=side<0?rig.leftLeg:rig.rightLeg,arm=side<0?rig.leftArm:rig.rightArm;
   const cycle=(phase+(side<0?.5:0))%1,stance=mix(.58,.37,speedMix);
   const lift=clamp((cycle-stance)/(1-stance));
   const range=mix(1.92,2.95,speedMix)*stance/(2*scale);
   const footZ=gait*range*(cycle<stance?1-2*cycle/stance:2*ease(lift)-1);
   const footY=clamp(.94+bob-crouch-gait*(mix(.2,.43,speedMix))*Math.sin(Math.PI*lift)**2-jump*.22,.38,.95);
   // Two bone inverse kinematics, with a level ankle through the support phase.
   const a=.513,b=.437,d=clamp(Math.hypot(footZ,footY),.08,a+b);
   let thigh=-Math.atan2(footZ,footY)-Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
   let knee=Math.PI-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));
   if(side===1&&(action==='kick'||action==='pass'&&!e.basket)){
     const kick=w*(.56*Math.sin(Math.PI*clamp(u/.23))-1.16*Math.sin(Math.PI*clamp((u-.22)/.32)));
     thigh+=kick;knee+=Math.max(0,kick);
   }
   leg.rotation.x=thigh;leg.elbow.rotation.x=knee;
   leg.wrist.rotation.x=-thigh-knee+gait*Math.sin(Math.PI*lift)*(.28+.17*speedMix+.24*Math.cos(Math.PI*lift));
   let shoulder=side*Math.cos((phase-.02)*Math.PI*2)*gait*(mix(.48,.88,speedMix))-jump*2.45;
   let spread=side*(.045+jump*.33),elbow=-.09-gait*(mix(.22,1.04,speedMix));
   spread+=side*(cheer*(2.44+.22*Math.sin(6*Math.PI*u))+shrug*.62+Math.abs(groove)*.57);
   elbow-=shrug*1.42+cheer*.26+Math.abs(groove)*.76;
   shoulder+=groove*side*.86-shrug*.28;
   if(emotion.reach){
     shoulder-=emotion.reach*(action==='laugh'?.48:.78);
     elbow-=emotion.reach*(action==='laugh'?1.48:1.84);
     spread-=side*.34*emotion.reach;
   }
   if(action==='cry'&&side===1){shoulder-=.78*w;elbow-=2.03*w;spread-=w*(.36+.13*Math.sin(6*Math.PI*u));}
   if(action==='salute'&&side===1){spread+=1.55*w;shoulder-=w*.86;elbow-=w*1.9;}
   if(action==='think'&&side===1){shoulder-=.81*w;elbow-=1.94*w;spread-=.38*w;}
   if(action==='stretch'){spread+=side*w*2.79;elbow-=w*.19;}
   if(action==='wave'&&side===1){shoulder-=.38*w;spread+=w*(2.48+.33*Math.sin(6*Math.PI*u));elbow-=w*(.49+.18*Math.sin(6*Math.PI*u-.58));}
   if(action==='point'&&side===1){shoulder-=w*1.54;spread-=w*.22;}
   if(action==='talk'){shoulder-=w*(.48+side*.32*pulse);elbow-=w*(.8+.24*Math.cos(4*Math.PI*u));spread+=side*w*(.19+.12*Math.sin(4*Math.PI*u+side));}
   if(action==='clap'){shoulder-=w*1.1;spread-=side*w*(.40+.24*Math.cos(6*Math.PI*u));elbow-=w*.72;}
   if(action==='pass'&&e.basket){
     const push=Math.sin(Math.PI*clamp((u-.16)/.39));
     shoulder-=w*(.56+.93*push);elbow-=w*1.39*(1-push);spread-=side*w*.42;
   }
   if(action==='shoot'){shoulder-=w*(1.1+1.64*ease((u-.15)/.26));elbow-=w*(1-ease((u-.17)/.25));spread-=side*w*.37;}
   if((action==='bounce'||action==='dribble'&&e.basket)&&side===1)shoulder-=w*(.76+.31*Math.cos(6*Math.PI*u));
   if(action==='carry'||action==='drop'||e?.ball){shoulder=-.86;elbow=-.94;spread=-side*.32;}
   if((action==='eat'||action==='hold')&&side===1){
     const bite=action==='eat'?Math.sin(2*Math.PI*u)**2:0;
     shoulder-=w*(.7+.59*bite);elbow-=w*(1.1+.86*bite);spread-=w*(.28+.52*bite);
   }
   const reach=Math.max(receiving,action==='catch'?w:0);
   shoulder-=1.12*reach;elbow-=.38*reach;spread-=side*.38*reach;
   const follow=Math.sin(phase*2*Math.PI-.65)*side*gait;
   elbow+=follow*(mix(.11,.19,speedMix));
   arm.wrist.rotation.z=side*(action==='wave'&&side===1?w*.36*Math.sin(6*Math.PI*u-.6):stress*.18);
   arm.wrist.rotation.x=follow*.15+(action==='talk'?w*.21*Math.sin(4*Math.PI*u-.7+side):0);
   if(action==='point'&&side===1)elbow-=.43*w*(1-ease(u/.46));
   arm.elbow.rotation.set(0,0,0);arm.wrist.rotation.y=0;
   arm.rotation.set(shoulder,0,spread,'XZY');arm.elbow.rotation.x=elbow;
 }
}

export function sampleCast(sequence,t){
 return sequence.tracks.map((track,n)=>sampleTrack(track,sequence.start[n],t));
}
export function ballPath(states,event,ground,basket){
 const s=states[event.n],receiver=states[event.target],u=s.u;
 const front=(p,l)=>({x:p.x+Math.sin(p.yaw)*l,z:p.z+Math.cos(p.yaw)*l});
 const from=front(s,1.12),dest=front(receiver,1.12);
 if(!basket&&['kick','pass'].includes(event.action)){
   from.x+=Math.cos(s.yaw)*.32;from.z-=Math.sin(s.yaw)*.32;
 }
 const floor=ground+.43;
 const pass=event.action==='pass',shot=event.action==='shoot';
 if(pass||shot||event.action==='kick'){
   const p=clamp((u-.34)/.58);
   const target=pass?dest:{x:35,z:shot?79:81.4};
   const startY=shot?ground+3.7:basket&&pass?ground+2.15:floor;
   const endY=shot?4:basket&&pass?ground+2.15:floor;
   return {x:mix(from.x,target.x,p),z:mix(from.z,target.z,p),
     y:mix(startY,endY,p)+(shot?10:pass?(basket?2:.45):4.4)*p*(1-p),
     receive:pass&&basket?ease((p-.55)/.45)*ease((1-u)/.08):0};
 }
 if(event.action==='bounce'||event.action==='dribble'&&basket){
   const phase=(u*3+.5)%1;
   return {x:from.x+Math.cos(s.yaw)*.9,z:from.z-Math.sin(s.yaw)*.9,y:floor+1.42*(1-(2*phase-1)**2)};
 }
 if(event.action==='catch')return {...from,y:ground+2.12};
 const side=.3*Math.sin(s.distance*4);
 return {x:from.x+Math.cos(s.yaw)*side,z:from.z-Math.sin(s.yaw)*side,y:floor+.07*Math.abs(Math.sin(s.distance*5))};
}
