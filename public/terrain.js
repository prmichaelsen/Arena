// Sloped ground. A level may carry, beside its boxes, a `ground`: a grid of heights
//   { x, z, step, w, d, h }: the corner it starts at, metres between points, points along x and z, and the
//   w * d heights, row by row (all of the first z, then the next).
// Every square is two flat triangles, split from its +x corner to its +z corner. Walking, shots, blasts and the
// picture (public/land.js) all use those same triangles, so what you see is what you stand on.
// With `endless` the ground goes on for ever past the grid's edge, flat and as high as the edge, all of which then has one height.
// The browser and the server both run this file.

export const CLIMB = 1.15; // the steepest ground that can be walked on, as metres up per metre along: about 49 degrees

// Throws a readable reason if the grid is malformed.
export function checkGround(g) {
  const need = (ok, why) => { if (!ok) throw new Error(`level: ground ${why}`); }, num = Number.isFinite;
  need(num(g.x) && num(g.z) && g.step >= 1 && g.step <= 20, 'needs a corner (x, z) and a step of 1 to 20');
  need([g.w, g.d].every((n) => Number.isInteger(n) && n > 1 && n <= 200), 'must be 2 to 200 points each way');
  need(Array.isArray(g.h) && g.h.length === g.w * g.d && g.h.every(num), 'needs a height for every point');
  need(!g.endless || g.h.every((v, k) => v === g.h[0] || (k % g.w && k % g.w < g.w - 1 && k >= g.w && k < g.h.length - g.w)), 'that is endless must have one height all round its edge');
}

export function terrain(g) {
  const { x: X, z: Z, step, w, d, endless = false } = g, flat = g.h[0], h = Float64Array.from(g.h), nx = w - 1, nz = d - 1;
  const top = new Float64Array(nx * nz); let low = Infinity, high = -Infinity;
  for (const v of h) { low = Math.min(low, v); high = Math.max(high, v); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * w + i; top[j * nx + i] = Math.max(h[k], h[k + 1], h[k + w], h[k + w + 1]); }
  const min = [X, low, Z], max = [X + nx * step, high, Z + nz * step];
  const cell = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v)));

  // height of the ground at a place; past the edge it carries on as the last square slopes
  function height(x, z) {
    if (endless && !within(x, z)) return flat;
    const u = (x - X) / step, v = (z - Z) / step, i = cell(u, nx), j = cell(v, nz), k = j * w + i, a = u - i, b = v - j;
    return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + w] - h[k]) * b
      : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - a) + (h[k + 1] - h[k + w + 1]) * (1 - b);
  }
  // how much it rises per metre along x and along z there
  function slope(x, z) {
    if (endless && !within(x, z)) return [0, 0];
    const u = (x - X) / step, v = (z - Z) / step, i = cell(u, nx), j = cell(v, nz), k = j * w + i;
    return u - i + v - j < 1 ? [(h[k + 1] - h[k]) / step, (h[k + w] - h[k]) / step] : [(h[k + w + 1] - h[k + w]) / step, (h[k + w + 1] - h[k + 1]) / step];
  }
  const steep = (x, z) => Math.hypot(...slope(x, z)) > CLIMB;
  const within = (x, z) => x >= X && x <= max[0] && z >= Z && z <= max[2], over = endless ? () => true : within;

  // how far along the ray o + r * t it meets the ground, or Infinity. 0 for a ray that starts under it.
  function ray(o, r, far = 500) {
    if (!endless) return inGrid(o, r, far);
    if (o[1] < flat && !within(o[0], o[2])) return 0;
    const t = r[1] < 0 ? (o[1] - flat) / -r[1] : -1, met = t >= 0 && !within(o[0] + r[0] * t, o[2] + r[2] * t) ? t : Infinity; // on the flat ice outside
    return Math.min(met, inGrid(o, r, far));
  }
  function inGrid(o, r, far) {
    if (Math.abs(r[0]) < 1e-9 && Math.abs(r[2]) < 1e-9) {
      if (!within(o[0], o[2])) return Infinity;
      const up = o[1] - height(o[0], o[2]); return up < 0 ? 0 : r[1] < 0 ? up / -r[1] : Infinity;
    }
    let t = 0, end = far; // the part of the ray that is over the grid
    for (const c of [0, 2]) {
      if (Math.abs(r[c]) < 1e-9) { if (o[c] < min[c] || o[c] > max[c]) return Infinity; continue; }
      const p = (min[c] - o[c]) / r[c], q = (max[c] - o[c]) / r[c]; t = Math.max(t, Math.min(p, q)); end = Math.min(end, Math.max(p, q));
    }
    if (t > end || (r[1] >= 0 && o[1] + r[1] * t > high)) return Infinity;
    if (r[1] > 0) end = Math.min(end, (high + 0.01 - o[1]) / r[1]); // above the highest point there is nothing more to meet
    if (r[1] < 0) t = Math.max(t, Math.min(end, (high + 0.01 - o[1]) / r[1])); // nothing to meet until it is down to the highest point
    const above = (s) => o[1] + r[1] * s - height(o[0] + r[0] * s, o[2] + r[2] * s);
    let gap = above(t); if (gap < 0) return t;
    const mid = Math.min(end, t + 1e-7), sx = r[0] > 0 ? 1 : -1, sz = r[2] > 0 ? 1 : -1;
    let i = cell((o[0] + r[0] * mid - X) / step, nx), j = cell((o[2] + r[2] * mid - Z) / step, nz);
    const along = (c, n, from) => (Math.abs(r[c]) < 1e-9 ? Infinity : (from + n * step - o[c]) / r[c]);
    while (t < end && i >= 0 && j >= 0 && i < nx && j < nz) {
      const tx = along(0, i + (sx > 0 ? 1 : 0), X), tz = along(2, j + (sz > 0 ? 1 : 0), Z), out = Math.min(tx, tz, end);
      if (Math.min(o[1] + r[1] * t, o[1] + r[1] * out) <= top[j * nx + i]) {
        // the two flat triangles, each met at most once: check where the ray crosses from one to the other, and where it leaves
        const k = j * w + i, u = (s) => (o[0] + r[0] * s - X) / step - i, v = (s) => (o[2] + r[2] * s - Z) / step - j;
        const bend = (r[0] + r[2]) / step, cut = Math.abs(bend) < 1e-9 ? -1 : t + (1 - u(t) - v(t)) / bend;
        const first = u((t + (cut > t && cut < out ? cut : out)) / 2) + v((t + (cut > t && cut < out ? cut : out)) / 2) < 1;
        const flat = (near, s) => (near ? h[k] + (h[k + 1] - h[k]) * u(s) + (h[k + w] - h[k]) * v(s) : h[k + w + 1] + (h[k + w] - h[k + w + 1]) * (1 - u(s)) + (h[k + 1] - h[k + w + 1]) * (1 - v(s)));
        for (const [s, near] of cut > t && cut < out ? [[cut, first], [out, !first]] : [[out, first]]) {
          const next = o[1] + r[1] * s - flat(near, s);
          if (next < 0) return t + (s - t) * Math.max(0, gap) / (Math.max(0, gap) - next);
          gap = next; t = s;
        }
      }
      t = out; if (tx < tz) i += sx; else j += sz;
      gap = above(Math.min(t, end));
    }
    return Infinity;
  }
  return { min, max, height, slope, steep, over, ray, endless };
}
