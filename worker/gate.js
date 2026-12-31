const pilot='https://clippilot.ameysuryavanshi108.workers.dev';
const home=pilot+'/#frameforge';
const cookie='__Host-ff_launch';
const noStore={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'};
function back(){
 return new Response(null,{status:302,headers:{...noStore,Location:home}});
}
function fail(status){
 return Response.json({error:status===503?'ClipPilot unavailable':'Open from ClipPilot'},{status,headers:noStore});
}
function entry(){
 const nonce=crypto.randomUUID();
 const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>ClipPilot · FrameForge V16.0</title><body style="background:#101221;color:white;text-align:center;padding:16vh 1rem;font:16px system-ui">
 <h2>ClipPilot · FrameForge</h2><p id="msg">Checking your ClipPilot session…</p>
 <a style="color:#b9baff" href="${home}">Return to ClipPilot</a>
 <script nonce="${nonce}">
 const origin='${pilot}',parentTab=window.opener;
 if(!parentTab)location.replace('${home}');
 else {
   const timer=setTimeout(()=>location.replace('${home}'),45000);
   async function receive(e){
     if(e.origin!==origin||e.source!==parentTab||e.data?.type!=='forge-launch')return;
     removeEventListener('message',receive);
     try{
       const r=await fetch('/api/enter',{referrerPolicy:'same-origin',method:'POST',headers:{Authorization:'Bearer '+e.data.code}});
       if(!r.ok)throw Error();
       parentTab.postMessage('forge-opened',origin);
       window.opener=null;location.replace('/studio');
     }catch{
       parentTab.postMessage('forge-denied',origin);
       document.getElementById('msg').textContent='Launch expired. Open the editor again from ClipPilot.';
     }finally{clearTimeout(timer);}
   }
   addEventListener('message',receive);parentTab.postMessage('forge-ready',origin);
 }
 </script>`;
 return new Response(html,{headers:{...noStore,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; style-src 'unsafe-inline'; connect-src 'self'; script-src 'nonce-"+nonce+"'"}});
}

async function verify(env,path,key){
 try{
   const response=await env.CLIPPILOT.fetch(new Request(pilot+'/api/frameforge/'+path,{
     method:'POST',headers:{Authorization:'Bearer '+key},redirect:'manual'
   }));
   if(response.status===401)return null;
   if(!response.ok)throw Error();
   return await response.json();
 }catch{return false;}
}
export async function gate(request,env){
 const url=new URL(request.url),p=url.pathname;
 if(p==='/enter')return entry();
 if(p==='/api/enter'){
   if(request.method!=='POST'||request.headers.get('Origin')!==url.origin)return fail(403);
   const code=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1];
   if(!code)return fail(401);
   const result=await verify(env,'exchange',code);
   if(!/^[a-f0-9-]{72}$/.test(result?.grant))return fail(result===false?503:401);
   return new Response(null,{status:204,headers:{...noStore,'Set-Cookie':cookie+'='+result.grant+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=28800'}});
 }
 const editor=p==='/studio';
 if(!editor&&!p.startsWith('/api/')&&!p.startsWith('/assets/')&&!p.startsWith('/onnx/'))return back();
 const key=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-ff_launch=([a-f0-9-]{72})(?:;|$)/)?.[1];
 const access=key?await verify(env,'check',key):null;
 if(!/^[a-f0-9]{64}$/.test(access?.scope))return editor?back():fail(access===false?503:401);
 if(p==='/api/session')return Response.json({scope:access.scope},{headers:noStore});
 if(p.startsWith('/api/models/'))return null;
 const asset=await env.ASSETS.fetch(editor?new Request(url.origin+'/',request):request);
 const response=new Response(asset.body,asset);
 response.headers.set('Cache-Control','private, no-store');
 return response;
}
