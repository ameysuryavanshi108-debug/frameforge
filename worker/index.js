import {gate} from './gate.js';
const MODEL = "@cf/deepgram/aura-2-en";
const MAX_CHARACTERS = 4000;
const ALLOWED_SPEAKERS = new Set([
  "amalthea","andromeda","apollo","arcas","aries","asteria","athena","atlas",
  "aurora","callista","cora","cordelia","delia","draco","electra","harmonia",
  "helena","hera","hermes","hyperion","iris","janus","juno","jupiter","luna",
  "mars","minerva","neptune","odysseus","ophelia","orion","orpheus","pandora",
  "phoebe","pluto","saturn","thalia","theia","vesta","zeus"
]);

// Local narration needs only public model assets. Cloud synthesis is a separate
// server-to-server capability and stays off until both settings are present.
export function authorized(request,env,compare=crypto.subtle.timingSafeEqual?.bind(crypto.subtle)){
  const key=env.TTS_SERVICE_TOKEN;
  if(typeof key!=="string"||key.length<32||!compare)return false;
  const token=request.headers.get("authorization");
  if(!token||token.length!==key.length+7)return false;
  const encoder=new TextEncoder();
  const a=encoder.encode(token),b=encoder.encode("Bearer "+key);
  return a.length===b.length&&compare(a,b);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "x-content-type-options":"nosniff", "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/models/")) {
      if (request.method !== "GET" && request.method !== "HEAD") return json({error:"Method not allowed"},405);
      const path=url.pathname.slice("/api/models/".length);
      const match=path.match(/^(?:onnx-community|konecth)\/Kokoro-82M-v1\.0-ONNX\/resolve\/main\/(config\.json|tokenizer(?:_config)?\.json|onnx\/model(?:_quantized|_q4|_q8f16|_fp16|_q4f16)?\.onnx|voices\/af_(?:bella|heart)\.bin)$/);
      if(!match)return json({error:"Unknown model asset"},404);
      const blocked=await gate(request,env);
      if(blocked)return blocked;
      const asset=match[1];

      for(const owner of ["onnx-community","konecth"]){
        try{
          const upstream=await fetch("https://huggingface.co/"+owner+"/Kokoro-82M-v1.0-ONNX/resolve/main/"+asset,{method:request.method,redirect:"follow"});
          if(!upstream.ok)continue;
          const headers=new Headers();
          headers.set("content-type",asset.endsWith(".json")?"application/json":"application/octet-stream");
          headers.set("x-content-type-options","nosniff");
          headers.set("cache-control","private, max-age=86400");
          return new Response(upstream.body,{status:upstream.status,headers});
        }catch{continue;}
      }
      return json({error:"Model asset unavailable"},502);
    }
    if (url.pathname === "/api/tts") {
      if (env.ENABLE_CLOUD_TTS !== "true") return json({ error: "Cloud narration disabled; use local narration." }, 503);
      if(!authorized(request,env))return json({error:"Unauthorized"},401);
      if (request.method !== "POST") {
        return json({ error: "Use POST to generate narration." }, 405);
      }

      if (!env.AI) {
        return json({ error: "AI narration is not configured on this Worker yet." }, 503);
      }

      if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")
        return json({error:"Expected JSON"},415);
      const size=Number(request.headers.get("content-length"));
      if(!Number.isSafeInteger(size)||size<1||size>32768)return json({error:"Expected a bounded request body"},413);
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Request body must be valid JSON." }, 400);
      }

      const text = typeof body?.text === "string" ? body.text.trim() : "";
      const speaker = typeof body?.speaker === "string" ? body.speaker.toLowerCase() : "luna";

      if (!text) return json({ error: "Enter a script before generating narration." }, 400);
      if (text.length > MAX_CHARACTERS) {
        return json({ error: `Narration is limited to ${MAX_CHARACTERS} characters per generation.` }, 413);
      }
      if (!ALLOWED_SPEAKERS.has(speaker)) {
        return json({ error: "That voice is not available." }, 400);
      }

      try {
        const audio = await env.AI.run(MODEL, {
          text,
          speaker,
          encoding: "mp3"
        });
        if (!audio) return json({ error: "The voice service returned no audio." }, 502);
        return new Response(audio, {
          headers: {
            "content-type": "audio/mpeg",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff"
          }
        });
      } catch {
        return json({error:"Narration generation failed."},502);
      }
    }
    if(["/api/session","/api/enter"].includes(url.pathname))return gate(request,env);
    if(url.pathname==="/api"||url.pathname.startsWith("/api/"))
      return json({error:"Unknown API route"},404);

    return gate(request,env);
  }
};
