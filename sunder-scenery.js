// Sunder's landmarks and ground colours: a different great shape over each area, so a player
// can tell where they are from far off. The floating stones and other great shapes are also handed to
// level-sunder.js as `solids` (the corners of one convex piece each), which makes them stop people and shots.
// The rest is only the picture: lights, halos, the arches under the Aqueduct, and what lies flat on the ground.
// Each entry is { c: colour, kind: how public/game.js colours it, pts: a flat convex face }.
// How far each area of level-sunder.js is moved from the coordinates it is written in, [east, south].
// To pull an area closer or push it away, change its line: its walkways' ends move with it by hand.
export const AT = { open: [0, 0], dam: [40, 0], damS: [40, -12], gate: [40, 22], shelf: [34, 24], spire: [-8, 24], raft: [0, 6],
  ridgeW: [14, 20], ridgeE: [6, 4], yard: [30, -24], zig: [-36, -6], arch: [-42, 10] };

// The crow's nest: a covered passage, its mouth opening like a funnel on the deck, running diagonally out from the south-east corner of the Gatehouse, climbing
// to a bunker shaped like a triangle with rounded corners, with one long low window. Places in it are (s, t): s metres
// out along the diagonal, t to the side. `outer` and `inner` are its walls' two faces as [s, half the width there].
export const NEST = (() => {
  const corner = [-102, 22, -76], start = -1.8, neck = 1.5, ramp = 14, end = 24, front = 0.2, rise = 5, R = Math.SQRT1_2;
  const profile = (mouth, half, flare, far, front) => { // the mouth from `start` to `neck` (roofed from 0), the passage, then the flare, then a curve round to the front
    const a = [far - 2.2 * (far - ramp) / 7, 0], c = [far, front - 2.4], k = (s) => half + (flare - half) * (s - ramp) / (far - ramp);
    a[1] = k(a[0]); const b = [far, flare], out = [[start, mouth], [0, half + (mouth - half) * neck / (neck - start)], [neck, half], [ramp, half]];
    for (let i = 0; i <= 6; i++) { const q = i / 6, p = 1 - q; out.push([0, 1].map((j) => p * p * a[j] + 2 * p * q * b[j] + q * q * c[j])); }
    return out;
  };
  // `front` is the thickness of the wall with the window: half the 0.4 of the others, so that a gun reaches out past it
  return { corner, start, ramp, end, front, roof: 0.3, under: 0.5, inner: profile(3.3, 1.9, 5.5, end - front, 5.5), outer: profile(3.7, 2.3, 6, end, 6),
    high: (s) => 3.3 + 0.6 * Math.min(1, Math.max(0, s / ramp)), // floor to ceiling: 3.3 at the mouth, 3.9 in the bunker; less than 3.1 on the climb and nobody can step up it
    wall: (s) => (s < 0 ? 3.3 + s * 0.7 : 3.3 + 0.6 * Math.min(1, s / ramp)), // the walls' height: up to the ceiling, and open above at the mouth, low enough for the orange lift's riders to pass over
    window: { half: 3.1, low: 1.12, top: 1.8 }, // from one rounded corner to the other, where the inside wall's curve ends; above the bunker's floor; standing eyes are at 1.6, crouched ones are hidden
    floor: (s) => corner[1] + rise * Math.min(1, Math.max(0, s / ramp)),
    at: (s, t, y) => [corner[0] + (s + t) * R, y, corner[2] + (s - t) * R],
    from: (x, z) => [(x - corner[0] + z - corner[2]) * R, (x - corner[0] - z + corner[2]) * R] };
})();

export function scenery(solids = []) {
  const out = [];
  let o = AT.open;
  const at = (k) => { o = AT[k]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mid = (ps) => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length);
  // a face that looks away from `from`
  const face = (c, kind, pts, from) => {
    const u = sub(pts[1], pts[0]), v = sub(pts[2], pts[0]), d = sub(mid(pts), from);
    const n = (u[1] * v[2] - u[2] * v[1]) * d[0] + (u[2] * v[0] - u[0] * v[2]) * d[1] + (u[0] * v[1] - u[1] * v[0]) * d[2];
    out.push({ c, kind, pts: (n < 0 ? [...pts].reverse() : pts).map(([x, y, z]) => [x + o[0], y, z + o[1]].map((v) => Math.round(v * 100) / 100)) });
  };
  // a solid between two four-cornered ends
  const block = (c, kind, a, b) => {
    const o = mid([...a, ...b]);
    face(c, kind, a, o); face(c, kind, b, o);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(c, kind, [a[i], a[j], b[j], b[i]], o); }
  };
  const solid = (...pts) => solids.push(pts.map(([x, y, z]) => [x + o[0], y, z + o[1]]));
  const rect = (x, y, z, w, d) => [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
  const spike = (c, kind, base, tip) => { solid(...base, tip); const o = mid([...base, tip]); face(c, kind, base, o); base.forEach((p, i) => face(c, kind, [p, base[(i + 1) % base.length], tip], o)); };
  const gem = (c, kind, x, y, z, w, up, down) => { const r = [[x - w, y, z], [x, y, z - w], [x + w, y, z], [x, y, z + w]]; solid(...r, [x, y + up, z], [x, y - down, z]); for (const tip of [[x, y + up, z], [x, y - down, z]]) r.forEach((p, i) => face(c, kind, [p, r[(i + 1) % 4], tip], [x, y, z])); };
  // a thick ring round (x,y,z): `flat` lies level, else it stands facing south
  const ring = (c, kind, [x, y, z], r, wide, deep, flat, sides = 24, from = 0, to = 1) => {
    const n = Math.max(1, Math.round(sides * (to - from)));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (from + (to - from) * k / n) * Math.PI * 2);
      const end = (t) => [[r, 0], [r + wide, 0], [r + wide, deep], [r, deep]].map(([q, h]) => flat ? [x + Math.cos(t) * q, y + h, z + Math.sin(t) * q] : [x + Math.cos(t) * q, y + Math.sin(t) * q, z + h - deep / 2]);
      block(c, kind, end(a), end(b)); if (kind === 'wall') solid(...end(a), ...end(b));
    }
  };
  const DAM = 0xff5a3c, SHELF = 0x9fb4e8, SPIRE = 0x9b6bff, RIDGE = 0x00a8bb, RAFT = 0x00e5ff, YARD = 0x7cff4f, ZIG = 0xffc23f, ARCH = 0xff2bd6;

  // a square bar from p to q, `r` to each side
  const bar = (c, kind, p, q, r) => {
    const d = sub(q, p), l = Math.hypot(...d), [x, y, z] = d.map((v) => v / l), up = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (v) => v.map((n) => n / Math.hypot(...v)), u = unit(cross([x, y, z], up)), v = cross([x, y, z], u);
    const end = (m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => m.map((n, k) => n + r * (i * u[k] + j * v[k])));
    block(c, kind, end(p), end(q));
  };
  // an upright round tank or stack with a lid
  const drum = (c, kind, x, z, y0, y1, r, sides = 12) => {
    const at = (i, y, q = r) => [x + Math.cos(i / sides * 2 * Math.PI) * q, y, z + Math.sin(i / sides * 2 * Math.PI) * q];
    for (let i = 0; i < sides; i++) {
      face(c, kind, [at(i, y0), at(i + 1, y0), at(i + 1, y1), at(i, y1)], [x, (y0 + y1) / 2, z]);
      face(c, kind, [at(i, y1), at(i + 1, y1), [x, y1 + r * 0.25, z]], [x, y0, z]);
    }
  };
  const PIPE = 0x9aa4b8, RED = 0xff3b30;
  // what stops people and shots, for a thing that is drawn another way within the same outline
  const unseen = (f) => { const n = out.length; f(); out.length = n; };

  // ---------- Dam: pipes along the wall between its pillars (level-sunder.js), tanks and a stack on top, lamps ----------
  at('dam');
  for (const [z, r, top] of [[-58, 2.6, 33], [-21, 2.8, 36], [41, 2.4, 32]]) {
    drum(PIPE, 'wall', -157, z, 26, top - r * 0.25, r);
    for (const y of [27.4, top - 2]) drum(DAM, 'lit', -157, z, y, y + 0.25, r + 0.04);
  }
  drum(PIPE, 'wall', -157, 4, 26, 48, 1.1); for (const y of [40, 46.4]) drum(DAM, 'lit', -157, 4, y, y + 0.8, 1.16);
  for (const [y, x] of [[27, -154.8], [28.4, -155.6]]) bar(PIPE, 'wall', [x, y, -75], [x, y, 57], 0.45);
  for (const [y, r] of [[21.5, 0.4], [20.4, 0.25], [11, 0.4]]) bar(PIPE, 'wall', [-153.7, y, -75.5], [-153.7, y, 57.5], r);
  for (const [z, half, top] of [[-68, 1.5, 31], [-46, 1, 29], [-30, 2, 33], [-12, 1, 28.5], [14, 1.5, 31], [30, 2, 34], [52, 1.2, 29.5]]) {
    bar(PIPE, 'dark', [-154, top, z], [-151.8, top + 0.6, z], 0.18);
    block(DAM, 'lit', rect(-151.8, top + 0.2, z, 0.7, half * 1.4), rect(-151.8, top + 0.6, z, 0.7, half * 1.4));
  }
  for (const z of [-57, -38, -21, 1, 22, 41]) face(DAM, 'lit', [[-153.95, 15.5, z - 0.35], [-153.95, 19.5, z - 0.35], [-153.95, 19.5, z + 0.35], [-153.95, 15.5, z + 0.35]], [-160, 20, z]);

  // ---------- the crow's nest: its smooth walls, over the small boxes level-sunder.js makes it of ----------
  at('open');
  {
    const N = NEST, { inner, outer, window: w } = N, top = (s) => N.floor(s) + N.wall(s), last = outer.length - 1;
    // a face through [s, t, height] points, looking towards `to`
    const show = (kind, pts, to) => { const ps = pts.map(([s, t, y]) => N.at(s, t, y)), m = mid(ps), q = N.at(...to); face(DAM, kind, ps, m.map((v, i) => 2 * v - q[i])); };
    const mids = (a, b) => (a + b) / 2;
    for (let i = 1; i < last; i++) {
      const [[a, p], [b, q]] = [outer[i], outer[i + 1]], [[c, u], [d, v]] = [inner[i], inner[i + 1]], y = N.floor(mids(c, d));
      const axis = [mids(c, d), 0, y + 1], up = [mids(a, b), 0, 90], down = [mids(a, b), 0, -90];
      const quad = (kind, f, g, to) => show(kind, [[f[0], -f[1], f[2]], [f[0], f[1], f[2]], [g[0], g[1], g[2]], [g[0], -g[1], g[2]]], to);
      quad('floor', [c, u, N.floor(c)], [d, v, N.floor(d)], up); quad('wall', [c, u, top(c)], [d, v, top(d)], down);
      quad('wall', [a, p - 0.25, top(a) + N.roof], [b, q - 0.25, top(b) + N.roof], up); quad('wall', [a, p, N.floor(a) - N.under], [b, q, N.floor(b) - N.under], down);
      for (const k of [-1, 1]) {
        // from `lo` above the floor to `hi` above it, or above the ceiling if `ceil`
        const side = (kind, f, g, lo, hi, to, ceil = false, both = false) => { const l = both ? top : N.floor, h = ceil ? top : N.floor; show(kind, [[f[0], k * f[1], l(f[0]) + lo], [g[0], k * g[1], l(g[0]) + lo], [g[0], k * g[1], h(g[0]) + hi], [f[0], k * f[1], h(f[0]) + hi]], to); };
        const far = [mids(a, b), k * 60, y];
        side('wall', [c, u], [d, v], 0, 0, axis, true); side('wall', [a, p], [b, q], -N.under, 0.15, far, true);
        show('wall', [[a, k * p, top(a) + 0.15], [b, k * q, top(b) + 0.15], [b, k * (q - 0.25), top(b) + N.roof], [a, k * (p - 0.25), top(a) + N.roof]], [mids(a, b), k * 60, 90]); // the roof's cut edge
        side('lit', [c, u - 0.02], [d, v - 0.02], 0.12, 0.2, axis); side('lit', [a, p + 0.02], [b, q + 0.02], -0.1, 0.02, far); side('lit', [a, p + 0.02], [b, q + 0.02], -0.02, 0.06, far, true, true);
      }
    }
    // the front, inside and out, round the window; then the window's own four sides
    const F = N.floor(N.end), H = N.high(N.end), lo = F + w.low, hi = F + w.top, fi = N.end - N.front, wall = (kind, s, t0, t1, y0, y1, to) => show(kind, [[s, t0, y0], [s, t1, y0], [s, t1, y1], [s, t0, y1]], to);
    for (const [s, half, y0, y1, to] of [[fi, inner[last][1], F, F + H, [0, 0, F + 1]], [N.end, outer[last][1], F - N.under, F + H + 0.15, [60, 0, F + 1]]]) {
      wall('wall', s, -half, half, y0, lo, to); wall('wall', s, -half, half, hi, y1, to);
      if (half > w.half + 0.01) for (const k of [-1, 1]) wall('wall', s, k * w.half, k * half, lo, hi, to);
      const g = s + (s === fi ? -0.02 : 0.02);
      for (const [y2, y3] of [[lo - 0.08, lo - 0.03], [hi + 0.03, hi + 0.08]]) wall('lit', g, -w.half, w.half, y2, y3, to);
    }
    const h = outer[last][1];
    show('wall', [[N.end, -h, F + H + 0.15], [N.end, h, F + H + 0.15], [N.end, h - 0.25, F + H + N.roof], [N.end, 0.25 - h, F + H + N.roof]], [60, 0, 90]);
    for (const [y, to] of [[lo, 90], [hi, -90]]) show('dark', [[fi, -w.half, y], [fi, w.half, y], [N.end, w.half, y], [N.end, -w.half, y]], [fi, 0, to]);
    for (const k of [-1, 1]) show('dark', [[fi, k * w.half, lo], [N.end, k * w.half, lo], [N.end, k * w.half, hi], [fi, k * w.half, hi]], [fi, 0, lo]);
    // the doorway: the ends of the walls and roof, a light round it, and the floor beside the deck's corner, out to the funnel's walls
    const Y = N.corner[1], [i0, o0] = [inner[1][1], outer[1][1]], A = N.start, [ia, oa] = [inner[0][1], outer[0][1]], m = N.wall(A), H0 = N.high(0);
    wall('wall', 0, -o0, o0, Y + H0, Y + H0 + N.roof - 0.1, [-60, 0, Y]); wall('lit', -0.02, -i0, i0, Y + H0 + 0.08, Y + H0 + 0.18, [-60, 0, Y]);
    for (const k of [-1, 1]) {
      // the funnel's wall on this side: its end, its two faces, its top, and lights along its foot and top edge
      wall('wall', A, k * ia, k * oa, Y - N.under, Y + m, [-60, 0, Y]); wall('lit', A - 0.02, k * (ia + 0.15), k * (ia + 0.25), Y + 0.1, Y + m, [-60, 0, Y]);
      const run = (kind, t0, t1, lo, hi, to) => show(kind, [[A, k * t0, lo[0]], [0, k * t1, lo[1]], [0, k * t1, hi[1]], [A, k * t0, hi[0]]], to), tops = [Y + m, Y + H0], up = (v) => tops.map((y) => y + v);
      run('wall', ia, i0, [Y, Y], tops, [A, 0, Y]); run('wall', oa, o0, [Y - N.under, Y - N.under], tops, [A, k * 60, Y]);
      show('wall', [[A, k * ia, Y + m], [A, k * oa, Y + m], [0, k * o0, Y + H0], [0, k * i0, Y + H0]], [A, 0, 90]);
      run('lit', ia - 0.02, i0 - 0.02, [Y + 0.12, Y + 0.12], [Y + 0.2, Y + 0.2], [A, 0, Y]); run('lit', ia - 0.02, i0 - 0.02, up(-0.16), up(-0.08), [A, 0, Y]); run('lit', oa + 0.02, o0 + 0.02, up(-0.16), up(-0.08), [A, k * 60, Y]);
    }
    // the mouth's floor, just under the deck's top so that it shows only beyond the deck and in the gaps its cut corner leaves
    for (const [y, to] of [[Y - 0.03, 90], [Y - N.under, -90]]) show('floor', [[A, -oa, y], [A, oa, y], [0, o0, y], [0, -o0, y]], [0, 0, to]);
    for (const [y, to] of [[Y - 0.03, 90], [Y - N.under, -90]]) show('floor', [[A, -oa, y], [A, oa, y], [-oa, oa, y], [-oa, -oa, y]], [-3, 0, to]);
    for (const k of [-1, 1]) show('wall', [[-oa, k * oa, Y - N.under], [A, k * oa, Y - N.under], [A, k * oa, Y - 0.03], [-oa, k * oa, Y - 0.03]], [-3, k * 60, Y]);
    // the keel it hangs on: a hull under the bunker that ends in a point
    const bunker = outer.filter(([s]) => s >= N.ramp), rim = [...bunker, ...[...bunker].reverse().map(([s, t]) => [s, -t])], K = [N.ramp + 5, 0], b0 = F - N.under;
    const ringAt = (k, y) => rim.map(([s, t]) => [K[0] + (s - K[0]) * k, t * k, y]), stages = [ringAt(0.93, b0), ringAt(0.6, b0 - 1), ringAt(0.52, b0 - 1.3), ringAt(0.02, b0 - 5)];
    for (let n = 1; n < stages.length; n++) rim.forEach((_, i) => { const j = (i + 1) % rim.length, m = [0, 1].map((c) => mids(stages[n - 1][i][c], stages[n - 1][j][c]));
      show(n === 2 ? 'lit' : 'wall', [stages[n - 1][i], stages[n - 1][j], stages[n][j]], [K[0] + (m[0] - K[0]) * 20, m[1] * 20, b0 - 20]);
      show(n === 2 ? 'lit' : 'wall', [stages[n - 1][i], stages[n][j], stages[n][i]], [K[0] + (m[0] - K[0]) * 20, m[1] * 20, b0 - 20]); });
  }

  // ---------- Shelf: the bucket wheel of a great digger, standing behind the top terrace ----------
  at('shelf');
  ring(SHELF, 'wall', [-83, 26, -116], 13, 3, 2.5, false, 32);
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.5) / 12 * Math.PI * 2, on = (q, a, z) => [-83 + Math.cos(t + a) * q, 26 + Math.sin(t + a) * q, z];
    // a bucket on the rim, wider at its mouth, and a spoke to the hub behind every other one
    block(0xffc61a, 'crane', [on(15.8, 0, -117.7), on(15.8, 0.16, -117.7), on(15.8, 0.16, -114.3), on(15.8, 0, -114.3)], [on(17.6, -0.05, -117.9), on(17.6, 0.16, -117.9), on(17.6, 0.16, -114.1), on(17.6, -0.05, -114.1)]);
    if (i % 2) bar(PIPE, 'dark', [-83, 26, -116], on(13.2, 0, -116), 0.22);
  }
  ring(PIPE, 'dark', [-83, 26, -116], 0.6, 1.2, 1.6, false, 12);
  for (const z of [-117.35, -114.65]) ring(SHELF, 'lit', [-83, 26, z], 14.3, 0.3, 0.1, false, 32);
  for (const x of [-96, -70]) block(SHELF, 'wall', rect(x, -6, -116, 3, 3), rect(x + (x < -83 ? 1 : -1), 17, -116, 2, 2));

  // ---------- Spire: a radio mast with two gantry rings ----------
  at('spire');
  unseen(() => spike(SPIRE, 'lit', rect(32, 33, -98, 1.6, 1.6), [32, 78, -98]));
  {
    const post = (i, y) => { const q = 0.8 * (78 - y) / 45 + 0.05; return [32 + (i === 1 || i === 2 ? q : -q), y, -98 + (i > 1 ? q : -q)]; };
    for (let i = 0; i < 4; i++) {
      bar(PIPE, 'wall', post(i, 33), post(i, 76), 0.12);
      for (let y = 33, k = i % 2; y < 74; y += 3, k = 1 - k) { const j = (i + 1) % 4; bar(PIPE, 'dark', post(k ? i : j, y), post(k ? j : i, y + 3), 0.06); }
    }
    for (const y of [44, 56, 67]) drum(SPIRE, 'lit', 32, -98, y, y + 1.4, 0.75, 8);
    drum(RED, 'lit', 32, -98, 76, 77.2, 0.4, 8);
  }
  spike(SPIRE, 'wall', rect(32, 33, -98, 1.6, 1.6), [32, 29.5, -98]); // its tip is over the heads of people at the sniper
  for (const [y, q] of [[38, 9], [50, 5]]) {
    ring(PIPE, 'stripe', [32, y, -98], q, 0.8, 0.5, true, 32); ring(SPIRE, 'lit', [32, y - 0.12, -98], q + 0.2, 0.4, 0.1, true, 32);
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; bar(PIPE, 'dark', [32, y + 0.25, -98], [32 + Math.cos(t) * q, y + 0.25, -98 + Math.sin(t) * q], 0.1); }
  }

  // ---------- Ridge: ore hoppers hanging over it, a striped band round each and a lamp on its hook ----------
  for (const [x, y, z, w, up, down] of [[-76, 24, -44, 3, 3, 7], [-64, 30, -34, 4.5, 4, 10], [-50, 22, -26, 2, 2, 5], [-12, 27, 6, 4, 5, 9], [0, 21, 17, 2.2, 2, 5], [15, 31, 26, 3.5, 3, 8], [27, 23, 33, 1.8, 2, 4]]) {
    at(x < -40 ? 'ridgeW' : 'ridgeE');
    gem(RIDGE, 'wall', x, y, z, w, up, down);
    unseen(() => gem(RIDGE, 'lit', x, y + up + 1.2, z, w * 0.18, 0.8, 0.8));
    const q = w + 0.06, band = (y) => [[x - q, y, z], [x, y, z - q], [x + q, y, z], [x, y, z + q]], [lo, hi] = [band(y - w * 0.12), band(y + w * 0.12)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(PIPE, 'stripe', [lo[i], lo[j], hi[j], hi[i]], [x, y, z]); }
    bar(PIPE, 'dark', [x, y + up - 0.3, z], [x, y + up + 1.3, z], 0.12); drum(RIDGE, 'lit', x, z, y + up + 1.2, y + up + 1.8, Math.max(0.3, w * 0.16), 8);
  }

  // ---------- Raft: a keel under it and a searchlight that points straight up ----------
  at('raft');
  spike(RAFT, 'wall', rect(-10, 10.9, -35, 7, 7), [-10, 6.5, -35]);
  block(RAFT, 'lit', rect(-10, 24, -35, 0.5, 0.5), rect(-10, 140, -35, 0.5, 0.5));
  unseen(() => gem(RAFT, 'lit', -10, 22, -35, 1.6, 2.4, 2.4));
  drum(PIPE, 'wall', -10, -35, 20.6, 23.6, 1.25); for (const y of [20.6, 23.3]) drum(RAFT, 'lit', -10, -35, y, y + 0.3, 1.3);

  // ---------- Yard: the crane (its boxes are in level-sunder.js) and a container hanging from it ----------
  at('yard');
  {
    const CRANE = 0xffc61a, c = (p, q, r = 0.1) => bar(CRANE, 'crane', p, q, r);
    // the mast: four posts, a ring every 3 m, a slant on every face, and a dark ladder well inside
    const xs = [-89.8, -87.2], zs = [56.2, 58.8];
    for (const x of xs) for (const z of zs) c([x, 0, z], [x, 30, z], 0.2);
    block(PIPE, 'dark', rect(-88.5, 0, 57.5, 1.1, 1.1), rect(-88.5, 30, 57.5, 1.1, 1.1));
    for (let y = 0; y < 30; y += 3) {
      const k = (y / 3) % 2;
      for (const z of zs) { c([xs[0], y + 3, z], [xs[1], y + 3, z]); c([xs[k], y, z], [xs[1 - k], y + 3, z]); }
      for (const x of xs) { c([x, y + 3, zs[0]], [x, y + 3, zs[1]]); c([x, y, zs[k]], [x, y + 3, zs[1 - k]]); }
    }
    block(PIPE, 'conc', rect(-88.5, 0, 57.5, 3.04, 3.04), rect(-88.5, 0.7, 57.5, 3.04, 3.04));
    // the jib and counter-jib: four chords and a zigzag
    const jz = [56.65, 58.35], jy = [30.12, 30.88];
    for (const z of jz) for (const y of jy) c([-101, y, z], [-56, y, z], 0.14);
    for (let x = -101, k = 0; x < -56.5; x += 1.5, k = 1 - k) {
      const to = Math.min(-56, x + 1.5);
      for (const z of jz) c([x, jy[k], z], [to, jy[1 - k], z], 0.08);
      for (const y of jy) c([x, y, jz[k]], [to, y, jz[1 - k]], 0.07);
    }
    // the peak and the ties that hold the two arms
    for (const x of xs) for (const z of zs) c([x, 31, z], [-88.5, 40, 57.5], 0.14);
    for (const x of [-58, -73, -100]) bar(PIPE, 'dark', [-88.5, 40, 57.5], [x, 31, 57.5], 0.09);
    drum(0xff3b30, 'lit', -88.5, 57.5, 40, 40.6, 0.35, 8);
    // the counterweight: three concrete slabs
    for (const x of [-101, -99.3, -97.6]) block(PIPE, 'conc', rect(x + 0.8, 27, 57.5, 1.55, 3), rect(x + 0.8, 30, 57.5, 1.55, 3));
    // the operator's cab, glazed, on the south side under the jib
    block(CRANE, 'crane', rect(-88.5, 26.5, 60.1, 3, 2.2), rect(-88.5, 27.6, 60.1, 3, 2.2));
    block(CRANE, 'crane', rect(-88.5, 29.6, 60.1, 3, 2.2), rect(-88.5, 30, 60.1, 3, 2.2));
    block(0x8fe4ff, 'lit', rect(-88.5, 27.6, 60.1, 2.8, 2), rect(-88.5, 29.6, 60.1, 2.8, 2));
    for (const x of [-89.93, -88.5, -87.07]) c([x, 27.6, 61.13], [x, 29.6, 61.13], 0.07);
    // the trolley, its two cables and the hook
    block(CRANE, 'crane', rect(-57.5, 29.3, 57.5, 1.6, 2.2), rect(-57.5, 30, 57.5, 1.6, 2.2));
    for (const z of [57.2, 57.8]) bar(PIPE, 'dark', [-57.5, 25, z], [-57.5, 29.3, z], 0.06);
    block(CRANE, 'stripe', rect(-57.5, 24.6, 57.5, 0.9, 0.9), rect(-57.5, 25.6, 57.5, 0.9, 0.9));
    bar(PIPE, 'dark', [-57.5, 24.6, 57.5], [-57.5, 24.1, 57.5], 0.16); bar(PIPE, 'dark', [-57.5, 24.15, 57.4], [-57.5, 24.15, 58], 0.14);
  }
  block(PIPE, 'dark', rect(-62, 26, 57.5, 0.2, 0.2), rect(-62, 30, 57.5, 0.2, 0.2));
  block(0xff7a2f, 'ribs', rect(-62, 22.5, 57.5, 6, 3), rect(-62, 26, 57.5, 6, 3)); solid(...rect(-62, 22.5, 57.5, 6, 3), ...rect(-62, 26, 57.5, 6, 3));
  for (const y of [22.46, 25.84]) block(PIPE, 'dark', rect(-62, y, 57.5, 6.1, 3.1), rect(-62, y + 0.2, 57.5, 6.1, 3.1));

  // ---------- Ziggurat: the largest hopper, brass, in a striped cradle over the shrine ----------
  at('zig');
  gem(ZIG, 'wall', 122, 38, 58, 5, 9, 9);
  ring(PIPE, 'stripe', [122, 37.7, 58], 7.3, 0.8, 0.7, true, 32); ring(ZIG, 'lit', [122, 37.55, 58], 7.5, 0.4, 0.12, true, 32);
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; bar(PIPE, 'dark', [122 + Math.cos(t) * 4.8, 38, 58 + Math.sin(t) * 4.8], [122 + Math.cos(t) * 7.4, 38, 58 + Math.sin(t) * 7.4], 0.2); }

  // ---------- Aqueduct: the arches under it, and a broken crown round the Stump ----------
  at('arch');
  for (const [za, zb] of [[-52, -36], [-32, -12], [-8, 4]]) {
    const n = 12, at = (i) => { const t = Math.PI * i / n; return [za + (zb - za) * (1 - Math.cos(t)) / 2, 5 + 5 * Math.sin(t)]; };
    for (const x of [131.4, 134.6]) for (let i = 0; i < n; i++) {
      const [z0, y0] = at(i), [z1, y1] = at(i + 1), end = (z, y) => [[x - 0.4, y, z], [x + 0.4, y, z], [x + 0.4, y + 0.7, z], [x - 0.4, y + 0.7, z]];
      block(ARCH, 'wall', end(z0, y0), end(z1, y1));
      face(ARCH, 'lit', [[x + (x > 133 ? 0.42 : -0.42), y0, z0], [x + (x > 133 ? 0.42 : -0.42), y1, z1], [x + (x > 133 ? 0.42 : -0.42), y1 + 0.18, z1], [x + (x > 133 ? 0.42 : -0.42), y0 + 0.18, z0]], [133, y0, z0]);
    }
  }
  for (const [x, z, top, ox, oz] of [[175, -32, 38, 3, -2], [174.5, -29, 33, -1, 0], [175, -10, 29, 2, 2], [159, -38, 34, 0, -3]]) {
    block(ARCH, 'wall', rect(x, 6, z, 2.4, 2.4), rect(x + ox, top, z + oz, 1.2, 1.2)); solid(...rect(x, 6, z, 2.4, 2.4), ...rect(x + ox, top, z + oz, 1.2, 1.2));
    unseen(() => spike(ARCH, 'lit', rect(x + ox, top, z + oz, 1.2, 1.2), [x + ox * 1.5, top + 5, z + oz * 1.5]));
    // bent bars out of the broken end, and a lamp
    for (const [i, j, q] of [[-0.4, -0.4, 1], [0.4, -0.3, 0.7], [-0.3, 0.4, 0.8], [0.4, 0.4, 0.45]]) bar(PIPE, 'dark', [x + ox + i, top, z + oz + j], [x + ox * (1 + q / 2) + i * (1 - q), top + 5 * q, z + oz * (1 + q / 2) + j * (1 - q)], 0.08);
    drum(ARCH, 'lit', x + ox, z + oz, top, top + 0.5, 0.45, 8);
  }

  // ---------- the ground: each area tinted, with its own sign ----------
  const flat = (c, kind, pts) => face(c, kind, pts, [mid(pts)[0], -9, mid(pts)[2]]);
  const patch = (c, x0, x1, z0, z1) => {
    flat(c, 'paint', [[x0, 0.012, z0], [x1, 0.012, z0], [x1, 0.012, z1], [x0, 0.012, z1]]);
    for (const [a, b, d, e] of [[x0, x1, z0, z0 + 0.5], [x0, x1, z1 - 0.5, z1], [x0, x0 + 0.5, z0, z1], [x1 - 0.5, x1, z0, z1]]) flat(c, 'lit', [[a, 0.03, d], [b, 0.03, d], [b, 0.03, e], [a, 0.03, e]]);
  };
  // a sign of `sides` corners, lying on the ground
  const sign = (c, x, z, r, sides, turn = 0) => {
    for (const [q, wide] of [[r, 0.7], [r * 0.6, 0.35]]) for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((k) => turn + k * Math.PI * 2 / sides);
      flat(c, 'lit', [[q, a], [q + wide, a], [q + wide, b], [q, b]].map(([s, t]) => [x + Math.cos(t) * s, 0.04, z + Math.sin(t) * s]));
    }
  };
  at('dam');
  patch(DAM, -153, -124, -70, 54); sign(DAM, -138, -15, 9, 3);
  at('shelf');
  patch(SHELF, -122, -44, -66, -52); sign(SHELF, -70, -59, 5, 24);
  at('spire');
  patch(SPIRE, -2, 66, -134, -76); sign(SPIRE, 12, -88, 9, 5, -Math.PI / 2);
  at('yard');
  patch(YARD, -108, -44, 30, 110); sign(YARD, -82, 72, 13, 4, Math.PI / 4);
  at('zig');
  patch(ZIG, 72, 154, 22, 96); sign(ZIG, 138, 88, 8, 4);
  at('arch');
  patch(ARCH, 112, 172, -56, 14); sign(ARCH, 150, 2, 9, 8);
  at('raft');
  sign(RAFT, -10, -35, 12, 6);
  at('ridgeW');
  sign(RIDGE, -28, -8, 6, 3, Math.PI);
  return out;
}
