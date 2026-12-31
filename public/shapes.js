// How the level's boxes look, in the manner of ancient alien monuments: silver metal, cut corners,
// chevrons and glyphs of light and, under anything floating, a ribbed hull that ends in a needle.
// Around the arena, out of reach, stand leaning gates and split spires; they follow the level's size.
// This is only the picture. Movement and shots still use the plain boxes, so the walls and
// walkable tops drawn here stay within a few centimetres of them, and anything that sticks out
// further is below a platform's edge, where nobody walks.
import * as THREE from 'three';
import { works } from './works.js';

const LIT = 'lit', DARK = 'dark', WALL = 'wall', FLOOR = 'floor', HUGE = 'huge', GLOW = 0x8fe4ff;
const FAR = 'far', UNDER = 'under', HULL = 'hull', POST = 'post'; // softer: lights on the gates and spires, lights below a platform, the hull itself, lights on pillars

// Returns [{ colour, kind, geo }] with everything of one colour and kind in one piece, and the
// glowing edge lines as [{ colour, soft, geo }].
// `extra` are a level's own faces that are only for show (see sunder-scenery.js).
// `reach`: how far out the level goes, when its boxes do not say. `around`: with the gates and spires outside the arena.
export function build(boxes, extra = [], reach = 0, around = true, look) {
  boxes = boxes.filter((b) => !b.bare); // `bare` boxes stop people and shots, and the level's scenery draws what they look like
  const parts = new Map(), lines = new Map();
  const list = (map, k) => { if (!map.has(k)) map.set(k, []); return map.get(k); };

  const into = (colour, kind) => list(parts, `${colour} ${kind}`), old = look !== 'works'; // a level with its own look draws its boxes there
  if (!old) works(boxes, into); else if (around) monuments(boxes, into, reach);
  for (const { c, kind, pts } of extra) { const out = list(parts, `${c} ${kind}`); for (let i = 2; i < pts.length; i++) out.push(...pts[0], ...pts[i - 1], ...pts[i]); }

  // ground cut into pieces (they have a `rim`) gets one hull under the lot, as a single slab would
  const earth = boxes.filter((b) => b.rim), hull = earth.length ? [{ c: earth[0].c, min: [-137, -7.1, -137], max: [137, -7, 137] }] : [];
  for (const b of old ? [...boxes, ...hull] : []) {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, h = y1 - y0, d = z1 - z0, thin = Math.min(w, d);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const put = (kind, ...pts) => { // a flat convex face, corners anticlockwise from outside
      const dull = Math.max(b.c >> 16, (b.c >> 8) & 255, b.c & 255) < 140, light = kind === LIT || kind === UNDER || kind === POST; // plain grey pieces get pale blue light
      const out = list(parts, `${dull && light ? GLOW : b.c} ${kind}`);
      for (let i = 2; i < pts.length; i++) out.push(...pts[0], ...pts[i - 1], ...pts[i]);
    };
    // the box's outline at height y, pulled in by `inset`, with its corners cut off
    const ring = (y, inset, cut) => {
      const a = x0 + inset, e = x1 - inset, f = z0 + inset, g = z1 - inset, c = Math.max(0.01, Math.min(cut, (e - a) / 2 - 0.01, (g - f) / 2 - 0.01));
      return [[a + c, y, g], [e - c, y, g], [e, y, g - c], [e, y, f + c], [e - c, y, f], [a + c, y, f], [a, y, f + c], [a, y, g - c]];
    };
    const band = (kind, low, high) => low.forEach((p, i) => { const j = (i + 1) % 8; put(kind, p, low[j], high[j], high[i]); });
    const top = (kind, r) => put(kind, ...r), under = (kind, r) => put(kind, ...[...r].reverse());
    const edge = (r, soft) => r.forEach((p, i) => list(lines, `${b.c} ${soft ? UNDER : LIT}`).push(...p, ...r[(i + 1) % 8]));
    const solid = (stages) => { // [height, inset, cut, what the band above it is made of]
      const rings = stages.map(([y, inset, cut]) => ring(y, inset, cut));
      under(stages[0][3] ?? WALL, rings[0]); top(FLOOR, rings.at(-1));
      for (let i = 1; i < rings.length; i++) band(stages[i - 1][3] ?? WALL, rings[i - 1], rings[i]);
      return rings;
    };
    // the four sides: `at(along, out, y)` gives a point, `out` metres outside the box
    const sides = [
      { len: w, at: (s, o, y) => [cx + s, y, z1 + o] }, { len: d, at: (s, o, y) => [x1 + o, y, cz - s] },
      { len: w, at: (s, o, y) => [cx - s, y, z0 - o] }, { len: d, at: (s, o, y) => [x0 - o, y, cz + s] },
    ];
    const plate = (side, kind, s, half, low, high, out, slant) => put(kind, // a six-sided armour plate
      ...[[-half + slant, low], [half - slant, low], [half, low + slant], [half, high - slant], [half - slant, high], [-half + slant, high], [-half, high - slant], [-half, low + slant]].map(([q, y]) => side.at(s + q, out, y)));
    const taken = (p) => boxes.some((o) => o !== b && p.every((v, i) => v > o.min[i] - 0.05 && v < o.max[i] + 0.05));

    if (b.rim) { // ---------- a piece of the ground: square cut, so that the pieces meet ----------
      put(FLOOR, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
      for (const side of sides) put(WALL, side.at(-side.len / 2, 0, y0), side.at(side.len / 2, 0, y0), side.at(side.len / 2, 0, y1), side.at(-side.len / 2, 0, y1));
      for (const [ax, az, bx, bz] of b.rim) list(lines, `${GLOW} ${LIT}`).push(ax, y1 + 0.02, az, bx, y1 + 0.02, bz);
    } else if (h <= 1.1 && thin >= 2) { // ---------- something to walk on ----------
      // is there a big surface below? then keep the hull so shallow that a jumping player's eyes stay out of it
      const below = Math.min(...boxes.filter((o) => o !== b && o.max[1] <= y0 && o.min[0] < x1 && o.max[0] > x0 && o.min[2] < z1 && o.max[2] > z0
        && (o.rim || (o.max[0] - o.min[0]) * (o.max[2] - o.min[2]) > 0.3 * w * d)).map((o) => y0 - o.max[1]), Infinity);
      const deep = below < Infinity ? 0.17 : Math.min(thin * 0.34, 13), cut = Math.min(0.7, thin * 0.1), rim = Math.min(0.14, h * 0.25);
      {
        const small = below < Infinity, step = Math.min(thin * 0.07, 2);
        const r = solid(small
          ? [[y0 - deep, thin * 0.3, cut * 2], [y0, 0.35, cut, DARK], [y0 + 0.12, 0, cut], [y1 - rim, 0, cut], [y1, rim, cut]]
          : [[y0 - deep * 2.1, thin * 0.49, thin * 0.005, HULL], [y0 - deep * 1.05, thin * 0.42, thin * 0.04, HULL], [y0 - deep, thin * 0.41, thin * 0.05, UNDER], [y0 - deep * 0.62, thin * 0.3, thin * 0.12, HULL], [y0 - deep * 0.56, thin * 0.24, thin * 0.12, DARK], [y0 - deep * 0.2, step * 1.5, cut * 2.4, HULL],
            [y0 - deep * 0.13, step, cut * 2, UNDER], [y0 - deep * 0.09, step, cut * 2, DARK], [y0, 0.3, cut, DARK], [y0 + 0.15, 0, cut], [y1 - rim, 0, cut], [y1, rim, cut]]);
        edge(r.at(-1)); edge(r[small ? 1 : 5], true);
        // ribs that grip the edge and run down the hull
        const n = (len) => Math.max(1, Math.round(len / 7));
        for (const side of sides) for (let i = 0, k = n(side.len); i < k; i++) {
          const s = ((i + 0.5) / k - 0.5) * side.len, t = Math.min(0.45, thin * 0.05);
          if (taken(side.at(s, 0.3, y1 - 0.4)) || taken(side.at(s, 0.3, y0 - 0.2))) continue;
          const out = small ? 0.22 : 0.5, low = small ? y0 - deep * 0.8 : y0 - deep * 0.5;
          const line = [[-0.05, y1 - 0.2], [out, y1 - 0.38], [out, y0 - Math.min(0.5, deep * 0.4)], [-(small ? 0.6 : thin * 0.2), low], [-(small ? 0.7 : thin * 0.22), y0]];
          const a = line.map(([o, y]) => side.at(s - t, o, y)), c = line.map(([o, y]) => side.at(s + t, o, y));
          put(WALL, ...[...a].reverse()); put(WALL, ...c);
          for (let q = 0; q < 4; q++) put(q === 1 ? DARK : WALL, c[q], a[q], a[q + 1], c[q + 1]);
          put(UNDER, ...[[-t * 0.35, y1 - 0.5], [-t * 0.35, y0 - 0.05], [t * 0.35, y0 - 0.05], [t * 0.35, y1 - 0.5]].map(([q, y]) => side.at(s + q, out + 0.015, y)));
        }
      }
      // a dark walkway line with a thin light inside it, set into the floor
      if (thin >= 4.5) {
        const f = Math.min(1.1, thin * 0.13), frame = (kind, a, wide, up) => { const o = ring(y1 + up, a, cut * 2.5), i = ring(y1 + up, a + wide, cut * 2.5 - wide * 0.4); o.forEach((p, q) => put(kind, p, o[(q + 1) % 8], i[(q + 1) % 8], i[q])); };
        frame(DARK, f, 0.34, 0.014); frame(LIT, f + 0.14, 0.05, 0.024);
        if (thin >= 10) glyph(cx, y1, cz, Math.min(thin * 0.3, 11), put);
      }
    } else if (h > 1.5 * Math.max(w, d)) { // ---------- a pillar ----------
      const c = thin * 0.22, waist = thin * 0.09;
      const r = solid([[y0, 0, c], [y0 + h * 0.09, 0, c], [y0 + h * 0.17, waist, c * 1.2], [y0 + h * 0.8, waist, c * 1.2], [y0 + h * 0.9, 0, c], [y1 - 0.08, 0, c], [y1, 0.08, c]]);
      edge(r[1]); edge(r[4]); edge(r[6]);
      for (const side of sides) {
        plate(side, DARK, 0, thin * 0.24, y0 + h * 0.22, y0 + h * 0.76, -waist + 0.03, thin * 0.09);
        plate(side, POST, 0, thin * 0.045, y0 + h * 0.28, y0 + h * 0.7, -waist + 0.045, thin * 0.03);
      }
    } else if (thin < 1.3) { // ---------- a stair ----------
      edge(solid([[y0, 0, 0.05], [y1 - 0.07, 0, 0.05], [y1, 0.07, 0.05]])[2]);
    } else { // ---------- cover ----------
      const c = Math.min(0.4, thin * 0.2), lip = Math.min(0.3, h * 0.14);
      const r = solid([[y0, 0, c], [y0 + lip, 0, c], [y0 + lip * 1.7, 0.12, c], [y1 - lip * 1.7, 0.12, c], [y1 - lip, 0, c], [y1 - 0.1, 0, c], [y1, 0.1, c]]);
      edge(r[1]); edge(r[6]);
      for (const side of sides) for (let i = 0, k = Math.max(1, Math.round(side.len / 2.4)); i < k; i++) {
        const s = ((i + 0.5) / k - 0.5) * (side.len - c * 2), half = (side.len - c * 2) / k / 2 - 0.1, low = y0 + lip * 2.1, high = y1 - lip * 2.1;
        plate(side, DARK, s, half, low, high, -0.07, Math.min(0.22, (high - low) * 0.3));
        const mid = (low + high) / 2, rise = Math.min(half * 0.45, (high - low) * 0.3), t = 0.045; // a chevron of light
        for (const [q, e] of [[-half * 0.6, 0], [0, half * 0.6]]) {
          const y = (v) => mid + rise * (0.5 - Math.abs(v) / (half * 0.6));
          put(LIT, side.at(s + q, -0.055, y(q) - t), side.at(s + e, -0.055, y(e) - t), side.at(s + e, -0.055, y(e) + t), side.at(s + q, -0.055, y(q) + t));
        }
      }
    }
  }

  const PER = 6; // metres one picture covers
  return {
    parts: [...parts].map(([k, pos]) => {
      const [c, kind] = k.split(' '), geo = new THREE.BufferGeometry(), uv = [];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const n = geo.attributes.normal, per = kind === HUGE ? PER * 5 : PER;
      for (let i = 0; i < pos.length / 3; i++) {
        const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        uv.push(...(ay > 0.75 ? [x, z] : ax > az ? [z, y] : [x, y]).map((v) => v / per));
      }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return { colour: +c, kind, geo };
    }),
    lines: [...lines].map(([k, pos]) => ({ colour: +k.split(' ')[0], soft: k.endsWith(UNDER), geo: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)) })),
  };
}

// A round sign let into a floor: broken rings, spokes and a chevron on each spoke.
function glyph(cx, y, cz, R, put) {
  const at = (r, a, up) => [cx + r * Math.cos(a), y + up, cz - r * Math.sin(a)];
  const arc = (kind, r, wide, from, to, up) => {
    const n = Math.max(1, Math.ceil((to - from) / 0.1));
    for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; put(kind, at(r, a, up), at(r + wide, a, up), at(r + wide, b, up), at(r, b, up)); }
  };
  const Q = Math.PI / 2, w = Math.max(0.05, R * 0.008);
  for (let q = 0; q < 4; q++) {
    const a = q * Q;
    arc(DARK, R * 0.9, R * 0.1, a + 0.16, a + Q - 0.16, 0.014); arc(LIT, R * 0.95, w, a + 0.2, a + Q - 0.2, 0.024);
    arc(LIT, R * 0.7, w, a + 0.5, a + Q + 0.28, 0.024);
    const c = Math.cos(a), s = Math.sin(a), p = (out, side) => [cx + out * c - side * s, y + 0.024, cz - out * s - side * c];
    put(LIT, p(R * 0.74, -w / 2), p(R * 1.12, -w / 2), p(R * 1.12, w / 2), p(R * 0.74, w / 2));
    for (const k of [1, -1]) { // the two arms of the chevron
      const arm = [p(R * 1.2, 0), p(R * 1.08, k * R * 0.12), p(R * 1.08 - w * 1.6, k * R * 0.12), p(R * 1.2 - w * 1.6, 0)];
      put(LIT, ...(k > 0 ? arm : arm.reverse()));
    }
  }
}

// The great structures around the arena: a leaning gate behind each side and a split spire
// beyond each corner, with a beam of light rising from it. Scenery only, far outside any jump.
function monuments(boxes, list, least) {
  const reach = Math.max(least, ...boxes.flatMap((b) => [-b.min[0], b.max[0], -b.min[2], b.max[2]])), STONE = 0x9fb4cc;
  const face = (kind, ...p) => { const out = list(kind === FAR ? GLOW : STONE, kind); for (let i = 2; i < p.length; i++) out.push(...p[0], ...p[i - 1], ...p[i]); };
  // a six-sided blade through [height, sideways, outward, half width, half depth] stages
  const blade = (kind, place, stages) => {
    const rings = stages.map(([y, u, v, a, b]) => [[-a, 0], [-a * 0.45, -b], [a * 0.45, -b], [a, 0], [a * 0.45, b], [-a * 0.45, b]].map(([p, q]) => place(u + p, y, v + q)));
    face(kind, ...[...rings[0]].reverse()); face(kind, ...rings.at(-1));
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; face(kind, rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j]); }
  };
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, ox = Math.cos(a), oz = Math.sin(a), far = i % 2 ? reach * 1.62 : reach + 26;
    const place = (u, y, v) => [ox * (far + v) - oz * u, y, oz * (far + v) + ox * u];
    if (i % 2) { // spire: two blades with light between them, a needle below and a cap floating above
      for (const k of [-1, 1]) blade(HUGE, place, [[-34, k * 1.6, 0, 0.9, 1], [-12, k * 6, 0, 4.6, 6], [2, k * 6.6, 0, 5, 7], [6, k * 5.6, 0, 3.9, 5], [58, k * 2.9, -7, 1.9, 2.6], [74, k * 1.5, -10, 0.5, 0.6]]);
      blade(FAR, place, [[-26, 0, 0, 0.5, 0.5], [2, 0, 0, 1.3, 1.6], [60, 0, -7.2, 0.8, 0.9]]);
      blade(HUGE, place, [[-58, 0, 0, 0.1, 0.1], [-42, 0, 0, 2.6, 2.6], [-38, 0, 0, 1.6, 1.6]]);
      blade(HUGE, place, [[80, 0, -10, 0.8, 0.8], [84, 0, -10, 2.4, 2.4], [100, 0, -10, 0.1, 0.1]]);
      blade(FAR, place, [[100, 0, -10, 0.22, 0.22], [420, 0, -10, 0.22, 0.22]]);
    } else { // gate: two pylons leaning together, a keystone hanging between their tips
      for (const k of [-1, 1]) {
        blade(HUGE, place, [[-30, k * 40, 6, 0.4, 0.4], [-8, k * 36, 3, 5, 4.5], [0, k * 34, 2, 5.6, 5], [4, k * 32.6, 1.5, 4.2, 3.8], [36, k * 17, -3, 2.8, 2.8], [44, k * 11, -4, 1, 1.2]]);
        blade(FAR, place, [[5, k * 32.2 - k * 3.6, 1.4, 0.7, 0.7], [35, k * 17.4 - k * 2.6, -2.9, 0.4, 0.4]]);
      }
      blade(HUGE, place, [[30, 0, -4, 0.2, 0.2], [42, 0, -4, 5.5, 2.4], [46, 0, -4, 6.5, 2.8], [52, 0, -4, 3, 1.4]]);
      blade(FAR, place, [[43, 0, -4, 6.2, 2.7], [43.8, 0, -4, 6.4, 2.85]]);
    }
  }
}
