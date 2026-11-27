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
    const send = () => {
      const video = document.querySelector('video');
      const channel = document.querySelector('ytd-watch-metadata #channel-name a')?.textContent.trim();
      port.postMessage({
        type: 'state',
        title: meta?.title || document.title.replace(/^\(\d+\)\s*/, '').replace(/ - YouTube( Music)?$/, ''),
        artist: meta?.artist || channel || '',
        music: location.hostname === 'music.youtube.com',
        duration: Number.isFinite(video?.duration) ? video.duration : 0,
        time: video?.currentTime || 0,
        rate: video?.playbackRate || 1,
        playing: !!video && !video.paused && !video.ended,
        ad: !!document.querySelector('.ad-showing')
      });
    };
    const timer = setInterval(send, 250);
    port.onDisconnect.addListener(() => clearInterval(timer));
    send();
  });
}
