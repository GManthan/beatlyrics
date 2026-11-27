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

function onState(next) {
  state = next; received = performance.now();
  const { reset, load: search } = track(next, received);
  if (reset) { request++; lines = null; status = 'Looking for lyrics…'; offset = 0; showOffset(); }
  if (!search) return;
  const query = cleanTitle(next.title, next.artist, next.music);
  $('artist').value = query.artist; $('track').value = query.track;
  $('song').textContent = [query.track, query.artist].filter(Boolean).join(' · ');
  load({ ...query, duration: next.duration });
}

function connect() {
  const port = chrome.tabs.connect(tabId, { name: 'beatlyrics' });
  port.onMessage.addListener(onState);
  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    state = { ...state, playing: false };
    problem = 'Song tab disconnected. Click the extension icon on that tab again.';
  });
}

async function capture() {
  const { id, error } = await chrome.runtime.sendMessage({ type: 'streamId', tabId });
  if (error || !id) throw new Error(error || 'no stream');
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: id } }
  });
  // A larger buffer resists crackling and gaps when the computer is busy.
  const audio = new AudioContext({ latencyHint: 'playback' });
  const source = audio.createMediaStreamSource(stream);
  source.connect(audio.destination); // capturing mutes the tab, so play it back
  const low = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 160 });
  const high = new BiquadFilterNode(audio, { type: 'highpass', frequency: 40 });
  bassNode = new AnalyserNode(audio, { fftSize: 1024 });
  fullNode = new AnalyserNode(audio, { fftSize: 1024 });
  source.connect(high).connect(low).connect(bassNode);
  source.connect(fullNode);
  const check = () => { $('enable').hidden = audio.state === 'running'; };
  audio.onstatechange = check;
  $('enable').onclick = () => audio.resume();
  audio.resume().catch(() => {});
  setTimeout(check, 500);
  stream.getAudioTracks()[0].onended = () => { problem = 'Audio stopped. Click the extension icon on the song tab again.'; };
}

const samples = new Float32Array(1024);
function loudness(node) {
  if (!node) return 0;
  node.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const v of samples) sum += v * v;
  return Math.min(1, Math.sqrt(sum / samples.length) * 2.5);
}

function frame(now) {
  const low = bass.update(loudness(bassNode), now), whole = all.update(loudness(fullNode), now);
  const elapsed = state.playing ? (now - received) / 1000 * (state.rate || 1) : 0;
  const time = state.time + elapsed - offset;
  renderer.draw({
    lines, index: lineAt(lines, time), time, beat: low.beat, level: low.level,
    quiet: whole.quiet, playing: state.playing, ad: state.ad, intensity: $('intensity').value, scale,
    background: $('background').value, font: $('font').value
  }, now);
  const text = problem || (state.ad ? 'Advert playing…' : status);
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
  if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === 'f') toggleFull();
  if (e.key.toLowerCase() === 'h') toggleHidden();
});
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
capture().catch(err => { problem = `Could not hear the tab (${err.message}). Close this window and click the icon again.`; });
