import {phrases,spaceLine} from './delivery.js';
// Single-use worker. Termination frees the model before video encoding.
self.onmessage=async ({data:scenes})=>{
 const setStatus=(message,progress=0)=>self.postMessage({message,progress});
 try{
     const originalFetch=self.fetch;
     const routedFetch=(input,init)=>{
       const address=typeof input==='string'?input:input instanceof URL?input.href:input.url;
       const match=address?.match(/^https:\/\/huggingface\.co\/(?:onnx-community|konecth)\/Kokoro-82M-v1\.0-ONNX\/resolve\/main\/([^?]+)(?:\?.*)?$/);
       if(match)return originalFetch.call(self,self.location.origin+'/api/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/'+match[1],init).then(response=>{if(!response.ok)throw new Error('Model asset '+match[1]+' HTTP '+response.status);return response;});
       return originalFetch.call(self,input,init);
     };
     self.fetch=routedFetch;
       const {env}=await import('@huggingface/transformers');
       env.remoteHost=self.location.origin+'/api/models/';
       env.remotePathTemplate='{model}/resolve/{revision}/';
       env.allowLocalModels=false;env.useBrowserCache=true;
       if(env.backends?.onnx?.wasm){env.backends.onnx.wasm.numThreads=1;env.backends.onnx.wasm.proxy=false;env.backends.onnx.wasm.wasmPaths=self.location.origin+'/onnx/';}
       const {KokoroTTS}=await import('kokoro-js');
       setStatus('Loading neural voice through model proxy…');
       const model=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
     const parts=[],timed=[];let total=0;
     for(const [i,scene] of scenes.entries()){
       setStatus('Generating neural narration '+(i+1)+' / '+scenes.length,i/scenes.length);
       const {synthesis,delivery,...line}=scene;
       const start=total;
       const voice=synthesis?.voice||'af_heart';
       const change=scenes[i+1]&&scenes[i+1].synthesis?.voice!==voice;
       const segments=phrases(synthesis?.spoken??scene.text,{...delivery,change},synthesis?.speed);
       for(const segment of segments){
       const audio=await model.generate(segment.text,{voice,speed:segment.speed});
       let samples=audio.audio;
       if(!samples?.length)throw new Error('Empty neural narration for scene '+(i+1));
       if(audio.sampling_rate&&audio.sampling_rate!==24000){const raw=samples,ratio=audio.sampling_rate/24000;samples=new Float32Array(Math.round(raw.length/ratio));for(let j=0;j<samples.length;j++){const p=j*ratio,k=Math.floor(p),f=p-k;samples[j]=(raw[k]||0)*(1-f)+(raw[Math.min(k+1,raw.length-1)]||0)*f;}}
       const rate=24000;
       // Preserve sample counts so scene timing remains aligned.
       const processed=new Float32Array(samples.length);
       let prev=0,high=0,low=0,peak=0;
       const hp=Math.exp(-2*Math.PI*65/rate),lp=1-Math.exp(-2*Math.PI*10000/rate);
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
       samples=segment.pause?spaceLine(processed,segment.pause,total===0):processed;
       parts.push(samples);total+=samples.length;
       }
       timed.push({...line,duration:(total-start)/24000});
     }
     const rate=24000,buffer=new ArrayBuffer(44+total*2),view=new DataView(buffer);
     const str=(offset,t)=>{for(let i=0;i<t.length;i++)view.setUint8(offset+i,t.charCodeAt(i));};
     str(0,'RIFF');view.setUint32(4,36+total*2,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,total*2,true);
     let n=0;const envelope=[],edges=[];let last=0;for(const part of parts)for(const sample of part){view.setInt16(44+n*2,Math.max(-1,Math.min(1,sample))*32767,true);const k=Math.floor(n/480);edges[k]=(edges[k]||0)+Math.abs(sample-last)/480;last=sample;envelope[k]=(envelope[k]||0)+sample*sample/480;n++;}

     const levels=Float32Array.from(envelope,Math.sqrt);
     const brightness=Float32Array.from(edges);self.postMessage({buffer,levels,brightness,timed},[buffer,levels.buffer,brightness.buffer]);
 }catch(error){self.postMessage({error:error?.message||String(error)});}
};
