export const target='https://clippilot.ameysuryavanshi108.workers.dev';
export const timeout=45000;
export function transferGate(win,nonce,start=Date.now()){
 let state='ready';
 return (event,now=Date.now())=>{
   if(state==='closed'||now-start>=timeout||event.source!==win||event.origin!==target||
      !nonce||event.data?.nonce!==nonce)return;
   const type=event.data.type;
   if(type==='cp-ready'&&state==='ready'){
     state='sent';return 'send';
   }
   if(type==='cp-received'&&state==='sent'){
     state='closed';return 'received';
   }
   if(type==='cp-error'){state='closed';return 'failed';}
 };
}
export function transferPayload(download,nonce,include){
 const mp4=download.name.endsWith('.mp4');
 return {type:'ff-video',nonce,
   video:new File([download.blob],mp4?'frameforge-video.mp4':'frameforge-video.webm',
     {type:mp4?'video/mp4':'video/webm'}),
   info:include===true?download.info:null};
}
