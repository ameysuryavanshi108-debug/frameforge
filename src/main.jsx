import {modes,buildFace,styleSet,autoPortrait,dialogueMood} from './videoStyles.js';
import {lips,trackMove,canReach} from './craft.js';
import {Privacy} from './Privacy.jsx';
import {accountStorage,workspace,revisionKey,draftKey} from './privacy.js';
import {ExportPreview} from './ExportPreview.jsx';
import {batchTown} from './batch.js';
import {actionMood,react} from './acting.js';
import {ShotDesk} from './ShotDesk.jsx';
import {frameShot,splitShots,suggestShots} from './shots.js';
import {greet,reachHand,blinkAt} from './performance.js';
import {analyzeScenes} from './story.js';
import {StoryReview} from './StoryReview.jsx';
import {Stage,Presets} from './Stage.jsx';
import {dialogue,beatsFrom,splitBeats,shotOptions} from './stage.js';
import {Finish} from './Finish.jsx';
import {composite} from './finish.js';
import {Send,exportInfo} from './Send.jsx';

import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
await RAPIER.init();
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {createRoot} from 'react-dom/client';
import {WandSparkles, Film, Mic2, Captions, Download, Play, Pause, Plus, Trash2, ChevronDown, ChevronUp, Clapperboard, Settings2, Sparkles, Volume2, RotateCcw, Check, Upload, Menu} from 'lucide-react';
import './style.css';
import './v7.css';
import {Projects,Tools7,Wardrobe} from './Tools7.jsx';
import {stageDirections,aiPlan,applyPlan,suggest,sampleKeys} from './director.js';
import {holdItem} from './items.js';
import {ballTypes,portable,vehicles} from './catalog.js';
import {worldLayer} from './world.js';
import {anchors} from './motion.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {styles,gear,styleAvatar} from './looks.js';
import {locations} from './locations.js';
import {setSwitcher} from './sets.js';
import {defaults,presets,voiceLine,score,schedule,heightAfterDrop} from './studio.js';
import {createCinema} from './cinema.js';
import {sampleCast,poseRig,ballPath,actions,ids,names,sports} from './motion.js';
const choices=actions.map(a=>[a,a.replace('-',' ')]);
const castOptions=ids.map((id,i)=>[id,names[i]]);


const starter = `I was playing Brookhaven at 2 AM when I saw a little noob standing alone outside my house.
He had no username.
I walked up to him and asked, "Hey, are you lost?"
He slowly turned toward me. His face was completely blank.
Then a message appeared on my screen: "DO NOT LET HIM INSIDE."
I looked back at the noob.
He was already standing behind me.`;
const palette = ['#6d7cff','#f2a65a','#52c7b8','#e477a7','#8f79e8'];
function splitScript(s) {
  const chunks=[];
  for(const line of s.replace(/\r/g,'').split('\n')){
    if(dialogue(line).direction||/^\s*[A-Za-z][\w'-]{0,23}\s*:\s*\S/.test(line)){chunks.push(line.trim());continue;}
    let quoted=false,from=0;
    for(let i=0;i<line.length;i++){
      if(/["“”]/.test(line[i]))quoted=!quoted;
      if(quoted||!/[.!?]/.test(line[i])&&!(/["”]/.test(line[i])&&/[.!?]/.test(line[i-1])))continue;
      if(!/\s/.test(line[i+1]))continue;
      const phrase=line.slice(from,i+1).trim();
      if(phrase)chunks.push(phrase);
      from=i+1;
    }
    const last=line.slice(from).trim();
    if(last)chunks.push(last);
  }
  return chunks.map((text,i)=>({id:crypto.randomUUID(),...dialogue(text), duration:Math.max(3,Math.min(7,Math.ceil(text.split(/\s+/).length/3.1))), color:palette[i%palette.length], title:`Scene ${i+1}`, action:'auto', expression:'auto', speaker:'narrator'}));
}
function App({initial,replace,temporary,store,reset}){
 const [directing,setDirecting]=useState(false);
 const [directorNote,note]=useState('');
 const overlay=useRef(null);
 const directorJob=useRef(null);
 const [savedProject]=useState(()=>{if(initial)return initial;try{const raw=store.getItem(draftKey);return raw?JSON.parse(raw):null;}catch{return null;}});
 const previousFormat=useRef(savedProject?.previousFormat||"9:16");
 const [shorts,setShorts]=useState(savedProject?.shorts||false);
 const [studio,setStudio]=useState(()=>savedProject?.studio||defaults);
 const videoStyle=modes.find(([id])=>id===studio.videoStyle)?.[0]||'classic';
 const autoDirect=useRef(null);
 const [costumes,setCostumes]=useState(studio.cast);
 useEffect(()=>{
   const timer=setTimeout(()=>{if(!exportLock.current)setCostumes(studio.cast);},180);
   return ()=>clearTimeout(timer);
 },[studio.cast]);
 const [member,setMember]=useState(0);
 const [scrub,setScrub]=useState(0),seekRef=useRef(0);
 const [past,setPast]=useState([]),[future,setFuture]=useState([]);
 const musicRef=useRef(null),brightnessRef=useRef(null);
 const [script,setScript]=useState(()=>savedProject?.script??starter), [scenes,setScenes]=useState(()=>Array.isArray(savedProject?.scenes)?savedProject.scenes:splitScript(starter));
 const [active,setActive]=useState(()=>Math.max(0,Math.min(savedProject?.active||0,(Array.isArray(savedProject?.scenes)&&savedProject.scenes.length?savedProject.scenes.length:1)-1))), [voice,setVoice]=useState(()=>savedProject?.voice??true), [captions,setCaptions]=useState(()=>savedProject?.captions??true);
 const [format,setFormat]=useState(()=>savedProject?.format||'9:16'), [playing,setPlaying]=useState(false), [status,setStatus]=useState('Ready to create');
 const [voiceName,setVoiceName]=useState(()=>savedProject?.voiceName||'Default voice'), [rate,setRate]=useState(()=>savedProject?.rate||1);
 const [leadColor,setLeadColor]=useState(()=>savedProject?.leadColor||'#2878d0'),[friendColor,setFriendColor]=useState(()=>savedProject?.friendColor||'#bd4e56');
 const [cameraStyle,setCameraStyle]=useState(()=>savedProject?.cameraStyle||'cinematic'),[environment,setEnvironment]=useState(()=>savedProject?.environment||'day');
 const [audioTrack,setAudioTrack]=useState(null),[audioUrl,setAudioUrl]=useState(''),[generatingVoice,setGeneratingVoice]=useState(false);
 const canvasRef=useRef(null), viewportRef=useRef(null), timerRef=useRef(null), activeRef=useRef(0), playingRef=useRef(false);
 const mobile=/Android|iPhone|iPad/i.test(navigator.userAgent);
 const [previewEnabled,setPreviewEnabled]=useState(true),[graphicsError,setGraphicsError]=useState('');
 const visual=useRef(null);
 visual.current=useMemo(()=>({finish:studio.finish,captions,voice}),[studio.finish,captions,voice]);
 const current=scenes[active]||scenes[0];
 const timelineScenesRef=useRef(scenes);timelineScenesRef.current=scenes;
 const analysis=useMemo(()=>analyzeScenes(scenes,studio.story),[scenes,studio.story]);
 const storyPlanRef=useRef(analysis.plan);storyPlanRef.current=analysis.plan;
 const sceneActionsRef=useRef(analysis.actions);sceneActionsRef.current=analysis.actions;
 const sceneExpressionsRef=useRef(analysis.expressions);sceneExpressionsRef.current=analysis.expressions;
 const sceneBlankFaceRef=useRef(analysis.blankFaces);sceneBlankFaceRef.current=analysis.blankFaces;
 const sceneStartTimeRef=useRef(Date.now());
 const masterTimeRef=useRef(null);
 const previewEpochRef=useRef(0);
 useEffect(()=>()=>{if(audioUrl)URL.revokeObjectURL(audioUrl);},[audioUrl]);
 useEffect(()=>{if(!playingRef.current){activeRef.current=active;sceneStartTimeRef.current=Date.now();}},[active]);
 useEffect(()=>{playingRef.current=playing;},[playing]);
 const snapshot={previousFormat:previousFormat.current,shorts,studio,script,scenes,active,voice,captions,format,voiceName,rate,leadColor,friendColor,cameraStyle,environment};
 const [storageError,setStorageError]=useState(false);
 // Debounce whole-project saves during typing; flush when leaving/backgrounding.
 useEffect(()=>{
  if(temporary)return;
  const save=()=>{try{store.setItem(draftKey,JSON.stringify(snapshot));setStorageError(false);}catch{setStorageError(true);}};
  const timer=setTimeout(save,300);
  const onVisibility=()=>{if(document.hidden)save();};
  window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',onVisibility);
  return ()=>{clearTimeout(timer);window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',onVisibility);};
 },[shorts,studio,script,scenes,active,voice,captions,format,voiceName,rate,leadColor,friendColor,cameraStyle,environment]);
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
  setPast(h=>[...h.slice(-29),{scenes,active}]);setFuture([]);
  seek(0);setScenes(update);
  if(nextActive!==undefined){activeRef.current=nextActive;setActive(nextActive);}
  sceneStartTimeRef.current=Date.now();
 };
 const seek=t=>{seekRef.current=t;setScrub(t);};
 const historyStep=undo=>{
   const list=undo?past:future;
   if(!list.length||!canEditScenes())return;
   const prev=list.at(-1);
   (undo?setFuture:setPast)(h=>[...h,{scenes,active}]);
   (undo?setPast:setFuture)(list.slice(0,-1));
   // Camera and sound edits do not invalidate the existing recording.
   if(prev.scenes.length!==scenes.length||prev.scenes.some((s,i)=>
     ['id','text','duration','tone','neural','speaker','actorOverride','expression','action','beats','direction'].some(k=>s[k]!==scenes[i][k])))invalidateGeneratedNarration();
   seek(0);setScenes(prev.scenes);activeRef.current=prev.active;setActive(prev.active);
 };
 const selectScene=i=>{if(canEditScenes()){seek(0);activeRef.current=i;setActive(i);sceneStartTimeRef.current=Date.now();}};
 const resetProject=(nextScript,nextScenes,message)=>{
  if(!canEditScenes())return;
  stop();clearAudio();setPast([]);setFuture([]);seek(0);setScript(nextScript);setScenes(nextScenes);activeRef.current=0;setActive(0);setStatus(message);
 };
 const rebuild=()=>{
  if(!canEditScenes())return;
  if(directing)return;
  const next=splitScript(script).map(stageDirections);
  if(videoStyle==='film'&&!shorts&&next.length)autoDirect.current=next;
  resetProject(script,next,`${next.length} scenes created`);
 };
 const directShots=()=>{
   const next=scenes.map((s,i)=>suggestShots(s,analysis.plan[i],analysis.actions[i]));
   const count=next.filter((s,i)=>s!==scenes[i]).length;
   if(count)changeScenes(next);
   setStatus(count?'Added camera cuts to '+count+' scene'+(count===1?'':'s')+'. Undo restores the previous shots.':'No eligible scenes. Existing cameras, short scenes and paired or ball actions are preserved.');
 };
 const editScene=(id,patch)=>{
   if(['text','action','partnerAction','actorOverride'].some(k=>k in patch))patch.cuts=undefined;
   return changeScenes(old=>old.map(s=>s.id===id?{...s,...patch}:s),{timingChanged:['text','duration','tone','neural','speaker','actorOverride','expression','action','beats','direction'].some(k=>k in patch)});};
 const speak=(text)=>{if(!('speechSynthesis'in window)){setStatus('Speech synthesis is not supported in this browser');return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);const voices=window.speechSynthesis.getVoices();if(voiceName!=='Default voice'){const v=voices.find(x=>x.name===voiceName);if(v)u.voice=v;}u.rate=rate;window.speechSynthesis.speak(u);};
 const stop=()=>{musicRef.current?.close().catch(()=>{});musicRef.current=null;previewEpochRef.current++;masterTimeRef.current=null;voiceAudioRef.current?.pause();voiceAudioRef.current=null;playingRef.current=false;setPlaying(false);clearTimeout(timerRef.current);window.speechSynthesis?.cancel();};
 const voiceAudioRef=useRef(null),voiceEnvelopeRef=useRef(null);
 const exportLock=useRef(false),jobRef=useRef(null),renderRef=useRef(null),restorePreviewRef=useRef(null);
 const [download,setDownload]=useState(null);
 const player=useRef(null);
 useEffect(()=>()=>{if(download)URL.revokeObjectURL(download.url);},[download]);
 useEffect(()=>()=>{jobRef.current?.abort();directorJob.current?.abort();stop();},[]);
 const cancelJob=()=>jobRef.current?.abort(new Error('Cancelled. You can retry.'));
 const generateAINarration=async(parent)=>{
   if(generatingVoice||!scenes.length||(!parent&&jobRef.current))return null;
   const job=parent||new AbortController();
   jobRef.current=job;
   stop();setGeneratingVoice(true);setStatus('Loading local voice model…');
   let worker,timer;
   try{
     worker=new Worker(new URL('./narration.worker.js',import.meta.url),{type:'module'});
     const result=await new Promise((resolve,reject)=>{
       const watch=()=>{clearTimeout(timer);timer=setTimeout(()=>job.abort(new Error('Narration timed out. Check your connection and retry.')),180000);};
       watch();
       job.signal.addEventListener('abort',()=>reject(job.signal.reason),{once:true});
       worker.onerror=e=>reject(new Error(e.message||'Voice worker failed to start'));
       worker.onmessage=({data})=>{
         if(data.error)return reject(new Error(data.error));
         if(data.buffer)return resolve(data);
         watch();setStatus(data.message);
         if(parent)setExportProgress(2+Math.floor(data.progress*23));
       };
       worker.postMessage(scenes.map((scene,i)=>voiceLine(scene,analysis.actions[i].tracks,analysis.expressions[i],studio,analysis.plan[i])));
     });
     job.signal.throwIfAborted();
     const {buffer,levels,timed}=result;
     const url=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
     if(audioUrl)URL.revokeObjectURL(audioUrl);
     voiceEnvelopeRef.current=levels;brightnessRef.current=result.brightness;
     seek(0);setAudioUrl(url);setAudioTrack({name:'Kokoro neural narration.wav'});setScenes(timed);
     setStatus('Neural narration ready · '+(studio.delivery||'Natural'));return {url,scenes:timed};
   }catch(error){
     if(parent)throw error;
     setStatus('Narration stopped. '+error.message);return null;
   }finally{
     clearTimeout(timer);worker?.terminate();setGeneratingVoice(false);
     if(!parent)jobRef.current=null;
   }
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
   try{renderer=new THREE.WebGLRenderer({antialias:!mobile,preserveDrawingBuffer:true});}
   catch(error){
     console.warn('FrameForge WebGL unavailable',error);
     const message='3D graphics unavailable in this browser. You can still edit scenes and generate narration.';
     setGraphicsError(message);setStatus(message);
     return;
   }
   renderer.setPixelRatio(1);
   renderer.shadowMap.enabled=!mobile;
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
   controls.minDistance=2.8;
   controls.maxDistance=105;
   const ambient=new THREE.HemisphereLight(0xffffff,0x938677,2);
   const sun=new THREE.DirectionalLight();
   sun.castShadow=!mobile;
   sun.shadow.mapSize.set(1024,1024);
   scene.add(ambient,sun);
   const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
   const grass=mat('#83bc65'), road=mat('#343b43'), sidewalk=mat('#c8c8bd'), white=mat('#f4f0df'), dark=mat('#303945');
   const cinema=createCinema(scene,ambient,sun,road,grass,mobile);
   const ground=new THREE.Mesh(new THREE.PlaneGeometry(220,220),grass);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

   // Procedural block-style story characters, visible in both preview and canvas export.
   let castIndex=0;
   const character=(x,z,shirtColor,hairColor,skinColor,scale=1)=>{
     const voxel=videoStyle==='voxel',film=videoStyle==='film';
     const config={...costumes[castIndex++]};
     if(config.hair==='#382a20'){
       if(voxel&&castIndex===1)config.hair='#edb437';
       if(film&&castIndex===2)config.hair='#9c9794';
     }
     if(film&&castIndex===2){config.accessory??='Glasses';config.style??='Side part';}
     skinColor=config.skin;hairColor=config.hair;
     shirtColor=config.shirt||shirtColor;
     const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(scale);scene.add(group);
     const soft=(w,h,d)=>voxel?new THREE.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,film?3:1,film?Math.min(w,h,d)*.46:Math.min(.114,Math.min(w,h,d)*.35));
     const part=(w,h,d,color,px,py,pz,materialOptions={})=>{const mesh=new THREE.Mesh(soft(w,h,d),new THREE.MeshStandardMaterial({color,...materialOptions}));mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
     // legs, torso, arms and square head
     const limb=(w,h,d,color,px,py,pz,kind='arm')=>{
       const pivot=new THREE.Group();pivot.position.set(px,py,pz);group.add(pivot);
       const upperLength=h*.54,lowerLength=h*.46;
       const segment=(parent,width,length,depth,y)=>{const mesh=new THREE.Mesh(soft(width,length,depth),new THREE.MeshStandardMaterial({color}));mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
       segment(pivot,w,upperLength,d,-upperLength/2);
       const elbow=new THREE.Group();elbow.position.y=-upperLength;pivot.add(elbow);
       const joint=new THREE.Mesh(new THREE.SphereGeometry(Math.min(w,d)*.53,10,8),new THREE.MeshStandardMaterial({color}));joint.castShadow=true;elbow.add(joint);joint.visible=!voxel;
       segment(elbow,voxel?w:w*.88,lowerLength,voxel?d:d*.88,-lowerLength/2);
       const wrist=new THREE.Group();wrist.position.y=-lowerLength;elbow.add(wrist);
       if(kind==='arm'){const hand=new THREE.Mesh(soft(w*.9,.27,d*.9),new THREE.MeshStandardMaterial({color:skinColor}));hand.position.y=-.1;hand.castShadow=true;wrist.add(hand);}
       else{const knee=new THREE.Mesh(new THREE.SphereGeometry(w*.48,10,8),new THREE.MeshStandardMaterial({color}));knee.castShadow=true;wrist.add(knee);}
       pivot.elbow=elbow;pivot.wrist=wrist;return pivot;
     };
     const leftLeg=limb(.48,.95,.5,'#26364d',-.27,1.02,0,'leg');
     const rightLeg=limb(.48,.95,.5,'#26364d',.27,1.02,0,'leg');
     const torso=part(1.12,1.25,.58,shirtColor,0,1.65,0);
     if(config.outfit==='Street'){
       torso.add(part(.82,.33,.05,'#243450',0,-.27,.3));
       torso.add(part(1.18,.36,.44,shirtColor,0,.58,-.22));
     }else if(config.outfit==='Explorer'){
       torso.add(part(1.01,1.04,.44,'#835533',0,.02,-.44));
       for(const side of [-1,1])torso.add(part(.135,1.18,.08,'#583b2d',.44*side,0,.3));
     }else if(config.outfit==='Varsity'){
       torso.add(part(1.15,.13,.62,'#fff2cf',0,-.42,0));
       torso.add(part(1.15,.06,.62,'#fff2cf',0,-.54,0));
     }
     if(config.outfit==='Racer'){
       for(const side of [-1,1])torso.add(part(.105,1.21,.045,config.accent||'#ffc755',side*.47,0,.307));
     }
     if(config.outfit==='Formal'){
       torso.add(part(.43,1.16,.04,'#faf6e9',0,0,.314));
       torso.add(part(.13,.85,.06,config.accent||'#942740',0,.06,.353));
       const knot=part(.16,.16,.07,config.accent||'#942740',0,.415,.36);knot.rotation.z=.785;torso.add(knot);
     }
     if(config.outfit==='Captain'){
       for(const k of [-1,1])for(let i=0;i<3;i++)torso.add(part(.09,.09,.08,'#fbc35a',k*.19,.19-i*.26,.36));
     }
     if(config.outfit==='Trail jacket'){
       for(const k of [-1,1])torso.add(part(.41,1.09,.14,config.accent||'#d69443',k*.29,0,.315));
     }
     if(config.outfit==='Flight jacket'){
       for(const k of [-1,1]){
         torso.add(part(.42,.36,.1,'#243349',k*.29,-.25,.34));
         torso.add(part(.43,.08,.14,config.accent||'#ff933d',k*.29,-.10,.36));
       }
       torso.add(part(1.19,.14,.68,'#243349',0,-.56,0));
     }
     if(config.outfit==='Sailor'){
       for(let j=0;j<4;j++)torso.add(part(1.14,.078,.595,'#fff9eb',0,-.43+j*.23,0));
       for(const k of [-1,1])torso.add(part(.12,.62,.09,'#d94d45',k*.105,.31,.36,k*.35));
     }
     if(config.outfit==='Pixel')for(let i=0;i<9;i+=2)torso.add(part(.22,.22,.1,config.accent||'#88efff',(i%3-1)*.23,.1-Math.floor(i/3)*.23,.38));
     const neck=part(.28,.32,.3,skinColor,0,2.38,0);
     const leftArm=limb(.38,1.15,.42,config.outfit==='Academy'?'#fff6df':shirtColor,-.77,2.18,0);
     const rightArm=limb(.38,1.15,.42,config.outfit==='Academy'?'#fff6df':shirtColor,.77,2.18,0);
     // Span the gap between the rounded chest and rotating sleeve pivots.
     if(film)for(const side of [-1,1]){
       const shoulder=part(.63,.43,.47,config.outfit==='Academy'?'#fff6df':shirtColor,side*.59,.39,0);
       shoulder.rotation.z=-side*.22;
       torso.add(shoulder);
     }
     // Pivoted head group lets the character glance and tilt naturally.
     const headGroup=new THREE.Group();headGroup.scale.setScalar(1.09);headGroup.position.set(0,2.75,0);group.add(headGroup);
     const headPart=(w,h,d,color,px,py,pz)=>{
       const mesh=new THREE.Mesh(soft(w,h,d),new THREE.MeshStandardMaterial({color}));
       mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;headGroup.add(mesh);return mesh;
     };
     styleAvatar(config,castIndex-1,headGroup,torso,hairColor,shirtColor,videoStyle);
     if(config.outfit==='Varsity'){
       headPart(1.02,.29,1.02,shirtColor,0,.6,0);
       headPart(.98,.065,.54,shirtColor,0,.49,.46);
     }
     if(config.outfit==='Street')for(const side of [-1,1])headPart(.17,.38,.35,'#292d41',side*.47,.04,0);
     const classicFace=()=>{
       const face=new THREE.Mesh(new RoundedBoxGeometry(.888,.92,.8,3,.182),new THREE.MeshStandardMaterial({color:skinColor}));
       face.castShadow=true;headGroup.add(face);
       const oval=(w,h,d,color,x,y,z)=>{
         const mesh=headPart(w,h,d,color,x,y,z);
         mesh.geometry.dispose();mesh.geometry=new THREE.SphereGeometry(1,14,10).scale(w/2,h/2,d/2);
         return mesh;
       };
       const leftEye=oval(.112,.165,.037,config.eyes||'#171717',-.19,.065,.406);
       const rightEye=oval(.112,.165,.037,config.eyes||'#171717',.19,.065,.406);
       const mouth=oval(.22,.045,.035,'#171717',0,-.17,.405);
       // Separate curved smile line so happiness reads clearly at small video sizes.
       const smileCurve=new THREE.CatmullRomCurve3([
         new THREE.Vector3(-.16,-.16,.407),new THREE.Vector3(-.09,-.215,.41),
         new THREE.Vector3(0,-.235,.412),new THREE.Vector3(.09,-.215,.41),
         new THREE.Vector3(.16,-.16,.407)
       ]);
       const smile=new THREE.Mesh(new THREE.TubeGeometry(smileCurve,18,.014,6,false),new THREE.MeshStandardMaterial({color:'#542323'}));
       smile.visible=false;headGroup.add(smile);
       const leftBrow=headPart(.15,.035,.035,'#171717',-.19,.27,.407);
       const rightBrow=headPart(.15,.035,.035,'#171717',.19,.27,.407);
       return {leftEye,rightEye,mouth,smile,leftBrow,rightBrow};
     };
     const {leftEye,rightEye,mouth,smile,leftBrow,rightBrow}=videoStyle==='classic'
       ?classicFace():buildFace(headGroup,videoStyle,config,castIndex-1);
     // Each shoe inherits its ankle. The shirt details and shoulders follow the chest.
     for(const leg of [leftLeg,rightLeg]){
       const shoe=part(.55,.22,.72,'#20242c',0,.04,.06);
       leg.wrist.add(shoe);
       shoe.add(part(.484,.139,.193,'#f8f1df',0,-.018,.266));
       shoe.add(part(.303,.042,.084,config.accent||'#fff2ce',0,.106,.144));
       shoe.add(part(.56,.055,.73,'#edece1',0,-.093,0));
     }
     // Watch and jacket piping inherit the gesture and torso transforms.
     leftArm.wrist.add(part(.37,.115,.395,'#253446',0,.085,0));
     leftArm.wrist.add(part(.18,.15,.04,'#9addde',0,.085,.206,{roughness:.22}));
     const spine=new THREE.Group();spine.position.y=1.02;group.add(spine);
     const tailored=['Classic','Academy','Festival'].includes(config.outfit);
     for(const arm of [leftArm,rightArm]){
       arm.wrist.add(part(.36,.105,.397,config.accent||'#fff2ce',0,.053,0));
     }
     const trim=tailored?[]:[part(.034,1.06,.025,'#eee9dc',0,1.63,.299),part(.26,.055,.04,'#253446',-.32,1.68,.34),part(.22,.24,.06,'#d0dae1',-.32,1.54,.31)];
     part(1.02,.13,.6,'#26364d',0,1.02,0);
     for(const node of [torso,neck,leftArm,rightArm,headGroup,...trim]){
       spine.add(node);node.position.y-=1.02;
     }
     if(videoStyle==='classic'){
       const earMat=new THREE.MeshStandardMaterial({color:skinColor});
       for(const side of [-1,1]){const ear=new THREE.Mesh(soft(.13,.22,.18),earMat);ear.position.set(side*.44,0,0);ear.castShadow=true;headGroup.add(ear);}
       const glint=new THREE.MeshBasicMaterial({color:'#fffaf2'});
       for(const eye of [leftEye,rightEye]){
         const dot=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),glint);
         dot.position.set(-.017,.035,.017);eye.add(dot);
       }
     }
     const tear=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:'#7dd8fc'}));
     tear.geometry.scale(.8,1.56,.65);tear.position.set(-.22,0,.441);tear.visible=false;headGroup.add(tear);
     const locks=headGroup.getObjectByName('Sculpted hair');
     const hem=new THREE.Group();
     torso.add(hem);
     const scarf=config.accessory==='Scarf';
     hem.position.set(0,scarf?.58:-.22,scarf?-.36:-.32);
     for(const side of [-1,1]){
       const length=scarf?(side===1?.89:.67):.42;
       hem.add(part(scarf?.18:.49,length,.057,scarf?config.accent||'#ffc755':shirtColor,side*(scarf?.114:.26),-length/2,0));
     }
     return {hem,locks,tear,group,spine,leftArm,rightArm,leftLeg,rightLeg,headGroup,leftEye,rightEye,mouth,smile,leftBrow,rightBrow,torso};
   };
   const leadCharacter=character(-1.15,7,leadColor,'#30231e','#c98f68',1.35);
   const friendCharacter=character(2.05,8.5,friendColor,'#382a20','#e0ad83',1.2);
   // Facial visibility is controlled by each script, not by character color.
   const characters=[leadCharacter,friendCharacter];
   const extraCharacters=['#48a56b','#e4b34d','#9165c8'].map((color,i)=>character(5+i*2,9,color,'#392c24','#d4a17b',1.2));
   extraCharacters.forEach(c=>c.group.visible=false);
   const cast=[...characters,...extraCharacters];
   // Shared lightweight contact shadows for mobile, where shadow maps are disabled.
   const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
   const ink=shadowCanvas.getContext('2d'),fade=ink.createRadialGradient(32,32,0,32,32,32);
   fade.addColorStop(0,'rgba(13,20,32,.46)');fade.addColorStop(1,'rgba(13,20,32,0)');
   ink.fillStyle=fade;ink.fillRect(0,0,64,64);
   const shadowMap=new THREE.CanvasTexture(shadowCanvas);
   const contact=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
   const shadows=cast.map(()=>{
     const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,1.72),contact);
     shadow.rotation.x=-Math.PI/2;scene.add(shadow);return shadow;
   });


   const box=(w,h,d,material,x,y,z,cast=true)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;};
   if(videoStyle==='film'&&!shorts){
     const key=new THREE.DirectionalLight('#ffad77',.72);
     key.position.set(-4,3,5);scene.add(key);
     const edge=new THREE.DirectionalLight('#89bfff',1.6);
     edge.position.set(3,2,-4);scene.add(edge);
   }
   const townStart=scene.children.length;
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
   const water=new THREE.Mesh(new THREE.CylinderGeometry(3.25,3.25,.16,24),cinema.pool);water.position.set(42,.77,-40);scene.add(water);
   const fountainJet=new THREE.Mesh(new THREE.CylinderGeometry(.22,.35,2.2,12),mat('#8ddcf0'));fountainJet.position.set(42,1.8,-40);scene.add(fountainJet);
   // Houses, apartment blocks and small shops around the same road network.
   const house=(x,z,w=10,d=9,color='#f1dfc3',roof='#a94f3e')=>{
     cinema.facade(x,z,w,d);
     box(w,5,d,mat(color),x,2.6,z);
     const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,3.5,4),mat(roof));
     roofMesh.position.set(x,6.8,z);roofMesh.rotation.y=Math.PI/4;roofMesh.castShadow=true;scene.add(roofMesh);
     box(1.5,2.5,.16,mat('#654b3c'),x,1.35,z+d/2+.09);
     for(const wx of [-w*.28,w*.28])box(1.5,1.35,.16,cinema.glass,x+wx,3.15,z+d/2+.1);
     box(w+.6,.25,d+.6,mat('#d8d0bc'),x,.18,z,false);
   };
   const apartment=(x,z,color='#e5e2d8')=>{
     box(12,16,10,mat(color),x,8,z);
     box(12.5,.5,10.5,mat('#555c69'),x,16.2,z);
     for(let floor=0;floor<4;floor++)for(let col=0;col<3;col++)box(1.7,1.8,.13,cinema.glass,x-3.8+col*3.8,3+floor*3.5,z+5.08);
     box(2.2,3,.18,mat('#5b493d'),x,1.7,z+5.1);
   };
   house(-31,-34,11,10,'#f1d7b7','#b45c45');house(-55,-35,10,9,'#d9e6dc','#657c8e');
   house(-30,31,11,10,'#f4e6ce','#8c5848');house(-55,33,10,10,'#d5e0ed','#5d6d91');
   house(30,31,10,10,'#f2d8c4','#9b5747');house(55,31,11,10,'#e1e8d7','#657d5c');
   apartment(54,-9,'#e3ddd0');apartment(-48,-7,'#d9e3e8');
   // Corner shop.
   box(13,5,9,mat('#e9c47a'),4,2.6,-62);box(13.3,.7,9.3,mat('#c75c46'),4,5.4,-62);
   box(8,1.2,.18,cinema.glass,4,3.3,-57.4);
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
   const seams=new THREE.Group();ball.add(seams);
   const seamMaterial=mat('#502919');
   for(const [x,y] of [[0,0],[Math.PI/2,0],[0,Math.PI/2]]){
     const seam=new THREE.Mesh(new THREE.TorusGeometry(.42,.013,5,32),seamMaterial);
     seam.rotation.set(x,y,0);seams.add(seam);
   }
   ball.visible=false;
   const physics=new RAPIER.World({x:0,y:-9.81,z:0});
   const floor=physics.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,-.1,0));physics.createCollider(RAPIER.ColliderDesc.cuboid(100,.1,100).setFriction(.8),floor);
   const ballBody=physics.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(35,.45,65).setLinearDamping(.25).setCcdEnabled(true));physics.createCollider(RAPIER.ColliderDesc.ball(.42).setMass(.43).setRestitution(.72).setFriction(.65),ballBody);
   let released=null,accumulator=0;
   const basketStart=scene.children.length;
   const hoop=new THREE.Mesh(new THREE.TorusGeometry(.65,.065,8,32),mat('#e76c32'));hoop.rotation.x=Math.PI/2;hoop.position.set(35,4,79);scene.add(hoop);box(.2,4,.2,mat('#444444'),35,2,81);box(3,1.8,.15,white,35,4.5,80);
   const hoopParts=scene.children.slice(basketStart);
   const foodProp=new THREE.Group();scene.add(foodProp);const foodBun=new THREE.Mesh(new THREE.SphereGeometry(.27,16,8),mat('#dca34f'));foodBun.scale.y=.55;foodProp.add(foodBun);const patty=new THREE.Mesh(new THREE.BoxGeometry(.48,.09,.48),mat('#67402b'));foodProp.add(patty);foodProp.visible=false;
   const meals=cast.map((_,n)=>{const prop=n?foodProp.clone():foodProp;scene.add(prop);return prop;});
   const handPoint=new THREE.Vector3(),mouthPoint=new THREE.Vector3();

   for(const [x,z] of [[-65,65],[-65,-65]]){box(18,.2,26,mat('#d7c5a9'),x+1,.1,z+6);box(18,17,.25,mat('#e6ded0'),x+1,8.5,z-7);box(.25,17,26,mat('#e6ded0'),x-8,8.5,z+6);}
   box(5,.7,2,mat('#527fa1'),-69,.6,61);box(5,1.6,.5,mat('#527fa1'),-69,1.3,60);box(3,.2,2,mat('#a7794c'),-65,1.2,65);box(3,.2,2,mat('#a7794c'),-69,1.1,-65);box(3,.2,2,mat('#a7794c'),-62,1.1,-65);box(7,2.5,.15,mat('#345d48'),-65,3,-71.8);
   // Furnished interior sets, open toward the camera.
   box(6,.035,4,mat('#9d7462'),-65,.24,65,false);box(4,2.1,.2,mat('#303945'),-62,2.2,58.3);box(4.3,.25,1,mat('#a7794c'),-62,1,58.8);box(2,3,.35,cinema.glass,-68,3,58.3);box(1.8,.12,.6,mat('#eeeeee'),-68,1.45,58.7);for(const x of [-69,-65,-61]){box(1.5,.15,1.2,mat('#a7794c'),x,1.3,-64);box(.12,1.2,.12,dark,x,.7,-64);box(1,.15,1,mat('#527fa1'),x,.7,-62.8);}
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
   [[-81,-56],[-18,-55],[20,-59],[67,-54],[-81,55],[-18,57],[20,57],[68,55],[25,-24],[59,-24],[25,-55],[58,-55]].forEach(([x,z])=>tree(x,z,.9));
   for(let x=28;x<=57;x+=9){tree(x===37?33:x,-26,.7);tree(x,-54,.7);}
   // Streetlights along sidewalks.
   const lampMat=mat('#343a43'), bulbMat=new THREE.MeshStandardMaterial({color:'#fff1b8',emissive:'#e6bd69',emissiveIntensity:.35});
   [[-10,-18],[10,-18],[-10,18],[10,18],[-67,0],[67,0],[0,-67],[0,67]].forEach(([x,z])=>{box(.18,5,.18,lampMat,x,2.5,z);box(1.5,.15,.18,lampMat,x+.65,4.85,z);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),bulbMat);bulb.position.set(x+1.3,4.7,z);scene.add(bulb);});
   // Small garden plots and hedges make the blocks feel lived in.
   for(const [x,z] of [[-43,-23],[-43,22],[43,22],[43,-23]]){box(9,.55,1.1,mat('#397b3e'),x,.35,z);box(1.1,.55,8,mat('#397b3e'),x-4,.35,z);}
   cinema.furnish();
   const movingProps=new Set([ball,...hoopParts,...meals]);
   batchTown(scene,scene.children.slice(townStart).filter(obj=>!movingProps.has(obj)),cinema.glass);
   const switchSet=setSwitcher(scene,[ground,...scene.children.slice(townStart).filter(obj=>!movingProps.has(obj))]);
   // The paused preview is a still image, not a full-speed background WebGL loop.
   // Coalesce viewport changes and avoid reallocating unchanged drawing buffers.
   let lastSeek=-1,lastVisual=null;
   const showWorld=worldLayer(scene);
   let frame,resizePending=true,idleDirty=true,previewVisible=true,contextLost=false;
   let lastIdleFrame=-Infinity,lastSceneObject=null,lastPlanObject=null,lastSceneIndex=-1,lastFrameWasPlaying=false;
   const portraitShots=[{angle:'Portrait',at:0,subject:-1}];
   const fallbackPlan={location:'road',shot:'pair'};
   const invalidate=()=>{idleDirty=true;};
   const resize=()=>{resizePending=true;invalidate();};
   const observer=new ResizeObserver(resize);observer.observe(host);
   const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{previewVisible=entries[0]?.isIntersecting??true;if(previewVisible)invalidate();}):null;
   visibilityObserver?.observe(host);
   controls.addEventListener('change',invalidate);
   const onContextLost=event=>{
     event.preventDefault();contextLost=true;
     if(exportLock.current)jobRef.current?.abort(new Error('Graphics interrupted. Retry once the preview recovers.'));
     else if(playingRef.current)stop();
     const message='3D preview temporarily unavailable. Waiting for graphics recovery…';setGraphicsError(message);setStatus(message);
   };
   const onContextRestored=()=>{contextLost=false;resize();setGraphicsError('');setStatus('3D preview recovered');};
   renderer.domElement.addEventListener('webglcontextlost',onContextLost);
   renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
   
   const sequenceTime=idx=>sceneActionsRef.current[idx]?.offset||0;
   const desiredTarget=new THREE.Vector3(),desiredPos=new THREE.Vector3();
   let previousLocation=null,previousTime=0,previousIndex=-1;
   // The drawing buffer follows the export, independent of CSS and device pixel ratio.
   const gl=renderer.getContext();
   const maxBuffer=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
   const maxViewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
   const sizeRenderer=(w,h)=>{
     if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
     camera.aspect=w/h;camera.updateProjectionMatrix();
   };
   let previewScale=1,slow=0,fast=0,lastTick=0;
   const sizePreview=()=>{
     resizePending=false;
     const scale=playingRef.current&&!exportLock.current?previewScale:1;
     sizeRenderer(Math.max(1,Math.round(host.clientWidth*scale)),Math.max(1,Math.round(host.clientHeight*scale)));
   };
   restorePreviewRef.current=()=>{
     if(!contextLost)sizePreview();
     invalidate();
   };
   const animate=(now=performance.now(),sample=null)=>{
     if(!sample){
       frame=requestAnimationFrame(animate);
       if(exportLock.current)return;
     }else if(contextLost)throw new Error('3D graphics interrupted');
     if(sample?.time===0){
       previousLocation=null;previousIndex=-1;released=null;accumulator=0;
       camera.userData.directorCut=null;
       ballBody.setTranslation({x:35,y:.45,z:65},true);
       ballBody.setLinvel({x:0,y:0,z:0},true);
     }
     if(contextLost)return;
     const isPlaying=playingRef.current,idx=activeRef.current;
     const activeScene=timelineScenesRef.current[idx],plan=storyPlanRef.current[idx]||fallbackPlan;
     const sceneChanged=lastVisual!==visual.current||lastSeek!==seekRef.current||activeScene!==lastSceneObject||plan!==lastPlanObject||idx!==lastSceneIndex||lastFrameWasPlaying;
     if(!isPlaying){
       if(!previewVisible||document.hidden||(!idleDirty&&!sceneChanged))return;
       if(now-lastIdleFrame<100)return;
       lastIdleFrame=now;
     }
     lastVisual=visual.current;lastSeek=seekRef.current;idleDirty=false;
     lastSceneObject=activeScene;lastPlanObject=plan;lastSceneIndex=idx;
     if(sample){
       const {width,height}=sample;
       if(sample.time===0||renderer.domElement.width!==width||renderer.domElement.height!==height){
         if(width>Math.min(maxBuffer,maxViewport[0])||height>Math.min(maxBuffer,maxViewport[1]))
           throw new Error('Resolution exceeds the graphics limit. Choose a lower resolution.');
         sizeRenderer(width,height);
         if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)
           throw new Error('Graphics memory unavailable at this resolution. Try 720p or 480p.');
       }
     }else{
       // Only adapt the playing preview. The encoder always gets the requested pixels.
       if(mobile&&isPlaying&&lastFrameWasPlaying&&lastTick){
         const frameMs=now-lastTick;
         slow=frameMs>44?slow+1:0;
         fast=frameMs<26?fast+1:0;
         if(slow>=5||fast>=90){
           const next=THREE.MathUtils.clamp(previewScale+(slow>=5?-.2:.2),.6,1);
           if(next!==previewScale){previewScale=next;resizePending=true;}
           slow=fast=0;
         }
       }
       lastTick=now;
       if(resizePending||isPlaying!==lastFrameWasPlaying)sizePreview();
     }
     lastFrameWasPlaying=isPlaying;
     const local=isPlaying?(masterTimeRef.current??0):seekRef.current;
     const elapsed=sample?.time??(sequenceTime(idx)+local);
     const dt=sample?.dt??Math.min(.08,Math.max(0,elapsed-previousTime));
     previousTime=elapsed;
     const light=activeScene?.light||plan.lighting||environment;
     const lever=plan.props?.find(p=>p.type==='Lever');
     const power=lever?.trigger===-2?1:lever?.trigger>=0?THREE.MathUtils.smoothstep(local/activeScene.duration,lever.trigger,lever.trigger+.14):0;
     switchSet(shorts?plan.location:styleSet(videoStyle,plan),elapsed,power);
     cinema.ripples.value=elapsed;
     fountainJet.scale.y=1+.12*Math.sin(elapsed*2.7);
     fountainJet.position.y=.77+1.1*fountainJet.scale.y;
     cinema.update(light,plan.location,bulbMat,visual.current.finish?.lighting);
     const sequence=sceneActionsRef.current[idx];
     if(!sequence){showWorld([]);cast.forEach(c=>c.group.visible=false);shadows.forEach(m=>m.visible=false);meals.forEach(m=>m.visible=false);ball.visible=false;cinema.frame(camera,controls.target,light);renderer.render(scene,camera);return;}

     const fraction=Math.min(1,local/activeScene.duration);
     const style=activeScene?.cameraOverride||cameraStyle;
     const ground=({sports:.22,road:.221,cafe:.221,shop:.21,park:.17,interior:.21,classroom:.21})[plan.location]??.01;
     const anchor=anchors[plan.location]||anchors.road;
     const pieces=plan.props??activeScene.props??[];
     const models=showWorld(pieces,anchor,ground,fraction,elapsed);
     let shotActor=0,action='idle',cut=idx!==previousIndex||!isPlaying||sample?.time===0;
     if(!shorts){
     const states=sampleCast(sequence,local);
     for(let i=0;i<states.length;i++){
       const lane=activeScene.keys?.[names[i]];
       if(!lane?.length)continue;
       const [x,z,turn]=sampleKeys(lane,fraction);
       const a=states[i];states[i]={...a,x:a.x+x,z:a.z+z,yaw:a.yaw+turn*Math.PI/180};
     }
     const cue=sequence.cues.findLast(c=>c.at<=local)||sequence.cues[0];
     const basket=plan.ballType==='basketball';
     for(const part of hoopParts)part.visible=basket;
     const playing=states.filter(s=>s.e&&!['idle','receive'].includes(s.e.action));
     const propEvent=playing.find(s=>sports.has(s.e.action))?.e;
     const focus=propEvent||playing.find(s=>s.e.action==='talk')?.e||playing[0]?.e||states.find(s=>s.e)?.e;
     const actor=focus?.n??0;shotActor=actor;action=focus?.action||'idle';
     const interactive=(plan.props??activeScene.props)?.filter(p=>p.trigger>=0&&['Gate','Chest','Beacon','Crystal','Switch','Lever','Mailbox','Lantern'].includes(p.type))||[];
     const prop=interactive.find(p=>fraction>=p.trigger-.17&&fraction<=p.trigger+.32);
     const path=propEvent?ballPath(states,propEvent,ground,basket):null;
     const expression=sceneExpressionsRef.current[idx]||'neutral';
     cut=previousLocation!==plan.location||idx<previousIndex||!isPlaying||sample?.time===0||(!sample&&local<.04&&idx===0);
     if(cut||previousIndex!==idx){released=null;accumulator=0;}
     previousLocation=plan.location;previousIndex=idx;
     cast.forEach((c,i)=>{
       const state=states[i],event=state.e;
       c.group.visible=sequence.visible[i];
       if(!c.group.visible){shadows[i].visible=false;meals[i].visible=false;return;}
       poseRig(c,state,elapsed,i,ground,propEvent?.target===i?path.receive:0);
       if(prop&&((i===actor&&canReach(prop.type,action))||event?.action==='pull-lever'&&prop.type==='Lever'||i===actor&&action==='idle')&&cue.held==null){
         const dx=anchor[0]+prop.x-state.x,dz=anchor[1]+prop.z-state.z;
         const reach=THREE.MathUtils.smoothstep(fraction,Math.max(0,prop.trigger-.17),prop.trigger+.03)*
           (1-THREE.MathUtils.smoothstep(fraction,prop.trigger+.14,prop.trigger+.32));
         const yaw=Math.atan2(dx,dz)-state.yaw;
         c.group.rotation.y+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*reach;
         c.spine.rotation.x+=reach*(prop.type==='Chest'?.36:.13);
         if(prop.type!=='Lever'&&!canReach(prop.type,action))c.rightArm.rotation.x-=reach*(prop.type==='Chest'?1.1:1.5);
         c.headGroup.rotation.x+=reach*.12;
         const leverAngle=-.53+1.06*power;
         const handle=new THREE.Vector3(anchor[0]+prop.x,ground+prop.size*({Lever:1.75+.68*Math.cos(leverAngle),Mailbox:2.4,Lantern:1.82,Switch:2.34,Chest:1,Gate:2,Beacon:3.4,Crystal:1.4}[prop.type]),anchor[1]+prop.z);
         if(prop.type==='Mailbox'||prop.type==='Lantern'){
           const a=prop.angle*Math.PI/180;
           const open=1.53*THREE.MathUtils.smoothstep(fraction,prop.trigger,prop.trigger+.14);
           const front=prop.type==='Mailbox'?.57+.58*Math.sin(open)+.06*Math.cos(open):.27;
           if(prop.type==='Mailbox')handle.y=ground+prop.size*(1.82+.58*Math.cos(open)-.06*Math.sin(open));
           handle.x+=prop.size*front*Math.sin(a);handle.z+=prop.size*front*Math.cos(a);
         }
         if(prop.type==='Lever'){
           const offset=.68*Math.sin(leverAngle)*prop.size;
           handle.x+=offset*Math.sin(prop.angle*Math.PI/180);handle.z+=offset*Math.cos(prop.angle*Math.PI/180);
         }
         const side=c.group.worldToLocal(handle.clone()).x;
         const left=canReach(prop.type,action)?dx>0:side<-.1;
         reachHand(left?c.leftArm:c.rightArm,handle,reach);
       }
       if(cue.held===i&&!propEvent){
         for(const [arm,side] of [[c.leftArm,-1],[c.rightArm,1]]){
           arm.rotation.set(-.86,0,-side*.32,'XZY');arm.elbow.rotation.x=-.94;
         }
       }
       const shadow=shadows[i];
       shadow.visible=c.group.visible;
       shadow.position.set(state.x,ground+.028,state.z);
       const height=Math.max(0,c.group.position.y-ground),spread=1/(1+height*.32);
       const length=light==='sunset'?1.68:light==='night'?1.04:1.2;
       shadow.scale.set(spread*length,spread,1);
       shadow.rotation.z=.65;
       shadow.scale.y*=1+.13*Math.abs(Math.sin(state.yaw));
       shadow.material.opacity=light==='night'?.54:light==='sunset'?.79:.92;
       shadow.position.x+=(length-1)*.74;
       shadow.position.z-=(length-1)*.74;
       const meal=meals[i];
       meal.visible=(cue.food.includes(i)||event?.action==='eat')&&!pieces.some(p=>p.owner===i);
       if(meal.visible){
         const eating=event?.action==='eat',bite=eating?Math.sin(2*Math.PI*state.u)**2:0;
         c.rightArm.wrist.getWorldPosition(handPoint);c.mouth.getWorldPosition(mouthPoint);
         mouthPoint.z+=.18;
         meal.position.copy(handPoint).lerp(mouthPoint,bite*.94);
         const size=eating?1-.45*THREE.MathUtils.smoothstep(state.u,.25,.39)-.55*THREE.MathUtils.smoothstep(state.u,.75,.94):1;
         meal.scale.setScalar(size*1.25);
       }
     });
     greet(cast,states,ground);
     pieces.forEach((p,j)=>{
       if(!portable(p.type)||!Number.isInteger(p.owner)||!cast[p.owner])return;
       const c=cast[p.owner];
       models[j].visible=c.group.visible;
       if(c.group.visible)holdItem(models[j],p,c,fraction,reachHand);
     });
     ball.visible=!!path||cue.held!=null||!!cue.rest||plan.location==='sports'&&!pieces.some(p=>ballTypes.includes(p.type));
     ball.material.color.set(basket?'#df8733':'#eeeeee');ballMarks.visible=!basket;seams.visible=basket;
     if(path){
       const u=states[propEvent.n].u;
       if(['shoot','kick'].includes(propEvent.action)&&u>=.92){
         if(released!==propEvent){
           released=propEvent;accumulator=0;
           ballBody.setTranslation(path,true);
           ballBody.setLinvel({x:0,y:basket?-4:1.45,z:basket?.25:1.2},true);
         }
         accumulator+=dt;
         for(let n=0;n<5&&accumulator>=1/60;n++){physics.timestep=1/60;physics.step();accumulator-=1/60;}
         ball.position.copy(ballBody.translation());
       }else{
         ball.position.copy(path);
         if(propEvent.action==='shoot'&&u<.34){
           cast[propEvent.n].rightArm.wrist.getWorldPosition(handPoint);
           cast[propEvent.n].leftArm.wrist.getWorldPosition(mouthPoint);
           handPoint.lerp(mouthPoint,.5).addScaledVector(new THREE.Vector3(0,0,1),.48);
           ball.position.lerp(handPoint,1-THREE.MathUtils.smoothstep(u,.26,.34));
         }
       }
       ball.rotation.x=u*12;
     }else if(cue.held!=null){
       const c=cast[cue.held];
       c.rightArm.wrist.getWorldPosition(handPoint);
       c.leftArm.wrist.getWorldPosition(mouthPoint);
       ball.position.copy(handPoint).lerp(mouthPoint,.5);
       ball.position.x+=.32*Math.sin(states[cue.held].yaw);
       ball.position.z+=.32*Math.cos(states[cue.held].yaw);
       ball.rotation.x=0;
     }else if(cue.rest){
       const {x,z,time}=cue.rest;
       ball.position.set(x,ground+.43+heightAfterDrop(elapsed-time,basket),z);
       ball.rotation.x=Math.min(2,elapsed-time)*3;
     }else if(ball.visible){
       let owner=sequence.initialOwner;
       for(const track of sequence.tracks)for(const clip of track)if(clip.action==='pass'&&clip.end<=local)owner=clip.target;
       const carrier=states[owner??actor];
       ball.position.set(carrier.x+Math.sin(carrier.yaw),ground+.43,carrier.z+Math.cos(carrier.yaw));
     }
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
       if(talking){
         const voiced=sample?sample.voiced:!!voiceAudioRef.current||!isPlaying;
         const speech=voiced?lips(voiceEnvelopeRef.current,brightnessRef.current,elapsed):null;
         const energy=speech?.energy??.35*Math.abs(Math.sin(elapsed*10));
         c.leftBrow.position.y+=energy*.048;c.rightBrow.position.y+=energy*.034;
         c.headGroup.rotation.x+=energy*.046;
         if(energy>.05){
           const bright=speech?.bright??.55;
           c.mouth.visible=true;c.smile.visible=false;
           c.mouth.scale.set(speech?.width??(.82+bright*.52),speech?.open??(.9+energy*(4-bright)),1);
           c.mouth.position.y-=energy*.028;
           c.leftEye.scale.y*=1-.09*energy;
           c.rightEye.scale.y*=1-.08*energy;
         }else if(kind!=='happy')c.mouth.scale.y=.7;
       }
     };
     cast.forEach((c,i)=>{
       if(!c.group.visible)return;
       c.tear.visible=false;
       const visible=!(i===1&&sceneBlankFaceRef.current[idx]);
       for(const feature of [c.leftEye,c.rightEye,c.mouth,c.smile,c.leftBrow,c.rightBrow])feature.visible=visible;
       if(!visible)return;
       const event=states[i].e;
       const named=plan.faces[i],manual=activeScene?.expression&&activeScene.expression!=='auto';
       const mood=activeScene.faces?.[ids[i]]||(manual&&i===actor?expression:actionMood(event?.action)||named||(i===actor&&!Object.keys(plan.faces).length?expression:'neutral'));
       const speaking=plan.speaker>=0?plan.speaker===i:event?.action==='talk';
       setFace(c,mood,(isPlaying||local>0)&&speaking);
       const listener=!speaking&&plan.speaker>=0&&sequence.visible[plan.speaker]&&(!event||['idle','look'].includes(event.action));
       const manualFace=(manual&&i===actor)||activeScene.faces?.[ids[i]];
       react(c,manualFace?undefined:event?.action,states[i].u,speaking,listener,fraction);
       const gaze=listener?states[plan.speaker]:event&&['look','talk','pass','point','approach','respond','high-five','handshake'].includes(event.action)&&states[event.target];
       const glance=gaze?Math.tanh(gaze.x-states[i].x)*.027:0;
       if(listener)c.headGroup.rotation.y+=glance*8*Math.sin(fraction*Math.PI);
       c.leftEye.position.x=-.19+glance;c.rightEye.position.x=.19+glance;
       if(mood==='sad')c.headGroup.rotation.x+=.16;
       if(mood==='surprised')c.headGroup.rotation.x-=.14;
       if(videoStyle==='film'){
         c.leftBrow.position.y-=.078;c.rightBrow.position.y-=.078;
         c.mouth.position.z=.446+Math.min(0,c.mouth.position.y+.19)*.32;
       }
       const beat=Math.sin(Math.PI*fraction)**2;
       if(mood==='happy'){
         c.leftEye.scale.y*=1-.17*beat;c.rightEye.scale.y*=1-.17*beat;
         c.leftBrow.rotation.z=.11*beat;c.rightBrow.rotation.z=-.11*beat;
       }
       if(mood==='sad'||mood==='scared')c.mouth.rotation.z+=.09*beat*Math.sin(elapsed*4+i);
       if(listener)c.rightBrow.position.y+=.036*beat;
       const blink=blinkAt(elapsed,i,manualFace?undefined:event?.action);
       const attentive=event?.action==='look'||event?.action==='respond';
       if(attentive)c.headGroup.rotation.x+=.068*states[i].w*Math.sin(states[i].u*2*Math.PI);
       if(mood==='scared')c.leftBrow.rotation.z+=.12*Math.sin(elapsed*5);
       if(mood==='happy')c.headGroup.rotation.z+=.04*Math.sin(elapsed*2.3+i);
       c.leftEye.scale.y*=blink;c.rightEye.scale.y*=blink;
     });
     // Keep simultaneous performers and the ball inside the horizontal field of view.
     const subjects=playing.length?playing.map(s=>s.e.n):cast.map((_,i)=>i).filter(i=>sequence.visible[i]);
     if(focus?.target!=null&&['pass','look','point','approach','high-five','handshake'].includes(action))subjects.push(focus.target);
     if(plan.shot==='dialogue'&&sequence.visible.filter(Boolean).length===2){
       sequence.visible.forEach((v,n)=>{if(v)subjects.push(n);});
     }
     if(cue.held!=null)subjects.push(cue.held);
     for(const p of pieces)if(sequence.visible[p.owner])subjects.push(p.owner);
     const points=[...new Set(subjects)].map(i=>cast[i].group.position);
     if(path||cue.rest)points.push(ball.position);
     if(!propEvent)for(const p of interactive){
       const x=anchor[0]+p.x,z=anchor[1]+p.z;
       const pad=Math.max(0,(p.type==='Gate'?2.35:.85)*p.size-1);
       points.push({x:x-pad,z},{x:x+pad,z});
     }
     for(const p of pieces)if(vehicles.includes(p.type)||p.type==='Laptop'){
       const pad=({Train:3.5,Car:2,Airplane:3.1,Laptop:.45})[p.type]*p.size;
       for(const sign of [-1,1])points.push({x:anchor[0]+p.x+sign*pad,z:anchor[1]+p.z});
     }
     const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
     const left=Math.min(...xs),right=Math.max(...xs),near=Math.max(...zs),far=Math.min(...zs);
     const wide=style==='wide'?1.35:style==='close'?.83:1;
     const zoom=Math.max(7.8*wide,(right-left+3.25)/(.79*camera.aspect)*Math.max(1,wide));
     const mid=(left+right)/2;
     desiredTarget.set(mid,ground+1.92+(path?Math.max(0,path.y-4)*.38:0),(near+far)/2);
     desiredPos.set(mid+Math.min(1.4,zoom*.12),ground+3.55+(near-far)*.42,near+zoom);
     // Shoot downfield, from behind the player, so the goal does not obscure the kick.
     if(['kick','shoot'].includes(action)){
       const player=states[actor];
       desiredPos.set(player.x+4.6,ground+5.3,player.z-9.5);
       const aim=THREE.MathUtils.smoothstep(states[actor].u,.30,.89);
       desiredTarget.set(player.x+(35-player.x)*aim,ground+(action==='shoot'?2.8:1.9),player.z+2.2+aim*7.4);
       desiredPos.x+=aim*1.6;desiredPos.z+=aim*4;
     }
     if(style==='cinematic'&&!['kick','shoot'].includes(action)){
       const travel=THREE.MathUtils.smootherstep(local,0,Math.max(.1,activeScene?.duration||4));
       const direction=idx%2?-1:1;
       const move=points.length===1&&!interactive.length?trackMove(states[actor],camera.aspect):null;
       if(move){
         desiredTarget.x+=move.lead;
         desiredPos.x+=move.arc-move.lead*.42;
         desiredPos.y-=move.lower;
       }
       const establishing=plan.shot==='establish';
       const reaction=plan.shot==='reaction';
       const push=establishing?1.75:reaction?1.25:.65;
       if(plan.shot==='dialogue'){
         const speakerSide=states[actor].x<mid?-1:1;
         desiredPos.x-=speakerSide*.74;
         desiredTarget.x+=speakerSide*Math.min(.23,(right-left)*.05);
         desiredPos.y-=.34;
       }
       desiredPos.x+=direction*(travel-.5)*Math.min(zoom*.2,1.9);
       desiredPos.y+=(establishing?.98:.25)*(1-travel);
       desiredPos.z+=push*(1-travel);
       if(reaction&&points.length===1){
         desiredPos.z-=Math.min(.95,zoom*.1)*travel;
         desiredTarget.y+=.44*travel;
       }
     }
       const follow=ids.indexOf(activeScene.follow);
       if(follow>=0&&sequence.visible[follow]){
         const subject=cast[follow].group.position;
         desiredTarget.set(subject.x,subject.y+(activeScene.headline?2.48:2.15),subject.z);
         desiredPos.set(subject.x+.54,subject.y+2.82,subject.z+(style==='close'?5.7:style==='wide'?10:8.2));
       }
     }else{
       previousIndex=idx;
       for(const c of cast)c.group.visible=false;
       for(const m of [...meals,...shadows,...hoopParts,ball])m.visible=false;
       const drift=(idx%2?-1:1)*(fraction-.5);
       desiredTarget.set(anchor[0],ground+2.8,anchor[1]-5);
       desiredPos.set(anchor[0]+drift*4,ground+3.3+fraction*.55,anchor[1]+(style==='wide'?10:style==='close'?4:7)-fraction*2);
     }
     const {captions:showCaptions,voice:voiced}=visual.current;
     const finish=shotOptions(activeScene,visual.current.finish,plan);
     const travel=THREE.MathUtils.smootherstep(fraction,0,1);
     if(finish?.motion==='Rise')desiredPos.y+=travel*2.4;
     if(finish?.motion==='Push in')desiredPos.lerp(desiredTarget,travel*.14);
     if(finish?.motion==='Arc'){
       const angle=(travel-.5)*.42,dx=desiredPos.x-desiredTarget.x,dz=desiredPos.z-desiredTarget.z;
       desiredPos.x=desiredTarget.x+dx*Math.cos(angle)+dz*Math.sin(angle);
       desiredPos.z=desiredTarget.z+dz*Math.cos(angle)-dx*Math.sin(angle);
     }
     const layer=overlay.current;
       if(!sample&&layer){
         const w=renderer.domElement.width,h=renderer.domElement.height;
         if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
         const ctx=layer.getContext('2d');ctx.clearRect(0,0,w,h);composite(ctx,activeScene,local,elapsed,idx,timelineScenesRef.current.length,shorts,showCaptions,finish,voiced?voiceEnvelopeRef.current:null);
       }
     const portrait=!shorts&&videoStyle==='film'&&(!finish?.motion||finish.motion==='Original')
       &&autoPortrait(activeScene,plan,action,style);
     const shots=portrait?portraitShots:activeScene.shots;
     const directed=!shorts&&frameShot(shots,fraction,activeScene.duration,sequence.visible,plan.speaker,shotActor,cast,desiredPos,desiredTarget,camera.aspect);
     if(portrait&&directed){
       // Stage dialogue at a three-quarter angle without overriding keyed turns.
       const speaker=sequence.visible[plan.speaker]?plan.speaker:shotActor;
       const subject=cast[speaker];
       if(subject&&!activeScene.keys?.[names[speaker]]?.length){
         subject.group.rotation.y=.46*Math.sin(subject.group.rotation.y);
       }
       desiredTarget.y+=.11;
       desiredPos.lerp(desiredTarget,.07+.055*fraction);
     }
     const [pan,lift,dolly]=sampleKeys(activeScene.keys?.Camera,fraction);
     desiredPos.x+=pan;desiredPos.y=Math.max(ground+.65,desiredPos.y+lift);
     desiredPos.z+=dolly;
     const reverse=['kick','shoot'].includes(action);
     const blend=directed||sample?.still||cut||reverse!==camera.userData.reverse?1:1-Math.exp(-dt*8);
     camera.userData.reverse=reverse;
     if(isPlaying||sceneChanged){camera.position.lerp(desiredPos,blend);controls.target.lerp(desiredTarget,blend);}
     controls.update();
     cinema.frame(camera,controls.target,light);
     renderer.render(scene,camera);
   };
   renderRef.current=sample=>animate(performance.now(),sample);
   animate();
   setStatus(previous=>previous==='Starting the 3D preview…'?'3D preview ready':previous);
   return ()=>{restorePreviewRef.current=null;renderRef.current=null;cancelAnimationFrame(frame);observer.disconnect();visibilityObserver?.disconnect();controls.removeEventListener('change',invalidate);renderer.domElement.removeEventListener('webglcontextlost',onContextLost);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored);controls.dispose();cinema.dispose();shadowMap.dispose();physics.free();renderer.dispose();renderer.forceContextLoss?.();scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});if(renderer.domElement.parentNode===host)host.removeChild(renderer.domElement);canvasRef.current=null;};
 },[videoStyle,shorts,costumes,format,leadColor,friendColor,cameraStyle,environment,previewEnabled]);
 const play=async()=>{if(exportLock.current||generatingVoice||!scenes.length||!previewEnabled||graphicsError)return;if(playing){stop();setStatus('Preview stopped');return;}
 player.current?.pause();
 viewportRef.current?.parentElement?.scrollIntoView({block:'center'});
 stop();seek(0);
 // Render once and reuse the same recording for preview and export.
 const generated=voice&&!audioUrl&&!studio.quickPreview?await generateAINarration():null;
 if(voice&&!audioUrl&&!studio.quickPreview&&!generated)return;
 const snapshot=generated?.scenes||scenes;
 const url=generated?.url||audioUrl;
 const notes=score(studio,generated?analyzeScenes(snapshot,studio.story).actions:analysis.actions,snapshot,voice?voiceEnvelopeRef.current:null);
 if(notes.length&&window.AudioContext){musicRef.current=new AudioContext();musicRef.current.resume().catch(()=>{});}
 const epoch=previewEpochRef.current;const ends=[];let duration=0;for(const item of snapshot){duration+=Number(item.duration);ends.push(duration);}const audio=voice&&url?new Audio(url):null;voiceAudioRef.current=audio;let previous=-1;let start=performance.now();playingRef.current=true;setPlaying(true);setStatus('Preview playing');try{if(audio)await audio.play();}catch(e){if(epoch===previewEpochRef.current){stop();setStatus('Tap Play again to start audio. '+e.message);}return;}if(epoch!==previewEpochRef.current||!playingRef.current){audio?.pause();return;}start=performance.now();if(musicRef.current)schedule(musicRef.current,notes,musicRef.current.currentTime);const tick=()=>{if(epoch!==previewEpochRef.current||!playingRef.current)return;const t=audio&&!audio.ended?audio.currentTime:(performance.now()-start)/1000;if(t>=duration){stop();setStatus('Preview complete');return;}const index=ends.findIndex(end=>t<end);if(index<0){stop();return;}masterTimeRef.current=t-(ends[index-1]||0);if(index!==previous){previous=index;activeRef.current=index;setActive(index);if(voice&&!audio)speak(analysis.plan[index]?.spoken??snapshot[index].text);}timerRef.current=setTimeout(tick,16);};tick();};
 const [exportResolution,setExportResolution]=useState(mobile?480:1080),[exportFps,setExportFps]=useState(()=>mobile?30:typeof VideoEncoder==='function'&&typeof AudioEncoder==='function'?60:30),[exportFormat,setExportFormat]=useState('auto'),[exporting,setExporting]=useState(false),[exportProgress,setExportProgress]=useState(0);
 const exportVideo=async()=>{
   if(jobRef.current||!scenes.length||!renderRef.current)return;
   const job=new AbortController();
   jobRef.current=job;exportLock.current=true;
   player.current?.pause();stop();setExporting(true);setExportProgress(1);
   let timer,unlock,ctx,phase='Preparing export';
   const watch=(message)=>{
     phase=message;
     clearTimeout(timer);
     timer=setTimeout(()=>job.abort(new Error(phase+' stalled. Retry with Auto format.')),45000);
   };
   const background=()=>{if(document.hidden)job.abort(new Error('Export stopped when the tab was hidden. Keep this tab visible and retry.'));};
   document.addEventListener('visibilitychange',background);
   const aborted=new Promise((_,reject)=>job.signal.addEventListener('abort',()=>reject(job.signal.reason),{once:true}));
   aborted.catch(()=>{});
   try{
     setStatus('Preparing export…');
     navigator.wakeLock?.request('screen').then(lock=>{
       if(jobRef.current===job)unlock=lock;else lock.release().catch(()=>{});
     }).catch(()=>{});
     // Reserve audio playback in the click gesture for the legacy recorder path.
     if((voice||studio.effects||studio.music!=='Off'||scenes.some(s=>s.keys?.Sound?.length))&&window.AudioContext&&(!window.VideoEncoder||!window.AudioEncoder)){
       try{ctx=new AudioContext();ctx.resume().catch(()=>{});}catch{}
     }
     const generated=voice&&!audioUrl?await generateAINarration(job):null;
     job.signal.throwIfAborted();
     const timeline=generated?.scenes||scenes;
     const sound=voice?(generated?.url||audioUrl):null;
     const data=analyzeScenes(timeline,studio.story);
     timelineScenesRef.current=timeline;storyPlanRef.current=data.plan;
     sceneActionsRef.current=data.actions;sceneExpressionsRef.current=data.expressions;sceneBlankFaceRef.current=data.blankFaces;
     watch('Preparing encoder');setStatus('Preparing video encoder…');setExportProgress(26);
     const {encode}=await Promise.race([import('./encode.js'),aborted]);
     const source=canvasRef.current;
     let lastPercent=26;
     const render=(index,time,local,dt,width,height)=>{
       job.signal.throwIfAborted();
       if(!renderRef.current||source!==canvasRef.current)throw new Error('Preview changed. Retry export.');
       activeRef.current=index;masterTimeRef.current=local;playingRef.current=true;
       renderRef.current({time,dt,width,height,voiced:!!sound});
     };
     const progress=(percent,message)=>{
       if(job.signal.aborted)return;
       watch(message);
       if(percent!==lastPercent){lastPercent=percent;setExportProgress(percent);setStatus(message);}
     };
     const file=await Promise.race([encode({shorts,plans:data.plan,finish:studio.finish,levels:sound?voiceEnvelopeRef.current:null,timeline,sound,notes:score(studio,data.actions,timeline,sound?voiceEnvelopeRef.current:null),source,render,progress,signal:job.signal,
       format,captions,short:exportResolution,fps:exportFps,container:exportFormat,ctx}),aborted]);
     job.signal.throwIfAborted();
     if(!file.blob.size)throw new Error('The encoder returned an empty video.');
     const url=URL.createObjectURL(file.blob),name='frameforge-video.'+file.extension;
     setDownload({url,name,width:file.width,height:file.height,blob:file.blob,info:exportInfo(timeline,shorts||captions)});setExportProgress(100);
     setStatus('Video ready · '+file.width+'×'+file.height+' · '+(file.fps?file.fps+' FPS':'Real-time recording')+' · '+file.extension.toUpperCase()+(file.extension==='mp4'&&file.codec==='vp9'?(sound||studio.music!=='Off'?' (VP9/Opus fallback)':' (VP9 fallback)'):'')+'. Play the video below, then download when ready.');

   }catch(error){
     if(!job.signal.aborted)job.abort(error);
     setStatus('Export stopped. '+(job.signal.reason?.message||error?.message||String(error)));
   }finally{
     clearTimeout(timer);document.removeEventListener('visibilitychange',background);
     unlock?.release().catch(()=>{});ctx?.close().catch(()=>{});
     activeRef.current=active;playingRef.current=false;masterTimeRef.current=null;
     setPlaying(false);exportLock.current=false;jobRef.current=null;setExporting(false);
     restorePreviewRef.current?.();
   }
 };
 useEffect(()=>{if(!exporting)setCostumes(studio.cast);},[exporting]);
 const locked=exporting||generatingVoice||playing||directing;
 const openStory=data=>{
   if(locked||!confirm('Replace this working draft? Save a copy first to keep it.'))return;
   stop();clearAudio();replace(data);
 };
 const blank=()=>openStory({script:'',scenes:[]});
 const directStory=async useAI=>{
   if(locked||!scenes.length)return;
   const job=new AbortController();directorJob.current=job;
   setDirecting(true);note('Planning shots…');
   const timeout=setTimeout(()=>job.abort(),45000);
   const original=scenes;
   try{
     let rows=suggest(scenes,analysis),label='Script rules';
     if(useAI){
       try{
         const suggestions=await aiPlan(scenes,job.signal,analysis);
         rows=rows.map((row,i)=>{
           const proposal={...row,...suggestions[i]};
           if(scenes[i].beats||scenes[i].direction||analysis.events[i].length>1||analysis.plan[i].speaker>=0){
             for(const k of ['action','actorOverride','targetOverride'])delete proposal[k];
           }
           return proposal;
         });
         label='On-device AI';
       }catch{
         label='Browser AI unavailable. Used script rules';
         if(videoStyle==='film'){
           let matches=0;
           rows.forEach((row,i)=>{
             if(row.expression||analysis.expressions[i]!=='neutral'||analysis.plan[i].speaker<0)return;
             const mood=dialogueMood(analysis.plan[i].spoken??scenes[i].text);
             if(mood){row.expression=mood;matches++;}
           });
           if(matches)label='Offline dialogue classifier + script rules';
         }
       }
     }
     if(original!==timelineScenesRef.current||job.signal.aborted){note('Plan cancelled. No changes applied.');return;}
     const next=applyPlan(scenes,rows).map(stageDirections);
     changeScenes(next,{timingChanged:true});
     note(label+' · '+scenes.length+' scene'+(scenes.length===1?'':'s')+'. Undo to revert.');
   }finally{clearTimeout(timeout);directorJob.current=null;setDirecting(false);}
 };
 useEffect(()=>{
   if(scenes===autoDirect.current){
     autoDirect.current=null;
     directStory(true);
   }
 },[scenes]);
 useEffect(()=>()=>directorJob.current?.abort(),[]);
 const adjustVoice=patch=>{
   if(locked)return;
   invalidateGeneratedNarration();
   setStudio({...studio,...patch});
 };
 const profile=studio.cast[member];
 const boundaries=[...new Set((analysis.actions[active]?.tracks.flat()||[]).flatMap(e=>[e.start,e.end]))].sort((a,b)=>a-b);
 const cuts=boundaries.slice(1,-1).map(t=>t/current.duration);
 const customize=patch=>{
   if('voice' in patch)invalidateGeneratedNarration();
   setStudio({...studio,cast:studio.cast.map((c,i)=>i===member?{...c,...patch}:c)});
 };
 const duplicate=split=>{
   if(!current)return;
   const a={...current},b={...current,id:crypto.randomUUID(),title:current.title+' B'};
   if(split){
     const words=current.text.trim().split(/\s+/);
     const k=Math.max(1,Math.min(words.length-1,Math.round(words.length*scrub/current.duration)));
     a.cuts=b.cuts=undefined;
     a.text=words.slice(0,k).join(' ');b.text=words.slice(k).join(' ');
     [a.shots,b.shots]=splitShots(current.shots,scrub/current.duration);
     [a.beats,b.beats]=splitBeats(current.beats&&beatsFrom(analysis.events[active],current.duration),scrub/current.duration);
     b.marks=undefined;b.headline='';
     a.duration=scrub;b.duration=current.duration-scrub;
     if(current.captionOverride!=null){
       const index=Math.round(current.captionOverride.length*scrub/current.duration);
       a.captionOverride=current.captionOverride.slice(0,index);b.captionOverride=current.captionOverride.slice(index);
     }
   }
   changeScenes(old=>[...old.slice(0,active),a,b,...old.slice(active+1)],{timingChanged:true,nextActive:active+1});
 };
 const framePNG=()=>{
   if(locked||!renderRef.current||!current)return;
   const canvas=document.createElement('canvas');
   const short=exportResolution,long=Math.round(short*16/9/2)*2;
   const width=canvas.width=format==='16:9'?long:short,height=canvas.height=format==='9:16'?long:short;
   const ctx=canvas.getContext('2d'),time=analysis.actions[active].offset+scrub;
   try{
     activeRef.current=active;masterTimeRef.current=scrub;playingRef.current=true;
     renderRef.current({time,dt:1,width,height,voiced:voice&&!!audioUrl,still:true});
     ctx.drawImage(canvasRef.current,0,0);
     composite(ctx,current,scrub,time,active,scenes.length,shorts,captions,shotOptions(current,studio.finish,analysis.plan[active]),voice?voiceEnvelopeRef.current:null);
     canvas.toBlob(blob=>{
       if(!blob)return setStatus('Unable to save this frame. Try a lower resolution.');
       const link=document.createElement('a');link.href=URL.createObjectURL(blob);
       link.download='frameforge-scene-'+(active+1)+'.png';link.click();
       setTimeout(()=>URL.revokeObjectURL(link.href),30000);
     });
   }catch(e){setStatus(e.message);}
   finally{playingRef.current=false;masterTimeRef.current=null;restorePreviewRef.current?.();}
 };
 const voices=typeof speechSynthesis!=='undefined'?speechSynthesis.getVoices():[];
 return <div className="app">
  <header className="topbar"><div className="brand"><div className="brandmark"><Clapperboard size={20}/></div><span>Frame<span className="accent">Forge</span></span><span className="pill">V16.0</span></div><div className="top-actions"><span className="saved"><span className="dot"/> {temporary?'Temporary':storageError?'Save failed':'Local autosave'}</span><button className="icon-btn" title="Settings" onClick={()=>{const panel=document.querySelector('.studio6');panel.open=true;panel.scrollIntoView({block:'center'});}}><Settings2 size={18}/></button><a href="https://clippilot.ameysuryavanshi108.workers.dev/#frameforge" title="Back to ClipPilot" aria-label="Back to ClipPilot" className="avatar" style={{display:'grid',placeItems:'center',textDecoration:'none'}}>CP</a></div></header>
  <main className="shell">
   <aside className="sidebar"><div className="side-label">WORKSPACE</div><button className="side-item active"><Film size={17}/> Video studio</button><button className="side-item" onClick={blank}><RotateCcw size={17}/> New project</button><div className="side-bottom"><div className="free-card"><Sparkles size={17}/><b>Free studio</b><p>Create story videos with tools already in your browser.</p><span>NO API KEY REQUIRED</span></div><div className="profile"><div className="avatar">F</div><div><b>My workspace</b><small>Local project</small></div><ChevronDown size={16}/></div></div></aside>
   <section className="content"><div className="page-head"><div><div className="eyebrow">FRAMEFORGE / DIRECTOR WORKSPACE</div><h1>Story studio</h1><p>Write dialogue, review continuity and direct the cast.</p></div><div className="head-actions"><button className="btn secondary" onClick={blank}><Plus size={16}/> New</button><button className="btn primary" onClick={rebuild}><WandSparkles size={16}/> Generate scenes</button></div></div>
    <Privacy temporary={temporary} store={store} locked={locked} snapshot={snapshot} reset={reset}/>
    <Projects store={store} temporary={temporary} snapshot={snapshot} locked={locked} change={openStory} newStory={blank}/>
    <section className="video-modes" aria-label="Video style">
      <b>Video style</b>
      <div>{modes.map(([id,label])=><button key={id} disabled={locked} aria-pressed={!shorts&&id===videoStyle} onClick={()=>{
        if(locked||(!shorts&&id===videoStyle))return;
        if(shorts){setShorts(false);setFormat(previousFormat.current);}
        note('');setStudio({...studio,videoStyle:id});
        setStatus(label+' selected. Any previous render stays unchanged until you export again.');
      }}><span aria-hidden="true" className={'mode-art '+id}/>{label}</button>)}</div>
      <small>{shorts?'Faceless Shorts is on. Pick a style to return to the cast.':modes.find(([id])=>id===videoStyle)[2]}</small>
    </section>
    <div className="director7">
     <button disabled={locked||!scenes.length} onClick={()=>directStory(false)}>Direct scenes</button>
     <button disabled={locked||!scenes.length} onClick={()=>directStory(true)}>On-device AI</button>
     {directing&&<button onClick={()=>directorJob.current?.abort()}>Cancel plan</button>}
     <span role="status">{directorNote||'Generate scenes first. Direction fills automatic settings. AI falls back to script rules.'}</span>
    </div>
    <StoryReview settings={studio.story} analysis={analysis} change={story=>adjustVoice({story})} active={active} select={selectScene} locked={locked}/>
    <div className="workspace"><div className="left-col">
      <div className="panel script-panel"><div className="panel-head"><div className="panel-title"><span className="step">1</span><div><b>Your script</b><small>Use [Blue waves] Hello! for silent directions</small></div></div><span className="count">{script.trim().split(/\s+/).filter(Boolean).length} words</span></div><textarea value={script} onChange={e=>setScript(e.target.value)} placeholder="Paste your story here…"/><div className="panel-foot"><span><Upload size={14}/> Text input</span><button className="text-btn" onClick={()=>resetProject(starter,splitScript(starter),'Sample story loaded')}>Use sample story</button></div></div>
      <div className="panel scenes-panel"><div className="panel-head"><div className="panel-title"><span className="step">2</span><div><b>Scenes</b><small>{scenes.length} scenes · approx. {Math.ceil(total/60)} min</small></div></div><div className="scene-head-actions"><button className="text-btn" onClick={()=>{const id=crypto.randomUUID();changeScenes(old=>[...old,{id,title:`Scene ${old.length+1}`,text:"New scene — edit this line.",duration:4,color:palette[old.length%palette.length],action:"auto",expression:"auto",speaker:"narrator"}],{timingChanged:true,nextActive:scenes.length});}}><Plus size={13}/> Add scene</button><button className="text-btn" onClick={rebuild}><RotateCcw size={13}/> Regenerate</button></div></div>
       {scenes.length===0?<div className="empty">Your scenes will appear here after you generate them.</div>:<div className="scene-list">{scenes.map((s,i)=><div className={`scene-row ${active===i?'selected':''}`} key={s.id} onClick={()=>selectScene(i)}><div className="scene-thumb" style={{background:`linear-gradient(145deg,${s.color}66,#151a2a)`}}><span>{String(i+1).padStart(2,'0')}</span><div className="mini-avatar"/></div><div className="scene-info"><b>{s.title}</b><input value={s.text} onChange={e=>editScene(s.id,{text:e.target.value})} onClick={e=>e.stopPropagation()}/><div className="scene-edit-grid"><label>ACTION<select value={s.action||"auto"} onChange={e=>editScene(s.id,{action:e.target.value})} onClick={e=>e.stopPropagation()}><option value="auto">Auto detect</option>{[...actions,'lead-turn','other-turn'].map(action=><option key={action} value={action}>{action}</option>)}</select></label><label>FACE<select value={s.expression||"auto"} onChange={e=>editScene(s.id,{expression:e.target.value})} onClick={e=>e.stopPropagation()}><option value="auto">Auto face</option><option value="neutral">Neutral</option><option value="happy">Happy</option><option value="sad">Sad</option><option value="scared">Scared</option><option value="surprised">Surprised</option><option value="angry">Angry</option></select></label><label>ROLE<select value={s.speaker||"narrator"} onChange={e=>editScene(s.id,{speaker:e.target.value})} onClick={e=>e.stopPropagation()}><option value="narrator">Narrator</option><option value="lead">Lead</option><option value="friend">Friend</option>{ids.slice(2).map((id,n)=><option key={id} value={id}>{names[n+2]}</option>)}</select></label><label className="scene-duration">SEC<input type="number" min="2" max="15" value={s.duration} onChange={e=>editScene(s.id,{duration:Math.max(2,Math.min(15,Number(e.target.value)||2))})} onClick={e=>e.stopPropagation()}/></label></div></div><div className="scene-row-actions"><button className="tiny-icon" title="Move scene up" disabled={i===0} onClick={e=>{e.stopPropagation();changeScenes(old=>{const next=[...old];[next[i-1],next[i]]=[next[i],next[i-1]];return next;},{timingChanged:true,nextActive:i-1})}}><ChevronUp size={14}/></button><button className="tiny-icon" title="Move scene down" disabled={i===scenes.length-1} onClick={e=>{e.stopPropagation();changeScenes(old=>{const next=[...old];[next[i],next[i+1]]=[next[i+1],next[i]];return next;},{timingChanged:true,nextActive:i+1})}}><ChevronDown size={14}/></button><button className="tiny-icon" title="Delete scene" onClick={e=>{e.stopPropagation();changeScenes(old=>old.filter(x=>x.id!==s.id),{timingChanged:true,nextActive:Math.max(0,Math.min(active,scenes.length-2))})}}><Trash2 size={14}/></button></div></div>)}</div>}
      </div>
     </div>
     <div className="right-col"><div className="panel preview-panel"><div className="panel-head"><div className="panel-title"><span className="step">3</span><div><b>Video preview</b><small>{previewEnabled?'Live scene preview':'Editor mode'}</small></div></div><div className="preview-selects"><button type="button" className="text-btn" disabled={exporting} onClick={()=>{if(exportLock.current)return;if(playingRef.current)stop();setGraphicsError('');setPreviewEnabled(v=>!v);setStatus(previewEnabled?'3D paused · scene editing is available':'Starting the 3D preview…');}}>{previewEnabled?'Pause 3D':'Enable 3D'}</button><select aria-label="Camera framing" value={cameraStyle} disabled={exporting} onChange={e=>setCameraStyle(e.target.value)}><option value="cinematic">Cinematic</option><option value="wide">Wide shot</option><option value="close">Close-up</option></select><select aria-label="Environment lighting" value={environment} disabled={exporting} onChange={e=>setEnvironment(e.target.value)}><option value="day">Day</option><option value="sunset">Sunset</option><option value="night">Night</option></select><select aria-label="Video format" value={format} disabled={exporting||shorts} onChange={e=>setFormat(e.target.value)}><option>9:16</option><option>16:9</option><option>1:1</option></select></div></div>{previewEnabled?<div className="preview-stage" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}><div ref={viewportRef} className="town-viewport"/>{graphicsError&&<div role="status" style={{position:'absolute',inset:0,zIndex:2,display:'grid',alignContent:'center',padding:16,background:'#111521',color:'#dce0f3',textAlign:'center',fontSize:12}}>{graphicsError}</div>}{current&&<canvas className="short7" ref={overlay} aria-label={current.captionOverride??current.text}/>}<div className="preview-overlay"><span className="live-dot"/> PREVIEW</div>{!graphicsError&&<button className="play-float" aria-label={generatingVoice?'Preparing narration':playing?'Stop preview':'Play preview'} disabled={generatingVoice||exporting||!current} onClick={play}>{generatingVoice?'…':playing?<Pause size={19}/>:<Play size={19} fill="currentColor"/>}</button>}</div>:<div className="empty">3D rendering paused. You can edit scenes and generate narration. Enable 3D before playing or exporting.</div>}{previewEnabled&&!graphicsError&&<><button type="button" className="btn secondary preview-start" disabled={exporting||generatingVoice||!current} onClick={play}>
 {playing?<Pause size={16}/>:<Play size={16}/>}{playing?'Stop live preview':generatingVoice?'Preparing narration…':'Preview from start'}
 </button>{!exporting&&<small className="preview-feedback" aria-live="polite">{generatingVoice||playing||/^(Tap Play|Narration stopped|Preview)/.test(status)?status:'Watch your scenes without exporting.'}</small>}</>}
 <div className="timeline"><div className="timeline-top"><span>SCENE {String(active+1).padStart(2,'0')} / {String(scenes.length).padStart(2,'0')}</span><span>{Number(current?.duration||0).toFixed(2)}s · {current?.action&&current.action!=='auto'?current.action:'auto action'}</span></div><div className="track">{scenes.map((s,i)=><button key={s.id} title={`${s.title} · ${s.duration}s · ${s.action||"auto"}`} onClick={()=>selectScene(i)} className={i===active?'active':''} style={{flex:s.duration,background:i===active?'#7785ff':s.color}}/>)}</div><section className="edit6">
  <div className="tools6">
   <button disabled={locked||!past.length} onClick={()=>historyStep(true)}>Undo</button>
   <button disabled={locked||!future.length} onClick={()=>historyStep(false)}>Redo</button>
   <button disabled={locked||!current} onClick={()=>duplicate(false)}>Duplicate</button>
   <button disabled={locked||!current||scrub<.5||current.duration-scrub<.5||!current.text.trim().includes(' ')} onClick={()=>duplicate(true)}>Split</button>
  </div>
  {current&&<><label>Seek · {scrub.toFixed(2)} s<input aria-label="Scene playhead" type="range" min="0" max={current.duration} step=".01" disabled={locked} value={scrub} onChange={e=>seek(+e.target.value)}/></label>
  <div className="lanes6">{analysis.actions[active]?.tracks.map((track,n)=>track.length>0&&<div key={n}><strong>{names[n]}</strong><section>{track.map((e,k)=><button key={k} disabled={locked} title={e.action+' at '+e.start.toFixed(2)+' s'} onClick={()=>seek((e.start+e.end)/2)} style={{left:e.start/current.duration*100+'%',width:(e.end-e.start)/current.duration*100+'%',background:palette[n]}}>{e.action}</button>)}<i style={{left:scrub/current.duration*100+'%'}}/></section></div>)}</div>
  {cuts.length>0&&<details><summary>Beat timing</summary>{cuts.map((v,i)=><label key={i}>Beat {i+1} ends at {(v*current.duration).toFixed(2)} s
   <input type="range" aria-label={'Beat '+(i+1)+' end'} min={(cuts[i-1]??0)+.001} max={(cuts[i+1]??1)-.001} step=".001" value={v} disabled={locked} onChange={e=>editScene(current.id,{cuts:cuts.map((t,j)=>i===j?+e.target.value:t)})}/></label>)}
   <button className="text-btn" disabled={locked} onClick={()=>editScene(current.id,{cuts:undefined})}>Reset timing</button></details>}
  <small>Drag to inspect a pose. Split divides the words at the nearest estimated time.</small></>}
 </section>
 {current&&<ShotDesk direct={directShots} names={analysis.cast||names} scene={current} visible={analysis.actions[active].visible} locked={locked} edit={patch=>editScene(current.id,patch)} scrub={scrub} seek={seek} shorts={shorts}/>}
 {current&&<Stage key={current.id} scene={current} sequence={analysis.actions[active]} seed={beatsFrom(analysis.events[active],current.duration)} edit={patch=>editScene(current.id,patch)} locked={locked} shorts={shorts} still={previewEnabled&&!graphicsError?framePNG:null} seek={seek}/>}
 {current&&<Finish options={studio.finish} locked={locked} shorts={shorts} change={finish=>setStudio({...studio,finish})} cues={exportInfo(scenes,true).cues}/>}
 {current&&<Tools7 resolved={analysis.plan[active]?.props} store={store} location={analysis.plan[active]?.location} scene={current} locked={locked} edit={patch=>editScene(current.id,patch)} all={patch=>changeScenes(old=>old.map(s=>({...s,...patch})))} scrub={scrub} seek={seek} shorts={shorts} toggle={()=>{if(!shorts){previousFormat.current=format;setFormat('9:16');}else setFormat(previousFormat.current);setShorts(!shorts);}}/>}
 <details className="studio6"><summary>Cast & soundtrack</summary>
 <fieldset disabled={locked}>
 <label>Character<select value={member} onChange={e=>setMember(+e.target.value)}>{names.map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
 <label>Outfit<select aria-label="Outfit" value={profile.outfit} onChange={e=>customize({outfit:e.target.value})}>{presets.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Hairstyle<select aria-label="Hairstyle" value={profile.style||styles[member]} onChange={e=>customize({style:e.target.value})}>{styles.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Accessory<select aria-label="Accessory" value={profile.accessory||'None'} onChange={e=>customize({accessory:e.target.value})}>{gear.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Accent<input type="color" value={profile.accent||'#ffc755'} onChange={e=>customize({accent:e.target.value})}/></label>
 <label>Eyes<input type="color" value={profile.eyes||'#171717'} onChange={e=>customize({eyes:e.target.value})}/></label>
 <label>Cast voice<select value={profile.voice} onChange={e=>customize({voice:e.target.value})}><option value="af_bella">Bella</option><option value="af_heart">Heart</option></select></label>
 {['hair','skin','shirt'].map(k=><label key={k}>{k}<input type="color" value={profile[k]||[leadColor,friendColor,'#48a56b','#e4b34d','#9165c8'][member]} onChange={e=>customize({[k]:e.target.value})}/></label>)}
 <label>Music<select aria-label="Music" value={studio.music} onChange={e=>setStudio({...studio,music:e.target.value})}>{['Off','Glow','Suspense','Chase'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Action sounds<input type="checkbox" checked={studio.effects} onChange={e=>setStudio({...studio,effects:e.target.checked})}/></label>
 <label>Mix · {studio.volume}%<input type="range" value={studio.volume} onChange={e=>setStudio({...studio,volume:+e.target.value})}/></label>
 </fieldset>
 <div className="v7"><Wardrobe store={store} locked={locked} profile={{...profile,shirt:profile.shirt||[leadColor,friendColor,'#48a56b','#e4b34d','#9165c8'][member],style:profile.style||styles[member],eyes:profile.eyes||'#171717',accessory:profile.accessory||'None',accent:profile.accent||'#ffc755'}} apply={customize}/></div>
 <small>Music and action sounds play in preview and export. The narration file contains voice only.</small></details>
 {current&&<details className="studio6 sets61"><summary>Backgrounds · {locations.find(([id])=>id===analysis.plan[active]?.location)?.[1]||analysis.plan[active]?.location}</summary>
 <fieldset disabled={locked}>{locations.map(([id,title])=><button key={id} className={'set61 '+id} aria-pressed={current.locationOverride===id} onClick={()=>editScene(current.id,{locationOverride:id})}>{title}</button>)}</fieldset>
 <button className="text-btn" disabled={locked} onClick={()=>editScene(current.id,{locationOverride:''})}>Use script location</button> · <button className="text-btn" disabled={locked} onClick={()=>changeScenes(old=>old.map(s=>({...s,locationOverride:analysis.plan[active].location})))}>Apply to all scenes</button>
 </details>}
 <div className="timeline-lanes"  style={{display:'grid',gap:8}}>
 {[
 ['LIGHTING','light',[['','Automatic'],['day','Day'],['sunset','Sunset'],['night','Night']]],
 ['NEURAL VOICE','neural',[['','Auto · cast'],['af_bella','Bella'],['af_heart','Heart']]],
 ['DELIVERY','tone',[['','Auto · expression'],['neutral','Neutral'],['calm','Calm'],['happy','Upbeat'],['sad','Sad'],['angry','Urgent'],['scared','Nervous']]],
 ['ACTOR','actorOverride',[['','Automatic'],['lead','Blue'],['other','Red'],['extra0','Green'],['extra1','Yellow'],['extra2','Purple']]],
 ['ACTION','action',[['auto','Automatic'],...choices,['lead-turn','Lead turns'],['other-turn','Friend turns']]],
 ['TARGET','targetOverride',[['','Automatic'],...castOptions]],
 ['PARTNER','partnerActor',[['','Automatic'],...castOptions]],
 ['PARALLEL ACTION','partnerAction',[['auto','From script'],...choices]],
 ['EXPRESSION','expression',['auto','neutral','happy','sad','angry','surprised','scared'].map(v=>[v,v])],
 ['CAMERA','cameraOverride',[['','Automatic'],['wide','Wide'],['close','Close-up'],['cinematic','Cinematic']]],
 ['LOCATION','locationOverride',[['','Automatic'],...locations.map(([v,label])=>[v,label]),...['road','house','park','shop','cafe','sports','interior','classroom'].map(v=>[v,v[0].toUpperCase()+v.slice(1)])]]
 ].map(([label,key,options])=><label key={key} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><b>{label}</b><select aria-label={label} value={current?.[key]??options[0][0]} onChange={e=>{const value=e.target.value;if(current)editScene(current.id,{[key]:value});}}>{options.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select></label>)}
 <label style={{display:'grid',gap:4}}><b>CAPTION</b><textarea aria-label="Scene caption" value={current?.captionOverride??current?.text??''} onChange={e=>{const value=e.target.value;if(current)editScene(current.id,{captionOverride:value});}}/></label>
 <label style={{display:'grid',gap:4}}><b>DURATION (seconds)</b><input type="number" min=".5" max="120" step=".1" value={current?.duration||3} onChange={e=>{const value=Number(e.target.value);if(current&&value>=.5&&value<=120)editScene(current.id,{duration:value});}}/></label>
 {analysis.actions[active]?.tracks.map((track,i)=>track.length>0&&<div key={ids[i]}><b>{names[i]}</b><span>{track.map(e=>e.action+(['pass','point','approach','look'].includes(e.action)?' → '+names[e.target]:'')).join(' · ')}</span></div>)}
 <div><b>AUDIO</b><span>{audioTrack?.name||'Generated on export'}</span></div>
 </div><div className="timeline-help">Use “while” for simultaneous actions and “then” for a sequence. Write “Red: Hello!” on its own line to assign dialogue. Set Partner and Parallel action to add a second performer. Target selects who receives a pass or gesture.</div></div><div className="render-settings"><div className="setting-row"><div className="setting-icon"><Mic2 size={16}/></div><div className="setting-copy"><b>Narration</b><small>Use generated narration or uploaded audio in the exported video</small></div><label className="switch"><input type="checkbox" checked={voice} disabled={exporting} onChange={e=>setVoice(e.target.checked)}/><span/></label></div><div className="setting-row"><div className="setting-icon"><Captions size={16}/></div><div className="setting-copy"><b>Subtitles</b><small>On-screen script captions</small></div><label className="switch"><input type="checkbox" checked={captions} disabled={exporting} onChange={e=>setCaptions(e.target.checked)}/><span/></label></div><div className="v7">
 <b>Voice delivery</b>
 <fieldset disabled={locked}>
 <label>Style<select aria-label="Narration style" value={studio.delivery||'Natural'} onChange={e=>adjustVoice({delivery:e.target.value})}><option>Natural</option><option>Conversational</option><option>Expressive</option><option>Storyteller</option><option>Classic</option></select></label>
 <label>Narrator<select aria-label="Narrator voice" value={studio.narrator||''} onChange={e=>adjustVoice({narrator:e.target.value})}><option value="">Auto</option><option value="af_heart">Heart</option><option value="af_bella">Bella</option></select></label>
 {studio.delivery!=='Classic'&&<label>Pace · {Number(studio.tempo||1).toFixed(2)}×<input type="range" aria-label="Narration pace" min=".9" max="1.1" step=".01" value={studio.tempo||1} onChange={e=>adjustVoice({tempo:+e.target.value})}/></label>}
 <label>Quick preview<input type="checkbox" checked={!!studio.quickPreview} onChange={e=>setStudio({...studio,quickPreview:e.target.checked})}/></label>
 </fieldset><p>{audioTrack instanceof File?'Uploaded audio is active. Remove it to use neural voices.':studio.quickPreview?'Uses the browser voice until narration is generated.':'First play prepares the same neural audio used in export. Cast and scene voice choices take priority.'}</p></div>
 {studio.quickPreview&&<div className="voice-select"><label>BROWSER PREVIEW VOICE</label><select value={voiceName} onChange={e=>setVoiceName(e.target.value)}><option>Default voice</option>{voices.map(v=><option key={v.name}>{v.name}</option>)}</select><label>SPEED</label><select value={rate} onChange={e=>setRate(Number(e.target.value))}><option value="0.8">0.8×</option><option value="1">1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select></div>}<div className="studio-controls"><div className="outfit-row"><label>LEAD OUTFIT</label><select value={leadColor} disabled={exporting} onChange={e=>{setLeadColor(e.target.value);setStudio({...studio,cast:studio.cast.map((c,i)=>i===0?{...c,shirt:null}:c)})}}><option value="#2878d0">Blue</option><option value="#6d55c7">Purple</option><option value="#29976d">Green</option><option value="#d07835">Orange</option><option value="#333b4c">Black</option></select><label>FRIEND</label><select value={friendColor} disabled={exporting} onChange={e=>{setFriendColor(e.target.value);setStudio({...studio,cast:studio.cast.map((c,i)=>i===1?{...c,shirt:null}:c)})}}><option value="#bd4e56">Red</option><option value="#2878d0">Blue</option><option value="#6d55c7">Purple</option><option value="#29976d">Green</option><option value="#333b4c">Black</option></select></div><div className="audio-row"><label>VOICEOVER / MUSIC TRACK</label><button className="btn secondary" type="button" disabled={costumes!==studio.cast||exporting||generatingVoice||!scenes.length} onClick={()=>generateAINarration()}><Mic2 size={15}/>{generatingVoice?'Generating AI voice…':'Generate AI narration'}</button><input type="file" disabled={exporting||generatingVoice} accept="audio/*" onChange={e=>{const file=e.target.files?.[0];if(file){voiceEnvelopeRef.current=null;if(audioUrl)URL.revokeObjectURL(audioUrl);setAudioTrack(file);setAudioUrl(URL.createObjectURL(file));setStatus('Audio track ready for export')}}}/>{audioUrl&&audioTrack&&<div style={{display:'grid',gap:8,margin:'8px 0'}}><audio controls preload="metadata" src={audioUrl} style={{width:'100%'}}/><a className="btn secondary" href={audioUrl} download={audioTrack instanceof File?audioTrack.name:'frameforge-narration.wav'}>{audioTrack instanceof File?'Download original audio':'Download Narration (.wav)'}</a><small>Original audio before video encoding. Test with the preview stopped.</small></div>}{audioTrack&&<div className="audio-file"><span>{audioTrack.name}</span><button className="text-btn" disabled={exporting||generatingVoice} onClick={()=>{clearAudio();setStatus('Uploaded audio removed')}}>Remove</button></div>}<small>Uploaded audio is mixed into exports when supported. Audio files are session-only.</small></div></div></div><Presets short={exportResolution} fps={exportFps} seconds={total} locked={locked} apply={(s,r)=>{setExportResolution(s);setExportFps(r);setExportFormat('auto')}}/><div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"12px 0"}}><label>Resolution <select disabled={exporting} value={exportResolution} onChange={e=>setExportResolution(Number(e.target.value))}>{[480,720,1080,1440].map(size=><option key={size} value={size}>{size}p</option>)}</select></label><label>FPS <select disabled={exporting} value={exportFps} onChange={e=>setExportFps(Number(e.target.value))}>{[24,30,60,90,100].map(rate=><option key={rate} value={rate}>{rate}</option>)}</select></label><label>Format <select disabled={exporting} value={exportFormat} onChange={e=>setExportFormat(e.target.value)}><option value="auto">Auto</option><option value="mp4">MP4</option><option value="webm">WebM</option></select></label></div>{(exportFps>=60||exportResolution>=1080)&&<div style={{fontSize:12,lineHeight:1.5,color:'#bbc4dc',margin:'8px 17px'}}>Higher resolution and FPS take longer to render. For faster exports, try 720p at 30 FPS.</div>}{exporting&&<div><div style={{fontSize:12,marginBottom:5}}>Keep this tab visible until the video is ready.</div><progress max="100" value={exportProgress}/><span> {exportProgress}% </span></div>}{(exporting||generatingVoice)&&<button className="btn secondary" onClick={cancelJob}>Cancel</button>}<button className="btn export" disabled={costumes!==studio.cast||exporting||generatingVoice||!scenes.length||!previewEnabled||!!graphicsError} onClick={exportVideo}><Film size={17}/> {exporting?'Rendering…':'Render & preview'} <span>MP4 / WEBM</span></button><small className="preview-feedback">Check the finished video before downloading.</small>
 {download&&!exporting&&<ExportPreview key={download.url} file={download} player={player} discard={()=>{player.current?.pause();setDownload(null);setStatus('Render discarded. Scenes are still available.');}} busy={generatingVoice}
 stopLive={()=>{if(playingRef.current){stop();setStatus('Live preview stopped');}}}/>}{download&&!exporting&&<Send key={'send-'+download.url} download={download}/>}<div className="status" role="status" style={{fontSize:12}}><span className="dot"/> {status}</div></div></div>
    </div>
    <div className="notice"><Sparkles size={16}/><div><b>Free-first workflow</b><p>Camera shots now vary by scene. Exported subtitles are burned into the video, and an uploaded voiceover or music track can be mixed in when your browser supports audio capture. MP4 is used only when supported; otherwise FrameForge exports WebM. Browser speech playback remains preview-only.</p></div></div>
   </section>
  </main>
 </div>
}
function Workspace({storage}){
 const [project,open]=useState(()=>({id:0,...workspace(location.hash==='#temporary',storage)}));
 const reset=temporary=>{
   const next=workspace(temporary,storage);
   history.replaceState(null,'',location.pathname+location.search+(next.temporary?'#temporary':''));
   open(old=>({...next,id:old.id+1}));
 };
 useEffect(()=>{
   const changed=e=>{if(!project.temporary&&(e.key===storage?.revision||e.key===null))reset(true);};
   const restored=e=>{
     if(!e.persisted)return;
     if(project.temporary)return reset(true);
     try{project.store.getItem(revisionKey);}catch{reset(true);}
   };
   window.addEventListener('storage',changed);
   window.addEventListener('pageshow',restored);
   return ()=>{window.removeEventListener('storage',changed);window.removeEventListener('pageshow',restored);};
 },[project.temporary,project.store]);
 return <App key={project.id} initial={project.data} store={project.store} temporary={project.temporary}
   reset={reset} replace={data=>open({...project,id:project.id+1,data})}/>;
}
const root=createRoot(document.getElementById('root'));
const portal='https://clippilot.ameysuryavanshi108.workers.dev/#frameforge';
let currentScope,checking=false;
async function verifyEditor(){
 if(checking)return;
 checking=true;
 try{
   const response=await fetch('/api/session',{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(response.status===401||response.status===403)return location.replace(portal);
   if(!response.ok)throw Error();
   const {scope}=await response.json();
   if(!/^[a-f0-9]{64}$/.test(scope)||currentScope&&currentScope!==scope)return location.replace(portal);
   if(!currentScope){
     currentScope=scope;
     let storage;
     try{storage=accountStorage(window.localStorage,scope,message=>window.confirm(message));}catch{}
     root.render(<Workspace storage={storage}/>);
   }
   document.getElementById('root').inert=false;
   document.getElementById('root').style.visibility='';
   document.getElementById('reconnect')?.remove();
 }catch{
   const host=document.getElementById('root');
   host.inert=true;host.style.visibility='hidden';
   if(!document.getElementById('reconnect')){
     const retry=document.createElement('button');retry.id='reconnect';
     retry.textContent='Reconnect to ClipPilot to resume editing';retry.onclick=verifyEditor;
     retry.style.cssText='position:fixed;top:40%;left:10%;width:80%;padding:1rem';
     document.body.appendChild(retry);
   }
 }finally{checking=false;}
}
verifyEditor();
setInterval(()=>{if(!document.hidden)verifyEditor();},45000);
window.addEventListener('focus',verifyEditor);
window.addEventListener('online',verifyEditor);
window.addEventListener('pageshow',e=>{if(e.persisted)verifyEditor();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)document.getElementById('root').style.visibility='hidden';
 else verifyEditor();
});
