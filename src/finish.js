import {titleCard} from './director.js';

export function srt(cues){
 const stamp=t=>{
   const ms=Math.round(t*1000);
   const pad=(n,size=2)=>String(Math.floor(n)).padStart(size,'0');
   return pad(ms/3600000)+':'+pad(ms/60000%60)+':'+pad(ms/1000%60)+','+pad(ms%1000,3);
 };
 return cues.map(({start,end,text},i)=>
   (i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+text.replace(/\r?\n\s*\n/g,'\n')+'\n'
 ).join('\n');
}

// Ignore silent pauses when estimating the highlighted word. Cache one cumulative
// speech clock per generated track. Uploaded tracks fall back to scene time.
const clocks=new WeakMap();
export function speechTime(levels,start,duration,t){
 if(!levels?.length)return t;
 let clock=clocks.get(levels);
 if(!clock){
   clock=new Float64Array(levels.length+1);
   for(let i=0;i<levels.length;i++)clock[i+1]=clock[i]+Math.min(1,levels[i]*90);
   clocks.set(levels,clock);
 }
 const at=x=>clock[Math.min(levels.length,Math.max(0,Math.round(x*50)))];
 const base=at(start),span=at(start+duration)-base;
 return span>0?(at(start+t*duration)-base)/span:t;
}
export function wordIndex(words,t){
 const weight=word=>Math.sqrt(word.length)+.6;
 let left=words.reduce((a,w)=>a+weight(w),0)*t;
 for(let i=0;i<words.length;i++)if((left-=weight(words[i]))<0)return i;
 return words.length-1;
}

export function dip(local,duration,index,count){
 const edge=Math.min(.32,duration*.32);
 const k=Math.max(0,index?1-local/edge:0,index<count-1?1-(duration-local)/edge:0);
 return k*k*(3-2*k);
}

function atmosphere(ctx,w,h,time,f){
 if(f.grade==='Dusk'||f.grade==='Amber'){
   const shade=ctx.createLinearGradient(0,0,0,h);
   shade.addColorStop(0,f.grade==='Amber'?'#ff93252b':'#30267763');
   shade.addColorStop(1,f.grade==='Amber'?'#77224c38':'#0319367a');
   ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
 }
 if(f.weather==='Mist'){
   ctx.save();
   for(let i=0;i<4;i++){
     const y=h*(.62+i*.12+.05*Math.sin(time*.55+i));
     const fog=ctx.createLinearGradient(0,y-h*.21,0,y+h*.21);
     fog.addColorStop(0,'#c8dafa00');fog.addColorStop(.5,'#c8dafa25');fog.addColorStop(1,'#c8dafa00');
     ctx.fillStyle=fog;ctx.fillRect(0,y-h*.21,w,h*.42);
   }
   ctx.restore();return;
 }
 const petals=f.weather==='Petals';
 if(petals||f.weather==='Fireflies'){
   ctx.save();
   const unit=Math.min(w,h);
   for(let i=1;i<=44;i++){
     const d=.5+(i*17%37)/37,phase=i+time*d;
     const x=((i*.423+1+(petals?time*.045:.06*Math.sin(phase)))%1)*w;
     const y=(i*.618+1+(petals?time*d*.105:.035*Math.cos(phase)))%1*h;
     ctx.globalAlpha=.56+.34*Math.sin(phase*2);
     if(petals){
       ctx.fillStyle=i%2?'#ffd5e3':'#ff96bb';ctx.beginPath();
       ctx.ellipse(x,y,unit*.009*d,unit*.004*d,phase*2,0,Math.PI*2);ctx.fill();
     }else{
       for(const radius of [.012,.004]){
         ctx.fillStyle=radius>.01?'#ffdc5840':'#fff3a1';
         ctx.beginPath();ctx.arc(x,y,unit*radius*d,0,Math.PI*2);ctx.fill();
       }
     }
   }
   ctx.restore();return;
 }
 const rain=f.weather==='Rain',snow=f.weather==='Snow';
 if(!rain&&!snow)return;
 ctx.save();
 ctx.fillStyle=ctx.strokeStyle=rain?'#caf0ff88':'#ffffffbc';
 ctx.lineWidth=Math.max(1,w*.0015);ctx.beginPath();
 for(let i=1;i<=72;i++){
   const depth=.5+(i*17%37)/37;
   const y=(i*.618+time*depth*(rain?1.12:.114))%1;
   const x=((i*.423+1+(rain?-.2*y:.045*Math.sin(time*depth+i)))%1)*w;
   if(rain){ctx.moveTo(x,y*h);ctx.lineTo(x-w*.006*depth,y*h+h*.03*depth);}
   else {ctx.moveTo(x,y*h);ctx.arc(x,y*h,Math.min(w,h)*.0036*depth,0,Math.PI*2);}
 }
 if(rain)ctx.stroke();else ctx.fill();
 ctx.restore();
}

function type(ctx,words,n,style,accent,w,h,shorts,high){
 const headline=style==='Headline',solo=style==='Punch';
 const size=Math.min(w*(shorts?(solo?.14:.083):.053),h*(shorts?.115:.075));
 const per=solo?1:headline?4:3,first=n-n%per;
 const block=words.slice(first,first+per);
 const y=h*(shorts?.52:high?.22:.79);
 ctx.textBaseline='middle';ctx.textAlign=headline?'left':'center';
 ctx.font='900 '+size+'px Arial,sans-serif';
 if(headline){
   const top=y-block.length*size*.58;
   ctx.fillStyle='#090e20df';ctx.fillRect(.06*w,top-size*.28,.88*w,size*(block.length*1.16+.56));
   ctx.fillStyle=accent;ctx.fillRect(.06*w,top-size*.28,w*.012,size*(block.length*1.16+.56));
   block.forEach((word,i)=>{
     ctx.fillStyle=first+i===n?accent:'#fff';
     ctx.fillText(word,w*.117,top+size*(.58+i*1.16),w*.77);
   });
 }else{
   const gap=size*.25,widths=block.map(word=>ctx.measureText(word).width);
   const full=widths.reduce((a,b)=>a+b,0)+gap*(block.length-1);
   const scale=Math.min(1,w*.84/full);
   ctx.translate(w/2,y);ctx.scale(scale,scale);
   ctx.fillStyle='#080e20e8';ctx.fillRect(-full/2-gap*1.4,-size*.83,full+gap*2.8,size*1.66);
   let x=-full/2;
   block.forEach((word,i)=>{
     ctx.fillStyle=first+i===n?accent:'#fff';
     ctx.fillText(word,x+widths[i]/2,0);
     x+=widths[i]+gap;
   });
 }
}

export function composite(ctx,scene,local,time,index,count,shorts,captions,f={},levels){
 const {width:w,height:h}=ctx.canvas;
 const t=Math.max(0,Math.min(1,local/scene.duration));
 ctx.save();
 atmosphere(ctx,w,h,time,f);
 if(f.lens==='Vignette'||f.lens==='Widescreen'){
   const radius=Math.hypot(w,h)*.54;
   const edge=ctx.createRadialGradient(w*.5,h*.47,radius*.32,w*.5,h*.47,radius);
   edge.addColorStop(0,'#080d2100');edge.addColorStop(1,'#04091c8c');
   ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
   if(f.lens==='Widescreen'){
     const bar=h*.048;
     ctx.fillStyle='#060712';ctx.fillRect(0,0,w,bar);ctx.fillRect(0,h-bar,w,bar);
   }
 }
 if(scene.headline?.trim()){
   const size=Math.min(.062*w,.078*h);
   const top=f.position==='Top'&&!shorts?h*.75:h*.085;
   const intro=Math.min(1,local/.35);
   ctx.save();ctx.translate(.06*w,top+(1-intro)**3*size*.6);
   ctx.fillStyle='#101628e6';ctx.fillRect(0,0,.88*w,size*1.72);
   ctx.fillStyle=scene.highlight||f.accent||'#9aefdc';ctx.fillRect(0,0,.011*w,size*1.72);
   ctx.fillStyle='#fff';ctx.font='bold '+size+'px Arial,sans-serif';
   ctx.textBaseline='middle';ctx.textAlign='left';
   ctx.fillText(scene.headline.trim(),.045*w,size*.86,.79*w);ctx.restore();
 }
 const text=(scene.captionOverride??scene.text??'').trim();
 if(text&&(shorts||captions)){
   const progress=speechTime(levels,time-local,scene.duration,t);
   ctx.save();
   if(shorts&&(!f.layout||f.layout==='Stack'))titleCard(ctx,scene.highlight||!f.accent?scene:{...scene,highlight:f.accent},progress);
   else if(!shorts&&(!f.subtitles||f.subtitles==='Classic'))classic(ctx,text,f.position==='Top',progress);
   else{
     const words=text.split(/\s+/);
     type(ctx,words,wordIndex(words,progress),shorts?f.layout:f.subtitles,
       scene.highlight||f.accent||'#ffdc64',w,h,shorts,f.position==='Top');
   }
   ctx.restore();
   if(shorts&&f.progress){
     ctx.fillStyle=scene.highlight||f.accent||'#ffdc64';
     ctx.fillRect(0,h*.925,w*t,Math.max(2,h*.004));
   }
 }
 const a=dip(local,scene.duration,index,count);
 const transition=local>scene.duration/2?f.outgoing??f.transition:f.transition;
 if(a&&['Fade','Iris','White'].includes(transition)){
   ctx.fillStyle=transition==='White'?'#fff':'#080b18';
   if(transition==='Iris'){
     ctx.beginPath();ctx.rect(0,0,w,h);
     ctx.arc(w/2,h/2,Math.hypot(w,h)*.51*(1-a),0,Math.PI*2);
     ctx.fill('evenodd');
   }else{ctx.globalAlpha=a;ctx.fillRect(0,0,w,h);}
 }
 ctx.restore();
}

function classic(ctx,caption,high,progress){
       const fontSize=ctx.canvas.width*.038;
       const lineHeight=fontSize*1.35;
       const maxWidth=ctx.canvas.width*.88;
       ctx.font='600 '+fontSize+'px Arial, sans-serif';
       const words=caption.split(/\s+/);const lines=[];let line='';
       for(const word of words){
         const candidate=line?line+' '+word:word;
         if(ctx.measureText(candidate).width>maxWidth&&line){lines.push(line);line=word;}else line=candidate;
       }
       if(line)lines.push(line);
       let start=0;
       if(lines.length>3){
         let remaining=wordIndex(words,progress);
         for(let i=0;i<lines.length;i++){
           remaining-=lines[i].split(' ').length;
           if(remaining<0){start=i-i%3;break;}
         }
       }
       const visibleLines=lines.slice(start,start+3);
       const boxHeight=visibleLines.length*lineHeight+fontSize*1.15;
       const boxY=high?ctx.canvas.height*.1:ctx.canvas.height-boxHeight-ctx.canvas.height*.055;
       ctx.fillStyle='rgba(0,0,0,.76)';
       ctx.fillRect(ctx.canvas.width*.045,boxY,ctx.canvas.width*.91,boxHeight);
       ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
       visibleLines.forEach((text,index)=>ctx.fillText(text,ctx.canvas.width/2,boxY+fontSize*.62+index*lineHeight,maxWidth));
}
