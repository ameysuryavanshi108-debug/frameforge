# FrameForge

A free-first React + Vite + Netlify MVP for turning Roblox story scripts into editable scenes, browser narration, and captioned visual previews.

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run dev`.

## Build
`npm run build`

## Deploy to Netlify
- Push this folder to a new GitHub repository and import it into Netlify, or drag the built `dist` folder into Netlify Drop.
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

## Current MVP limitations
- Scene splitting is local and rule-based; no paid AI API is required.
- Narration uses the browser Speech Synthesis API and is previewed separately.
- Export creates a silent WebM visual preview using canvas recording. It does not yet embed narration audio or export MP4.
- Browser speech voices and MediaRecorder support vary by device/browser. Desktop Chrome/Edge is recommended for testing.
- For production AI narration, image generation, MP4 rendering and storage, connect a provider API via Netlify Functions and store API keys as Netlify environment variables. Never put secrets in frontend code.

## ClipPilot integration
Export a video, then select Send to ClipPilot to open a new review tab. The transfer uses the completed file in memory. Scene text and subtitle timings are optional and default to off. Keep the export tab open until receipt. Save the draft inside ClipPilot. The normal video download remains available independently. If changing production domains, keep the origin in src/Send.jsx and ClipPilot bridge.js aligned.
