import { createSmoke } from './smoke.js';
import { layoutRows, wordPose, VARIANTS } from './lib/layout.js';
import { createMixer } from './lib/effects.js';

const DEPTH = 4;
const mix = (a, b, t) => a + (b - a) * t;
const hsl = (h, s, l) => {
  const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
};

export function createRenderer(canvas, stage) {
  const smoke = createSmoke(canvas);
  let hue = 205, target = 205, changed = 0, beats = 0, hit = 0, glow = 0, wash = 0, power = 0.3;
  let flow = 0, last = 0, current = null, leaving = null;
  let next = null, drawn = 0, dropped = -1e9, count = 0;
  const mixer = createMixer();
  const drops = Array.from({ length: 4 }, () => ({ x: 0, y: 0, born: -1e9 }));

  function makeWord(word) {
    const el = document.createElement('span');
    el.className = word.hero ? 'word hero' : 'word';
    // Stacked copies behind the face give each word real thickness.
    for (let d = DEPTH; d >= 0; d--) {
      const layer = document.createElement('span');
      layer.textContent = word.text;
      layer.className = d ? 'side' : 'face';
      if (d) {
        layer.style.transform = `translateZ(${-d * 0.026}em)`;
        layer.style.setProperty('--shade', `${26 - d * 3}%`);
      }
      el.append(layer);
    }
    return el;
  }

  function build(line, index, scale) {
    const el = document.createElement('div');
    el.className = `line ${['centre', 'left', 'centre', 'stagger', 'right'][index % 5]}`;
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
    if (current && (current.line !== shown || current.scale !== s.scale + s.font)) {
      drop(leaving);
      leaving = current.line !== shown ? { ...current, left: now } : (drop(current), null);
      current = null;
    }
    if (shown && !current) current = build(shown, s.index, s.scale + s.font);

    if (leaving) {
      const p = (now - leaving.left) / 500;
      if (p >= 1) { drop(leaving); leaving = null; }
      else {
        // Old lines leave quietly: forward, upward or falling back.
        const e = p * p;
        const move = [`translateZ(${e * 220}px)`, `translateY(${-e * 130}px) rotateX(${e * 25}deg)`, `translateZ(${-e * 420}px) rotateX(${-e * 20}deg)`][leaving.index % 3];
        leaving.el.style.transform = `translate(-50%,-50%) ${move} scale(${leaving.fit})`;
        leaving.el.style.setProperty('--o', Math.max(0, 1 - p * 2.2));
      }
    }

    if (current) {
      const W = stage.clientWidth, H = stage.clientHeight;
      if (current.W !== W || current.H !== H) {
        current.W = W; current.H = H;
        current.el.style.fontSize = `${Math.min(W / 16, H / 9) * (s.scale || 1) * (s.font === 'cinematic' ? 1.3 : 1)}px`;
        current.fit = Math.min(1, W * 0.78 / current.el.offsetWidth, H * 0.56 / current.el.offsetHeight);
      }
      const variant = current.index % VARIANTS, side = current.index % 2 ? 1 : -1;
      const age = Math.max(0, s.time - current.line.start);
      // A gentle camera drift keeps the depth visible without distracting.
      const ry = side * (7 - Math.min(age, 4) * 2) + Math.sin(now / 2600) * 2.5;
      const rx = 3 + Math.sin(now / 3400) * 2;
      current.el.style.transform = `translate(-50%,-50%) translateZ(${Math.min(age, 5) * 6 + punch * 14}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${current.fit})`;
      current.el.style.setProperty('--o', 1);
      current.words.forEach((w, i) => {
        const p = Math.max(0, Math.min(1, (s.time - w.start) / 0.6));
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
      stage.dataset.font = s.font;
      const line = s.lines?.[s.index];
      const instrumental = !line || !line.words.length || s.time > line.words.at(-1).start + 6;
      if (s.beat && !calm && k) {
        hit = 1;
        // Cool, steady colour under lyrics; it travels further when there are none.
        if (now - changed >= 350) { beats++; target = instrumental ? (target + 29) % 360 : 195 + (beats % 4) * 9; changed = now; }
      }
      // Brightness rises over about 90 ms instead of jumping.
      hit *= Math.exp(-dt / 260);
      glow += (hit - glow) * Math.min(1, dt / (hit > glow ? 90 : 40));
      hue = (hue + (((target - hue + 540) % 360) - 180) * Math.min(1, dt / 350) + 360) % 360;
      wash = mix(wash, !calm && instrumental ? 1 : 0, Math.min(1, dt / 700));
      power = mix(power, calm || !k ? 0.28 : 0.55 + k * 0.45, Math.min(1, dt / 600));
      flow += dt / 1000 * (calm ? 0.2 : 0.55 + s.level * 0.8 * k);
      if (s.beat && !calm && k && now - dropped >= 350) {
        // Drops land around the sides so the lyrics stay clear.
        const side = count % 2 ? 1 : -1, d = drops[count % 4];
        Object.assign(d, { x: side * (0.3 + (count * 0.137) % 0.35), y: ((count * 0.291) % 0.7) - 0.35, born: now });
        count++; dropped = now;
      }
      const weights = mixer(s.background, now);
      // The background redraws at 30 frames a second to leave room for the audio.
      if (now - drawn >= 30) {
        drawn = now;
        smoke({
          flow, wash: wash * k, power: k ? power : 0, glow: glow * k, level: calm ? 0 : s.level,
          breath: 0.5 + 0.5 * Math.sin(now / 1100), tint: hsl(hue, 0.75, 0.62), mix: weights,
          drops: drops.flatMap(d => [d.x, d.y, Math.min(1, (now - d.born) / 1800)])
        });
      }
      const shade = String(Math.round(hue));
      if (stage.style.getPropertyValue('--hue') !== shade) stage.style.setProperty('--hue', shade);
      text(s, now, glow * k);
    }
  };
}
