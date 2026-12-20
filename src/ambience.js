// One reusable looping noise source per context, with scene-specific colour and swells.
const buffers=new WeakMap();
const profiles={Surf:[840,.23],Wind:[380,.14],Rainfall:[4100,.42]};
export function bed(scene,at,volume){
 const kind=scene.ambience;
 if(!Object.hasOwn(profiles,kind)||!volume)return;
 const level=Math.min(1,Math.max(0,(scene.ambienceLevel??35)/100));
 if(level)return {at,length:Number(scene.duration),kind,gain:level*volume*.01};
}
export function playBed(ctx,note,start){
 let buffer=buffers.get(ctx);
 if(!buffer){
   buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
   const data=buffer.getChannelData(0);
   let seed=76;
   for(let i=0;i<data.length;i++){
     seed=Math.imul(1664525,seed)+1013904223>>>0;
     data[i]=seed/2147483648-1;
   }
   buffers.set(ctx,buffer);
 }
 const [frequency,rate]=profiles[note.kind];
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),fade=ctx.createGain();
 const swell=ctx.createOscillator(),depth=ctx.createGain(),mix=ctx.createGain();
 const t=start+note.at,end=t+note.length,ramp=Math.min(.24,note.length*.35);
 source.buffer=buffer;source.loop=true;
 filter.type='lowpass';filter.frequency.value=frequency;filter.Q.value=-4;
 swell.frequency.value=rate;depth.gain.value=note.kind==='Rainfall'?.09:.48;
 swell.connect(depth).connect(mix.gain);
 const level=note.gain*(note.kind==='Rainfall'?.15:.32);
 fade.gain.setValueAtTime(0,t).linearRampToValueAtTime(level,t+ramp)
   .setValueAtTime(level,end-ramp).linearRampToValueAtTime(0,end);
 source.connect(filter).connect(mix).connect(fade).connect(ctx.destination);
 source.start(t);swell.start(t);source.stop(end);swell.stop(end);
}
