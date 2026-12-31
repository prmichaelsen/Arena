// How the level's boxes look: each one is drawn as an angular, armoured piece, with cut corners,
// sloped edges, plates, light slots and, under anything floating, a tapering hull with ribs.
// This is only the picture. Movement and shots still use the plain boxes, so the walls and
// walkable tops drawn here stay within a few centimetres of them, and anything that sticks out
// further is below a platform's edge, where nobody walks.
import * as THREE from 'three';

const LIT = 'lit', DARK = 'dark', WALL = 'wall', FLOOR = 'floor';

// Returns [{ colour, kind, geo }] with everything of one colour and kind in one piece, and the
// glowing edge lines as [{ colour, geo }].
export function build(boxes) {
  const parts = new Map(), lines = new Map();
  const list = (map, k) => { if (!map.has(k)) map.set(k, []); return map.get(k); };

  for (const b of boxes) {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, h = y1 - y0, d = z1 - z0, thin = Math.min(w, d);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const put = (kind, ...pts) => { // a flat convex face, corners anticlockwise from outside
      const out = list(parts, `${b.c} ${kind}`);
      for (let i = 2; i < pts.length; i++) out.push(...pts[0], ...pts[i - 1], ...pts[i]);
    };
    // the box's outline at height y, pulled in by `inset`, with its corners cut off
    const ring = (y, inset, cut) => {
      const a = x0 + inset, e = x1 - inset, f = z0 + inset, g = z1 - inset, c = Math.max(0.01, Math.min(cut, (e - a) / 2 - 0.01, (g - f) / 2 - 0.01));
      return [[a + c, y, g], [e - c, y, g], [e, y, g - c], [e, y, f + c], [e - c, y, f], [a + c, y, f], [a, y, f + c], [a, y, g - c]];
    };
    const band = (kind, low, high) => low.forEach((p, i) => { const j = (i + 1) % 8; put(kind, p, low[j], high[j], high[i]); });
    const top = (kind, r) => put(kind, ...r), under = (kind, r) => put(kind, ...[...r].reverse());
    const edge = (r) => r.forEach((p, i) => list(lines, b.c).push(...p, ...r[(i + 1) % 8]));
    const solid = (stages) => { // [height, inset, cut, what the band above it is made of]
      const rings = stages.map(([y, inset, cut]) => ring(y, inset, cut));
      under(WALL, rings[0]); top(FLOOR, rings.at(-1));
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

    if (h <= 1.1 && thin >= 2) { // ---------- something to walk on ----------
      // is there a big surface below? then keep the hull so shallow that a jumping player's eyes stay out of it
      const below = Math.min(...boxes.filter((o) => o !== b && o.max[1] <= y0 && o.min[0] < x1 && o.max[0] > x0 && o.min[2] < z1 && o.max[2] > z0
        && (o.max[0] - o.min[0]) * (o.max[2] - o.min[2]) > 0.3 * w * d).map((o) => y0 - o.max[1]), Infinity);
      const deep = below < Infinity ? 0.17 : Math.min(thin * 0.34, 13), cut = Math.min(0.7, thin * 0.1), rim = Math.min(0.14, h * 0.25);
      {
        const small = below < Infinity, step = Math.min(thin * 0.07, 2);
        const r = solid(small
          ? [[y0 - deep, thin * 0.3, cut * 2], [y0, 0.35, cut, DARK], [y0 + 0.12, 0, cut], [y1 - rim, 0, cut], [y1, rim, cut]]
          : [[y0 - deep, thin * 0.4, thin * 0.06], [y0 - deep * 0.62, thin * 0.3, thin * 0.12], [y0 - deep * 0.56, thin * 0.24, thin * 0.12, DARK], [y0 - deep * 0.2, step * 1.5, cut * 2.4],
            [y0 - deep * 0.13, step, cut * 2, LIT], [y0 - deep * 0.09, step, cut * 2, DARK], [y0, 0.3, cut, DARK], [y0 + 0.15, 0, cut], [y1 - rim, 0, cut], [y1, rim, cut]]);
        edge(r.at(-1)); edge(r[small ? 1 : 3]);
        if (!small) under(LIT, ring(y0 - deep - 0.02, thin * 0.43, thin * 0.04)); // drive light on the keel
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
          put(LIT, ...[[-t * 0.35, y1 - 0.5], [-t * 0.35, y0 - 0.05], [t * 0.35, y0 - 0.05], [t * 0.35, y1 - 0.5]].map(([q, y]) => side.at(s + q, out + 0.015, y)));
        }
      }
      // a dark walkway line with a thin light inside it, set into the floor
      if (thin >= 4.5) {
        const f = Math.min(1.1, thin * 0.13), frame = (kind, a, wide, up) => { const o = ring(y1 + up, a, cut * 2.5), i = ring(y1 + up, a + wide, cut * 2.5 - wide * 0.4); o.forEach((p, q) => put(kind, p, o[(q + 1) % 8], i[(q + 1) % 8], i[q])); };
        frame(DARK, f, 0.34, 0.014); frame(LIT, f + 0.14, 0.05, 0.024);
      }
    } else if (h > 1.5 * Math.max(w, d)) { // ---------- a pillar ----------
      const c = thin * 0.22, waist = thin * 0.09;
      const r = solid([[y0, 0, c], [y0 + h * 0.09, 0, c], [y0 + h * 0.17, waist, c * 1.2], [y0 + h * 0.8, waist, c * 1.2], [y0 + h * 0.9, 0, c], [y1 - 0.08, 0, c], [y1, 0.08, c]]);
      edge(r[1]); edge(r[4]); edge(r[6]);
      for (const side of sides) {
        plate(side, DARK, 0, thin * 0.24, y0 + h * 0.22, y0 + h * 0.76, -waist + 0.03, thin * 0.09);
        plate(side, LIT, 0, thin * 0.045, y0 + h * 0.28, y0 + h * 0.7, -waist + 0.045, thin * 0.03);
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
        plate(side, LIT, s, half * 0.55, (low + high) / 2 - 0.035, (low + high) / 2 + 0.035, -0.055, 0.02);
      }
    }
  }

  const PER = 6; // metres one picture covers
  return {
    parts: [...parts].map(([k, pos]) => {
      const [c, kind] = k.split(' '), geo = new THREE.BufferGeometry(), uv = [];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
      const n = geo.attributes.normal;
      for (let i = 0; i < pos.length / 3; i++) {
        const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        uv.push(...(ay > 0.75 ? [x, z] : ax > az ? [z, y] : [x, y]).map((v) => v / PER));
      }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return { colour: +c, kind, geo };
    }),
    lines: [...lines].map(([c, pos]) => ({ colour: c, geo: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)) })),
  };
}
