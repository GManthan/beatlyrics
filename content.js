// After an extension reload the old copy is dead, so replace it rather than skip.
if (!window.__beatLyricsAlive?.()) {
  const runtime = chrome.runtime;
  window.__beatLyricsAlive = () => !!runtime.id;
  let meta = null;
  addEventListener('message', e => {
    if (e.source === window && e.data && 'beatLyricsMeta' in e.data) meta = e.data.beatLyricsMeta;
  });
  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== 'beatlyrics') return;
    const player = () => document.querySelector('#movie_player video.html5-main-video') || document.querySelector('video');
    const ears = globalThis.beatLyricsEars();
    // The window asks for levels, so a hidden YouTube tab's slowed timers don't matter.
    port.onMessage.addListener(m => {
      if (m.type === 'tick') port.postMessage({ type: 'audio', ...ears.read(player()) });
      if (m.type === 'control') { globalThis.beatLyricsControl(m.action, m.value, player(), document); send(); }
    });
    const send = () => {
      const video = player();
      const channel = document.querySelector('ytd-watch-metadata #channel-name a')?.textContent.trim();
      port.postMessage({
        type: 'state',
        title: meta?.title || document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube( Music)?$/, ''),
        artist: meta?.artist || channel || '',
        music: location.hostname === 'music.youtube.com',
        duration: Number.isFinite(video?.duration) ? video.duration : 0,
        time: video?.currentTime || 0,
        rate: video?.playbackRate || 1,
        volume: video ? (video.muted ? 0 : video.volume) : 1,
        playing: !!video && !video.paused && !video.ended,
        ad: !!document.querySelector('.ad-showing')
      });
    };
    const timer = setInterval(send, 250);
    port.onDisconnect.addListener(() => { clearInterval(timer); ears.close(); });
    send();
  });
}
