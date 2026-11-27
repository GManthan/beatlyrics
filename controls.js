// Applies a command from the lyrics window to the YouTube player.
globalThis.beatLyricsControl = (action, value, video, page) => {
  if (!video) return;
  const advert = !!page.querySelector('.ad-showing');
  const within = (n, max) => Math.max(0, Math.min(max, n));
  const press = selector => {
    const button = page.querySelector(selector);
    if (!button || button.style?.display === 'none') return false;
    button.click();
    return true;
  };
  if (action === 'toggle') video.paused ? video.play()?.catch(() => {}) : video.pause();
  if (action === 'volumeBy' || action === 'volumeTo') {
    video.volume = within(action === 'volumeTo' ? value : video.volume + value, 1);
    video.muted = false;
  }
  if (action === 'mute') video.muted = !video.muted;
  // Seeking and skipping are left alone while an advert plays.
  if (advert || !Number.isFinite(value ?? 0)) return;
  const end = Number.isFinite(video.duration) ? video.duration : Infinity;
  if (action === 'seekBy') video.currentTime = within(video.currentTime + value, end);
  if (action === 'seekTo') video.currentTime = within(value, end);
  if (action === 'next') press('ytmusic-player-bar .next-button') || press('.ytp-next-button');
  if (action === 'previous' && !(press('ytmusic-player-bar .previous-button') || press('.ytp-prev-button'))) video.currentTime = 0;
};
