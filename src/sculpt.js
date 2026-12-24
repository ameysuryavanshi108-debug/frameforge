import * as T from 'three';

// Sweep oval cross sections down the comb direction. All locks share one
// indexed mesh, including the darker roots and the satin band over the crown.
export function sculptHair(head,style,color,hat){
 const positions=[],colors=[],indices=[],base=new T.Color(color);
 const sides=8,steps=9;
 function strand(points,width,depth,tone=1){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   const first=positions.length/3;
   let axis=new T.Vector3(1,0,0);
   for(let i=0;i<=steps;i++){
     const t=i/steps,p=path.getPoint(t),dir=path.getTangent(t);
     axis.addScaledVector(dir,-axis.dot(dir)).normalize();
     const normal=new T.Vector3().crossVectors(dir,axis);
     const r=.012+Math.pow(Math.sin(Math.PI*Math.pow(t,1.35)),.6)*(1.13-.32*t);
     for(let j=0;j<sides;j++){
       const a=j*2*Math.PI/sides;
       const v=p.clone().addScaledVector(axis,width*r*Math.cos(a)).addScaledVector(normal,depth*r*Math.sin(a));
       positions.push(v.x,v.y,v.z);
       const tint=base.clone().multiplyScalar(tone*(.66+.49*r+.24*Math.sin(a)));
       colors.push(tint.r,tint.g,tint.b);
       const k=first+i*sides+j,l=first+i*sides+(j+1)%sides;
       if(i<steps)indices.push(k,l,k+sides,l,l+sides,k+sides);
     }
   }
 }
 const long=['Ponytail','Curtains','Braids','Twin buns','Bun'].includes(style);
 const short=['High fade','Crop','Mohawk'].includes(style);
 const split=long||style==='Side part';
 const top=hat?.52:style==='High fade'?.69:short?.58:.66;
 const layered=style==='Layered fringe';
 for(let j=-3;j<=3;j++){
   const x=j*.123,k=layered?1:split?Math.sign(j||1):-1;
   const wave=Math.cos(j*3.5),rise=top-.012*j*j;
   const fringe=layered?.269+.067*wave:short?.395:split?.39-.038*Math.abs(j):.371+.032*wave+.008*j;
   if(style==='Spikes'&&!hat){
     strand([[x,.39,-.22],[x,.53,.16],[x+.055,.68,.3],[x*1.38+.12,.86+.085*wave,.28]],.15,.14);
   }else{
     strand([[x*.8,.29,-.41],[x*.82,rise,-.16],[x,rise+.035*wave,.22],
       [x+k*.053,(rise+fringe)*.51,.408],[x+k*(short?.041:.143),fringe,.466]],.144,hat?.066:.108,1+.16*wave);
   }
   strand([[x,.48,-.18],[x,.43,-.361],[x,.18,-.434],[x*.94,style==='Curtains'?-.82+.08*wave:-.22+.057*wave,-.424]],.135,.08,.86);
 }
 for(const k of [-1,1])for(let j=-1;j<=1;j++){
   const z=j*.26;
   strand([[k*.24,.53,z],[k*.413,.39,z],[k*.444,.215,z+.04],[k*.47,long?-.34-j*.087:style==='High fade'?.192:short?.112:-.038+j*.044,z+.114]],.101,.16,.9);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 // Relative tip displacement keeps roots anchored, including under hats.
 const lateral=[],lift=[];
 for(let i=0;i<positions.length/3;i++){
   const f=(Math.floor(i/sides)%(steps+1))/steps;
   const flex=f*f*(hat?.28:short?.4:long?1.14:.86);
   lateral.push(.074*flex,0,0);
   lift.push(0,.056*flex,positions[i*3+2]<0?-.088*flex:.023*flex);
 }
 g.morphTargetsRelative=true;
 g.morphAttributes.position=[lateral,lift].map(data=>new T.Float32BufferAttribute(data,3));
 g.setIndex(indices);g.computeVertexNormals();
 const hair=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.48}));
 hair.name='Sculpted hair';hair.castShadow=true;head.add(hair);
}
