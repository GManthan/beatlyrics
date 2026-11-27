export const VARIANTS = 10;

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

// Where each entrance starts. x and y are in em, z in px, angles in degrees.
const ENTRANCES = [
  () => ({ y: 0.7 }),                                        // rise
  () => ({ z: 420 }),                                        // settle back from near the camera
  () => ({ y: 0.4, rx: -90, z: -80 }),                       // flip up
  side => ({ x: side * 1.4, ry: side * 55, z: -150 }),       // door swing
  () => ({ z: -900 }),                                       // approach from far away
  side => ({ x: side * 2.2 }),                               // slide from alternate sides
  () => ({ y: -0.9, rx: 50 }),                               // drop in
  side => ({ y: side * 0.5, rz: side * 12, z: -200 }),       // tilt together
  (side, i) => ({ y: 0.9 + i * 0.12, z: -320, rx: -35 }),    // staircase
  () => ({ x: -0.5, ry: -95 })                               // turn like a page
];

// Pose of a word p (0 to 1) of the way through its entrance.
export function wordPose(variant, p, i) {
  const left = (1 - p) ** 3;
  const from = ENTRANCES[variant](i % 2 ? 1 : -1, i);
  const pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, o: Math.min(1, p * 1.6) };
  for (const key in from) pose[key] = from[key] * left || 0;
  return pose;
}
