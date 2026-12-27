// Shared vocabulary for directions, saved sets and the World panel.
export const catalogue={
 Phone:['#7554e6',/\b(?:smartphone|cell ?phone|mobile phone|phone|iphone)\b/],
 Laptop:['#657491',/\b(?:laptop|macbook|notebook computer)\b/],
 Football:['#f7fafb',/\b(?:soccer ball|football|soccer)\b/],
 Basketball:['#f38a31',/\bbasketball\b/],
 'Cricket bat':['#edb467',/\b(?:cricket )?bat\b/],
 'Baseball bat':['#cc8651',/\bbaseball bat\b/],
 Ball:['#cd343e',/\b(?:cricket ball|tennis ball|baseball|ball)\b/],
 Car:['#eb4542',/\b(?:car|taxi|sedan|automobile)\b/],
 Train:['#1383ae',/\b(?:train(?! (?:station|platform|tracks?|hard|for|to|with|every))|locomotive)\b/],
 Airplane:['#2574c4',/\b(?:airplane|aeroplane|plane|jet|aircraft)\b/],
 Burger:['#f8b152',/\b(?:burger|hamburger|cheeseburger|food|lunch)\b/],
 Pizza:['#f6bf57',/\bpizza\b/],
 Sandwich:['#e2a566',/\bsandwich\b/],
 Apple:['#eb3944',/\bapple\b/],
 Drink:['#ed563f',/\b(?:juice|soda|lemonade|soft drink|drinks? cup|drink(?! (?:a |some )?(?:tea|coffee|water|juice|lemonade|soda)))\b/],
 'Water bottle':['#329dde',/\b(?:bottle of water|water bottle|water)\b/],
 Mug:['#068688',/\b(?:coffee|tea|mug)\b/]
};
export const vehicles=['Car','Train','Airplane'];
export const portable=type=>Object.hasOwn(catalogue,type)&&type!=='Laptop'&&!vehicles.includes(type);
export const drinkable=type=>['Drink','Water bottle','Mug'].includes(type);
export const edible=type=>['Apple','Pizza','Burger','Sandwich'].includes(type);
export const ballTypes=['Ball','Football','Basketball'];
export const motionTypes=[...vehicles,'Laptop','Phone',...ballTypes,'Cricket bat','Baseball bat'];
export function newItem(type,i=0){
 const x=[0,-2,2,-4,4][i%5];
 return {type,x,z:vehicles.includes(type)?-4:type==='Laptop'?.87:1.2,size:1,angle:type==='Car'?-13:0,
   color:catalogue[type][0],trigger:-1,height:type==='Airplane'?5.4:0};
}
export function scriptItems(source){
 const out=[],used=new Set();
 const text=source.toLowerCase().replace(/["“][^"”]*["”]/g,'');
 for(const clause of text.split(/\b(?:while|then|but)\b|[.;!]/)){
   if(/\b(?:no|not|never|without|doesn't|didn't|won't|don't)\b/.test(clause))continue;
   const hits=[];
   for(const [type,[,pattern]] of Object.entries(catalogue)){
     const m=pattern.exec(clause);
     if(!m)continue;
     if(type==='Cricket bat'&&/\b(?:baseball bat|bat (?:flew|flies))\b/.test(clause))continue;
     if(type==='Ball'&&/\b(?:soccer ball|baseball bat)\b/.test(clause)&&!/(?:cricket|tennis) ball/.test(clause))continue;
     if(type==='Water bottle'&&!/\b(?:bottle|sip\w*|drink\w*|drank|holds?|held|carry\w*|carries|grab\w*|pick\w* up)\b/.test(clause))continue;
     if(type==='Train'&&/\b(?:i|they|we|you) train\b/.test(clause))continue;
     if(type==='Burger'&&/\b(?:pizza|sandwich|apple|food court)\b/.test(clause)&&!/burger/.test(clause))continue;
     if(ballTypes.includes(type)&&/\b(?:kicks?|kicked|kicking|passed|passes|pass|shoot\w*|shot|dribbl\w*|bounc\w*|caught|catch\w*|drop\w*|holds?|held|carri\w*|carry|picked up|grabs?)\b/.test(clause))continue;
     hits.push({type,index:m.index});
   }
   for(const {type,index} of hits.sort((a,b)=>a.index-b.index)){
     const p={...newItem(type,out.length),inferred:true},before=clause.slice(0,index);
     const owner=before.match(/\b(?:blue|red|green|yellow|purple)\b/g)?.at(-1);
     const who=['blue','red','green','yellow','purple'].indexOf(owner);
     const verbs=before.split(/\b(?:blue|red|green|yellow|purple)\b/).at(-1);
     const use=drinkable(type)&&/\b(?:sip\w*|drink\w*|drank)\b/.test(verbs)?'sip':
       edible(type)&&/\b(?:eat\w*|ate|bite\w*|bit)\b/.test(verbs)?'eat':
       type==='Phone'&&/\b(?:calls?|called|answers?|answered|calling)\b/.test(verbs)?'call':
       /\b(?:hold\w*|held|grab\w*|pick\w* up|carr\w*|swing\w*|swung|check\w*|read\w*|us(?:e|es|ing)|look\w* at|text\w*)\b/.test(verbs)?'hold':'';
     if(portable(type)&&use&&!used.has(Math.max(0,who))){
       p.owner=Math.max(0,who);p.use=use;used.add(p.owner);
     }
     if(motionTypes.includes(type)&&/\b(?:driv\w*|drove|pass\w*|arriv\w*|depart\w*|mov\w*|fly\w*|flies|flew|takes? off|roll\w*|open\w*|swing\w*|swung|ring\w*)\b/.test(clause))p.trigger=.08;
     out.push(p);
   }
 }
 return out.slice(0,16);
}
