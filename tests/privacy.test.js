import test from 'node:test';
import assert from 'node:assert/strict';
import {timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {clearProjects,draftKey,storyPrefix,projectStore,temporaryStore,revisionKey} from '../src/privacy.js';
import {transferGate,transferPayload,target,timeout} from '../src/transfer.js';
import worker,{authorized} from '../worker/index.js';

class Storage{
 getItem(key){return this[key]??null;}
 setItem(key,value){this[key]=value;}
 removeItem(key){delete this[key];}
}
test('temporary work is isolated and a fresh session starts empty',()=>{
 const a=temporaryStore(),b=temporaryStore();
 for(const key of [draftKey,storyPrefix+'Example','ff-sets-7','ff-looks-7']){
   a.setItem(key,'sample');assert.equal(b.getItem(key),null);
 }
 assert.deepEqual(a.names(),['Example']);assert.deepEqual(b.names(),[]);
});
test('clearing just a draft preserves named saves and blocks stale writes',()=>{
 const s=new Storage(),tab=projectStore(s);
 tab.setItem(draftKey,'draft');tab.setItem(storyPrefix+'One','story');
 clearProjects(s);
 assert.equal(s.getItem(draftKey),null);
 assert.deepEqual(projectStore(s).names(),['One']);
 assert.throws(()=>tab.setItem(draftKey,'old timer'));
 assert.equal(s.getItem(draftKey),null);
});
test('clear all removes only FrameForge project data',()=>{
 const s=new Storage();
 for(const k of [draftKey,storyPrefix+'A',storyPrefix+'B','ff-sets-7','ff-looks-7','other'])s.setItem(k,'sample');
 clearProjects(s,true);
 assert.deepEqual(Object.keys(s).sort(),[revisionKey,'other']);
 assert.equal(s.other,'sample');
});
test('storage failures do not report success',()=>{
 const s=new Storage();s.setItem(draftKey,'saved');s.removeItem=()=>{};
 assert.throws(()=>clearProjects(s,true));
});
test('transfer requires the selected tab, exact origin and matching request',()=>{
 const win={},gate=transferGate(win,'sample',0);
 const ready={origin:target,source:win,data:{type:'cp-ready',nonce:'sample'}};
 for(const patch of [{source:{}},{origin:'https://example.invalid'},{data:{type:'cp-ready',nonce:'different'}}]){
   assert.equal(gate({...ready,...patch},1),undefined);
 }
 const ack={...ready,data:{type:'cp-received',nonce:'sample'}};
 assert.equal(gate(ack,2),undefined);
 assert.equal(gate(ready,3),'send');assert.equal(gate(ready,4),undefined);
 assert.equal(gate(ack,5),'received');assert.equal(gate(ack,6),undefined);
 assert.equal(transferGate(win,'sample',0)(ready,timeout),undefined);
});
test('video-only is the default and metadata requires explicit consent',()=>{
 const info={cues:[],title:'Example'};
 for(const ext of ['mp4','webm']){
   const file={info,blob:new Blob(['media']),name:'clip.'+ext};
   const videoOnly=transferPayload(file,'sample');
   assert.equal(videoOnly.info,null);assert.equal(videoOnly.video.name,'frameforge-video.'+ext);
   assert.equal(transferPayload(file,'sample',true).info,info);
 }
});
const req=(path,options)=>new Request('https://example.invalid'+path,options);
test('unknown API requests never fall through to the public site',async()=>{
 const result=await worker.fetch(req('/api/example'),{});
 assert.equal(result.status,404);assert.equal(result.headers.get('cache-control'),'no-store');
});
test('cloud narration remains off by default and unconfigured calls stay denied',async()=>{
 const input=req('/api/tts',{method:'POST'});
 assert.equal((await worker.fetch(input,{})).status,503);
 assert.equal((await worker.fetch(input,{ENABLE_CLOUD_TTS:'true'})).status,401);
});
test('service credential comparison accepts only the configured secret',()=>{
 const sample=crypto.randomUUID(),env={TTS_SERVICE_TOKEN:sample};
 const request=token=>req('/api/tts',{headers:{Authorization:'Bearer '+token}});
 assert.equal(authorized(request(sample),env,timingSafeEqual),true);
 assert.equal(authorized(request(crypto.randomUUID()),env,timingSafeEqual),false);
 assert.equal(authorized(request(sample),{},timingSafeEqual),false);
});
test('model route serves only approved public assets, errors omit request data',async()=>{
 const result=await worker.fetch(req('/api/models/example'),{});
 assert.equal(result.status,404);assert.deepEqual(await result.json(),{error:'Unknown model asset'});
 assert.equal((await worker.fetch(req('/api/models/example',{method:'POST'}),{})).status,405);
});
test('static policy preserves browser media and prevents framing',()=>{
 const headers=readFileSync(new URL('../public/_headers',import.meta.url),'utf8');
 for(const policy of ["frame-ancestors 'none'","object-src 'none'","media-src 'self' blob:","'wasm-unsafe-eval'",'Referrer-Policy: no-referrer','X-Content-Type-Options: nosniff'])assert.ok(headers.includes(policy));
});
