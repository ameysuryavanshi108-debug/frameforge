export const draftKey='frameforge-project-v1';
export const storyPrefix='frameforge-story-';
export const revisionKey='frameforge-clear-revision';
const localKeys=new Set([draftKey,'ff-sets-7','ff-looks-7']);
export function clearProjects(store,all=false){
 const keys=Object.keys(store).filter(k=>k===draftKey||all&&(localKeys.has(k)||k.startsWith(storyPrefix)));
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
   getItem(key){check();return storage.getItem(key);},
   setItem(key,value){check();storage.setItem(key,value);},
   removeItem(key){check();storage.removeItem(key);},
   names(){check();return Object.keys(storage).filter(k=>k.startsWith(storyPrefix)).map(k=>k.slice(storyPrefix.length)).sort();}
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

export function workspace(temporary){
 if(!temporary){
   try{return {store:projectStore(window.localStorage),temporary:false};}catch{}
 }
 return {store:temporaryStore(),temporary:true,data:{script:'',scenes:[]}};
}
