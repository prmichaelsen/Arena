// @scry.entry
// id: code.arena-worn-surfaces~98aa0e2c
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:textures", "textures", "procedural-noise"]
// summary: >
//   Makes a worn copy of ArenaCraft's floor and wall pictures when a level is first drawn: stains and grit from noise that repeats without a seam. Also: procedural
//   noise, clouds, grime, mirrored picture, 2048 canvas, deck, panel, Worn surfaces.
// rationale: >
//   Noise in the shader would be worked out for every pixel of every frame.
// applies: >
//   changing how dirty floors and walls look, adding a picture for surfaces, looking for texture memory
// seeded_questions:
//   - "Where do the stains on ArenaCraft's floors come from?"
//   - "arena procedural noise texture baked at load"
// depends_on: ["design.arena-render-techniques~fcae8086"]
// @scry.entry.end
// Pictures made once, when a level is first drawn, out of the ones in assets/: the same picture with stains and
// grit on it. Nothing is worked out for a frame: the graphics card reads this picture in place of the clean one.
import * as THREE from 'three';

const canvas = (side) => { const c = Object.assign(document.createElement('canvas'), { width: side, height: side }); return [c, c.getContext('2d', { willReadFrequently: true })]; };

// The pictures are used mirrored at every second repeat. This draws such a square of two by two, which repeats as it is.
function mirrored(img, side) {
  const [c, g] = canvas(side), h = side / 2;
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.setTransform(x ? -h : h, 0, 0, y ? h : -h, x ? side : 0, y ? h : h); g.drawImage(img, 0, 0, 1, 1); }
  g.setTransform(1, 0, 0, 1, 0, 0); return [c, g];
}
const texture = (c, like) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(like.repeat).multiplyScalar(0.5); t.anisotropy = 8; return t;
};

// Clouds of grey that repeat without a seam: 128 is no change. `cells`: how many across, for each layer; each is as strong as the one before times 0.6.
export function clouds(side, cells, seed = 7) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = new Float32Array(side * side); let all = 0, k = 1;
  for (const n of cells) {
    const v = Float32Array.from({ length: n * n }, rnd), soft = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < side; y++) {
      const b = y * n / side, j = Math.floor(b), v0 = soft(b - j), j1 = (j + 1) % n;
      for (let x = 0; x < side; x++) { const a = x * n / side, i = Math.floor(a), u = soft(a - i), i1 = (i + 1) % n;
        out[y * side + x] += k * ((v[j * n + i] * (1 - u) + v[j * n + i1] * u) * (1 - v0) + (v[j1 * n + i] * (1 - u) + v[j1 * n + i1] * u) * v0); }
    }
    all += k; k *= 0.6;
  }
  let sum = 0; for (let i = 0; i < out.length; i++) sum += out[i] /= all; sum /= out.length;
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, 128 + (out[i] - sum) * 420));
  return out;
}
let grime = null;
function stains() {
  if (grime) return grime;
  const side = 512, [c, g] = canvas(side), d = g.createImageData(side, side), v = clouds(side, [5, 11, 23, 61, 170]);
  v.forEach((x, i) => { d.data[i * 4] = x; d.data[i * 4 + 1] = x * 0.985 + 2; d.data[i * 4 + 2] = x * 0.95 + 6; d.data[i * 4 + 3] = 255; });
  g.putImageData(d, 0, 0); return grime = c;
}

const made = new Map(); // one of each for every picture, kept for the next level
const keep = (map, what, make) => { const k = `${map.uuid} ${what}`; if (!made.has(k)) made.set(k, make()); return made.get(k); };

export const worn = (map, phone) => keep(map, 'worn', () => {
  const side = phone ? 1024 : 2048, [c, g] = mirrored(map.image, side);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.42; g.drawImage(stains(), 0, 0, side, side);
  const t = texture(c, map); t.colorSpace = THREE.SRGBColorSpace; return t;
});
