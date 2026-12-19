import React, { useState, useRef, useEffect } from "react";
const target = "https://clippilot.ameysuryavanshi108.workers.dev";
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
    const nonce = crypto.randomUUID();
    const win = window.open(target + "/#frameforge=" + nonce, "_blank");
    if (!win)
      return S(
        "Pop-up blocked. Save the video and import it in ClipPilot → FrameForge.",
      );
    W(true);
    S("Opening ClipPilot…");
    let sent = false;
    const finish = (msg) => {
      cleanup.current?.();
      W(false);
      S(msg);
    };
    function receive(e) {
      if (e.origin !== target || e.source !== win || e.data?.nonce !== nonce)
        return;
      if (e.data.type === "cp-ready" && !sent) {
        sent = true;
        try {
          win.postMessage(
            {
              type: "ff-video",
              nonce,
              video: new File([download.blob], download.name, {
                type: download.name.endsWith(".mp4")
                  ? "video/mp4"
                  : "video/webm",
              }),
              info: include ? download.info : null,
            },
            target,
          );
          S("Waiting for ClipPilot…");
        } catch {
          finish("Transfer failed. Use file import instead.");
        }
      } else if (sent && e.data.type === "cp-received")
        finish("Received in ClipPilot. Review and save the draft there.");
      else if (e.data.type === "cp-error")
        finish("Transfer failed. Use file import instead.");
    }
    window.addEventListener("message", receive);
    const timer = setTimeout(
      () =>
        finish(
          "No reply. Save the video and use ClipPilot’s FrameForge import.",
        ),
      45000,
    );
    cleanup.current = () => {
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
