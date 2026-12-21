# FrameForge V13.2 privacy and release checks

## On shared devices

Open Privacy before typing a script. Start temporary session opens a blank editor and keeps new stories, looks and locations in memory. Reloading clears this work. End temporary session returns to the previous browser workspace. Switching sessions also drops the current audio attachment and rendered video. Download anything you need before switching.

Normal saves belong to this browser profile. Anyone with access to the profile can reopen them. Use a separate browser or operating-system profile for each person who needs independent access. Temporary mode does not lock, encrypt or delete older projects.

Clear working draft removes the autosave. Clear all local projects also removes named stories, outfits and locations. Both operations reset other active V13.2 local editors on the same origin. Close older tabs before clearing data. Deletion removes application records from browser storage. It cannot guarantee physical erasure or remove browser backups, downloaded files, cached models or copies already shared.

Discard render releases the last export and its temporary playback URL. ClipPilot receives a file only after Send to ClipPilot. The separate caption and timing option starts off and resets after the transfer. The video itself can contain text and audio even when the option is off.

## Deployment

The web editor renders and synthesizes neural audio on the device. It requests public model assets through the Worker. Browser speech previews may use the selected system voice service. The UI loads Google Fonts.

Leave cloud narration disabled for the free local workflow. The optional server-only synthesis API requires ENABLE_CLOUD_TTS set to true and a separate high-entropy TTS_SERVICE_TOKEN Worker secret of at least 32 characters. Existing server integrations must supply that bearer credential. Do not embed it in browser code. Only enable this service after reviewing provider usage limits. No cloud synthesis credentials are required for the editor.

## Release checks

Run npm test on Node 22 or newer. npm run build also executes the privacy suite before bundling. Use synthetic projects in isolated browser profiles to check the following.

- Reload a temporary session and confirm the earlier normal draft is unchanged.
- Clear one draft and confirm a named copy remains. Clear all and confirm another tab cannot repopulate the draft.
- Preview and discard a render. Verify that cancelling retains playback and that confirming removes it.
- Transfer a video to ClipPilot with and without caption consent. Check subtitle availability and draft saving separately.
- Verify that the deployed HTML uses the intended response headers and that local narration and exports still work.

These checks cover the local editor. Account, administrator, database and organization permissions need separate tests if those features are introduced.
