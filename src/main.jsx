
import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
await RAPIER.init();
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {createRoot} from 'react-dom/client';
import {WandSparkles, Film, Mic2, Captions, Download, Play, Pause, Plus, Trash2, ChevronDown, ChevronUp, Clapperboard, Settings2, Sparkles, Volume2, RotateCcw, Check, Upload, Menu} from 'lucide-react';
import './style.css';

const starter = `I was playing Brookhaven at 2 AM when I saw a little noob standing alone outside my house.
He had no username.
I walked up to him and asked, "Hey, are you lost?"
He slowly turned toward me. His face was completely blank.
Then a message appeared on my screen: "DO NOT LET HIM INSIDE."
I looked back at the noob.
He was already standing behind me.`;
const palette = ['#6d7cff','#f2a65a','#52c7b8','#e477a7','#8f79e8'];
function splitScript(s) {
  const chunks = s.replace(/\r/g,'').split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(Boolean);
  return chunks.map((text,i)=>({id:crypto.randomUUID(),text, duration:Math.max(3,Math.min(7,Math.ceil(text.split(/\s+/).length/3.1))), color:palette[i%palette.length], title:`Scene ${i+1}`, action:'auto', expression:'auto', speaker:'narrator'}));
}
function classifyActionSequence(text,duration=4){
 const t=text.toLowerCase();
 const found=[];
 const add=(re,action)=>{let m;const rx=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g');while((m=rx.exec(t))!==null){found.push({at:m.index,action,actor:/\b(?:he|she|they|the noob|the friend)\b/i.test(t.slice(Math.max(0,t.lastIndexOf('.',m.index)+1),m.index+ m[0].length).split(/\b(?:and|but|then)\b/).pop())?'other':'lead'});if(!m[0].length)rx.lastIndex++;}};
 add(/\b(?:already )?standing behind (?:me|him|her|them)\b/g,'appear-behind');
 add(/\b(?:i )?(?:looked back|turned around|turned back)\b/g,'lead-turn');
 add(/\b(?:he|the noob) (?:slowly )?turned (?:toward|to face) me\b/g,'other-turn');
 add(/\b(?:walked|walking) (?:up|toward)\b|\bapproached\b|\bcame closer\b|\bmoved closer\b/g,'approach');
 add(/\b(?:ran|running|run|chased|chasing|fled|escaped)\b/g,'run');
 add(/\b(?:walked|walking|walk|stepped|went)(?!\s+(?:up|toward))\b/g,'walk');
 add(/\b(?:asked|said|shouted|yelled|whispered|called|replied)\b/g,'talk');
 add(/\b(?:looked at|stared at|watched|saw|noticed)\b/g,'look');
 add(/\b(?:appeared|showed up)\b/g,'appear');
 for(const e of found){if(e.action==='other-turn'||e.action==='appear-behind')e.actor='other';if(e.action==='lead-turn')e.actor='lead';if(e.action==='appear'&&/\b(?:message|notification|warning)\b/.test(t))e.action='screen-message';}
 add(/\b(?:eat|eats|ate|eating|bites|bit|holding|holds|held)\b/g,'eat');
 add(/\b(?:kick|kicks|kicked|kicking)\b/g,'kick');
 add(/\b(?:pass|passes|passed|passing)\b/g,'pass');
 add(/\b(?:dribble|dribbles|dribbled|dribbling)\b/g,'dribble');
 add(/\b(?:shoot|shoots|shot|shooting)\b/g,'shoot');
 add(/\b(?:bounce|bounces|bounced|bouncing)\b/g,'bounce');
 for(const e of found){const prefix=t.slice(0,e.at);const matches=[...prefix.matchAll(/\b(blue|red|green|yellow|purple)(?: character| friend)?\b/g)];const last=matches.at(-1);if(last&&!/\b(?:i|he|she|they)\b/.test(prefix.slice(last.index+last[0].length)))e.actor=({blue:'lead',red:'other',green:'extra0',yellow:'extra1',purple:'extra2'})[last[1]];}
 found.sort((a,b)=>a.at-b.at);
 const unique=[];
 for(const item of found){if(!unique.length||unique[unique.length-1].action!==item.action||unique[unique.length-1].actor!==item.actor)unique.push(item);}
 if(!unique.length)return [{action:'idle',start:0,end:duration}];
 const weight={approach:1.8,walk:1.8,run:1.6,talk:1.25,'other-turn':1,'lead-turn':1,turn:1,look:.9,appear:1,'appear-behind':1.2};
 const totalWeight=unique.reduce((sum,item)=>sum+(weight[item.action]||1),0);
 let cursor=0;
 return unique.map(item=>{const span=duration*(weight[item.action]||1)/totalWeight;const event={action:item.action,actor:item.actor,start:cursor,end:cursor+span};cursor+=span;return event;});
}
function classifyExpression(text){const t=text.toLowerCase();if(['terrified','scared','afraid','fear','panic','horror','scream','do not let him','ran away','chased','behind me'].some(x=>t.includes(x)))return 'scared';if(['surprise','surprised','shock','shocked','astonished','stunned','wide-eyed','suddenly','gasp','blank face','completely blank','could not believe','couldn\'t believe','no username','appeared'].some(x=>t.includes(x)))return 'surprised';if(['angry','furious','mad','annoyed','rage'].some(x=>t.includes(x)))return 'angry';if(['happy','smiled','laugh','excited','joy'].some(x=>t.includes(x)))return 'happy';if(['sad','cry','upset','disappointed'].some(x=>t.includes(x)))return 'sad';return 'neutral';}
function planStory(scenes,analyses){
 let location='road',lighting=null,extras=0,ballType='football';
 return scenes.map((scene,i)=>{
 const t=scene.text.toLowerCase();
 const previous=location;
 if(/\b(?:green|yellow|purple) (?:character|friend)\b/.test(t))extras=3;
 if(/\bbasketball\b/.test(t))ballType='basketball';else if(/\b(?:football|soccer)\b/.test(t))ballType='football';
 if(/\b(?:five friends|four friends|three friends|group of friends|crowd|classmates|teammates)\b/.test(t))extras=3;
 else if(/\b(?:another friend|third character|third friend)\b/.test(t))extras=Math.max(extras,1);
 const food=/\b(?:food|pizza|burger|sandwich|lunch|dinner|breakfast|restaurant|cafe|eat|ate|eating)\b/.test(t);
 const sport=/\b(?:football|soccer|basketball|sports|kick|kicked|ball|match)\b/.test(t);
 if(/\b(?:bedroom|living room|kitchen|inside the house|inside my house)\b/.test(t))location='interior';
 else if(/\b(?:classroom|school)\b/.test(t))location='classroom';
 else if(sport)location='sports';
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
 return {location:scene.locationOverride||location,lighting,shot,extras,food,sport,ballType};
 });
}
// Cache unchanged scene objects; parse each edited scene only once.
const sceneAnalysisCache=new WeakMap();
function analyzeScenes(scenes){
 const analyses=scenes.map(item=>{
  let result=sceneAnalysisCache.get(item);
  if(!result){
   const text=item.text.toLowerCase();
   result={events:classifyActionSequence(item.text,item.duration),expression:classifyExpression(item.text),
    blank:['completely blank','blank face','no face','faceless','without a face'].some(phrase=>text.includes(phrase))};
   sceneAnalysisCache.set(item,result);
  }
  return result;
 });
 let blankFaceEstablished=false;
 return {
  plan:planStory(scenes,analyses),
  actions:scenes.map((item,i)=>item.action&&item.action!=='auto'?[{action:item.action,actor:item.actorOverride||'lead',start:0,end:item.duration}]:analyses[i].events.map(e=>({...e,actor:item.actorOverride||e.actor}))),
  expressions:scenes.map((item,i)=>item.expression&&item.expression!=='auto'?item.expression:analyses[i].expression),
  blankFaces:analyses.map(item=>{blankFaceEstablished=blankFaceEstablished||item.blank;return blankFaceEstablished;})
 };
}
function App(){
 const [savedProject]=useState(()=>{try{const raw=localStorage.getItem('frameforge-project-v1');return raw?JSON.parse(raw):null;}catch{return null;}});
 const [script,setScript]=useState(()=>savedProject?.script||starter), [scenes,setScenes]=useState(()=>Array.isArray(savedProject?.scenes)&&savedProject.scenes.length?savedProject.scenes:splitScript(starter));
 const [active,setActive]=useState(()=>Math.max(0,Math.min(savedProject?.active||0,(Array.isArray(savedProject?.scenes)&&savedProject.scenes.length?savedProject.scenes.length:1)-1))), [voice,setVoice]=useState(()=>savedProject?.voice??true), [captions,setCaptions]=useState(()=>savedProject?.captions??true);
 const [format,setFormat]=useState(()=>savedProject?.format||'9:16'), [playing,setPlaying]=useState(false), [status,setStatus]=useState('Ready to create');
 const [voiceName,setVoiceName]=useState(()=>savedProject?.voiceName||'Default voice'), [rate,setRate]=useState(()=>savedProject?.rate||1);
 const [leadColor,setLeadColor]=useState(()=>savedProject?.leadColor||'#2878d0'),[friendColor,setFriendColor]=useState(()=>savedProject?.friendColor||'#bd4e56');
 const [cameraStyle,setCameraStyle]=useState(()=>savedProject?.cameraStyle||'cinematic'),[environment,setEnvironment]=useState(()=>savedProject?.environment||'day');
 const [audioTrack,setAudioTrack]=useState(null),[audioUrl,setAudioUrl]=useState(''),[generatingVoice,setGeneratingVoice]=useState(false);
 const canvasRef=useRef(null), viewportRef=useRef(null), timerRef=useRef(null), recorderRef=useRef(null), chunksRef=useRef([]), activeRef=useRef(0), playingRef=useRef(false);
 const [previewEnabled,setPreviewEnabled]=useState(true),[graphicsError,setGraphicsError]=useState('');
 const current=scenes[active]||scenes[0];
 const timelineScenesRef=useRef(scenes);timelineScenesRef.current=scenes;
 const analysis=useMemo(()=>analyzeScenes(scenes),[scenes]);
 const storyPlanRef=useRef(analysis.plan);storyPlanRef.current=analysis.plan;
 const sceneActionsRef=useRef(analysis.actions);sceneActionsRef.current=analysis.actions;
 const sceneExpressionsRef=useRef(analysis.expressions);sceneExpressionsRef.current=analysis.expressions;
 const sceneBlankFaceRef=useRef(analysis.blankFaces);sceneBlankFaceRef.current=analysis.blankFaces;
 const sceneStartTimeRef=useRef(Date.now());
 const masterTimeRef=useRef(null);const exportTimerRef=useRef(null);
 const previewEpochRef=useRef(0);
 useEffect(()=>{if(!playingRef.current){activeRef.current=active;sceneStartTimeRef.current=Date.now();}},[active]);
 useEffect(()=>{playingRef.current=playing;},[playing]);
 // Debounce whole-project saves during typing; flush when leaving/backgrounding.
 useEffect(()=>{
  const save=()=>{try{localStorage.setItem('frameforge-project-v1',JSON.stringify({script,scenes,active,voice,captions,format,voiceName,rate,leadColor,friendColor,cameraStyle,environment}));}catch{}};
  const timer=setTimeout(save,300);
  const onVisibility=()=>{if(document.hidden)save();};
  window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',onVisibility);
  return ()=>{clearTimeout(timer);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',onVisibility);};
 },[script,scenes,active,voice,captions,format,voiceName,rate,leadColor,friendColor,cameraStyle,environment]);
 const total=scenes.reduce((a,s)=>a+s.duration,0);
 const ratio=format==='9:16'?[360,640]:format==='16:9'?[640,360]:[500,500];
 const canEditScenes=()=>{
  if(exportLock.current||generatingVoice){setStatus('Finish narration or export before editing scenes.');return false;}
  if(playingRef.current)stop();
  return true;
 };
 const clearAudio=()=>{
  if(audioUrl)URL.revokeObjectURL(audioUrl);
  setAudioUrl('');setAudioTrack(null);voiceEnvelopeRef.current=null;
 };
 const invalidateGeneratedNarration=()=>{
  if(audioUrl&&!(audioTrack instanceof File)){clearAudio();setStatus('Scene timing changed. Generate narration again before exporting.');}
 };
 const changeScenes=(update,{timingChanged=false,nextActive}={})=>{
  if(!canEditScenes())return;
  if(timingChanged)invalidateGeneratedNarration();
  setScenes(update);
  if(nextActive!==undefined){activeRef.current=nextActive;setActive(nextActive);}
  sceneStartTimeRef.current=Date.now();
 };
 const selectScene=i=>{if(canEditScenes()){activeRef.current=i;setActive(i);sceneStartTimeRef.current=Date.now();}};
 const resetProject=(nextScript,nextScenes,message)=>{
  if(!canEditScenes())return;
  stop();clearAudio();setScript(nextScript);setScenes(nextScenes);activeRef.current=0;setActive(0);setStatus(message);
 };
 const rebuild=()=>{
  if(!canEditScenes())return;
  const next=splitScript(script);
  resetProject(script,next,`${next.length} scenes created`);
 };
 const editScene=(id,patch)=>changeScenes(old=>old.map(s=>s.id===id?{...s,...patch}:s),{timingChanged:'text' in patch||'duration' in patch});
 const speak=(text)=>{if(!('speechSynthesis'in window)){setStatus('Speech synthesis is not supported in this browser');return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);const voices=window.speechSynthesis.getVoices();if(voiceName!=='Default voice'){const v=voices.find(x=>x.name===voiceName);if(v)u.voice=v;}u.rate=rate;window.speechSynthesis.speak(u);};
 const stop=()=>{previewEpochRef.current++;masterTimeRef.current=null;voiceAudioRef.current?.pause();voiceAudioRef.current=null;playingRef.current=false;setPlaying(false);clearTimeout(timerRef.current);window.speechSynthesis?.cancel();};
 const voiceModelRef=useRef(null),voiceAudioRef=useRef(null),voiceAnalyserRef=useRef(null),voiceContextRef=useRef(null),voiceEnvelopeRef=useRef(null);
 const generateAINarration=async()=>{
   if(generatingVoice||!scenes.length)return null;
   stop();setGeneratingVoice(true);setStatus('Loading local voice model…');
   try{
     const offline=false;
     const originalFetch=window.fetch;
     const routedFetch=(input,init)=>{
       const address=typeof input==='string'?input:input instanceof URL?input.href:input.url;
       const match=address?.match(/^https:\/\/huggingface\.co\/(?:onnx-community|konecth)\/Kokoro-82M-v1\.0-ONNX\/resolve\/main\/([^?]+)(?:\?.*)?$/);
       if(match)return originalFetch.call(window,window.location.origin+'/api/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/'+match[1],init).then(response=>{if(!response.ok)throw new Error('Model asset '+match[1]+' HTTP '+response.status);return response;});
       return originalFetch.call(window,input,init);
     };
     window.fetch=routedFetch;
     try{
     if(!voiceModelRef.current){
       const {env}=await import('@huggingface/transformers');
       env.remoteHost=window.location.origin+'/api/models/';
       env.remotePathTemplate='{model}/resolve/{revision}/';
       env.allowLocalModels=false;env.useBrowserCache=true;
       if(env.backends?.onnx?.wasm){env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;}
       const {KokoroTTS}=await import('kokoro-js');
       setStatus('Loading neural voice through model proxy…');
       voiceModelRef.current=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
     }
     const parts=[],timed=[];let total=0;
     for(const [i,scene] of scenes.entries()){
       setStatus('Generating neural narration '+(i+1)+' / '+scenes.length);
       const audio=await voiceModelRef.current.generate(scene.text,{voice:'af_bella'});
       let samples=audio.audio;
       if(!samples?.length)throw new Error('Empty neural narration for scene '+(i+1));
       if(audio.sampling_rate&&audio.sampling_rate!==24000){const raw=samples,ratio=audio.sampling_rate/24000;samples=new Float32Array(Math.round(raw.length/ratio));for(let j=0;j<samples.length;j++){const p=j*ratio,k=Math.floor(p),f=p-k;samples[j]=(raw[k]||0)*(1-f)+(raw[Math.min(k+1,raw.length-1)]||0)*f;}}
       const rate=24000;
       // Preserve sample counts so scene timing remains aligned.
       const processed=new Float32Array(samples.length);
       let prev=0,high=0,low=0,peak=0;
       const hp=Math.exp(-2*Math.PI*65/rate),lp=1-Math.exp(-2*Math.PI*(offline?5200:10000)/rate);
       for(let j=0;j<samples.length;j++){
         const x=Number.isFinite(samples[j])?samples[j]:0;
         high=hp*(high+x-prev);prev=x;low+=lp*(high-low);
         processed[j]=low;peak=Math.max(peak,Math.abs(low));
       }
       const gain=Math.min(2.5,.78/Math.max(.001,peak));
       const fade=Math.min(Math.floor(rate*.012),Math.floor(processed.length/2));
       for(let j=0;j<processed.length;j++){
         const edge=fade?Math.min(1,j/fade,(processed.length-1-j)/fade):1;
         processed[j]=processed[j]*gain*Math.max(0,edge);
       }
       samples=processed;
       parts.push(samples);total+=samples.length;timed.push({...scene,duration:samples.length/rate});
     }
     const rate=24000,buffer=new ArrayBuffer(44+total*2),view=new DataView(buffer);
     const str=(offset,t)=>{for(let i=0;i<t.length;i++)view.setUint8(offset+i,t.charCodeAt(i));};
     str(0,'RIFF');view.setUint32(4,36+total*2,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,total*2,true);
     let n=0;const envelope=[];for(const part of parts)for(const sample of part){view.setInt16(44+n*2,Math.max(-1,Math.min(1,sample))*32767,true);const k=Math.floor(n/480);envelope[k]=(envelope[k]||0)+sample*sample/480;n++;}
     voiceEnvelopeRef.current=envelope.map(v=>Math.sqrt(v));
     const url=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));if(audioUrl)URL.revokeObjectURL(audioUrl);
     setAudioUrl(url);setAudioTrack({name:'Kokoro neural narration.wav'});setScenes(timed);setStatus('Kokoro neural narration ready');return {url,scenes:timed};
     }finally{if(window.fetch===routedFetch)window.fetch=originalFetch;}
   }catch(error){console.error('FrameForge narration failure',error);voiceModelRef.current=null;setStatus('Neural narration failed: '+(error?.message||error));return null;}finally{setGeneratingVoice(false);}
 };
 useEffect(()=>{
   const host=viewportRef.current;
   if(!previewEnabled||!host)return;
   setGraphicsError('');
   const scene=new THREE.Scene();
   const skyColor=environment==='night'?'#17243b':environment==='sunset'?'#e9a17e':'#a9d4ee';
   scene.background=new THREE.Color(skyColor);
   scene.fog=new THREE.Fog(skyColor,75,175);
   const camera=new THREE.PerspectiveCamera(48,1,0.1,300);
   camera.position.set(34,28,42);
   let renderer;
   try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});}
   catch(error){
     console.warn('FrameForge WebGL unavailable',error);
     const message='3D graphics unavailable in this browser. You can still edit scenes and generate narration.';
     setGraphicsError(message);setStatus(message);
     return;
   }
   renderer.setPixelRatio(1);
   renderer.shadowMap.enabled=true;
   renderer.shadowMap.type=THREE.PCFShadowMap;
   renderer.outputColorSpace=THREE.SRGBColorSpace;
   renderer.domElement.className='town-canvas';
   host.appendChild(renderer.domElement);
   canvasRef.current=renderer.domElement;
   const controls=new OrbitControls(camera,renderer.domElement);
   controls.target.set(0,0,0);
   controls.enableDamping=true;
   controls.dampingFactor=.06;
   controls.maxPolarAngle=Math.PI*.48;
   controls.minDistance=12;
   controls.maxDistance=105;
   const nightMode=environment==='night',sunsetMode=environment==='sunset';
   const ambient=new THREE.HemisphereLight(nightMode?0x7187b9:sunsetMode?0xffd3a0:0xe8f5ff,nightMode?0x263044:0x65734b,nightMode?.85:sunsetMode?1.65:2.1);scene.add(ambient);
   const sun=new THREE.DirectionalLight(nightMode?0x9fb9e8:sunsetMode?0xffa66e:0xfff0d5,nightMode?.72:sunsetMode?2:2.6);
   sun.position.set(-35,55,28);sun.castShadow=true;
   sun.shadow.mapSize.set(1024,1024);
   sun.shadow.camera.left=-75;sun.shadow.camera.right=75;sun.shadow.camera.top=75;sun.shadow.camera.bottom=-75;
   scene.add(sun);
   const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
   const grass=mat(nightMode?'#344b3a':sunsetMode?'#7a9b55':'#79b957'), road=mat('#343b43'), sidewalk=mat('#c8c8bd'), white=mat('#f4f0df'), dark=mat('#303945');
   const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),grass);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

   // Procedural block-style story characters, visible in both preview and canvas export.
   const character=(x,z,shirtColor,hairColor,skinColor,scale=1)=>{
     const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(scale);scene.add(group);
     const part=(w,h,d,color,px,py,pz,materialOptions={})=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,...materialOptions}));mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
     // legs, torso, arms and square head
     const limb=(w,h,d,color,px,py,pz,kind='arm')=>{
       const pivot=new THREE.Group();pivot.position.set(px,py,pz);group.add(pivot);
       const upperLength=h*.54,lowerLength=h*.46;
       const segment=(parent,width,length,depth,y)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,length,depth),new THREE.MeshStandardMaterial({color}));mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
       segment(pivot,w,upperLength,d,-upperLength/2);
       const elbow=new THREE.Group();elbow.position.y=-upperLength;pivot.add(elbow);
       const joint=new THREE.Mesh(new THREE.SphereGeometry(Math.min(w,d)*.53,10,8),new THREE.MeshStandardMaterial({color}));joint.castShadow=true;elbow.add(joint);
       segment(elbow,w*.88,lowerLength,d*.88,-lowerLength/2);
       const wrist=new THREE.Group();wrist.position.y=-lowerLength;elbow.add(wrist);
       if(kind==='arm'){const hand=new THREE.Mesh(new THREE.BoxGeometry(w*.9,.27,d*.9),new THREE.MeshStandardMaterial({color:skinColor}));hand.position.y=-.1;hand.castShadow=true;wrist.add(hand);}
       else{const knee=new THREE.Mesh(new THREE.SphereGeometry(w*.48,10,8),new THREE.MeshStandardMaterial({color}));knee.castShadow=true;wrist.add(knee);}
       pivot.elbow=elbow;pivot.wrist=wrist;return pivot;
     };
     const leftLeg=limb(.48,.95,.5,'#26364d',-.27,1.02,0,'leg');
     const rightLeg=limb(.48,.95,.5,'#26364d',.27,1.02,0,'leg');
     const torso=part(1.12,1.25,.58,shirtColor,0,1.65,0);
     part(.28,.32,.3,skinColor,0,2.38,0);
     const leftArm=limb(.38,1.15,.42,shirtColor,-.77,2.18,0);
     const rightArm=limb(.38,1.15,.42,shirtColor,.77,2.18,0);
     // Pivoted head group lets the character glance and tilt naturally.
     const headGroup=new THREE.Group();headGroup.position.set(0,2.75,0);group.add(headGroup);
     const headPart=(w,h,d,color,px,py,pz)=>{
       const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
       mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;headGroup.add(mesh);return mesh;
     };
     headPart(.82,.9,.78,skinColor,0,0,0);
     // Hair and facial features are attached to the same pivot.
     headPart(.9,.24,.86,hairColor,0,.52,-.02);
     headPart(.2,.32,.8,hairColor,-.36,.37,-.02);
     headPart(.2,.32,.8,hairColor,.36,.37,-.02);
     const leftEye=headPart(.105,.15,.035,'#171717',-.19,.08,.435);
     const rightEye=headPart(.105,.15,.035,'#171717',.19,.08,.435);
     const mouth=headPart(.22,.045,.035,'#171717',0,-.19,.445);
     // Separate curved smile line so happiness reads clearly at small video sizes.
     const smileCurve=new THREE.CatmullRomCurve3([
       new THREE.Vector3(-.16,-.19,.455),new THREE.Vector3(-.09,-.23,.47),
       new THREE.Vector3(0,-.25,.475),new THREE.Vector3(.09,-.23,.47),
       new THREE.Vector3(.16,-.19,.455)
     ]);
     const smile=new THREE.Mesh(new THREE.TubeGeometry(smileCurve,18,.014,6,false),new THREE.MeshStandardMaterial({color:'#542323'}));
     smile.visible=false;headGroup.add(smile);
     const leftBrow=headPart(.15,.035,.035,'#171717',-.19,.27,.44);
     const rightBrow=headPart(.15,.035,.035,'#171717',.19,.27,.44);
     // Shoes
     part(.55,.22,.72,'#20242c',-.27,.11,.06);part(.55,.22,.72,'#20242c',.27,.11,.06);
     // Simple shoulder detail
     part(.26,.25,.62,'#ffffff',-.25,1.95,.015,{roughness:.8});
     part(.26,.25,.62,'#ffffff',.25,1.95,.015,{roughness:.8});
     part(.42,.14,.63,'#e7e9ed',0,2.22,.015);
     part(.22,.27,.06,'#e7e9ed',-.32,1.56,.31);
     part(1.02,.13,.6,'#26364d',0,1.02,0);
     const earMat=new THREE.MeshStandardMaterial({color:skinColor});
     for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.BoxGeometry(.13,.22,.18),earMat);ear.position.set(side*.44,2.75,0);ear.castShadow=true;group.add(ear);}
     const nose=new THREE.Mesh(new THREE.BoxGeometry(.12,.13,.1),new THREE.MeshStandardMaterial({color:skinColor}));nose.position.set(0,2.73,.44);nose.castShadow=true;nose.visible=false;group.add(nose);
     const eyeShineMat=new THREE.MeshBasicMaterial({color:'#ffffff'});
     for(const side of [-1,1]){const shine=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,.018),eyeShineMat);shine.position.set(side*.19-.035,2.84,.482);shine.visible=false;group.add(shine);}
     return {group,leftArm,rightArm,leftLeg,rightLeg,headGroup,leftEye,rightEye,mouth,smile,leftBrow,rightBrow,torso};
   };
   const leadCharacter=character(-1.15,7,leadColor,'#30231e','#c98f68',1.35);
   const friendCharacter=character(2.05,8.5,friendColor,'#382a20','#e0ad83',1.2);
   // Facial visibility is controlled by each script, not by character color.
   const characters=[leadCharacter,friendCharacter];
   const extraCharacters=['#48a56b','#e4b34d','#9165c8'].map((color,i)=>character(5+i*2,9,color,'#392c24','#d4a17b',1.2));
   extraCharacters.forEach(c=>c.group.visible=false);
   const basePositions=characters.map(c=>c.group.position.clone());
   const actionPositions=[new THREE.Vector3(-1.15,0,7),new THREE.Vector3(2.05,0,8.5)];
   // A small character nameplate-style marker in the environment.
   const characterLight=new THREE.PointLight(0xffffff,.35,12);characterLight.position.set(0,5,7);scene.add(characterLight);

   const box=(w,h,d,material,x,y,z,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;};
   // A connected town grid: two crossing roads with sidewalks and lane markings.
   box(15,.08,190,road,0,.05,0,false);box(190,.08,15,road,0,.06,0,false);
   box(18,.12,190,sidewalk,0,.02,0,false);box(190,.12,18,sidewalk,0,.02,0,false);
   box(14,.14,190,road,0,.13,0,false);box(190,.14,14,road,0,.14,0,false);
   for(let z=-86;z<=86;z+=12)box(.22,.025,5,white,0,.23,z,false);
   for(let x=-86;x<=86;x+=12)box(5,.025,.22,white,x,.24,0,false);
   // Park in the north-east town block.
   const park=box(39,.16,34,mat('#68a94d'),42,.08,-40,false);
   for(let x=27;x<=57;x+=10){box(.22,.08,28,mat('#d9cba7'),x,.19,-40,false);}
   const fountainBase=new THREE.Mesh(new THREE.CylinderGeometry(4,4,.55,24),mat('#b9c5c9'));fountainBase.position.set(42,.42,-40);scene.add(fountainBase);
   const water=new THREE.Mesh(new THREE.CylinderGeometry(3.25,3.25,.16,24),mat('#59b9d4'));water.position.set(42,.77,-40);scene.add(water);
   const fountainJet=new THREE.Mesh(new THREE.CylinderGeometry(.22,.35,2.2,12),mat('#8ddcf0'));fountainJet.position.set(42,1.8,-40);scene.add(fountainJet);
   // Houses, apartment blocks and small shops around the same road network.
   const house=(x,z,w=10,d=9,color='#f1dfc3',roof='#a94f3e')=>{
     box(w,5,d,mat(color),x,2.6,z);
     const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,3.5,4),mat(roof));
     roofMesh.position.set(x,6.8,z);roofMesh.rotation.y=Math.PI/4;roofMesh.castShadow=true;scene.add(roofMesh);
     box(1.5,2.5,.16,mat('#654b3c'),x,1.35,z+d/2+.09);
     for(const wx of [-w*.28,w*.28])box(1.5,1.35,.16,mat('#8ed4e8'),x+wx,3.15,z+d/2+.1);
     box(w+.6,.25,d+.6,mat('#d8d0bc'),x,.18,z,false);
   };
   const apartment=(x,z,color='#e5e2d8')=>{
     box(12,16,10,mat(color),x,8,z);
     box(12.5,.5,10.5,mat('#555c69'),x,16.2,z);
     for(let floor=0;floor<4;floor++)for(let col=0;col<3;col++)box(1.7,1.8,.13,mat('#8ed4e8'),x-3.8+col*3.8,3+floor*3.5,z+5.08);
     box(2.2,3,.18,mat('#5b493d'),x,1.7,z+5.1);
   };
   house(-31,-34,11,10,'#f1d7b7','#b45c45');house(-55,-35,10,9,'#d9e6dc','#657c8e');
   house(-30,31,11,10,'#f4e6ce','#8c5848');house(-55,33,10,10,'#d5e0ed','#5d6d91');
   house(30,31,10,10,'#f2d8c4','#9b5747');house(55,31,11,10,'#e1e8d7','#657d5c');
   apartment(54,-9,'#e3ddd0');apartment(-48,-7,'#d9e3e8');
   // Corner shop.
   box(13,5,9,mat('#e9c47a'),4,2.6,-62);box(13.3,.7,9.3,mat('#c75c46'),4,5.4,-62);
   box(8,1.2,.18,mat('#83cce0'),4,3.3,-57.4);
   // Park benches, a small playground and a swing set around the fountain.
   const bench=(x,z,rotation=0)=>{
     const seat=box(2.8,.18,.72,mat('#8b5a36'),x,.85,z);seat.rotation.y=rotation;
     const back=box(2.8,.9,.16,mat('#9a6842'),x,1.35,z-.28);back.rotation.y=rotation;
     for(const side of [-1,1]){const leg=box(.16,.72,.16,mat('#4a5059'),x+side*1.12,.42,z);leg.rotation.y=rotation;}
   };
   bench(31,-30,.2);bench(53,-30,-.2);bench(31,-51,.2);
   const playBase=box(6,.3,5,mat('#d6bd7c'),52,.28,-49,false);
   box(2.2,2.8,.22,mat('#d35f52'),50.8,1.75,-49);
   box(2.2,.2,2.8,mat('#e8b34d'),50.8,3.05,-49);
   const slide=new THREE.Mesh(new THREE.BoxGeometry(2.1,.16,3.7),mat('#54a8d2'));slide.position.set(53,1.3,-48.2);slide.rotation.x=-.48;scene.add(slide);
   const swingTop=box(4.8,.2,.2,mat('#4a5968'),55,3.5,-35);
   for(const x of [53,57]){const post=box(.18,3.5,.18,mat('#4a5968'),x,1.8,-35);post.rotation.z=x===53?-.08:.08;}
   for(const x of [54,56]){box(.06,1.8,.06,mat('#65717e'),x,2.45,-35);box(1.1,.16,.5,mat('#d77b45'),x,1.5,-35);}
   // Story-ready cafe and sports field.
   box(15,.2,12,mat('#d9c5a4'),-30,.12,-62,false);
   for(const x of [-34,-26]){
     box(2.5,.18,2,mat('#a7794c'),x,1.45,-62);
     box(.25,1.4,.25,mat('#494949'),x,.7,-62);
     for(const z of [-64,-60]){box(1,.18,1,mat('#a7794c'),x,.75,z);box(.15,.75,.15,mat('#494949'),x,.38,z);}
     const plate=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.06,24),white);plate.position.set(x,1.58,-62);scene.add(plate);
     const bun=new THREE.Mesh(new THREE.SphereGeometry(.3,16,8),mat('#dca34f'));bun.scale.y=.45;bun.position.set(x,1.72,-62);scene.add(bun);
     box(.48,.09,.48,mat('#67402b'),x,1.64,-62);
     box(.52,.04,.52,mat('#75aa42'),x,1.69,-62);
     const cup=new THREE.Mesh(new THREE.CylinderGeometry(.15,.12,.42,16),mat('#d95f50'));cup.position.set(x+.8,1.75,-62);scene.add(cup);
   }
   box(26,.15,34,mat('#489b50'),35,.12,65,false);
   for(const x of [22,48])box(.12,.03,34,white,x,.22,65,false);
   for(const z of [48,65,82])box(26,.03,.12,white,35,.22,z,false);
   for(const z of [48,82]){for(const x of [31,39])box(.16,2.8,.16,white,x,1.5,z);box(8,.16,.16,white,35,2.9,z);}
   const ball=new THREE.Mesh(new THREE.SphereGeometry(.42,20,14),mat('#eeeeee'));ball.castShadow=true;scene.add(ball);
   const ballMarks=new THREE.Group();ball.add(ballMarks);
   for(const p of [[0,0,.41],[0,0,-.41],[.41,0,0],[-.41,0,0],[0,.41,0]]){const mark=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),mat('#222222'));mark.position.set(...p);ballMarks.add(mark);}
   ball.visible=false;
   const physics=new RAPIER.World({x:0,y:-9.81,z:0});
   const floor=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,-.1,0));physics.createCollider(RAPIER.ColliderDesc.cuboid(100,.1,100).setFriction(.8),floor);
   const ballBody=physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(35,.45,65).setLinearDamping(.25).setCcdEnabled(true));physics.createCollider(RAPIER.ColliderDesc.ball(.42).setMass(.43).setRestitution(.72).setFriction(.65),ballBody);
   let lastInteraction='',lastPhysicsTime=performance.now(),accumulator=0,passTarget=null,foodRemaining=1;
   const stamina=[100,100,100,100,100];
   const hoop=new THREE.Mesh(new THREE.TorusGeometry(.65,.065,8,32),mat('#e76c32'));hoop.rotation.x=Math.PI/2;hoop.position.set(35,4,79);scene.add(hoop);box(.2,4,.2,mat('#444444'),35,2,81);box(3,1.8,.15,white,35,4.5,80);
   const foodProp=new THREE.Group();scene.add(foodProp);const foodBun=new THREE.Mesh(new THREE.SphereGeometry(.27,16,8),mat('#dca34f'));foodBun.scale.y=.55;foodProp.add(foodBun);const patty=new THREE.Mesh(new THREE.BoxGeometry(.48,.09,.48),mat('#67402b'));foodProp.add(patty);foodProp.visible=false;
   for(const [x,z] of [[-65,65],[-65,-65]]){box(16,.2,14,mat('#d7c5a9'),x,.1,z);box(16,5,.25,mat('#e6ded0'),x,2.5,z-7);box(.25,5,14,mat('#e6ded0'),x-8,2.5,z);}
   box(5,.7,2,mat('#527fa1'),-69,.6,61);box(5,1.6,.5,mat('#527fa1'),-69,1.3,60);box(3,.2,2,mat('#a7794c'),-65,1.2,65);box(3,.2,2,mat('#a7794c'),-69,1.1,-65);box(3,.2,2,mat('#a7794c'),-62,1.1,-65);box(7,2.5,.15,mat('#345d48'),-65,3,-71.8);
   // Furnished interior sets, open toward the camera.
   box(6,.035,4,mat('#9d7462'),-65,.24,65,false);box(4,2.1,.2,mat('#303945'),-62,2.2,58.3);box(4.3,.25,1,mat('#a7794c'),-62,1,58.8);box(2,3,.35,mat('#91c4dd'),-68,3,58.3);box(1.8,.12,.6,mat('#eeeeee'),-68,1.45,58.7);for(const x of [-69,-65,-61]){box(1.5,.15,1.2,mat('#a7794c'),x,1.3,-64);box(.12,1.2,.12,dark,x,.7,-64);box(1,.15,1,mat('#527fa1'),x,.7,-62.8);}
   // Parked compact cars add scale and life to the connected neighbourhood.
   const car=(x,z,color)=>{
     box(4.2,.68,2.05,mat(color),x,.72,z);
     box(2.35,.92,1.72,mat('#a9d7e5'),x,1.43,z);
     for(const wx of [-1.25,1.25])for(const wz of [-1,1]){
       const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.28,12),mat('#242a32'));
       wheel.rotation.z=Math.PI/2;wheel.position.set(x+wx,.43,z+wz);wheel.castShadow=true;scene.add(wheel);
     }
     box(.35,.18,.08,mat('#fff0c2'),x-1.92,.83,z+1.05,false);
     box(.35,.18,.08,mat('#fff0c2'),x+1.92,.83,z+1.05,false);
   };
   car(-16,29,'#d95f50');car(16,-29,'#4e79b8');car(-16,-29,'#d6a34f');car(16,29,'#4d9b76');
   // Zebra crossings at the main intersection.
   for(let x=-6.5;x<=6.5;x+=2.2){box(.85,.035,5.5,white,x,.25,9.7,false);box(.85,.035,5.5,white,x,.25,-9.7,false);}
   // Trees: trunk plus layered foliage, repeated through the blocks.
   const tree=(x,z,size=1)=>{const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.28*size,.4*size,2.4*size,8),mat('#765039'));trunk.position.set(x,1.2*size,z);trunk.castShadow=true;scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.65*size,1),mat('#347c43'));crown.position.set(x,3.25*size,z);crown.castShadow=true;scene.add(crown);};
   [[-69,-56],[-18,-55],[20,-59],[67,-54],[-69,55],[-18,57],[20,57],[68,55],[25,-24],[59,-24],[25,-55],[58,-55]].forEach(([x,z])=>tree(x,z,.9));
   for(let x=28;x<=57;x+=9){tree(x,-26,.7);tree(x,-54,.7);}
   // Streetlights along sidewalks.
   const lampMat=mat('#343a43'), bulbMat=new THREE.MeshStandardMaterial({color:'#fff1b8',emissive:'#e6bd69',emissiveIntensity:.35});
   [[-10,-18],[10,-18],[-10,18],[10,18],[-67,0],[67,0],[0,-67],[0,67]].forEach(([x,z])=>{box(.18,5,.18,lampMat,x,2.5,z);box(1.5,.15,.18,lampMat,x+.65,4.85,z);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),bulbMat);bulb.position.set(x+1.3,4.7,z);scene.add(bulb);});
   // Small garden plots and hedges make the blocks feel lived in.
   for(const [x,z] of [[-43,-23],[-43,22],[43,22],[43,-23]]){box(9,.55,1.1,mat('#397b3e'),x,.35,z);box(1.1,.55,8,mat('#397b3e'),x-4,.35,z);}
   // The paused preview is a still image, not a full-speed background WebGL loop.
   // Coalesce viewport changes and avoid reallocating unchanged drawing buffers.
   let frame,resizePending=true,idleDirty=true,previewVisible=true,contextLost=false;
   let lastIdleFrame=-Infinity,lastSceneObject=null,lastPlanObject=null,lastSceneIndex=-1,lastFrameWasPlaying=false;
   const fallbackPlan={location:'road',shot:'pair'};
   const invalidate=()=>{idleDirty=true;};
   const resize=()=>{resizePending=true;invalidate();};
   const observer=new ResizeObserver(resize);observer.observe(host);
   const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{previewVisible=entries[0]?.isIntersecting??true;if(previewVisible)invalidate();}):null;
   visibilityObserver?.observe(host);
   controls.addEventListener('change',invalidate);
   const onContextLost=event=>{
     event.preventDefault();contextLost=true;
     if(exportLock.current)cancelExportRef.current=true;
     else if(playingRef.current)stop();
     const message='3D preview temporarily unavailable. Waiting for graphics recovery…';setGraphicsError(message);setStatus(message);
   };
   const onContextRestored=()=>{contextLost=false;resize();setGraphicsError('');setStatus('3D preview recovered');};
   renderer.domElement.addEventListener('webglcontextlost',onContextLost);
   renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
   const clock=new THREE.Clock();
   const cameraShots=[
     {p:new THREE.Vector3(18,13,24),t:new THREE.Vector3(0,1.5,7)},
     {p:new THREE.Vector3(-13,9,18),t:new THREE.Vector3(0,1.5,7)},
     {p:new THREE.Vector3(5,7,15),t:new THREE.Vector3(0,1.7,7)},
     {p:new THREE.Vector3(12,8,13),t:new THREE.Vector3(0,1.6,7)},
     {p:new THREE.Vector3(-8,10,15),t:new THREE.Vector3(0,1.6,7)},
     {p:new THREE.Vector3(0,6,11),t:new THREE.Vector3(0,1.7,7)}
   ];
   const desiredPos=new THREE.Vector3(),desiredTarget=new THREE.Vector3();
   let poseSceneIndex=-1,lastPlan=null;
   const anchors={road:[0,7],house:[-30,40],park:[35,-33],shop:[4,-52],cafe:[-30,-57],sports:[35,65],interior:[-64,65],classroom:[-65,-61]};
   const sceneLeadStart=new THREE.Vector3(),sceneOtherStart=new THREE.Vector3();
   const animate=(now=performance.now())=>{
     frame=requestAnimationFrame(animate);
     if(contextLost)return;
     const isPlaying=playingRef.current,idx=activeRef.current;
     const activeScene=timelineScenesRef.current[idx],plan=storyPlanRef.current[idx]||fallbackPlan;
     const sceneChanged=activeScene!==lastSceneObject||plan!==lastPlanObject||idx!==lastSceneIndex||lastFrameWasPlaying;
     if(!isPlaying){
       if(!previewVisible||document.hidden||(!idleDirty&&!sceneChanged))return;
       if(now-lastIdleFrame<100)return;
       lastIdleFrame=now;
     }
     idleDirty=false;
     lastSceneObject=activeScene;lastPlanObject=plan;lastSceneIndex=idx;lastFrameWasPlaying=isPlaying;
     if(resizePending){
       resizePending=false;
       const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
       if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
       camera.aspect=w/h;camera.updateProjectionMatrix();
     }
     const elapsed=clock.getElapsedTime();
     const light=plan.lighting||environment;
     const sky=light==='night'?'#17243b':light==='sunset'?'#e9a17e':'#a9d4ee';
     scene.background.set(sky);scene.fog.color.set(sky);ambient.intensity=light==='night'?.85:light==='sunset'?1.65:2.1;sun.intensity=light==='night'?.72:light==='sunset'?2:2.6;sun.color.set(light==='night'?'#9fb9e8':light==='sunset'?'#ffa66e':'#fff0d5');
     extraCharacters.forEach((c,i)=>{c.group.visible=i<(plan.extras||0)||timelineScenesRef.current[idx]?.actorOverride==='extra'+i;});
     ball.visible=plan.location==='sports';ball.material.color.set(plan.ballType==='basketball'?'#df8733':'#eeeeee');ballMarks.visible=plan.ballType!=='basketball';
     const actionTimeline=sceneActionsRef.current[idx]?.length?sceneActionsRef.current[idx]:[{action:'idle',start:0,end:4,actor:'lead'}];
     const sceneElapsed=playingRef.current?(masterTimeRef.current??Math.max(0,(Date.now()-sceneStartTimeRef.current)/1000)):0;
     const currentEvent=actionTimeline.find(event=>sceneElapsed>=event.start&&sceneElapsed<event.end)||actionTimeline[actionTimeline.length-1];
     const action=playingRef.current?currentEvent.action:'idle';
     const actor=currentEvent.actor||'lead';
     const activeTime=sceneElapsed;
     
     const lead=characters[0],other=characters[1];
     if(idx!==poseSceneIndex||lastPlan!==plan.location){
       if(idx===0||lastPlan!==plan.location||idx<poseSceneIndex){const [x,z]=anchors[plan.location]||anchors.road;lead.group.position.set(x-1.6,0,z);other.group.position.set(x+1.6,0,z+1.5);lead.group.rotation.y=0;other.group.rotation.y=0;}
       const [cx,cz]=anchors[plan.location]||anchors.road;
       if(lastPlan!==plan.location||idx===0||idx<poseSceneIndex){extraCharacters.forEach((c,i)=>{const angle=(i+1)*Math.PI/2.6;c.group.position.set(cx+Math.cos(angle)*3.4,0,cz+Math.sin(angle)*3.4);c.group.rotation.y=Math.atan2(cx-c.group.position.x,cz-c.group.position.z);});}
       lastPlan=plan.location;
       poseSceneIndex=idx;
       sceneLeadStart.copy(lead.group.position);
       sceneOtherStart.copy(other.group.position);
     }
     const completedActions=actionTimeline.filter(event=>sceneElapsed>=event.end).map(event=>event.action);
     if(playingRef.current&&currentEvent&&!completedActions.includes(currentEvent.action))completedActions.push(currentEvent.action);
     const leadTarget=sceneLeadStart.clone(),otherTarget=sceneOtherStart.clone();
     const towardX=sceneOtherStart.x-sceneLeadStart.x,towardZ=sceneOtherStart.z-sceneLeadStart.z;
     const towardLength=Math.max(.001,Math.hypot(towardX,towardZ));
     const nx=towardX/towardLength,nz=towardZ/towardLength;
     const startedEvents=actionTimeline.filter(e=>playingRef.current&&sceneElapsed>=e.start);
     const lastMove=[...startedEvents].reverse().find(e=>(e.actor||'lead')==='lead'&&['approach','walk','run'].includes(e.action))?.action;
     const otherMove=[...startedEvents].reverse().find(e=>e.actor==='other'&&['approach','walk','run'].includes(e.action))?.action;
     if(otherMove==='approach'||otherMove==='walk')otherTarget.set(sceneLeadStart.x+nx*1.5,0,sceneLeadStart.z+nz*1.5);
     else if(otherMove==='run')otherTarget.set(sceneOtherStart.x+nx*4.2,0,sceneOtherStart.z+nz*4.2);
     if(lastMove==='approach'||lastMove==='walk'){
       const stopDistance=lastMove==='approach'?1.45:1.9;
       leadTarget.set(sceneOtherStart.x-nx*stopDistance,0,sceneOtherStart.z-nz*stopDistance);
     }else if(lastMove==='run'){
       leadTarget.set(sceneLeadStart.x-nx*4.2,0,sceneLeadStart.z-nz*4.2);
     }
     if(completedActions.includes('appear-behind')){otherTarget.set(lead.group.position.x-nx*1.5,0,lead.group.position.z-nz*1.5);}
     const moving=['approach','walk','run'].includes(action);
     const activeMove=moving&&actor==='lead';
     const moveSpeed=action==='run'?10:action==='approach'?5.2:4.2;
     const stride=activeMove&&playingRef.current?Math.sin(sceneElapsed*moveSpeed):0;
     const moveBlend=activeMove&&playingRef.current?1:0;
     const movementBlend=activeMove&&playingRef.current?3.4:5.5;
     lead.group.position.x=THREE.MathUtils.damp(lead.group.position.x,leadTarget.x,movementBlend,1/60);
     lead.group.position.z=THREE.MathUtils.damp(lead.group.position.z,leadTarget.z,movementBlend,1/60);
     other.group.position.x=THREE.MathUtils.damp(other.group.position.x,otherTarget.x,4.2,1/60);
     other.group.position.z=THREE.MathUtils.damp(other.group.position.z,otherTarget.z,4.2,1/60);
     lead.group.position.y=basePositions[0].y+(moveBlend?Math.abs(stride)*.09:0);
     other.group.position.y=basePositions[1].y;
     // Full-body gait: opposite arm and leg swings, with a gentle idle breathing motion.
     const gait=activeMove&&playingRef.current?stride:0;
     lead.leftArm.rotation.x=-gait*.58;
     lead.rightArm.rotation.x=gait*.58;
     lead.leftArm.rotation.z=0;lead.rightArm.rotation.z=0;
     lead.leftLeg.rotation.x=gait*.62;
     lead.rightLeg.rotation.x=-gait*.62;
     lead.leftArm.elbow.rotation.x=action==='talk'&&playingRef.current?-.38:Math.max(0,gait)*.22;
     lead.rightArm.elbow.rotation.x=action==='talk'&&playingRef.current?-.2:Math.max(0,-gait)*.22;
     lead.leftLeg.elbow.rotation.x=Math.max(0,-gait)*.42;
     lead.rightLeg.elbow.rotation.x=Math.max(0,gait)*.42;
     other.leftArm.elbow.rotation.x=0;other.rightArm.elbow.rotation.x=0;
     other.leftLeg.elbow.rotation.x=0;other.rightLeg.elbow.rotation.x=0;
     other.leftArm.rotation.x=0;other.rightArm.rotation.x=0;
     other.leftArm.rotation.z=0;other.rightArm.rotation.z=0;
     other.leftLeg.rotation.x=0;other.rightLeg.rotation.x=0;
     if(moving&&actor==='other'){const g=Math.sin(sceneElapsed*(action==='run'?10:5.2));other.leftArm.rotation.x=-g*.58;other.rightArm.rotation.x=g*.58;other.leftLeg.rotation.x=g*.62;other.rightLeg.rotation.x=-g*.62;other.group.position.y=Math.abs(g)*.09;}
     const idleBreath=playingRef.current?Math.sin(elapsed*2.1)*.018:0;
     lead.headGroup.position.y=2.75+idleBreath;
     other.headGroup.position.y=2.75+Math.sin(elapsed*1.7)*.012;
     lead.torso.rotation.z=playingRef.current?Math.sin(elapsed*2.1)*.012:0;
     other.torso.rotation.z=Math.sin(elapsed*1.7)*.008;
     const faceTarget=(character,from,to)=>{
       const dx=to.x-from.x,dz=to.z-from.z;
       const yaw=Math.atan2(dx,dz);
       character.group.rotation.y+=Math.atan2(Math.sin(yaw-character.group.rotation.y),Math.cos(yaw-character.group.rotation.y))*.07;
     };
     if(action==='other-turn'||action==='turn'){
       faceTarget(other,other.group.position,lead.group.position);
     }else if(action==='lead-turn'){
       faceTarget(lead,lead.group.position,other.group.position);
     }else if(action==='look'){
       if(actor==='other')faceTarget(other,other.group.position,lead.group.position);else faceTarget(lead,lead.group.position,other.group.position);
     }else if(action==='appear-behind'){
       faceTarget(other,other.group.position,lead.group.position);
     }else if(moving&&actor==='other'){
       faceTarget(other,other.group.position,otherTarget);
     }else if(activeMove){
       const mover=leadTarget.clone();mover.y=lead.group.position.y;
       faceTarget(lead,lead.group.position,mover);
     }
     if(action==='talk'){
       const speaker=({lead,other,extra0:extraCharacters[0],extra1:extraCharacters[1],extra2:extraCharacters[2]})[actor]||lead;
       speaker.leftArm.rotation.z=Math.sin(elapsed*2.8)*.16-.15;
       speaker.rightArm.rotation.z=-Math.sin(elapsed*2.8)*.16+.15;
     }
     const cast=[lead,other,...extraCharacters];
     const performer=cast[({lead:0,other:1,extra0:2,extra1:3,extra2:4})[actor]??0];
     const progress=THREE.MathUtils.clamp((sceneElapsed-currentEvent.start)/Math.max(.1,currentEvent.end-currentEvent.start),0,1);
     extraCharacters.forEach((c,i)=>{const acting=performer===c&&playingRef.current;const gait=acting&&moving?Math.sin(sceneElapsed*6):0;c.leftLeg.rotation.x=gait*.6;c.rightLeg.rotation.x=-gait*.6;c.leftArm.rotation.x=-gait*.5;c.rightArm.rotation.x=gait*.5;if(acting&&moving){const target=lead.group.position;const dx=target.x-c.group.position.x,dz=target.z-c.group.position.z;const d=Math.hypot(dx,dz);if(d>2.2){const speed=action==='run'?.065:.025;c.group.position.x+=dx/d*speed;c.group.position.z+=dz/d*speed;faceTarget(c,c.group.position,target);}}if(acting&&action==='talk')c.rightArm.rotation.x=-.5+Math.sin(elapsed*4)*.2;});
     const interactionKey=idx+':'+currentEvent.start+':'+action+':'+actor;
     const fresh=interactionKey!==lastInteraction;
     if(!playingRef.current){lastInteraction='';passTarget=null;}
     const physicsNow=performance.now();accumulator+=Math.min(.1,(physicsNow-lastPhysicsTime)/1000);lastPhysicsTime=physicsNow;
     const p=performer.group.position;
     if(fresh&&playingRef.current){lastInteraction=interactionKey;passTarget=null;if(action==='eat')foodRemaining=1;
       if(ball.visible){ballBody.setTranslation({x:p.x,y:action==='shoot'?2:.45,z:p.z+1},true);ballBody.setLinvel({x:0,y:0,z:0},true);
         if(action==='pass'){const receiver=cast.filter(c=>c!==performer&&c.group.visible).sort((a,b)=>a.group.position.distanceTo(p)-b.group.position.distanceTo(p))[0];if(receiver){passTarget=receiver;const q=receiver.group.position;ballBody.setLinvel({x:(q.x-p.x)*2,y:1.8,z:(q.z-p.z-1)*2},true);}}
         else if(action==='kick'){const dx=35-p.x,dz=82-p.z;const d=Math.max(1,Math.hypot(dx,dz));ballBody.setLinvel({x:dx/d*11,y:2.4,z:dz/d*11},true);}
         else if(action==='shoot')ballBody.setLinvel({x:(35-p.x)/1.2,y:7.55,z:(79-p.z-1)/1.2},true);
         else if(action==='bounce')ballBody.setLinvel({x:0,y:5,z:0},true);
       }
     }
     foodProp.visible=action==='eat'&&foodRemaining>.02;
     if(action==='eat'){const next=Math.max(0,1-progress);const n=cast.indexOf(performer);stamina[n]=Math.min(100,stamina[n]+Math.max(0,foodRemaining-next)*20);foodRemaining=next;foodProp.scale.setScalar(Math.max(.01,foodRemaining));performer.rightArm.rotation.x=-1.8;performer.group.updateMatrixWorld(true);const hand=performer.rightArm.wrist||performer.rightArm.elbow||performer.rightArm;hand.getWorldPosition(foodProp.position);foodProp.position.y+=.12;performer.rightArm.elbow.rotation.x=-.8-Math.sin(progress*Math.PI*6)*.25;}
     if(ball.visible){if(passTarget){const q=passTarget.group.position;const v=ballBody.translation();const dx=q.x-v.x,dz=q.z-v.z;if(Math.hypot(dx,dz)<.65){ballBody.setLinvel({x:0,y:0,z:0},true);passTarget=null;}else{const speed=Math.min(9,Math.hypot(dx,dz)*5);const d=Math.hypot(dx,dz);ballBody.setLinvel({x:dx/d*speed,y:ballBody.linvel().y,z:dz/d*speed},true);}}
       if(action==='dribble'){const v=ballBody.translation();ballBody.setLinvel({x:(p.x-v.x)*4,y:ballBody.linvel().y,z:(p.z+1-v.z)*4},true);}
       if(action==='bounce'&&ballBody.translation().y<.5&&ballBody.linvel().y<=0)ballBody.setLinvel({x:0,y:5,z:0},true);
       if(action==='kick'||action==='pass')performer.rightLeg.rotation.x=-Math.sin(progress*Math.PI)*1.1;
       if(action==='shoot')performer.rightArm.rotation.x=-2;
     }
     if(playingRef.current&&ball.visible){let steps=0;while(accumulator>=1/60&&steps<4){physics.timestep=1/60;physics.step();accumulator-=1/60;steps++;}if(steps===4)accumulator=Math.min(accumulator,1/60);}else accumulator=0;
     const bp=ballBody.translation(),br=ballBody.rotation();ball.position.set(bp.x,bp.y,bp.z);ball.quaternion.set(br.x,br.y,br.z,br.w);
     const expression=sceneExpressionsRef.current[idx]||'neutral';
     const setFace=(c,kind,talking=false)=>{
       c.mouth.visible=true;c.smile.visible=false;
       c.mouth.scale.set(1,1,1);c.mouth.position.y=-.19;c.mouth.rotation.z=0;
       c.leftEye.scale.set(1,1,1);c.rightEye.scale.set(1,1,1);
       c.leftBrow.scale.set(1,1,1);c.rightBrow.scale.set(1,1,1);
       c.leftBrow.rotation.z=0;c.rightBrow.rotation.z=0;
       c.leftBrow.position.y=.27;c.rightBrow.position.y=.27;
       if(kind==='surprised'){
         c.mouth.scale.set(.65,3.4,1);c.leftEye.scale.y=1.35;c.rightEye.scale.y=1.35;
         c.leftBrow.position.y=.30;c.rightBrow.position.y=.30;
       }else if(kind==='scared'){
         c.mouth.scale.set(.85,2.35,1);c.leftEye.scale.y=1.5;c.rightEye.scale.y=1.5;
         c.leftBrow.position.y=.29;c.rightBrow.position.y=.29;
         c.leftBrow.scale.x=1.18;c.rightBrow.scale.x=1.18;
       }else if(kind==='angry'){
         c.mouth.scale.set(1.25,.65,1);c.leftEye.scale.y=.62;c.rightEye.scale.y=.62;
         c.leftBrow.position.y=.23;c.rightBrow.position.y=.23;
         c.leftBrow.rotation.z=-.48;c.rightBrow.rotation.z=.48;
       }else if(kind==='happy'){
         // Cheerful, relaxed face: open eyes and a broad, gentle smile line.
         c.mouth.visible=false;c.smile.visible=true;
         c.leftEye.scale.y=1.05;c.rightEye.scale.y=1.05;
         c.leftBrow.position.y=.27;c.rightBrow.position.y=.27;
       }else if(kind==='sad'){
         c.mouth.scale.set(.82,.7,1);c.mouth.position.y=-.25;
         c.leftEye.scale.y=.78;c.rightEye.scale.y=.78;
         c.leftBrow.position.y=.30;c.rightBrow.position.y=.30;
         c.leftBrow.rotation.z=.42;c.rightBrow.rotation.z=-.42;
       }
       if(talking){const audio=voiceAudioRef.current;const level=audio&&!audio.paused?voiceEnvelopeRef.current?.[Math.floor(audio.currentTime*50)]:null;c.mouth.visible=true;c.smile.visible=false;c.mouth.scale.y=level==null?1.15+Math.abs(Math.sin(elapsed*10))*1.05:1+Math.min(3,level*12);}
     };
     setFace(lead,actor==='lead'?expression:'neutral',action==='talk'&&actor==='lead'&&playingRef.current);
     // Red character keeps a normal face unless the script explicitly establishes that it is blank.
     const redFaceBlank=sceneBlankFaceRef.current[idx]||false;
     [other.leftEye,other.rightEye,other.mouth,other.smile,other.leftBrow,other.rightBrow].forEach(feature=>{feature.visible=!redFaceBlank;});
     if(!redFaceBlank)setFace(other,actor==='other'?expression:'neutral',action==='talk'&&actor==='other'&&playingRef.current);
     extraCharacters.forEach(c=>setFace(c,performer===c?expression:'neutral',performer===c&&action==='talk'));
     // Subtle periodic blinks and small eye glances keep faces alive without dance-like motion.
     characters.forEach((c,i)=>{
       const blinkPhase=(elapsed+i*1.35)%4.1;
       const blink=blinkPhase<.16 ? Math.max(.12,Math.abs(blinkPhase-.08)/.08) : 1;
       c.leftEye.scale.y*=blink;c.rightEye.scale.y*=blink;
       const glance=Math.sin(elapsed*.72+i*1.8)*.035;
       c.leftEye.position.x=-.19+glance;c.rightEye.position.x=.19+glance;
       const talking=playingRef.current&&action==='talk'&&i===(actor==='other'?1:0);
       c.headGroup.rotation.y=(talking?Math.sin(elapsed*2)*.045:0)+Math.sin(elapsed*.48+i*1.6)*.035;
       c.headGroup.rotation.x=Math.sin(elapsed*.62+i*1.2)*.02;
       c.headGroup.rotation.z=Math.sin(elapsed*.4+i)*.012;
     });
     // Director: frame the active performer, interaction or full cast after posing.
     const visibleCast=cast.filter(c=>c.group.visible);
     const center=new THREE.Vector3();visibleCast.forEach(c=>center.add(c.group.position));center.divideScalar(Math.max(1,visibleCast.length));
     const subject=performer.group.position;
     const radius=Math.max(2,...visibleCast.map(c=>c.group.position.distanceTo(center)));
     const shotStyle=timelineScenesRef.current[idx]?.cameraOverride||cameraStyle;
     const framing=shotStyle==='wide'?1.45:shotStyle==='close'?.8:1;
     const indoor=['interior','classroom'].includes(plan.location);
     const eventProgress=THREE.MathUtils.clamp(progress,0,1);
     const sportsAction=['kick','pass','dribble','shoot','bounce'].includes(action);
     const reaction=['surprised','scared','sad','angry'].includes(expression);
     let target=center.clone().add(new THREE.Vector3(0,1.6,0));
     let offset=new THREE.Vector3(radius+4,4.5,radius+7);
     if(playingRef.current&&action==='talk'){
       target.copy(subject).add(new THREE.Vector3(0,2.15,0));
       offset.set(actor==='other'?-2.5:2.5,1.1,5.4);
     }else if(playingRef.current&&sportsAction){
       target.copy(subject).lerp(ball.position,.45);target.y=1.3;
       offset.set(8,5.5,10);
     }else if(playingRef.current&&action==='eat'){
       target.copy(subject).add(new THREE.Vector3(0,1.9,0));offset.set(2.8,1.6,5.5);
     }else if(playingRef.current&&reaction){
       target.copy(subject).add(new THREE.Vector3(0,2.2,0));offset.set(1.1,1,4.5-eventProgress*.65);
     }else if(playingRef.current&&moving){
       target.copy(subject).add(new THREE.Vector3(0,1.5,0));offset.set(6,3,8);
     }else if(plan.shot==='establish'){
       offset.set(radius+8,8,radius+11);
     }
     if(indoor){offset.x=THREE.MathUtils.clamp(offset.x,-3,3);offset.y=Math.min(offset.y,2.6);offset.z=Math.min(offset.z,6);}
     if(visibleCast.length>2&& !['talk','eat'].includes(action)&&!reaction){offset.z=Math.max(offset.z,radius*2.5+5);offset.y=Math.max(offset.y,4.5);}
     offset.multiplyScalar(framing);
     desiredTarget.copy(target);desiredPos.copy(target).add(offset);
     const cutKey=idx+':'+currentEvent.start+':'+action+':'+actor;
     if(camera.userData.directorCut!==cutKey){camera.userData.directorCut=cutKey;if(playingRef.current){camera.position.copy(desiredPos);controls.target.copy(desiredTarget);}}
     if(isPlaying){camera.position.lerp(desiredPos,.09);controls.target.lerp(desiredTarget,.12);}
     else if(sceneChanged){camera.position.copy(desiredPos);controls.target.copy(desiredTarget);}
     controls.update();
     renderer.render(scene,camera);
   };
   animate();
   setStatus(previous=>previous==='Starting the 3D preview…'?'3D preview ready':previous);
   return ()=>{cancelAnimationFrame(frame);observer.disconnect();visibilityObserver?.disconnect();controls.removeEventListener('change',invalidate);renderer.domElement.removeEventListener('webglcontextlost',onContextLost);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored);controls.dispose();physics.free();renderer.dispose();renderer.forceContextLoss?.();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);canvasRef.current=null;};
 },[format,leadColor,friendColor,cameraStyle,environment,previewEnabled]);
 const play=async()=>{if(exportLock.current||generatingVoice||!scenes.length||!previewEnabled||graphicsError)return;if(playing){stop();return;}stop();const epoch=previewEpochRef.current;const snapshot=scenes;const ends=[];let duration=0;for(const item of snapshot){duration+=Number(item.duration);ends.push(duration);}const audio=voice&&audioUrl?new Audio(audioUrl):null;voiceAudioRef.current=audio;let previous=-1;const start=performance.now();playingRef.current=true;setPlaying(true);setStatus('Preview playing');try{if(audio)await audio.play();}catch(e){if(epoch===previewEpochRef.current){stop();setStatus('Audio playback failed: '+e.message);}return;}if(epoch!==previewEpochRef.current||!playingRef.current){audio?.pause();return;}const tick=()=>{if(epoch!==previewEpochRef.current||!playingRef.current)return;const t=audio?audio.currentTime:(performance.now()-start)/1000;if(t>=duration||audio?.ended){stop();setStatus('Preview complete');return;}const index=ends.findIndex(end=>t<end);if(index<0){stop();return;}masterTimeRef.current=t-(ends[index-1]||0);if(index!==previous){previous=index;activeRef.current=index;setActive(index);if(voice&&!audio)speak(snapshot[index].text);}timerRef.current=setTimeout(tick,16);};tick();};
 const [exportResolution,setExportResolution]=useState(1080),[exportFps,setExportFps]=useState(30),[exportFormat,setExportFormat]=useState('auto'),[exporting,setExporting]=useState(false),[exportProgress,setExportProgress]=useState(0);
 const exportLock=useRef(false),cancelExportRef=useRef(false);
 const exportVideo=async()=>{
   if(exportLock.current||generatingVoice)return;if(!previewEnabled||graphicsError){setStatus('Enable a working 3D preview before exporting.');return;}exportLock.current=true;cancelExportRef.current=false;setExporting(true);setExportProgress(0);
   let cleanup=()=>{};
   try{
   setStatus(voice&&!audioUrl?'Preparing neural narration before recording…':'Preparing video recorder…');
   const generated=voice&&!audioUrl?await generateAINarration():null;
   if(cancelExportRef.current){setStatus('Export cancelled');return;}
   if(voice&&!audioUrl&&!generated){return;}
   const exportScenes=generated?.scenes||scenes,exportAudio=voice?(generated?.url||audioUrl):null;
   const sourceCanvas=canvasRef.current;
   if(!sourceCanvas||!sourceCanvas.captureStream||!window.MediaRecorder){setStatus('Video export is not supported in this browser');return;}
   if(!scenes.length){setStatus('Generate at least one scene before exporting');return;}
   stop();setStatus('Preparing video export…');activeRef.current=0;setActive(0);masterTimeRef.current=0;
   const outputCanvas=document.createElement('canvas');
   const mobile=/Android|iPhone|iPad/i.test(navigator.userAgent);const short=mobile?Math.min(exportResolution,480):exportResolution;outputCanvas.width=format==='16:9'?Math.round(short*16/9/2)*2:short;outputCanvas.height=format==='9:16'?Math.round(short*16/9/2)*2:short;
   const ctx=outputCanvas.getContext('2d');
   if(!ctx){setStatus('Could not prepare the export canvas');return;}
   let drawFrame=0,lastComposite=-Infinity;
   const drawComposite=(now=performance.now())=>{
     drawFrame=requestAnimationFrame(drawComposite);
     if(now-lastComposite<1000/exportFps-2)return;
     lastComposite=now;
     ctx.clearRect(0,0,outputCanvas.width,outputCanvas.height);
     ctx.drawImage(sourceCanvas,0,0,outputCanvas.width,outputCanvas.height);
     const caption=exportScenes[activeRef.current]?.captionOverride??exportScenes[activeRef.current]?.text??'';
     if(captions&&caption){
       const fontSize=Math.max(15,Math.round(outputCanvas.width*.038));
       const lineHeight=fontSize*1.35;
       const maxWidth=outputCanvas.width*.88;
       ctx.font='600 '+fontSize+'px Arial, sans-serif';
       const words=caption.split(/\s+/);const lines=[];let line='';
       for(const word of words){
         const candidate=line?line+' '+word:word;
         if(ctx.measureText(candidate).width>maxWidth&&line){lines.push(line);line=word;}else line=candidate;
       }
       if(line)lines.push(line);
       const visibleLines=lines.slice(0,3);
       if(lines.length>3)visibleLines[2]=visibleLines[2].replace(/[.!?…]*$/,'')+'…';
       const boxHeight=visibleLines.length*lineHeight+fontSize*1.15;
       const boxY=outputCanvas.height-boxHeight-outputCanvas.height*.055;
       ctx.fillStyle='rgba(0,0,0,.76)';
       ctx.fillRect(outputCanvas.width*.045,boxY,outputCanvas.width*.91,boxHeight);
       ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
       visibleLines.forEach((text,index)=>ctx.fillText(text,outputCanvas.width/2,boxY+fontSize*.62+index*lineHeight,maxWidth));
     }
   };
   drawComposite();
   const stream=outputCanvas.captureStream(mobile?Math.min(exportFps,24):exportFps);
   let muxer=null;
   cleanup=()=>{clearTimeout(exportTimerRef.current);masterTimeRef.current=null;playingRef.current=false;cancelAnimationFrame(drawFrame);stream.getTracks().forEach(t=>t.stop());muxer?.terminate();setPlaying(false);exportLock.current=false;setExporting(false);};
   const ends=[];let duration=0;for(const scene of exportScenes){duration+=Number(scene.duration);ends.push(duration);}
   if(!Number.isFinite(duration)||duration<=0)throw new Error('Invalid scene duration');
   const narrationBytes=exportAudio?new Uint8Array(await (await fetch(exportAudio)).arrayBuffer()):null;
   const mimeTypes=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
   const supportedMime=mimeTypes.find(type=>(exportFormat==='auto'||type.includes(exportFormat))&&MediaRecorder.isTypeSupported(type));if(!supportedMime)throw new Error('Selected video format is not supported by this browser. Choose Auto or WebM.');
   const recorder=supportedMime?new MediaRecorder(stream,{mimeType:supportedMime,videoBitsPerSecond:Math.round(outputCanvas.width*outputCanvas.height*exportFps*.14),audioBitsPerSecond:128000}):new MediaRecorder(stream);
   const outputType=recorder.mimeType||supportedMime||'video/webm';
   chunksRef.current=[];recorderRef.current=recorder;
   recorder.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data);};
   recorder.onstop=async()=>{
     playingRef.current=false;setPlaying(false);cancelAnimationFrame(drawFrame);clearTimeout(exportTimerRef.current);stream.getTracks().forEach(t=>t.stop());
     try{
       if(cancelExportRef.current){setStatus('Export cancelled');return;}
       let blob=new Blob(chunksRef.current,{type:outputType});
       const extension=outputType.includes('mp4')?'mp4':'webm';
       if(narrationBytes){
         setStatus('Loading audio/video merger…');setExportProgress(82);
         const [{FFmpeg},{toBlobURL}]=await Promise.all([import('@ffmpeg/ffmpeg'),import('@ffmpeg/util')]);
         if(cancelExportRef.current)return;
         muxer=new FFmpeg();
         const base='https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
         const coreURL=await toBlobURL(base+'/ffmpeg-core.js','text/javascript');
         const wasmURL=await toBlobURL(base+'/ffmpeg-core.wasm','application/wasm');
         try{await muxer.load({coreURL,wasmURL});}finally{URL.revokeObjectURL(coreURL);URL.revokeObjectURL(wasmURL);}
         if(cancelExportRef.current)return;
         setStatus('Combining original narration with rendered video…');setExportProgress(88);
         await muxer.writeFile('silent.'+extension,new Uint8Array(await blob.arrayBuffer()));
         await muxer.writeFile('narration.wav',narrationBytes);
         const args=['-i','silent.'+extension,'-i','narration.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a',extension==='mp4'?'aac':'libopus','-b:a','128k','-t',String(duration)];
         if(extension==='mp4')args.push('-movflags','+faststart');
         const code=await muxer.exec([...args,'final.'+extension]);
         if(code!==0)throw new Error('Audio/video merge failed ('+code+')');
         const bytes=await muxer.readFile('final.'+extension);
         if(typeof bytes==='string'||!bytes.length)throw new Error('Merged video is empty');
         blob=new Blob([bytes],{type:extension==='mp4'?'video/mp4':'video/webm'});
       }
       if(cancelExportRef.current){setStatus('Export cancelled');return;}
       const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='frameforge-video.'+extension;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),300000);
       setExportProgress(100);setStatus('Export complete: '+outputCanvas.width+'×'+outputCanvas.height+' · '+extension.toUpperCase()+(narrationBytes?' · narration merged':''));
     }catch(error){setStatus(cancelExportRef.current?'Export cancelled':'Post-production failed: '+(error?.message||error));}
     finally{cleanup();}
   };
   recorder.onerror=()=>{cleanup();setStatus('Export failed. Try a shorter video or another browser.');};
   if(cancelExportRef.current){cleanup();return;}
   playingRef.current=true;setPlaying(true);await new Promise(resolve=>{const timer=setTimeout(resolve,500);requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);resolve();}));});
   if(cancelExportRef.current){cleanup();return;}
   setStatus('Rendering silent video…');setExportProgress(1);recorder.start(1000);const started=performance.now();
   const deadline=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},Math.ceil(duration*1000)+750);
   recorder.addEventListener('stop',()=>clearTimeout(deadline),{once:true});
   let previous=-1;
   const advance=()=>{
     if(recorder.state==='inactive')return;
     if(cancelExportRef.current){recorder.stop();return;}
     const wallElapsed=(performance.now()-started)/1000;
     const elapsed=wallElapsed;
     if(elapsed>=duration){recorder.stop();return;}
     const index=ends.findIndex(end=>elapsed<end);
     if(index!==previous){previous=index;activeRef.current=index;setActive(index);}
     masterTimeRef.current=elapsed-(ends[index-1]||0);
     setExportProgress(Math.max(1,Math.min(80,Math.floor(elapsed/duration*80))));
     exportTimerRef.current=setTimeout(advance,Math.max(10,1000/exportFps));
   };advance();
   }catch(error){if(recorderRef.current?.state==='recording'){cancelExportRef.current=true;recorderRef.current.stop();}cleanup();setStatus(error?.message||'Export failed');}
   finally{if(recorderRef.current?.state!=='recording'&&!playingRef.current){exportLock.current=false;setExporting(false);}}
 };

 const voices=typeof speechSynthesis!=='undefined'?speechSynthesis.getVoices():[];
 return <div className="app">
  <header className="topbar"><div className="brand"><div className="brandmark"><Clapperboard size={20}/></div><span>Frame<span className="accent">Forge</span></span><span className="pill">V5.0.2</span></div><div className="top-actions"><span className="saved"><span className="dot"/> Local autosave</span><button className="icon-btn" title="Settings"><Settings2 size={18}/></button><button className="avatar">F</button></div></header>
  <main className="shell">
   <aside className="sidebar"><div className="side-label">WORKSPACE</div><button className="side-item active"><Film size={17}/> Video studio</button><button className="side-item" onClick={()=>resetProject(starter,splitScript(starter),'Sample project loaded')}><RotateCcw size={17}/> New project</button><div className="side-bottom"><div className="free-card"><Sparkles size={17}/><b>Free studio</b><p>Create story videos with tools already in your browser.</p><span>NO API KEY REQUIRED</span></div><div className="profile"><div className="avatar">F</div><div><b>My workspace</b><small>Local project</small></div><ChevronDown size={16}/></div></div></aside>
   <section className="content"><div className="page-head"><div><div className="eyebrow">VIDEO WORKSPACE / NEW PROJECT</div><h1>Create your story video</h1><p>Turn a Roblox story into scenes, narration and captions.</p></div><div className="head-actions"><button className="btn secondary" onClick={()=>resetProject('',[],'New project started')}><Plus size={16}/> New</button><button className="btn primary" onClick={rebuild}><WandSparkles size={16}/> Generate scenes</button></div></div>
    <div className="workspace"><div className="left-col">
      <div className="panel script-panel"><div className="panel-head"><div className="panel-title"><span className="step">1</span><div><b>Your script</b><small>Paste your story or start with our sample</small></div></div><span className="count">{script.trim().split(/\s+/).filter(Boolean).length} words</span></div><textarea value={script} onChange={e=>setScript(e.target.value)} placeholder="Paste your Roblox story here…"/><div className="panel-foot"><span><Upload size={14}/> Text input</span><button className="text-btn" onClick={()=>resetProject(starter,splitScript(starter),'Sample story loaded')}>Use sample story</button></div></div>
      <div className="panel scenes-panel"><div className="panel-head"><div className="panel-title"><span className="step">2</span><div><b>Scenes</b><small>{scenes.length} scenes · approx. {Math.ceil(total/60)} min</small></div></div><div className="scene-head-actions"><button className="text-btn" onClick={()=>{const id=crypto.randomUUID();changeScenes(old=>[...old,{id,title:`Scene ${old.length+1}`,text:"New scene — edit this line.",duration:4,color:palette[old.length%palette.length],action:"auto",expression:"auto",speaker:"narrator"}],{timingChanged:true,nextActive:scenes.length});}}><Plus size={13}/> Add scene</button><button className="text-btn" onClick={rebuild}><RotateCcw size={13}/> Regenerate</button></div></div>
       {scenes.length===0?<div className="empty">Your scenes will appear here after you generate them.</div>:<div className="scene-list">{scenes.map((s,i)=><div className={`scene-row ${active===i?'selected':''}`} key={s.id} onClick={()=>selectScene(i)}><div className="scene-thumb" style={{background:`linear-gradient(145deg,${s.color}66,#151a2a)`}}><span>{String(i+1).padStart(2,'0')}</span><div className="mini-avatar"/></div><div className="scene-info"><b>{s.title}</b><input value={s.text} onChange={e=>editScene(s.id,{text:e.target.value})} onClick={e=>e.stopPropagation()}/><div className="scene-edit-grid"><label>ACTION<select value={s.action||"auto"} onChange={e=>editScene(s.id,{action:e.target.value})} onClick={e=>e.stopPropagation()}><option value="auto">Auto detect</option><option value="idle">Idle</option><option value="walk">Walk</option><option value="run">Run</option><option value="approach">Approach</option><option value="talk">Talk</option><option value="look">Look</option><option value="lead-turn">Lead turns</option><option value="other-turn">Friend turns</option><option value="appear-behind">Appear behind</option></select></label><label>FACE<select value={s.expression||"auto"} onChange={e=>editScene(s.id,{expression:e.target.value})} onClick={e=>e.stopPropagation()}><option value="auto">Auto face</option><option value="neutral">Neutral</option><option value="happy">Happy</option><option value="sad">Sad</option><option value="scared">Scared</option><option value="surprised">Surprised</option><option value="angry">Angry</option></select></label><label>ROLE<select value={s.speaker||"narrator"} onChange={e=>editScene(s.id,{speaker:e.target.value})} onClick={e=>e.stopPropagation()}><option value="narrator">Narrator</option><option value="lead">Lead</option><option value="friend">Friend</option></select></label><label className="scene-duration">SEC<input type="number" min="2" max="15" value={s.duration} onChange={e=>editScene(s.id,{duration:Math.max(2,Math.min(15,Number(e.target.value)||2))})} onClick={e=>e.stopPropagation()}/></label></div></div><div className="scene-row-actions"><button className="tiny-icon" title="Move scene up" disabled={i===0} onClick={e=>{e.stopPropagation();changeScenes(old=>{const next=[...old];[next[i-1],next[i]]=[next[i],next[i-1]];return next;},{timingChanged:true,nextActive:i-1})}}><ChevronUp size={14}/></button><button className="tiny-icon" title="Move scene down" disabled={i===scenes.length-1} onClick={e=>{e.stopPropagation();changeScenes(old=>{const next=[...old];[next[i],next[i+1]]=[next[i+1],next[i]];return next;},{timingChanged:true,nextActive:i+1})}}><ChevronDown size={14}/></button><button className="tiny-icon" title="Delete scene" onClick={e=>{e.stopPropagation();changeScenes(old=>old.filter(x=>x.id!==s.id),{timingChanged:true,nextActive:Math.max(0,Math.min(active,scenes.length-2))})}}><Trash2 size={14}/></button></div></div>)}</div>}
      </div>
     </div>
     <div className="right-col"><div className="panel preview-panel"><div className="panel-head"><div className="panel-title"><span className="step">3</span><div><b>Video preview</b><small>{previewEnabled?'Live scene preview':'Editor mode'}</small></div></div><div className="preview-selects"><button type="button" className="text-btn" disabled={exporting} onClick={()=>{if(exportLock.current)return;if(playingRef.current)stop();setGraphicsError('');setPreviewEnabled(v=>!v);setStatus(previewEnabled?'3D paused · scene editing is available':'Starting the 3D preview…');}}>{previewEnabled?'Pause 3D':'Enable 3D'}</button><select aria-label="Camera framing" value={cameraStyle} onChange={e=>setCameraStyle(e.target.value)}><option value="cinematic">Cinematic</option><option value="wide">Wide shot</option><option value="close">Close-up</option></select><select aria-label="Environment lighting" value={environment} onChange={e=>setEnvironment(e.target.value)}><option value="day">Day</option><option value="sunset">Sunset</option><option value="night">Night</option></select><select aria-label="Video format" value={format} onChange={e=>setFormat(e.target.value)}><option>9:16</option><option>16:9</option><option>1:1</option></select></div></div>{previewEnabled?<div className="preview-stage" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}><div ref={viewportRef} className="town-viewport"/>{graphicsError&&<div role="status" style={{position:'absolute',inset:0,zIndex:2,display:'grid',alignContent:'center',padding:16,background:'#111521',color:'#dce0f3',textAlign:'center',fontSize:12}}>{graphicsError}</div>}{!graphicsError&&captions&&current&&<div className="town-caption">{current.captionOverride??current.text}</div>}<div className="preview-overlay"><span className="live-dot"/> PREVIEW</div>{!graphicsError&&<button className="play-float" onClick={play}>{playing?<Pause size={19}/>:<Play size={19} fill="currentColor"/>}</button>}</div>:<div className="empty">3D rendering paused. You can edit scenes and generate narration. Enable 3D before playing or exporting.</div>}<div className="timeline"><div className="timeline-top"><span>SCENE {String(active+1).padStart(2,'0')} / {String(scenes.length).padStart(2,'0')}</span><span>{current?.duration||0}.0s · {current?.action&&current.action!=='auto'?current.action:'auto action'}</span></div><div className="track">{scenes.map((s,i)=><button key={s.id} title={`${s.title} · ${s.duration}s · ${s.action||"auto"}`} onClick={()=>selectScene(i)} className={i===active?'active':''} style={{flex:s.duration,background:i===active?'#7785ff':s.color}}/>)}</div><div className="timeline-lanes" style={{display:'grid',gap:8}}>
 {[
 ['ACTOR','actorOverride',[['','Automatic'],['lead','Blue'],['other','Red'],['extra0','Green'],['extra1','Yellow'],['extra2','Purple']]],
 ['ACTION','action',['auto','idle','walk','run','approach','talk','look','eat','kick','pass','dribble','shoot','bounce'].map(v=>[v,v])],
 ['EXPRESSION','expression',['auto','neutral','happy','sad','angry','surprised','scared'].map(v=>[v,v])],
 ['CAMERA','cameraOverride',[['','Automatic'],['wide','Wide'],['close','Close-up'],['cinematic','Cinematic']]],
 ['LOCATION','locationOverride',[['','Automatic'],...['road','house','park','shop','cafe','sports','interior','classroom'].map(v=>[v,v])]]
 ].map(([label,key,options])=><label key={key} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><b>{label}</b><select aria-label={label} value={current?.[key]??options[0][0]} onChange={e=>{const value=e.target.value;if(current)editScene(current.id,{[key]:value});}}>{options.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select></label>)}
 <label style={{display:'grid',gap:4}}><b>CAPTION</b><textarea aria-label="Scene caption" value={current?.captionOverride??current?.text??''} onChange={e=>{const value=e.target.value;if(current)editScene(current.id,{captionOverride:value});}}/></label>
 <label style={{display:'grid',gap:4}}><b>DURATION (seconds)</b><input type="number" min=".5" max="120" step=".1" value={current?.duration||3} onChange={e=>{const value=Number(e.target.value);if(current&&value>=.5&&value<=120)editScene(current.id,{duration:value});}}/></label>
 <div><b>AUDIO</b><span>{audioTrack?.name||'Generated on export'}</span></div>
 </div><div className="timeline-help">Select a clip to edit it · reorder scenes with ↑ ↓ · adjust each clip’s duration and action</div></div><div className="render-settings"><div className="setting-row"><div className="setting-icon"><Mic2 size={16}/></div><div className="setting-copy"><b>Voice preview</b><small>Browser speech only; upload a voiceover below to include it in exports</small></div><label className="switch"><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/><span/></label></div><div className="setting-row"><div className="setting-icon"><Captions size={16}/></div><div className="setting-copy"><b>Subtitles</b><small>On-screen script captions</small></div><label className="switch"><input type="checkbox" checked={captions} onChange={e=>setCaptions(e.target.checked)}/><span/></label></div><div className="voice-select"><label>VOICE</label><select value={voiceName} onChange={e=>setVoiceName(e.target.value)}><option>Default voice</option>{voices.map(v=><option key={v.name}>{v.name}</option>)}</select><label>SPEED</label><select value={rate} onChange={e=>setRate(Number(e.target.value))}><option value="0.8">0.8×</option><option value="1">1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select></div><div className="studio-controls"><div className="outfit-row"><label>LEAD OUTFIT</label><select value={leadColor} onChange={e=>setLeadColor(e.target.value)}><option value="#2878d0">Blue</option><option value="#6d55c7">Purple</option><option value="#29976d">Green</option><option value="#d07835">Orange</option><option value="#333b4c">Black</option></select><label>FRIEND</label><select value={friendColor} onChange={e=>setFriendColor(e.target.value)}><option value="#bd4e56">Red</option><option value="#2878d0">Blue</option><option value="#6d55c7">Purple</option><option value="#29976d">Green</option><option value="#333b4c">Black</option></select></div><div className="audio-row"><label>VOICEOVER / MUSIC TRACK</label><button className="btn secondary" type="button" disabled={exporting||generatingVoice||!scenes.length} onClick={generateAINarration}><Mic2 size={15}/>{generatingVoice?'Generating AI voice…':'Generate AI narration'}</button><input type="file" accept="audio/*" onChange={e=>{const file=e.target.files?.[0];if(file){if(audioUrl)URL.revokeObjectURL(audioUrl);setAudioTrack(file);setAudioUrl(URL.createObjectURL(file));setStatus('Audio track ready for export')}}}/>{audioUrl&&audioTrack&&<div style={{display:'grid',gap:8,margin:'8px 0'}}><audio controls preload="metadata" src={audioUrl} style={{width:'100%'}}/><a className="btn secondary" href={audioUrl} download={audioTrack instanceof File?audioTrack.name:'frameforge-narration.wav'}>{audioTrack instanceof File?'Download original audio':'Download Narration (.wav)'}</a><small>Original audio before video encoding. Test with the preview stopped.</small></div>}{audioTrack&&<div className="audio-file"><span>{audioTrack.name}</span><button className="text-btn" onClick={()=>{if(audioUrl)URL.revokeObjectURL(audioUrl);setAudioTrack(null);setAudioUrl('');setStatus('Uploaded audio removed')}}>Remove</button></div>}<small>Uploaded audio is mixed into exports when supported. Audio files are session-only.</small></div></div></div><div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}><label>Resolution <select disabled={exporting} value={exportResolution} onChange={e=>setExportResolution(Number(e.target.value))}><option value={480}>480p</option><option value={720}>720p</option><option value={1080}>1080p</option></select></label><label>FPS <select disabled={exporting} value={exportFps} onChange={e=>setExportFps(Number(e.target.value))}><option>24</option><option>30</option><option>60</option></select></label><label>Format <select disabled={exporting} value={exportFormat} onChange={e=>setExportFormat(e.target.value)}><option value="auto">Auto</option><option value="mp4">MP4</option><option value="webm">WebM</option></select></label></div>{exporting&&<div><progress max="100" value={exportProgress}/><span> {exportProgress}% </span><button onClick={()=>{cancelExportRef.current=true;}}>Cancel</button></div>}<button className="btn export" disabled={exporting||generatingVoice||!previewEnabled||!!graphicsError} onClick={exportVideo}><Download size={17}/> Export video <span>MP4 / WEBM</span></button><div className="status"><span className="dot"/> {status}</div></div></div>
    </div>
    <div className="notice"><Sparkles size={16}/><div><b>Free-first workflow</b><p>Camera shots now vary by scene. Exported subtitles are burned into the video, and an uploaded voiceover or music track can be mixed in when your browser supports audio capture. MP4 is used only when supported; otherwise FrameForge exports WebM. Browser speech playback remains preview-only.</p></div></div>
   </section>
  </main>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
