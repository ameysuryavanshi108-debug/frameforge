import * as T from 'three';

export const modes=[
 ['classic','Roblox style','Rounded avatars and the original town.'],
 ['voxel','Minecraft style','Original pixel characters and a lantern hall. Name a location in your script to change the set.'],
 ['film','AI Video','Animated 3D cast and cinematic close-ups. Generate scenes runs the on-device AI director when available. Otherwise, local dialogue matching and script rules guide the cast.']
];

export function styleSet(mode,plan){
 if(!plan.defaultStreet)return plan.location;
 return mode==='film'?'skylineStudio':mode==='voxel'?'lanternHall':plan.location;
}

export function autoPortrait(scene,plan,action,style){
 return !scene.shots?.length&&!scene.follow&&!scene.keys?.Camera?.length&&(!scene.look?.motion||scene.look.motion==='Original')&&
   style!=='wide'&&!plan.props?.length&&
   ['idle','talk','respond','look','wave','nod','cry','laugh','smile','wink','gasp','sigh','think','shake','shrug'].includes(action)&&
   (plan.speaker>=0||plan.shot==='reaction'||style==='close'||plan.shot==='dialogue');
}

// All dimensions are in the shared face rig's local space. Eyes and lips
// are independent pivots so speech, gaze and blinks also work when seeking.
export function buildFace(head,mode,profile,index){
 const block=mode==='voxel',skin=profile.skin,hair=profile.hair;
 function part(parent,x,y,z,w,h,d,color,box=block){
   const geo=box?new T.BoxGeometry(w,h,d):new T.SphereGeometry(1,24,16).scale(w/2,h/2,d/2);
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.74}));
   mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
 }
 if(block){
   part(head,0,0,0,.96,.96,.84,skin);
 }else{
   const skull=part(head,0,0,0,.92,1.13,.89,skin);
   const p=skull.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
     const y=p.getY(i),lower=Math.max(0,-y);
     p.setX(i,p.getX(i)*(1-.31*lower));
     p.setZ(i,p.getZ(i)+.19*lower);
   }
   skull.geometry.computeVertexNormals();
   part(head,0,.008,.425,.108,.27,.11,skin);
   part(head,0,-.066,.47,.156,.125,.153,skin);
   for(const k of [-1,1]){
     part(head,k*.446,-.015,-.02,.155,.265,.136,skin);
     part(head,k*.46,-.01,.028,.088,.156,.05,new T.Color(skin).multiplyScalar(.66));
   }
 }
 const eyes=[],brows=[];
 for(const k of [-1,1]){
   const eye=part(head,k*.19,.067,block?.433:.383,block?.203:.237,block?.186:.128,block?.032:.12,'#fff5e6');
   const iris=profile.eyes||(block?['#1495ad','#469371','#753396','#295aa4','#945326'][index]:'#603827');
   part(eye,-k*.019,0,block?.022:.049,.112,block?.189:.109,.035,iris);
   part(eye,-k*.019,-.009,block?.04:.064,.073,block?.114:.078,.021,'#191523');
   part(eye,-k*.019-.021,.032,block?.053:.078,.033,.034,.013,'#ffffff');
   if(!block){
     const lid=new T.CatmullRomCurve3([[-.12,0,.005],[0,.061,.026],[.12,0,.005]].map(a=>new T.Vector3(...a)));
     eye.add(new T.Mesh(new T.TubeGeometry(lid,12,.009,5,false),new T.MeshStandardMaterial({color:'#532c22'})));
     eye.rotation.y=k*.27;
   }
   eyes.push(eye);
   const brow=part(head,k*.19,.27,block?.435:.385,.216,block?.047:.063,block?.032:.082,hair);
   if(!block)brow.rotation.y=k*.39;
   brows.push(brow);
 }
 const lip=block?'#692c2c':'#702f26';
 const mouth=part(head,0,-.19,block?.43:.444,.207,.038,.032,lip);
 const smile=new T.Group();head.add(smile);
 if(block){
   part(smile,0,-.219,.431,.23,.039,.023,lip);
   for(const k of [-1,1])part(smile,k*.133,-.18,.431,.046,.078,.024,lip);
 }else{
   const curve=new T.CatmullRomCurve3([[-.15,-.166,.416],[0,-.22,.451],[.15,-.166,.416]].map(a=>new T.Vector3(...a)));
   smile.add(new T.Mesh(new T.TubeGeometry(curve,16,.014,6,false),mouth.material));
 }
 smile.visible=false;
 return {leftEye:eyes[0],rightEye:eyes[1],leftBrow:brows[0],rightBrow:brows[1],mouth,smile};
}

// Pixel hair is a single batched mesh. Custom colours are retained.
export function pixelHair(head,style,color){
 const blocks=[],base=new T.Color(color);
 function add(x,y,z,w,h,d,shade){
   blocks.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),base.clone().multiplyScalar(shade)]);
 }
 add(0,.478,0,1.04,.202,.96,1);
 add(0,.205,-.419,1.035,.614,.16,.76);
 for(const k of [-1,1])add(k*.479,.27,0,.103,.415,.857,.84);
 const seed=Array.from(style).reduce((s,c)=>s+c.charCodeAt(0),0);
 for(let i=0;i<10;i++){
   const x=(i-4.5)*.102,v=(seed*(i+5)+i*i*7)%13;
   const h=.18+v*.012+(i===0||i===9?.183:0);
   add(x,.577-h/2,.461,.103,h,.117,.67+v*.062);
   for(let j=0;j<8;j++)add(x,.58,(j-3.5)*.116,.103,.02,.117,.78+((v+j*7)%9)*.055);
 }
 if(/tail|Bun|Braids|Curtains/i.test(style))add(0,-.225,-.52,.66,.84,.25,.9);
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),blocks.length);
 blocks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
 mesh.castShadow=true;head.add(mesh);
}

// Small offline nearest-neighbour classifier for emotional dialogue on phones
// without the LanguageModel API. Abstain when the example match is weak.
const examples={
 happy:['we did it we won','this is wonderful news','best day ever','so proud of you','thank you so much','my dream came true','finally made it'],
 sad:['i miss you so much','he is gone forever','please forgive me','i lost everything','i feel so alone','sorry i let you down','goodbye my friend'],
 angry:['how dare you','you lied to me','get out of here','it is all your fault','leave me alone','i hate you'],
 scared:['something is following us','please help me','we need to hide','what was that noise','someone is watching me','i am so afraid'],
 surprised:['are you serious','i cannot believe it','you must be kidding','what just happened','no way it is you','how is that possible']
};
function vector(text){
 const tokens=text.toLowerCase().match(/[a-z']+/g)||[];
 return new Set([...tokens,...tokens.slice(1).map((w,i)=>tokens[i]+' '+w)]);
}
const samples=Object.entries(examples).flatMap(([mood,lines])=>lines.map(line=>[mood,vector(line)]));
export function dialogueMood(text){
 const query=vector(text);
 let best=.52,choice;
 for(const [mood,example] of samples){
   let hits=0;
   for(const feature of example)if(query.has(feature))hits++;
   const score=hits/Math.sqrt(example.size*query.size);
   if(hits>=3&&score>best){best=score;choice=mood;}
 }
 return choice;
}
