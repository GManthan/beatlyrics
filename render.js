import { createSmoke } from './smoke.js';
import { layoutRows, wordPose, VARIANTS } from './lib/layout.js';

const DEPTH = 12;
const mix = (a, b, t) => a + (b - a) * t;
const hsl = (h, s, l) => {
  const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};

export function createRenderer(canvas, stage) {
  const smoke = createSmoke(canvas);
  let hue = 28, target = 28, changed = 0, beats = 0, hit = 0, glow = 0, wash = 0, power = 0.3;
  let flow = 0, waveAt = -1e9, last = 0, sunX = 0.34, current = null, leaving = null;
  let next = null;

  function makeWord(word) {
    const el = document.createElement('span');
    el.className = word.hero ? 'word hero' : 'word';
    // Stacked copies behind the face give each word real thickness.
    for (let d = DEPTH; d >= 0; d--) {
      const layer = document.createElement('span');
      layer.textContent = word.text;
      layer.className = d ? 'side' : 'face';
      if (d) {
        layer.style.transform = `translateZ(${-d * 0.022}em)`;
        layer.style.setProperty('--shade', `${34 - d * 2}%`);
      }
      el.append(layer);
    }
    return el;
  }

  function build(line, index, scale) {
    const el = document.createElement('div');
    el.className = 'line';
    const words = [];
    for (const row of layoutRows(line.words)) {
      const r = document.createElement('div');
      r.className = 'row';
      for (const word of row) {
        const node = makeWord(word);
        words.push({ node, start: word.start });
        r.append(node);
      }
      el.append(r);
    }
    stage.append(el);
    return { el, words, line, index, scale, W: 0, H: 0, fit: 1 };
  }

  function drop(item) { item?.el.remove(); }

  function text(s, now, punch) {
    const line = !s.ad && s.lines?.[s.index];
    const shown = line && line.words.length && s.time < line.words.at(-1).start + 6 ? line : null;
    if (current && (current.line !== shown || current.scale !== s.scale)) {
      drop(leaving);
      leaving = current.line !== shown ? { ...current, left: now } : (drop(current), null);
      current = null;
    }
    if (shown && !current) current = build(shown, s.index, s.scale);

    if (leaving) {
      // The old line rushes past the camera.
      const p = (now - leaving.left) / 420;
      if (p >= 1) { drop(leaving); leaving = null; }
      else {
        leaving.el.style.transform = `translate(-50%,-50%) translateZ(${p * p * 700}px) rotateX(${p * 18}deg) scale(${leaving.fit})`;
        leaving.el.style.setProperty('--o', (1 - p) ** 2);
      }
    }

    if (current) {
      const W = stage.clientWidth, H = stage.clientHeight;
      if (current.W !== W || current.H !== H) {
        current.W = W; current.H = H;
        current.el.style.fontSize = `${Math.min(W / 13, H / 7.5) * (s.scale || 1)}px`;
        current.fit = Math.min(1, W * 0.8 / current.el.offsetWidth, H * 0.56 / current.el.offsetHeight);
      }
      const variant = current.index % VARIANTS, side = current.index % 2 ? 1 : -1;
      const age = Math.max(0, s.time - current.line.start);
      // A slow camera orbit keeps the depth visible.
      const ry = side * (16 - Math.min(age, 4) * 5) + Math.sin(now / 1900) * 5;
      const rx = 7 + Math.sin(now / 2600) * 4;
      current.el.style.transform = `translate(-50%,-50%) translateZ(${Math.min(age, 5) * 14 + punch * 70}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${current.fit})`;
      current.el.style.setProperty('--o', 1);
      current.words.forEach((w, i) => {
        const p = Math.max(0, Math.min(1, (s.time - w.start) / 0.45));
        const q = wordPose(variant, p, i);
        w.node.style.transform = `translate3d(${q.x}em,${q.y}em,${q.z}px) rotateX(${q.rx}deg) rotateY(${q.ry}deg) rotateZ(${q.rz}deg)`;
        w.node.style.setProperty('--w', q.o);
      });
    }

    const upcoming = (!s.ad && s.lines?.[s.index + 1]?.text) || '';
    if (!next) { next = document.createElement('p'); next.id = 'next'; stage.append(next); }
    if (next.textContent !== upcoming) next.textContent = upcoming;
  }

  return {
    draw(s, now) {
      const dt = Math.min(100, now - last); last = now;
      const k = { off: 0, soft: 0.65, strong: 1 }[s.intensity] ?? 0.65;
      const calm = !s.playing || s.ad || s.quiet;
      const line = s.lines?.[s.index];
      const instrumental = !line || !line.words.length || s.time > line.words.at(-1).start + 6;
      if (s.beat && !calm && k) {
        hit = 1;
        if (now - waveAt >= 350) waveAt = now;
        // Warm sunlight under lyrics; colours move on the beat when there are none.
        if (now - changed >= 350) { beats++; target = instrumental ? (target + 47) % 360 : 18 + (beats % 3) * 10; changed = now; }
      }
      // Brightness rises over about 90 ms instead of jumping.
      hit *= Math.exp(-dt / 260);
      glow += (hit - glow) * Math.min(1, dt / (hit > glow ? 90 : 40));
      hue = (hue + (((target - hue + 540) % 360) - 180) * Math.min(1, dt / 350) + 360) % 360;
      wash = mix(wash, !calm && instrumental ? 1 : 0, Math.min(1, dt / 700));
      power = mix(power, calm || !k ? 0.28 : 0.55 + k * 0.45, Math.min(1, dt / 600));
      flow += dt / 1000 * (calm ? 0.25 : 0.7 + s.level * 1.6 * k);
      // The sun sits off to the side behind lyrics and drifts to centre when there are none.
      sunX = mix(sunX, instrumental ? 0 : 0.34, Math.min(1, dt / 1200));
      smoke({
        flow, wash: wash * k, power: k ? power : 0, glow: glow * k,
        wave: Math.min(1, (now - waveAt) / 1100), tint: hsl(hue, 0.9, 0.58),
        sun: [sunX, 0.2 - wash * 0.14]
      });
      stage.style.setProperty('--hue', Math.round(hue));
      stage.style.setProperty('--glow', (glow * k).toFixed(3));
      text(s, now, glow * k);
    }
  };
}
