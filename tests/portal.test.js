import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {accountStorage,projectStore,draftKey} from '../src/privacy.js';

test('FrameForge requires a current ClipPilot grant for the editor and assets',async()=>{
 const origin='https://studio.test',grant='a'.repeat(72),scope='f'.repeat(64);
 let valid=true;
 const env={CLIPPILOT:{async fetch(req){
   if(!valid)return new Response(null,{status:401});
   if(req.url.endsWith('/exchange'))return Response.json({grant});
   assert.equal(req.headers.get('Authorization'),'Bearer '+grant);
   return Response.json({scope});
 }},ASSETS:{fetch:req=>new Response(new URL(req.url).pathname)}};
 const request=(path,options)=>worker.fetch(new Request(origin+path,options),env);
 for(const path of ['/','/studio','/index.html','/?v=15']){
   assert.equal((await request(path)).headers.get('Location'),'https://clippilot.ameysuryavanshi108.workers.dev/#frameforge');
 }
 for(const path of ['/assets/main.js','/api/session','/api/models/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/config.json'])assert.equal((await request(path)).status,401);
 const post={method:'POST',headers:{Authorization:'Bearer '+'b'.repeat(72)}};
 assert.equal((await request('/api/enter',post)).status,403);
 post.headers.Origin=origin;
 const cookie=(await request('/api/enter',post)).headers.get('Set-Cookie');
 assert.match(cookie,/Secure; HttpOnly; SameSite=Lax/);
 const auth={headers:{Cookie:cookie.split(';')[0]}};
 assert.equal(await (await request('/studio',auth)).text(),'/');
 assert.equal((await (await request('/api/session',auth)).json()).scope,scope);
 valid=false;
 assert.equal((await request('/studio',auth)).status,302);
 assert.equal((await request('/assets/main.js',auth)).status,401);
});
test('standalone projects need consent and one account cannot clear another',()=>{
 const s=new class{getItem(k){return this[k]??null}setItem(k,v){this[k]=v}removeItem(k){delete this[k]}};
 s.setItem(draftKey,'legacy');
 const first=projectStore(accountStorage(s,'a'.repeat(64),()=>false));
 assert.equal(first.getItem(draftKey),null);
 first.setItem(draftKey,'private');
 const second=projectStore(accountStorage(s,'b'.repeat(64),()=>true));
 assert.equal(second.getItem(draftKey),'legacy');
 second.clear(true);assert.equal(first.getItem(draftKey),'private');
});
