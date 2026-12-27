import {bed,playBed} from './ambience.js';
import {ids,sports} from './motion.js';

export const voices=['af_bella','af_heart'];
export const presets=['Classic','Varsity','Explorer','Street','Racer','Formal','Captain','Trail jacket','Pixel','Flight jacket','Sailor','Field coat','Techwear','Academy','Festival'];
export const defaults={music:'Off',effects:false,volume:45,
 cast:ids.map((_,i)=>({outfit:'Classic',hair:'#382a20',skin:['#c98f68','#e0ad83','#d4a17b','#ad6f52','#edbe91'][i],voice:voices[i%2]}))};

export function speakerIndex(scene){
 const named=(scene.direction||scene.beats)&&/^(blue|red|green|yellow|purple)\s*:/i.exec(scene.text)?.[1].toLowerCase();
 return scene.speaker==='friend'?1:ids.includes(scene.speaker)?ids.indexOf(scene.speaker):
   named?['blue','red','green','yellow','purple'].indexOf(named):-1;
}

export function voiceLine(scene,tracks,expression,studio,plan){
 const explicit=plan?.speaker??speakerIndex(scene);
 const role=explicit>=0?explicit:tracks.findIndex(track=>track.some(c=>c.action==='talk'));
 const style=studio.delivery||'Natural';
 const voice=scene.neural||studio.cast[role]?.voice||studio.narrator||(style==='Classic'?voices[0]:voices[1]);
 const tone=scene.tone||expression;
 const speed=({happy:1.08,angry:1.14,sad:.84,scared:1.12,surprised:1.07,calm:.9})[tone]||1;
 return {...scene,synthesis:{voice,speed,...(plan?.spoken!=null?{spoken:plan.spoken}:{})},delivery:{style,tone,tempo:studio.tempo||1}};
}

// Compile prop state once. Each shot can be sampled independently, including after seeking.
export function direct(plans,sequences,scenes){
 let held=null,rest=null,location,food=new Set();
 sequences.forEach((seq,i)=>{
   const plan=plans[i];
   if(location!==plan.location)rest=null;
   location=plan.location;
   seq.cues=[];
   const snapshot=at=>seq.cues.push({at,held,rest,food:[...food]});
   snapshot(0);
   const events=seq.tracks.flat().sort((a,b)=>a.start-b.start);
   for(const e of events){
     const isBall=e.ball||sceneBall(scenes[i].direction||scenes[i].text,e.action);
     if(e.action==='hold'&&!isBall&&!plan.props?.some(p=>p.owner===e.n)){food.add(e.n);snapshot(e.start);}
     if(e.action==='eat'){food.delete(e.n);snapshot(e.start);}
     if(isBall||e.action==='catch'){
       held=e.n;food.delete(held);rest=null;snapshot(e.start);
     }
     if(e.action==='drop'){
       const a=e.from;
       held=null;rest={x:a.x+Math.sin(a.yaw)*1.18,z:a.z+Math.cos(a.yaw)*1.18,time:seq.offset+e.start};
       snapshot(e.start);
     }
     if(sports.has(e.action)&&e.action!=='catch'){
       held=null;rest=null;snapshot(e.start);
       if(e.action==='pass'&&plan.ballType==='basketball'){held=e.target;snapshot(e.end);}
     }
   }
   seq.cues.sort((a,b)=>a.at-b.at);
   for(const cue of seq.cues){
     if(cue.held!=null)seq.visible[cue.held]=true;
     for(const n of cue.food)seq.visible[n]=true;
   }
 });
}
function sceneBall(text,action){
 return action==='carry'||action==='hold'&&/\b(football|soccer|ball|basketball)\b/i.test(text);
}
export function heightAfterDrop(time,basket){
 let t=Math.max(0,time),height=1.58;
 const restitution=basket?.76:.48;
 const fall=Math.sqrt(2*height/9.81);
 if(t<fall)return height-4.905*t*t;
 t-=fall;
 for(let speed=9.81*fall*restitution;speed>.24;speed*=restitution){
   const flight=2*speed/9.81;
   if(t<flight)return t*(speed-4.905*t);
   t-=flight;
 }
 return 0;
}

// Shared score for the Web Audio preview and offline export.
export function score(studio,sequences,scenes,levels){

 const notes=[];
 const add=(at,hz,length,gain,end=hz,type='sine')=>notes.push({at,hz,length,gain:gain*studio.volume/100,end,type});
 const duration=scenes.reduce((sum,s)=>sum+Number(s.duration),0);
 let offset=0;
 for(const s of scenes){
   const ambience=bed(s,offset,studio.volume);
   if(ambience)notes.push(ambience);
   for(const key of s.keys?.Sound||[]){
     const [hz,end,length,type]=({Chime:[880,1320,.48,'sine'],Impact:[210,42,.24,'triangle'],Sweep:[180,940,.68,'sine'],Pulse:[340,270,.31,'triangle']})[key.v];
     if(s.fxVolume!==0)notes.push({at:offset+Math.min(.999,key.at)*s.duration,hz,end,length,type,gain:.002*(s.fxVolume??50)});
   }
   offset+=s.duration;
 }
 if(!studio.volume)return notes;
 const theme={Glow:[261.63,329.63,392,493.88,440,392,329.63,293.66],Suspense:[110,164.81,116.54,164.81],Chase:[146.83,220,293.66,349.23,329.63,220]}[studio.music];
 if(theme){
   const beat=studio.music==='Chase'?.28:studio.music==='Glow'?.52:.8;
   for(let i=0;i*beat<duration;i++){
     const hz=theme[i%theme.length];
     // Look ahead one syllable and hold across very short gaps in speech.
     let mix=1;
     if(studio.finish?.duck && levels){
       const frame=Math.round(i*beat*50);
       for(let k=Math.max(0,frame-9);k<Math.min(levels.length,frame+Math.ceil(beat*50)+5);k++){
         if(levels[k]>.014){mix=.32;break}
       }
     }
     add(i*beat,hz,beat*1.65,.085*mix);
     if(i%4===0)add(i*beat,hz/2,beat*3.8,.067*mix);
   }
 }
 if(studio.effects)for(const seq of sequences)for(const e of seq.tracks.flat()){
   const start=seq.offset+e.start,len=e.end-e.start;
   if(['run','walk','approach','dribble'].includes(e.action)){
     for(let t=.1;t<len;t+=e.action==='run'?.24:.46)add(start+t,135,.09,.13,44,'triangle');
   }
   if(['kick','pass','shoot'].includes(e.action))add(start+len*.34,225,.16,.28,54);
   if(e.action==='jump')add(start+len*.8,149,.15,.22,45);
   if(e.action==='clap')for(let j=0;j<3;j++)add(start+len*(j+.25)/3,1150,.065,.12,240,'triangle');
   if(e.action==='drop')add(start+.568,184,.16,.26,54);
   if(e.action==='bounce')for(let j=0;j<3;j++)add(start+len*(j+.5)/3,170,.15,.21,60);
 }
 return notes.filter(n=>n.at<duration);
}
export function schedule(ctx,notes,start=0){
 for(const note of notes){
   if(note.kind){playBed(ctx,note,start);continue;}
   const {at,hz,length,gain,end,type}=note;
   const t=start+at,o=ctx.createOscillator(),g=ctx.createGain();
   o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.008);g.gain.exponentialRampToValueAtTime(.00001,t+length);
   o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+length);
 }
}

// Store boundaries as fractions so narration can retime the entire scene.
export function retime(events,cuts,duration){
 const times=[...new Set(events.flatMap(e=>[e.start,e.end]))].sort((a,b)=>a-b);
 if(!cuts||cuts.length!==times.length-2||cuts.some((n,i)=>!Number.isFinite(n)||n<=0||n>=1||i&&n<=cuts[i-1]))return events;
 const mapped=new Map(times.map((at,i)=>[at,i===0?0:i===times.length-1?duration:cuts[i-1]*duration]));
 return events.map(e=>({...e,start:mapped.get(e.start),end:mapped.get(e.end)}));
}
