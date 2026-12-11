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
