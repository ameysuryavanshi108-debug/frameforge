import React,{useEffect,useRef,useState} from 'react';
import {Download,Play,Pause} from 'lucide-react';
import './preview.css';

export function ExportPreview({file,player,stopLive,busy,discard}){
 const panel=useRef(null);
 const [playing,setPlaying]=useState(false);
 const [confirming,ask]=useState(false);
 const [error,setError]=useState('');
 const format=file.name.split('.').pop().toUpperCase();
 useEffect(()=>{
   panel.current?.scrollIntoView({block:'center'});
 },[]);
 async function toggle(){
   const video=player.current;
   if(!video||busy)return;
   if(!video.paused){video.pause();return;}
   try{
     setError('');
     if(video.ended)video.currentTime=0;
     await video.play();
   }catch(e){
     if(e.name!=='AbortError')setError('Playback unavailable. Try the video controls or render again in another format.');
   }
 }
 return <section className="export-review" ref={panel} aria-label="Finished video">
   <strong>Last render · {format} · {file.width} × {file.height}</strong>
   <video aria-label="Rendered video" playsInline controls preload="auto" ref={player}
    src={file.url} style={{aspectRatio:file.width+'/'+file.height}}
    onPlay={e=>{if(busy){e.currentTarget.pause();return;}stopLive();setPlaying(true);setError('');}}
    onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
    onError={()=>setError('This browser could not play the file. Try rendering in another format. You can still download this one.')}/>
   {error&&<span role="alert">{error}</span>}
   <button type="button" className="btn secondary" disabled={busy} onClick={toggle}>
    {playing?<Pause size={16}/>:<Play size={16}/>}{playing?'Pause video':'Play video'}
   </button>
   <a className="btn primary" href={file.url} download={file.name} onClick={()=>player.current?.pause()}>
    <Download size={16}/>Download {format}
   </a>
   {confirming?<div className="discard132" role="group" aria-label="Confirm removal">
     <small>Remove this video from FrameForge? Scenes, downloads and transfers stay intact.</small>
     <button type="button" className="btn secondary" onClick={()=>ask(false)}>Keep video</button>
     <button type="button" className="btn secondary" disabled={busy} onClick={discard}>Confirm discard</button>
   </div>:<button type="button" className="btn secondary" disabled={busy} onClick={()=>ask(true)}>Discard render</button>}
   <small>Render again to include new edits. Download before leaving this page.</small>
 </section>;
}
