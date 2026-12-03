import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {WandSparkles, Film, Mic2, Captions, Download, Play, Pause, Plus, Trash2, ChevronDown, Clapperboard, Settings2, Sparkles, Volume2, RotateCcw, Check, Upload, Menu} from 'lucide-react';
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
  return chunks.map((text,i)=>({id:crypto.randomUUID(),text, duration:Math.max(3,Math.min(7,Math.ceil(text.split(/\s+/).length/3.1))), color:palette[i%palette.length], title:`Scene ${i+1}`}));
}
function App(){
 const [script,setScript]=useState(starter), [scenes,setScenes]=useState(()=>splitScript(starter));
 const [active,setActive]=useState(0), [voice,setVoice]=useState(true), [captions,setCaptions]=useState(true);
 const [format,setFormat]=useState('9:16'), [playing,setPlaying]=useState(false), [status,setStatus]=useState('Ready to create');
 const [voiceName,setVoiceName]=useState('Default voice'), [rate,setRate]=useState(1);
 const canvasRef=useRef(null), timerRef=useRef(null), recorderRef=useRef(null), chunksRef=useRef([]);
 const current=scenes[active]||scenes[0];
 const total=scenes.reduce((a,s)=>a+s.duration,0);
 const ratio=format==='9:16'?[360,640]:format==='16:9'?[640,360]:[500,500];
 const rebuild=()=>{const next=splitScript(script);setScenes(next);setActive(0);setPlaying(false);setStatus(`${next.length} scenes created`);};
 const editScene=(id,patch)=>setScenes(old=>old.map(s=>s.id===id?{...s,...patch}:s));
 const speak=(text)=>{if(!('speechSynthesis'in window)){setStatus('Speech synthesis is not supported in this browser');return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);const voices=window.speechSynthesis.getVoices();if(voiceName!=='Default voice'){const v=voices.find(x=>x.name===voiceName);if(v)u.voice=v;}u.rate=rate;window.speechSynthesis.speak(u);};
 const stop=()=>{setPlaying(false);clearInterval(timerRef.current);window.speechSynthesis?.cancel();};
 useEffect(()=>{const c=canvasRef.current;if(!c||!current)return;const ctx=c.getContext('2d'),w=c.width,h=c.height;
   const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#111a34');grad.addColorStop(1,'#090d18');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
   ctx.fillStyle='rgba(110,130,255,.12)';for(let i=0;i<14;i++){ctx.fillRect((i*83)%w,(i*47)%h,30,30);}
   ctx.fillStyle='#202c4a';ctx.fillRect(0,h*.72,w,h*.28);
   // Detailed Roblox-inspired story avatar (2D canvas illustration)
   const cx=w*.5, cy=h*.48, scale=Math.min(w,h)*.25;
   const skin='#b96b3e', hair='#8d3f18', hairLight='#b95a20', shirt='#211c2a';
   // neck and shoulders
   ctx.fillStyle=skin;ctx.fillRect(cx-scale*.22,cy+scale*.55,scale*.44,scale*.42);
   ctx.fillStyle=shirt;ctx.fillRect(cx-scale*.82,cy+scale*.92,scale*1.64,scale*1.28);
   // arms
   ctx.fillStyle=skin;ctx.fillRect(cx-scale*1.02,cy+scale*1.02,scale*.22,scale*.98);ctx.fillRect(cx+scale*.80,cy+scale*1.02,scale*.22,scale*.98);
   // bright shirt detail
   ctx.fillStyle='#ffd928';ctx.fillRect(cx-scale*.12,cy+scale*1.02,scale*.24,scale*.92);
   // square head
   ctx.fillStyle=skin;ctx.fillRect(cx-scale*.66,cy-scale*.82,scale*1.32,scale*1.38);
   // ears
   ctx.fillStyle='#a85d38';ctx.fillRect(cx-scale*.76,cy-scale*.28,scale*.12,scale*.34);ctx.fillRect(cx+scale*.64,cy-scale*.28,scale*.12,scale*.34);
   // curly, chunky hair silhouette and individual curls
   ctx.fillStyle=hair;ctx.fillRect(cx-scale*.72,cy-scale*.94,scale*1.44,scale*.35);
   ctx.fillRect(cx-scale*.67,cy-scale*1.08,scale*.35,scale*.28);
   ctx.fillRect(cx-scale*.28,cy-scale*1.18,scale*.36,scale*.34);
   ctx.fillRect(cx+scale*.12,cy-scale*1.14,scale*.38,scale*.30);
   ctx.fillRect(cx+scale*.42,cy-scale*1.02,scale*.32,scale*.26);
   ctx.fillStyle=hairLight;
   [[-.62,-.91,.22],[ -.43,-1.08,.24],[-.18,-.98,.23],[.06,-1.13,.24],[.31,-1.02,.23],[.52,-.91,.20],[-.48,-.78,.20],[.18,-.82,.20]].forEach(([x,y,s])=>{ctx.beginPath();ctx.arc(cx+scale*x,cy+scale*y,scale*s,0,Math.PI*2);ctx.fill();});
   // expressive oversized eyes with dark pupils and brows
   ctx.fillStyle='#f7f4ec';ctx.beginPath();ctx.ellipse(cx-scale*.29,cy-scale*.20,scale*.19,scale*.16,-.08,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.ellipse(cx+scale*.27,cy-scale*.20,scale*.19,scale*.16,.08,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#17151a';ctx.beginPath();ctx.arc(cx-scale*.25,cy-scale*.20,scale*.075,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(cx+scale*.22,cy-scale*.20,scale*.075,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#241713';ctx.lineWidth=Math.max(3,scale*.055);ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(cx-scale*.48,cy-scale*.40);ctx.lineTo(cx-scale*.13,cy-scale*.39);ctx.moveTo(cx+scale*.10,cy-scale*.39);ctx.lineTo(cx+scale*.45,cy-scale*.40);ctx.stroke();
   // simple friendly smile
   ctx.strokeStyle='#382017';ctx.lineWidth=Math.max(3,scale*.045);ctx.beginPath();ctx.arc(cx,cy+scale*.12,scale*.24,.18,Math.PI-.18);ctx.stroke();
   ctx.fillStyle='rgba(0,0,0,.48)';ctx.fillRect(16,h-112,w-32,92);
   ctx.fillStyle='#fff';ctx.font=`bold ${Math.max(14,w*.038)}px Arial`;ctx.textAlign='center';
   const words=current.text.split(' '), lines=[];let line='';for(const word of words){const t=line?line+' '+word:word;if(ctx.measureText(t).width>w-55){lines.push(line);line=word;}else line=t;}if(line)lines.push(line);
   lines.slice(0,3).forEach((l,i)=>ctx.fillText(l,w/2,h-76+i*24));
 },[current,format]);
 const play=()=>{if(!scenes.length)return;if(playing){stop();return;}setPlaying(true);setStatus('Preview playing');let idx=active;const advance=()=>{if(idx>=scenes.length){stop();setStatus('Preview complete');return;}setActive(idx);if(voice)speak(scenes[idx].text);const d=scenes[idx].duration*1000;idx++;timerRef.current=setTimeout(advance,d);};advance();};
 const exportVideo=async()=>{
   const c=canvasRef.current;if(!c)return;
   if(!c.captureStream||!window.MediaRecorder){setStatus('Video export is not supported in this browser');return;}
   stop();setStatus('Rendering video…');setActive(0);
   const stream=c.captureStream(30);let mime='video/webm;codecs=vp9';if(!MediaRecorder.isTypeSupported(mime))mime='video/webm';
   const rec=new MediaRecorder(stream,{mimeType:mime});chunksRef.current=[];recorderRef.current=rec;
   rec.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data);};
   rec.onstop=()=>{const blob=new Blob(chunksRef.current,{type:mime});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='frameforge-video.webm';a.click();URL.revokeObjectURL(url);stream.getTracks().forEach(t=>t.stop());setStatus('Video downloaded. Add narration audio in your editor for this MVP.');};
   rec.start();let i=0;const step=()=>{if(i>=scenes.length){rec.stop();return;}setActive(i);i++;setTimeout(step,scenes[i-1].duration*1000);};step();
 };
 const voices=typeof speechSynthesis!=='undefined'?speechSynthesis.getVoices():[];
 return <div className="app">
  <header className="topbar"><div className="brand"><div className="brandmark"><Clapperboard size={20}/></div><span>Frame<span className="accent">Forge</span></span><span className="pill">BETA</span></div><div className="top-actions"><span className="saved"><span className="dot"/> All changes saved locally</span><button className="icon-btn" title="Settings"><Settings2 size={18}/></button><button className="avatar">F</button></div></header>
  <main className="shell">
   <aside className="sidebar"><div className="side-label">WORKSPACE</div><button className="side-item active"><Film size={17}/> Video studio</button><button className="side-item" onClick={()=>{setScript(starter);rebuild()}}><RotateCcw size={17}/> New project</button><div className="side-bottom"><div className="free-card"><Sparkles size={17}/><b>Free studio</b><p>Create story videos with tools already in your browser.</p><span>NO API KEY REQUIRED</span></div><div className="profile"><div className="avatar">F</div><div><b>My workspace</b><small>Local project</small></div><ChevronDown size={16}/></div></div></aside>
   <section className="content"><div className="page-head"><div><div className="eyebrow">VIDEO WORKSPACE / NEW PROJECT</div><h1>Create your story video</h1><p>Turn a Roblox story into scenes, narration and captions.</p></div><div className="head-actions"><button className="btn secondary" onClick={()=>{setScript('');setScenes([]);setStatus('New project started')}}><Plus size={16}/> New</button><button className="btn primary" onClick={rebuild}><WandSparkles size={16}/> Generate scenes</button></div></div>
    <div className="workspace"><div className="left-col">
      <div className="panel script-panel"><div className="panel-head"><div className="panel-title"><span className="step">1</span><div><b>Your script</b><small>Paste your story or start with our sample</small></div></div><span className="count">{script.trim().split(/\s+/).filter(Boolean).length} words</span></div><textarea value={script} onChange={e=>setScript(e.target.value)} placeholder="Paste your Roblox story here…"/><div className="panel-foot"><span><Upload size={14}/> Text input</span><button className="text-btn" onClick={()=>setScript(starter)}>Use sample story</button></div></div>
      <div className="panel scenes-panel"><div className="panel-head"><div className="panel-title"><span className="step">2</span><div><b>Scenes</b><small>{scenes.length} scenes · approx. {Math.ceil(total/60)} min</small></div></div><button className="text-btn" onClick={rebuild}><RotateCcw size={13}/> Regenerate</button></div>
       {scenes.length===0?<div className="empty">Your scenes will appear here after you generate them.</div>:<div className="scene-list">{scenes.map((s,i)=><div className={`scene-row ${active===i?'selected':''}`} key={s.id} onClick={()=>setActive(i)}><div className="scene-thumb" style={{background:`linear-gradient(145deg,${s.color}66,#151a2a)`}}><span>{String(i+1).padStart(2,'0')}</span><div className="mini-avatar"/></div><div className="scene-info"><b>{s.title}</b><input value={s.text} onChange={e=>editScene(s.id,{text:e.target.value})} onClick={e=>e.stopPropagation()}/><small>{s.duration}s duration</small></div><button className="tiny-icon" title="Delete scene" onClick={e=>{e.stopPropagation();setScenes(old=>old.filter(x=>x.id!==s.id));setActive(0)}}><Trash2 size={14}/></button></div>)}</div>}
      </div>
     </div>
     <div className="right-col"><div className="panel preview-panel"><div className="panel-head"><div className="panel-title"><span className="step">3</span><div><b>Video preview</b><small>Live scene preview</small></div></div><select value={format} onChange={e=>setFormat(e.target.value)}><option>9:16</option><option>16:9</option><option>1:1</option></select></div><div className="preview-stage"><canvas ref={canvasRef} width={ratio[0]*2} height={ratio[1]*2} style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}/><div className="preview-overlay"><span className="live-dot"/> PREVIEW</div><button className="play-float" onClick={play}>{playing?<Pause size={19}/>:<Play size={19} fill="currentColor"/>}</button></div><div className="timeline"><div className="timeline-top"><span>SCENE {String(active+1).padStart(2,'0')} / {String(scenes.length).padStart(2,'0')}</span><span>{current?.duration||0}.0s</span></div><div className="track">{scenes.map((s,i)=><button key={s.id} onClick={()=>setActive(i)} className={i===active?'active':''} style={{flex:s.duration,background:i===active?'#7785ff':s.color}}/>)}</div></div><div className="render-settings"><div className="setting-row"><div className="setting-icon"><Mic2 size={16}/></div><div className="setting-copy"><b>AI voice narration</b><small>Uses your browser's built-in speech voice</small></div><label className="switch"><input type="checkbox" checked={voice} onChange={e=>setVoice(e.target.checked)}/><span/></label></div><div className="setting-row"><div className="setting-icon"><Captions size={16}/></div><div className="setting-copy"><b>Subtitles</b><small>On-screen script captions</small></div><label className="switch"><input type="checkbox" checked={captions} onChange={e=>setCaptions(e.target.checked)}/><span/></label></div><div className="voice-select"><label>VOICE</label><select value={voiceName} onChange={e=>setVoiceName(e.target.value)}><option>Default voice</option>{voices.map(v=><option key={v.name}>{v.name}</option>)}</select><label>SPEED</label><select value={rate} onChange={e=>setRate(Number(e.target.value))}><option value="0.8">0.8×</option><option value="1">1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select></div></div><button className="btn export" onClick={exportVideo}><Download size={17}/> Export video <span>WEBM</span></button><div className="status"><span className="dot"/> {status}</div></div></div>
    </div>
    <div className="notice"><Sparkles size={16}/><div><b>Free-first workflow</b><p>Scene creation and speech use your browser. This MVP exports a silent WebM preview; narration playback is available separately. MP4 conversion and embedded AI voice are planned for the next version.</p></div></div>
   </section>
  </main>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
