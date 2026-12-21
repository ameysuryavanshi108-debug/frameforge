// Timing is expressed in samples so that captions, animation and the WAV share one clock.
const rate=24000;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function phrases(text,delivery={},speed=1){
 const raw=text.replace(/^(blue|red|green|yellow|purple)\s*:\s*/i,'').trim();
 if(delivery.style==='Classic')return [{text:raw,speed,pause:0}];
 const conversation=delivery.style==='Conversational';
 // Speak clock readings and initialisms without changing screen captions.
 const spoken=conversation?raw.replace(/\b(1[0-2]|[1-9]):([0-5]\d)\s*([ap])\.?m\b/gi,
   (_,h,m,ap)=>h+(m==='00'?'':+m<10?' oh '+Number(m):' '+m)+' '+ap.toUpperCase()+' M')
   .replace(/\b(AI|VR|GPS|USB|PC)\b/g,m=>m.split('').join(' ')):raw;
 const clean=spoken.replace(/\s+/g,' ').replace(/\.{3,}/g,'…').replace(/!{2,}/g,'!').replace(/\?{2,}/g,'?')
   .replace(/\b([1-9]|1[0-2])\s*([ap])\.?m\.?\b/gi,(_,n,p)=>n+' '+p.toUpperCase()+' M');
 // Leave ordinary clauses together so the voice can phrase the whole thought.
 const expressive=conversation||delivery.style==='Expressive';
 // Keep short clauses intact and give long contrasts their own delivery.
 const script=expressive?clean.replace(/([,])\s+(?=(?:but|yet|until|then|instead)\b)/gi,'$1\n')
   .replace(/([!?]["”]?)\s+(?=[A-Z])/g,'$1\n'):clean;
 const parts=[];
 const turns=conversation?script.replace(/([.])\s+(?=[A-Z])/g,(m,stop,offset,line)=>
   /\b(?:Dr|Mr|Mrs|Ms|Prof|St|Jr)$/i.test(line.slice(0,offset))?m:stop+'\n'):script;
 for(const phrase of turns.split(/\n|(?<=…|;|—)\s+/u)){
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
   let pace=1+(speed-1)*.66+(length<=3?-.045:length>14?.025:0)
     +(question?-.024:excited?.022:0)-(story?.048:.012)-(suspense?.055:0);
   let pause=suspense?490:!last?165:question?310:excited?225:/[,;—]$/.test(line)?145:265;
   if(last&&delivery.change)pause+=65;
   if(story)pause+=75;
   if(expressive){
     const tone=delivery.tone;
     const quiet=tone==='sad'||tone==='calm';
     const urgent=tone==='angry'||tone==='scared';
     const turn=/^(but|yet|until|instead)\b/i.test(line);
     pace+=(turn?-.045:0)+(quiet?-.025:urgent?.027:0);
     pace+=last&&length>4?-.021:!last&&!suspense?.014:0;
     pause+=quiet?90:urgent&&!suspense?-45:question?60:0;
     if(suspense)pause+=100;
     if(!last&&/,$/.test(line))pause=quiet?215:130;
   }
   if(conversation){
     const hesitation=/^(well|um|uh|wait|actually|okay|hey)\b/i.test(line);
     const aside=/^(and|so|because|then)\b/i.test(line);
     pace+=hesitation?-.042:aside?.028:question?-.016:0;
     if(!last&&!suspense)pause=/,$/.test(line)?125:question?305:excited?190:230;
     if(last&&delivery.change)pause=question?230:excited?160:215;
     if(suspense)pause=505;
   }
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
