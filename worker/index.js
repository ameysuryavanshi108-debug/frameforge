const MODEL = "@cf/deepgram/aura-2-en";
const MAX_CHARACTERS = 4000;
const ALLOWED_SPEAKERS = new Set([
  "amalthea","andromeda","apollo","arcas","aries","asteria","athena","atlas",
  "aurora","callista","cora","cordelia","delia","draco","electra","harmonia",
  "helena","hera","hermes","hyperion","iris","janus","juno","jupiter","luna",
  "mars","minerva","neptune","odysseus","ophelia","orion","orpheus","pandora",
  "phoebe","pluto","saturn","thalia","theia","vesta","zeus"
]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/models/")) {
      if (request.method !== "GET" && request.method !== "HEAD") return json({error:"Method not allowed"},405);
      const path=url.pathname.slice("/api/models/".length);
      const match=path.match(/^(?:onnx-community|konecth)\/Kokoro-82M-v1\.0-ONNX\/resolve\/main\/(config\.json|tokenizer(?:_config)?\.json|onnx\/model(?:_quantized|_q4|_q8f16|_fp16|_q4f16)?\.onnx|voices\/af_(?:bella|heart)\.bin)$/);
      if(!match)return json({error:"Unknown model asset",path},404);
      const asset=match[1];
      const failures=[];
      for(const owner of ["onnx-community","konecth"]){
        try{
          const upstream=await fetch("https://huggingface.co/"+owner+"/Kokoro-82M-v1.0-ONNX/resolve/main/"+asset,{method:request.method,redirect:"follow"});
          if(!upstream.ok){failures.push(owner+": "+upstream.status);continue;}
          const headers=new Headers();
          headers.set("content-type",upstream.headers.get("content-type")||"application/octet-stream");
          headers.set("cache-control","public, max-age=86400");
          return new Response(upstream.body,{status:upstream.status,headers});
        }catch(e){failures.push(owner+": "+String(e.message));}
      }
      return json({error:"Model asset unavailable",asset,failures},502);
    }
    if (url.pathname === "/api/tts") {
      if (env.ENABLE_CLOUD_TTS !== "true") return json({ error: "Cloud narration disabled; use local narration." }, 503);
      if (request.method !== "POST") {
        return json({ error: "Use POST to generate narration." }, 405);
      }

      if (!env.AI) {
        return json({ error: "AI narration is not configured on this Worker yet." }, 503);
      }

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
      } catch (error) {
        return json({
          error: "Narration generation failed. Check Workers AI availability and usage limits.",
          detail: String(error?.message || error).slice(0, 240)
        }, 502);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
