import * as T from 'three';
import {extraLocations} from './locations.js';

// Seeded scenery with one draw per geometry and material combination.
export function buildSet(id){
 const group=new T.Group(),batches=new Map();
 group.position.set(35,0,65);
 let seed=731;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const item=(kind,x,y,z,w,h,d,color,rz=0,ry=0)=>{
   if(!batches.has(kind))batches.set(kind,[]);
   const obj=new T.Object3D();
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz);obj.updateMatrix();
   batches.get(kind).push([obj.matrix,new T.Color(color)]);
 };
 const box=(...args)=>item('box',...args),rock=(...args)=>item('rock',...args);
 const cone=(...args)=>item('cone',...args),lit=(...args)=>item('lit',...args);
 const floor=(color,size=150)=>box(0,-.3,0,size,.6,size,color);
 const mountain=(x,z,h,c)=>cone(x,h/2,z,h*1.55,h,h*1.25,c);
 if(id==='lanternHall'||id==='skylineStudio'){
   group.position.set(0,.21,7);
   const hall=id==='lanternHall';
   floor(hall?'#68514b':'#37222e');
   for(let x=-15;x<=15;x++)for(let z=-8;z<11;z++)
     box(x*1.4,.003,z*1.4,1.38,.012,1.38,hall?((x+z)%2?'#afa6a2':'#f7e8cf'):((x+z)%2?'#553636':'#684337'));
   box(0,6,-11,54,18,1,hall?'#436060':'#10203b');
   if(!hall){
     for(let j=-20;j<=20;j++){
       const x=j*1.1,h=2+rand()*6;
       box(x,h/2,-10,1.09,h,.4,j%2?'#1b3154':'#182548');
       for(let i=0;i<h-.4;i+=.45)for(const dx of [-.31,0,.31])
         if(rand()>.53)lit(x+dx,i+.18,-9.77,.14,.19,.04,rand()>.55?'#f8bc72':'#5990be');
     }
   }
   for(let i=-6;i<=6;i++){
     const x=i*3.6;
     box(x,5,-8,.23,14,.44,'#2b2030');
     box(x,1,-7.8,3.6,2,.55,hall?'#8c5040':'#583429');
     box(x,2,-7.8,3.6,.14,.79,'#bc844e');
     if(hall){
       for(let j=0;j<5;j++)box(x+.72*j-1.46,1,-7.49,.64,1.7,.09,j%2?'#ad684a':'#9c5335');
       box(x,7.8,-5,.11,5,.11,'#423347');
       box(x,5.24,-5,.78,.18,.78,'#65362a');
       lit(x,4.8,-5,.62,.73,.62,'#ffdb79');
       box(x,4.4,-5,.78,.14,.78,'#7c432d');
       for(const k of [-1,1])box(x+.31*k,4.8,-4.67,.08,.75,.08,'#9b5e33');
       box(x,7,-7.5,3.6,.4,.7,'#915737');
     }else if(i%2===0){
       box(x,3.3,-6,.069,3,.069,'#c58645');
       cone(x,4.73,-6,1.55,1.1,1.55,'#b16438');
       lit(x,4.19,-6,1.48,.088,1.48,'#ffd391');
       box(x,1.77,-6,2.6,.18,1,'#773e25');
       for(const k of [-1,1])box(x+k, .85,-6,.15,1.7,.75,'#54261f');
     }
   }
 }
 else if(id==='market'){
   floor('#bcbec6');
   for(let i=-8;i<=8;i++)for(let j=-5;j<=6;j++)
     box(i*1.5,.004,j*1.5,1.48,.012,1.48,(i+j)%2?'#e6eee9':'#f8f4e9');
   box(0,4,-10,48,10,.5,'#ffebd2');
   box(0,8,0,48,.4,32,'#d3d7df');
   for(let i=-3;i<=3;i++)lit(i*3,7.74,0,.48,.1,29,'#fff9ef');
   const labels=['#ec4261','#ffb13f','#5077cb','#54b880','#ac579e','#37b5c8'];
   for(let bay=-3;bay<=3;bay++){
     const x=bay*4.1;
     box(x,2.54,-7.9,4.04,5,.64,'#264252');
     box(x,5.29,-7.6,4.04,.85,.95,bay%2?'#1a998f':'#eb6353');
     for(let n=-1;n<=1;n++)lit(x+n*.51,5.29,-7.11,.29,.29,.05,'#fff2cd',.785);
     for(let j=0;j<5;j++){
       const y=j*.88+.38;
       box(x,y,-7.4,4.06,.15,1.15,'#fff0dc');
       lit(x,y,-6.81,3.99,.052,.03,'#ffc95e');
       for(let k=0;k<8;k++){
         const px=x-1.7+.484*k,h=.54+.19*rand();
         box(px,y+.08+h/2,-7.22,.433,h,.48,labels[(Math.floor(k/3)+bay+6+j*2)%6]);
         box(px,y+.39,-6.967,.29,.151,.022,'#fff5db');
       }
     }
   }
   for(const k of [-1,1]){
     box(k*8,1.05,-2,3,2.1,5,'#267c71');
     box(k*8,2.17,-2,3.2,.23,5.2,'#edc581');
     for(let j=0;j<50;j++)rock(k*(6.74+rand()*2.49),2.38+rand()*.24,rand()*4.6-4.3,.55,.55,.55,['#f04e38','#ffd245','#98ca46'][j%3]);
   }
 }else if(id==='village'){
   floor('#b8a391');
   const cream='#ffebbc',wood='#633e39',blue='#354785';
   for(let j=-18;j<15;j++)for(let i=-6;i<=6;i++)
     box(i*1.53+(j%2)*.75,.003,j*.86,1.5,.014,.83,['#c8b6a4','#ddc9ac','#cebba9'][Math.floor(rand()*3)]);
   box(0,5,-24,39,10,3,cream);
   for(let i=-10;i<=10;i++)box(i*1.86,10.53,-24,1,1.2,3,cream);
   for(const x of [-12,-5,0,5,12]){
     const h=x===0?17:Math.abs(x)===5?13:15;
     box(x,h/2,-22,4,h,4,'#fff2da');
     for(const y of [h-4,h-.4])box(x,y,-22,4.51,.44,4.51,'#d9ad73');
     cone(x,h+3,-22,6.48,7,6.48,blue);
     box(x,h+7,-22,.12,2,.12,wood);
     box(x+.88,h+7.4,-22,1.76,.89,.12,'#e24453');
     for(const k of [-1,1])box(x+k*.77,h-2.2,-19.96,.61,2,.17,'#467795');
   }
   box(0,3,-19.8,4.5,6,.6,wood);
   rock(0,5.95,-19.8,4.55,4,1,wood);
   // Recessed gate, brass studs and flags read even in a narrow portrait shot.
   for(let j=0;j<15;j++){
     const a=j*Math.PI/14;
     box(2.51*Math.cos(a),5.94+2.29*Math.sin(a),-19.15,.5,.55,.58,j%2?'#dfb58b':cream,a);
   }
   for(let i=-4;i<=4;i++){
     const h=5.94+1.98*Math.sqrt(1-(i/4.5)**2);
     box(i*.489,h/2,-19.22,.456,h,.26,i%2?'#924d37':'#a85c3e');
   }
   for(const k of [-1,1]){
     box(k*2.51,2.97,-19.15,.51,5.94,.58,cream);
     box(k*5.02,6.37,-19.73,1.87,4.85,.16,'#cb354d');
     box(k*5.02,6.62,-19.61,.95,.95,.11,'#ffcd57',.785);
     for(const y of [1.2,4.64]){
       box(k*1.21,y,-19,1.95,.24,.23,'#3f3441');
       for(let i=1;i<=3;i++)lit(k*i*.61,y,-18.86,.101,.101,.06,'#ffda79');
     }
   }
   for(const k of [-1,1])for(let i=0;i<3;i++){
     const x=k*(8+i*1.4),z=-6-i*5,h=8+i%2*2;
     box(x,h/2,z,6,h,4,cream);
     for(const y of [.42,4,h-.15])box(x,y,z,6.16,.26,4.16,wood);
     for(const s of [-1,1]){
       box(x+s*2.83,h/2,z+2,.27,h,.28,wood);
       box(x+s*1.49,h+1.18,z,4.39,.33,5,i%2?blue:'#ac4434',-s*.72);
       box(x+s*1.43,5.88,z+2,1.61,2.35,.22,wood);
       for(const t of [-1,1])lit(x+s*1.43+t*.35,5.88,z+2.12,.57,2,.08,'#ffe397');
     }
     box(x,1.66,z+2,3.7,3.33,.29,'#365268');
     for(let j=-1;j<=1;j++){
       box(x-k*3.08,h/2,z+j*1.88,.23,h,.18,wood);
       if(j!==0){
         box(x-k*3.09,5.91,z+j*.88,.22,2.18,1.31,wood);
         lit(x-k*3.22,5.91,z+j*.88,.061,1.83,.98,'#ffd486');
         box(x-k*3.29,5.91,z+j*.88,.09,.13,1.18,wood);
         box(x-k*3.29,5.91,z+j*.88,.09,1.93,.09,wood);
       }
     }
     for(let j=-4;j<=4;j++)box(x-k*3.49,3.6,z+j*.46,1.32,.22,.46,j%2?cream:'#de5a37');
     for(let j=-5;j<=5;j++)box(x+j*.51,3.58,z+2.59,.51,.24,1.82,j%2?cream:'#de5a37');
     for(let j=-2;j<=2;j++)rock(x+j,1,z+2.77,1.42,1.83,1.4,'#579252');
   }
   for(let i=-10;i<=10;i++){
     const y=7+.022*i*i;
     box(i*.88,y,-9,.93,.065,.08,wood,i*.05);
     if(i%2)cone(i*.88,y-.43,-9,.85,.92,.115,i%3?'#ef5160':'#ffc34b',Math.PI);
   }
 }else if(id==='aquarium'){
   floor('#163052');
   for(let j=-12;j<=12;j++){
     box(2*j,.002,0,1.96,.012,20,'#27435d');
     lit(2*j,.015,-3.25,1.93,.02,.045,'#87f0f1');
   }
   for(let i=0;i<9;i++)lit(0,i*2,-19,68,2.03,.2,
     ['#0d3556','#0d4268','#10587c','#126488','#147597','#208da9','#34acc1','#45c0c9','#86eaed'][i]);
   for(let i=-4;i<=4;i++){
     box(i*7,6,-8,.4,15,.6,'#193452');
     lit(i*7+.17,6,-7.67,.05,15,.08,'#58cbd1');
   }
   box(0,.42,-8,65,.84,.84,'#101f36');
   lit(0,.89,-7.58,65,.08,.12,'#76fff8');
   for(let i=0;i<72;i++){
     const x=rand()*46-23,y=rand()*2.5;
     rock(x,.2,-12-rand()*5,1+rand()*3,y,2,'#23607e');
     for(let k=-1;k<=1;k++)box(x+.24*k,y*.61,-10-rand()*2,.16,y+.64,.16,['#fc9376','#55cba9','#aa8cee'][i%3],-k*.31);
   }
   for(let i=0;i<29;i++){
     const x=rand()*44-22,y=2.5+rand()*8,z=-9-rand()*6,s=.54+rand()*.72;
     const color=['#ffc761','#ff8466','#8bf7ee'][i%3];
     item('fish',x,y,z,s,.47*s,.34*s,color);
     item('fish',x-.64*s,y,z,.34*s,.38*s,.18*s,color,.78);
     item('fish',x+.31*s,y+.065*s,z+.178*s,.083*s,.082*s,.04,'#173044');
     item('fish',x-.08*s,y,z+.17*s,.1*s,.47*s,.031,'#fff6dc');
   }
   for(let i=0;i<84;i++)item('bubbles',(i%5-2)*3+rand()*.55,rand()*12,-8.64,.08,.08,.08,'#9af6ff');
 }else if(id==='carnival'){
   floor('#372946');
   for(let i=-20;i<=20;i++)box(0,.002,i*.78,24,.012,.75,i%2?'#774e58':'#6e4858');
   for(let i=0;i<220;i++)lit(rand()*90-45,rand()*36,-42,.075,.075,.08,'#fff6bc');
   for(const side of [-1,1]){
     box(-1.7+side*1.65,4,-29,.42,9,.42,'#dc4860',side*.4);
     for(let j=0;j<3;j++){
       const x=side*(7+j*6),z=-9-j*3;
       box(x,1.3,z,5,2.6,3,'#90395c');
       lit(x,1.85,z+1.55,4.4,1.1,.11,'#ffbb71');
       for(let k=-4;k<=4;k++){
         box(x+k*.6,3,z+.8,.6,.34,3.6,k%2?'#e45360':'#ffe2bd');
         lit(x+k*.6,2.66,z+2.57,.14,.15,.14,'#ffe195');
       }
     }
   }
   for(let i=0;i<48;i++){
     const a=i*Math.PI/24,c=Math.cos(a),s=Math.sin(a);
     item('wheel',-1.7+6*c,7+6*s,-28,.16,.81,.18,i%2?'#fff1ac':'#ff7899',a);
     if(i%4===0){
       item('wheel',-1.7+3*c,7+3*s,-28,.09,6,.11,'#78dfff',a-Math.PI/2);
       item('seats',-1.7+6*c,6.55+6*s,-27.72,1.22,.78,.52,['#ff567d','#72ebee','#ffd767'][i/4%3]);
       item('seats',-1.7+6*c,6.91+6*s,-27.72,1.33,.13,.54,'#fff0ce');
     }
   }
   lit(-1.7,7,-27.55,.92,.92,.44,'#ffcc5c',.785);
   for(let j=-15;j<=15;j++)lit(j*.75,6.26+.014*j*j,-6,.17,.23,.18,j%2?'#fb97dc':'#ffef87');
 }else if(id==='harbor'){
   box(0,-.99,0,220,1.5,220,'#1585a4');
   for(let i=0;i<48;i++)box(0,-.17,16-i*.54,23,.34,.52,i%3?'#bc835e':'#d09872');
   for(const x of [-11,11])for(let i=0;i<6;i++){
     box(x,.35,12-i*4,.48,2.8,.48,'#704838');
     box(x,1.49,12-i*4,.53,.23,.53,'#f3dfbe');
   }
   for(let i=0;i<95;i++)item('foam',rand()*60-30,-.2,-11-rand()*30,1+rand()*3,.045,.14,'#a9eced');
   for(let i=-4;i<=4;i++)mountain(i*13,-58,7+rand()*9,'#41798b');
   for(let i=0;i<12;i++)rock(3+rand()*9,-.4,-22+rand()*4,5,3+rand(),4,'#455367');
   for(let i=0;i<7;i++)box(7,1.8+1.54*i,-20,3.7-.19*i,1.55,3.7-.19*i,i%2?'#db4f44':'#fff4dc');
   box(7,12,-20,4,.38,4,'#223457');
   lit(7,13,-20,2.1,2.1,2.1,'#ffea95');
   for(const x of [-1,1])for(const z of [-1,1])box(7+x,13,-20+z,.18,2,.18,'#203957');
   cone(7,14.8,-20,5,1.8,5,'#d64d38');
   for(const [x,z] of [[-6,-15],[-14,-23],[14,-14]]){
     box(x,.38,z,5,.92,1.8,'#143755');
     box(x,.9,z,5.1,.16,1.89,'#f17648');
     box(x,3.65,z,.095,6,.095,'#533827');
     for(let j=0;j<15;j++){
       const w=2.45-j*.15;
       box(x-w/2-.09,1.38+j*.35,z,w,.36,.1,'#fff1ce');
       box(x+w*.31+.1,1.38+j*.29,z,w*.62,.3,.1,'#ff9852');
     }
   }
 }else if(id==='observatory'){
   floor('#263657');
   for(let i=0;i<15;i++)mountain(i*7-49,-46,11+rand()*19,'#46578b');
   for(let i=-10;i<=10;i++){
     box(i*2,.002,-1,1.97,.012,25,'#394870');
     lit(i*2,.012,-4,1.87,.022,.077,'#65fff1');
     box(i*2,1,-9,.1,2,.12,'#7993ab');
   }
   box(0,2,-9,42,.12,.16,'#647892');
   for(const x of [-12,6]){
     box(x,3,-18,11,6,10,'#7587aa');
     item('dome',x,6,-18,10,10,10,'#dcecff');
     box(x,6,-18,11,.32,11,'#182542');
     for(let j=-3;j<=3;j++)lit(x+j*1.4,4,-12.93,.96,1.39,.1,'#ffcb77');
     box(x-2,9.1,-15,1.8,7.7,1.85,'#202e55',.86);
     box(x-5,11.7,-15,2.18,.68,2.18,'#84dede',.86);
   }
   for(let i=0;i<300;i++)lit(rand()*108-54,rand()*51,-51,.12,.12,.12,'#cee9ff');
   item('planet',-5,11,-37,8,8,8,'#ffe7b0');
   for(let i=0;i<72;i++){
     const a=i*Math.PI/36;
     lit(-5+Math.cos(a)*6.9,11+Math.cos(a)*1.45+Math.sin(a)*.65,-37+Math.sin(a)*5.5,.61,.14,.31,'#ffa783');
   }
 }else if(id==='beach'){
   box(0,-.36,5,100,.72,32,'#ffe2a2');
   box(0,-.8,0,230,1.5,230,'#1ab5cd');
   for(let i=0;i<55;i++)box(rand()*58-29,-.035,-11-rand()*22,rand()*5+.4,.035,.17,'#c0f8ef');
   for(const x of [-14,6,16])rock(x,0,-38,13,4,10,'#489d80');
   for(const x of [-10,-4,6,13]){
     const z=-7-rand()*3;
     box(x,3,z,.46,6,.46,'#a97447',-.12);
     for(let j=0;j<8;j++){
       const a=j*Math.PI/4;
       rock(x+.36+Math.cos(a)*1.25,5.8,z-Math.sin(a)*1.25,3.6,.55,1.2,j%2?'#33955a':'#76bb43',-.24,a);
     }
   }
   for(const x of [-7,1,10]){
     box(x,1.5,-8,.1,3,.1,'#fff4df');cone(x,3,-8,4,1.1,4,x===1?'#ff6553':'#faad30');
     box(x,.04,-7,2.8,.05,1.45,'#fff4df');
   }
 }else if(id==='forest'||id==='snow'){
   const snow=id==='snow';
   floor(snow?'#e8f5ff':'#78aa5a');
   for(let i=0;i<11;i++){
     const h=10+rand()*19,x=i*8-40;
     mountain(x,-43,h,snow?'#829bb5':'#477e74');
     if(snow)cone(x,h*.84,-43,h*.54,h*.34,h*.44,'#f7fcff');
   }
   for(let i=0;i<68;i++){
     const x=rand()*48-24,z=-8-rand()*23,h=4+rand()*8;
     box(x,h*.2,z,.44,h*.4,.44,'#795236');
     for(let j=0;j<3;j++){
       const d=h*(.54-.09*j);
       cone(x,h*(.48+j*.2),z,d,h*.44,d,['#155444','#297d58','#49a259'][j]);
       if(snow)cone(x,h*(.54+j*.2),z,d*.79,h*.35,d*.79,'#f0fbff');
     }
   }
   for(let i=0;i<62;i++)rock(rand()*32-16,.15,-6-rand()*5,.35+rand(),rand(),.7,snow?'#cadff6':i%4?'#386e40':'#ffc746');
   if(!snow)box(0,.005,0,4,.01,29,'#c2a36c',0,.22);
 }else if(id==='desert'){
   floor('#efb36b');
   for(let i=0;i<19;i++){
     const x=i*4-36,h=5+rand()*13,z=-19-rand()*17;
     for(let j=0;j<4;j++)box(x,h*(j+.5)/4,z,10-j*1.5,h/4,7,['#ac553e','#c86240','#ef9253','#ae5033'][j]);
   }
   for(const x of [-12,-6,-1,5,11]){
     box(x,1.6,-8,.55,3.2,.55,'#38836a');
     for(const k of [-1,1]){
       box(x+k*.42,1.6+k*.3,-8,1,.32,.32,'#38836a');
       box(x+k*.85,2+k*.3,-8,.33,1,.33,'#38836a');
     }
   }
 }else if(id==='rooftop'){
   floor('#65697e',38);
   for(let i=0;i<28;i++){
     const x=i*4-54,h=3+rand()*21,z=-26-rand()*28;
     box(x,(h-12)/2,z,5,h+12,5,['#303956','#42547c','#556688'][i%3]);
     for(let j=0;j<h+3;j+=1.6)for(let k=-1;k<=1;k++)if(rand()>.35)lit(x+k*1.35,j-3,z+2.55,.86,.71,.1,rand()>.5?'#ffe093':'#98d6fe');
     if(i%3===0)box(x,h+1,z,.16,3,.16,'#505066');
   }
   for(let i=-18;i<=18;i+=3)box(i,.66,-9,.1,1.32,.1,'#213045');
   for(const y of [.4,1.28])box(0,y,-9,37,.11,.11,'#213045');
   for(let i=-18;i<=18;i+=3)box(i,.01,0,.05,.02,38,'#939db8');
 }else if(id==='arcade'){
   floor('#242045');
   box(0,8,-12,70,16,.4,'#1d1937');
   for(let i=-24;i<=24;i+=3){
     const c=i%2?'#fa63c6':'#66eeff';
     lit(i,.01,2,.032,.02,28,'#694baf');lit(0,.01,i,48,.02,.032,'#694baf');
     box(i,2.25,-9,2.34,4.5,1.65,'#383358');
     lit(i,4.1,-8.14,2.1,.47,.1,c);
     box(i,2.93,-8.14,1.92,1.55,.12,'#10122c');
     for(let j=0;j<6;j++){const h=rand()+.2;lit(i-.72+j*.28,2.26+h/2,-8.06,.18,h,.04,c);}
     box(i,1.88,-7.98,2.34,.18,1,'#56457a');
     lit(i,1.81,-7.46,2.34,.1,.05,c);
   }
   for(let i=0;i<4;i++)lit(0,5.6+i*.6,-11.72,56,.1,.1,i%2?'#bc51ff':'#4befff');
 }else if(id==='castle'){
   floor('#ada396');
   box(0,3,-14,62,6,2,'#9695a8');
   for(let i=-30;i<=30;i+=2)box(i,6.5,-14,1.16,1,2,'#bdb6af');
   for(const x of [-17,-7,3,13]){
     box(x,5,-12,4,10,4,'#c8b9a5');cone(x,12,-12,6,5,6,'#404d7a');
     box(x,6,-9.94,1.6,4,.1,'#bc3554');box(x,6,-9.85,.28,2,.1,'#ffcc66');
     box(x,6,-9.85,1,.28,.1,'#ffcc66');
   }
   box(-2,2.5,-12.85,5,5,.4,'#714337');
   rock(-2,4.4,-12.78,5,2.9,.58,'#714337');
   for(let j=0;j<=12;j++){
     const a=j*Math.PI/12;
     box(-2+2.62*Math.cos(a),4.45+1.5*Math.sin(a),-12.36,.62,.74,.52,'#e4c495',a);
   }
   for(const x of [-4.64,.64])box(x,2.2,-12.36,.57,4.4,.52,'#e4c495');
   for(let j=0;j<5;j++)box(-2,j+.55,-12.6,5,.13,.1,'#392f32');
   box(-2,.01,0,4,.02,24,'#aa334a');
 }else if(id==='metro'){
   floor('#44475f');
   box(0,7,0,80,.4,40,'#1e2032');
   box(0,3,-14,80,10,1,'#292139');
   for(let x=-33;x<=33;x+=3){
     box(x,.012,-5.7,2.86,.02,.34,'#ffb34b');
     box(x,.01,-1,2.96,.015,8,'#777f98');
     box(x,2.55,-10,3,4.6,4,'#37498a');
     box(x,1.1,-7.97,3,.33,.08,'#ff6955');
     lit(x,3.1,-7.94,2.5,1.84,.08,'#78d4fa');
     box(x,3.1,-7.88,.07,1.84,.1,'#292139');
     if(x%9===0){
       box(x,2.6,-7.84,2.1,4.22,.12,'#b9c5d8');
       for(const sign of [-1,1])box(x+sign*.48,3,-7.74,.74,1.7,.12,'#213557');
       box(x,2.6,-7.73,.06,4.22,.12,'#162642');
     }
     lit(x,6.64,-3,2.74,.12,.28,'#fff2c9');
   }
   for(const x of [-22,-13,-5,5,13,22]){
     box(x,3.4,-4.6,.86,6.8,.86,'#273451');
     lit(x,4.4,-4.6,.92,.12,.92,'#26ffe4');
     box(x,5.7,-4.6,3,.9,1,'#1d203b');
     lit(x,5.7,-4.08,2.4,.2,.1,'#ffb549');
   }
 }else if(id==='garden'){
   floor('#648954');
   for(let i=0;i<10;i++)mountain(i*8-36,-38,10+rand()*13,'#508783');
   for(let i=-12;i<12;i++)box(0,.012,i*1.8,5,.024,1.74,i%2?'#d9b99c':'#e8cfb0');
   for(const sign of [-1,1]){
     for(let i=0;i<7;i++){
       const x=sign*(5+rand()*4),z=-5-i*4;
       box(x,2.55,z,.58,5.1,.58,'#744138',sign*.16);
       for(let k=0;k<12;k++)rock(x+rand()*5-2.5,4+rand()*3,z+rand()*3-1.5,
         3+rand()*2,2+rand(),3.7,['#f683a1','#ffc3ce','#ffe0e0'][k%3]);
       const a=sign*3.35;
       box(a,.7,z,.21,1.4,.21,'#482939');
       lit(a,1.65,z,.64,.77,.64,'#ffb448');
       cone(a,2.23,z,1.4,.5,1.4,'#412943');
     }
     box(sign*2.7,3,-9,.52,6,.52,'#b43227');
   }
   box(0,5.1,-9,7.9,.42,.55,'#cf4224');
   box(0,6,-9,9,.66,.8,'#a6281e');
   box(0,6.5,-9,9.6,.43,1.2,'#322a40');
 }else if(id==='space'){
   floor('#636780');
   item('sky',0,0,0,180,180,180,'#0a102b');
   for(let j=0;j<520;j++)lit(rand()*125-62,rand()*48,-54,.12,.12,.12,'#e1f5ff');
   item('planet',-13,7,-43,10,10,10,'#689fea');
   for(let i=0;i<42;i++)rock(rand()*65-32,0,-14-rand()*15,6,rand()*6,5,'#484961');
   for(const x of [-12,-4,4,12]){
     box(x,2,-9,5,4,4,'#c0ccdf');box(x,2.5,-6.95,4.6,1.4,.1,'#252f51');
     lit(x,3.6,-6.85,4.7,.12,.1,'#5ceaff');box(x,4.6,-9,3,1.2,3,'#67738f');
     lit(x,5.5,-9,.2,1,.2,'#ff686e');
   }
 }
 for(const [kind,rows] of batches){
   const geo=kind==='cone'?new T.ConeGeometry(.5,1,8):kind==='rock'?new T.IcosahedronGeometry(.5,1):
     ['sky','planet','dome'].includes(kind)?new T.SphereGeometry(.5,28,16):new T.BoxGeometry();
   const mat=['sky','lit','planet','fish','wheel','seats','bubbles'].includes(kind)?new T.MeshBasicMaterial({fog:false,side:kind==='sky'?T.BackSide:T.FrontSide}):new T.MeshStandardMaterial({roughness:.87});
   const mesh=new T.InstancedMesh(geo,mat,rows.length);
   rows.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
   mesh.receiveShadow=mat.isMeshStandardMaterial===true;
   mesh.castShadow=mesh.receiveShadow&&kind!=='foam';
   if(['fish','wheel','seats','bubbles'].includes(kind)){
     const bubbleSize=new T.Vector3();
     const before=group.userData.frame,m=new T.Matrix4(),spin=new T.Matrix4(),offset=new T.Matrix4().makeTranslation(1.7,-7,0);
     mesh.name=kind;
     mesh.frustumCulled=false;
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     group.userData.frame=(time,power=0)=>{
       before?.(time,power);
       const angle=time*.21,c=Math.cos(angle),s=Math.sin(angle);
       spin.makeRotationZ(angle).setPosition(-1.7,7,0).multiply(offset);
       rows.forEach(([base],i)=>{
         m.copy(base);
         const a=m.elements;
         if(kind==='wheel')m.premultiply(spin);
         if(kind==='seats'){
           const x=a[12]+1.7,y=a[13]+(i%2?.09:.45)-7;
           a[12]+=x*(c-1)-y*s;a[13]+=x*s+y*(c-1);
         }
         if(kind==='fish'){
           const n=Math.floor(i/4);
           a[12]=(a[12]+24+time*(1.1+n%4*.29))%48-24;
           a[13]+=.33*Math.sin(time*1.7+n);
         }
         if(kind==='bubbles'){
           a[13]=(a[13]+time*(1.6+i%4*.32))%12;
           a[12]+=.19*Math.sin(i+time*2);
           m.scale(bubbleSize.setScalar(.28+power*1.64));
         }
         mesh.setMatrixAt(i,m);
       });
       if(kind==='wheel'||kind==='seats')mat.color.setScalar(.46+power*.54);
       mesh.instanceMatrix.needsUpdate=true;
     };
   }
   if(kind==='foam'){
     const m=new T.Matrix4();
     group.userData.frame=time=>{
       rows.forEach(([base],i)=>{
         m.copy(base);m.elements[12]+=Math.sin(time*1.12+i)*.48;
         m.elements[13]+=.025*Math.cos(time*1.87+i);
         mesh.setMatrixAt(i,m);
       });
       mesh.instanceMatrix.needsUpdate=true;
     };
   }
   group.add(mesh);
 }
 return group;
}

export function setSwitcher(scene,town){
 const cache=new Map();
 let previous;
 return (id,time=0,power=0)=>{
   if(id===previous){cache.get(id)?.userData.frame?.(time,power);return;}
   previous=id;
   const custom=id==='skylineStudio'||id==='lanternHall'||Object.hasOwn(extraLocations,id);
   for(const obj of town)obj.visible=!custom;
   if(custom&&!cache.has(id)){
     const set=buildSet(id);cache.set(id,set);scene.add(set);
   }
   for(const [key,set] of cache)set.visible=key===id;
   cache.get(id)?.userData.frame?.(time,power);
 };
}
