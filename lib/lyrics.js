const NOISE = /\((?:[^()]*)\)|\[[^\]]*\]|【[^】]*】/g;
// Only strip labels that carry a qualifier, so "Video Games" or "Your Song" survive.
const TAGS = /\s+(official(\s+(music|lyric(al)?))?\s+(video|audio|song)|(full|lyric(al)?)\s+(video(\s+song)?|song|audio)|(with\s+)?lyrics)\s*$/i;
const FEAT = /\s+(ft\.?|feat\.?|featuring)\s.*$/i;

export function cleanTitle(title = '', channel = '', isMusic = false) {
  let t = title.replace(NOISE, ' ').split(/\s*[|｜]\s*/)[0];
  let artist = channel.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '');
  const parts = t.split(/\s+[-–—]\s+/);
  if (!isMusic && parts.length > 1) [artist, t] = parts;
  t = t.trim().replace(FEAT, '').replace(TAGS, '').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();
  return { artist: artist.replace(FEAT, '').trim(), track: t };
}

export function parseLRC(text = '') {
  const raw = [];
  for (const row of text.split('\n')) {
    const stamps = [...row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const words = row.replace(/\[[^\]]*\]|<[^>]*>/g, '').trim();
    for (const s of stamps) raw.push({ start: +s[1] * 60 + +s[2], text: words });
  }
  raw.sort((a, b) => a.start - b.start);
  return raw.map((line, i) => {
    const end = raw[i + 1]?.start ?? line.start + 5;
    const list = line.text.split(/\s+/).filter(Boolean);
    const total = list.reduce((n, w) => n + w.length + 1, 0);
    // Estimated timing: sung at roughly 12 characters a second, never past 85% of the line.
    const span = Math.min((end - line.start) * 0.85, total / 12 + 0.4);
    let used = 0;
    const words = list.map(w => {
      const start = line.start + span * used / total;
      used += w.length + 1;
      return { text: w, start };
    });
    return { start: line.start, end, text: line.text, words };
  });
}

export function lineAt(lines, t) {
  let lo = 0, hi = (lines?.length ?? 0) - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].start <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

export async function fetchLyrics({ artist, track, duration }, fetchFn = fetch) {
  if (!track) return null;
  const q = [track, artist].filter(Boolean).join(' ');
  // [query, how many seconds the length may differ]
  const tries = [[{ track_name: track, artist_name: artist || '' }, 45], [{ q }, 30], [{ q: track }, 6]];
  for (const [params, slack] of tries) {
    try {
      const res = await fetchFn('https://lrclib.net/api/search?' + new URLSearchParams(params));
      if (!res.ok) continue;
      const diff = r => duration ? Math.abs(r.duration - duration) : 0;
      // Without a known length, a title-only match is too risky.
      if (!duration && params.q === track && artist) continue;
      const best = (await res.json())
        .filter(r => r.syncedLyrics && diff(r) <= slack)
        .sort((a, b) => diff(a) - diff(b))[0];
      if (best) return parseLRC(best.syncedLyrics);
    } catch { return null; }
  }
  return null;
}
