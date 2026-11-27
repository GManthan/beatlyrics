const FONT = '"Segoe UI", "Nirmala UI", system-ui, sans-serif';

export function createRenderer(canvas) {
  const c = canvas.getContext('2d');
  let hue = 250, target = 250, changed = 0, pulse = 0, glow = 0, hit = 0, wash = 0, ripples = [], last = 0;

  function wrap(words, size, max) {
    c.font = `800 ${size}px ${FONT}`;
    const space = c.measureText(' ').width, rows = [[]];
    let width = 0;
    for (const w of words) {
      const wd = c.measureText(w.text).width;
      if (width && width + space + wd > max) { rows.push([]); width = 0; }
      rows.at(-1).push({ ...w, width: wd, x: width ? width + space : 0 });
      width += (width ? space : 0) + wd;
    }
    return rows;
  }

  function side(text, y, size, W) {
    if (!text) return;
    c.font = `600 ${size}px ${FONT}`;
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.textAlign = 'center';
    c.fillText(text, W / 2, y, W * 0.85);
  }

  return {
    draw(s, now) {
      const dpr = devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dt = Math.min(100, now - last); last = now;
      const k = { off: 0, soft: 0.55, strong: 1 }[s.intensity] ?? 0.55;
      const calm = !s.playing || s.ad || s.quiet;
      const line = s.lines?.[s.index];
      const sung = line?.words.at(-1)?.start ?? 0;
      const instrumental = !s.lines || !line || !line.words.length || s.time > sung + 6;
      const showText = !s.ad && !!s.lines;

      if (s.beat && !calm && k) {
        hit = 1;
        ripples.push({ born: now });
        if (now - changed >= 350) { target = (target + 47) % 360; changed = now; }
      }
      // Brightness rises over about 90 ms instead of jumping.
      hit *= Math.exp(-dt / 260);
      glow += (hit - glow) * Math.min(1, dt / (hit > glow ? 90 : 40));
      pulse = glow * glow;
      // Colour eases toward its target, so it never snaps or strobes.
      hue = (hue + (((target - hue + 540) % 360) - 180) * Math.min(1, dt / 250) + 360) % 360;
      wash += ((!calm && instrumental ? 1 : 0) - wash) * Math.min(1, dt / 500);

      c.fillStyle = '#07070b'; c.fillRect(0, 0, W, H);
      const energy = calm ? 0 : k;

      if (energy) {
        const strength = energy * (0.06 + wash * (0.22 + glow * 0.18 + s.level * 0.15));
        for (const [x, y, shift] of [[0.2, 0.3, 0], [0.8, 0.7, 120]]) {
          const g = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, Math.max(W, H) * 0.7);
          g.addColorStop(0, `hsla(${(hue + shift) % 360},85%,50%,${strength})`);
          g.addColorStop(1, 'hsla(0,0%,0%,0)');
          c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
        const edge = Math.min(W, H) * (0.12 + wash * 0.08);
        const a = energy * (0.12 + glow * (0.45 + wash * 0.3));
        for (const [x0, y0, x1, y1] of [[0, 0, 0, edge], [0, H, 0, H - edge], [0, 0, edge, 0], [W, 0, W - edge, 0]]) {
          const g = c.createLinearGradient(x0, y0, x1, y1);
          g.addColorStop(0, `hsla(${hue},95%,60%,${a})`);
          g.addColorStop(1, `hsla(${hue},95%,60%,0)`);
          c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
      }

      ripples = ripples.filter(r => now - r.born < 900);
      if (energy) for (const r of ripples) {
        // Rings start at the border and travel inward.
        const p = (now - r.born) / 900, inset = p * Math.min(W, H) * (0.2 + wash * 0.2);
        c.strokeStyle = `hsla(${hue},95%,70%,${(1 - p) * energy * (0.3 + wash * 0.35)})`;
        c.lineWidth = 2 + (1 - p) * 4;
        c.beginPath(); c.roundRect(inset, inset, W - inset * 2, H - inset * 2, 40 + inset / 2); c.stroke();
      }

      if (!showText) return;
      c.textBaseline = 'middle';
      const base = Math.min(W / 13, H / 8) * (s.scale || 1);
      const words = line?.words ?? [];
      let size = base, rows = wrap(words, size, W * 0.82);
      while (size > 14 && (rows.length > 3 || rows.some(r => r.at(-1) && r.at(-1).x + r.at(-1).width > W * 0.86))) {
        size *= 0.9; rows = wrap(words, size, W * 0.82);
      }
      const height = size * 1.22, block = Math.max(1, rows.length) * height;
      side(s.lines[s.index - 1]?.text, H / 2 - block / 2 - base * 0.7, base * 0.42, W);
      side(s.lines[s.index + 1]?.text, H / 2 + block / 2 + base * 0.7, base * 0.42, W);
      if (!words.length) { side('♪', H / 2, base, W); return; }

      c.save();
      c.translate(W / 2, H / 2);
      const zoom = 1 + pulse * 0.07 * energy;
      c.scale(zoom, zoom);
      c.font = `800 ${size}px ${FONT}`;
      c.textAlign = 'left';
      c.shadowColor = energy ? `hsla(${hue},95%,60%,.8)` : 'transparent';
      c.shadowBlur = pulse * 30 * energy;
      rows.forEach((row, i) => {
        const width = row.at(-1).x + row.at(-1).width;
        for (const w of row) {
          const p = Math.max(0, Math.min(1, (s.time - w.start) / 0.28));
          if (!p) continue;
          const ease = 1 - (1 - p) ** 3;
          c.fillStyle = `rgba(255,255,255,${ease})`;
          c.fillText(w.text, w.x - width / 2, (i - (rows.length - 1) / 2) * height + (1 - ease) * size * 0.45);
        }
      });
      c.restore();
    }
  };
}
