export const VARIANTS = 4;

export function layoutRows(words) {
  const size = w => [...w.text].length;
  const hero = words.length > 2 ? words.reduce((a, b) => size(b) > size(a) ? b : a) : null;
  const rows = [];
  let row = [], chars = 0;
  const flush = () => { if (row.length) rows.push(row); row = []; chars = 0; };
  for (const w of words) {
    if (w === hero) { flush(); rows.push([{ ...w, hero: true }]); continue; }
    if (chars && chars + size(w) > 13) flush();
    row.push({ ...w, hero: false });
    chars += size(w) + 1;
  }
  flush();
  return rows;
}

// Pose of a word p (0 to 1) of the way through its entrance. x and y are in em.
export function wordPose(variant, p, i) {
  const left = (1 - p) ** 3, side = i % 2 ? 1 : -1;
  const from = [
    { z: 900 },                          // slams in from the camera
    { y: 0.8, rx: -100, z: -150 },       // flips up
    { x: side * 1.6, ry: side * 80, z: -250 }, // swings in from the side
    { z: -1400, rz: side * 14 }          // flies up from deep space
  ][variant];
  const pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, o: Math.min(1, p * 2.5) };
  for (const key in from) pose[key] = from[key] * left || 0;
  return pose;
}
