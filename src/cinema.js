import * as T from 'three';

const palettes={
 day:['#367ace','#91cefa','#fff4de','#fffdf2','#e3f3ff','#fff3da',1.95,2.45],
 sunset:['#443c81','#da8295','#ffcf90','#ffebca','#ffd6c8','#ffae68',1.65,2.05],
 night:['#07112d','#203762','#576789','#e5edff','#b6ceff','#aecbff',1.05,1.15]
};

// Seed all surface and sky detail so seeking and exporting give the same image.
function randomStream(){
 let state=46271;
 return ()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
}
function surface(w,h,paint){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 paint(canvas.getContext('2d'),randomStream());
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=T.RepeatWrapping;
 return texture;
}
function skyTexture(key,width){
 const h=width/2;
 return surface(width,h,(ctx,random)=>{
   ctx.scale(width/2048,h/1024);
   const [top,middle,horizon,disc]=palettes[key];
   const fill=ctx.createLinearGradient(0,0,0,540);
   fill.addColorStop(0,top);fill.addColorStop(.79,middle);fill.addColorStop(.95,horizon);
   ctx.fillStyle=fill;ctx.fillRect(0,0,2048,1024);
   const night=key==='night';
   if(night)for(let i=0;i<1300;i++){
     ctx.fillStyle='rgba(255,255,251,'+(.25+random()*.7)+')';
     ctx.fillRect(random()*2048,random()*490,1.6,1.6);
   }
   const x=1615,y=key==='day'?373:449;
   const glow=ctx.createRadialGradient(x,y,12,x,y,108);
   glow.addColorStop(0,disc+'bc');glow.addColorStop(1,disc+'00');
   ctx.fillStyle=glow;ctx.fillRect(x-110,y-110,220,220);
   ctx.fillStyle=disc;ctx.beginPath();ctx.arc(x,y,night?12:17,0,Math.PI*2);ctx.fill();
   ctx.globalAlpha=night?.13:.62;
   for(let i=0;i<34;i++){
     const cx=80+random()*1888,cy=290+random()*196;
     if(Math.abs(cx-x)<85&&Math.abs(cy-y)<38)continue;
     const cloud=ctx.createLinearGradient(0,cy-25,0,cy+10);
     cloud.addColorStop(0,disc);cloud.addColorStop(1,middle);
     ctx.fillStyle=cloud;ctx.beginPath();
     for(let j=-2;j<=2;j++){
       ctx.moveTo(cx+j*19+27,cy);
       ctx.ellipse(cx+j*19,cy,27,7+random()*(3-Math.abs(j))*6,0,0,Math.PI*2);
     }
     ctx.fill();
   }
 });
}

export function createCinema(scene,ambient,sun,road,grass,mobile){
 const maps=[];
 function grain(material,x,y,strength){
   const texture=surface(128,128,(ctx,random)=>{
     for(let i=0;i<16384;i++){
       const v=255-Math.floor(random()*strength);
       ctx.fillStyle='rgb('+[v,v,v].join(',')+')';
       ctx.fillRect(i%128,i>>7,1,1);
     }
   });
   texture.wrapT=T.RepeatWrapping;texture.repeat.set(x,y);
   maps.push(texture);material.map=texture;
 }
 grain(road,5,60,54);grain(grass,47,47,46);
 const skies={};
 const dome=new T.Mesh(new T.SphereGeometry(235,64,32),
   new T.MeshBasicMaterial({side:T.BackSide,depthWrite:false,fog:false}));
 dome.renderOrder=10;scene.add(dome);
 const glass=new T.MeshStandardMaterial({color:'#83c6e2',roughness:.23,metalness:.12});
 // Sample the existing panorama along the view reflection. No cube cameras.
 const sky={value:null},ripples={value:0};
 const pool=new T.MeshStandardMaterial({color:'#359cb2',roughness:.21});
 for(const surface of [glass,pool]){
   const water=surface===pool;
   surface.customProgramCacheKey=()=>water?'park-pool':'town-glass';
   surface.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,{sky,ripples});
     shader.fragmentShader='uniform sampler2D sky; uniform float ripples;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 envRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
       ${water?'envRay.xz+=.06*sin(vViewPosition.xy*11.+ripples*2.);':''}
       vec3 horizon=texture2D(sky,equirectUv(normalize(envRay))).rgb;
       float edgeLight=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
       outgoingLight=mix(outgoingLight,horizon,.17+.43*edgeLight);
       #include <opaque_fragment>`);
   };
 }
 const rim=new T.DirectionalLight('#c3e7ff',.6);scene.add(rim);rim.target=sun.target;
 const keyLight=new T.PointLight(0xffcf95,0,14,2);scene.add(keyLight,sun.target);
 sun.shadow.camera.left=sun.shadow.camera.bottom=-20;
 sun.shadow.camera.right=sun.shadow.camera.top=20;
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.radius=3;sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;
 const details=[];
 const block=(x,y,z,w,h,d,color)=>details.push({x,y,z,w,h,d,color});
 function facade(x,z,w,d){
   const front=z+d/2;
   block(x,5.08,z,w+.68,.23,d+.68,'#f6efdc');
   block(x,2.86,front+.53,2.65,.18,1.24,'#435365');
   block(x,.23,front+.7,2.5,.28,1.38,'#a39385');
   block(x+.52,1.3,front+.2,.13,.13,.12,'#ffca67');
   for(const side of [-1,1]){
     const wx=x+side*w*.28;
     block(wx,2.43,front+.22,1.96,.14,.48,'#fff8ef');
     block(wx,3.15,front+.2,.08,1.42,.08,'#fff8ef');
     for(const dir of [-1,1])block(wx+dir*.93,3.15,front+.11,.3,1.5,.2,'#40566a');
   }
 }
 function furnish(){
   // Shopfronts flank the avenue, leaving the road and crossings clear.
   for(const sign of [-1,1])for(let i=0;i<4;i++){
     const x=sign*13.8,z=-14-i*9.6,h=7+i%3*2;
     const paint=['#edb890','#96c5bb','#f6d890','#91adca'][i];
     block(x,h/2,z,8.7,h,8.9,paint);
     for(const y of [.34,3.9,h])block(x,y,z,9.04,.26,9.23,'#fff0d1');
     for(let j=-1;j<=1;j++){
       block(x+j*2.53,2,z+4.51,2.09,3.31,.18,'#35617a');
       block(x-sign*4.39,2,z+j*2.6,.18,3.31,2.1,'#35617a');
       for(let y=5.34;y<h;y+=2.22){
         block(x+j*2.53,y,z+4.54,1.5,1.82,.21,'#46617e');
         block(x-sign*4.42,y,z+j*2.6,.22,1.82,1.55,'#46617e');
         block(x-sign*4.58,y-.88,z+j*2.6,.51,.19,1.9,'#fff1cf');
       }
     }
     for(let j=-5;j<=5;j++){
       const stripe=j%2?'#fff4d8':i%2?'#168784':'#e26046';
       block(x-sign*4.83,3.6,z+j*.79,1.23,.39,.79,stripe);
       block(x+j*.79,3.6,z+4.97,.79,.39,1.23,stripe);
     }
   }
   for(let i=-88;i<90;i+=4)if(Math.abs(i)>9)for(const side of [-1,1]){
     block(side*7.12,.15,i,.24,.15,3.94,'#ded9cc');
     block(i,.15,side*7.12,3.94,.15,.24,'#ded9cc');
   }
   for(let i=-6;i<=6;i++)block(4+i,4.26,-56.87,1,.25,1.48,i%2?'#b7453d':'#fff0d3');
   for(const z of [65,-65]){
     block(-65,.42,z-6.78,16,.34,.09,'#97694f');
     block(-65,5,z-6.75,16,.18,.28,'#ac7852');
     block(-70,1.82,z-6.3,2.6,3.25,.68,'#78513b');
     for(let row=0;row<3;row++){
       block(-70,.56+row,z-6,2.6,.1,.42,'#ce9b69');
       for(let k=0;k<8;k++){
         const height=.5+((k+row)%3)*.13;
         block(-71+k*.29,.62+row+height/2,z-5.96,.23,height,.29,['#b45043','#e6bc63','#39898b','#ede2cc'][(k+row)%4]);
       }
     }
   }
   for(const side of [-1,1])block(-68+side,3,58.54,.34,3.51,.28,'#447578');
   block(-68,3,58.54,.07,3,.09,'#fffaf0');
   for(let i=0;i<4;i++)block(-67,3.7-i*.37,-71.68,2.4-i*.32,.045,.05,'#dbe6ce');
   // A distant skyline, with staggered roofs behind the park tree line.
   for(let j=-5;j<=5;j++){
     const x=37+j*7.3,z=-73-5*Math.cos(j*2),h=11+5*Math.sin(j*4.6);
     block(x,h/2,z,7,h,7,['#7c95b0','#a6b7c6','#cba892'][(j+6)%3]);
     block(x,h+.29,z,7.15,.58,7.18,'#53647c');
     block(x+1,h+.95,z,2.8,1.2,3,'#7b869b');
     for(let y=2;y<h-1;y+=2.4)for(let i=-1;i<=1;i++)
       block(x+i*2,y,z+3.55,1.1,1.47,.16,'#49647b');
   }
   // Recessed planters and flower beds share the town trim batch.
   for(const x of [33,47])for(const z of [-37,-45]){
     block(x,.46,z,4.6,.54,1.25,'#b77a56');
     block(x,.74,z,4.74,.14,1.38,'#ffd89f');
     block(x,.85,z,4.5,.19,1.13,'#38785a');
     for(let j=0;j<21;j++){
       const px=x-2+(j%7)*.65,pz=z+.34*(Math.floor(j/7)-1),h=.3+.16*Math.sin(3*j+x);
       block(px,.94+h/2,pz,.05,h,.05,'#56883c');
       block(px,.94+h,pz,.24,.21,.24,['#ff715e','#ffc840','#f6e7ed'][j%3]);
     }
   }
   // One draw call for repeated non-animated town trim.
   const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),details.length);
   const matrix=new T.Matrix4();
   details.forEach(({x,y,z,w,h,d,color},i)=>{
     batch.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
     batch.setColorAt(i,new T.Color(color));
   });
   batch.receiveShadow=true;scene.add(batch);
   const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.94}),54);
   for(let i=0;i<54;i++){
     const j=Math.floor(i/3),k=i%3;
     const r=2.8+.7*Math.sin(j*1.8);
     crowns.setMatrixAt(i,matrix.makeScale(r,r*(k===1?1.48:.9),r).setPosition(
       9+j*3.84+k*1.5,1.8+(k===1?1.8:0),-58+Math.cos(j*1.4)*1.28));
     crowns.setColorAt(i,new T.Color(['#3e8154','#69a758','#518f4f'][k]));
   }
   crowns.receiveShadow=true;scene.add(crowns);
 }
 let previous='',inside=false;
 function update(light,location,bulb,style="Natural"){
   const indoor=location==='interior'||location==='classroom';
   inside=indoor;
   const id=light+location+style;
   if(id===previous)return;
   previous=id;
   const [, ,horizon,,fill,key,amb,power]=palettes[light]||palettes.day;
   const night=light==='night';
   dome.material.map=skies[light]??=skyTexture(palettes[light]?light:'day',mobile?1024:2048);
   sky.value=dome.material.map;
   scene.background.set(horizon);scene.fog.color.set(horizon);
   scene.fog.near=night?24:45;scene.fog.far=night?98:132;
   ambient.color.set(indoor?'#ffebd7':fill);ambient.intensity=indoor?1.85:amb;
   sun.color.set(key);sun.intensity=indoor?1.05:power;
   keyLight.position.set(-64,5.4,location==='interior'?70:-58);
   keyLight.color.set(indoor?'#ffcf95':night?'#dbebff':'#fff2e3');
   keyLight.intensity=indoor?39:night?23:30;
   if(location==='market'){
     ambient.color.set('#fff8ee');ambient.intensity=2.21;sun.intensity=1.18;
   }
   const dramatic=style==='Dramatic',soft=style==='Softbox';
   rim.color.set(dramatic?'#6fcaff':light==='sunset'?'#ffb45e':'#c6e1ff');
   rim.intensity=dramatic?2.1:night?1.05:.55;
   if(dramatic){
     ambient.intensity*=.62;keyLight.color.set('#ffd4a8');keyLight.intensity*=1.22;
     scene.fog.near=18;scene.fog.far=86;
   }else if(soft){
     ambient.intensity*=1.26;sun.intensity*=.58;keyLight.intensity*=.86;
   }
   if(location==='park'&&light==='sunset')rim.intensity*=1.38;
   if(night&&!indoor){rim.intensity*=1.21;keyLight.color.set('#ffdfb5');}
   glass.emissive.set(night?'#ffbd64':'#ff985a');
   glass.emissiveIntensity=night?1.25:light==='sunset'?.43:0;
   glass.color.set(night?'#443346':'#83c6e2');
   bulb.emissiveIntensity=night?3:light==='sunset'?1.45:.18;
 }
 function frame(camera,target,light){
   dome.position.copy(camera.position);
   if(!inside){
     // Short-range bounce follows the shot so faces stay legible in moonlight.
     keyLight.position.subVectors(camera.position,target).setLength(5).add(target);
     keyLight.position.y+=.85;
   }
   sun.target.position.set(Math.round(target.x),0,Math.round(target.z));
   rim.position.copy(sun.target);rim.position.x+=18;rim.position.z-=26;rim.position.y+=15;
   sun.position.copy(sun.target);
   sun.position.x-=32;sun.position.y+=light==='sunset'?24:54;sun.position.z+=32;
 }
 return {glass,pool,ripples,facade,furnish,update,frame,dispose(){
   for(const map of [...maps,...Object.values(skies)])map.dispose();
   sun.shadow.dispose();
 }};
}
