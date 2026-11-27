# BeatLyrics

## Install
1. Unzip this folder somewhere you will keep it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `beatlyrics` folder (the one with `manifest.json`).
4. Pin BeatLyrics from the puzzle-piece menu.

## Use
Play a song on youtube.com or music.youtube.com, then click the BeatLyrics icon on that tab.
- **F** or double-click: full screen
- **H**: hide or show controls (they also hide after 3 seconds)
- **Sooner / Later**: fix lyric timing
- Wrong or missing lyrics: type artist and song, then **Search**

Turn off other lyric extensions on the tab while testing. Keep the window visible; Chrome pauses drawing in minimised windows.

Light is drawn with WebGL and text with CSS 3D. Fonts: Bebas Neue, Teko, Playfair Display and Tiro Devanagari Hindi (see the licence files in fonts/).

## Try these
1. A video titled "... (Official Video) | Label": lyrics still found.
2. Seek, pause, and skip to the next song: the window follows.
3. During an advert: calm screen.
4. A song with no lyrics: colours follow the beat and search is offered.
5. Sound keeps playing; closing the song tab shows a message.

## Privacy
Only the song title and artist go to lrclib.net. Audio is analysed on your laptop and not recorded.

Tests: `node --test`
