import {pixelHair} from './videoStyles.js';
import {sculptHair} from './sculpt.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const styles=['Sweep','Curls','Ponytail','Crop','Spikes','Classic','Bun','Braids','Mohawk','Side part','Twin buns','Layered fringe','High fade','Curtains'];
export const gear=['None','Glasses','Headband','Scarf','Crown','Visor','Bow tie','Earbuds','Headphones','Beanie','Studio headset','Aviators'];
export function styleAvatar(config,n,head,torso,hair,shirt,mode='classic'){
 const voxel=mode==='voxel';
 const style=config.style||styles[n],accessory=config.accessory;
 const accent=config.accent||'#ffc755';
 const hairMat=new T.MeshStandardMaterial({color:hair,roughness:.78});
 const part=(parent,x,y,z,w,h,d,color,angle=0)=>{
   const geo=voxel?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.41);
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
 if(voxel)pixelHair(head,style,hair);
 else{
   lock(0,.417,-.039,.918,.31,.846,hair);
   lock(0,.12,-.342,.86,.69,.206,hair);
   for(const k of [-1,1])lock(k*.384,.29,-.026,.144,.35,.76,hair);
   sculptHair(head,style,hair,cap||accessory==='Beanie');
   if(style==='Curls'){
     const geo=new T.SphereGeometry(cap?.11:.163,10,7);
     for(let i=0;i<12;i++){
       const a=i*Math.PI/6,m=new T.Mesh(geo,hairMat);
       m.position.set(.376*Math.sin(a),(cap?.478:.552)+.046*(i%2),.36*Math.cos(a));head.add(m);
     }
   }
 }
 if(style==='Ponytail'&&!voxel){
   lock(0,.34,-.55,.41,.24,.33,accent);
   lock(0,-.035,-.66,.48,.88,.37,hair,.12);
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
 if(config.outfit==='Classic'&&voxel){
   part(torso,0,0,.301,.72,1.21,.04,'#fff6db');
   for(let i=0;i<9;i+=2)part(torso,(i%3-1)*.15,.24-Math.floor(i/3)*.15,.34,.15,.15,.04,i===4?accent:shirt);
   return;
 }
 if(config.outfit==='Classic'&&mode==='film'){
   const shade=new T.Color(shirt).multiplyScalar(.5);
   for(const k of [-1,1])part(torso,k*.144,.494,.31,.24,.28,.074,shade,-k*.53);
   part(torso,0,.192,.3,.107,.5,.039,shade);
   for(let j=0;j<3;j++)part(torso,0,.34-j*.16,.327,.04,.04,.021,'#eddccc');
   part(torso,-.29,.165,.31,.25,.086,.018,accent);
   return;
 }
 if(config.outfit==='Academy'||config.outfit==='Classic'){
   const cream='#fff5da',ink='#25335a';
   part(torso,0,.407,.305,.46,.44,.054,cream);
   for(const k of [-1,1]){
     part(torso,.234*k,.321,.35,.136,.62,.075,ink,-k*.48);
     part(torso,.196*k,.321,.391,.026,.597,.016,accent,-k*.48);
     part(torso,k*.315,-.32,.31,.295,.06,.06,ink,k*.09);
   }
   part(torso,0,.36,.363,.102,.32,.06,'#ae3545');
   for(let i=0;i<3;i++)part(torso,0,-.07-i*.193,.324,.062,.062,.048,accent,.78);
 }
 if(config.outfit==='Festival'){
   for(const k of [-1,1]){
     part(torso,k*.16,.257,.345+k*.035,.17,.87,.064,'#163454',-k*.63);
     part(torso,k*.16,.257,.39+k*.035,.044,.87,.02,accent,-k*.63);
   }
   part(torso,0,-.285,0,1.145,.25,.665,'#242238');
   part(torso,0,-.285,0,1.16,.055,.678,accent);
   return;
 }
 for(const k of [-1,1])part(torso,k*.145,.5,.338,.31,.12,.074,'#f6f3e8',k*.48);
 part(torso,.32,.17,.323,.2,.21,.064,accent,.785);
 part(torso,.32,.17,.365,.085,.085,.025,shirt,.785);
}
