export const EFFECTS = ['smoke', 'ripples', 'waves', 'pulse', 'breathe'];

// Returns one weight per effect, cross-fading over about 1.5 s when the choice changes.
export function createMixer() {
  let weights = null, last = 0, began = null;
  return (choice, now) => {
    began ??= now;
    const wanted = choice === 'auto' ? EFFECTS[Math.floor((now - began) / 18000) % EFFECTS.length] : choice;
    const step = (now - last) / 1500; last = now;
    weights = weights
      ? weights.map((w, i) => Math.max(0, Math.min(1, w + (EFFECTS[i] === wanted ? step : -step))))
      : EFFECTS.map(e => e === wanted ? 1 : 0);
    return [...weights];
  };
}
