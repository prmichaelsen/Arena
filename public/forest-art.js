// The forest's pictures and shapes, all made here: nothing is downloaded. forest.js plants them.
import * as THREE from 'three';

let seed = 1; export const dice = (from) => { seed = from; }; // the same forest for everyone, whatever else uses chance
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const some = (a, b) => a + (b - a) * rnd();

// ---------- pictures ----------
const drawn = new Map(); // each is drawn once and kept
export function picture(name, w, h, paint, still) {
  if (drawn.has(name)) return drawn.get(name);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const before = seed; seed = name.length * 7919 + w;
  paint(c.getContext('2d'), w, h); seed = before;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (!still) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  drawn.set(name, t); return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
// blots that carry on over the picture's edges, so that it repeats without a seam
const blot = (g, w, h, x, y, rx, ry, turn, fill) => { g.fillStyle = fill; for (const i of [-w, 0, w]) for (const j of [-h, 0, h]) { if (x + i + rx + ry < 0 || x + i - rx - ry > w || y + j + rx + ry < 0 || y + j - rx - ry > h) continue; g.beginPath(); g.ellipse(x + i, y + j, rx, ry, turn, 0, 7); g.fill(); } };
export const bark = () => picture('bark', 256, 512, (g, w, h) => {
  g.fillStyle = hsl(28, 14, 46); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) blot(g, w, h, rnd() * w, rnd() * h, some(1, 5), some(14, 70), some(-0.06, 0.06), hsl(some(22, 40), some(8, 20), some(18, 62), 0.4));
  for (let i = 0; i < 90; i++) blot(g, w, h, rnd() * w, rnd() * h, some(1, 2.6), some(30, 110), some(-0.05, 0.05), hsl(24, 20, 9, 0.7)); // cracks
  for (let i = 0; i < 260; i++) blot(g, w, h, rnd() * w, rnd() * h, some(2, 12), some(2, 16), rnd() * 3, hsl(some(80, 120), some(20, 38), some(24, 44), 0.28));
});
export const soil = () => picture('soil', 512, 512, (g, w, h) => {
  g.fillStyle = hsl(70, 10, 62); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { const r = some(3, 26); blot(g, w, h, rnd() * w, rnd() * h, r, r * some(0.5, 1), rnd() * 3, hsl(some(45, 110), some(8, 30), some(38, 82), 0.16)); }
  for (let i = 0; i < 1300; i++) blot(g, w, h, rnd() * w, rnd() * h, some(1, 3.4), some(3, 9), rnd() * 3, hsl(some(20, 95), some(18, 45), some(26, 88), 0.55)); // leaves and needles
  for (let i = 0; i < 120; i++) blot(g, w, h, rnd() * w, rnd() * h, 1.2, some(14, 40), rnd() * 3, hsl(26, 22, 24, 0.7)); // twigs
});
export const scum = () => picture('scum', 512, 512, (g, w, h) => {
  g.fillStyle = hsl(96, 16, 17); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) blot(g, w, h, rnd() * w, rnd() * h, some(30, 100), some(20, 60), rnd() * 3, hsl(some(60, 130), 24, some(8, 24), 0.25));
  for (let n = 0; n < 34; n++) { const x = rnd() * w, y = rnd() * h, wide = some(14, 58); for (let i = 0; i < wide * 3; i++) { const a = rnd() * 7, r = wide * Math.sqrt(rnd()) * some(0.4, 1); blot(g, w, h, x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r, some(1.4, 3.4), some(1.2, 3), 0, hsl(some(74, 100), some(38, 58), some(28, 46), 0.9)); } }
});
export const rings = () => picture('rings', 512, 512, (g, w) => {
  g.fillStyle = hsl(34, 26, 40); g.fillRect(0, 0, w, w); const m = w / 2;
  for (let r = m * 1.3; r > 3; r -= some(3, 9)) { g.strokeStyle = hsl(28, 28, some(18, 34), 0.8); g.lineWidth = some(0.8, 3); g.beginPath(); for (let a = 0; a <= 6.3; a += 0.1) { const q = r * (1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7)); g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); } g.stroke(); }
  for (let i = 0; i < 14; i++) { const a = rnd() * 7; g.strokeStyle = hsl(24, 30, 12, 0.8); g.lineWidth = some(1, 5); g.beginPath(); g.moveTo(m + Math.cos(a) * some(10, 70), m + Math.sin(a) * some(10, 70)); g.lineTo(m + Math.cos(a) * m, m + Math.sin(a) * m); g.stroke(); }
  for (let i = 0; i < 260; i++) blot(g, w, w, rnd() * w, rnd() * w, some(3, 24), some(3, 16), rnd() * 3, hsl(some(80, 115), 34, some(22, 40), 0.35));
}, true);
// cut-out plants: anything left clear is not drawn
const leaf = (g, x, y, long, wide, turn, fill) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wide, long * 0.4, 0, long); g.quadraticCurveTo(-wide, long * 0.4, 0, 0); g.fill(); g.restore(); };
const green = (l0, l1) => hsl(some(82, 128), some(24, 46), some(l0, l1));
export const frond = () => picture('frond', 128, 256, (g, w, h) => { // root at the bottom
  for (let y = h - 14; y > 6; y -= 7) { const k = 1 - y / h, long = 58 * Math.sin(Math.min(1, (1 - k) * 1.7 + 0.08) * 1.5) * (k < 0.12 ? k * 8 : 1); for (const s of [-1, 1]) leaf(g, w / 2, y, long, 6.5, s * -1.9 + Math.PI * 0, green(24, 48)), leaf(g, w / 2, y, long, 6.5, s * 1.9, green(24, 48)); }
  g.fillStyle = hsl(80, 30, 26); g.fillRect(w / 2 - 2, 4, 4, h);
}, true);
export const leaves = () => picture('leaves', 256, 256, (g, w) => {
  g.strokeStyle = hsl(28, 20, 18); for (let i = 0; i < 12; i++) { const a = rnd() * 7; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + Math.cos(a) * 95, w / 2 + Math.sin(a) * 95); g.stroke(); }
  for (let i = 0; i < 330; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * 104; leaf(g, w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, some(12, 26), some(4, 8), rnd() * 7, green(14 + 14 * rnd(), 46)); }
}, true);
export const vine = () => picture('vine', 128, 512, (g, w, h) => { // hangs from the top
  for (let n = 0; n < 5; n++) { const x = some(24, w - 24), end = some(0.45, 1) * h; g.strokeStyle = hsl(70, 24, 20); g.lineWidth = 2.5; g.beginPath(); for (let y = 0; y < end; y += 8) g.lineTo(x + Math.sin(y / 37 + n) * 7, y); g.stroke();
    for (let y = 2; y < end; y += 6) leaf(g, x + Math.sin(y / 37 + n) * 7, y, some(9, 19), some(4, 7), some(-1.5, 1.5), green(20, 46)); }
}, true);
export const blades = () => picture('blades', 256, 256, (g, w, h) => {
  for (let i = 0; i < 80; i++) { const x = some(26, w - 26), up = some(0.4, 0.97) * h, lean = some(-44, 44); g.fillStyle = hsl(some(62, 105), some(24, 44), some(22, 52)); g.beginPath(); g.moveTo(x - 3.5, h); g.quadraticCurveTo(x - 1 + lean * 0.3, h - up * 0.6, x + lean, h - up); g.quadraticCurveTo(x + 3 + lean * 0.3, h - up * 0.6, x + 3.5, h); g.fill(); }
}, true);
export const reed = () => picture('reed', 128, 256, (g, w, h) => {
  for (let i = 0; i < 22; i++) { const x = some(16, w - 16), up = some(0.5, 0.98) * h, lean = some(-14, 14); g.strokeStyle = hsl(some(56, 92), some(18, 36), some(26, 48)); g.lineWidth = some(2, 4); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h - up * 0.6, x + lean, h - up); g.stroke();
    if (i % 4 === 0) { g.strokeStyle = hsl(24, 40, 24); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + lean * 0.9, h - up + 2); g.lineTo(x + lean * 0.75, h - up + 34); g.stroke(); } }
}, true);

// in a leaf's material: both of its sides are lit alike, or leaves overhead would be black
export const bothSides = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };

// ---------- shapes ----------
// Moves every corner by `f([x, y, z])` and colours it by `tint(p, normal)`, a grey or [r, g, b].
export function shape(geo, f, tint) {
  const p = geo.attributes.position; if (f) for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f([p.getX(i), p.getY(i), p.getZ(i)]));
  geo.computeVertexNormals(); const n = geo.attributes.normal, col = [];
  for (let i = 0; i < p.count; i++) { const c = tint?.([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]) ?? 1; col.push(...(Array.isArray(c) ? c : [c, c, c])); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}
export const joined = (list) => { // several flat-shaded or smooth pieces as one, all with the same attributes
  const out = new THREE.BufferGeometry(), all = {}, index = []; let base = 0;
  for (const g of list) { for (const k of ['position', 'normal', 'uv', 'color']) (all[k] ??= []).push(...g.attributes[k].array); const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) index.push(i + base); else for (let i = 0; i < n; i++) index.push(i + base); base += n; }
  for (const [k, a] of Object.entries(all)) out.setAttribute(k, new THREE.Float32BufferAttribute(a, k === 'uv' ? 2 : 3));
  return out.setIndex(index);
};
const mossy = (k) => [1 - 0.35 * k, 1 + 0.12 * k, 1 - 0.5 * k];
// a standing trunk: radius 1 and height 1 (its foot reaches 6% below the ground), with roots that spread
export const trunk = (dead) => shape(new THREE.CylinderGeometry(1, 1, 1.06, 13, dead ? 5 : 9, true).translate(0, 0.47, 0), ([x, y, z]) => {
  const a = Math.atan2(z, x), r = (dead ? 1 - 0.75 * Math.max(0, y) : 1 - 0.38 * Math.max(0, y)) + (0.16 + 0.5 * Math.max(0, Math.cos(a * 5 + 1)) ** 2) * Math.exp(-Math.max(0, y) * (dead ? 14 : 34)) + 0.05 * Math.sin(a * 3 + y * 9), bend = 0.5 * Math.sin(y * 3) * y;
  return [Math.cos(a) * r + bend, y, Math.sin(a) * r + bend * 0.6];
}, ([, y], n) => (dead ? [1.15, 1.12, 1.05] : mossy(Math.max(0, 0.95 - y * 6) + 0.35 * Math.max(0, n[0])))).scale(1, 1, 1);
// lying along x from -1 to 1, a rounded square across, `ry` and `rz` being 1
export const log = () => { const g = new THREE.CylinderGeometry(1, 1, 2, 14, 5, false).rotateZ(Math.PI / 2); return shape(g, ([x, y, z]) => { const r = Math.hypot(y, z); if (r < 0.01) return [x, y, z]; const a = Math.atan2(y, z), k = 1 / (Math.abs(Math.cos(a)) ** 3.4 + Math.abs(Math.sin(a)) ** 3.4) ** (1 / 3.4); return [x + 0.03 * Math.sin(a * 4), Math.sin(a) * k * r, Math.cos(a) * k * r]; }, ([, y], n) => (Math.abs(n[0]) > 0.7 ? [1.5, 1.25, 0.95] : mossy(Math.max(0, n[1]) * 1.1))); };
// a boulder or a standing stone: half a metre... one unit to each side, from its foot at 0 to 1
export const rock = () => shape(new THREE.BoxGeometry(2, 1.3, 2, 4, 4, 4).translate(0, 0.35, 0), ([x, y, z]) => {
  const u = [x, (y - 0.35) / 0.65, z], r = Math.max(1e-3, Math.hypot(...u)), m = Math.max(...u.map(Math.abs)), k = 0.72 + 0.28 * (m / r) * 1.25, n = 0.06 * Math.sin(x * 5 + z * 3) + 0.05 * Math.sin(y * 9 + z * 4); // corners rounded off
  return [x * (k + n), y > 0.95 ? 1 : 0.35 + (y - 0.35) * (k + 0.08), z * (k + n)];
}, (_, n) => mossy(Math.max(0, n[1]) * 1.2));
// cards that stand up from their foot at 0, one unit high and wide, turned round one another
const card = (w, h, bend = 0, cuts = 1) => { const g = new THREE.PlaneGeometry(w, h, 1, cuts).translate(0, h / 2, 0), p = g.attributes.position; if (bend) for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setXYZ(i, p.getX(i), h * Math.sin(k * bend) / bend, h * (1 - Math.cos(k * bend)) / bend); } return g; };
const upright = (g) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.95, n.getZ(i) * 0.3); return g; }; // lit from above on both sides
export const cross = (n, w, h, foot = 0.45) => upright(joined(Array.from({ length: n }, (_, i) => shape(card(w, h).rotateY(i * Math.PI / n + 0.2), null, ([, y]) => foot + (1.1 - foot) * y / h))));
export const fern = () => upright(joined(Array.from({ length: 7 }, (_, i) => shape(card(0.42, 1.15, 1.35, 3).rotateX(0.35).rotateY(i * Math.PI * 2 / 7 + (i % 2) * 0.3), null, ([x, , z]) => 0.45 + 0.75 * Math.hypot(x, z)))));
export const bush = () => upright(joined([0, 1, 2, 3, 4].map((i) => shape(new THREE.PlaneGeometry(1.5, 1.2).rotateX(-0.5 + (i % 2) * 0.35).rotateY(i * 1.26).translate(Math.cos(i * 1.26) * 0.28, 0.42 + (i % 2) * 0.12, Math.sin(i * 1.26) * 0.28), null, ([, y]) => 0.4 + 0.65 * y))));
// a bunch of leaves in the air, about its middle; and a bare branch pointing out along x from 0 to 1
export const spray = () => upright(joined([[0.25, 0, 0], [-0.5, 1.3, 0.2], [0.15, 2.4, -0.4]].map((r, i) => shape(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2 + r[0]).rotateY(r[1]).rotateZ(r[2]).translate(0, i * 0.08 - 0.08, 0), null, () => 0.75 + 0.15 * i))));
export const branch = () => shape(new THREE.CylinderGeometry(0.25, 1, 1, 5, 3, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), null, () => 0.8);
export const curtain = () => shape(new THREE.PlaneGeometry(1, 1, 1, 2).translate(0, -0.5, 0), null, ([, y]) => 1.05 + 0.5 * y); // hangs from 0
export const pad = () => shape(new THREE.CircleGeometry(1, 9, 0.3, 5.7).rotateX(-Math.PI / 2), null, () => 1);
export const shroom = () => joined([shape(new THREE.CylinderGeometry(0.12, 0.17, 0.62, 5, 1, true).translate(0, 0.31, 0), null, () => 0.4), shape(new THREE.SphereGeometry(0.46, 8, 4, 0, 7, 0, 1.45).scale(1, 0.62, 1).translate(0, 0.52, 0), null, ([, y]) => 0.75 + y * 0.5)]);
