// @scry.entry
// id: code.arena-bunker-look~280310b0
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:bunker", "bunker", "topic:lighting", "lighting", "sirocco", "topic:rendering", "rendering"]
// summary: >
//   How a human bunker in ArenaCraft looks: boxes marked `mil` drawn as concrete, steel, tread plate, crates and lamps, or as
//   rock (`crag`), with light worked out once for every corner, so that corridors are dark between their lamps and a trench has
//   shade. Used by Sirocco. Also: baked light, vertex colours, mil box, lightAt, lamps, ambient shade, tread plate, hazard frame.
// applies: >
//   changing how the Sirocco bunkers look or are lit, building another human base, adding a material for boxes
// seeded_questions:
//   - "How are the Sirocco bunkers lit inside?"
//   - "What is a `mil` box in ArenaCraft?"
//   - "arena baked light vertex colours boxes"
// @scry.entry.end
// The look of boxes that carry `mil`: what they are made of. They are `bare` too, so shapes.js leaves them alone. Only the
// picture: people and shots meet the plain boxes, and nothing here stands out from them by more than a few centimetres, but for
// the rough sides of `crag`, which bulge a little.
// There are no shadows in the game's own light, and a room lit like a field does not look like a room. So the light on every
// corner is worked out here once, when the level is built: open sky, sun, and the lamps (boxes of `mil: 'lamp'`) it can see.
import * as THREE from 'three';
import { fetchModel } from './stands.js';

const PATCH = 2.5, REACH = 13, ALONG = [[1, 2], [2, 0], [0, 1]]; // metres between corners; how far a lamp shines; the two directions in the face across each axis
const TUCK = 0.04; // a face goes on this far under what stands on it, so that no light comes through the joint
const MODELS = { desk: 'console', dish: 'radar' }; // drawn as a model once it is here
const LOOKS = { // the picture, how many metres one covers, its colour, and how brightly it is painted
  conc: ['works-concrete', 8, 0xc9bda6], steel: ['works-steel', 5, 0x8d9484], beam: ['works-steel', 5, 0x5d6660], plate: ['tread', 0.9, 0x8b8f92],
  crate: ['works-steel', 2.6, 0x7d8560], desk: ['works-steel', 4, 0x59636b], dish: ['works-steel', 5, 0x6b7050], rail: ['works-steel', 5, 0xb08a3a], hazard: ['hazard', 2.4, 0xffffff],
};
// ways to look for open sky from a face that looks up, turned to suit the others: the middle one counts most
const DOME = [[0, 1, 0, 2], ...[0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * Math.PI / 3) * 0.77, 0.64, Math.sin(i * Math.PI / 3) * 0.77, 1])], WEIGHT = DOME.reduce((s, d) => s + d[3], 0);

// Works out the light. `ray(o, d)`: metres until something is met. Returns lightAt(p, n): [sky 0 to 1, sun 0 to 1, lamps].
// `same`: the map is the same turned half round, so what the sky and the lamps do is worked out for one half and kept for the other.
// With a `queue` it gives a guess at first and puts what remains to be done there, as functions that fill in the true values.
export function lighter(boxes, ray, sun, same = false, queue = null) {
  const lamps = boxes.filter((b) => b.mil === 'lamp').map((b) => [(b.min[0] + b.max[0]) / 2, b.min[1] - 0.05, (b.min[2] + b.max[2]) / 2]);
  const soft = (p, n) => {
    const u = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [-n[2], 0, n[0]], v = Math.abs(n[1]) > 0.5 ? [0, 0, 1] : [0, 1, 0]; let sky = 0, glow = 0; // two directions in the face
    for (const [x, y, z, w] of DOME) { const d = n.map((k, i) => k * y + u[i] * x + v[i] * z), far = ray(p, d, 60.1); sky += w * (far > 60 ? (d[1] > -0.1 ? 1 : 0.45) : Math.min(0.3, far / 60)); }
    for (const l of lamps) {
      const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]], far = Math.hypot(...d); if (far > REACH) continue;
      const w = d.map((x) => x / (far || 1)), face = w[0] * n[0] + w[1] * n[1] + w[2] * n[2]; if (face <= 0 && n[1] > -0.5) continue;
      if (ray(p, w, far) < far - 0.25) continue;
      glow += (0.35 + 0.65 * Math.max(0, face)) * (1 - (far / REACH) ** 2) / (1 + far * far / 16);
    }
    return [sky / WEIGHT, glow];
  }, known = new Map();
  return (p, n) => {
    const k = n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2], s = same && p[0] > 0 ? -1 : 1, q = [p[0] * s, p[1], p[2] * s], m = [n[0] * s, n[1], n[2] * s], key = `${q.map((v) => Math.round(v * 5))} ${m.map((v) => Math.round(v * 100) + 0)}`;
    const out = [0.35, 0, 0.3], work = () => { if (!known.has(key)) known.set(key, soft(q, m)); [out[0], out[2]] = known.get(key); out[1] = k > 0 && ray(p, sun, 300) >= 300 ? k : 0; };
    if (queue) queue.push(work); else work(); return out;
  };
}

// The four upright faces of a footprint [[x, z], ...]: each with its ends, a and b, and the way it looks, n.
function edges(foot) {
  const mid = [0, 1].map((k) => foot.reduce((s, q) => s + q[k], 0) / foot.length);
  return foot.map((a, i) => { const b = foot[(i + 1) % foot.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[1] - a[1]) / l, z = -(b[0] - a[0]) / l, s = x * (a[0] - mid[0]) + z * (a[1] - mid[1]) < 0 ? -1 : 1; return { a, b, l, n: [x * s, 0, z * s] }; });
}

// Metres along a ray to the nearest of the boxes or, when it meets none of them within `far`, to the ground. Much quicker than
// asking the whole level, tens of thousands of times: most rays start in a room and end at its wall.
// `prisms`: upright blocks on any four-sided footprint, met where the ray is inside all of their faces at once.
export function quick(boxes, ground, prisms = []) {
  const solid = [-1, 1].map((s) => prisms.filter((q) => q.foot[0][0] * s > 0 && q.mil !== 'glow').map((q) => ({ y0: q.y0, y1: q.y1, sides: edges(q.foot).map(({ n, a }) => [n[0], n[2], n[0] * a[0] + n[2] * a[1]]) })));
  // the boxes by squares of the map, looked at in the order the ray comes through them
  const S = 8, x0 = Math.floor(Math.min(...boxes.map((b) => b.min[0])) / S), z0 = Math.floor(Math.min(...boxes.map((b) => b.min[2])) / S), w = Math.floor(Math.max(...boxes.map((b) => b.max[0])) / S) - x0 + 1, h = Math.floor(Math.max(...boxes.map((b) => b.max[2])) / S) - z0 + 1;
  const lists = Array.from({ length: w * h }, () => []), cells = boxes.length ? (boxes.forEach((b) => { for (let j = Math.floor(b.min[2] / S); j <= Math.floor(b.max[2] / S); j++) for (let i = Math.floor(b.min[0] / S); i <= Math.floor(b.max[0] / S); i++) lists[(j - z0) * w + i - x0].push(...b.min, ...b.max); }), lists.map((l) => Float64Array.from(l))) : [];
  return (o, d, far = 500) => {
    const [ox, oy, oz] = o, ix = 1 / (d[0] || 1e-12), iy = 1 / (d[1] || 1e-12), iz = 1 / (d[2] || 1e-12); let best = far;
    // from where the ray comes over the squares to where it leaves them
    const ax = (x0 * S - ox) * ix, bx = ((x0 + w) * S - ox) * ix, az = (z0 * S - oz) * iz, bz = ((z0 + h) * S - oz) * iz; let t = Math.max(0, Math.min(ax, bx), Math.min(az, bz)); const end = Math.min(Math.max(ax, bx), Math.max(az, bz));
    if (boxes.length && t <= end) {
      const clamp = (v, n) => Math.max(0, Math.min(n - 1, v)); let i = clamp(Math.floor((ox + d[0] * t) / S) - x0, w), j = clamp(Math.floor((oz + d[2] * t) / S) - z0, h); const si = ix > 0 ? 1 : -1, sj = iz > 0 ? 1 : -1;
      while (i >= 0 && j >= 0 && i < w && j < h && t <= best) {
        const list = cells[j * w + i];
        for (let k = 0; k < list.length; k += 6) {
          const a = (list[k] - ox) * ix, b = (list[k + 3] - ox) * ix; let t0 = Math.max(0, Math.min(a, b)), t1 = Math.min(best, Math.max(a, b)); if (t0 > t1) continue;
          const c = (list[k + 1] - oy) * iy, e = (list[k + 4] - oy) * iy; t0 = Math.max(t0, Math.min(c, e)); t1 = Math.min(t1, Math.max(c, e)); if (t0 > t1) continue;
          const f = (list[k + 2] - oz) * iz, g = (list[k + 5] - oz) * iz; t0 = Math.max(t0, Math.min(f, g)); t1 = Math.min(t1, Math.max(f, g)); if (t0 <= t1) best = t0;
        }
        const tx = ((x0 + i + (si > 0 ? 1 : 0)) * S - ox) * ix, tz = ((z0 + j + (sj > 0 ? 1 : 0)) * S - oz) * iz; if (tx < tz) { t = tx; i += si; } else { t = tz; j += sj; }
      }
    }
    for (const { y0, y1, sides } of solid[+(o[0] > 0)]) {
      const c = (y0 - oy) * iy, e = (y1 - oy) * iy; let t0 = Math.max(0, Math.min(c, e)), t1 = Math.min(best, Math.max(c, e));
      for (const [nx, nz, k] of sides) { const gap = k - nx * ox - nz * oz, to = nx * d[0] + nz * d[2]; if (Math.abs(to) < 1e-9) { if (gap < 0) t0 = Infinity; } else if (to > 0) t1 = Math.min(t1, gap / to); else t0 = Math.max(t0, gap / to); }
      if (t0 < t1) best = t0;
    }
    return best < far || !ground ? best : ground.ray(o, d, far);
  };
}

// The faces of the boxes, cut into patches, without those nobody can see: [{ mil, c, room, pos, nor, uv, light }], one for each colour, material and half of the map, so that a base behind the camera is not drawn;
// `room` says that it is in one of the `rooms` of the level's `land`, which are not seen from outside.
export function patches(boxes, S, sun, queue) {
  const mine = boxes.filter((b) => b.mil), rooms = S.LAND?.rooms ?? [], parts = new Map(), prisms = S.LAND?.prisms ?? [], light = lighter(mine, quick(mine, S.ground, prisms), sun, !!S.boxes.some((b) => b.mil && b.min[0] > 0) && !!S.boxes.some((b) => b.mil && b.max[0] < 0), queue);
  let close = []; // the boxes that touch the one being drawn
  const lit = (p, n, into) => light(p.map((v, i) => v + (n[i] ? n[i] * 0.06 : into[i] * 0.12)), n); // looked at from a little out from the face and, at its edge, a little in from there, so as not to start inside the next box
  const part = (mil, c, east, room) => { const id = `${mil} ${c} ${east} ${room}`; if (!parts.has(id)) parts.set(id, { mil, c, room, pos: [], nor: [], uv: [], light: [] }); return parts.get(id); };
  const indoors = (p) => rooms.some((q) => p.every((x, k) => x > q.min[k] && x < q.max[k]));
  const put = (out, four, shade, n, flat, per) => { // a piece with four corners, as two triangles
    const sum = (q) => q[0] + q[1] + q[2], flip = Math.abs(sum(shade[0]) - sum(shade[2])) > Math.abs(sum(shade[1]) - sum(shade[3])); // cut along the diagonal that changes least, or shadows get teeth
    for (const k of flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]) { out.pos.push(...four[k]); out.nor.push(...n); out.light.push(shade[k]); out.uv.push(...flat(four[k]).map((x) => x / per)); }
  };
  const nth = new Map(mine.map((b, i) => [b, i]));
  for (const b of mine) {
    if (b.mil === 'lamp' || b.mil === 'glow') continue;
    close = mine.filter((o) => o !== b && [0, 1, 2].every((i) => o.min[i] < b.max[i] + 0.05 && o.max[i] > b.min[i] - 0.05));
    const per = LOOKS[b.mil]?.[1] ?? 1, rock = b.mil === 'crag', step = rock ? 1.5 : PATCH;
    for (let a = 0; a < 3; a++) for (const s of b.lid ? a === 1 ? [1] : [] : [1, -1]) { // `lid`: only its top is seen
      const [u, v] = ALONG[a], w = (s > 0 ? b.max[a] : b.min[a]) + s * 0.03, level = (o) => Math.abs((s > 0 ? o.max[a] : o.min[a]) - (w - s * 0.03)) < 0.005 && (nth.get(o) > nth.get(b) || o.mil === 'lamp' || o.mil === 'glow'), // its face lies in the same plane, and the two would flicker: the later one is drawn
        on = close.filter((o) => !MODELS[o.mil] && !(o.lid && a !== 1) && (o.min[a] < w && o.max[a] > w || level(o))), n = [0, 0, 0]; n[a] = s;
      // what is left of the face when the boxes that stand on it are cut out, as rectangles [from, to along u, from, to along v]
      let left = [[b.min[u], b.max[u], b.min[v], b.max[v]]];
      for (const o of on) left = left.flatMap(([p, q, f, g]) => {
        const tuck = level(o) ? 0 : TUCK, from = (lo, x) => (x < lo + 0.01 ? lo : x + tuck), to = (hi, x) => (x > hi - 0.01 ? hi : x - tuck); // no strip as narrow as that is left at an edge
        const [P, Q, F, G] = [from(p, o.min[u]), to(q, o.max[u]), from(f, o.min[v]), to(g, o.max[v])]; if (Q - P < 1e-6 || G - F < 1e-6) return [[p, q, f, g]];
        return [[p, P, f, g], [Q, q, f, g], [P, Q, f, F], [P, Q, G, g]].filter((x) => x[1] - x[0] > 0.001 && x[3] - x[2] > 0.001);
      });
      for (const [p0, p1, f0, f1] of left) for (let nu = Math.max(1, Math.round((p1 - p0) / step)), nv = Math.max(1, Math.round((f1 - f0) / step)), i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const at = (i, j) => { const p = [0, 0, 0]; p[a] = w - s * 0.03; p[u] = p0 + (p1 - p0) * i / nu; p[v] = f0 + (f1 - f0) * j / nv; return p; };
        const mid = at(i + 0.5, j + 0.5), just = [...mid]; just[a] = w; const top = a === 1 ? w : Math.max(at(i, j)[1], at(i + 1, j + 1)[1]); if (S.ground?.over(just[0], just[2]) && S.ground.height(just[0], just[2]) > top + 0.05 - (a === 1 && s < 0 ? 1.2 : 0)) continue; // under the ground, or an underside just over it
        const out = part(b.mil, b.c, b.min[0] > 0, indoors(just));
        const four = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map((q) => { const into = [0, 0, 0]; into[u] = q[0] ? q[0] === nu ? -1 : 0 : 1; into[v] = q[1] ? q[1] === nv ? -1 : 0 : 1; return Object.assign(at(...q), { into }); }); if (s < 0) four.reverse();
        const small = nu * nv === 1 && (p1 - p0) * (f1 - f0) < 6, one = small && light(just, n), shade = four.map((p) => one || lit(p, n, p.into)); // a step or a beam is lit evenly
        if (rock) for (const p of four) if (a !== 1) { const r = noise(p[0] / 2.3 + p[1] / 1.7 + 50, p[2] / 2.3 - p[1] / 1.9 + 50) * 0.55 * (p[1] > b.max[1] - 0.01 ? 0.3 : 1); p[a] += s * r; }
        put(out, four, shade, n, (p) => (a === 1 ? [p[0], p[2]] : a === 0 ? [p[2], p[1]] : [p[0], p[1]]), per);
      }
    }
  }
  const filled = (p, but) => mine.some((o) => !MODELS[o.mil] && !o.lid && p.every((v, k) => v > o.min[k] + 0.001 && v < o.max[k] - 0.001))
    || prisms.some((o) => o !== but && p[1] > o.y0 + 0.001 && p[1] < o.y1 - 0.001 && edges(o.foot).every(({ a, n }) => (p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[2] < -0.001)); // is this place within another wall?
  for (const prism of prisms) { const { foot, y0, y1, mil, c } = prism; // the walls and floors that stand at an angle
    const per = LOOKS[mil]?.[1] ?? 1, mid = [0, 1].map((k) => foot.reduce((s, q) => s + q[k], 0) / 4), sides = edges(foot), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
    const faces = sides.map(({ a, b, l, n }) => ({ n, wide: l, high: y1 - y0, at: (i, j) => { const [x, z] = mix(a, b, i); return [x, y0 + (y1 - y0) * j, z]; }, flat: (p) => [(p[0] - a[0]) * (b[0] - a[0]) / l + (p[2] - a[1]) * (b[1] - a[1]) / l + a[1], p[1]] }));
    for (const [y, s] of [[y1, 1], [y0, -1]]) faces.push({ n: [0, s, 0], wide: Math.max(sides[0].l, sides[2].l), high: Math.max(sides[1].l, sides[3].l), at: (i, j) => { const [x, z] = mix(mix(foot[0], foot[1], i), mix(foot[3], foot[2], i), j); return [x, y, z]; }, flat: (p) => [p[0], p[2]] });
    for (const { n, wide, high, at, flat } of faces) for (let nu = Math.max(1, Math.round(wide / PATCH)), nv = Math.max(1, Math.round(high / PATCH)), i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const m = at((i + 0.5) / nu, (j + 0.5) / nv), top = n[1] ? m[1] : at(0, (j + 1) / nv)[1]; if (S.ground?.over(m[0], m[2]) && S.ground.height(m[0] + n[0] * 0.1, m[2] + n[2] * 0.1) > top + 0.05 - (n[1] < 0 ? 1.2 : 0)) continue;
      const four = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([g, h]) => at(g / nu, h / nv)); if (four.every((v) => filled(v.map((e, k) => e + n[k] * 0.02 + (m[k] - e) * 0.05), prism))) continue; // nobody sees where one stands against the next
      const [p, q, w] = four, x = [0, 1, 2].map((k) => (q[(k + 1) % 3] - p[(k + 1) % 3]) * (w[(k + 2) % 3] - p[(k + 2) % 3]) - (q[(k + 2) % 3] - p[(k + 2) % 3]) * (w[(k + 1) % 3] - p[(k + 1) % 3]));
      if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0) four.reverse(); // so that it is seen from outside
      const shade = four.map((v) => { const f = at(0.5, 0.5), far = Math.hypot(...f.map((e, k) => e - v[k])) || 1; return light(v.map((e, k) => e + n[k] * 0.06 + (f[k] - e) / far * 0.15), n); });
      put(part(mil, c, mid[0] > 0, indoors(m.map((e, k) => e + n[k] * 0.03))), four, shade, n, flat, per);
    }
  }
  return [...parts.values()];
}

// smooth noise, 0 to 1
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) { const i = Math.floor(x), j = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(z - j), mix = (p, q, k) => p + (q - p) * k; return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); }

const drawn = {}; // pictures made here, kept for as long as the page is open
function drawing(name) {
  if (drawn[name]) return drawn[name];
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
  if (name === 'hazard') {
    g.fillStyle = '#c99a1c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1b1d';
    for (let x = -128; x < 128; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 160, 128); g.lineTo(x + 128, 128); g.fill(); }
  } else { // tread plate: raised bars, each pair across the next
    g.fillStyle = '#a9adb0'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [o, col] of [[1.5, '#54585c'], [0, '#d3d7da']]) {
      g.save(); g.translate(i * 32 + 16 + o, j * 32 + 16 + o); g.rotate((i + j) % 2 ? Math.PI / 4 : -Math.PI / 4); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 13, 3, 0, 0, 7); g.fill(); g.restore();
    }
  }
  const t = drawn[name] = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Adds them to the picture. `land`: what landscape() in land.js returned; `picture(name)` gives a texture.
export function bunkers(world, S, land, picture) {
  if (!S.boxes.some((b) => b.mil)) return;
  const C = (x) => new THREE.Color(x), day = C(S.LAND.light), shade = C(S.LAND.shade), open = shade.clone().lerp(day, 0.35), warm = C(0xffd49a), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  const queue = [], paint = [], c = C(), halls = {}, asked = new Set();
  const inside = (x) => { // the rooms of the base on that side, drawn only when the camera is near
    if (halls[x > 0]) return halls[x > 0]; const mid = new THREE.Vector3(), mine = S.LAND.rooms.filter((r) => r.min[0] > 0 === x > 0); for (const r of mine) for (const q of [r.min, r.max]) mid.add(new THREE.Vector3(...q)); mid.divideScalar(mine.length * 2);
    const near = new THREE.LOD(), g = halls[x > 0] = new THREE.Group(); near.position.copy(mid); g.position.copy(mid).negate(); near.addLevel(g, 0); near.addLevel(new THREE.Object3D(), 45); world.add(near); return g;
  };
  for (const { mil, c: tone, room, pos, nor, uv, light } of patches(S.boxes, S, land.sun.toArray(), queue)) {
    const geo = new THREE.BufferGeometry(), col = f(new Float32Array(light.length * 3), 3), rock = mil === 'crag'; geo.setAttribute('color', col);
    const colours = (guess) => { light.forEach(([sky, sun, lamps], i) => {
      if (rock && guess) [sky, sun] = [0.8, 1];
      if (rock) c.copy(shade).lerp(day, sun > 0 ? 1 : 0).multiplyScalar(0.25 + 0.7 * sky + (sun > 0 ? 0.25 : 0)); // the rock is lit by the sun like the ground, on top of this
      else { c.copy(open).multiplyScalar(0.09 + 0.72 * sky ** 1.2); for (const [l, k] of [[day, sun * 1.15], [warm, lamps * 1.05]]) { c.r += l.r * k; c.g += l.g * k; c.b += l.b * k; } }
      col.setXYZ(i, c.r, c.g, c.b);
    }); col.needsUpdate = true; }; colours(true); paint.push(colours);
    geo.setAttribute('position', f(pos, 3)); geo.setAttribute('normal', f(nor, 3));
    if (rock) { geo.computeVertexNormals(); world.add(new THREE.Mesh(geo, land.rock)); continue; }
    if (mil === 'glow') { world.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C(tone).multiplyScalar(1.15) }))); continue; }
    geo.setAttribute('uv', f(uv, 2)); const [name, , tint] = LOOKS[mil];
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: name === 'tread' || name === 'hazard' ? drawing(name) : picture(name), color: tint, vertexColors: true })); (room ? inside(pos[0]) : world).add(m); m.renderOrder = -0.25; // before the ground, so that the rock behind a wall is not painted first
    const model = MODELS[mil]; if (model) fetchModel(`bunker-${model}`).then((gltf) => { if (!asked.has(model)) props(world, S, gltf, model); asked.add(model); m.visible = false; }).catch((e) => console.warn(`no ${model}`, e)); // what stops people is never unseen: plain blocks until the model is here
  }
  // The light takes about half a second to work out, much longer on a phone. It is done in short pieces between the frames, so that nothing stands still, and shown when it is all there.
  let last = performance.now(); // where a frame takes long anyway, the pieces are longer too, or it would never be done
  const go = () => { if (!world.parent) return; const now = performance.now(), end = now + Math.min(60, Math.max(8, (now - last) * 0.3)); last = now; while (queue.length && performance.now() < end) queue.pop()(); if (queue.length) setTimeout(go, 4); else for (const f of paint) f(); };
  setTimeout(go, 0);
  for (const kind of ['lamp', 'glow']) for (const c of new Set(S.boxes.filter((b) => b.mil === kind).map((b) => b.c))) { // what shines by itself
    const list = S.boxes.filter((b) => b.mil === kind && b.c === c), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(kind === 'lamp' ? 1.5 : 1.15) }), list.length), mat = new THREE.Matrix4();
    list.forEach((b, i) => m.setMatrixAt(i, mat.makeScale(...b.max.map((v, k) => v - b.min[k])).setPosition(...b.max.map((v, k) => (v + b.min[k]) / 2)))); m.computeBoundingSphere(); world.add(m);
  }
}

// The models that stand where a box says so (`prop`), looking out of the front of the bunker: east in the west, west in the east.
// They were made on Meshy: agent/design/mocks/sirocco-bunker/.
function props(world, S, gltf, model) {
  let from; gltf.scene.updateMatrixWorld(); gltf.scene.traverse((x) => { if (x.isMesh) from ??= x; });
  const list = S.boxes.filter((b) => b.prop?.[0] === model), at = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const own = model === 'console' ? new THREE.MeshBasicMaterial({ map: from.material.map, color: 0x9c8a70 }) : new THREE.MeshLambertMaterial({ map: from.material.map, color: 0xffffff });
  if (model === 'console') own.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  { vec3 c = texture2D(map, vMapUv).rgb; diffuseColor.rgb += c * 1.3 * smoothstep(0.02, 0.12, c.b - c.r); }'); }; // the screens shine
  for (const side of [-1, 1]) {
    const mine = list.filter((b) => b.min[0] * side > 0), m = new THREE.InstancedMesh(from.geometry, own, mine.length); if (!mine.length) continue;
    mine.forEach((b, i) => { const x = (b.min[0] + b.max[0]) / 2, size = b.prop[1]; m.setMatrixAt(i, at.compose(new THREE.Vector3(x, b.min[1], (b.min[2] + b.max[2]) / 2), turn.setFromAxisAngle(up, x < 0 ? Math.PI / 2 : -Math.PI / 2), new THREE.Vector3(size, size, size)).multiply(from.matrixWorld)); });
    m.computeBoundingSphere(); if (model !== 'console') { world.add(m); continue; }
    const near = new THREE.LOD(), { center } = m.boundingSphere; near.position.copy(center); m.position.copy(center).negate(); near.addLevel(m, 0); near.addLevel(new THREE.Object3D(), 30); world.add(near); // in a room without a window: from outside nobody sees them
  }
}
