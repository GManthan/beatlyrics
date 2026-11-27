import { cleanTitle, fetchLyrics, lineAt } from './lib/lyrics.js';
import { createBeatDetector } from './lib/beat.js';
import { createRenderer } from './render.js';
import { createSongTracker } from './lib/song.js';

const $ = id => document.getElementById(id);
const tabId = Number(new URLSearchParams(location.search).get('tab'));
const renderer = createRenderer($('stage'), $('text'));
const bass = createBeatDetector(), all = createBeatDetector(), track = createSongTracker();
let state = { time: 0, playing: false }, received = 0, lines = null, request = 0;
let offset = 0, scale = 1, bassNode, fullNode, status = 'Connecting to the song tab…', problem = '';

try {
  const saved = JSON.parse(localStorage.getItem('beatlyrics') || '{}');
  scale = saved.scale || 1;
  for (const id of ['intensity', 'background', 'font']) if (saved[id]) $(id).value = saved[id];
} catch {}
const save = () => { try { localStorage.setItem('beatlyrics', JSON.stringify({ scale, intensity: $('intensity').value, background: $('background').value, font: $('font').value })); } catch {} };

async function load(query) {
  const mine = ++request;
  lines = null; status = 'Looking for lyrics…';
  const found = await fetchLyrics(query);
  if (mine !== request) return; // a newer song or search replaced this one
  lines = found?.length ? found : null;
  status = lines ? '' : 'No synced lyrics found. Move the mouse and search by artist and song.';
}

const clock = n => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const control = (action, value) => port?.postMessage({ type: 'control', action, value });
let seeking = false;

function showPlayback() {
  $('toggle').textContent = state.playing ? '⏸' : '▶';
  $('seek').max = state.duration || 1;
  if (!seeking) { $('seek').value = state.time; $('elapsed').textContent = clock(state.time); }
  $('total').textContent = clock(state.duration || 0);
  $('mute').textContent = state.volume ? '🔊' : '🔇';
  if (!$('volume').matches(':active')) $('volume').value = state.volume;
}

function onState(next) {
  state = next; received = performance.now();
  showPlayback();
  const { reset, load: search } = track(next, received);
  if (reset) { request++; lines = null; status = 'Looking for lyrics…'; offset = 0; showOffset(); }
  if (!search) return;
  const query = cleanTitle(next.title, next.artist, next.music);
  $('artist').value = query.artist; $('track').value = query.track;
  $('song').textContent = [query.track, query.artist].filter(Boolean).join(' · ');
  load({ ...query, duration: next.duration });
}

let port, heard = 0, asked = 0, beat = false, level = 0, quiet = true, soundProblem = '';

function onAudio(m, now) {
  const low = bass.update(m.low, now);
  heard = now; beat ||= low.beat; level = low.level; quiet = all.update(m.full, now).quiet;
  soundProblem = m.problem || '';
}

function connect() {
  port = chrome.tabs.connect(tabId, { name: 'beatlyrics' });
  port.onMessage.addListener(m => m.type === 'audio' ? onAudio(m, performance.now()) : onState(m));
  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    port = null;
    state = { ...state, playing: false };
    problem = 'Song tab disconnected. Click the extension icon on that tab again.';
  });
}

function frame(now) {
  if (port && now - asked >= 30) { asked = now; port.postMessage({ type: 'tick' }); }
  const elapsed = state.playing ? (now - received) / 1000 * (state.rate || 1) : 0;
  const time = state.time + elapsed - offset;
  renderer.draw({
    lines, index: lineAt(lines, time), time, beat, level,
    quiet: quiet || now - heard > 1000, playing: state.playing, ad: state.ad, intensity: $('intensity').value, scale,
    background: $('background').value, font: $('font').value
  }, now);
  beat = false;
  const text = problem || (state.ad ? 'Advert playing…' : status || soundProblem);
  if ($('message').textContent !== text) $('message').textContent = text;
  requestAnimationFrame(frame);
}

// Controls
let hiddenByKey = false, idle;
function setVisible(visible) {
  $('controls').classList.toggle('hidden', !visible);
  document.body.classList.toggle('idle', !visible);
}
function wake() {
  clearTimeout(idle);
  if (hiddenByKey) return;
  setVisible(true);
  idle = setTimeout(() => {
    if ($('controls').matches(':hover, :focus-within')) wake(); else setVisible(false);
  }, 3000);
}
function toggleHidden() {
  hiddenByKey = !hiddenByKey;
  document.activeElement?.blur();
  if (hiddenByKey) { clearTimeout(idle); setVisible(false); } else wake();
}
const toggleFull = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
const showOffset = () => { $('offset').textContent = `${offset > 0 ? '+' : ''}${offset.toFixed(2)}s`; };

addEventListener('mousemove', wake);
addEventListener('keydown', e => {
  if (e.target.matches('input:not([type=range]), select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const command = {
    ' ': ['toggle'], k: ['toggle'], m: ['mute'], n: ['next'], p: ['previous'],
    arrowleft: ['seekBy', -5], arrowright: ['seekBy', 5], arrowup: ['volumeBy', 0.05], arrowdown: ['volumeBy', -0.05]
  }[e.key.toLowerCase()];
  if (command) {
    e.preventDefault(); // stops a focused button or slider acting as well
    if (!e.repeat || command[0].endsWith('By')) { control(...command); wake(); }
    return;
  }
  if (e.key.toLowerCase() === 'f') toggleFull();
  if (e.key.toLowerCase() === 'h') toggleHidden();
});
// A focused button would otherwise also react when Space is released.
addEventListener('keyup', e => { if (e.key === ' ' && e.target.matches('button')) e.preventDefault(); });
$('toggle').onclick = () => control('toggle');
$('previous').onclick = () => control('previous');
$('next-song').onclick = () => control('next');
$('mute').onclick = () => control('mute');
$('volume').oninput = e => control('volumeTo', Number(e.target.value));
$('seek').oninput = e => { seeking = true; $('elapsed').textContent = clock(e.target.value); };
$('seek').onchange = e => { seeking = false; control('seekTo', Number(e.target.value)); e.target.blur(); };
$('volume').onchange = e => e.target.blur();
$('full').onclick = toggleFull;
$('hide').onclick = toggleHidden;
$('stage').ondblclick = toggleFull;
for (const id of ['intensity', 'background', 'font']) $(id).onchange = e => { save(); e.target.blur(); };
$('bigger').onclick = () => { scale = Math.min(1.8, scale + 0.1); save(); };
$('smaller').onclick = () => { scale = Math.max(0.5, scale - 0.1); save(); };
$('earlier').onclick = () => { offset -= 0.25; showOffset(); };
$('later').onclick = () => { offset += 0.25; showOffset(); };
$('search').onsubmit = e => {
  e.preventDefault();
  document.activeElement.blur();
  load({ artist: $('artist').value.trim(), track: $('track').value.trim(), duration: 0 });
};

wake();
// Wait for the bundled font so line widths are measured correctly.
await Promise.allSettled(['Cine', 'Elegant'].flatMap(f => ['A', 'क'].map(c => document.fonts.load(`80px ${f}`, c))));
requestAnimationFrame(frame);
connect();
