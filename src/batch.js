import * as T from 'three';

// Only static boxes. Keep glass live so day/night changes propagate.
export function batchTown(scene,objects,glass){
 const groups=new Map();
 for(const m of objects){
   const mat=m.material;
   if(!m.isMesh||m.isInstancedMesh||m.children.length||m.geometry.type!=='BoxGeometry'||
     !mat.isMeshStandardMaterial||mat.map||mat.transparent||mat.emissive.getHex()||!m.visible)continue;
   const key=[mat===glass,mat.roughness,mat.metalness,m.castShadow,m.receiveShadow].join('/');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(m);
 }
 for(const list of groups.values()){
   if(list.length<3)continue;
   const first=list[0],original=first.material;
   const material=original===glass?glass:original.clone();
   if(material!==glass)material.color.set(0xffffff);
   const batch=new T.InstancedMesh(new T.BoxGeometry(),material,list.length);
   batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
   const scale=new T.Vector3(),matrix=new T.Matrix4();
   list.forEach((m,i)=>{
     const {width,height,depth}=m.geometry.parameters;
     m.updateMatrix();batch.setMatrixAt(i,matrix.copy(m.matrix).scale(scale.set(width,height,depth)));
     if(material!==glass)batch.setColorAt(i,m.material.color);
     scene.remove(m);
   });
   scene.add(batch);
 }
}
