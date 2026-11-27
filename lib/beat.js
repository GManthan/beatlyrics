export function createBeatDetector() {
  let history = [], lastBeat = -Infinity, soundAt = null, level = 0, above = false;
  return {
    update(energy, now) {
      history = history.filter(h => now - h.t <= 1000);
      const avg = history.length ? history.reduce((s, h) => s + h.e, 0) / history.length : energy;
      const high = energy > 0.05 && energy > avg * 1.3 + 0.02;
      const beat = high && !above && history.length > 10 && now - lastBeat >= 250;
      above = high;
      if (beat) lastBeat = now;
      history.push({ t: now, e: energy });
      if (soundAt === null || energy >= 0.01) soundAt = now;
      level += (energy - level) * 0.15;
      return { beat, level, quiet: now - soundAt >= 2000 };
    }
  };
}
