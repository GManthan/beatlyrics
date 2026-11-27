# BeatLyrics: short design (approved 2026-11-28)

**Intent:** play a song on YouTube / YouTube Music in Chrome and see clean kinetic lyrics in a pop-out window.

## Approaches
- Separate popup window (picked): can go full screen, can move to a second monitor, not always on top.
- Document picture-in-picture: always on top, but no full screen, so rejected.

## Behaviour
- Click the extension icon on the song tab to open the window and share that tab's audio.
- Previous / current / next line; current line large, words appear one by one.
- Lyrics from LRCLIB. Word timing estimated when only line timing exists. Sync nudge. Manual song/artist search.
- F full screen. H hides controls. Controls auto-hide after 3 s; mouse movement restores them unless hidden with H.
- Beat (from tab audio, bass energy): line pulse, edge glow, inward ripple.
- Music without lyrics: colour washes on beat, stronger edges and ripples.
- Quiet or paused: effects fade to a dim background.
- Intensity Off / Soft (default) / Strong. Colour changes under 3 per second, smooth, no white strobe.
- Audio stays audible, is analysed locally, never recorded.

## Non-goals
Other sites, accounts, recording, publishing to the Web Store.
