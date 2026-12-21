import React, { useState, useRef, useEffect } from "react";
import {target,transferGate,transferPayload,timeout} from "./transfer.js";
export function exportInfo(timeline, burned) {
  let time = 0;
  const cues = timeline
    .map((s) => {
      const start = time;
      time += Number(s.duration);
      return {
        start: +start.toFixed(3),
        end: +time.toFixed(3),
        text: String(s.captionOverride ?? s.text ?? "").trim(),
      };
    })
    .filter((c) => c.text && c.end > c.start);
  return {
    burned: !!burned,
    cues,
    title: (cues[0]?.text || "FrameForge video").split("\n")[0].slice(0, 100),
  };
}
export function Send({ download }) {
  const [include, I] = useState(false),
    [status, S] = useState(""),
    [waiting, W] = useState(false),
    cleanup = useRef(null);
  useEffect(() => () => cleanup.current?.(), []);
  function send() {
    if(cleanup.current)return;
    const nonce = crypto.randomUUID();
    const win = window.open(target + "/#frameforge=" + nonce, "_blank");
    if (!win)
      return S(
        "Pop-up blocked. Save the video and import it in ClipPilot → FrameForge.",
      );
    W(true);
    S("Opening ClipPilot…");
    const gate=transferGate(win,nonce);
    let sent=false;
    const finish = (msg) => {
      cleanup.current?.();
      W(false);I(false);
      S(msg);
    };
    function receive(e) {
      const action=gate(e);
      if(action==="send"){
        sent=true;
        try {
          win.postMessage(transferPayload(download,nonce,include),target);
          S("Waiting for ClipPilot…");
        } catch {
          finish("Transfer failed. Use file import instead.");
        }
      } else if (action==="received")
        finish("Received in ClipPilot. Review and save the draft there.");
      else if (action==="failed")
        finish("Transfer failed. Use file import instead.");
    }
    window.addEventListener("message", receive);
    const timer = setTimeout(
      () =>
        finish(
          "No reply. Save the video and use ClipPilot’s FrameForge import.",
        ),
      timeout,
    );
    const closed=setInterval(()=>{
      if(win.closed)finish(sent?"Tab closed before confirmation. Check ClipPilot.":"Transfer cancelled.");
    },1000);
    cleanup.current = () => {
      clearInterval(closed);
      clearTimeout(timer);
      window.removeEventListener("message", receive);
      cleanup.current = null;
    };
  }
  return (
    <section style={{ display: "grid", gap: 10, margin: "14px 0" }}>
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          style={{ width: "auto" }}
          type="checkbox"
          disabled={waiting}
          checked={include}
          onChange={(e) => I(e.target.checked)}
        />
        Include scene text and subtitle timings
      </label>
      <small>{include?"Shares this video, title, caption text and timings.":"Shares only this video, including any visible captions and audio."}</small>
      <button
        className="btn secondary"
        type="button"
        disabled={waiting}
        onClick={send}
      >
        {waiting ? "Sending…" : "Send to ClipPilot"}
      </button>
      <small role="status">
        {status || "Opens the last export in a new tab for review."}
      </small>
    </section>
  );
}
