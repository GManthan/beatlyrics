# BeatLyrics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Chrome extension that shows clean, beat-reactive kinetic lyrics in a full-screen-capable pop-out window.

**Architecture:** A content script reports song and playback state from the YouTube tab. The popup window captures that tab's audio, fetches lyrics from LRCLIB and draws everything. Pure logic lives in `lib/` and is tested in Node.

**Tech Stack:** Manifest V3, plain JavaScript modules, Canvas 2D, Web Audio, `node --test`. No dependencies, no build step.

**Spec:** `DESIGN.md`

## Global Constraints
- Sites: `www.youtube.com`, `music.youtube.com` only.
- Network: `lrclib.net` only. Audio is never recorded or sent.
- Keys: F full screen, H hide controls. Controls auto-hide after 3000 ms.
- Intensity: Off / Soft / Strong, default Soft.
- Colour changes at least 350 ms apart; no white strobe.

## Review Focus
1. Video titles with "(Official Video)", "| Label", "ft." should still find lyrics (Task 1).
2. Seek, pause or song change should update lines at once, and an old fetch must not overwrite the new song (Tasks 1, 3).
3. An advert playing should show the calm screen, not the song's lyrics (Task 3).
4. No lyrics found, or offline, should show beat visuals and manual search (Tasks 1, 4).
5. Tab audio stays audible; closing the source tab shows a message (Task 4).

## Files
`manifest.json`, `background.js`, `content.js`, `player.html`, `player.css`, `player.js`, `render.js`, `lib/lyrics.js`, `lib/beat.js`, `test/*.test.js`, `README.md`

### Task 1: Lyrics logic
**Files:** `lib/lyrics.js`, `test/lyrics.test.js`
**Produces:**
- `cleanTitle(title, channel) -> {artist, track}`
- `parseLRC(text) -> [{start, end, text, words:[{text,start}]}]` (seconds; word starts spread by word length)
- `lineAt(lines, t) -> index | -1`
- `fetchLyrics({artist, track, duration}, fetchFn) -> lines | null`

- [ ] Write failing tests: `cleanTitle("Arijit Singh - Kesariya (Official Video) | Sony","X")` gives `{artist:"Arijit Singh",track:"Kesariya"}`; two-line LRC gives correct starts, first `end` equals second `start`, words increase within the line; Devanagari words split on spaces; `lineAt` returns -1 before the first line and follows a backward seek; `fetchLyrics` returns null on a rejected fetch and picks the synced result closest in duration.
- [ ] Run `node --test`; expect FAIL.
- [ ] Implement using `https://lrclib.net/api/search`.
- [ ] Run `node --test`; expect PASS. Commit.

### Task 2: Beat logic
**Files:** `lib/beat.js`, `test/beat.test.js`
**Produces:** `createBeatDetector() -> {update(bassEnergy0to1, nowMs) -> {beat, level, quiet}}`
- [ ] Failing tests: a spike over the recent average gives `beat:true`; steady signal gives none; beats under 250 ms apart are ignored; 2 s of near silence gives `quiet:true`.
- [ ] Run, implement (rolling 1 s average and threshold), run, commit.

### Task 3: Tab connection
**Files:** `manifest.json`, `background.js`, `content.js`
**Produces:** message `{type:"state", title, artist, duration, time, playing, ad}` about 4 times a second over a port named `beatlyrics`.
- [ ] Permissions: `tabCapture`, `activeTab`, `scripting`; host `https://lrclib.net/*` and the two sites.
- [ ] Icon click opens a `popup` window and passes the tab ID and the stream ID from `chrome.tabCapture.getMediaStreamId`.
- [ ] Content script reads `navigator.mediaSession.metadata` with page-title fallback, the `video` element, and the `.ad-showing` class.
- [ ] Verify: `node --check` on scripts and manifest parses. Commit.

### Task 4: Player window
**Files:** `player.html`, `player.css`, `player.js`, `render.js`
**Consumes:** Tasks 1-3.
**Produces:** `createRenderer(canvas) -> {draw({lines,index,time,beat,level,quiet,playing,ad,intensity}, nowMs)}`
- [ ] Capture audio, connect to the analyser and to the speakers; bass band 40-160 Hz.
- [ ] Interpolate time between state messages; tag each fetch with a song key and drop stale results.
- [ ] Draw lines, edge glow, ripples, colour washes per `DESIGN.md`; wrap and shrink long lines.
- [ ] Controls: intensity, text size, sync ±0.25 s, full screen, search; show messages for no lyrics and lost tab.
- [ ] Verify in headless Chromium with a mock state: screenshot lyric, instrumental and no-lyrics screens. Commit.

### Task 5: Package
**Files:** `README.md`
- [ ] Load-unpacked steps and a manual test list covering the Review Focus.
- [ ] Run `node --test`, zip the folder. Commit.
