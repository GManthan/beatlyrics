# BeatLyrics

A Chrome extension that shows beat-reactive, kinetic lyrics for YouTube and YouTube Music in a pop-out window that can go full screen.

**Created by [Manthan Gourshete](https://github.com/GManthan)**

![BeatLyrics background styles and fonts, shown with test data](assets/preview.png)

## Features
- Synced lyrics from [LRCLIB](https://lrclib.net), with estimated word-by-word timing
- 3D text with ten entrance animations, in two font styles with English and Hindi support
- Beat-reactive backgrounds: smoke trails, ripples, waves, pulse, breathing and an auto mix
- Full screen, hideable controls, timing adjustment and manual song search
- Plain JavaScript, Web Audio, WebGL and CSS 3D, with no build step

## Install
1. Download this repository (**Code > Download ZIP**) and unzip it, or clone it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Pin BeatLyrics from the puzzle-piece menu.

## Use
Play a song on youtube.com or music.youtube.com, then click the BeatLyrics icon on that tab.
- **Space** or **K**: play or pause
- **Left / Right**: back or forward 5 seconds
- **Up / Down**: volume, **M**: mute
- **N / P**: next or previous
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
5. Sound plays exactly as without the extension; closing the song tab shows a message.

## Privacy
Only the song title and artist go to lrclib.net. Audio is analysed on your laptop and not recorded.

Tests: `node --test`
