export const draftKey='frameforge-project-v1';
export const storyPrefix='frameforge-story-';
export const revisionKey='frameforge-clear-revision';
const localKeys=new Set([draftKey,'ff-sets-7','ff-looks-7']);
export function clearProjects(store,all=false){
 const keys=(store.keys?.()??Object.keys(store)).filter(k=>k===draftKey||all&&(localKeys.has(k)||k.startsWith(storyPrefix)));
 // Free space before writing the reset marker, even on a full browser profile.
 for(const key of keys)store.removeItem(key);
 store.setItem(revisionKey,crypto.randomUUID());
 if(keys.some(k=>store.getItem(k)!==null))throw Error('Data still present');
}

export function projectStore(storage){
 const revision=storage.getItem(revisionKey);
 function check(){
   if(storage.getItem(revisionKey)!==revision)throw Error('Project data changed in another tab.');
 }
 return {
   clear(all){check();clearProjects(storage,all);},
   getItem(key){check();return storage.getItem(key);},
   setItem(key,value){check();storage.setItem(key,value);},
   removeItem(key){check();storage.removeItem(key);},
   names(){check();return (storage.keys?.()??Object.keys(storage)).filter(k=>k.startsWith(storyPrefix)).map(k=>k.slice(storyPrefix.length)).sort();}
 };
}

// No persistent storage or saved project reads in a temporary workspace.
export function temporaryStore(){
 const values=new Map();
 return {
   getItem:key=>values.get(key)??null,
   setItem:(key,value)=>values.set(key,value),
   removeItem:key=>values.delete(key),
   names:()=>[...values.keys()].filter(k=>k.startsWith(storyPrefix)).map(k=>k.slice(storyPrefix.length)).sort()
 };
}

export function workspace(temporary,storage){
 if(!temporary){
   try{return {store:projectStore(storage),temporary:false};}catch{}
 }
 return {store:temporaryStore(),temporary:true,data:{script:'',scenes:[]}};
}

// Keep old projects in place to avoid doubling local storage during migration.
// Unclaimed device data is never automatically opened by a ClipPilot account.
export function accountStorage(storage,scope,ask){
 if(!/^[a-f0-9]{64}$/.test(scope))throw Error('Sign in to ClipPilot');
 const owner='ff-legacy-owner',prefix='cp:'+scope+':';
 const keys=Object.keys(storage);
 if(!storage.getItem(owner)&&!keys.some(k=>k.startsWith(prefix))&&
   keys.some(k=>localKeys.has(k)||k.startsWith(storyPrefix))&&
   ask('This browser has projects from standalone FrameForge. If they are yours, select OK to link them to this ClipPilot account on this device. Cancel starts a separate workspace.')){
   if(!storage.getItem(owner))storage.setItem(owner,scope);
 }
 const base=storage.getItem(owner)===scope?'':prefix;
 return {
   revision:base+revisionKey,
   keys:()=>Object.keys(storage).filter(k=>k.startsWith(base)).map(k=>k.slice(base.length)),
   getItem:k=>storage.getItem(base+k),
   setItem:(k,v)=>storage.setItem(base+k,v),
   removeItem:k=>storage.removeItem(base+k)
 };
}
