// Timing is expressed in samples so that captions, animation and the WAV share one clock.
const rate=24000;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function phrases(text,delivery={},speed=1){
 const raw=text.replace(/^(blue|red|green|yellow|purple)\s*:\s*/i,'').trim();
 if(delivery.style==='Classic')return [{text:raw,speed,pause:0}];
 const clean=raw.replace(/\s+/g,' ').replace(/\.{3,}/g,'…').replace(/!{2,}/g,'!').replace(/\?{2,}/g,'?')
   .replace(/\b([1-9]|1[0-2])\s*([ap])\.?m\.?\b/gi,(_,n,p)=>n+' '+p.toUpperCase()+' M');
 // Leave ordinary clauses together so the voice can phrase the whole thought.
 const parts=[];
 for(const phrase of clean.split(/(?<=…|;|—)\s+/u)){
   let line='';
   for(const word of phrase.split(' ')){
     if(line.length+word.length>220||line.length>120&&/[,!?]$/.test(line)){
       parts.push(line);line='';
     }
     line+=(line?' ':'')+word;
   }
   if(line)parts.push(line);
 }
 if(!parts.length)throw Error('Add words after the speaker name.');
 return parts.map((line,i)=>{
   const last=i===parts.length-1;
   const question=/\?["”']?$/.test(line),excited=/!["”']?$/.test(line);
   const suspense=/…["”']?$/.test(line);
   const length=line.split(' ').length;
   const story=delivery.style==='Storyteller';
   const pace=1+(speed-1)*.66+(length<=3?-.045:length>14?.025:0)
     +(question?-.024:excited?.022:0)-(story?.048:.012)-(suspense?.055:0);
   let pause=suspense?490:!last?165:question?310:excited?225:/[,;—]$/.test(line)?145:265;
   if(last&&delivery.change)pause+=65;
   if(story)pause+=75;
   if(!/[.!?,;:…—]["”']?$/.test(line))line+=last?'.':',';
   return {text:line,speed:clamp(pace*(delivery.tempo||1),.78,1.19),pause:Math.round(pause*rate/1000)};
 });
}

// Trim only quiet outer padding. Keep a safety margin around consonants and preserve inner breaths.
export function spaceLine(samples,pause,first){
 let left=0,right=samples.length;
 const threshold=.0012;
 while(left<right&&Math.abs(samples[left])<threshold)left++;
 while(right>left&&Math.abs(samples[right-1])<threshold)right--;
 if(right<=left)throw Error('The voice returned silence. Check the scene text.');
 const lead=first?1440:960;
 left=Math.max(0,left-lead);
 const pad=Math.max(1440,pause-lead);
 const end=Math.min(samples.length,right+pad);
 const out=new Float32Array(right-left+pad);
 out.set(samples.subarray(left,end));
 const fade=Math.min(120,Math.floor((end-left)/2));
 for(let i=0;i<fade;i++){
   out[i]*=i/fade;
   out[end-left-1-i]*=i/fade;
 }
 return out;
}
