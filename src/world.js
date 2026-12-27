import * as T from 'three';
import {catalogue,vehicles} from './catalog.js';
import {model} from './items.js';
export const objects=[...Object.keys(catalogue),'Cottage','Tower','Pine','Gate','Chest','Beacon','Bench','Crystal','Switch','Crate','Windmill','Lever','Mailbox','Lantern'];
function make(type,color){
 const root=new T.Group();
 if(Object.hasOwn(catalogue,type)){
   root.userData.animate=model(type,color,root);
   return root;
 }
 const box=(x,y,z,w,h,d,c=color,parent=root)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
   m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
 };
 const wood='#663d31',trim='#f6dfb4',ink='#20344e';
 let animate=()=>{};
 if(type==='Cottage'||type==='Tower'){
   const floors=type==='Tower'?4:1;
   box(0,floors*1.65,0,5,floors*3.3,4);
   for(let i=0;i<floors;i++){
     for(const k of [-1,1])box(k*1.55,1.9+i*3.3,2.06,.95,1,.12,'#9ce6ee');
     box(0,(i+1)*3.3,0,5.3,.2,4.3,trim);
   }
   box(0,1.1,2.08,1,2.2,.18,wood);
   if(floors===1)for(const k of [-1,1])box(k*1.39,3.99,0,3.18,.26,4.6,ink).rotation.z=-k*.45;
 }else if(type==='Pine'){
   box(0,1,0,.48,2,.48,wood);
   for(let j=0;j<3;j++){
     const m=new T.Mesh(new T.ConeGeometry(1.75-j*.31,2.6,9),new T.MeshStandardMaterial({color}));
     m.position.y=2.35+j;root.add(m);
   }
 }else if(type==='Mailbox'){
   box(0,.91,0,.27,1.82,.27,wood);
   box(0,1.72,0,1.29,.13,1.13,trim);
   box(0,2.17,0,1.22,.83,1,color);
   box(0,2.17,.51,1.11,.72,.04,ink);
   const flap=new T.Group();flap.position.set(0,1.82,.57);root.add(flap);
   box(0,.36,0,1.1,.72,.07,color,flap);
   box(0,.58,.06,.34,.09,.08,trim,flap);
   const letter=box(0,2.15,.54,.79,.45,.035,'#fff9e6');
   box(.25,.105,.023,.13,.13,.02,'#e84a42',letter);
   animate=u=>{flap.rotation.x=1.53*u;letter.position.y=2.15+.21*u;letter.position.z=.54+.26*u*u;};
 }else if(type==='Lantern'){
   box(0,1,0,.24,2,.24,ink);
   box(0,.17,0,.77,.34,.77,ink);
   const pane=box(0,2.62,0,.91,1.21,.91,color);
   pane.material.emissive.set('#ffae3d');
   for(const y of [2,3.24])box(0,y,0,1.16,.14,1.16,ink);
   for(const x of [-.46,.46])for(const z of [-.46,.46])box(x,2.6,z,.081,1.21,.081,ink);
   box(0,3.43,0,.73,.28,.73,trim);
   box(0,1.82,.19,.24,.25,.16,color);
   animate=(u,time)=>{pane.material.emissiveIntensity=u*(1.85+.16*Math.sin(time*6)+.09*Math.sin(time*11));};
 }else if(type==='Lever'){
   box(0,.85,0,.75,1.7,.65,ink);
   box(0,1.68,0,.96,.15,.78,trim);
   const pivot=new T.Group();pivot.position.y=1.75;root.add(pivot);
   box(0,.33,0,.12,.66,.12,trim,pivot);
   box(0,.68,0,.42,.22,.24,color,pivot);
   const indicator=box(0,1.37,.34,.42,.12,.06,ink);
   indicator.material.emissive.set('#58ffb0');
   animate=u=>{pivot.rotation.x=-.53+1.06*u;indicator.material.emissiveIntensity=2*u;};
 }else if(type==='Switch'){
   box(0,1,0,.9,2,.74,ink);
   box(0,2,0,1.15,.16,.95,trim);
   const button=box(0,2.27,0,.61,.39,.61);
   const led=box(0,1.57,.38,.62,.15,.08,'#ee6c54');
   animate=u=>{
     button.position.y=2.27-.24*u;
     led.material.emissive.set(u>.5?'#3affba':'#e74e38');led.material.emissiveIntensity=1.6;
   };
 }else if(type==='Windmill'){
   box(0,2.3,0,.38,4.6,.38,wood);
   const hub=new T.Group();root.add(hub);hub.position.set(0,4.55,.37);
   box(0,0,.19,.46,.46,.42,trim,hub);
   for(let i=0;i<4;i++){
     const blade=new T.Group();hub.add(blade);blade.rotation.z=i*Math.PI/2;
     box(.12,1.27,0,.54,1.76,.19,color,blade);
     box(0,1,.02,.13,2,.2,wood,blade);
   }
   animate=(u,time)=>{hub.rotation.z=-time*1.6-.17*Math.sin(time*1.9);};
 }else if(type==='Crate'){
   box(0,.7,0,1.4,1.4,1.4);
   for(const k of [-1,1]){
     box(0,.7+k*.59,0,1.45,.14,1.45,wood);
     box(0,.7,k*.71,1.7,.14,.05,trim).rotation.z=.72;
   }
 }else if(type==='Bench'){
   box(0,.86,0,3,.23,1);box(0,1.4,-.42,3,.9,.16);
   for(const k of [-1,1])box(k*1.16,.42,0,.22,.84,.83,ink);
 }else if(type==='Chest'){
   box(0,.42,0,1.6,.84,1);
   const lid=new T.Group();root.add(lid);lid.position.set(0,.85,-.5);
   box(0,.12,.5,1.67,.24,1.05,trim,lid);box(0,0,1.05,.24,.3,.06,'#ffbc36',lid);
   box(0,.86,0,1.3,.04,.76,'#ffd563');
   animate=u=>lid.rotation.x=-u*1.7;
 }else if(type==='Gate'){
   for(const k of [-1,1])box(k*2,2,0,.4,4,.5,ink);
   box(0,4,0,4.6,.4,.65,trim);
   const hinge=new T.Group();root.add(hinge);hinge.position.x=-1.8;
   for(let i=0;i<9;i++)box(.2+i*.4,1.8,0,.34,3.6,.12,color,hinge);
   animate=u=>hinge.rotation.y=u*1.48;
 }else if(type==='Beacon'){
   box(0,1.6,0,.18,3.2,.18,ink);
   const lamp=box(0,3.4,0,.72,.8,.72);
   lamp.material.emissive.set(color);
   box(0,3.93,0,.98,.22,.98,ink);
   animate=u=>lamp.material.emissiveIntensity=u*4;
 }else{
   const gem=box(0,1,0,.9,.9,.9);gem.rotation.z=.785;
   animate=u=>{gem.rotation.y=u*5;gem.position.y=1+u;};
 }
 root.userData.animate=animate;
 return root;
}
export function worldLayer(scene){
 const group=new T.Group();scene.add(group);
 const clear=m=>{group.remove(m);m.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});};
 return (props=[],anchor,ground,t,time=t)=>{
   while(group.children.length>props.length)clear(group.children.at(-1));
   props.forEach((p,i)=>{
     const id=p.type+p.color;
     let m=group.children[i];
     if(m?.name!==id){
       while(group.children.length>i)clear(group.children.at(-1));
       m=make(p.type,p.color);m.name=id;group.add(m);
     }
     m.visible=true;
     m.position.set(anchor[0]+p.x,ground+(p.height||0),anchor[1]+p.z);
     m.rotation.set(0,p.angle*Math.PI/180,0);m.scale.setScalar(p.size);
     const end=vehicles.includes(p.type)?1:p.trigger+(Object.hasOwn(catalogue,p.type)?.39:.14);
     const active=p.trigger===-2||p.trigger>=0;
     m.userData.animate(p.trigger===-2?1:active?T.MathUtils.smoothstep(t,p.trigger,Math.min(1,end)):0,time,active);
   });
   return group.children;
 };
}
