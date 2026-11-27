// Titles and lengths update at different moments, so search only once both have settled.
export function createSongTracker() {
  let key = '', seen = '', since = 0, searched = null, adAt = -Infinity;
  return (s, now) => {
    if (s.ad) { adAt = now; return { reset: false, load: false }; }
    const next = `${s.title}|${s.artist}`, reset = next !== key;
    if (reset) { key = next; searched = null; }
    const current = `${next}|${Math.round(s.duration)}`;
    if (current !== seen) { seen = current; since = now; }
    const load = s.duration > 0 && now - since >= 400 && now - adAt >= 1000 &&
      (searched === null || Math.abs(s.duration - searched) > 3);
    if (load) searched = s.duration;
    return { reset, load };
  };
}
