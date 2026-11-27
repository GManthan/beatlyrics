// Runs in the page itself, the only place the song metadata is readable.
if (!window.__beatLyricsPage) {
  window.__beatLyricsPage = true;
  setInterval(() => {
    const m = navigator.mediaSession?.metadata;
    window.postMessage({ beatLyricsMeta: m ? { title: m.title, artist: m.artist } : null }, location.origin);
  }, 500);
}
