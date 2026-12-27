import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {vehicles,ballTypes} from './catalog.js';

// The origin is the ground contact. Hand attachments use the local grip height.
export function model(type,color,root){
 const body=new T.Group();root.add(body);
 const ink='#172139',glass='#25546e',white='#fff9e9',steel='#9daec2',gold='#ffbe4d';
 const mats=new Map();
 function mesh(g,c,x,y,z,parent=body){
   if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.56}));
   const m=new T.Mesh(g,mats.get(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 }
 const box=(x,y,z,w,h,d,c,parent,r=0)=>mesh(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,parent);
 const tube=(x,y,z,r,h,c,top=r)=>mesh(new T.CylinderGeometry(top,r,h,16),c,x,y,z);
 const orb=(x,y,z,r,c)=>mesh(new T.SphereGeometry(r,16,10),c,x,y,z);
 const sides=[-1,1];
 let grip=.28,animate=()=>{};
 if(type==='Phone'){
   grip=.37;
   box(0,.46,0,.49,.91,.096,ink,body,.045);
   box(0,.46,.052,.444,.837,.024,color,body,.012);
   box(0,.838,.07,.15,.042,.01,ink);
   box(0,.678,.07,.36,.13,.015,'#b6efff');
   for(let j=0;j<6;j++)box((j%3-1)*.128,.47-Math.floor(j/3)*.145,.07,.092,.092,.013,[white,'#60e4bd',gold][j%3]);
   box(0,.103,.072,.22,.019,.01,white);
   box(0,.46,-.052,.454,.84,.023,color);
   for(const y of [.72,.81])orb(-.14,y,-.075,.044,ink);
   animate=u=>body.rotation.z=.105*Math.sin(u*12*Math.PI);
 }else if(type==='Laptop'){
   box(0,1.54,0,3,.14,1.69,'#b37449');
   for(const x of sides)for(const z of sides)box(x*1.29,.74,z*.66,.12,1.48,.12,ink);
   box(0,1.68,0,2.14,.11,1.39,steel,body,.05);
   for(let j=0;j<4;j++)box(0,1.744,-.42+.172*j,1.82,.014,.124,ink);
   box(0,1.744,.438,.64,.013,.32,color);
   const lid=new T.Group();body.add(lid);lid.position.set(0,1.75,-.66);
   box(0,.67,0,2.13,1.35,.082,ink,lid,.04);
   box(0,.67,.047,1.99,1.19,.02,color,lid);
   box(-.74,.67,.061,.36,1.04,.012,glass,lid);
   for(let j=0;j<4;j++)box(-.37+.12*j,.45+.153*j,.067,.26+.24*j,.06,.012,j%2?white:gold,lid);
   animate=(u,t,active)=>lid.rotation.x=active?1.54-1.76*u:-.22;
 }else if(ballTypes.includes(type)){
   const r=type==='Ball'?.265:.47;grip=r;
   orb(0,r,0,r,color);
   if(type==='Football'){
     const dirs=new T.IcosahedronGeometry(1,0).attributes.position,seen=new Set();
     for(let i=0;i<dirs.count;i++){
       const v=new T.Vector3().fromBufferAttribute(dirs,i);
       if(seen.has(v.toArray().join()))continue;seen.add(v.toArray().join());
       const patch=mesh(new T.CircleGeometry(.142,5),ink,v.x*r*.997,r+v.y*r*.997,v.z*r*.997);
       patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v);
     }
   }else for(const a of [0,1.57]){
     const seam=mesh(new T.TorusGeometry(r,.014,5,28),type==='Ball'?white:ink,0,r,0);seam.rotation.y=a;seam.rotation.x=.48;
   }
   body.position.y=r;for(const part of body.children)part.position.y-=r;
   animate=u=>{body.position.x=4*u;body.rotation.z=-4*u/r;};
 }else if(type.endsWith('bat')){
   grip=.37;
   tube(0,.42,0,.084,.84,ink);tube(0,.085,0,.114,.089,gold);
   if(type==='Cricket bat'){
     box(0,1.51,0,.45,1.59,.174,color,body,.079);
     box(0,1.05,.096,.36,.46,.024,ink);
     box(0,1.06,.114,.075,.37,.02,gold).rotation.z=-.48;
   }else{tube(0,1.42,0,.078,1.48,color,.177);orb(0,2.15,0,.176,color).scale.y=.57;}
   body.position.y=grip;
   for(const part of body.children)part.position.y-=grip;
   animate=u=>body.rotation.z=-1.84*Math.sin(Math.PI*u);
 }else if(vehicles.includes(type)){
   const wheels=[];
   if(type==='Airplane'){
     const hull=orb(0,1.15,0,1,white);hull.scale.set(4.38,.78,.81);
     for(const k of sides){
       box(-.48,1,k*2.09,1.33,.15,3.83,color).rotation.y=-k*.34;
       box(-3.23,1.21,k*.92,1,.12,1.91,color).rotation.y=-k*.35;
       const engine=tube(.16,.65,k*1.7,.39,1.39,steel);engine.rotation.z=1.57;
       tube(.87,.65,k*1.7,.31,.045,ink).rotation.z=1.57;
     }
     box(-3.25,1.99,0,.96,1.8,.15,color).rotation.z=.42;
     for(let j=-5;j<=5;j++)orb(j*.46,1.34,.78*Math.sqrt(1-(j*.46/4.38)**2),.105,glass);
     orb(3.27,1.43,.24,.48,glass).scale.set(1.26,.48,.77);
   }else{
     const train=type==='Train',w=train?9:5.6,h=train?2.89:1.18;
     box(0,.53+h/2,0,w,h,2.36,color,body,.24);
     box(0,.72,0,w+.06,.26,2.4,ink);
     if(train){
       box(0,3.41,0,w,.2,2.39,white,body,.09);
       box(0,1.39,0,w+.04,.19,2.4,white);
       for(let j=-3;j<=3;j++)box(j*1.15,2.44,0,.97,1,2.382,glass);
       box(4.47,2.39,0,.1,1.13,1.96,glass);
       for(const x of [-2.3,2.3])box(x,1.39,1.21,1.08,1.27,.054,steel);
       for(const z of sides)box(0,.065,z*.82,34,.11,.14,steel,root);
     }else{
       box(-.24,1.96,0,3.37,1.18,2.12,glass,body,.37);
       box(-.24,2.51,0,2.98,.17,2,color,body,.08);
       box(-.45,2.02,0,.15,.91,2.14,ink);
       box(.55,1.49,1.2,.4,.081,.03,white);
     }
     for(const k of sides){
       box(w/2,1.16,k*.77,.11,.28,.48,'#fff5b2');
       box(-w/2,1.18,k*.77,.09,.34,.39,'#b7232e');
       for(const z of sides){
         const x=k*w*.318;
         tube(x,.56,z*1.09,.55,.37,ink).rotation.x=1.57;
         tube(x,.56,z*1.29,.32,.06,steel).rotation.x=1.57;
         wheels.push(box(x,.56,z*1.33,.45,.09,.03,ink));
       }
     }
   }
   animate=u=>{body.position.x=(u-.5)*13;body.position.y=type==='Airplane'?2.5*u:0;body.rotation.z=type==='Airplane'?.17:0;for(const w of wheels)w.rotation.z=-13*u/.55;};
 }else if(type==='Burger'){
   tube(0,.105,0,.41,.2,color);tube(0,.248,0,.44,.135,'#6e3726');
   box(0,.335,0,.71,.056,.71,'#ffbe2e').rotation.y=.38;
   tube(0,.405,0,.471,.079,'#5caf42');tube(0,.48,0,.42,.09,'#da3c35');
   orb(0,.541,0,.441,color).scale.y=.48;
 }else if(type==='Sandwich'){
   for(const [i,c] of [color,'#50983f','#ef5440','#ffdd6c',color].entries())box(0,.082+.111*i,0,.86,.125,.65,c,body,.05);
 }else if(type==='Pizza'){
   grip=.125;tube(0,.091,0,.52,.178,color);tube(0,.19,0,.45,.04,'#ffdf70');
   for(let i=0;i<6;i++)tube(Math.cos(i)*.31,.22,Math.sin(i)*.31,.082,.021,'#b53438');
 }else if(type==='Apple'){
   orb(0,.302,0,.306,color);tube(0,.618,0,.028,.192,'#684836');
   orb(.097,.659,0,.101,'#559744').scale.set(1.4,.36,.66);
 }else if(type==='Water bottle'){
   grip=.42;tube(0,.389,0,.237,.77,'#a9ecff');tube(0,.817,0,.237,.106,'#a9ecff',.12);
   tube(0,.936,0,.133,.14,color);tube(0,.438,0,.245,.32,color);tube(0,.447,0,.247,.08,white);
 }else if(type==='Drink'){
   grip=.33;tube(0,.371,0,.217,.73,color,.304);tube(0,.737,0,.334,.085,white);
   tube(0,.417,0,.271,.12,white,.288);tube(.05,.945,0,.034,.408,'#e44048').rotation.z=-.21;
 }else{
   tube(0,.297,0,.309,.586,color);tube(0,.59,0,.272,.018,'#633c26');
   mesh(new T.TorusGeometry(.186,.054,6,18),color,.32,.31,0);
 }
 root.userData.grip=grip;
 return (u,time,active)=>{animate(u,time,active);if(!active&&vehicles.includes(type)){body.position.set(0,0,0);body.rotation.z=0;}};
}

// Resolve the prop after the actor pose so seeking and export agree.
export function holdItem(mesh,p,c,t,reach){
 const arm=c.rightArm;
 const wave=Math.sin(Math.PI*T.MathUtils.smoothstep(t,.16,.86))**2;
 const bite=p.use==='eat',sip=p.use==='sip',call=p.use==='call';
 const raised=call?T.MathUtils.smoothstep(t,0,.25):(bite||sip)?wave:0;
 const target=new T.Vector3(.68,2.04,.96);
 c.group.localToWorld(target);
 if(raised){
   const end=new T.Vector3(call?.63:.14,call?.03:-.26,call?.17:.79);
   c.headGroup.localToWorld(end);target.lerp(end,raised);
 }
 reach(arm,target,1);
 arm.wrist.getWorldPosition(mesh.position);
 mesh.rotation.set(sip?-1.13*raised:0,c.group.rotation.y+p.angle*Math.PI/180+(call?raised*1.2:0),p.type.endsWith('bat')?-.25:0,'YXZ');
 if(bite)mesh.scale.multiplyScalar(1-.59*T.MathUtils.smoothstep(t,.51,.72));
 mesh.translateY(-mesh.userData.grip*mesh.scale.y+.09);
 mesh.translateZ(.11);
}
