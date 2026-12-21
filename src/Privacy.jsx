import React from 'react';
import {clearProjects,draftKey} from './privacy.js';

export function Privacy({temporary,locked,reset,store,snapshot}){
 function toggle(){
   if(temporary){
     if(confirm('End this temporary session? Unsaved work and temporary copies will be lost. Your normal workspace will reopen.'))reset(false);
     return;
   }
   if(!confirm('Save the current draft locally and start a blank temporary session? Download any rendered video first.'))return;
   try{store.setItem(draftKey,JSON.stringify(snapshot));}
   catch{alert('Could not save the current draft. Your workspace is still open.');return;}
   reset(true);
 }
 function erase(all){
   const list=all?'the draft, every saved story, location and outfit':'the working draft only';
   if(!confirm('Permanently remove '+list+' from this browser? Open local FrameForge tabs will reset. Downloads and ClipPilot drafts stay separate.'))return;
   try{clearProjects(window.localStorage,all);reset(true);}
   catch{alert('Could not confirm removal. Check this browser’s site storage.');}
 }
 return <details className="v7 privacy132">
   <summary>Privacy · {temporary?'Temporary session':'Local autosave'}</summary>
   <p>{temporary?'This session started blank. Drafts, saved copies, looks and locations disappear on reload or exit. Previous local saves remain accessible when you return.':
     'Anyone using this browser profile can open your saved work. Start a temporary session before writing on a shared device.'}</p>
   <fieldset disabled={locked}>
     <button onClick={toggle}>{temporary?'End temporary session':'Start temporary session'}</button>
     {!temporary&&<><button onClick={()=>erase(false)}>Clear working draft</button>
      <button onClick={()=>erase(true)}>Clear all local projects</button></>}
   </fieldset>
   <p>Clearing opens a blank temporary session. Downloads, browser caches and copies sent to ClipPilot are separate. For separate users, use separate browser profiles.</p>
 </details>;
}
