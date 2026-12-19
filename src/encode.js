import {titleCard} from './director.js';
import {schedule} from './studio.js';
import {Output,BufferTarget,CanvasSource,AudioSample,AudioSampleSource,Mp4OutputFormat,WebMOutputFormat,canEncodeAudio,canEncodeVideo} from 'mediabunny';

// The animation, captions and audio all use seconds from the same timeline.
export async function encode({shorts=false,timeline,sound,notes=[],source,render,progress,signal,format,captions,short,fps,container,ctx:reserved}){
  signal.throwIfAborted();
  const outputCanvas=document.createElement('canvas');
  const long=Math.round(short*16/9/2)*2;
  const width=outputCanvas.width=format==='16:9'?long:short;
  const height=outputCanvas.height=format==='9:16'?long:short;
  const ctx=outputCanvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Video canvas unavailable.');
  let duration=0,index=0;
  const ends=timeline.map(scene=>{
    const seconds=Number(scene.duration);
    if(!Number.isFinite(seconds)||seconds<=0)throw new Error('Check the duration of '+scene.title);
    return duration+=seconds;
  });
  if(!duration)throw new Error('Generate scenes first.');
  // Extra frames share visual detail. Limit file growth on high-rate exports.
  const bitrate=Math.round(width*height*.14*Math.min(fps,Math.sqrt(60*fps)));
  const draw=(time,dt)=>{
     signal.throwIfAborted();
     while(index<ends.length-1&&time>=ends[index])index++;
     render(index,time,time-(ends[index-1]||0),dt,width,height);
     if(source.width!==width||source.height!==height)throw new Error('3D render size changed. Retry export.');
     ctx.drawImage(source,0,0);
     const caption=timeline[index].captionOverride??timeline[index].text;
     if(shorts)titleCard(ctx,timeline[index],(time-(ends[index-1]||0))/timeline[index].duration);
     else if(captions&&caption){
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
     progress(28+Math.floor(68*time/duration),'Rendering scene '+(index+1)+' of '+ends.length);
  };
  try{
    let audio;
    if(sound){
      progress(27,'Preparing audio');
      const bytes=await (await fetch(sound,{signal})).arrayBuffer();
      audio=await new OfflineAudioContext(2,1,48000).decodeAudioData(bytes);
      signal.throwIfAborted();
    }
    if(notes.length){
      const mixer=new OfflineAudioContext(audio?.numberOfChannels||1,Math.ceil(duration*48000),48000);
      if(audio){
        const speech=mixer.createBufferSource();speech.buffer=audio;
        speech.connect(mixer.destination);speech.start();
      }
      schedule(mixer,notes);
      audio=await mixer.startRendering();
      signal.throwIfAborted();
      for(let i=0;i<audio.numberOfChannels;i++){
        const samples=audio.getChannelData(i);
        for(let j=0;j<samples.length;j++)samples[j]=Math.max(-.99,Math.min(.99,samples[j]));
      }
    }
    const channels=audio?.numberOfChannels;
    const choices=[['mp4','avc','aac'],['webm','vp8','opus'],['webm','vp9','opus']];
    for(const [extension,v,a] of choices){
      if(container!=='auto'&&extension!==container)continue;
      signal.throwIfAborted();
      if(!await canEncodeVideo(v,{width,height,bitrate}).catch(()=>false))continue;
      if(audio&&!await canEncodeAudio(a,{numberOfChannels:channels,sampleRate:48000,bitrate:128000}).catch(()=>false))continue;
      signal.throwIfAborted();
      const target=new BufferTarget();
      const output=new Output({target,format:extension==='mp4'?new Mp4OutputFormat():new WebMOutputFormat()});
      const video=new CanvasSource(outputCanvas,{codec:v,bitrate,keyFrameInterval:2});
      output.addVideoTrack(video,{frameRate:fps});
      const track=audio?new AudioSampleSource({codec:a,bitrate:128000}):null;
      if(track)output.addAudioTrack(track);
      const cancel=()=>output.cancel().catch(()=>{});
      signal.addEventListener('abort',cancel,{once:true});
      try{
        await output.start();
        let cursor=0,lastYield=performance.now();
        const count=Math.ceil(duration*fps-1e-7);
        for(let i=0;i<count;i++){
          signal.throwIfAborted();
          const t=i/fps,span=Math.min(1/fps,duration-t);
          draw(t,1/fps);
          await video.add(t,span);
          if(track){
            const end=Math.round((t+span)*48000),size=end-cursor;
            if(size>0){
              const data=new Float32Array(size*channels);
              for(let c=0;c<channels;c++)data.set(audio.getChannelData(c).subarray(cursor,end),c*size);
              const sample=new AudioSample({data,format:'f32-planar',sampleRate:48000,numberOfChannels:channels,timestamp:cursor/48000});
              try{await track.add(sample);}finally{sample.close();}
              cursor=end;
            }
          }
          if(performance.now()-lastYield>24){
            await new Promise(resolve=>setTimeout(resolve,0));lastYield=performance.now();
          }
        }
        signal.throwIfAborted();
        progress(98,'Finishing video');
        await output.finalize();
        return {blob:new Blob([target.buffer],{type:'video/'+extension}),extension,width,height,fps};
      }catch(error){
        cancel();signal.throwIfAborted();
        if(container!=='auto'||index>0)throw error;
        index=0; // Try the next codec if a hardware encoder failed at startup.
      }
      finally{signal.removeEventListener('abort',cancel);}
    }
    // Older browsers can still record the combined canvas and Web Audio stream.
    signal.throwIfAborted();
    // Real-time capture can silently drop frames at the screen refresh limit.
    if(fps>=60)throw new Error('This browser cannot encode '+fps+' FPS with the selected format and audio. '+(container==='auto'?'Try 30 or 24 FPS.':'Try Auto format or choose 30 FPS.'));
    index=0;
    return await record({outputCanvas,audio,reserved,draw,fps,container,duration,signal,bitrate,width,height,progress});
  }finally{outputCanvas.width=outputCanvas.height=1;}
}

async function record({outputCanvas,audio,reserved,draw,fps,container,duration,signal,bitrate,width,height,progress}){
  if(!window.MediaRecorder||!outputCanvas.captureStream)throw new Error('No compatible video encoder. Try Auto in Chrome.');
  const mimeType=['video/mp4;codecs=avc1.42E01E'+(audio?',mp4a.40.2':''),'video/webm;codecs=vp8'+(audio?',opus':''),'video/webm','video/mp4']
    .find(m=>(container==='auto'||m.includes(container))&&MediaRecorder.isTypeSupported(m));
  if(!mimeType)throw new Error('Format unavailable. Choose Auto.');
  const stream=outputCanvas.captureStream(fps);
  let context,node,recorder,frame,deadline,abort;
  try{
    if(audio){
      context=reserved||new AudioContext();
      const close=()=>context.close().catch(()=>{});
      signal.addEventListener('abort',close,{once:true});
      try{await context.resume();signal.throwIfAborted();}
      finally{signal.removeEventListener('abort',close);}
      const destination=context.createMediaStreamDestination();
      node=context.createBufferSource();node.buffer=audio;node.connect(destination);
      stream.addTrack(destination.stream.getAudioTracks()[0]);
    }
    signal.throwIfAborted();
    const chunks=[];
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:bitrate,audioBitsPerSecond:128000});
    await new Promise((resolve,reject)=>{
      abort=()=>reject(signal.reason);signal.addEventListener('abort',abort,{once:true});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=e=>reject(e.error||new Error('Recording failed.'));
      let finishing=false;
      recorder.onstop=()=>finishing?resolve():reject(new Error('Recorder stopped early.'));
      draw(0,1/fps);recorder.start(1000);
      const clock=()=>context?context.currentTime:performance.now()/1000;
      const start=clock();node?.start(start);
      let last=0;
      const tick=()=>{
        try{
          const t=clock()-start;
          if(t>=duration){
            finishing=true;progress(98,'Finishing video');recorder.stop();return;
          }
          if(t-last>=1/fps-.002){draw(t,Math.min(.1,t-last));last=t;}
          frame=requestAnimationFrame(tick);
        }catch(error){reject(error);}
      };
      deadline=setTimeout(()=>reject(new Error('Recorder timed out.')),duration*1000+12000);
      frame=requestAnimationFrame(tick);
    });
    const extension=mimeType.includes('mp4')?'mp4':'webm';
    return {blob:new Blob(chunks,{type:'video/'+extension}),extension,width,height};
  }finally{
    if(abort)signal.removeEventListener('abort',abort);
    cancelAnimationFrame(frame);clearTimeout(deadline);
    if(recorder?.state==='recording')recorder.stop();
    stream.getTracks().forEach(track=>track.stop());
    if(context&&context!==reserved)context.close().catch(()=>{});
  }
}
