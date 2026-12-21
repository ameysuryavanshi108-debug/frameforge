import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const styles=['Sweep','Curls','Ponytail','Crop','Spikes','Classic','Bun','Braids','Mohawk','Side part','Twin buns','Layered fringe','High fade'];
export const gear=['None','Glasses','Headband','Scarf','Crown','Visor','Bow tie','Earbuds','Headphones','Beanie','Studio headset','Aviators'];
export function styleAvatar(config,n,head,torso,hair,shirt){
 const style=config.style||styles[n],accessory=config.accessory;
 const accent=config.accent||'#ffc755';
 const hairMat=new T.MeshStandardMaterial({color:hair,roughness:.78});
 const part=(parent,x,y,z,w,h,d,color,angle=0)=>{
   const geo=new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.26);
   const m=new T.Mesh(geo,color===hair?hairMat:new T.MeshStandardMaterial({color}));
   m.position.set(x,y,z);m.rotation.z=angle;parent.add(m);
   return m;
 };
 const lock=(...args)=>part(head,...args);
 if(config.outfit==='Field coat'){
   for(const side of [-1,1]){
     part(torso,side*.32,-.22,.32,.38,.35,.078,'#354d41');
     part(torso,side*.32,-.105,.371,.39,.123,.044,accent);
     part(torso,side*.47,.51,.19,.16,.09,.35,'#354d41');
   }
   part(torso,0,.61,-.16,1.19,.25,.49,'#334338');
 }
 if(config.outfit==='Techwear'){
   part(torso,0,-.04,.397,.143,1.42,.06,'#1a273e',-.68);
   part(torso,.21,-.29,.456,.58,.33,.16,'#1a273e',-.14);
   part(torso,.21,-.23,.546,.44,.034,.03,accent,-.14);
   for(const k of [-1,1])part(torso,.505*k,.2,.309,.058,.7,.039,accent);
 }
 const cap=config.outfit==='Varsity';
 lock(0,.47,-.04,.93,.28,.87,hair);
 lock(0,.13,-.375,.88,.69,.18,hair);
 for(const k of [-1,1])lock(k*.393,.31,-.025,.15,.38,.82,hair);
 if(style==='Sweep'){
   lock(-.13,cap?.45:.51,cap?.28:.35,.72,.225,.26,hair,.24);
   lock(.28,cap?.44:.49,cap?.28:.34,.36,.24,.25,hair,-.49);
   if(!cap)lock(.02,.64,.08,.82,.18,.63,hair,.14);
 }else if(style==='Curls'){
   const geo=new T.IcosahedronGeometry(cap?.115:.185,1);
   for(let i=0;i<9;i++){
     const a=i*2*Math.PI/9,m=new T.Mesh(geo,hairMat);
     m.position.set(.36*Math.sin(a),(cap?.475:.52)+.055*(i%2),.34*Math.cos(a));head.add(m);
   }
 }else if(style==='Ponytail'){
   lock(0,.34,-.55,.41,.24,.33,accent);
   lock(0,-.035,-.66,.48,.88,.37,hair,.12);
   lock(-.39,.13,.35,.16,.59,.18,hair,-.14);
 }else if(style==='Spikes'&&!cap){
   for(let j=-2;j<=2;j++)lock(j*.18,.64-j*j*.018,.16,.17,.34,.5,hair,-.42);
 }else if(style==='Crop')lock(0,.45,.348,.83,.15,.15,hair);
 if(style==='Layered fringe'&&!cap){
   for(let j=-3;j<=3;j++){
     const curl=lock(j*.132,.45+.028*Math.cos(2*j),.385,.202,.27,.235,hair,.17*j-.35);
     curl.rotation.x=.24;
   }
   lock(-.09,.63,.02,.76,.18,.65,hair,.06);
 }
 if(style==='High fade'){
   lock(.015,.57,.1,.88,.29,.69,hair,.08);
   for(let k=-2;k<=2;k++)lock(.153*k,.59+.018*k,.34,.186,.28,.26,hair,-.28);
 }
 if(accessory==='Studio headset'){
   lock(0,.76,0,1.14,.085,.16,'#28324c');
   for(const k of [-1,1]){
     lock(k*.54,.37,0,.09,.75,.13,'#28324c');
     lock(k*.55,.02,0,.17,.32,.27,accent);
   }
   lock(.52,-.07,.27,.046,.048,.55,'#22283a').rotation.x=.32;
   lock(.395,-.16,.536,.29,.048,.051,'#22283a');
   lock(.22,-.16,.536,.13,.1,.11,'#10192c');
 }
 if(accessory==='Aviators'){
   for(const k of [-1,1]){
     lock(k*.21,.09,.48,.35,.215,.053,'#182840',.04*k);
     lock(k*.21,.177,.51,.3,.022,.015,accent);
     lock(k*.41,.13,.24,.042,.034,.48,'#182840');
   }
   lock(0,.129,.486,.112,.032,.04,accent);
 }
 if(style==='Twin buns')for(const k of [-1,1])lock(k*.435,.62,-.21,.41,.41,.38,hair,k*.42);
 if(style==='Side part'){
   for(let i=0;i<4;i++)lock(-.32+i*.126,.43+.03*i,.37,.21,.25,.22,hair,-.48);
   lock(.304,.46,.36,.27,.2,.22,hair,.44);
 }
 if(accessory==='Headphones'){
   lock(0,.765,-.06,1.12,.115,.21,'#222740');
   for(const k of [-1,1]){
     lock(k*.54,.389,-.06,.09,.74,.19,'#222740');
     lock(k*.54,.018,0,.225,.39,.39,accent);
     lock(k*.65,.018,0,.085,.28,.29,'#202638');
   }
 }
 if(accessory==='Beanie'){
   lock(0,.62,-.028,1.02,.44,1.02,accent);
   lock(0,.432,0,1.086,.17,1.08,'#243754');
   lock(0,.92,0,.23,.23,.23,accent);
 }
 if(style==='Bun')lock(0,.64,-.49,.51,.49,.47,hair);
 if(style==='Braids')for(const k of [-1,1])for(let j=0;j<5;j++)lock(k*(.46+j*.018),.21-j*.18,.04,.2,.25,.23,hair,k*(j%2?.25:-.25));
 if(style==='Mohawk'&&!cap)for(let j=-2;j<3;j++)lock(0,.68,.16*j,.2,.44-.04*Math.abs(j),.19,accent);
 if(accessory==='Visor')lock(0,.342,.462,.98,.058,.35,accent);
 if(accessory==='Bow tie')for(const k of [-1,1])part(torso,k*.11,.395,.42,.22,.16,.094,accent,k*.28);
 if(accessory==='Earbuds')for(const k of [-1,1])lock(.51*k,-.065,.075,.08,.2,.1,accent);
 if(accessory==='Glasses'){
   const frames=new T.MeshStandardMaterial({color:'#212439'});
   const ring=new T.TorusGeometry(.145,.017,5,20);
   for(const k of [-1,1]){
     const lens=new T.Mesh(ring,frames);
     lens.position.set(k*.19,.075,.484);head.add(lens);
     lock(k*.394,.08,.25,.034,.035,.47,'#212439');
   }
   lock(0,.09,.482,.109,.033,.03,'#212439');
 }
 if(accessory==='Headband')lock(0,.38,-.01,1.01,.11,1.03,accent);
 if(accessory==='Scarf'){
   part(torso,0,.61,0,1.16,.19,.72,accent);
   part(torso,.34,.29,.36,.22,.67,.11,accent,-.13);
 }
 if(accessory==='Crown'){
   lock(0,.72,0,.98,.17,.92,'#f2b022');
   for(let j=-2;j<=2;j++)lock(j*.21,.83,.37,.13,j%2?.19:.29,.15,'#ffd357');
   lock(0,.76,.474,.12,.12,.05,accent,.78);
 }
 for(const k of [-1,1])part(torso,k*.145,.5,.338,.31,.12,.074,'#f6f3e8',k*.48);
 part(torso,.32,.17,.323,.2,.21,.064,accent,.785);
 part(torso,.32,.17,.365,.085,.085,.025,shirt,.785);
}
